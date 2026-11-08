import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { MAX_HISTORY_MESSAGES, sanitizeHistory } from "./history.ts";
import { resolveConversation } from "./conversationContext.ts";
import { retrieveLocalKeywordKnowledge } from "./retrieval/localKeywordRetriever.ts";
import { resolveTurnResources } from "./resources/resourceResolver.ts";
import { retrieveKnowledgeChunks } from "./knowledge/fileIndex.ts";

const turns = (...messages: Array<["user" | "assistant", string]>) =>
  messages.map(([role, content]) => ({ role, content }));

Deno.test("resolves a pronoun to the active project while retaining the comparison project", () => {
  const result = resolveConversation("Is it connected to FindMyRecipe?", turns(
    ["user", "Why FormFit?"],
    ["assistant", "FormFit is an Android fitness project."],
  ));

  assertEquals(result.activeProject?.name, "FormFit");
  assertEquals(result.resolvedQuery, "Is FormFit connected to FindMyRecipe?");
  assertEquals(result.referencedProjects.map((project) => project.name), ["FormFit", "FindMyRecipe"]);
});

Deno.test("merges short factual refinements with the original question", () => {
  const result = resolveConversation("recent one", turns(
    ["user", 'Which movie features the dialogue "Wafadari hamare khoon mein hai"?'],
    ["assistant", "The dialogue is from Sholay."],
  ));
  assert(result.contextDependent);
  assert(result.resolvedQuery.includes("Which movie features"));
  assert(result.resolvedQuery.includes("Follow-up refinement: recent one"));
  assert(result.resolvedQuery.includes("not verified evidence"));
});

Deno.test("cleared history does not resolve a refinement to an old question", () => {
  const result = resolveConversation("recent one", []);
  assertEquals(result.contextDependent, false);
  assertEquals(result.resolvedQuery, "recent one");
});

Deno.test("project refinements preserve the active app context", () => {
  const result = resolveConversation("the newer app", turns(
    ["user", "Tell me about FindMyRecipe."],
    ["assistant", "FindMyRecipe is the recipe application."],
  ));
  assert(result.contextDependent);
  assert(result.resolvedQuery.includes("Tell me about FindMyRecipe"));
  assert(result.resolvedQuery.includes("the newer app"));
});

Deno.test("resolves resource and media follow-ups against the active subject", () => {
  const project = resolveConversation("give me its live link", turns(
    ["user", "Tell me about SonicBridge."],
    ["assistant", "SonicBridge is the local-network audio project."],
  ));
  assertEquals(project.resolvedQuery, "give me SonicBridge live link");

  const movie = resolveConversation("show its poster", turns(
    ["user", "Which movie features this dialogue?"],
    ["assistant", "The previous answer was uncertain."],
  ));
  assert(movie.contextDependent);
  assert(movie.resolvedQuery.includes("Which movie features this dialogue?"));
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

Deno.test("resolves pair language, switching, typos, and second-app references", () => {
  const first = resolveConversation("What is FindMyRecipe?", []);
  const second = resolveConversation("And FormFit?", turns(["user", first.resolvedQuery]));
  assertEquals(second.referencedProjects.map((project) => project.name), ["FindMyRecipe", "FormFit"]);

  const pair = resolveConversation("How are both connected?", turns(
    ["user", "What is FindMyRecipe?"],
    ["assistant", "A recipe app."],
    ["user", "And FormFit?"],
    ["assistant", "A fitness app."],
  ));
  assert(pair.resolvedQuery.includes("FindMyRecipe and FormFit"));

  const typo = resolveConversation("How are formfot and findmyreceipe connected?", []);
  assert(typo.resolvedQuery.includes("FormFit"));
  assert(typo.resolvedQuery.includes("FindMyRecipe"));

  const secondApp = resolveConversation("Tell me about the second app.", turns(
    ["user", "What is FindMyRecipe?"],
    ["user", "And FormFit?"],
  ));
  assertEquals(secondApp.resolvedQuery, "Tell me about FormFit.\nResolved projects: FindMyRecipe, FormFit");
});

Deno.test("authoritative stories distinguish motivation, relationship, and backend facts", async () => {
  const recipe = (await retrieveKnowledgeChunks("Why did you build FindMyRecipe?")).find((chunk) => chunk.id === "projects-10");
  const fitness = (await retrieveKnowledgeChunks("Why did you build FormFit?")).find((chunk) => chunk.id === "projects-11");
  const relationship = (await retrieveKnowledgeChunks("How are FindMyRecipe and FormFit connected?"))
    .find((chunk) => chunk.id === "projects-12");
  assert(recipe?.content.includes("mother"));
  assert(fitness?.content.includes("burn those calories"));
  assert(relationship?.content.includes("conceptual"));
  assert(relationship?.content.includes("No shared database"));
});

Deno.test("context switching does not leak the older project into resources", async () => {
  const resolved = resolveConversation("Now compare it with FindMyRecipe.", turns(
    ["user", "What is FormFit?"],
    ["user", "Tell me about SonicBridge."],
  ));
  assertEquals(resolved.activeProject?.name, "SonicBridge");
  assertEquals(resolved.referencedProjects.map((project) => project.name), ["SonicBridge", "FindMyRecipe"]);
  const retrieval = await retrieveLocalKeywordKnowledge(resolved.resolvedQuery);
  const resources = resolveTurnResources(resolved.resolvedQuery, [], retrieval.chunks);
  assert(!resources.some((resource) => resource.id === "formfit"));
  assert(resources.some((resource) => resource.id === "findmyrecipe"));
  assert(resources.some((resource) => resource.id.includes("sonicbridge")));
});

Deno.test("full-link requests return both canonical Play Store URLs once", () => {
  const resources = resolveTurnResources(
    "Give me the full Play Store links for FindMyRecipe and FormFit.",
    [],
    [],
  );
  const links = resources.map((resource) => resource.playStoreUrl).filter(Boolean);
  assertEquals(links, [
    "https://play.google.com/store/apps/details?id=com.sparkstudios.findmyrecipe",
    "https://play.google.com/store/apps/details?id=com.sparkstudios.formfit",
  ]);
  assertEquals(new Set(links).size, links.length);
});
