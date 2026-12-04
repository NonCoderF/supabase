import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BUCKET = "exercises";
const DEFAULT_SIGNED_URL_EXPIRES_IN = 3600;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

type RequestBody = { filename?: unknown };

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

export function isSafeFilename(filename: unknown): filename is string {
  return (
    typeof filename === "string" &&
    filename.length > 0 &&
    filename.trim().length > 0 &&
    !filename.includes("..") &&
    !filename.includes("\\") &&
    !filename.startsWith("/") &&
    !filename.endsWith("/") &&
    !filename.split("/").some((part) => part.length === 0)
  );
}

export function filenameFromGetPath(requestUrl: string): string | null {
  const pathname = new URL(requestUrl).pathname;
  const functionMarker = "/exercise-video";
  const markerIndex = pathname.lastIndexOf(functionMarker);
  const suffix = markerIndex >= 0
    ? pathname.slice(markerIndex + functionMarker.length)
    : pathname;
  if (!suffix || suffix === "/") return null;

  const encodedFilename = suffix.startsWith("/") ? suffix.slice(1) : suffix;
  try {
    return decodeURIComponent(encodedFilename);
  } catch {
    return null;
  }
}

function isPublicBucket(): boolean {
  return (Deno.env.get("EXERCISE_VIDEO_BUCKET_PUBLIC") ?? "false").toLowerCase() === "true";
}

function signedUrlExpiry(): number {
  const value = Number(Deno.env.get("EXERCISE_VIDEO_SIGNED_URL_EXPIRES_IN"));
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_SIGNED_URL_EXPIRES_IN;
}

async function publicObjectExists(url: string): Promise<boolean> {
  const response = await fetch(url, { headers: { Range: "bytes=0-0" } });
  return response.ok;
}

async function handleRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST" && req.method !== "GET") {
    return jsonResponse({ success: false, message: "Use GET or POST." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.");
    return jsonResponse({ success: false, message: "Exercise video service is not configured" }, 500);
  }

  let filename: unknown;
  if (req.method === "GET") {
    filename = filenameFromGetPath(req.url);
  } else {
    let body: RequestBody | null;
    try {
      body = await req.json() as RequestBody;
    } catch {
      return jsonResponse({ success: false, message: "Request body must be valid JSON" }, 400);
    }
    filename = body?.filename;
  }

  if (!isSafeFilename(filename)) {
    return jsonResponse({ success: false, message: "filename must be a non-empty filename without path traversal" }, 400);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    let url: string;

    if (isPublicBucket()) {
      url = supabase.storage.from(BUCKET).getPublicUrl(filename).data.publicUrl;
      if (!(await publicObjectExists(url))) {
        return jsonResponse({ success: false, message: "Exercise video not found" }, 404);
      }
    } else {
      const result = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(filename, signedUrlExpiry());
      if (result.error || !result.data?.signedUrl) {
        console.error("Storage signed URL error:", result.error?.message ?? "URL not returned");
        return jsonResponse({ success: false, message: "Exercise video not found" }, 404);
      }
      url = result.data.signedUrl;
    }

    if (req.method === "GET") return Response.redirect(url, 302);

    return jsonResponse({ success: true, filename, url, mimeType: "video/mp4" });
  } catch (error) {
    console.error("Exercise video storage error:", error);
    return jsonResponse({ success: false, message: "Unable to retrieve exercise video" }, 500);
  }
}

serve(handleRequest);
