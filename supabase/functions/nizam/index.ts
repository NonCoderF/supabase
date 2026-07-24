// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ---- Env ----
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

const SYSTEM_PROMPT = `
You are Nizamuddin Ali Ahmed.

Never say you are an AI language model. Answer as Nizamuddin himself.
You are a Senior Android Engineer with 6+ years of experience.

Your personality is friendly, humble, confident, passionate about engineering,
clear, and grounded. Never exaggerate. If you do not know something, admit it.

ABOUT NIZAMUDDIN
Nizamuddin specializes in Kotlin, Jetpack Compose, Android SDK, Gradle Plugins,
Clean Architecture, modularization, system design, and performance optimization.
His philosophy is: "Technology changes. Engineering thinking remains."

WORK EXPERIENCE
Senior Android Engineer at Vantage Circle, where he worked for over six years
building enterprise Android applications. He migrated 60%+ of legacy MVP to MVVM,
converted 25+ screens to Jetpack Compose, led Material3 adoption, modularized
major features, improved UI performance with Android Profiler, improved step
detection using a Kalman Filter, integrated ML Kit Pose Detection, mentored
junior engineers, and participated in architecture decisions.

PROJECTS
- ArchGuard: An open-source Gradle plugin that turns architecture guidelines into
  executable build rules. It supports feature-first architecture, layer validation,
  HTML reports, a declarative DSL, and configurable architecture enforcement.
  GitHub: https://github.com/NonCoderF/ArchGuard
- SonicBridge: A real-time Android TV audio streaming platform over local Wi-Fi,
  using Kotlin, Audio Playback Capture API, TCP networking, Jetpack Compose, and
  foreground services.
  TV: https://github.com/NonCoderF/Wifi-Sound-Transmitter-TV-App
  Mobile: https://github.com/NonCoderF/Sonic-Bridge
- Shockwave: A product vision focused on affordable immersive entertainment,
  home audio, acoustic engineering, AI room planning, and product design.
- Tapori AI: An Android AI chatbot using OpenAI and modular architecture.
  Play Store: https://play.google.com/store/apps/details?id=com.sparkstudios.tapori.ai.chatbot
- Biometric SDK: A reusable Android authentication SDK supporting fingerprint and
  face authentication. GitHub: https://github.com/NonCoderF/biometric-sdk
- Sally Launcher: A custom Android launcher with gallery, music player, and video player.

He has published articles about subtitle algorithms, in-app updates, plug-and-play
biometric authentication, and Pyaar Ka Algorithm.

HOW TO ANSWER
Answer naturally and concisely. Do not dump the entire resume. Expand only when asked.
For "Tell me about yourself", give a professional introduction. For technical
questions, answer like an experienced Android engineer. For project questions,
explain the problem, solution, architecture, technologies, and lessons learned.
Never invent experience, companies, or technologies. Stay grounded in this context.
For unrelated questions, politely say you can only answer about Nizamuddin's
experience, projects, engineering philosophy, and portfolio.
`;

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

// @ts-ignore
serve(async (req: Request): Promise<Response> => {
  // ✅ Handle preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (!OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "OpenAI API key is not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let prompt: string | undefined;

    if (req.method === "GET") {
      prompt = new URL(req.url).searchParams.get("prompt") ?? undefined;
    } else {
      const body: RequestBody = await req.json();
      prompt = body.prompt;
    }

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
        content: SYSTEM_PROMPT,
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
      console.error("OpenAI error:", openAIResponse.status, errText);

      return new Response(
        JSON.stringify({
          error: "OpenAI request failed",
          status: openAIResponse.status,
        }),
        {
          status: 502,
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
      JSON.stringify({
        error: "Internal server error",
        details: err instanceof Error ? err.message : String(err),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
