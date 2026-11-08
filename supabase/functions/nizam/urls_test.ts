import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { API_URLS, isHttpsUrl, validateApiUrls } from "./urls.ts";

Deno.test("all centralized Digital Me API URLs are HTTPS", () => {
  assertEquals(validateApiUrls(), []);
  for (const group of Object.values(API_URLS)) {
    for (const url of Object.values(group)) assert(isHttpsUrl(url));
  }
});
