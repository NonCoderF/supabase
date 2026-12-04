import { buildKnowledgeIndex, retrieveKnowledgeChunks, type KnowledgeChunk } from "../knowledge/fileIndex.ts";
import { detectKnowledgeIntent, projectRecordIds, resolveProjects, type ProjectResolution } from "./projectResolver.ts";
import { entityToKnowledgeRecord, resolvePersonalEntities } from "../knowledge/personalEntities.ts";

const MAX_RESULTS = 10;

const CV_CONTEXT_FOR_PROJECT: Record<string, string> = {
  "projects-3": "cv-project-archguard",
  "projects-4": "cv-project-sonicbridge",
  "projects-5": "cv-project-tapori",
  "projects-6": "cv-project-biometric",
  "projects-10": "cv-project-findmyrecipe",
  "projects-11": "cv-project-formfit",
  "projects-14": "cv-project-digital-me",
  "rn-ocr-camera-flow": "cv-project-ocr",
  "experience-4": "cv-vantage-circle",
};

export type LocalRetrievalResult = {
  chunks: KnowledgeChunk[];
  strategy: "local_keyword" | "none";
  query: string;
  diagnostics: Array<{ id: string; title?: string; score: number; contentPreview: string }>;
  projects: ProjectResolution[];
  intent: string;
  privateEntityIds: string[];
};

export type LocalRetrievalOptions = {
  includePrivate?: boolean;
};

export const retrieveLocalKeywordKnowledge = async (
  userPrompt: string,
  recentConversation: string[] = [],
  options: LocalRetrievalOptions = {},
): Promise<LocalRetrievalResult> => {
  const query = [userPrompt, ...recentConversation].filter(Boolean).join("\n");
  const currentProjects = resolveProjects(userPrompt);
  const projects = currentProjects.length ? currentProjects : resolveProjects(query);
  const intent = detectKnowledgeIntent(userPrompt);
  const matchedEntities = resolvePersonalEntities(userPrompt, recentConversation);
  const privateEntityIds = options.includePrivate ? [] : matchedEntities.map((entity) => entity.id);
  const broad = (await retrieveKnowledgeChunks(query, [], MAX_RESULTS + projects.length + 12))
    .filter((chunk) => chunk.source !== "latest-cv-2026");
  const targetedIds = [
    /become.*android|start.*android|learn.*android/i.test(userPrompt) ? "life-programming-origin-public" : "",
    /dto|repository|use case|clean architecture/i.test(userPrompt) ? "rn-architecture-engineering" : "",
    /usecallback|usememo|hook/i.test(userPrompt) ? "rn-react-fundamentals" : "",
    /flatlist|keyextractor|list/i.test(userPrompt) ? "rn-ui-and-lists" : "",
    /tapori.*react native|react native.*tapori/i.test(userPrompt) ? "rn-tapori-auth-chat" : "",
    /tapori.*react native|react native.*tapori/i.test(userPrompt) ? "rn-tapori-native-bridges" : "",
  ].filter(Boolean);
  const relationshipIds = projects.some((project) => project.id === "projects-10") && projects.some((project) => project.id === "projects-11")
    ? ["projects-12"]
    : [];
  const explicitIds: Set<string> = new Set(projects.flatMap((project) => [project.id, CV_CONTEXT_FOR_PROJECT[project.id] ?? "", ...relationshipIds]));
  const allKnowledge = projects.length || targetedIds.length ? await buildKnowledgeIndex() : [];
  const selectedIds = projects.flatMap((project) => [project.id, CV_CONTEXT_FOR_PROJECT[project.id] ?? ""]);
  const projectChunks = [...selectedIds, ...relationshipIds]
    .map((id) => allKnowledge.find((chunk) => chunk.id === id))
    .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk));
  const targetedChunks = targetedIds
    .map((id) => allKnowledge.find((chunk) => chunk.id === id))
    .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk));
  const remaining = broad.filter((chunk) => !explicitIds.has(chunk.id));
  const publicChunks = projects.length
    ? [...projectChunks, ...targetedChunks, ...remaining.filter((chunk) => !projectRecordIds.has(chunk.id))].slice(0, Math.min(MAX_RESULTS, projectChunks.length + targetedChunks.length + 5))
    : [...targetedChunks, ...broad].filter((chunk, index, list) => list.findIndex((candidate) => candidate.id === chunk.id) === index).slice(0, MAX_RESULTS);
  const entityChunks = options.includePrivate ? matchedEntities.map(entityToKnowledgeRecord) : [];
  const chunks = [...entityChunks, ...publicChunks].slice(0, MAX_RESULTS);
  return {
    chunks,
    strategy: chunks.length ? "local_keyword" : "none",
    query,
    projects,
    intent,
    privateEntityIds,
    diagnostics: chunks.map((chunk, index) => ({
      id: chunk.id,
      title: chunk.title,
      score: Math.round(Math.max(0, 1 - index / MAX_RESULTS) * 10000) / 10000,
      contentPreview: chunk.content.replace(/\s+/g, " ").slice(0, 220),
    })),
  };
};
