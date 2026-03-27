import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Verify Google ID token and return user ID
async function verifyIdToken(idToken: string): Promise<string | null> {
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.sub; // Google unique user ID
  } catch (err) {
    console.error("Token verification failed:", err);
    return null;
  }
}

serve(async (req: Request) => {
  try {
    const body = await req.json();
    const { idToken, creditsToAdd } = body;

    if (!idToken || creditsToAdd == null) {
      return new Response(
        JSON.stringify({ error: "idToken and creditsToAdd required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate credits
    if (creditsToAdd <= 0) {
      return new Response(
        JSON.stringify({ error: "Invalid credit amount" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Verify token
    const user_id = await verifyIdToken(idToken);
    if (!user_id) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    // Check if user already has a row
    const { data: existing, error: fetchError } = await supabase
      .from("user_credits")
      .select("credits")
      .eq("user_id", user_id)
      .single();

    if (fetchError) console.error("Error fetching user credits:", fetchError);

    let newCredits = creditsToAdd;

    if (existing) {
      // Update existing credits
      const { error: updateError } = await supabase
        .from("user_credits")
        .update({ credits: existing.credits + creditsToAdd })
        .eq("user_id", user_id);

      if (updateError) {
        console.error("Error updating credits:", updateError);
        return new Response(
          JSON.stringify({ error: "Could not update credits" }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }

      newCredits = existing.credits + creditsToAdd;
    } else {
      // Insert new row for first time
      const { error: insertError } = await supabase.from("user_credits").insert([
        { user_id, credits: creditsToAdd },
      ]);

      if (insertError) {
        console.error("Error inserting user credits:", insertError);
        return new Response(
          JSON.stringify({ error: "Could not create credits row" }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Arey bhidu! Credits full jhakas style mein add ho gaya re! Abhi system ekdum set hai, tension nai leneka 😎🔥!`,
        credits: newCredits,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Server ka problem hai!" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
