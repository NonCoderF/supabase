import { buildKnowledgeIndex, retrieveKnowledgeChunks, type KnowledgeChunk } from "../knowledge/fileIndex.ts";
import { detectKnowledgeIntent, projectRecordIds, resolveProjects, type ProjectResolution } from "./projectResolver.ts";
import { entityToKnowledgeRecord, resolvePersonalEntities } from "../knowledge/personalEntities.ts";

const MAX_RESULTS = 10;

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
  const broad = await retrieveKnowledgeChunks(query, [], MAX_RESULTS + projects.length);
  const explicitIds: Set<string> = new Set(projects.map((project) => project.id));
  const allKnowledge = projects.length ? await buildKnowledgeIndex() : [];
  const projectChunks = allKnowledge.filter((chunk) => explicitIds.has(chunk.id));
  const remaining = broad.filter((chunk) => !explicitIds.has(chunk.id));
  const publicChunks = projects.length
    ? [...projectChunks, ...remaining.filter((chunk) => !projectRecordIds.has(chunk.id))].slice(0, MAX_RESULTS)
    : broad.slice(0, MAX_RESULTS);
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
