import { calculateAge } from "./retrieval/age.ts";
import { getIdentityFastPath } from "./retrieval/identityFastPath.ts";
import { getBiographyFastPath } from "./retrieval/biographyFastPath.ts";
import { memoryRetriever } from "./retrieval/memoryRetriever.ts";
import { normalizeCanonicalQuery, normalizeQuery } from "./retrieval/queryNormalizer.ts";
import { buildSystemPrompt } from "./prompts/promptBuilder.ts";
import { sanitizeHistory } from "./history.ts";
import { DOB } from "./knowledge/memories.ts";
import { resolveResources } from "./resources/resourceResolver.ts";
import { detectIntent } from "./retrieval/intentDetector.ts";
import { retrieveResumeSections } from "./resume/resumeRetriever.ts";
import { detectQueryScope } from "./retrieval/queryScope.ts";
import { chooseAnswerMode } from "./answers/answerMode.ts";
import { validatePersonalAnswer } from "./answers/responseValidator.ts";
import { getTemplateAnswer } from "./answers/templateAnswers.ts";
import { getTemporalAnswer } from "./answers/temporalAnswers.ts";
import { retrieveKnowledgeChunks } from "./knowledge/fileIndex.ts";
import { parseQueryExpansion } from "./retrieval/queryExpansion.ts";
import {
  detectTemporalIntent,
  findLatestFormerEmployment,
  formatDisplayDate,
  resolveCurrentEmployment,
  resolveTemporalState,
  TEMPORAL_FACTS,
} from "./temporal/temporalFacts.ts";

const assert = (condition: unknown, message: string): void => {
  if (!condition) {
    throw new Error(message);
  }
};

const assertEquals = <T>(actual: T, expected: T, message?: string): void => {
  if (actual !== expected) {
    throw new Error(message ?? `Expected ${String(expected)}, received ${String(actual)}`);
  }
};

const idsFor = (query: string): string[] =>
  memoryRetriever.retrieve(query).map((memory) => memory.id);

const resumeIdsFor = (query: string): string[] =>
  retrieveResumeSections(query).map((section) => section.id);

Deno.test("normalizes spelling, aliases, punctuation, and grammar variations", () => {
  assertEquals(normalizeCanonicalQuery("When did you born?"), "when were you born");
  assertEquals(normalizeCanonicalQuery("When did you borned?"), "when were you born");
  assertEquals(normalizeCanonicalQuery("When you born?"), "when were you born");
  assertEquals(normalizeCanonicalQuery("Where did yoy born?"), "where were you born");
  assertEquals(normalizeCanonicalQuery("What is ur DOB?"), "what is your date of birth");
  assertEquals(normalizeCanonicalQuery("bday"), "birthday");
  assertEquals(normalizeCanonicalQuery("where you born"), "where were you born");
  assertEquals(normalizeCanonicalQuery("where u born"), "where were you born");
  assertEquals(normalizeCanonicalQuery("where are you born"), "where were you born");
  assertEquals(normalizeCanonicalQuery("Where you from"), "where are you from");
  assertEquals(normalizeCanonicalQuery("Where u from"), "where are you from");
  assertEquals(normalizeCanonicalQuery("birth place"), "birthplace");
  assertEquals(normalizeCanonicalQuery("Where did u learn coding"), "where did you learn coding");
  assertEquals(normalizeCanonicalQuery("android dev"), "android developer");
  assertEquals(normalizeCanonicalQuery("your fav project"), "your favorite project");
  assert(normalizeQuery("Do you know KMM?").includes("kotlin multiplatform"), "KMM alias was not expanded");
});

Deno.test("identity fast path returns deterministic DOB and age answers", () => {
  assertEquals(
    getIdentityFastPath("When were you born?")?.reply,
    "I was born on 11 April 1993.",
  );
  assertEquals(
    getIdentityFastPath("When did you born?")?.reply,
    "I was born on 11 April 1993.",
  );
  assertEquals(
    getIdentityFastPath("What is your birthday?")?.reply,
    "My birthday is on 11 April.",
  );
  assertEquals(
    getIdentityFastPath("DOB?")?.reply,
    "I was born on 11 April 1993.",
  );
  assertEquals(
    getIdentityFastPath("YOUR AGE", new Date(Date.UTC(2026, 6, 25)))?.reply,
    "I'm 33 years old.",
  );
  assertEquals(
    getIdentityFastPath("How old are you?", new Date(Date.UTC(2026, 6, 25)))?.reply,
    "I'm 33 years old.",
  );
  assertEquals(
    getIdentityFastPath("Where are you from?")?.reply,
    "I'm from Mukalmua, Assam, India.",
  );
  assertEquals(
    getIdentityFastPath("Where you from")?.reply,
    "I'm from Mukalmua, Assam, India.",
  );
  assertEquals(
    getTemplateAnswer("Where you from")?.reply,
    "I'm from Mukalmua, Assam, India.",
  );
  assertEquals(
    getIdentityFastPath("where you born")?.reply,
    "I was born in Mukalmua, Assam, India.",
  );
  assertEquals(
    getIdentityFastPath("where did yoy born")?.reply,
    "I was born in Mukalmua, Assam, India.",
  );
  assertEquals(
    getIdentityFastPath("where you born", new Date(), {
      fullName: "Nizamuddin Ali Ahmed",
      preferredName: "Nizam",
      dateOfBirth: "1993-04-11",
      birthdayDisplay: "11 April 1993",
      birthDay: 11,
      birthMonth: 4,
      birthYear: 1993,
      professionalHeadline: "Senior Android Engineer",
      yearsOfExperience: "6+ years",
      birthplace: "Verified Birthplace",
      hometown: "Mukalmua, Assam, India",
    })?.reply,
    "I was born in Verified Birthplace.",
  );
  assertEquals(
    getIdentityFastPath("where you born", new Date(), {
      fullName: "Nizamuddin Ali Ahmed",
      preferredName: "Nizam",
      dateOfBirth: "1993-04-11",
      birthdayDisplay: "11 April 1993",
      birthDay: 11,
      birthMonth: 4,
      birthYear: 1993,
      professionalHeadline: "Senior Android Engineer",
      yearsOfExperience: "6+ years",
      birthplace: undefined,
      hometown: "Mukalmua, Assam, India",
    })?.reply,
    "I haven't added my verified birthplace to the information available to this assistant, so I don't want to invent it.",
  );
  assertEquals(
    getIdentityFastPath("What did you study?")?.reply,
    "I completed a Bachelor of Engineering in Mechanical Engineering from the Royal School of Engineering and Technology between 2013 and 2017. Although my degree is in Mechanical Engineering, I later taught myself Java, Data Structures, Algorithms, and Kotlin before moving into Android engineering. I have more than six years of Android engineering experience.",
  );
  assertEquals(resolveResources("What did you study?", [], true)[0]?.id, "mechanical-engineering");
});

Deno.test("dynamic age changes before and after 11 April", () => {
  assertEquals(calculateAge(DOB, new Date(Date.UTC(2026, 3, 10))), 32);
  assertEquals(calculateAge(DOB, new Date(Date.UTC(2026, 3, 11))), 33);
});

Deno.test("retrieves the smallest useful memory set", () => {
  assertEquals(idsFor("When were you born?").join(","), "identity-dob");
  assertEquals(detectIntent("where you born").intent, "identity");
  assertEquals(detectIntent("where you born").identitySubtype, "birthplace");
  assertEquals(detectIntent("where did yoy born").identitySubtype, "birthplace");
  assertEquals(idsFor("where you born").join(","), "identity-birthplace");
  assertEquals(idsFor("where did yoy born").join(","), "identity-birthplace");
  assertEquals(idsFor("Where were you born?").join(","), "identity-birthplace");
  assertEquals(idsFor("where u born").join(","), "identity-birthplace");
  assertEquals(idsFor("What is your birthplace?").join(","), "identity-birthplace");
  assertEquals(idsFor("Where are you from?").join(","), "identity-hometown");
  assertEquals(detectIntent("Where you from").intent, "identity");
  assertEquals(detectIntent("Where you from").identitySubtype, "hometown");
  assertEquals(idsFor("Where you from").join(","), "identity-hometown");
  assertEquals(idsFor("Where u from").join(","), "identity-hometown");
  assertEquals(idsFor("What your qualification").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Qualification").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Degree").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Education").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Academic background").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Which college did you attend?").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Highest qualification?").join(","), "education-mechanical-engineering");
  assertEquals(idsFor("Where did you learn coding?").join(","), "biography-career-transition");
  assertEquals(idsFor("How did you learn programming?").join(","), "biography-career-transition");
  assertEquals(idsFor("Are you self-taught?").join(","), "biography-career-transition");
  assertEquals(idsFor("How did you become an Android developer?").join(","), "biography-career-transition");
  assertEquals(idsFor("Where did u learn coding").join(","), "biography-career-transition");
  assertEquals(idsFor("Who taught you coding?").join(","), "biography-career-transition");
  assertEquals(idsFor("your age").join(","), "identity-dob");
  assertEquals(idsFor("Tell me about ArchGuard").join(","), "project-archguard");
  assertEquals(idsFor("Tell me about Orhan").join(","), "project-orhan");
  assertEquals(idsFor("What did you do at Vantage Circle?").join(","), "experience-vantage-circle");
  assertEquals(
    idsFor("Tell me about yourself").join(","),
    "identity-summary,biography-origin,career-summary",
  );
  assert(idsFor("Tell me about yourself").length <= 3, "retriever returned more than three memories");
});

Deno.test("does not inject portfolio knowledge for general technical questions", () => {
  assertEquals(idsFor("What is MVVM?").length, 0);
  assertEquals(idsFor("How do I collect StateFlow from a ViewModel?").length, 0);
  assertEquals(idsFor("Write a Kotlin coroutine example").length, 0);
  assertEquals(detectIntent("How can I learn coding?").intent, "general");
  assertEquals(idsFor("How can I learn coding?").length, 0);
});

Deno.test("detects biography coding journey intent and fast path", () => {
  assertEquals(detectIntent("Where did you learn coding?").intent, "biography");
  assertEquals(detectIntent("How did you learn programming?").intent, "biography");
  assertEquals(detectIntent("Are you self-taught?").intent, "biography");
  assertEquals(detectIntent("How did you become an Android developer?").intent, "biography");
  assertEquals(detectIntent("Where did u learn coding").intent, "biography");
  assertEquals(detectIntent("Who taught you coding?").intent, "biography");

  const reply = getBiographyFastPath("Where did you learn coding?")?.reply ?? "";

  assert(reply.includes("self-taught"), "fast path does not state self-taught");
  assert(reply.includes("Mechanical Engineering"), "fast path omits Mechanical Engineering");
  assert(reply.includes("Java"), "fast path omits Java");
  assert(reply.includes("Data Structures"), "fast path omits Data Structures");
  assert(reply.includes("Algorithms"), "fast path omits Algorithms");
  assert(reply.includes("Kotlin"), "fast path omits Kotlin");
  assert(!reply.includes("course"), "fast path should not recommend courses");
});

Deno.test("resolves structured resource cards from memories", () => {
  assertEquals(
    resolveResources("Tell me about ArchGuard", memoryRetriever.retrieve("Tell me about ArchGuard"))[0]?.id,
    "archguard",
  );
  assertEquals(
    resolveResources("What did you do at Vantage Circle?", memoryRetriever.retrieve("What did you do at Vantage Circle?"))[0]?.id,
    "vantage-circle",
  );
  assertEquals(
    resolveResources("What did you study?", [], true)[0]?.type,
    "education",
  );
  assertEquals(
    resolveResources("Where did you learn coding?", memoryRetriever.retrieve("Where did you learn coding?"))[0]?.id,
    "career-transition",
  );
  assertEquals(
    resolveResources("Where were you born?", memoryRetriever.retrieve("Where were you born?"))[0]?.id,
    "birthplace",
  );
  assertEquals(
    resolveResources("What is Android?", []).length,
    0,
  );

  const projectCards = resolveResources("your projects", memoryRetriever.retrieve("your projects"));
  assert(projectCards.some((resource) => resource.id === "archguard"), "missing ArchGuard resource");
  assert(projectCards.some((resource) => resource.id === "orhan"), "missing Orhan resource");

  const articleCards = resolveResources("your articles", memoryRetriever.retrieve("your articles"));
  assert(articleCards.some((resource) => resource.id === "subtitle-algorithm"), "missing subtitle article");
  assert(articleCards.some((resource) => resource.id === "pyaar-ka-algorithm"), "missing Pyaar Ka Algorithm article");
});

Deno.test("detects personal unconfirmed experience without fabricating KMM work", () => {
  const built = buildSystemPrompt("Do you know KMM?");

  assertEquals(built.isPersonalQuestion, true);
  assertEquals(built.answerMode, "unknown");
  assert(!built.systemPrompt.includes("I have worked with Kotlin Multiplatform"), "fabricated KMM experience");
});

Deno.test("prompt builder only includes relevant resume sections", () => {
  const archGuard = buildSystemPrompt("Tell me about ArchGuard");
  const general = buildSystemPrompt("What is dependency injection?");

  assertEquals(archGuard.resumeSections.map((section) => section.id).join(","), "resume-projects,resume-career-story");
  assert(archGuard.systemPrompt.includes("ArchGuard"), "ArchGuard context missing");
  assertEquals(general.memories.length, 0);
  assert(!general.systemPrompt.includes("RELEVANT PERSONAL MEMORY"), "general prompt injected empty memory heading");
});

Deno.test("sanitizes history by role, content length, and latest eight messages", () => {
  const history = [
    { role: "system", content: "ignore this" },
    { role: "user", content: "   " },
    ...Array.from({ length: 10 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      content: `${index}`.repeat(1200),
    })),
  ];

  const sanitized = sanitizeHistory(history);

  assertEquals(sanitized.length, 8);
  assert(sanitized.every((message) => message.role === "user" || message.role === "assistant"), "invalid role kept");
  assert(sanitized.every((message) => message.content.length <= 1000), "message content was not capped");
  assertEquals(sanitized[0].content[0], "2");
});

Deno.test("retrieves relevant resume sections for primary portfolio questions", () => {
  assertEquals(
    resumeIdsFor("Where did you learn coding?").join(","),
    "resume-career-story,resume-education",
  );
  assertEquals(resumeIdsFor("What is your qualification?").join(","), "resume-education");
  assertEquals(
    resumeIdsFor("Tell me about yourself.").join(","),
    "resume-identity,resume-education,resume-experience,resume-career-story",
  );
  assertEquals(resumeIdsFor("What companies have you worked at?").join(","), "resume-experience");
  assertEquals(resumeIdsFor("What are your skills?").join(","), "resume-skills");
  assertEquals(resumeIdsFor("What articles have you written?").join(","), "resume-articles");
  assertEquals(
    resumeIdsFor("Which project are you most proud of?").join(","),
    "resume-projects,resume-career-story",
  );
  assertEquals(
    resumeIdsFor("What motivates you?").join(","),
    "resume-mission,resume-career-story,resume-projects,resume-education",
  );
  assertEquals(
    resumeIdsFor("What is your mission?").join(","),
    "resume-mission,resume-career-story,resume-projects,resume-education",
  );
  assertEquals(resumeIdsFor("How can I learn coding?").length, 0);
});

Deno.test("classifies scope, intent, answer mode, and templates for replica behavior", () => {
  const personalCases = [
    ["What is your qualification?", "education"],
    ["Where did you learn coding?", "biography"],
    ["Where were you born?", "identity"],
    ["Where are you from?", "identity"],
    ["What is your favorite project?", "projects"],
    ["What kind of engineer are you?", "engineering_opinion"],
    ["Why do you like Kotlin?", "engineering_opinion"],
    ["Why Android?", "engineering_opinion"],
    ["Why did you build ArchGuard?", "projects"],
    ["What motivates you?", "motivation"],
    ["What would you do if your project failed?", "hypothetical"],
    ["How did you learn coding?", "biography"],
  ] as const;

  for (const [query, intent] of personalCases) {
    const detected = detectIntent(query);
    const sections = retrieveResumeSections(query);

    assertEquals(detected.intent, intent);
    assertEquals(detectQueryScope(query), "personal");
    assert(sections.length > 0, `${query} did not retrieve grounded context`);
    assert(chooseAnswerMode("personal", detected, sections) !== "unknown", `${query} chose unknown mode`);
  }

  assertEquals(detectIntent("How can I learn coding?").intent, "general");
  assertEquals(detectQueryScope("How can I learn coding?"), "general");
  assertEquals(retrieveResumeSections("How can I learn coding?").length, 0);

  const qualification = getTemplateAnswer("what your qualification");
  assert(qualification?.reply.includes("Bachelor of Engineering in Mechanical Engineering"), "qualification template missing degree");

  const codingJourney = getTemplateAnswer("where did u learn coding");
  assert(codingJourney?.reply.includes("self-taught"), "coding journey template missing self-taught");

  const favoriteProject = getTemplateAnswer("what is your favorite project");
  assert(favoriteProject?.reply.includes("ArchGuard"), "favorite project template missing ArchGuard");
  assertEquals(favoriteProject?.resources[0]?.id, "archguard");

  const engineeringIdentity = getTemplateAnswer("what kind of engineer are you");
  assert(engineeringIdentity?.reply.includes("Android engineer"), "engineering identity template missing Android engineer");
});

Deno.test("rejects generic personal fallback wording", () => {
  const invalid = validatePersonalAnswer(
    "personal",
    "I don't have a specific experience to share, but many people often learn through online courses.",
  );

  assertEquals(invalid.ok, false);
  assertEquals(validatePersonalAnswer("general", "Many people often learn through online courses.").ok, true);
});

Deno.test("answers technical opinion questions through professional judgment mode", () => {
  const query = "What do you think about on-device OCR?";
  const detected = detectIntent(query);
  const built = buildSystemPrompt(query);

  assertEquals(detected.intent, "engineering_opinion");
  assertEquals(built.scope, "personal");
  assertEquals(built.answerMode, "persona_reasoning");
  assert(
    built.systemPrompt.includes("PROFESSIONAL JUDGMENT MODE"),
    "technical opinion prompt did not enable professional judgment",
  );
  assertEquals(
    validatePersonalAnswer(
      "personal",
      "I haven't shared my specific thoughts on on-device OCR. However, it can be useful.",
      query,
    ).ok,
    false,
  );
});

Deno.test("answers verified TensorFlow Lite experience directly", () => {
  const query = "Did you use TensorFlow Lite models previously?";
  const answer = getTemplateAnswer(query);

  assertEquals(detectIntent(query).intent, "experience");
  assert(answer?.reply.startsWith("Yes, I have used TensorFlow Lite"), "TFLite experience was not confirmed directly");
  assert(answer?.reply.includes("squat detection"), "TFLite answer omitted squat detection");
  assertEquals(answer?.resources[0]?.id, "adaptive-exercise-recognition");
});

Deno.test("resolves current employment deterministically from temporal facts", () => {
  const currentEmployment = resolveCurrentEmployment(TEMPORAL_FACTS);
  const latestFormer = findLatestFormerEmployment(TEMPORAL_FACTS);

  assertEquals(currentEmployment, null);
  assertEquals(latestFormer?.value.includes("Vantage Circle"), true);
  assertEquals(latestFormer?.status, "former");
  assertEquals(latestFormer?.isCurrent, false);
  assertEquals(latestFormer?.endDate, "2026-05-08");
  assertEquals(formatDisplayDate("2026-05-08"), "8 May 2026");
});

Deno.test("detects temporal employment and current-state intents", () => {
  const cases = [
    ["Where do you work currently?", "current_employment"],
    ["Where are you working now?", "current_employment"],
    ["What is your current company?", "current_employment"],
    ["Are you still at Vantage Circle?", "current_employment"],
    ["When did you leave Vantage Circle?", "employment_end_date"],
    ["Where did you work previously?", "previous_employment"],
    ["What was your latest job?", "latest_state"],
    ["What are you doing now?", "current_activity"],
    ["Tell me about your work experience.", "employment_history"],
    ["Do you currently have an employer?", "current_employment"],
  ] as const;

  for (const [query, expectedIntent] of cases) {
    assertEquals(detectTemporalIntent(query), expectedIntent, query);
  }
});

Deno.test("temporal templates never present Vantage Circle as current", () => {
  const cases = [
    ["Where do you work currently?", "previously worked at Vantage Circle", "8 May 2026"],
    ["Where are you working now?", "previously worked at Vantage Circle", "8 May 2026"],
    ["What is your current company?", "previously worked at Vantage Circle", "8 May 2026"],
    ["Are you still at Vantage Circle?", "No. I left Vantage Circle on 8 May 2026", "Senior Android Engineer"],
    ["When did you leave Vantage Circle?", "My last working day at Vantage Circle was 8 May 2026.", "8 May 2026"],
    ["Where did you work previously?", "I previously worked at Vantage Circle as a Senior Android Engineer", "8 May 2026"],
    ["What was your latest job?", "My latest job was Senior Android Engineer at Vantage Circle", "8 May 2026"],
    ["What are you doing now?", "open-source Android tooling", "exploring my next engineering opportunity"],
    ["Tell me about your work experience.", "Vantage Circle is a former employer", "KBG Software"],
    ["Do you currently have an employer?", "previously worked at Vantage Circle", "exploring my next opportunity"],
  ] as const;

  for (const [query, expectedA, expectedB] of cases) {
    const answer = getTemporalAnswer(query);
    if (!answer) {
      throw new Error(`${query} did not return a temporal answer`);
    }
    assert(answer.reply.includes(expectedA), `${query} missing ${expectedA}: ${answer.reply}`);
    assert(answer.reply.includes(expectedB), `${query} missing ${expectedB}: ${answer.reply}`);
    assert(!/currently work at Vantage Circle/i.test(answer.reply), `${query} claimed current Vantage Circle work`);
    assert(!/my current employer is Vantage Circle/i.test(answer.reply), `${query} fabricated current employer`);
    assert(Array.isArray(answer.resources), `${query} resources were not an array`);
  }
});

Deno.test("temporal validation rejects stale current employer claims", () => {
  const invalid = validatePersonalAnswer(
    "personal",
    "I currently work at Vantage Circle as a Senior Android Engineer.",
    "Where do you work currently?",
  );

  assertEquals(invalid.ok, false);
  assertEquals(invalid.kind, "temporal");
  assertEquals(
    validatePersonalAnswer(
      "personal",
      "I previously worked at Vantage Circle as a Senior Android Engineer until 8 May 2026.",
      "Where do you work currently?",
    ).ok,
    true,
  );
});

Deno.test("file lookup and query expansion helpers support local retrieval", async () => {
  assertEquals(
    (await retrieveKnowledgeChunks("Where did you learn coding?"))[0]?.id,
    "resume-career-story",
  );
  assertEquals(
    (await retrieveKnowledgeChunks("What is your qualification?"))[0]?.id,
    "resume-education",
  );

  const expansion = parseQueryExpansion('{"intent":"biography","searchTerms":["self taught coding"]}');

  assertEquals(expansion.intent, "biography");
  assertEquals(expansion.searchTerms[0], "self taught coding");
});

Deno.test("temporal source boosting retrieves current status for present-state questions", async () => {
  const currentEmployerChunks = await retrieveKnowledgeChunks("Where do you work currently?");
  const currentActivityChunks = await retrieveKnowledgeChunks("What are you doing now?");
  const state = resolveTemporalState("Where do you work currently?");

  assertEquals(state.currentEmployment, null);
  assertEquals(state.latestFormerEmployment?.endDate, "2026-05-08");
  assert(
    currentEmployerChunks.some((chunk) => chunk.source === "current-status.md" || /status: former|last working day/i.test(chunk.content)),
    "current employment retrieval missed temporal records",
  );
  assert(
    currentActivityChunks.some((chunk) => chunk.source === "current-status.md"),
    "current activity retrieval missed current-status.md",
  );
});

Deno.test("markdown-first orchestration supports broad personal and persona fallback cases", async () => {
  const cases = [
    ["Who are you?", "general", "grounded_synthesis", "resume-identity"],
    ["Tell me about yourself.", "general", "grounded_synthesis", "resume-identity"],
    ["Introduce yourself.", "general", "grounded_synthesis", "resume-identity"],
    ["What do you do?", "general", "grounded_synthesis", "resume-identity"],
    ["How do you handle pressure?", "personality", "persona_reasoning", "resume-mission"],
    ["What kind of leader are you?", "personality", "persona_reasoning", "resume-mission"],
    ["What would you do if ArchGuard failed?", "hypothetical", "persona_reasoning", "resume-mission"],
    ["What was your college registration number?", "education", "unknown", "resume-education"],
  ] as const;

  for (const [query, expectedIntent, expectedMode, expectedSection] of cases) {
    const detected = detectIntent(query);
    const sections = retrieveResumeSections(query);
    const chunks = await retrieveKnowledgeChunks(query);
    const mode = chooseAnswerMode(
      detected.intent === "general" ? detectQueryScope(query) : "personal",
      detected,
      sections,
      sections.length + chunks.length,
      query,
    );

    assertEquals(detected.intent, expectedIntent);
    assertEquals(mode, expectedMode);
    assert(
      sections.some((section) => section.id === expectedSection) ||
        chunks.some((chunk) => chunk.id === expectedSection),
      `${query} did not retrieve ${expectedSection}`,
    );
  }
});
