import type { KnowledgeChunk } from "../knowledge/fileIndex.ts";
import { normalizeCanonicalQuery, normalizeQuery, tokenize } from "./queryNormalizer.ts";

export type ProjectId = "projects-3" | "projects-4" | "projects-5" | "projects-6" | "projects-7" | "projects-8" | "projects-9" | "projects-10" | "projects-11" | "projects-14" | "projects-15" | "projects-16" | "projects-17" | "rn-ocr-camera-flow" | "rn-tapori-architecture" | "cv-project-ocr" | "cv-project-findmyrecipe" | "cv-project-formfit" | "cv-project-digital-me" | "cv-project-tapori" | "cv-project-archguard" | "cv-project-sonicbridge" | "cv-project-biometric" | "cv-vantage-circle" | "experience-4";
export type ProjectResolution = { id: ProjectId; name: string; matchedAlias: string; score: number };

const PROJECTS: Array<{ id: ProjectId; name: string; aliases: string[] }> = [
  { id: "experience-4", name: "Vantage Circle", aliases: ["vantage circle", "vantage fit", "vantage circle employment"] },
  { id: "projects-15", name: "SentinelOps", aliases: ["sentinelops", "sentinel ops", "infrastructure reliability & automated recovery platform", "infrastructure reliability project", "infrastructure reliability"] },
  { id: "projects-17", name: "Exercise Instruction Compiler", aliases: ["exercise instruction compiler", "exercise instruction catalogue", "exercise guidance pipeline", "android prototype", "coach-ready model", "exercise coach model", "rupal das"] },
  { id: "projects-16", name: "SentinalOops", aliases: ["sentinaloops", "sentinal oops", "sentineloops", "monitoring project", "devops project", "devops knowledge", "docker", "docker experience", "prometheus grafana", "observability platform", "devops observability", "incident monitoring"] },
  { id: "projects-11", name: "FormFit", aliases: ["formfit", "form fit"] },
  { id: "projects-10", name: "FindMyRecipe", aliases: ["findmyrecipe", "find my recipe", "cookware"] },
  { id: "projects-5", name: "Tapori AI", aliases: ["tapori", "tapori ai"] },
  { id: "projects-3", name: "ArchGuard", aliases: ["archguard", "arch guard"] },
  { id: "projects-4", name: "SonicBridge", aliases: ["sonicbridge", "sonic bridge", "wifi sound transmitter"] },
  { id: "projects-6", name: "Biometric SDK", aliases: ["biometric sdk", "biometric", "biometric authentication library"] },
  { id: "projects-14", name: "Digital Me", aliases: ["digital me", "digital nizam", "portfolio assistant"] },
  { id: "rn-ocr-camera-flow", name: "OCR", aliases: ["ocr", "ocr app", "ocr application", "react native ocr", "ocr repository", "document scanner"] },
  { id: "projects-15", name: "SentinelOps", aliases: ["sentinelops", "sentinel ops", "infrastructure reliability & automated recovery platform", "infrastructure reliability project", "infrastructure reliability"] },
  { id: "projects-17", name: "Exercise Instruction Compiler", aliases: ["exercise instruction compiler", "exercise instruction catalogue", "exercise guidance pipeline", "android prototype", "coach-ready model", "exercise coach model", "rupal das"] },
  { id: "projects-16", name: "SentinalOops", aliases: ["sentinaloops", "sentinal oops", "sentineloops", "monitoring project", "devops project", "devops knowledge", "docker", "docker experience", "prometheus grafana", "observability platform", "devops observability", "incident monitoring"] },
  { id: "projects-7", name: "Orhan", aliases: ["orhan"] },
  { id: "projects-8", name: "Sally Launcher", aliases: ["sally", "sally launcher"] },
  { id: "projects-9", name: "Shockwave", aliases: ["shockwave"] },
  { id: "rn-tapori-architecture", name: "Tapori AI React Native", aliases: ["tapori react native", "tapori rn", "tapori ai react native"] },
];

const INTENTS: Array<[string, string[]]> = [
  ["ai_ml", ["ai", "ml", "machine learning", "model", "vision", "computer vision", "pose", "inference"]],
  ["backend", ["backend", "server", "edge function", "api", "apis", "database", "supabase", "firebase", "services"]],
  ["technology", ["technology", "technologies", "tech stack", "built with", "framework", "frameworks", "library", "libraries", "language", "languages", "plugin", "plugins", "use", "uses", "written", "know", "knowledge"]],
  ["architecture", ["architecture", "implemented", "implementation", "design", "designed", "decisions", "engineering decisions", "data flow", "components", "transport", "how does", "how is"]],
  ["features", ["feature", "features", "capability", "capabilities", "what does", "functionality", "abstract", "reporting"]],
  ["challenges", ["challenge", "challenges", "problem", "problems", "difficult", "performance", "latency"]],
  ["links", ["repository", "repo", "source code", "play store", "link", "url"]],
  ["comparison", ["compare", "comparison", "difference", "versus", " vs "]],
];

const compact = (value: string): string => normalizeCanonicalQuery(value).replace(/[^a-z0-9]/g, "");

const editDistance = (a: string, b: string): number => {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = row[j];
      row[j] = a[i - 1] === b[j - 1]
        ? diagonal
        : Math.min(row[j] + 1, row[j - 1] + 1, diagonal + 1);
      diagonal = above;
    }
  }
  return row[b.length];
};

export const resolveProjects = (text: string): ProjectResolution[] => {
  const normalized = normalizeQuery(text);
  const tokens = tokenize(text).map(compact);
  const matches = PROJECTS.map((project) => {
    let best = 0;
    let matchedAlias = "";
    for (const alias of project.aliases) {
      const normalizedAlias = normalizeCanonicalQuery(alias);
      const aliasCompact = compact(alias);
      if (normalized.includes(normalizedAlias)) {
        best = Math.max(best, aliasCompact.length > 5 ? 100 : 90);
        matchedAlias = alias;
        continue;
      }
      const distance = Math.min(...tokens.map((token) => editDistance(token, aliasCompact)));
      if (aliasCompact.length >= 5 && distance <= (aliasCompact.length >= 8 ? 2 : 1) && best < 70) {
        best = 70 - distance;
        matchedAlias = alias;
      }
    }
    return { id: project.id, name: project.name, matchedAlias, score: best };
  }).filter((project) => project.score > 0).sort((a, b) => b.score - a.score);
  const exactMatches = matches.filter((project) => project.score >= 90);
  return exactMatches.length ? exactMatches : matches;
};

export const detectKnowledgeIntent = (text: string): string => {
  const normalized = ` ${normalizeQuery(text).replace(/\b(tapori ai|digital me|digital nizam)\b/g, " ").replace(/[^a-z0-9+#]+/g, " ").replace(/\s+/g, " ").trim()} `;
  const matches = INTENTS
    .map(([intent, phrases]) => ({ intent, score: phrases.reduce((sum, phrase) => sum + (normalized.includes(` ${normalizeCanonicalQuery(phrase)} `) ? (intent === "ai_ml" ? 2 : 1) : 0), 0) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  return matches[0]?.intent ?? "overview";
};

export const projectRecordIds: Set<string> = new Set([
  ...PROJECTS.map((project) => project.id),
  "cv-project-ocr", "cv-project-findmyrecipe", "cv-project-formfit", "cv-project-digital-me",
  "cv-project-tapori", "cv-project-archguard", "cv-project-sonicbridge", "cv-project-biometric", "cv-vantage-circle",
]);
