import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { MAX_HISTORY_MESSAGES, sanitizeHistory } from "./history.ts";
import { resolveConversation } from "./conversationContext.ts";
import { retrieveLocalKeywordKnowledge } from "./retrieval/localKeywordRetriever.ts";
import { resolveTurnResources } from "./resources/resourceResolver.ts";

const turns = (...messages: Array<["user" | "assistant", string]>) =>
  messages.map(([role, content]) => ({ role, content }));

Deno.test("resolves a pronoun to the active project while retaining the comparison project", () => {
  const result = resolveConversation("Is it connected to FindMyRecipe?", turns(
    ["user", "Why FormFit?"],
    ["assistant", "FormFit is an Android fitness project."],
  ));

  assertEquals(result.activeProject?.name, "FormFit");
  assertEquals(result.resolvedQuery, "Is FormFit connected to FindMyRecipe?");
  assertEquals(result.referencedProjects.map((project) => project.name), ["FindMyRecipe", "FormFit"]);
});

Deno.test("correction recovers the unanswered relationship question", () => {
  const result = resolveConversation("No, FormFit.", turns(
    ["user", "Why FormFit?"],
    ["assistant", "FormFit is an Android fitness project."],
    ["user", "Is it connected to FindMyRecipe?"],
    ["assistant", "SonicBridge is unrelated."],
  ));

  assertEquals(result.activeProject?.name, "FormFit");
  assertEquals(result.pendingQuestion, "Is it connected to FindMyRecipe?");
  assertEquals(result.resolvedQuery, "Is FormFit connected to FindMyRecipe?");
  assert(!result.resolvedQuery.toLowerCase().includes("sonicbridge"));
});

Deno.test("keeps two explicit projects for comparisons and asks on an unknown reference", () => {
  const comparison = resolveConversation("Compare FormFit and FindMyRecipe.", []);
  assertEquals(comparison.referencedProjects.map((project) => project.name), ["FormFit", "FindMyRecipe"]);
  const ambiguous = resolveConversation("Is it connected?", []);
  assertEquals(ambiguous.ambiguousReference, true);
});

Deno.test("history remains role-ordered and bounded", () => {
  const history = sanitizeHistory(Array.from({ length: MAX_HISTORY_MESSAGES + 4 }, (_, index) => ({
    role: index % 2 ? "assistant" : "user",
    content: `message-${index}`,
  })));
  assertEquals(history.length, MAX_HISTORY_MESSAGES);
  assertEquals(history[0]?.role, "user");
  assertEquals(history[1]?.role, "assistant");
});

Deno.test("relationship retrieval and resources stay project-specific and unique", async () => {
  const query = "Is FormFit connected to FindMyRecipe?";
  const retrieval = await retrieveLocalKeywordKnowledge(query);
  assert(retrieval.chunks.some((chunk) => chunk.id === "projects-12"));
  const resources = resolveTurnResources(query, [], retrieval.chunks);
  const ids = resources.map((resource) => `${resource.type}:${resource.id}`);
  assert(ids.includes("project:formfit"));
  assert(ids.includes("project:findmyrecipe"));
  assertEquals(new Set(ids).size, ids.length);
  assert(!ids.some((id) => id.includes("sonicbridge")));
});
