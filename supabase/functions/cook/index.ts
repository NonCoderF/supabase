const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const DEFAULT_USER_ID = "113699123847598345560";
const MAX_IMAGES = 10;
const MAX_BASE64_LENGTH = 12 * 1024 * 1024;
const MAX_RECIPE_RESULTS = 4;
const RESPONSE_CACHE_TTL_MS = 10 * 60 * 1000;
const RECIPE_CACHE_TTL_MS = 30 * 60 * 1000;
const SUPPORTED_CUISINES = new Set([
  "any",
  "indian",
  "assamese",
  "chinese",
  "japanese",
  "korean",
  "thai",
  "italian",
  "mexican",
  "russian",
  "french",
  "mediterranean",
  "middle_eastern",
  "vietnamese",
  "american",
]);
const CUISINE_LABELS: Record<string, string> = {
  any: "Any",
  indian: "Indian",
  assamese: "Assamese",
  chinese: "Chinese",
  japanese: "Japanese",
  korean: "Korean",
  thai: "Thai",
  italian: "Italian",
  mexican: "Mexican",
  russian: "Russian",
  french: "French",
  mediterranean: "Mediterranean",
  middle_eastern: "Middle Eastern",
  vietnamese: "Vietnamese",
  american: "American",
};
const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const IMAGE_SEARCH_CONCURRENCY = 4;
const IMAGE_SEARCH_TIMEOUT_MS = 3500;
const IMAGES_PER_RECIPE = 3;
const VISION_REQUEST_TIMEOUT_MS = 30_000;
const RECIPE_REQUEST_TIMEOUT_MS = 45_000;
// Image enrichment is optional and must never delay the recipe response.
// Keep it disabled by default; enable it only for a separate async worker.
const ENRICH_RECIPE_IMAGES = Deno.env.get("COOK_ENRICH_RECIPE_IMAGES") ===
  "true";

type CachedCookResponse = {
  expiresAt: number;
  value: CookAnalysisResponse;
};

// Edge instances are short-lived, so this is only a fast-path cache.
const responseCache = new Map<string, CachedCookResponse>();
const recipeCache = new Map<string, {
  expiresAt: number;
  value: Recipe[];
}>();
const recipeInFlight = new Map<string, Promise<Recipe[]>>();

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export interface CookRequest {
  idToken?: string;
  images: InputImage[];
  cuisine?: Cuisine;
}

export interface InputImage {
  base64: string;
  mimeType?: string;
  mime_type?: string;
}

export interface Ingredient {
  name: string;
  confidence: number;
}

export interface ImageAnalysis {
  index: number;
  valid: boolean;
  ingredients: Ingredient[];
  reason: string | null;
}

export interface CookAnalysisResponse {
  valid: boolean;
  images: ImageAnalysis[];
  ingredients: string[];
  recipes: Recipe[];
  recipeGenerationError?: boolean;
}

export type Cuisine = string;

export interface Recipe {
  id: string;
  name: string;
  description: string;
  cuisine: string;
  imageUrl: string | null;
  imageSourceUrl: string | null;
  images: RecipeImage[];
  usedIngredients: string[];
  missingIngredients: string[];
  optionalIngredients: string[];
  timeMinutes: number;
  difficulty: "Easy" | "Medium" | "Hard";
  servings: number;
  steps: string[];
}

export interface RecipeImage {
  imageUrl: string | null;
  imageSourceUrl: string | null;
}

interface AuthContext {
  userId: string;
  authenticated: boolean;
}

class RequestValidationError extends Error {}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

async function verifyIdToken(idToken: string): Promise<string | null> {
  try {
    const url = new URL("https://oauth2.googleapis.com/tokeninfo");
    url.searchParams.set("id_token", idToken);
    const response = await fetch(url);
    if (!response.ok) return null;

    const data = await response.json() as { sub?: unknown };
    return typeof data.sub === "string" && data.sub.length > 0
      ? data.sub
      : null;
  } catch (error) {
    console.error(
      "Google token verification failed:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

// Authentication is intentionally optional for development. Make this mandatory
// later by rejecting when authenticated is false instead of using the fallback.
async function resolveAuth(idToken?: string): Promise<AuthContext> {
  if (idToken) {
    const userId = await verifyIdToken(idToken);
    if (userId) return { userId, authenticated: true };
  }

  return { userId: DEFAULT_USER_ID, authenticated: false };
}

function getMimeType(image: InputImage): string {
  return (image.mimeType ?? image.mime_type ?? "").trim().toLowerCase();
}

function normalizeCuisine(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return normalized.length > 0 ? normalized : undefined;
}

function validateRequest(body: unknown): CookRequest {
  if (!body || typeof body !== "object") {
    throw new RequestValidationError("Request body must be a JSON object.");
  }

  const request = body as Partial<CookRequest>;
  if (request.idToken !== undefined && typeof request.idToken !== "string") {
    throw new RequestValidationError("idToken must be a string.");
  }
  const cuisine = normalizeCuisine(request.cuisine);
  if (request.cuisine !== undefined && !cuisine) {
    throw new RequestValidationError("cuisine must not be empty.");
  }
  if (cuisine && !SUPPORTED_CUISINES.has(cuisine)) {
    throw new RequestValidationError("Unsupported cuisine.");
  }
  if (!Array.isArray(request.images)) {
    throw new RequestValidationError("images must be an array.");
  }
  if (request.images.length === 0) {
    throw new RequestValidationError("images must not be empty.");
  }
  if (request.images.length > MAX_IMAGES) {
    throw new RequestValidationError(
      `A maximum of ${MAX_IMAGES} images is allowed.`,
    );
  }

  request.images.forEach((image, index) => {
    if (!image || typeof image !== "object") {
      throw new RequestValidationError(`Image ${index} is invalid.`);
    }

    if (typeof image.base64 !== "string" || image.base64.trim().length === 0) {
      throw new RequestValidationError(
        `Image ${index} is missing base64 data.`,
      );
    }
    if (image.base64.length > MAX_BASE64_LENGTH) {
      throw new RequestValidationError(
        `Image ${index} exceeds the maximum Base64 size.`,
      );
    }

    const mimeType = getMimeType(image);
    if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
      throw new RequestValidationError(
        `Image ${index} has an unsupported MIME type.`,
      );
    }
  });

  return { ...request, cuisine } as CookRequest;
}

function buildDataUrl(image: InputImage): string {
  return `data:${getMimeType(image)};base64,${image.base64}`;
}

function emptyRecipeCollection(): Recipe[] {
  return [];
}

async function buildResponseCacheKey(request: CookRequest): Promise<string> {
  const input = JSON.stringify({
    cuisine: request.cuisine ?? "any",
    images: request.images.map((image) => ({
      mimeType: getMimeType(image),
      base64: image.base64,
    })),
  });
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

function getCachedResponse(key: string): CookAnalysisResponse | null {
  const cached = responseCache.get(key);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    responseCache.delete(key);
    return null;
  }
  return cached.value;
}

function cacheResponse(key: string, value: CookAnalysisResponse): void {
  responseCache.set(key, {
    expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
    value,
  });
  if (responseCache.size > 100) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
}

function isIngredient(value: unknown): value is Ingredient {
  if (!value || typeof value !== "object") return false;
  const ingredient = value as Partial<Ingredient>;
  return typeof ingredient.name === "string" &&
    ingredient.name.trim().length > 0 &&
    typeof ingredient.confidence === "number" &&
    Number.isFinite(ingredient.confidence) &&
    ingredient.confidence >= 0 && ingredient.confidence <= 1;
}

function validateAnalysis(
  value: unknown,
  imageCount: number,
): CookAnalysisResponse {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid model response.");
  }
  const response = value as Partial<CookAnalysisResponse>;
  if (
    typeof response.valid !== "boolean" || !Array.isArray(response.images) ||
    response.images.length !== imageCount ||
    !Array.isArray(response.ingredients)
  ) {
    throw new Error("Invalid model response shape.");
  }

  const images = response.images.map((image, expectedIndex) => {
    if (!image || typeof image !== "object") {
      throw new Error("Invalid image analysis.");
    }
    const analysis = image as Partial<ImageAnalysis>;
    if (
      analysis.index !== expectedIndex || typeof analysis.valid !== "boolean" ||
      !Array.isArray(analysis.ingredients) ||
      !analysis.ingredients.every(isIngredient) ||
      !(analysis.reason === null || typeof analysis.reason === "string")
    ) {
      throw new Error("Invalid image analysis.");
    }
    return {
      index: expectedIndex,
      valid: analysis.valid,
      ingredients: analysis.ingredients.map((item) => ({
        name: item.name.trim(),
        confidence: Math.min(1, Math.max(0, item.confidence)),
      })),
      reason: analysis.reason ?? null,
    };
  });

  const normalizedIngredients = images.filter((image) => image.valid)
    .flatMap((image) => image.ingredients.map((ingredient) => ingredient.name))
    .filter((name, index, names) => names.indexOf(name) === index);

  return {
    valid: images.every((image) => image.valid),
    images,
    ingredients: normalizedIngredients,
    recipes: emptyRecipeCollection(),
  };
}

async function analyzeIngredientImages(
  images: InputImage[],
): Promise<CookAnalysisResponse> {
  if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured.");

  const systemPrompt =
    `You are the vision component of a cooking application called Cook What I Have.

Analyze all supplied images.

Identify visible edible ingredients that could reasonably be used for cooking. This includes raw or cooked fish, seafood, meat, poultry, eggs, and other animal proteins when they are clearly presented as food or ingredients. Raw meat or fish may be valid even when uncooked; distinguish food ingredients from wounds, body parts, or graphic non-food content.

Examples: tomato, potato, onion, egg, chicken, rice, garlic, ginger, carrot, cheese, milk, bread, spices, etc.

Do not invent ingredients that are not visibly supported by the image.

An image is valid if it contains at least one reasonably recognizable edible ingredient or cooking ingredient.

An image should be invalid when it contains no recognizable cooking ingredient, is too unclear to identify anything reliably, or primarily contains unrelated objects. Explicitly reject images primarily showing raw blood, wounds, injuries, body parts, medical conditions, medicines, pills, capsules, injections, medical supplies, cleaning products, chemicals, weapons, or other unsafe/non-food objects. Do not treat medicine or medical packaging as a cooking ingredient. Graphic or disturbing content is never a valid ingredient image.

Return concise structured JSON only. Normalize obvious duplicates such as "Tomatoes" to "tomato". Keep distinctions such as "red onion" and "onion" only when useful. Confidence is recognition confidence from 0 to 1, not a mathematically calibrated probability.`;

  const content = [
    {
      type: "input_text",
      text:
        "Analyze every image and return one result per image in the original order.",
    },
    ...images.map((image) => ({
      type: "input_image",
      image_url: buildDataUrl(image),
      detail: "low",
    })),
  ];

  const response = await fetchWithTimeout(
    "https://api.openai.com/v1/responses",
    {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: [{ role: "user", content }],
      instructions: systemPrompt,
      temperature: 0,
      max_output_tokens: 1200,
      text: {
        format: {
          type: "json_schema",
          name: "cook_ingredient_analysis",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["valid", "images", "ingredients"],
            properties: {
              valid: { type: "boolean" },
              images: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["index", "valid", "ingredients", "reason"],
                  properties: {
                    index: { type: "integer", minimum: 0 },
                    valid: { type: "boolean" },
                    ingredients: {
                      type: "array",
                      items: {
                        type: "object",
                        additionalProperties: false,
                        required: ["name", "confidence"],
                        properties: {
                          name: { type: "string" },
                          confidence: {
                            type: "number",
                            minimum: 0,
                            maximum: 1,
                          },
                        },
                      },
                    },
                    reason: { type: ["string", "null"] },
                  },
                },
              },
              ingredients: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
      }),
    },
    VISION_REQUEST_TIMEOUT_MS,
  );

  console.log("OpenAI HTTP status:", response.status);
  if (!response.ok) {
    throw new Error(`OpenAI request failed with HTTP ${response.status}.`);
  }

  const data = await response.json() as {
    output_text?: unknown;
    output?: Array<{ content?: Array<{ text?: unknown }> }>;
  };
  const outputText = typeof data.output_text === "string"
    ? data.output_text
    : data.output?.flatMap((item) => item.content ?? [])
      .map((item) => typeof item.text === "string" ? item.text : "")
      .join("");
  if (!outputText) throw new Error("OpenAI returned no structured output.");

  return validateAnalysis(JSON.parse(outputText), images.length);
}

const PANTRY_INGREDIENTS = new Set(["salt", "water", "cooking oil", "oil"]);

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) &&
    value.every((item) => typeof item === "string" && item.trim().length > 0);
}

function validateRecipeArray(
  value: unknown,
  availableIngredients: string[],
  selectedCuisine?: Cuisine,
): Recipe[] {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid recipe response.");
  }

  if (!Array.isArray(value)) {
    throw new Error("Recipe response must be an array.");
  }

  const available = new Set(
    availableIngredients.map((item) => item.toLowerCase()),
  );
  const expectedCuisine = selectedCuisine && selectedCuisine !== "any"
    ? CUISINE_LABELS[selectedCuisine]
    : undefined;
  const recipes = value.map((value, index) => {
    if (!value || typeof value !== "object") {
      throw new Error("Invalid recipe.");
    }
    const recipe = value as Partial<Recipe>;
    if (
      typeof recipe.id !== "string" || recipe.id.trim().length === 0 ||
      typeof recipe.name !== "string" || recipe.name.trim().length === 0 ||
      typeof recipe.description !== "string" ||
      recipe.description.trim().length === 0 ||
      typeof recipe.cuisine !== "string" ||
      recipe.cuisine.trim().length === 0 ||
      (expectedCuisine !== undefined && recipe.cuisine !== expectedCuisine) ||
      !(recipe.imageUrl === null || typeof recipe.imageUrl === "string") ||
      !(recipe.imageSourceUrl === null ||
        typeof recipe.imageSourceUrl === "string") ||
      !Array.isArray(recipe.images) ||
      !isStringArray(recipe.usedIngredients) ||
      !isStringArray(recipe.missingIngredients) ||
      !isStringArray(recipe.optionalIngredients) ||
      typeof recipe.timeMinutes !== "number" ||
      !Number.isInteger(recipe.timeMinutes) || recipe.timeMinutes < 1 ||
      recipe.timeMinutes > 240 ||
      !["Easy", "Medium", "Hard"].includes(recipe.difficulty ?? "") ||
      typeof recipe.servings !== "number" ||
      !Number.isInteger(recipe.servings) ||
      recipe.servings < 1 || recipe.servings > 20 ||
      !Array.isArray(recipe.steps) || recipe.steps.length < 4 ||
      recipe.steps.length > 8 || !recipe.steps.every((step) =>
        typeof step === "string" && step.trim().length > 0
      )
    ) {
      throw new Error(`Invalid recipe at index ${index}.`);
    }

    if (recipe.usedIngredients.length === 0) {
      throw new Error(`Recipe at index ${index} has no used ingredients.`);
    }

    const usedIngredients = recipe.usedIngredients.map((item) =>
      item.trim()
    )
      .filter((item, itemIndex, items) => items.indexOf(item) === itemIndex);
    if (usedIngredients.some((item) => !available.has(item.toLowerCase()))) {
      throw new Error(
        `Recipe uses an undetected ingredient: ${recipe.name}.`,
      );
    }

    const missingIngredients = recipe.missingIngredients.map((item) =>
      item.trim()
    )
      .filter((item, itemIndex, items) =>
        !PANTRY_INGREDIENTS.has(item.toLowerCase()) &&
        items.indexOf(item) === itemIndex
      );

    return {
      id: recipe.id.trim(),
      name: recipe.name.trim(),
      description: recipe.description.trim(),
      cuisine: recipe.cuisine.trim(),
      imageUrl: recipe.imageUrl ?? null,
      imageSourceUrl: recipe.imageSourceUrl ?? null,
      images: [],
      usedIngredients,
      missingIngredients,
      optionalIngredients: recipe.optionalIngredients.map((item) => item.trim())
        .filter((item, itemIndex, items) => items.indexOf(item) === itemIndex),
      timeMinutes: recipe.timeMinutes,
      difficulty: recipe.difficulty as Recipe["difficulty"],
      servings: recipe.servings,
      steps: recipe.steps.map((step) => step.trim()),
    };
  });

  const seen = new Set<string>();
  return recipes.filter((recipe) => {
    const key = `${recipe.name.toLowerCase()}|${
      recipe.usedIngredients
        .map((item) => item.toLowerCase()).sort().join(",")
    }`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, MAX_RECIPE_RESULTS);
}

function buildRecipeCacheKey(
  ingredients: string[],
  selectedCuisine?: Cuisine,
): string {
  return JSON.stringify({
    cuisine: selectedCuisine ?? "any",
    ingredients: [...ingredients].map((item) => item.trim().toLowerCase())
      .sort(),
  });
}

async function generateRecipes(
  ingredients: string[],
  selectedCuisine?: Cuisine,
): Promise<Recipe[]> {
  const key = buildRecipeCacheKey(ingredients, selectedCuisine);
  const cached = recipeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    console.log("RECIPE_CACHE_HIT");
    return cached.value;
  }
  if (cached) recipeCache.delete(key);

  const existing = recipeInFlight.get(key);
  if (existing) {
    console.log("RECIPE_INFLIGHT_HIT");
    return await existing;
  }

  const generation = generateRecipesUncached(ingredients, selectedCuisine);
  recipeInFlight.set(key, generation);
  try {
    const value = await generation;
    recipeCache.set(key, {
      expiresAt: Date.now() + RECIPE_CACHE_TTL_MS,
      value,
    });
    if (recipeCache.size > 100) {
      const oldestKey = recipeCache.keys().next().value;
      if (oldestKey) recipeCache.delete(oldestKey);
    }
    return value;
  } finally {
    recipeInFlight.delete(key);
  }
}

async function generateRecipesUncached(
  ingredients: string[],
  selectedCuisine?: Cuisine,
): Promise<Recipe[]> {
  if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured.");

  const systemPrompt =
    `You are the recipe component of a cooking application called Cook What I Have.

The user photographed ingredients they already have. Generate practical beginner-friendly recipes using those ingredients. Do not force every available ingredient into every recipe; leaving some unused is expected.

Assume only salt, water, and ordinary cooking oil are available as pantry basics. Never put those pantry basics in missingIngredients. Do not silently assume meat, vegetables, dairy, sauces, or uncommon spices.

${
      selectedCuisine
        ? `Return up to ${MAX_RECIPE_RESULTS} distinct, realistic and relevant ${
          CUISINE_LABELS[selectedCuisine]
        } recipes as the ingredients reasonably support. Only return ${
          CUISINE_LABELS[selectedCuisine]
        } cuisine dishes.`
        : `Return up to ${MAX_RECIPE_RESULTS} distinct, realistic and relevant recipes as the ingredients reasonably support across cuisines worldwide. In this open mode, the cuisine field may be any genuine cuisine, including cuisines outside the user's filter list.`
    } Do not invent dishes just to increase the result count. Stop when further suggestions would be duplicates, trivial variations, unrealistic, culturally inappropriate, or require many missing ingredients. Avoid fundamentally duplicate recipes and prefer one strong representative preparation. In any mode, do not return the same fundamental dish under translated names. Assamese recipes should be genuinely Assamese-style where reasonably supported, such as bhaji, pitika, tenga, khar, simple jul/jool, or appropriate xaak preparations. Chinese may include practical Indian-Chinese home cooking when appropriate, but label it honestly.

Use only photographed ingredients in usedIngredients. Put genuinely required undetected ingredients in missingIngredients, keeping that list minimal. Put helpful but nonessential additions in optionalIngredients. Order recipes by practical usefulness and by fewer missing ingredients. Each recipe must have 4 to 8 concise cooking steps and realistic time, difficulty, and servings. Set imageUrl and imageSourceUrl to null and images to []; the server adds image-search results after recipe generation.

Normalize ingredient names and return JSON only.`;

  const response = await fetchWithTimeout(
    "https://api.openai.com/v1/responses",
    {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      instructions: systemPrompt,
      input: [{
        role: "user",
        content: [{
          type: "input_text",
          text: `Available photographed ingredients:\n${
            ingredients.join(", ")
          }`,
        }],
      }],
      temperature: 0,
      max_output_tokens: 3500,
      text: {
        format: {
          type: "json_schema",
          name: "cook_recipe_response",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["recipes"],
            properties: {
              recipes: {
                type: "array",
                items: recipeSchema(),
              },
            },
          },
        },
      },
      }),
    },
    RECIPE_REQUEST_TIMEOUT_MS,
  );

  console.log("Recipe OpenAI HTTP status:", response.status);
  if (!response.ok) {
    throw new Error(
      `Recipe OpenAI request failed with HTTP ${response.status}.`,
    );
  }

  const data = await response.json() as {
    output_text?: unknown;
    output?: Array<{ content?: Array<{ text?: unknown }> }>;
  };
  const outputText = extractOutputText(data);
  if (!outputText) {
    throw new Error("Recipe OpenAI returned no structured output.");
  }

  const structured = JSON.parse(outputText) as { recipes?: unknown };
  return validateRecipeArray(
    structured?.recipes,
    ingredients,
    selectedCuisine,
  );
}

function recipeSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: [
      "id",
      "name",
      "description",
      "cuisine",
      "imageUrl",
      "imageSourceUrl",
      "images",
      "usedIngredients",
      "missingIngredients",
      "optionalIngredients",
      "timeMinutes",
      "difficulty",
      "servings",
      "steps",
    ],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      description: { type: "string" },
      cuisine: { type: "string", minLength: 1 },
      imageUrl: { type: ["string", "null"] },
      imageSourceUrl: { type: ["string", "null"] },
      images: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["imageUrl", "imageSourceUrl"],
          properties: {
            imageUrl: { type: ["string", "null"] },
            imageSourceUrl: { type: ["string", "null"] },
          },
        },
      },
      usedIngredients: { type: "array", items: { type: "string" } },
      missingIngredients: { type: "array", items: { type: "string" } },
      optionalIngredients: { type: "array", items: { type: "string" } },
      timeMinutes: { type: "integer", minimum: 1, maximum: 240 },
      difficulty: { type: "string", enum: ["Easy", "Medium", "Hard"] },
      servings: { type: "integer", minimum: 1, maximum: 20 },
      steps: {
        type: "array",
        minItems: 4,
        maxItems: 8,
        items: { type: "string" },
      },
    },
  };
}

function extractOutputText(data: {
  output_text?: unknown;
  output?: Array<{ content?: Array<{ text?: unknown }> }>;
}): string {
  if (typeof data.output_text === "string") return data.output_text;
  return data.output?.flatMap((item) => item.content ?? [])
    .map((item) => typeof item.text === "string" ? item.text : "")
    .join("") ?? "";
}

function normalizeRecipeKey(recipeName: string, cuisine: string): string {
  return `${cuisine.trim().toLowerCase()}::${recipeName.trim().toLowerCase()}`
    .replace(/\s+/g, " ");
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function buildRecipeImageQuery(recipeName: string, cuisine: string): string {
  return `${recipeName.trim()} ${cuisine.trim()} recipe food`;
}

function isPlausibleImageUrl(value: unknown): value is string {
  if (
    typeof value !== "string" || value.startsWith("data:") ||
    value.startsWith("blob:")
  ) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !/\.gif(?:$|[?#])/i.test(url.pathname) &&
      url.hostname.length > 3 && value.length < 2048;
  } catch {
    return false;
  }
}

async function readRecipeImageCache(
  recipeKey: string,
): Promise<RecipeImage[] | null> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;

  try {
    const url = `${SUPABASE_URL}/rest/v1/recipe_image_cache?recipe_key=eq.${
      encodeURIComponent(recipeKey)
    }&select=image_url,source_url,images&limit=1`;
    const response = await fetchWithTimeout(url, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
    }, 1500);
    if (!response.ok) return null;
    const rows = await response.json() as Array<{
      image_url?: unknown;
      source_url?: unknown;
      images?: unknown;
    }>;
    const row = rows[0];
    if (!row) return null;
    if (Array.isArray(row.images)) {
      const cachedImages = row.images.filter((image): image is RecipeImage =>
        Boolean(image) && typeof image === "object" &&
        (image as RecipeImage).imageUrl !== null &&
        typeof (image as RecipeImage).imageUrl === "string"
      );
      if (cachedImages.length > 0) {
        return cachedImages.slice(0, IMAGES_PER_RECIPE);
      }
    }
    if (typeof row.image_url !== "string") return null;
    return [{
      imageUrl: row.image_url,
      imageSourceUrl: typeof row.source_url === "string"
        ? row.source_url
        : null,
    }];
  } catch {
    return null;
  }
}

async function writeRecipeImageCache(
  recipeKey: string,
  recipeName: string,
  cuisine: string,
  images: RecipeImage[],
): Promise<void> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || images.length === 0) {
    return;
  }
  const firstImage = images[0];

  try {
    const response = await fetchWithTimeout(
      `${SUPABASE_URL}/rest/v1/recipe_image_cache`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          recipe_key: recipeKey,
          recipe_name: recipeName,
          cuisine,
          image_url: firstImage.imageUrl,
          source_url: firstImage.imageSourceUrl,
          images,
        }),
      },
      1500,
    );
    if (!response.ok) {
      console.error("IMAGE_SEARCH_CACHE_WRITE_FAILURE", response.status);
    }
  } catch (error) {
    console.error(
      "IMAGE_SEARCH_CACHE_WRITE_FAILURE",
      error instanceof Error ? error.message : error,
    );
  }
}

async function findRecipeImages(
  recipeName: string,
  cuisine: string,
): Promise<RecipeImage[]> {
  const startedAt = performance.now();
  const recipeKey = normalizeRecipeKey(recipeName, cuisine);
  const query = buildRecipeImageQuery(recipeName, cuisine);
  console.log("IMAGE_SEARCH_START", `recipe=${JSON.stringify(recipeName)}`);
  try {
    const cached = await readRecipeImageCache(recipeKey);
    if (cached) {
      console.log("IMAGE_SEARCH_CACHE_HIT", recipeKey);
      console.log("IMAGE_SEARCH_SUCCESS", "source=cache");
      return cached;
    }
    console.log("IMAGE_SEARCH_CACHE_MISS", recipeKey);

    const queries = [query, recipeName.trim()];
    for (const searchQuery of [...new Set(queries)]) {
      const params = new URLSearchParams({ q: searchQuery, page_size: "5" });
      console.log("IMAGE_SEARCH_QUERY", searchQuery);
      const response = await fetchWithTimeout(
        `https://api.openverse.org/v1/images/?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        IMAGE_SEARCH_TIMEOUT_MS,
      );
      if (!response.ok) {
        console.error("IMAGE_SEARCH_FAILURE", `status=${response.status}`);
        return [];
      }

      const data = await response.json() as {
        results?: Array<{
          url?: unknown;
          thumbnail?: unknown;
          foreign_landing_url?: unknown;
        }>;
      };
      const candidates = (data.results ?? []).filter((result) =>
        isPlausibleImageUrl(result.url) || isPlausibleImageUrl(result.thumbnail)
      );
      console.log(
        "IMAGE_SEARCH_RESPONSE",
        `status=${response.status}`,
        `candidates=${candidates.length}`,
      );
      if (candidates.length === 0) continue;

      const foundImages = candidates.slice(0, IMAGES_PER_RECIPE).map((
        candidate,
      ) => ({
        imageUrl: isPlausibleImageUrl(candidate.url)
          ? candidate.url
          : isPlausibleImageUrl(candidate.thumbnail)
          ? candidate.thumbnail
          : null,
        imageSourceUrl: typeof candidate.foreign_landing_url === "string" &&
            /^https:\/\//i.test(candidate.foreign_landing_url)
          ? candidate.foreign_landing_url
          : null,
      }));
      console.log(
        "IMAGE_SEARCH_SUCCESS",
        `images=${foundImages.length}`,
      );
      await writeRecipeImageCache(recipeKey, recipeName, cuisine, foundImages);
      return foundImages;
    }

    console.log("IMAGE_SEARCH_NO_RESULT", `query=${JSON.stringify(query)}`);
    return [];
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      console.error("IMAGE_SEARCH_TIMEOUT", recipeKey);
    } else {
      console.error(
        "IMAGE_SEARCH_FAILURE",
        recipeKey,
        error instanceof Error ? error.message : error,
      );
    }
    return [];
  } finally {
    console.log(
      "IMAGE_SEARCH_DURATION",
      recipeKey,
      Math.round(performance.now() - startedAt),
    );
  }
}

async function enrichRecipesWithImages(recipes: Recipe[]): Promise<Recipe[]> {
  const uniqueKeys = [
    ...new Set(
      recipes.map((recipe) => normalizeRecipeKey(recipe.name, recipe.cuisine)),
    ),
  ];
  const images = new Map<string, RecipeImage[]>();
  let nextIndex = 0;

  const worker = async (): Promise<void> => {
    while (true) {
      const index = nextIndex++;
      if (index >= uniqueKeys.length) return;
      const key = uniqueKeys[index];
      const recipe = recipes.find((item) =>
        normalizeRecipeKey(item.name, item.cuisine) === key
      );
      if (recipe) {
        images.set(key, await findRecipeImages(recipe.name, recipe.cuisine));
      }
    }
  };

  const workerCount = Math.min(IMAGE_SEARCH_CONCURRENCY, uniqueKeys.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return recipes.map((recipe) => {
    const recipeImages = images.get(
      normalizeRecipeKey(recipe.name, recipe.cuisine),
    ) ?? [];
    const firstImage = recipeImages[0];
    return {
      ...recipe,
      images: recipeImages,
      imageUrl: firstImage?.imageUrl ?? null,
      imageSourceUrl: firstImage?.imageSourceUrl ?? null,
    };
  });
}

async function handleRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("", { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  const startedAt = performance.now();
  console.log("Cook request received");

  try {
    const body = await req.json();
    const request = validateRequest(body);
    console.log("requested cuisine:", request.cuisine ?? "any");
    console.log("submitted images:", request.images.length);
    await resolveAuth(request.idToken);
    const responseCacheKey = await buildResponseCacheKey(request);
    const cachedResponse = getCachedResponse(responseCacheKey);
    if (cachedResponse) {
      console.log("COOK_CACHE_HIT");
      return jsonResponse(cachedResponse);
    }

    const visionStartedAt = performance.now();
    const analysis = await analyzeIngredientImages(request.images);
    console.log(
      "VISION_DURATION:",
      Math.round(performance.now() - visionStartedAt),
    );
    const validImageCount = analysis.images.filter((image) =>
      image.valid
    ).length;
    console.log("Cook valid image count:", validImageCount);
    console.log("Cook detected ingredient count:", analysis.ingredients.length);

    if (analysis.ingredients.length === 0) {
      console.log("returned recipes:", 0);
      console.log(
        "COOK_TOTAL:",
        Math.round(performance.now() - startedAt),
      );
      cacheResponse(responseCacheKey, analysis);
      return jsonResponse(analysis);
    }

    const recipeStartedAt = performance.now();
    try {
      analysis.recipes = await generateRecipes(
        analysis.ingredients,
        request.cuisine,
      );
      const recipeCount = analysis.recipes.length;
      console.log(
        "RECIPE_DURATION:",
        Math.round(performance.now() - recipeStartedAt),
      );
      console.log("returned recipes:", recipeCount);
    } catch (recipeError) {
      console.error(
        "Recipe generation error:",
        recipeError instanceof Error ? recipeError.message : recipeError,
      );
      analysis.recipes = emptyRecipeCollection();
      analysis.recipeGenerationError = true;
      console.log(
        "RECIPE_DURATION:",
        Math.round(performance.now() - recipeStartedAt),
      );
      console.log("returned recipes:", 0);
    }

    if (
      ENRICH_RECIPE_IMAGES && !analysis.recipeGenerationError &&
      analysis.recipes.length > 0
    ) {
      try {
        analysis.recipes = await enrichRecipesWithImages(analysis.recipes);
      } catch (imageError) {
        console.error(
          "IMAGE_SEARCH_FAILURE",
          imageError instanceof Error ? imageError.message : imageError,
        );
        analysis.recipes = analysis.recipes.map((recipe) => ({
          ...recipe,
          imageUrl: null,
          imageSourceUrl: null,
          images: [],
        }));
      }
      console.log(
        "recipes with images:",
        analysis.recipes.filter((recipe) => recipe.imageUrl !== null).length,
      );
    } else if (!analysis.recipeGenerationError && analysis.recipes.length > 0) {
      console.log("IMAGE_SEARCH_SKIPPED", "recipe response is not blocked");
    }

    console.log(
      "COOK_TOTAL:",
      Math.round(performance.now() - startedAt),
    );
    cacheResponse(responseCacheKey, analysis);
    return jsonResponse(analysis);
  } catch (error) {
    console.error(
      "Cook request error:",
      error instanceof Error ? error.message : error,
    );
    console.log(
      "COOK_TOTAL:",
      Math.round(performance.now() - startedAt),
    );
    if (
      error instanceof SyntaxError || error instanceof RequestValidationError
    ) {
      return jsonResponse({
        error: error instanceof Error ? error.message : "invalid_request",
      }, 400);
    }
    return jsonResponse({ error: "ingredient_analysis_failed" }, 502);
  }
}

// Read these values at startup so missing deployment configuration is visible
// without exposing any secret values in logs. SUPABASE values are reserved for
// the authentication/user pipeline and are intentionally not used for credits.
void SUPABASE_URL;
void SUPABASE_SERVICE_ROLE_KEY;

Deno.serve(handleRequest);
