import { assertEquals, assertThrows } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { parseVisionResponse } from "./openaiVision.ts";

Deno.test("normalizes a structured vision response", () => {
  assertEquals(parseVisionResponse(JSON.stringify({
    category: "receipt",
    title: "Restaurant Receipt",
    summary: "Receipt from a restaurant.",
    extractedText: "TOTAL 850",
    details: { total: "850", paid: true, count: 1 },
    confidence: 1.2,
  })), {
    category: "receipt",
    title: "Restaurant Receipt",
    summary: "Receipt from a restaurant.",
    extractedText: "TOTAL 850",
    details: { total: "850", paid: true, count: 1 },
    confidence: 1,
  });
});

Deno.test("accepts fenced JSON from a provider", () => {
  assertEquals(parseVisionResponse("```json\n{\"category\":\"photo\",\"title\":\"A photo\",\"summary\":\"A photo.\",\"extractedText\":\"\",\"details\":{},\"confidence\":0.8}\n```" ).category, "photo");
});

Deno.test("rejects malformed provider JSON", () => {
  assertThrows(() => parseVisionResponse("not json"), Error, "malformed JSON");
});

Deno.test("normalizes incomplete AI output to the stable DTO shape", () => {
  assertEquals(parseVisionResponse("{}"), {
    category: "other",
    title: "Image analysis",
    summary: "The image could not be identified confidently.",
    extractedText: "",
    details: {},
    confidence: null,
  });
});
