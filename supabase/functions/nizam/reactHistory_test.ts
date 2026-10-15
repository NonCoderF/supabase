import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { getBiographyFastPath } from "./retrieval/biographyFastPath.ts";
import { detectIntent } from "./retrieval/intentDetector.ts";
import { getTemplateAnswer } from "./answers/templateAnswers.ts";
import { retrieveKnowledgeChunks } from "./knowledge/fileIndex.ts";
import { retrieveLocalKeywordKnowledge } from "./retrieval/localKeywordRetriever.ts";
import { resolveTurnResources } from "./resources/resourceResolver.ts";

Deno.test("React Native learning journey is answered with the corrected first-person history", async () => {
  assertEquals(detectIntent("Where did you learn React Native?").intent, "biography");
  const answer = getBiographyFastPath("Where did you learn React Native?")?.reply ?? "";
  assert(answer.includes("Geekworkx"));
  assert(answer.includes("CRM applications"));
  assert(answer.includes("native Android development"));
  assert(answer.includes("OCR"));
  assert(answer.includes("AI-powered OCR application"));
  assert(answer.includes("2020"));

  const retrieved = await retrieveKnowledgeChunks("Where did you learn React Native?");
  assert(retrieved.some((chunk) => chunk.id === "resume-career-story"));
});

Deno.test("framework preference answer uses requirements and distinguishes React from React Native", () => {
  const answer = getTemplateAnswer("Why React Native instead of Flutter or native Android?");
  assert(answer);
  assert(answer.reply.includes("product requirements"));
  assert(answer.reply.includes("Geekworkx"));
  assert(answer.reply.includes("React and React Native are related but not identical"));
  assert(answer.reply.includes("OCR"));
  assert(answer.reply.includes("Flutter"));
  assert(answer.reply.includes("native Android"));
});

Deno.test("React Native interview corrections preserve evidence boundaries", async () => {
  const start = getBiographyFastPath("When did you start learning React?")?.reply ?? "";
  assert(start.includes("Geekworkx"));
  assert(start.includes("2020"));

  const years = getBiographyFastPath("How many years of professional React Native experience do you have?")?.reply ?? "";
  assert(years.includes("do not have a verified number"));
  assert(years.includes("OCR"));

  const company = getBiographyFastPath("Which company did you use React Native at?")?.reply ?? "";
  assert(company.includes("2020"));
  assert(company.includes("Geekworkx"));

  const geekwork = await retrieveKnowledgeChunks("What did you work on at Geekworkx?");
  assert(geekwork.some((chunk) => chunk.content.includes("React Native") && chunk.content.includes("Geekworkx")));

  const api = await retrieveLocalKeywordKnowledge("How does OCR handle AI responses and dynamic JSON fields?");
  assert(api.chunks.some((chunk) => chunk.id === "rn-ocr-analysis-boundary"));

  const callback = await retrieveLocalKeywordKnowledge("Explain useCallback using your OCR app.");
  assert(callback.chunks.some((chunk) => chunk.id === "rn-ocr-analysis-state"));
  assert(callback.chunks.some((chunk) => chunk.id === "rn-react-fundamentals"));

  const gallery = getTemplateAnswer("How does your OCR gallery work?");
  assert(gallery?.reply.includes("does not implement a saved-image gallery"));

  assertEquals(resolveTurnResources("When did you learn React Native?", [], []), []);
  assertEquals(resolveTurnResources("Where did you learn React Native?", [], []), []);
  assertEquals(resolveTurnResources("Why did you learn React Native?", [], []), []);
  assertEquals(resolveTurnResources("What did you work on at Geekworkx?", [], []), []);
  assertEquals(resolveTurnResources("What did you build with React Native?", [], []).map((resource) => resource.id), ["ocr"]);
  assertEquals(resolveTurnResources("Tell me about Tapori AI", [], []).map((resource) => resource.id), ["tapori-ai"]);
  assertEquals(resolveTurnResources("Compare OCR and Tapori AI", [], []).map((resource) => resource.id), ["ocr", "tapori-ai"]);
  assertEquals(getTemplateAnswer("Where did you learn React Native?")?.resources, []);
});
