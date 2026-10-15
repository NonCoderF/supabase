import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { retrieveLocalKeywordKnowledge } from "./localKeywordRetriever.ts";
import { buildKnowledgeIndex } from "../knowledge/fileIndex.ts";
import { buildSimpleSystemPrompt } from "../prompts/simplePromptBuilder.ts";

Deno.test("React Native technical retrieval covers hooks, lists, and architecture", async () => {
  const hooks = await retrieveLocalKeywordKnowledge("When should I use useCallback instead of useMemo?");
  assert(hooks.chunks.some((chunk) => chunk.id === "rn-react-fundamentals"));

  const lists = await retrieveLocalKeywordKnowledge("Why does FlatList need a stable keyExtractor?");
  assert(lists.chunks.some((chunk) => chunk.id === "rn-ui-and-lists"));

  const clean = await retrieveLocalKeywordKnowledge("Explain DTOs repositories and use cases in Clean Architecture.");
  assert(clean.chunks.some((chunk) => chunk.id === "rn-architecture-engineering"));
});

Deno.test("repository questions prefer OCR and expose exact evidence", async () => {
  const result = await retrieveLocalKeywordKnowledge("How does OCR upload and validate an image?");
  assertEquals(result.projects[0]?.name, "OCR");
  assert(result.chunks.some((chunk) => chunk.id === "rn-ocr-analysis-boundary"));
  assert(result.chunks.find((chunk) => chunk.id === "rn-ocr-analysis-boundary")?.content.includes("AnalysisApi.uploadImage"));
});

Deno.test("Tapori React Native questions retrieve nested branch evidence", async () => {
  const result = await retrieveLocalKeywordKnowledge("How does Tapori React Native handle auth, FlatList, and native modules?");
  assert(result.chunks.some((chunk) => chunk.id === "rn-tapori-auth-chat"));
  assert(result.chunks.some((chunk) => chunk.id === "rn-tapori-native-bridges"));
  assert(result.chunks.some((chunk) => chunk.content.includes("react-native/ directory")));
});

Deno.test("knowledge index has unique verified records and repository citations", async () => {
  const records = await buildKnowledgeIndex();
  const ids = new Set(records.map((record) => record.id));
  assertEquals(ids.size, records.length);
  for (const id of ["rn-ocr-camera-flow", "rn-ocr-analysis-boundary", "rn-tapori-architecture", "rn-tapori-native-bridges"]) {
    const record = records.find((candidate) => candidate.id === id);
    assert(record?.verified === true);
    assert(record?.content.includes("https://github.com/"));
  }
});

Deno.test("prompt protects against unsupported OCR claims and labels proposed changes", () => {
  const built = buildSimpleSystemPrompt({ userPrompt: "Does OCR use a saved image FlatList?" });
  assert(built.systemPrompt.includes("Do not claim OCR has a saved-image grid"));
  assert(built.systemPrompt.includes("Explicitly label proposed improvements as proposals"));
});

