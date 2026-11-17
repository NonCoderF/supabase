import { normalizeQuery } from "../retrieval/queryNormalizer.ts";
import type { ResumeResourceRef } from "../resume/types.ts";

export type ResourceType =
  | "identity"
  | "project"
  | "experience"
  | "article"
  | "biography"
  | "education"
  | "skills";

export type ResourceCard = {
  type: ResourceType;
  id: string;
  title: string;
  label?: string;
  subtitle?: string;
  url?: string;
  alternateUrls?: string[];
  playStoreUrl?: string;
};

type ResourceDefinition = ResourceCard & {
  memoryIds?: string[];
  keywords: string[];
  relatedKnowledgeIds?: string[];
  semanticTopics?: string[];
};

type ResourceSource = {
  id: string;
  resources?: ResumeResourceRef[];
};

export type ResourceRelevanceDiagnostic = {
  id: string;
  score: number;
  matchedEvidenceIds: string[];
  matchedTopics: string[];
  selected: boolean;
};

export type SemanticResourceSelection = {
  resources: ResourceCard[];
  diagnostics: ResourceRelevanceDiagnostic[];
};

const RESOURCES: ResourceDefinition[] = [
  {
    type: "identity",
    id: "profile",
    title: "Nizamuddin Ali Ahmed",
    subtitle: "Software Engineer",
    memoryIds: ["resume-identity", "identity-summary"],
    keywords: ["who are you", "tell me about yourself", "name", "identity"],
  },
  {
    type: "identity",
    id: "date-of-birth",
    title: "Date of Birth",
    subtitle: "11 April 1993",
    memoryIds: ["identity-dob"],
    keywords: ["date of birth", "birthday", "dob", "when were you born"],
  },
  {
    type: "identity",
    id: "birthplace",
    title: "Birthplace",
    subtitle: "Verified birthplace",
    memoryIds: ["identity-birthplace"],
    keywords: ["birthplace", "place of birth"],
  },
  {
    type: "biography",
    id: "career-transition",
    title: "Career Transition",
    subtitle: "Self-taught path from Mechanical Engineering to Android engineering",
    memoryIds: ["biography-career-transition", "resume-career-story"],
    keywords: [
      "self-taught",
      "career transition",
      "coding journey",
      "developer journey",
      "android developer",
    ],
  },
  {
    type: "project",
    id: "findmyrecipe",
    title: "FindMyRecipe",
    subtitle: "Android ingredient-photo recipe discovery app with a Supabase AI backend",
    url: "https://github.com/NonCoderF/CookWare",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.sparkstudios.findmyrecipe",
    memoryIds: ["project-findmyrecipe", "project-summary"],
    relatedKnowledgeIds: ["projects-10", "project-findmyrecipe"],
    semanticTopics: ["android", "recipes", "ingredient recognition", "camera", "openai", "supabase", "serverless backend"],
    keywords: ["findmyrecipe", "find my recipe", "cookware", "recipe app", "ingredient photos", "recipe discovery", "cook edge function"],
  },
  {
    type: "project",
    id: "adaptive-exercise-recognition",
    title: "Adaptive Exercise Recognition",
    subtitle: "On-device pose, TensorFlow Lite, validation, and anti-cheat engineering",
    memoryIds: ["projects-2"],
    relatedKnowledgeIds: ["projects-2"],
    semanticTopics: ["computer vision", "pose detection", "activity recognition", "on-device ml", "tensorflow lite", "movement recognition"],
    keywords: ["adaptive exercise recognition", "exercise recognition", "squat detection", "tensorflow lite", "tflite", "pose detection", "on-device ml"],
  },
  {
    type: "project",
    id: "formfit",
    title: "FormFit",
    subtitle: "Android fitness tracking with camera-based exercise recognition",
    url: "https://github.com/NonCoderF/fitness",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.sparkstudios.formfit",
    memoryIds: ["project-formfit", "projects-recipes-to-repetitions"],
    relatedKnowledgeIds: ["projects-11", "projects-recipes-to-repetitions", "project-formfit"],
    semanticTopics: ["fitness", "exercise tracking", "pose detection", "tensorflow lite", "camera", "movement recognition", "repetition counting"],
    keywords: ["formfit", "form fit", "fitness app", "push ups", "squats", "jumping jacks", "treadmill", "record and repeat", "exercise recognition"],
  },
  {
    type: "project",
    id: "sentinelops",
    title: "SentinelOps",
    subtitle: "Ongoing infrastructure reliability and automated recovery project",
    memoryIds: ["projects-15"],
    relatedKnowledgeIds: ["projects-15"],
    semanticTopics: ["infrastructure reliability", "observability", "incident detection", "automated recovery", "sre"],
    keywords: ["sentinelops", "sentinel ops", "infrastructure reliability", "infrastructure reliability project", "automated recovery"],
  },
  {
    type: "project",
    id: "sentinaloops",
    title: "SentinalOops",
    subtitle: "DevOps observability, incident monitoring, and operator-assisted recovery project",
    url: "https://github.com/NonCoderF/SentinalOops",
    memoryIds: ["projects-16"],
    relatedKnowledgeIds: ["projects-16"],
    semanticTopics: ["devops", "observability", "docker", "prometheus", "grafana", "alertmanager", "incident monitoring", "recovery workflows"],
    keywords: ["sentinaloops", "sentinal oops", "monitoring project", "devops project", "observability platform", "incident monitoring", "docker", "prometheus", "grafana", "alertmanager"],
  },
  {
    type: "project",
    id: "archguard",
    title: "ArchGuard",
    subtitle: "Kotlin Gradle plugin for executable architecture rules",
    url: "https://github.com/NonCoderF/ArchGuard",
    memoryIds: ["project-archguard", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-3", "project-archguard"],
    semanticTopics: ["software architecture", "modularization", "feature-first architecture", "architecture enforcement", "gradle plugin"],
    keywords: ["archguard", "architecture rules", "gradle plugin"],
  },
  {
    type: "project",
    id: "sonicbridge-live-web-app",
    title: "SonicBridge — Live Web App",
    label: "SonicBridge — Live Web App",
    subtitle: "Try the live browser receiver",
    url: "https://sonicbridge-navy.vercel.app/",
    memoryIds: ["project-sonicbridge", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-4", "project-sonicbridge"],
    semanticTopics: ["web audio", "browser receiver", "live demo", "audio streaming"],
    keywords: ["sonicbridge", "sonic bridge", "live demo", "web app", "web receiver", "try sonicbridge"],
  },
  {
    type: "project",
    id: "sonicbridge-android-mobile",
    title: "SonicBridge — Android Mobile",
    label: "SonicBridge — Android Mobile",
    subtitle: "Published receiver app on Google Play",
    url: "https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge",
    memoryIds: ["project-sonicbridge", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-4", "project-sonicbridge"],
    semanticTopics: ["android mobile", "receiver app", "audiotrack", "google play"],
    keywords: ["sonicbridge", "sonic bridge", "android mobile", "android phone", "receiver app", "phone app", "download sonicbridge", "google play"],
  },
  {
    type: "project",
    id: "sonicbridge-android-tv",
    title: "SonicBridge — Android TV",
    label: "SonicBridge — Android TV",
    subtitle: "Published transmitter app on Google Play",
    url: "https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge.tv",
    memoryIds: ["project-sonicbridge", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-4", "project-sonicbridge"],
    semanticTopics: ["android tv", "transmitter app", "audio capture", "google play"],
    keywords: ["sonicbridge", "sonic bridge", "android tv", "tv app", "transmitter app", "download sonicbridge tv", "google play"],
  },
  {
    type: "project",
    id: "sonicbridge-source-code",
    title: "SonicBridge — Source Code",
    label: "SonicBridge — Source Code",
    subtitle: "Android TV transmitter repository",
    url: "https://github.com/NonCoderF/Wifi-Sound-Transmitter-TV-App",
    memoryIds: ["project-sonicbridge", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-4", "project-sonicbridge"],
    semanticTopics: ["tcp networking", "local networking", "audio streaming", "android tv", "network reliability", "pcm", "web audio", "websocket"],
    keywords: ["sonicbridge", "sonic bridge", "source code", "audio streaming", "android tv", "pcm", "web audio", "websocket", "audio latency"],
  },
  {
    type: "project",
    id: "tapori-ai",
    title: "Tapori AI",
    subtitle: "Android AI chatbot app",
    url: "https://play.google.com/store/apps/details?id=com.sparkstudios.tapori.ai.chatbot",
    memoryIds: ["project-tapori-ai", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-5", "project-tapori-ai"],
    semanticTopics: ["ai product", "openai integration", "android ai"],
    keywords: ["tapori ai", "tapori", "ai chatbot"],
  },
  {
    type: "project",
    id: "biometric-sdk",
    title: "Biometric SDK",
    subtitle: "Reusable Android biometric authentication SDK",
    url: "https://github.com/NonCoderF/biometric-sdk",
    memoryIds: ["project-biometric-sdk", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-6", "project-biometric-sdk"],
    semanticTopics: ["biometric authentication", "sdk design", "fingerprint authentication"],
    keywords: ["biometric sdk", "biometric", "fingerprint", "face authentication"],
  },
  {
    type: "project",
    id: "orhan",
    title: "Orhan Project",
    subtitle: "Public portfolio project with limited shared details",
    memoryIds: ["project-orhan", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-7", "project-orhan"],
    keywords: ["orhan", "orhan project"],
  },
  {
    type: "project",
    id: "sally-launcher",
    title: "Sally Launcher",
    subtitle: "Custom Android launcher exploration",
    memoryIds: ["project-sally-launcher", "project-summary", "resume-projects"],
    relatedKnowledgeIds: ["projects-8", "project-sally-launcher"],
    semanticTopics: ["android launcher", "platform experience"],
    keywords: ["sally launcher", "sally", "launcher"],
  },
  {
    type: "experience",
    id: "vantage-circle",
    title: "Vantage Circle",
    subtitle: "Senior Android Developer work on enterprise Android apps",
    memoryIds: ["experience-vantage-circle", "career-summary", "resume-experience"],
    relatedKnowledgeIds: ["experience-4", "experience-vantage-circle"],
    semanticTopics: ["legacy modernization", "mvp", "mvvm", "jetpack compose", "modularization"],
    keywords: ["vantage circle", "vc"],
  },
  {
    type: "project",
    id: "ocr",
    title: "OCR",
    subtitle: "React Native camera and AI image-analysis application",
    url: "https://github.com/NonCoderF/Ocr",
    relatedKnowledgeIds: ["rn-ocr-camera-flow", "rn-ocr-analysis-boundary", "rn-ocr-analysis-state", "rn-ocr-stack"],
    keywords: ["ocr", "react native ocr", "camera image analysis", "ai image analysis"],
  },
  {
    type: "experience",
    id: "geekworkx-technologies",
    title: "Geekworkx",
    subtitle: "React Native CRM work in 2020 before native Android specialization",
    memoryIds: ["experience-geekworkx", "career-summary", "resume-experience"],
    keywords: ["geekworkx", "react native crm", "react native at geekworkx", "2020"],
  },
  {
    type: "experience",
    id: "kbg-software",
    title: "KBG Software",
    subtitle: "Early professional Android journey",
    memoryIds: ["experience-kbg", "career-summary", "resume-experience"],
    keywords: ["kbg", "kbg software"],
  },
  {
    type: "article",
    id: "subtitle-algorithm",
    title: "Subtitle Algorithm",
    subtitle: "Algorithmic handling of subtitle timing and text",
    memoryIds: ["article-subtitle-algorithm", "article-writing", "resume-articles"],
    keywords: ["subtitle algorithm", "subtitle", "subtitles"],
  },
  {
    type: "article",
    id: "in-app-updates",
    title: "In-App Updates",
    subtitle: "Android app update flows and distribution",
    memoryIds: ["article-in-app-updates", "article-writing", "resume-articles"],
    keywords: ["in-app updates", "in app updates", "android app updates"],
  },
  {
    type: "article",
    id: "plug-and-play-biometric-system",
    title: "Plug-and-Play Biometric System",
    subtitle: "Reusable biometric authentication integration",
    memoryIds: ["article-biometric-system", "article-writing", "project-biometric-sdk", "resume-articles"],
    keywords: ["plug-and-play biometric", "plug and play biometric", "biometric system"],
  },
  {
    type: "article",
    id: "pyaar-ka-algorithm",
    title: "Pyaar Ka Algorithm",
    subtitle: "Algorithmic thinking explained in a relatable style",
    memoryIds: ["article-pyaar-ka-algorithm", "article-writing", "resume-articles"],
    keywords: ["pyaar ka algorithm", "pyaar"],
  },
  {
    type: "education",
    id: "mechanical-engineering",
    title: "Mechanical Engineering",
    subtitle: "Bachelor of Engineering, Royal School of Engineering and Technology",
    memoryIds: ["education-mechanical-engineering", "identity-education", "biography-origin", "resume-education"],
    keywords: [
      "qualification",
      "qualifications",
      "mechanical engineering",
      "education",
      "study",
      "studied",
      "degree",
      "college",
      "university",
      "academic background",
      "highest qualification",
    ],
  },
  {
    type: "skills",
    id: "android",
    title: "Android Engineering",
    subtitle: "Kotlin, Java, Android SDK, Compose, Material3, platform APIs",
    memoryIds: ["skills-android", "resume-skills"],
    keywords: ["android skills", "android", "kotlin", "compose", "material3"],
  },
  {
    type: "skills",
    id: "architecture",
    title: "Architecture",
    subtitle: "MVVM, modularization, SDK design, architecture automation",
    memoryIds: ["skills-architecture", "resume-skills"],
    keywords: ["architecture skills", "clean architecture", "mvvm", "modularization"],
  },
  {
    type: "skills",
    id: "build-tooling",
    title: "Build Tooling",
    subtitle: "Gradle plugins, DSLs, build automation, developer tools",
    memoryIds: ["skills-build-tooling", "resume-skills"],
    keywords: ["build tooling", "gradle", "developer tools", "automation"],
  },
];

export const resolveRelevantResources = (
  query: string,
  topics: string[],
  memories: ResourceSource[],
): ResourceCard[] => {
  const intentAware = resolveIntentAwareResources(query);
  if (intentAware !== null) return intentAware;

  const semanticText = normalizeQuery([query, ...topics].join(" "));
  const memoryIds = new Set(memories.map((memory) => memory.id));
  const exactMatches = RESOURCES.filter((resource) =>
    resource.keywords.some((keyword) => semanticText.includes(normalizeQuery(keyword)))
  );
  const supportedMatches = exactMatches.filter((resource) =>
    !resource.memoryIds?.length || resource.memoryIds.some((id) => memoryIds.has(id))
  );
  return uniqueResources(supportedMatches.length ? supportedMatches : exactMatches)
    .slice(0, 4)
    .map(stripInternalFields);
};

const CONTEXTUAL_RESOURCE_FOLLOW_UP = /\b(there|that|same|future|timeline|capabilities|problems|issues|challenges|would you|do the same|next)\b/i;

const REACT_NATIVE_BIOGRAPHY_QUESTION = /\b(?:when|where|why|how) did you (?:learn|start learning|choose|use) react native\b|\bwhich company did you use react native at\b|\bhow many years of (?:professional )?react native experience\b/i;
const PERSONAL_HISTORY_QUESTION = /\b(?:what did you (?:work on|build)|what work did you do|which company)\b.*\b(?:geekworkx|react native)\b/i;
const REACT_NATIVE_PROJECT_REQUEST = /\b(?:show|see|which|what did you build|what have you built)\b.*\breact native\b|\b(?:react native|flatlist|usecallback)\b.*\b(?:project|example|app|application)\b/i;
const OCR_REQUEST = /\b(?:ocr|optical character recognition|image analysis|camera app)\b/i;
const TAPORI_REQUEST = /\btapori(?: ai)?\b/i;
const SONICBRIDGE_REQUEST = /\bsonic\s*bridge\b/i;
const SONICBRIDGE_LIVE_REQUEST = /\b(?:live demo|live web app|try sonicbridge|try sonic bridge|open sonicbridge|open sonic bridge)\b/i;

const resourceById = (id: string): ResourceCard | undefined => {
  const resource = RESOURCES.find((candidate) => candidate.id === id);
  return resource ? stripInternalFields(resource) : undefined;
};

/**
 * Resource cards are optional metadata, not a mirror of retrieved context.
 * Personal React Native history is answered from knowledge but does not need a
 * repository card. Project cards require an explicit project request or a
 * named project, with OCR preferred for generic React Native implementation.
 */
const resolveIntentAwareResources = (query: string): ResourceCard[] | null => {
  const normalized = normalizeQuery(query);
  const asksForComparison = /\b(compare|comparison|versus|\bvs\b)\b/i.test(normalized) &&
    /\b(?:ocr|tapori|react native)\b/i.test(normalized);

  if (asksForComparison && OCR_REQUEST.test(normalized) && TAPORI_REQUEST.test(normalized)) {
    return [resourceById("ocr"), resourceById("tapori-ai")].filter((resource): resource is ResourceCard => Boolean(resource));
  }

  if (TAPORI_REQUEST.test(normalized)) {
    return resourceById("tapori-ai") ? [resourceById("tapori-ai")!] : [];
  }

  if (SONICBRIDGE_LIVE_REQUEST.test(normalized)) {
    return resourceById("sonicbridge-live-web-app") ? [resourceById("sonicbridge-live-web-app")!] : [];
  }

  if (SONICBRIDGE_REQUEST.test(normalized) && /\b(show|see|open|project|about|what is|tell me|how does|explain|architecture|algorithm|latency|implementation|work)\b/i.test(normalized)) {
    return null;
  }

  if ((REACT_NATIVE_BIOGRAPHY_QUESTION.test(normalized) || PERSONAL_HISTORY_QUESTION.test(normalized)) && !REACT_NATIVE_PROJECT_REQUEST.test(normalized)) {
    return [];
  }

  if (OCR_REQUEST.test(normalized) || REACT_NATIVE_PROJECT_REQUEST.test(normalized)) {
    return resourceById("ocr") ? [resourceById("ocr")!] : [];
  }

  return null;
};

/**
 * Select cards for this turn only. Recent conversation can establish the subject
 * for an obvious follow-up, but unrelated turns do not inherit the previous card.
 */
export const resolveTurnResources = (
  query: string,
  recentConversation: string[],
  memories: ResourceSource[],
): ResourceCard[] => {
  const normalizedQuery = normalizeQuery(query);
  // A comparison must retain one relevant card for each explicitly named
  // project. SonicBridge has several cards, so cap it to the live project card
  // when it is compared with another project instead of crowding that project
  // out of the response.
  if (/\bsonicbridge\b/i.test(normalizedQuery) && /\bfindmyrecipe\b/i.test(normalizedQuery)) {
    return [resourceById("sonicbridge-live-web-app"), resourceById("findmyrecipe")]
      .filter((resource): resource is ResourceCard => Boolean(resource));
  }
  const intentAware = resolveIntentAwareResources(query);
  if (intentAware !== null) return intentAware;

  const currentText = normalizedQuery;
  const directMatches = RESOURCES.filter((resource) =>
    resource.keywords.some((keyword) => currentText.includes(normalizeQuery(keyword)))
  );

  const searchText = directMatches.length || !CONTEXTUAL_RESOURCE_FOLLOW_UP.test(query)
    ? currentText
    : normalizeQuery([...recentConversation.slice(-6), query].join(" "));
  const matched = directMatches.length
    ? directMatches
    : RESOURCES.filter((resource) => resource.keywords.some((keyword) => searchText.includes(normalizeQuery(keyword))));
  const memoryIds = new Set(memories.map((memory) => memory.id));
  const supported = matched.filter((resource) =>
    !resource.memoryIds?.length || resource.memoryIds.some((id) => memoryIds.has(id))
  );

  return uniqueResources(supported.length ? supported : matched)
    .slice(0, 4)
    .map(stripInternalFields);
};

export const selectEvidenceBackedResources = (
  topics: string[],
  evidence: ResourceSource[],
): SemanticResourceSelection => {
  const evidenceIds = new Set(evidence.map((item) => item.id));
  const normalizedTopics = topics.map(normalizeQuery);
  const diagnostics = RESOURCES.flatMap((resource): ResourceRelevanceDiagnostic[] => {
    const matchedEvidenceIds = (resource.relatedKnowledgeIds ?? []).filter((id) => evidenceIds.has(id));
    if (matchedEvidenceIds.length === 0) return [];
    const matchedTopics = (resource.semanticTopics ?? []).filter((topic) => {
      const normalized = normalizeQuery(topic);
      return normalizedTopics.some((queryTopic) => queryTopic === normalized);
    });
    const score = Math.min(1, 0.72 + matchedTopics.length * 0.07);
    return [{
      id: resource.id,
      score: Math.round(score * 100) / 100,
      matchedEvidenceIds,
      matchedTopics,
      selected: false,
    }];
  }).sort((left, right) => right.score - left.score);

  const winner = diagnostics.find((candidate) => candidate.score >= 0.79);
  if (!winner) return { resources: [], diagnostics };
  winner.selected = true;
  const resource = RESOURCES.find((candidate) => candidate.id === winner.id);
  return {
    resources: resource ? [stripInternalFields(resource)] : [],
    diagnostics,
  };
};

export const resolveResources = (
  query: string,
  memories: ResourceSource[],
  includeQueryMatches = false,
): ResourceCard[] => {
  const normalizedQuery = normalizeQuery(query);
  const memoryIds = new Set(memories.map((memory) => memory.id));
  const explicitResources = new Set(
    memories.flatMap((memory) => memory.resources ?? [])
      .map((resource) => `${resource.type}:${resource.id}`),
  );
  const selected = RESOURCES.filter((resource) =>
    explicitResources.has(`${resource.type}:${resource.id}`) ||
    resource.memoryIds?.some((memoryId) => memoryIds.has(memoryId)) ||
    (includeQueryMatches &&
      resource.keywords.some((keyword) => normalizedQuery.includes(normalizeQuery(keyword))))
  );

  const unique = uniqueResources(selected).map(stripInternalFields);

  if (/\b(favorite project|favourite project|most proud|proud of|proud project)\b/.test(normalizedQuery)) {
    return unique.filter((resource) =>
      resource.type !== "project" || resource.id === "archguard"
    );
  }

  if (/\barchguard\b/.test(normalizedQuery)) {
    return unique.filter((resource) =>
      resource.type !== "project" || resource.id === "archguard"
    );
  }

  if (/\bwhy (android|kotlin)\b|\bwhy do you like kotlin\b|\bwhat kind of engineer\b/.test(normalizedQuery)) {
    return unique.filter((resource) =>
      resource.type === "skills" || resource.type === "biography"
    );
  }

  if (/\bwhat would you do\b|\bif .* failed\b|\bif .* fails\b/.test(normalizedQuery)) {
    return unique.filter((resource) =>
      resource.type === "skills" || resource.type === "biography"
    );
  }

  return unique;
};

const uniqueResources = (resources: ResourceDefinition[]): ResourceDefinition[] => {
  const seen = new Set<string>();

  return resources.filter((resource) => {
    const key = `${resource.type}:${resource.id}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

const stripInternalFields = (
  resource: ResourceDefinition,
): ResourceCard => {
  const { memoryIds: _memoryIds, keywords: _keywords, ...card } = resource;
  return card;
};
