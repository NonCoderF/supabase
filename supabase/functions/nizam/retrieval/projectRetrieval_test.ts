import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { retrieveLocalKeywordKnowledge } from "./localKeywordRetriever.ts";
import { detectKnowledgeIntent, resolveProjects } from "./projectResolver.ts";
import { resolveConversation } from "../conversationContext.ts";
import { buildSimpleSystemPrompt } from "../prompts/simplePromptBuilder.ts";

const cases: Array<[string, string, string]> = [
  ["Tell me about SentinalOops. What technologies does it use and where is the source code?", "projects-16", "technology"],
  ["What is my latest DevOps project?", "projects-16", "overview"],
  ["Does Nizamuddin know Docker, Prometheus, and Grafana?", "projects-16", "technology"],
  ["Tell me about SentinelOps. What problem does it solve, what technologies does it use, and how does it relate to Nizamuddin's engineering experience?", "projects-15", "technology"],
  ["SENTINEL OPS technology stack", "projects-15", "technology"],
  ["What is the Infrastructure Reliability & Automated Recovery Platform?", "projects-15", "overview"],
  ["Is the infrastructure reliability project completed?", "projects-15", "overview"],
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
  assertEquals(cases.length, 57);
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

Deno.test("named project resolution is case, spacing, punctuation, and alias tolerant", () => {
  for (const question of [
    "SentinelOps",
    "Sentinel Ops",
    "sentinelops",
    "Infrastructure Reliability & Automated Recovery Platform",
    "infrastructure reliability project",
  ]) {
    assertEquals(resolveProjects(question)[0]?.id, "projects-15", question);
  }
  for (const question of [
    "SentinalOops",
    "Sentinal Oops",
    "SentinelOops",
    "monitoring project",
    "DevOps project",
    "DevOps knowledge",
    "Docker experience",
    "observability platform",
  ]) {
    assertEquals(resolveProjects(question)[0]?.id, "projects-16", question);
  }
  assertEquals(resolveProjects("UnknownProject").length, 0);
});

Deno.test("follow-up questions retain the explicitly named project", async () => {
  const first = await retrieveLocalKeywordKnowledge("Tell me about SentinelOps.");
  const followUp = await retrieveLocalKeywordKnowledge(
    "What technologies does it use?",
    ["Tell me about SentinelOps.", first.chunks[0]?.content ?? ""],
  );
  assertEquals(followUp.projects[0]?.id, "projects-15");
  assertEquals(followUp.chunks[0]?.id, "projects-15");
});

Deno.test("conversation resolution does not clarify a named project and carries it across follow-ups", () => {
  const first = resolveConversation(
    "Tell me about SentinelOps. What problem does it solve, what technologies does it use, and how does it relate to my engineering experience?",
    [],
  );
  assertEquals(first.ambiguousReference, false);
  assertEquals(first.activeProject?.id, "projects-15");

  const followUp = resolveConversation("How does it detect failures?", [
    { role: "user", content: "Tell me about SentinelOps." },
    { role: "assistant", content: "SentinelOps is an ongoing project." },
  ]);
  assertEquals(followUp.ambiguousReference, false);
  assertEquals(followUp.activeProject?.id, "projects-15");
  assert(followUp.resolvedQuery.toLowerCase().includes("sentinelops"));
});

Deno.test("new project stories retrieve the requested evidence without losing existing projects", async () => {
  const cases: Array<[string, string]> = [
    ["Why did Nizamuddin build SentinelOps?", "Origin story"],
    ["What happened during the server outage?", "server outage"],
    ["Why is SentinelOps more than a monitoring dashboard?", "controlled recovery"],
    ["How did the Exercise Instruction Compiler originate?", "Rupal Das"],
    ["Who is Rupal Das?", "former colleague"],
    ["Explain the exercise guidance pipeline.", "Skeletal Movement Analysis"],
    ["What is currently working in the Android prototype?", "5,632"],
    ["Tell me about FindMyRecipe.", "What should I cook today?"],
    ["How are FormFit and FindMyRecipe connected?", "conceptual, not technical"],
    ["Tell me about SonicBridge.", "local-network system"],
  ];

  for (const [question, expected] of cases) {
    const result = await retrieveLocalKeywordKnowledge(question);
    assert(
      result.chunks.some((chunk) => chunk.content.includes(expected)),
      `${question} did not retrieve evidence containing ${expected}`,
    );
  }
});

Deno.test("Exercise Instruction Compiler is routed as a named project and prompt-safe", async () => {
  assertEquals(resolveProjects("How did the Exercise Instruction Compiler originate?")[0]?.id, "projects-17");
  assertEquals(resolveProjects("Who is Rupal Das?")[0]?.id, "projects-17");
  const result = await retrieveLocalKeywordKnowledge("Explain the exercise guidance pipeline.");
  assertEquals(result.projects[0]?.id, "projects-17");
  const prompt = buildSimpleSystemPrompt({
    userPrompt: "Explain the exercise guidance pipeline.",
    knowledgeChunks: result.chunks,
  });
  assert(prompt.systemPrompt.includes("never internal compiler implementation details"));
});
