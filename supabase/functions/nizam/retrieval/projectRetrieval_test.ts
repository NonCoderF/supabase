import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { retrieveLocalKeywordKnowledge } from "./localKeywordRetriever.ts";
import { detectKnowledgeIntent, resolveProjects } from "./projectResolver.ts";

const cases: Array<[string, string, string]> = [
  ["What technologies did you use for FormFit?", "projects-11", "technology"],
  ["FormFit tech stack?", "projects-11", "technology"],
  ["What is FormFit built with?", "projects-11", "technology"],
  ["Which ML libraries power FormFit?", "projects-11", "ai_ml"],
  ["Explain FormFit architecture.", "projects-11", "architecture"],
  ["Is FormFit written in Kotlin?", "projects-11", "technology"],
  ["What is the backend of FindMyRecipe?", "projects-10", "backend"],
  ["Which AI technologies does FindMyRecipe use?", "projects-10", "ai_ml"],
  ["What frameworks power Tapori AI?", "projects-5", "technology"],
  ["Does Tapori AI use Supabase?", "projects-5", "backend"],
  ["What does ArchGuard use internally?", "projects-3", "technology"],
  ["Is ArchGuard a Gradle plugin?", "projects-3", "technology"],
  ["How does SonicBridge stream audio?", "projects-4", "architecture"],
  ["Which networking technology does SonicBridge use?", "projects-4", "technology"],
  ["How does your Biometric SDK work?", "projects-6", "architecture"],
  ["What technologies power Digital Me?", "projects-14", "technology"],
  ["Compare FormFit and FindMyRecipe.", "projects-11", "comparison"],
  ["Which of your projects use computer vision?", "", "ai_ml"],
  ["Which projects use Supabase?", "", "backend"],
  ["Which projects are written in Kotlin?", "", "technology"],
  ["formfit tech stack", "projects-11", "technology"],
  ["FORMFIT architecture", "projects-11", "architecture"],
  ["frmfit technologies", "projects-11", "technology"],
  ["findmyrecipe APIs", "projects-10", "backend"],
  ["tapori libraries", "projects-5", "technology"],
  ["archguard source code", "projects-3", "links"],
  ["sonic bridge performance challenges", "projects-4", "challenges"],
  ["biometric sdk repo", "projects-6", "links"],
  ["digital nizam implementation", "projects-14", "architecture"],
  ["What features are in FormFit?", "projects-11", "features"],
  ["What problems did FormFit solve?", "projects-11", "challenges"],
  ["Does FindMyRecipe use vision?", "projects-10", "ai_ml"],
  ["What is Tapori AI built with?", "projects-5", "technology"],
  ["How is ArchGuard implemented?", "projects-3", "architecture"],
  ["How is SonicBridge designed?", "projects-4", "architecture"],
  ["What libraries are in the biometric library?", "projects-6", "technology"],
  ["What backend powers Digital Me?", "projects-14", "backend"],
  ["Which app uses CameraX for recipes?", "", "technology"],
  ["What is the FormFit repository?", "projects-11", "links"],
  ["What is the FindMyRecipe Play Store link?", "projects-10", "links"],
  ["What are FormFit's engineering decisions?", "projects-11", "architecture"],
  ["What AI does Tapori use?", "projects-5", "ai_ml"],
  ["What Gradle technology is ArchGuard based on?", "projects-3", "technology"],
  ["How is audio transported by SonicBridge?", "projects-4", "architecture"],
  ["What does the Biometric SDK abstract?", "projects-6", "features"],
  ["How does the portfolio assistant retrieve context?", "projects-14", "architecture"],
  ["What is FormFit's ML stack?", "projects-11", "ai_ml"],
  ["What services does FindMyRecipe call?", "projects-10", "backend"],
  ["What is the architecture of Tapori?", "projects-5", "architecture"],
  ["What reporting does ArchGuard provide?", "projects-3", "features"],
];

Deno.test("project resolver covers the regression dataset", async () => {
  assertEquals(cases.length, 50);
  for (const [question, expectedId, expectedIntent] of cases) {
    const resolved = resolveProjects(question);
    if (expectedId) assertEquals(resolved[0]?.id, expectedId, question);
    assertEquals(detectKnowledgeIntent(question), expectedIntent, question);
    const retrieval = await retrieveLocalKeywordKnowledge(question);
    if (expectedId) assertEquals(retrieval.projects[0]?.id, expectedId, question);
    assertEquals(retrieval.intent, expectedIntent, question);
    if (expectedId) assert(retrieval.chunks.some((chunk) => chunk.id === expectedId), `missing selected record: ${question}`);
  }
});

Deno.test("explicit project stays first when broad words match unrelated records", async () => {
  const result = await retrieveLocalKeywordKnowledge("What technologies did you use for FormFit?");
  assertEquals(result.chunks[0]?.id, "projects-11");
  assertEquals(result.projects[0]?.name, "FormFit");
});

Deno.test("comparison resolves both named projects", async () => {
  const result = await retrieveLocalKeywordKnowledge("Compare FormFit and FindMyRecipe.");
  assert(result.projects.some((project) => project.id === "projects-11"));
  assert(result.projects.some((project) => project.id === "projects-10"));
  assert(result.chunks.some((chunk) => chunk.id === "projects-11"));
  assert(result.chunks.some((chunk) => chunk.id === "projects-10"));
});
