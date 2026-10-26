import type { ChatMessage } from "./history.ts";
import { resolveProjects, type ProjectResolution } from "./retrieval/projectResolver.ts";

export type ConversationState = {
  activeProject?: ProjectResolution;
  referencedProjects: ProjectResolution[];
  previousUserIntent: string;
  pendingQuestion?: string;
  lastAssistantResponse?: string;
  ambiguousReference: boolean;
};

export type ResolvedConversation = ConversationState & {
  originalQuery: string;
  resolvedQuery: string;
  references: Array<{ phrase: string; meaning: string }>;
};

const CONTEXT_WORDS = /\b(it|this|that|the app|the project|both|the previous one|the latter|the former)\b/i;
const CORRECTION = /^(?:no|nope|not that|that'?s not what i meant|i meant)\s*[,;:]?\s*(?:the\s+)?(.+?)\s*[.!?]?$/i;
const QUESTION = /\?|\b(why|what|how|is|are|does|did|can|which|when|where)\b/i;

const uniqueProjects = (projects: ProjectResolution[]): ProjectResolution[] => {
  const seen = new Set<string>();
  return projects.filter((project) => !seen.has(project.id) && seen.add(project.id));
};

const userTurns = (history: ChatMessage[]): ChatMessage[] => history.filter((message) => message.role === "user");

const latestUserProjects = (history: ChatMessage[]): ProjectResolution[] => {
  const turns = userTurns(history).slice().reverse();
  for (const turn of turns) {
    const projects = resolveProjects(turn.content);
    if (projects.length) return projects;
  }
  return [];
};

const latestQuestion = (history: ChatMessage[]): string | undefined => {
  const turns = userTurns(history).slice().reverse();
  return turns.find((turn) => QUESTION.test(turn.content))?.content;
};

const latestAssistant = (history: ChatMessage[]): string | undefined =>
  history.slice().reverse().find((message) => message.role === "assistant")?.content;

const replaceReference = (query: string, project: string): string =>
  query.replace(/\b(it|this|that|the app|the project|the previous one|the latter|the former)\b/gi, project);

export const resolveConversation = (
  query: string,
  history: ChatMessage[],
): ResolvedConversation => {
  const explicit = resolveProjects(query);
  const previousProjects = latestUserProjects(history);
  const correction = query.match(CORRECTION);
  const corrected = correction ? resolveProjects(correction[1]) : [];
  const hasContextReference = CONTEXT_WORDS.test(query);
  // In a follow-up such as "Is it connected to FindMyRecipe?", the explicit
  // project is the comparison target; the pronoun still points at the prior
  // active project.
  const activeProject = corrected[0] ?? (hasContextReference ? previousProjects[0] ?? explicit[0] : explicit[0] ?? previousProjects[0]);
  const references = uniqueProjects([...corrected, ...explicit, ...previousProjects]);
  const pendingQuestion = correction ? latestQuestion(history) : undefined;
  const isAmbiguous = hasContextReference && !activeProject;

  let resolvedQuery = query;
  if (correction && corrected[0] && pendingQuestion) {
    resolvedQuery = replaceReference(pendingQuestion, corrected[0].name);
    if (!resolveProjects(resolvedQuery).some((project) => project.id === corrected[0].id)) {
      resolvedQuery = `${corrected[0].name}: ${pendingQuestion}`;
    }
  } else if (activeProject && hasContextReference) {
    resolvedQuery = replaceReference(query, activeProject.name);
  }

  return {
    originalQuery: query,
    resolvedQuery,
    activeProject,
    referencedProjects: references,
    previousUserIntent: latestQuestion(history) ?? "",
    pendingQuestion,
    lastAssistantResponse: latestAssistant(history),
    ambiguousReference: isAmbiguous,
    references: [
      ...(corrected[0] ? [{ phrase: correction?.[1] ?? "correction", meaning: corrected[0].name }] : []),
      ...(activeProject && hasContextReference ? [{ phrase: query.match(CONTEXT_WORDS)?.[0] ?? "reference", meaning: activeProject.name }] : []),
    ],
  };
};
