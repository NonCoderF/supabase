import { assert, assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { identityProfile } from "./knowledge/identityProfile.ts";
import { retrieveLocalKeywordKnowledge } from "./retrieval/localKeywordRetriever.ts";
import { buildSimpleSystemPrompt } from "./prompts/simplePromptBuilder.ts";

const cases: Array<[string, RegExp]> = [
  ["Tell me about yourself.", /Senior Android Engineer|6\+ years/i],
  ["What was your contribution at Vantage Circle?", /Vantage Circle|60%|Jetpack Compose/i],
  ["Explain your MVP-to-MVVM migration.", /MVP.*MVVM|MVVM.*MVP/i],
  ["How did you use Jetpack Compose?", /Jetpack Compose/i],
  ["Tell me about your Android architecture experience.", /Clean Architecture|modularization|MVVM/i],
  ["Explain ArchGuard.", /ArchGuard|architecture guidelines/i],
  ["Tell me about your computer vision experience.", /ML Kit|TensorFlow Lite|pose/i],
  ["Are you experienced with React Native?", /React Native/i],
  ["Why should we hire you as a Senior Android Engineer?", /Senior Android Engineer|Android/i],
];

Deno.test("profile has the requested primary identity", () => {
  assertEquals(identityProfile.professionalHeadline, "Senior Android Engineer | Kotlin | Java | Jetpack Compose");
});

Deno.test("recruiter questions retrieve grounded, relevant profile evidence", async () => {
  for (const [question, expected] of cases) {
    const retrieval = await retrieveLocalKeywordKnowledge(question);
    const evidence = retrieval.chunks.map((chunk) => chunk.content).join("\n");
    assert(expected.test(evidence), `${question} did not retrieve relevant evidence`);
  }
});

Deno.test("Android retrieval prioritizes professional Android evidence over DevOps projects", async () => {
  const retrieval = await retrieveLocalKeywordKnowledge("Tell me about your Android development experience.");
  assert(retrieval.chunks.some((chunk) => chunk.id === "android-profile" || chunk.id === "experience-4" || chunk.id === "resume-experience"));
  assert(!retrieval.chunks.slice(0, 3).every((chunk) => /sentinelops|sentinaloops|devops/i.test(chunk.content)));
});

Deno.test("prompt enforces first-person senior Android positioning and honest boundaries", () => {
  const prompt = buildSimpleSystemPrompt({ userPrompt: "Why should we hire you as a Senior Android Engineer?" });
  assert(prompt.systemPrompt.includes("Speak naturally in first person as Nizam"));
  assert(prompt.systemPrompt.includes("Senior Android Engineer | Kotlin | Java | Jetpack Compose"));
  assert(prompt.systemPrompt.includes("Never invent personal history."));
});
