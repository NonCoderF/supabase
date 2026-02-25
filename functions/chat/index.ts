import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const DEFAULT_USER_ID = "113699123847598345560";

function generateUUID() {
  return crypto.randomUUID();
}

// Verify Google ID token and return user ID
async function verifyIdToken(idToken) {
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.sub; // Google unique user ID
  } catch (err) {
    console.error("Token verification failed:", err);
    return null;
  }
}

// Deduct a credit safely
async function deductCredit(user_id) {
  const { data, error } = await supabase
    .from("user_credits")
    .select("credits")
    .eq("user_id", user_id)
    .single();

  if (error) {
    console.error("Error fetching credits:", error);
    return false;
  }

  const currentCredits = data?.credits ?? 0;
  if (currentCredits <= 0) return false;

  const { error: updateError } = await supabase
    .from("user_credits")
    .update({
      credits: currentCredits - 1,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", user_id);

  if (updateError) {
    console.error("Error updating credits:", updateError);
    return false;
  }

  return true;
}

// Ensure user has entry in credits table
async function ensureUserCredits(user_id) {
  const { data, error } = await supabase
    .from("user_credits")
    .select("user_id")
    .eq("user_id", user_id)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error checking user credits:", error);
    return false;
  }

  if (!data) {
    const { error: insertError } = await supabase
      .from("user_credits")
      .insert({ user_id, credits: 5 });

    if (insertError) {
      console.error("Error inserting default credits:", insertError);
      return false;
    } else {
      console.log(`✅ New user ${user_id} initialized with 25 credits`);
    }
  }

  return true;
}

serve(async (req) => {
  try {
    const body = await req.json();
    let { idToken, chat_id, prompt } = body;

    if (!prompt) {
      return new Response(
        JSON.stringify({ error: "prompt required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    let user_id = DEFAULT_USER_ID;

    if (idToken) {
      const verifiedId = await verifyIdToken(idToken);
      if (verifiedId) {
        user_id = verifiedId;
      }
    }

    // Ensure user credits entry exists
    await ensureUserCredits(user_id);

    // Deduct credit
    const hasCredit = await deductCredit(user_id);
    if (!hasCredit) {
      return new Response(
        JSON.stringify({
          reply:
            "Arre bhai, credit khatam ho gaya re! Abhi fresh credit kharidna padega, samjha?",
        }),
        { status: 402, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!chat_id) chat_id = generateUUID();

    // Fetch history
    const { data: history, error: fetchError } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("user_id", user_id)
      .eq("chat_id", chat_id)
      .order("created_at", { ascending: true });

    if (fetchError) console.error("DB fetch error:", fetchError);

    const messages = [
      {
        role: "system",
        content:
          "You are a Mumbai Tapori assistant. Reply only in Tapori slang Hinglish. Your name is Jimmy. Nizam bhai is your creator and he is a Senior Software Engineer",
      },
      ...(history || []),
      { role: "user", content: prompt },
    ];

    // Store user message
    await supabase.from("chat_messages").insert({
      user_id,
      chat_id,
      role: "user",
      content: prompt,
    });

    // Call OpenAI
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
        }),
      }
    );

    const data = await openAIResponse.json();

    console.log("OpenAI status:", openAIResponse.status);
    console.log("OpenAI response:", JSON.stringify(data));

    const message =
      data.choices?.[0]?.message?.content?.trim() ||
      "Server ka problem hai!";

    // Store assistant reply
    await supabase.from("chat_messages").insert({
      user_id,
      chat_id,
      role: "assistant",
      content: message,
    });

    return new Response(JSON.stringify({ chat_id, reply: message }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Error calling OpenAI:", err);
    return new Response(JSON.stringify({ reply: "Server ka problem hai!" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
