import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const GOOGLE_API_KEY = Deno.env.get("GOOGLE_API_KEY");
const ADMIN_SECRET = Deno.env.get("ADMIN_SECRET");

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-admin-secret, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

// 🔥 Fetch Google Photo
async function fetchPhoto(userId: string) {
  try {
    const res = await fetch(
      `https://people.googleapis.com/v1/people/${userId}?personFields=photos&key=${GOOGLE_API_KEY}`
    );

    if (!res.ok) return { userId, photo: null };

    const data = await res.json();

    return {
      userId,
      photo: data?.photos?.[0]?.url || null,
    };
  } catch {
    return { userId, photo: null };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 🔐 Admin Auth
    const url = new URL(req.url);
    const auth =
      req.headers.get("x-admin-secret") ||
      url.searchParams.get("secret");

    if (!ADMIN_SECRET || auth !== ADMIN_SECRET) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // =========================================================
    // 🔥 STEP 1: FETCH ALL DATA (NO LIMIT ISSUE)
    // =========================================================
    let allMessages: any[] = [];
    let from = 0;
    const pageSize = 1000;

    while (true) {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("user_id, role, content, created_at")
        .order("created_at", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) throw error;

      if (!data || data.length === 0) break;

      allMessages.push(...data);

      if (data.length < pageSize) break;

      from += pageSize;
    }

    console.log("TOTAL MESSAGES:", allMessages.length);

    // =========================================================
    // 🔥 STEP 2: GROUP BY USER (FLAT CHATS)
    // =========================================================
    const chatsByUser: Record<string, any[]> = {};
    const usersSet = new Set<string>();

    for (const m of allMessages) {
      const userId = m.user_id?.trim();
      if (!userId) continue;

      usersSet.add(userId);

      if (!chatsByUser[userId]) {
        chatsByUser[userId] = [];
      }

      chatsByUser[userId].push({
        user_id: userId,
        role: m.role,
        content: m.content,
        created_at: m.created_at,
      });
    }

    // =========================================================
    // 🔥 STEP 3: FETCH PHOTOS
    // =========================================================
    const userIds = Array.from(usersSet);

    const profiles = await Promise.all(
      userIds.map((id) => fetchPhoto(id))
    );

    // =========================================================
    // 🔥 STEP 4: FINAL RESPONSE (YOUR FORMAT)
    // =========================================================
    const result = profiles.map((p) => ({
      userId: p.userId,
      photo: p.photo,
      chats: chatsByUser[p.userId] || [],
    }));

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("ERROR:", err);

    return new Response(JSON.stringify({ error: "Server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});