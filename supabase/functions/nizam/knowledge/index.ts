import { identityKnowledge } from "./identityKnowledge.ts";
import { personaKnowledge } from "./personaKnowledge.ts";
import { professionalKnowledge } from "./professionalKnowledge.ts";
import { projectKnowledge } from "./projectKnowledge.ts";
import type { KnowledgeRecord } from "./types.ts";
import { writingKnowledge } from "./writingKnowledge.ts";
import { reactNativeKnowledge } from "./reactNativeKnowledge.ts";
import { PUBLIC_PERSONAL_LIFE_MEMORIES } from "./personal-life.ts";
import { latestCvKnowledge } from "./cvKnowledge.ts";

export const CORE_KNOWLEDGE_IDS = [
  "cv-profile",
  "cv-vantage-circle",
  "cv-project-ocr",
  "cv-project-findmyrecipe",
  "cv-project-formfit",
  "cv-project-digital-me",
  "cv-project-tapori",
  "cv-project-archguard",
  "cv-project-sonicbridge",
  "cv-project-biometric",
  "android-profile", // authoritative Senior Android Engineer positioning
  "projects-15", // SentinelOps / ongoing infrastructure reliability project
  "projects-17", // Exercise Instruction Compiler / Android prototype
  "projects-16", // SentinalOops / DevOps observability and recovery project
  "projects-2", // Adaptive Exercise Recognition
  "projects-3", // ArchGuard
  "projects-4", // SonicBridge / networking
  "projects-11", // FormFit
  "projects-12", // From Recipes to Repetitions
  "projects-13", // Project Development Timeline
  "projects-14", // Digital Me
  "experience-4", // Vantage Circle / architecture, Compose and modularization
  "skills-1",
  "rn-ocr-camera-flow",
  "rn-tapori-architecture",
] as const;

export const NIZAM_KNOWLEDGE: KnowledgeRecord[] = [
  ...latestCvKnowledge,
  ...identityKnowledge,
  ...professionalKnowledge,
  ...projectKnowledge,
  ...writingKnowledge,
  ...personaKnowledge,
  ...reactNativeKnowledge,
  ...PUBLIC_PERSONAL_LIFE_MEMORIES,
];

validateKnowledge(NIZAM_KNOWLEDGE);

function validateKnowledge(records: KnowledgeRecord[]): void {
  if (records.length === 0) throw new Error("Digital Nizam knowledge is empty.");

  const ids = new Set<string>();
  for (const record of records) {
    if (!record.id || !record.category || !record.type || !record.content.trim() || !record.title?.trim()) {
      throw new Error(`Digital Nizam knowledge contains an incomplete record: ${record.id || "unknown"}`);
    }
    if (record.verified !== true) throw new Error(`Digital Nizam knowledge is not verified: ${record.id}`);
    if (ids.has(record.id)) throw new Error(`Digital Nizam knowledge contains a duplicate ID: ${record.id}`);
    ids.add(record.id);
  }

  const missing = CORE_KNOWLEDGE_IDS.filter((id) => !ids.has(id));
  if (missing.length) throw new Error(`Digital Nizam knowledge is missing core records: ${missing.join(", ")}`);
}
