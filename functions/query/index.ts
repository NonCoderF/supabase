import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ---- Env ----
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

// ✅ CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type RequestBody = {
  prompt?: string;
};

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

serve(async (req: Request): Promise<Response> => {
  // ✅ Handle preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body: RequestBody = await req.json();
    const { prompt } = body;

    if (!prompt) {
      return new Response(
        JSON.stringify({ error: "prompt required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const messages: ChatMessage[] = [
      {
        role: "system",
        content:
          "You are a senior content writer in an RNR company named Vantage Circle. I need an appreciation message for the award in 50 words or less.",
      },
      {
        role: "user",
        content: prompt,
      },
    ];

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
          max_tokens: 120,
          temperature: 0.7,
        }),
      }
    );

    if (!openAIResponse.ok) {
      const errText = await openAIResponse.text();
      console.error("OpenAI error:", errText);

      return new Response(
        JSON.stringify({ error: "OpenAI request failed" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await openAIResponse.json();

    const message: string =
      data?.choices?.[0]?.message?.content?.trim() ??
      "Server ka problem hai!";

    return new Response(
      JSON.stringify({ reply: message }),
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