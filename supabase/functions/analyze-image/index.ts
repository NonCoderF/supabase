// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { analyzeWithOpenAI, type VisionInput, type VisionProviderError } from "./openaiVision.ts";
import type { AnalyzeImageFailure, AnalyzeImageResponse } from "./types.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_REQUEST_BYTES = 10 * 1024 * 1024;
const ALLOWED_MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const failure = (status: number, code: string, message: string): Response => {
  const body: AnalyzeImageFailure = { success: false, error: { code, message } };
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
};

const success = (response: AnalyzeImageResponse): Response => new Response(JSON.stringify(response), {
  status: 200,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

const asDataUrl = (bytes: Uint8Array, mediaType: string): string => {
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return `data:${mediaType};base64,${btoa(binary)}`;
};

const readImage = async (req: Request): Promise<VisionInput> => {
  const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) throw new RequestError("IMAGE_TOO_LARGE", "Image request is too large.", 413);

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const image = form.get("image") ?? form.get("file");
    if (!(image instanceof File)) throw new RequestError("IMAGE_REQUIRED", "Attach an image in the 'image' form field.", 400);
    if (!ALLOWED_MEDIA_TYPES.has(image.type)) throw new RequestError("UNSUPPORTED_IMAGE", "Use a JPEG, PNG, WebP, or GIF image.", 415);
    if (image.size > MAX_IMAGE_BYTES) throw new RequestError("IMAGE_TOO_LARGE", "Image must be 8 MB or smaller.", 413);
    return { source: asDataUrl(new Uint8Array(await image.arrayBuffer()), image.type), mediaType: image.type };
  }

  if (contentType.includes("application/json")) {
    const body = await req.json() as { imageUrl?: unknown; imageBase64?: unknown };
    if (typeof body.imageUrl === "string" && /^https:\/\//i.test(body.imageUrl)) return { source: body.imageUrl };
    if (typeof body.imageBase64 === "string") {
      const match = body.imageBase64.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
      if (!match) throw new RequestError("INVALID_IMAGE", "imageBase64 must be a valid image data URL.", 400);
      const encodedBytes = Math.ceil(match[2].replace(/\s/g, "").length * 3 / 4);
      if (encodedBytes > MAX_IMAGE_BYTES) throw new RequestError("IMAGE_TOO_LARGE", "Image must be 8 MB or smaller.", 413);
      return { source: `data:${match[1].toLowerCase()};base64,${match[2].replace(/\s/g, "")}`, mediaType: match[1].toLowerCase() };
    }
    throw new RequestError("IMAGE_REQUIRED", "Provide imageUrl or imageBase64.", 400);
  }

  throw new RequestError("UNSUPPORTED_CONTENT_TYPE", "Use multipart/form-data or application/json.", 415);
};

class RequestError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
  }
}

const handleRequest = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return failure(405, "METHOD_NOT_ALLOWED", "Use POST for image analysis.");
  if (!OPENAI_API_KEY) {
    console.error("analyze-image: OPENAI_API_KEY is not configured");
    return failure(500, "SERVER_CONFIGURATION_ERROR", "Image analysis is not configured.");
  }

  const requestId = crypto.randomUUID();
  try {
    const image = await readImage(req);
    console.log("analyze-image: request received", { requestId, input: image.mediaType ? "upload" : "url" });
    const analysis = await analyzeWithOpenAI(OPENAI_API_KEY, image);
    console.log("analyze-image: request completed", { requestId, category: analysis.category });
    return success({ success: true, analysis });
  } catch (error) {
    if (error instanceof RequestError) return failure(error.status, error.code, error.message);
    const providerError = error as VisionProviderError;
    console.error("analyze-image: request failed", {
      requestId,
      kind: providerError.kind ?? "unexpected",
      status: providerError.status,
      message: providerError.message,
      providerMessage: providerError.providerMessage,
    });
    if (providerError.kind === "timeout") return failure(504, "AI_ANALYSIS_TIMEOUT", "Image analysis timed out.");
    if (providerError.kind === "empty" || providerError.kind === "invalid_json") return failure(502, "AI_ANALYSIS_INVALID_RESPONSE", "The AI returned an unusable analysis.");
    return failure(502, "AI_ANALYSIS_FAILED", "Unable to analyse image.");
  }
};

serve(handleRequest);
