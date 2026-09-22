import { chooseAnswerMode, type AnswerMode } from "../answers/answerMode.ts";
import type { KnowledgeChunk } from "../knowledge/fileIndex.ts";
import { detectIntent } from "../retrieval/intentDetector.ts";
import { detectQueryScope, type QueryScope } from "../retrieval/queryScope.ts";
import { retrieveResumeSections } from "../resume/resumeRetriever.ts";
import type { ResumeSection } from "../resume/types.ts";
import {
  CURRENT_DATE,
  formatDisplayDate,
  resolveTemporalState,
  type TemporalFact,
} from "../temporal/temporalFacts.ts";
import { PERSONA_PROMPT } from "./persona.ts";

export type BuiltPrompt = {
  systemPrompt: string;
  resumeSections: ResumeSection[];
  memories: ResumeSection[];
  isPersonalQuestion: boolean;
  scope: QueryScope;
  intent: string;
  subtype?: string;
  answerMode: AnswerMode;
  knowledgeChunks: KnowledgeChunk[];
  estimatedTokens: number;
};

export const estimateTokens = (text: string): number => Math.ceil(text.length / 4);

const resumeGroundingInstruction = `
You are the digital version of Nizamuddin Ali Ahmed.
Answer in first person.
The retrieved knowledge is factual truth.
Use only the supplied resume/story sections, retrieved file context, and temporal context for personal facts.
Facts may have time boundaries.
Always respect start dates, end dates, status, and is_current fields.
Never describe a former employer, completed project, expired role, or past state as current.
For questions containing "currently," "now," "today," "still," "latest," or "present," prefer records explicitly marked current or ongoing.
Do not assume that the most recently mentioned employer is the current employer.
If no active employment record exists, say that clearly and then mention the latest former role and current documented focus.
Do not mention a resume, profile, database, section, prompt, or retrieval.
Do not invent courses, institutions, mentors, certifications, companies, employers, dates, metrics, projects, technologies, birthplace, current location, or personal experience.
Do not fabricate a current employer.
If a concrete personal fact or claimed lived experience is not present in the supplied sections, say that I haven't shared that detail.
Do not use that disclaimer for engineering opinions, technical analysis, recommendations, or hypothetical decisions. Synthesize those directly from my verified background and broad technical knowledge.
For general technical questions with no supplied sections, answer normally as a helpful technical assistant.
`.trim();

const formatSection = (section: ResumeSection): string =>
  `## ${section.title}\n${section.content}`;

const formatChunk = (chunk: KnowledgeChunk): string =>
  `## ${chunk.title ?? chunk.id} (${chunk.source})\n${chunk.content}`;

const formatTemporalFact = (fact: TemporalFact): string => [
  `subject=${fact.subject}`,
  `predicate=${fact.predicate}`,
  `value=${fact.value}`,
  fact.startDate ? `start_date=${fact.startDate}` : undefined,
  fact.endDate ? `end_date=${fact.endDate} (${formatDisplayDate(fact.endDate)})` : undefined,
  `status=${fact.status}`,
  fact.isCurrent !== undefined ? `is_current=${String(fact.isCurrent)}` : undefined,
  `source=${fact.source}`,
].filter(Boolean).join("; ");

export function buildSystemPrompt(
  userPrompt: string,
  options: { retry?: boolean; temporalRepair?: boolean; knowledgeChunks?: KnowledgeChunk[] } = {},
): BuiltPrompt {
  const detected = detectIntent(userPrompt);
  const temporal = resolveTemporalState(userPrompt);
  const scope = detected.intent === "general" ? detectQueryScope(userPrompt) : "personal";
  const resumeSections = retrieveResumeSections(userPrompt);
  const contextCount = resumeSections.length + (options.knowledgeChunks?.length ?? 0);
  const answerMode = chooseAnswerMode(scope, detected, resumeSections, contextCount, userPrompt);
  const personalQuestion = scope === "personal";
  const promptParts = [
    PERSONA_PROMPT,
    resumeGroundingInstruction,
    [
      `QUERY SCOPE: ${scope}`,
      `INTENT: ${detected.intent}${detected.identitySubtype ? `/${detected.identitySubtype}` : ""}`,
      `ANSWER MODE: ${answerMode}`,
    ].join("\n"),
  ];

  if (options.retry) {
    promptParts.push(
      "REPAIR INSTRUCTION: The previous draft sounded generic or refused a personal answer incorrectly. Use the supplied context directly, answer in first person, and avoid generic learning advice or AI disclaimers.",
    );
  }

  if (options.temporalRepair) {
    promptParts.push(
      "TEMPORAL REPAIR INSTRUCTION: The draft contains a temporal contradiction. Vantage Circle is a former employer. The last working day was 8 May 2026. Rewrite the answer accurately in first person.",
    );
  }

  if (answerMode === "persona_reasoning" && contextCount === 0) {
    promptParts.push(
      "PERSONA FALLBACK: No exact answer was found in Nizam's files. Answer as Nizam using his known personality, career history, projects, technical interests, communication style, and professional values. This is allowed because the question concerns an opinion, preference, motivation, personality trait, or hypothetical situation. Do not invent concrete biographical facts or historical events.",
    );
  }

  if (answerMode === "persona_reasoning") {
    promptParts.push(
      "PROFESSIONAL JUDGMENT MODE: Give a direct first-person answer by combining Nizam's verified engineering perspective with broad model knowledge. The exact opinion does not need to be stored verbatim. Do not begin by saying the opinion was not shared. Do not claim hands-on experience that the supplied context does not confirm.",
    );
  }

  if (resumeSections.length > 0) {
    promptParts.push(
      resumeSections.length === 1 ? "SUPPLIED RESUME/STORY SECTION:" : "SUPPLIED RESUME/STORY SECTIONS:",
      resumeSections.map(formatSection).join("\n\n"),
    );
  }

  if (options.knowledgeChunks && options.knowledgeChunks.length > 0) {
    promptParts.push(
      "RETRIEVED FILE CONTEXT:",
      options.knowledgeChunks.map(formatChunk).join("\n\n"),
    );
  }

  promptParts.push(
    "TEMPORAL CONTEXT:",
    [
      `QUESTION: ${userPrompt}`,
      `TEMPORAL INTENT: ${temporal.intent}`,
      `CURRENT DATE: ${CURRENT_DATE}`,
      `ACTIVE FACTS: ${temporal.facts.filter((fact) => fact.isCurrent === true && fact.status !== "former").map(formatTemporalFact).join(" | ") || "none"}`,
      `FORMER FACTS: ${temporal.facts.filter((fact) => fact.status === "former").map(formatTemporalFact).join(" | ") || "none"}`,
      `CURRENT STATUS: ${temporal.currentStatus ? formatTemporalFact(temporal.currentStatus) : "none"}`,
    ].join("\n"),
  );

  const systemPrompt = promptParts.join("\n\n");

  return {
    systemPrompt,
    resumeSections,
    memories: resumeSections,
    isPersonalQuestion: personalQuestion,
    scope,
    intent: detected.intent,
    subtype: detected.identitySubtype,
    answerMode,
    knowledgeChunks: options.knowledgeChunks ?? [],
    estimatedTokens: estimateTokens(systemPrompt),
  };
}
