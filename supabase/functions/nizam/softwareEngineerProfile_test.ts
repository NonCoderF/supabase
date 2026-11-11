import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { retrieveKnowledgeChunks } from "./knowledge/fileIndex.ts";
import { identityProfile } from "./knowledge/identityProfile.ts";
import { buildSimpleSystemPrompt } from "./prompts/simplePromptBuilder.ts";
import { getTemporalAnswer } from "./answers/temporalAnswers.ts";

Deno.test("software engineer identity and broad stack are represented in retrieval", async () => {
  assertEquals(identityProfile.professionalHeadline, "Software Engineer | Mobile Development | Backend Engineering | Web Development | Cloud Services | AI Integration");

  const cases: Array<[string, RegExp]> = [
    ["Who is Nizamuddin Ali Ahmed?", /Software Engineer/i],
    ["What is his primary profession?", /Software Engineer/i],
    ["What is his complete technical stack?", /Mobile Development|Backend Development/i],
    ["Does he develop websites?", /Web Development|HTML5|responsive website/i],
    ["Does he know Node.js?", /Node\.js/i],
    ["What cloud platforms does he use?", /AWS|Firebase|Supabase|Cloudflare|Vercel/i],
    ["Does he use Figma?", /Figma/i],
    ["Does he use Codex and Claude?", /OpenAI Codex|Claude/i],
    ["What is his Android experience?", /Android Native|Jetpack Compose|Kotlin/i],
    ["What projects has he built?", /SonicBridge|FindMyRecipe|ArchGuard/i],
    ["Is he available for Software Engineer roles?", /engineering opportunities|Software Engineer/i],
    ["Explain the architecture of SonicBridge.", /WebSocket|PCM|local-network/i],
  ];

  for (const [question, expected] of cases) {
    const chunks = await retrieveKnowledgeChunks(question, [], 10);
    assert(chunks.some((chunk) => expected.test(chunk.content)), `${question} did not retrieve expected evidence`);
  }
});

Deno.test("historical titles remain accurate while identity is broader", () => {
  const answer = getTemporalAnswer("Where did you work previously?");
  assert(answer);
  assert(answer.reply.includes("Senior Android Developer"));
  assert(!answer.reply.includes("Software Engineer at Vantage Circle"));
});

Deno.test("system prompt preserves API-facing generation behavior and broad identity guidance", () => {
  const built = buildSimpleSystemPrompt({ userPrompt: "Is Nizamuddin only an Android developer?" });
  assert(built.systemPrompt.includes("Software Engineer"));
  assert(built.systemPrompt.includes("native Android as my strongest specialization"));
  assert(built.systemPrompt.includes("CURRENT USER MESSAGE"));
});
