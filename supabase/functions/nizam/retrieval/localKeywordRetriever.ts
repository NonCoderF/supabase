import { retrieveKnowledgeChunks, type KnowledgeChunk } from "../knowledge/fileIndex.ts";

const MAX_RESULTS = 8;

export type LocalRetrievalResult = {
  chunks: KnowledgeChunk[];
  strategy: "local_keyword" | "none";
  query: string;
  diagnostics: Array<{ id: string; title?: string; score: number; contentPreview: string }>;
};

export const retrieveLocalKeywordKnowledge = async (
  userPrompt: string,
  recentConversation: string[] = [],
): Promise<LocalRetrievalResult> => {
  const query = [userPrompt, ...recentConversation].filter(Boolean).join("\n");
  const chunks = await retrieveKnowledgeChunks(query, [], MAX_RESULTS);
  return {
    chunks,
    strategy: chunks.length ? "local_keyword" : "none",
    query,
    diagnostics: chunks.map((chunk, index) => ({
      id: chunk.id,
      title: chunk.title,
      score: Math.round(Math.max(0, 1 - index / MAX_RESULTS) * 10000) / 10000,
      contentPreview: chunk.content.replace(/\s+/g, " ").slice(0, 220),
    })),
  };
};
