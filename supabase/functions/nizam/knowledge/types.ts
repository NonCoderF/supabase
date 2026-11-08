export type KnowledgeType =
  | "project"
  | "experience"
  | "skill"
  | "preference"
  | "fact";

export type MemoryVisibility = "public" | "private" | "restricted";

export type KnowledgeRelationship = {
  relationship: "inspired_by" | "related_to";
  source: string;
  target: string;
  explanation: string;
  integration: "conceptual" | "technical";
  technicalIntegrationVerified: boolean;
};

export interface KnowledgeRecord {
  id: string;
  source: string;
  category: string;
  type: KnowledgeType;
  title?: string;
  content: string;
  topics: string[];
  keywords: string[];
  verified: true;
  visibility?: MemoryVisibility;
  priority?: number;
  relationships?: KnowledgeRelationship[];
}
