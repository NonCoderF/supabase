import { API_URLS } from "./urls.ts";

export type SearchSource = {
  title: string;
  url: string;
  snippet: string;
};

export type SearchImage = {
  type: "image";
  url: string;
  thumbnailUrl: string;
  title: string;
  alt: string;
  sourceUrl: string;
  width?: number;
  height?: number;
};

export type ExternalSearchResult = {
  query: string;
  provider: "google-custom-search";
  sources: SearchSource[];
  media: SearchImage[];
  evidenceStatus: "sources_available" | "insufficient" | "conflicting";
  cached: boolean;
};

const GOOGLE_KEY = Deno.env.get("GOOGLE_SEARCH_API_KEY");
const GOOGLE_ENGINE = Deno.env.get("GOOGLE_SEARCH_ENGINE_ID");
const TIMEOUT_MS = Number(Deno.env.get("GOOGLE_SEARCH_TIMEOUT_MS") ?? "4500");
const CACHE_TTL_MS = Number(Deno.env.get("GOOGLE_SEARCH_CACHE_TTL_MS") ?? "300000");
const cache = new Map<string, { expiresAt: number; value: ExternalSearchResult }>();

const validHttps = (value: unknown): value is string =>
  typeof value === "string" && /^https:\/\/[^\s<>"']+$/i.test(value);

const compact = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

const withTimeout = async <T>(task: (signal: AbortSignal) => Promise<T>): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await task(controller.signal);
  } finally {
    clearTimeout(timer);
  }
};

const dateRestrict = (query: string): string | undefined => {
  if (/\b(today|current|latest|recent|newest|news|this week)\b/i.test(query)) return "d7";
  if (/\b(updated|this month)\b/i.test(query)) return "d30";
  return undefined;
};

const googleUrl = (query: string, image = false): URL => {
  const url = new URL(API_URLS.search.googleCustomSearch);
  url.searchParams.set("key", GOOGLE_KEY ?? "");
  url.searchParams.set("cx", GOOGLE_ENGINE ?? "");
  url.searchParams.set("q", query);
  url.searchParams.set("num", "6");
  url.searchParams.set("safe", "active");
  const restriction = dateRestrict(query);
  if (restriction) url.searchParams.set("dateRestrict", restriction);
  if (image) url.searchParams.set("searchType", "image");
  return url;
};

const fetchJson = async (url: URL): Promise<Record<string, unknown>> => {
  const response = await withTimeout((signal) => fetch(url, { headers: { Accept: "application/json" }, signal }));
  if (!response.ok) throw new Error(`Google Search returned ${response.status}`);
  return await response.json() as Record<string, unknown>;
};

const parseSources = (payload: Record<string, unknown>): SearchSource[] => {
  const raw = Array.isArray(payload.items) ? payload.items : [];
  const seen = new Set<string>();
  return raw.flatMap((item): SearchSource[] => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const url = validHttps(record.link) ? record.link : "";
    const title = compact(record.title, 180);
    if (!url || !title || seen.has(url)) return [];
    seen.add(url);
    return [{ title, url, snippet: compact(record.snippet, 700) }];
  }).slice(0, 6);
};

const parseImages = (payload: Record<string, unknown>): SearchImage[] => {
  const raw = Array.isArray(payload.items) ? payload.items : [];
  const seen = new Set<string>();
  return raw.flatMap((item): SearchImage[] => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const image = record.image as Record<string, unknown> | undefined;
    const url = validHttps(record.link) ? record.link : "";
    const thumbnailUrl = validHttps(image?.thumbnailLink) ? image.thumbnailLink : url;
    const sourceUrl = validHttps(image?.contextLink) ? image.contextLink : url;
    if (!url || !thumbnailUrl || seen.has(url)) return [];
    seen.add(url);
    return [{
      type: "image",
      url,
      thumbnailUrl,
      title: compact(record.title, 180) || "Search result image",
      alt: compact(record.title, 180) || "Search result image",
      sourceUrl,
      ...(Number(image?.width) > 0 ? { width: Number(image?.width) } : {}),
      ...(Number(image?.height) > 0 ? { height: Number(image?.height) } : {}),
    }];
  }).slice(0, 6);
};

export const formatExternalSearchContext = (result: ExternalSearchResult): string => [
  `SEARCH PROVIDER: ${result.provider}`,
  `EVIDENCE STATUS: ${result.evidenceStatus}`,
  result.sources.length
    ? result.sources.map((source, index) => `[${index + 1}] ${source.title}\nURL: ${source.url}\nSnippet: ${source.snippet}`).join("\n\n")
    : "No search sources were returned. Do not claim the question was verified.",
].join("\n\n");

export const searchGoogle = async (
  query: string,
  includeImages = false,
): Promise<ExternalSearchResult | null> => {
  if (!GOOGLE_KEY || !GOOGLE_ENGINE) return null;
  const normalized = query.replace(/\s+/g, " ").trim().slice(0, 500);
  const cacheKey = `${normalized.toLowerCase()}|${includeImages}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return { ...cached.value, cached: true };

  const webPayload = await fetchJson(googleUrl(normalized));
  const sources = parseSources(webPayload);
  const media = includeImages ? parseImages(await fetchJson(googleUrl(normalized, true))) : [];
  const value: ExternalSearchResult = {
    query: normalized,
    provider: "google-custom-search",
    sources,
    media,
    evidenceStatus: sources.length ? "sources_available" : "insufficient",
    cached: false,
  };
  cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
};
