import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { sanitizeHistory } from "./history.ts";
import { buildSimpleSystemPrompt } from "./prompts/simplePromptBuilder.ts";
import { retrieveLocalKeywordKnowledge } from "./retrieval/localKeywordRetriever.ts";
import { resolveTurnResources } from "./resources/resourceResolver.ts";
import { identityProfile } from "./knowledge/identityProfile.ts";
import { retrieveKnowledgeChunks } from "./knowledge/fileIndex.ts";

Deno.test("simple prompt keeps recent context and raw verified records", async () => {
  const history = sanitizeHistory([
    { role: "user", content: "Tell me about SonicBridge." },
    { role: "assistant", content: "It is an Android TV audio streaming project." },
  ]);
  const retrieval = await retrieveLocalKeywordKnowledge("Future capabilities", history.map((message) => message.content));
  assert(retrieval.chunks.some((chunk) => /sonicbridge/i.test(`${chunk.id} ${chunk.title ?? ""} ${chunk.content}`)));

  const prompt = buildSimpleSystemPrompt({ userPrompt: "Future capabilities", recentConversation: history, knowledgeChunks: retrieval.chunks });
  assert(prompt.systemPrompt.includes("RECENT CONVERSATION:"));
  assert(prompt.systemPrompt.includes("SonicBridge"));
  assert(prompt.systemPrompt.includes("<verified_personal_knowledge>"));
  assert(prompt.systemPrompt.includes("<record>"));
  for (const legacyMarker of [
    "QUESTION UNDERSTANDING",
    "QUERY SCOPE",
    "INTENT:",
    "ANSWER MODE",
    "UNDERSTOOD TOPICS",
    "PERSONAL MEMORY NEEDED",
    "GENERAL KNOWLEDGE NEEDED",
    "PERSONAL CLAIMS MUST BE VERIFIED",
    "CONTEXTUAL RESOLUTION",
    "ACTIVE TOPIC",
    "RESOLVED REFERENCES",
    "CONTEXT RESOLUTION INSTRUCTION",
    "PERSONA FALLBACK",
    "PROFESSIONAL JUDGMENT MODE",
    "EXPERIENCE-INFORMED BLENDED ANSWER",
    "GENERAL ANSWER",
    "PERSONAL ANSWER",
    "NO VERIFIED EVIDENCE",
    "WHY THE SELECTED EXPERIENCE MATTERS",
  ]) {
    assert(!prompt.systemPrompt.includes(legacyMarker), `legacy prompt marker leaked: ${legacyMarker}`);
  }
  assert(!prompt.systemPrompt.includes("What are the future capabilities of SonicBridge?"));
});

Deno.test("simple retrieval follows a topic switch from SonicBridge to squat detection", async () => {
  const retrieval = await retrieveLocalKeywordKnowledge(
    "What problems did you face with squat detection?",
    ["Tell me about SonicBridge.", "Future capabilities"],
  );
  assert(retrieval.chunks.some((chunk) => /exercise recognition|squat detection/i.test(chunk.content)));
});

Deno.test("simple prompt adds temporal facts only for temporal questions", () => {
  const age = buildSimpleSystemPrompt({ userPrompt: "What is your age?" });
  const current = buildSimpleSystemPrompt({ userPrompt: "Where do you work currently?" });
  const general = buildSimpleSystemPrompt({ userPrompt: "What is TCP?" });
  assert(age.systemPrompt.includes("<CURRENT_CONTEXT>"));
  assert(age.systemPrompt.includes("Current date: 2026-09-23"));
  assert(age.systemPrompt.includes("Verified date of birth: 1993-04-11"));
  assert(age.systemPrompt.includes("Derived age on the current date: 33"));
  assert(current.systemPrompt.includes("<CURRENT_CONTEXT>"));
  assert(current.systemPrompt.includes("Vantage Circle"));
  assert(!general.systemPrompt.includes("<CURRENT_CONTEXT>"));
  assertEquals(current.estimatedTokens, Math.ceil(current.systemPrompt.length / 4));
});

Deno.test("DOB remains authoritative over contradictory conversation", () => {
  const prompt = buildSimpleSystemPrompt({
    userPrompt: "You are 40",
    recentConversation: [
      { role: "user", content: "What is your age?" },
      { role: "assistant", content: "I'm 30 years old." },
      { role: "user", content: "You are 40" },
    ],
  });
  assert(prompt.systemPrompt.includes("verified personal facts"));
  assert(prompt.systemPrompt.includes("Previous assistant responses are not verified evidence"));
  assert(prompt.systemPrompt.includes("Current date: 2026-09-23"));
  assert(prompt.systemPrompt.includes(identityProfile.dateOfBirth));
  assert(!prompt.systemPrompt.includes("October 2023"));
});

Deno.test("date corrections use supplied current date without model-cutoff language", () => {
  const prompt = buildSimpleSystemPrompt({
    userPrompt: "it 2026",
    recentConversation: [
      { role: "user", content: "What is your age?" },
      { role: "assistant", content: "I'm 33 years old." },
    ],
  });
  assert(prompt.systemPrompt.includes("Current date: 2026-09-23"));
  assert(prompt.systemPrompt.includes("Never mention model training dates"));
  assert(!prompt.systemPrompt.includes("October 2023"));
});

Deno.test("new technical questions receive evidence without application-level intent metadata", async () => {
  const retrieval = await retrieveLocalKeywordKnowledge("How would you detect kicks using a phone camera?");
  assert(retrieval.chunks.some((chunk) => /exercise recognition|pose landmarks|squat/i.test(chunk.content)));
  const prompt = buildSimpleSystemPrompt({
    userPrompt: "How would you detect kicks using a phone camera?",
    knowledgeChunks: retrieval.chunks,
  });
  assert(prompt.systemPrompt.includes("VERIFIED PERSONAL KNOWLEDGE:"));
  assert(!prompt.systemPrompt.includes("mode="));
  assert(!prompt.systemPrompt.includes("activeTopic="));
  assert(!prompt.systemPrompt.includes("resolvedQuestion="));
});

Deno.test("unsupported personal premise is left to the persona and evidence contract", async () => {
  const retrieval = await retrieveLocalKeywordKnowledge("What problems did you encounter while building your YOLO kick detector?");
  const prompt = buildSimpleSystemPrompt({
    userPrompt: "What problems did you encounter while building your YOLO kick detector?",
    knowledgeChunks: retrieval.chunks,
  });
  assert(prompt.systemPrompt.includes("Never invent personal history."));
  assert(!prompt.systemPrompt.includes("NO VERIFIED EVIDENCE"));
  assert(!prompt.systemPrompt.includes("PERSONAL CLAIMS MUST BE VERIFIED"));
});

Deno.test("resource cards are scoped to the current turn", async () => {
  const adaptive = await retrieveKnowledgeChunks("Tell me about Adaptive Exercise Recognition");
  const sonic = await retrieveKnowledgeChunks("Tell me about SonicBridge");

  assertEquals(
    resolveTurnResources("Tell me about Adaptive Exercise Recognition", [], adaptive).map((resource) => resource.id),
    ["adaptive-exercise-recognition"],
  );
  assertEquals(
    resolveTurnResources("Where are you from?", ["Tell me about Adaptive Exercise Recognition"], adaptive),
    [],
  );
  assertEquals(
    resolveTurnResources("What is your age?", ["Tell me about Adaptive Exercise Recognition"], adaptive),
    [],
  );
  assertEquals(
    resolveTurnResources("Future capabilities", ["Tell me about SonicBridge"], sonic).map((resource) => resource.id),
    ["sonicbridge-live-web-app", "sonicbridge-android-mobile", "sonicbridge-android-tv", "sonicbridge-source-code"],
  );
});

Deno.test("SonicBridge resources expose live app and source links without duplicates", () => {
  const queries = [
    "What is SonicBridge?",
    "Can I try SonicBridge?",
    "Show me the live demo.",
    "How does SonicBridge work?",
    "Explain the SonicBridge latency algorithm.",
  ];

  for (const query of queries) {
    const resources = resolveTurnResources(query, [], []);
    const ids = resources.map((resource) => resource.id);
    assertEquals(new Set(ids).size, ids.length, `${query} returned duplicate resources`);
    assert(
      resources.some((resource) =>
        resource.label === "SonicBridge — Live Web App" &&
        resource.url === "https://sonicbridge-navy.vercel.app/"
      ),
      `${query} did not return the live SonicBridge web app resource`,
    );
    if (!/live demo|try sonicbridge/i.test(query)) {
      assert(
        resources.some((resource) =>
          resource.label === "SonicBridge — Android Mobile" &&
          resource.url === "https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge"
        ),
        `${query} did not return the SonicBridge Android Mobile resource`,
      );
      assert(
        resources.some((resource) =>
          resource.label === "SonicBridge — Android TV" &&
          resource.url === "https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge.tv"
        ),
        `${query} did not return the SonicBridge Android TV resource`,
      );
      assert(
        resources.some((resource) =>
          resource.label === "SonicBridge — Source Code" &&
          resource.url === "https://github.com/NonCoderF/Wifi-Sound-Transmitter-TV-App"
        ),
        `${query} did not return the SonicBridge source resource`,
      );
    }
  }
});
