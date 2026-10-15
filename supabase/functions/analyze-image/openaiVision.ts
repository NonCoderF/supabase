import type { ImageAnalysis } from "./types.ts";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = "gpt-4o-mini";

export type VisionInput = {
  source: string;
  mediaType?: string;
};

export type VisionProviderError = Error & {
  status?: number;
  kind?: "timeout" | "api" | "empty" | "invalid_json";
  providerMessage?: string;
};

const schemaInstruction = `Analyze this image carefully.
Read any visible text and determine what the image represents.
Identify the primary subject as accurately as possible. It could be a product, electronic device, book, document, receipt, medicine package, food item, poster, business card, vehicle, object, screenshot, or something else.
Extract useful information visible in the image and use your knowledge to provide helpful details about the identified subject.
Do not invent information when identification is uncertain. If the image cannot be identified confidently, use category "other", explain the uncertainty in summary, leave extractedText empty if needed, and use a null or low confidence.

Return only a JSON object with exactly this shape:
{
  "category": "electronics|book|document|receipt|medicine|food|poster|business_card|vehicle|product|screenshot|object|photo|other",
  "title": "short human-readable title",
  "summary": "concise description of the image and its useful content",
  "extractedText": "all readable text, or an empty string when there is none",
  "details": { "any_useful_key": "value" },
  "confidence": 0.0
}
Use an empty object for details when no structured values can be extracted. Details are dynamic: choose keys appropriate to the image, such as merchant/date/total for a receipt, author/publisher for a book, or brand/model/type for a product. Values may be strings, numbers, booleans, null, arrays, or nested objects when useful. Confidence must be between 0 and 1, or null when it is not meaningful. Do not invent unreadable text or facts.`;

const createProviderError = (
  message: string,
  kind: VisionProviderError["kind"],
  status?: number,
  providerMessage?: string,
): VisionProviderError => {
  const error = new Error(message) as VisionProviderError;
  error.kind = kind;
  error.status = status;
  error.providerMessage = providerMessage;
  return error;
};

const parseJsonObject = (content: string): unknown => {
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw createProviderError("The AI returned malformed JSON.", "invalid_json");
  }
};

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value.trim() : fallback;

const asDetails = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
};

const normalizeAnalysis = (value: unknown): ImageAnalysis => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw createProviderError("The AI returned an invalid analysis object.", "invalid_json");
  }
  const record = value as Record<string, unknown>;
  const confidence = typeof record.confidence === "number" && Number.isFinite(record.confidence)
    ? Math.min(1, Math.max(0, record.confidence))
    : null;
  const analysis: ImageAnalysis = {
    category: asString(record.category, "other"),
    title: asString(record.title, "Image analysis"),
    summary: asString(record.summary, "The image could not be identified confidently."),
    extractedText: asString(record.extractedText),
    details: asDetails(record.details),
    confidence,
  };
  return analysis;
};

export const parseVisionResponse = (content: string): ImageAnalysis =>
  normalizeAnalysis(parseJsonObject(content));

export const analyzeWithOpenAI = async (
  apiKey: string,
  input: VisionInput,
  options: { timeoutMs?: number; model?: string } = {},
): Promise<ImageAnalysis> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 45_000);
  const imageUrl = input.source;

  try {
    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: options.model ?? Deno.env.get("OPENAI_VISION_MODEL") ?? DEFAULT_MODEL,
        messages: [{
          role: "user",
          content: [
            { type: "text", text: `Analyze this image for OCR and useful structured information.\n\n${schemaInstruction}` },
            { type: "image_url", image_url: { url: imageUrl, detail: "high" } },
          ],
        }],
        max_tokens: 900,
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const responseText = await response.text();
      let providerMessage = responseText.slice(0, 1000);
      try {
        const providerBody = JSON.parse(responseText);
        providerMessage = providerBody?.error?.message ?? providerMessage;
      } catch {
        // Keep the truncated response text for non-JSON provider errors.
      }
      console.error("analyze-image: OpenAI request failed", {
        status: response.status,
        model: options.model ?? Deno.env.get("OPENAI_VISION_MODEL") ?? DEFAULT_MODEL,
        providerMessage,
      });
      throw createProviderError(
        "The AI provider rejected the image analysis request.",
        "api",
        response.status,
        providerMessage,
      );
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw createProviderError("The AI provider returned no analysis.", "empty");
    }
    return parseVisionResponse(content);
  } catch (error) {
    if ((error as Error).name === "AbortError") {
      throw createProviderError("The AI analysis timed out.", "timeout");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};
