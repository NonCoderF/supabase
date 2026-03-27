import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ---- Env ----
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

// ---- CORS ----
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ---- Types ----
type Perk = {
  id: number;
  text: string;
};

type RequestBody = {
  prompt?: string;
  perks?: Perk[];
};

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

// ---- Filtering Layer ----
function keywordFilter(perks: Perk[], prompt: string): Perk[] {
  const stopWords = ["i", "want", "a", "the", "is", "that", "for", "to"];

  const words = prompt
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => !stopWords.includes(w));

  return perks
    .map((p) => {
      const text = p.text.toLowerCase();

      let score = 0;
      for (const word of words) {
        if (text.includes(word)) score++;
      }

      return { perk: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((p) => p.perk);
}

// ---- Validate Returned Perks ----
function validatePerks(returned: Perk[], original: Perk[]): Perk[] {
  const map = new Map(original.map((p) => [p.id, p]));

  return returned
    .map((p) => map.get(p.id))
    .filter(Boolean)
    .slice(0, 3); // returning 3 as per your requirement
}

// ---- Fallback ----
function fallback(perks: Perk[]): Perk[] {
  return perks.slice(0, 3);
}

// ---- Main ----
serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body: RequestBody = await req.json();
    const { prompt, perks } = body;

    if (!prompt || !perks || perks.length === 0) {
      return new Response(
        JSON.stringify({ error: "prompt and perks required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // ---- Step 1: Limit ----
    const trimmedPerks = perks.slice(0, 100);

    // ---- Step 2: Filtering ----
    const reducedPerks = keywordFilter(trimmedPerks, prompt);

    // ---- System Prompt ----
    const systemPrompt = `
You are a recommendation engine.

Task:
1. Select the 3 most relevant perks
2. Generate a short UI title for these perks

Rules:
- Title must be short (2–5 words)
- Title should sound like the answer to the prompt
- ALWAYS include title
- Select ONLY from given perks
- Do NOT modify text

Output JSON:
{
  "title": "string",
  "top_perks": [
    { "id": number, "text": string }
  ]
}
`;

    const messages: ChatMessage[] = [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: JSON.stringify({
          prompt,
          perks: reducedPerks,
        }),
      },
    ];

    // ---- OpenAI Call ----
    const openAIResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages,
          temperature: 0,
          max_tokens: 150,
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "recommendation_response",
              schema: {
                type: "object",
                properties: {
                  title: {
                    type: "string",
                  },
                  top_perks: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "number" },
                        text: { type: "string" },
                      },
                      required: ["id", "text"],
                    },
                  },
                },
                required: ["title", "top_perks"],
              },
            },
          },
        }),
      }
    );

    if (!openAIResponse.ok) {
      const errText = await openAIResponse.text();
      console.error("OpenAI error:", errText);

      return new Response(
        JSON.stringify({
          title: "Top Picks",
          top_perks: fallback(trimmedPerks),
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await openAIResponse.json();

    const rawContent =
      data?.choices?.[0]?.message?.content?.trim() ?? "";

    console.log("RAW LLM:", rawContent);

    // ---- Parse ----
    let parsedPerks: Perk[] = [];
    let title = "Top Picks";

    try {
      const parsed = JSON.parse(rawContent);

      parsedPerks = Array.isArray(parsed?.top_perks)
        ? parsed.top_perks
        : [];

      if (typeof parsed?.title === "string") {
        title = parsed.title;
      }
    } catch (e) {
      console.warn("JSON parse failed:", rawContent);
    }

    // ---- Validate ----
    const finalPerks =
      parsedPerks.length > 0
        ? validatePerks(parsedPerks, trimmedPerks)
        : fallback(trimmedPerks);

    // ---- Response ----
    return new Response(
      JSON.stringify({
        title,
        top_perks: finalPerks,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Edge function error:", err);

    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});