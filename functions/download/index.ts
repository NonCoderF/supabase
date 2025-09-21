import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Guest user ka default ID
const GUEST_USER_ID = "113699123847598345560";

async function verifyIdToken(idToken: string): Promise<string | null> {
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.sub ?? null;
  } catch (err) {
    console.error("Token verification failed:", err);
    return null;
  }
}

serve(async (req: Request) => {
  try {
    const body = await req.json().catch(() => ({})); // agar empty body aayi toh {}

    const { idToken } = body as { idToken?: string };

    let user_id: string = GUEST_USER_ID;

    if (idToken) {
      const verifiedId = await verifyIdToken(idToken);
      if (verifiedId) {
        user_id = verifiedId;
      }
    }

    // Fetch chats for this user
    const { data: chats, error } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("user_id", user_id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching chats:", error);
      return new Response(
        JSON.stringify({ error: "Could not fetch chats" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, user_id, chats: chats ?? [] }),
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
