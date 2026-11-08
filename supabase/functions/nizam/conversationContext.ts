import type { ChatMessage } from "./history.ts";
import { resolveProjects, type ProjectResolution } from "./retrieval/projectResolver.ts";

export type ConversationState = {
  activeProject?: ProjectResolution;
  referencedProjects: ProjectResolution[];
  previousUserIntent: string;
  pendingQuestion?: string;
  lastAssistantResponse?: string;
  ambiguousReference: boolean;
  contextDependent: boolean;
};

export type ResolvedConversation = ConversationState & {
  originalQuery: string;
  resolvedQuery: string;
  references: Array<{ phrase: string; meaning: string }>;
};

const CONTEXT_WORDS = /\b(it|its|this|that|the app|the project|both|them|their|these two|these apps|which one|the two|the first app|the second app|the previous one|the latter|the former)\b/i;
const PAIR_WORDS = /\b(both|them|their|these two|these apps|which one|the two|the first app|the second app|compare|comparison|connected|relationship|links?|why did you build them|and)\b/i;
const CORRECTION = /^(?:no\b|nope\b|not that\b|that'?s not what i meant\b|i meant\b)\s*[,;:]?\s*(?:the\s+)?(.+?)\s*[.!?]?$/i;
const QUESTION = /\?|\b(why|what|how|is|are|does|did|can|which|when|where)\b/i;
const SHORT_REFINEMENT = /^(?:recent one|newer|not that one|latest|the (?:19|20)\d{2}(?: version| movie| one)?|another movie|another one|the newer app|the latest app|(?:show|give|get|find) (?:its|the) (?:live )?(?:poster|image|link))\.?$/i;

const uniqueProjects = (projects: ProjectResolution[]): ProjectResolution[] => {
  const seen = new Set<string>();
  return projects.filter((project) => !seen.has(project.id) && seen.add(project.id));
};

const userTurns = (history: ChatMessage[]): ChatMessage[] =>
  history.filter((message) => message.role === "user");

const projectsMentionedChronologically = (history: ChatMessage[]): ProjectResolution[] =>
  uniqueProjects(userTurns(history).flatMap((turn) => resolveProjects(turn.content)));

const latestQuestion = (history: ChatMessage[]): string | undefined =>
  userTurns(history).slice().reverse().find((turn) => QUESTION.test(turn.content))?.content;

export const isContextualRefinement = (query: string): boolean => SHORT_REFINEMENT.test(query.trim());

const latestAssistant = (history: ChatMessage[]): string | undefined =>
  history.slice().reverse().find((message) => message.role === "assistant")?.content;

const replaceSingularReference = (query: string, project: string): string =>
  query.replace(/\b(it|its|this|that|the app|the project|the previous one|the latter|the former)\b/gi, project);

const replacePairReference = (query: string, projects: ProjectResolution[]): string => {
  if (projects.length < 2) return query;
  const [first, second] = projects;
  const names = `${first.name} and ${second.name}`;
  return query
    .replace(/\bwhich one\b/gi, `which of ${names}`)
    .replace(/\b(the first app|the second app)\b/gi, (phrase) =>
      phrase.toLowerCase().startsWith("the first") ? first.name : second.name)
    .replace(/\b(both|them|their|these two|these apps|the two)\b/gi, names);
};

export const resolveConversation = (
  query: string,
  history: ChatMessage[],
): ResolvedConversation => {
  const explicit = resolveProjects(query);
  const priorProjects = projectsMentionedChronologically(history);
  const previousActive = priorProjects.at(-1);
  const correction = query.match(CORRECTION);
  const corrected = correction ? resolveProjects(correction[1]) : [];
  const hasContextReference = CONTEXT_WORDS.test(query);
  const hasPairReference = PAIR_WORDS.test(query);
  const pendingQuestion = correction ? latestQuestion(history) : undefined;
  const refinementQuestion = isContextualRefinement(query)
    ? latestQuestion(history) ?? userTurns(history).at(-1)?.content
    : undefined;

  let referencedProjects: ProjectResolution[];
  if (corrected.length) {
    referencedProjects = uniqueProjects([
      corrected[0],
      ...(pendingQuestion ? resolveProjects(pendingQuestion) : []),
    ]);
  } else if (explicit.length >= 2) {
    referencedProjects = explicit;
  } else if (hasPairReference) {
    referencedProjects = uniqueProjects([...priorProjects, ...explicit]).slice(-2);
  } else if (hasContextReference && explicit.length && previousActive) {
    referencedProjects = uniqueProjects([previousActive, explicit[0]]);
  } else {
    referencedProjects = explicit.length ? [explicit[0]] : previousActive ? [previousActive] : [];
  }

  const activeProject = corrected[0] ?? (
    hasContextReference && previousActive && explicit.length === 1
      ? previousActive
      : explicit[0] ?? previousActive
  );
  const isAmbiguous = hasContextReference && !activeProject && referencedProjects.length === 0;

  let resolvedQuery = query;
  if (correction && corrected[0] && pendingQuestion) {
    resolvedQuery = replaceSingularReference(pendingQuestion, corrected[0].name);
  } else if (refinementQuestion) {
    resolvedQuery = `${refinementQuestion}\nFollow-up refinement: ${query.trim()}\nThe previous assistant answer is context only and is not verified evidence.`;
  } else {
    if (activeProject && hasContextReference) {
      resolvedQuery = replaceSingularReference(query, activeProject.name);
    }
    if (referencedProjects.length >= 2 && hasPairReference) {
      resolvedQuery = replacePairReference(resolvedQuery, referencedProjects);
    }
  }

  if (referencedProjects.length && !referencedProjects.every((project) => resolvedQuery.toLowerCase().includes(project.name.toLowerCase()))) {
    resolvedQuery = `${resolvedQuery}\nResolved projects: ${referencedProjects.map((project) => project.name).join(", ")}`;
  }

  return {
    originalQuery: query,
    resolvedQuery,
    activeProject,
    referencedProjects,
    previousUserIntent: latestQuestion(history) ?? "",
    pendingQuestion,
    lastAssistantResponse: latestAssistant(history),
    ambiguousReference: isAmbiguous,
    contextDependent: Boolean(refinementQuestion || correction || hasContextReference || hasPairReference),
    references: [
      ...(corrected[0] ? [{ phrase: correction?.[1] ?? "correction", meaning: corrected[0].name }] : []),
      ...referencedProjects.slice(0, 2).map((project) => ({ phrase: "conversation entity", meaning: project.name })),
    ],
  };
};
