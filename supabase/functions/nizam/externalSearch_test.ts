import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { formatExternalSearchContext, searchGoogle, type ExternalSearchResult } from "./externalSearch.ts";

Deno.test("formats external evidence with traceable citations", () => {
  const result: ExternalSearchResult = {
    query: "recent movie dialogue",
    provider: "google-custom-search",
    sources: [{ title: "Reliable source", url: "https://example.com/source", snippet: "Evidence" }],
    media: [],
    evidenceStatus: "sources_available",
    cached: false,
  };
  const context = formatExternalSearchContext(result);
  assert(context.includes("EVIDENCE STATUS: sources_available"));
  assert(context.includes("https://example.com/source"));
});

Deno.test("does not claim Google search when credentials are absent", async () => {
  const result = await searchGoogle("latest technology news");
  assertEquals(result, null);
});
