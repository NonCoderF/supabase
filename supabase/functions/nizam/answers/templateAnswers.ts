import { getBiographyFastPath } from "../retrieval/biographyFastPath.ts";
import { getIdentityFastPath, type IdentityFastPathResult } from "../retrieval/identityFastPath.ts";
import { normalizeQuery } from "../retrieval/queryNormalizer.ts";
import { parseResume } from "../resume/resumeParser.ts";
import type { ResourceCard } from "../resources/resourceResolver.ts";

export type TemplateAnswer = {
  reply: string;
  resources: ResourceCard[];
};

export const getTemplateAnswer = (query: string): TemplateAnswer | null => {
  const identity = getIdentityFastPath(query);
  if (identity) {
    return {
      reply: identity.reply,
      resources: identity.resources ?? resourcesForIdentityIntent(identity.intent),
    };
  }

  const biography = getBiographyFastPath(query);
  if (biography) {
    return {
      reply: biography.reply,
      resources: [
        {
          type: "biography",
          id: "career-transition",
          title: "Career Transition",
        },
      ],
    };
  }

  const normalized = normalizeQuery(query);
  const resume = parseResume();

  if (
    /\b(have you used|did you use|have you worked with|did you work with|your experience with)\b.*\b(tensorflow lite|tflite)\b/.test(normalized) ||
    /\b(tensorflow lite|tflite)\b.*\b(previously|before|experience)\b/.test(normalized)
  ) {
    return {
      reply:
        "Yes, I have used TensorFlow Lite for on-device exercise recognition, including squat detection. The system started with pose landmarks and rule-based movement-cycle detection, then evolved toward TFLite classification as the real-world cases became harder to generalize. I dealt with problems such as incorrect posture, users trying to game the detector, phone orientation, poor-lighting landmark jitter, and replayed exercise videos. I can walk you through the architecture, the problems, and how I addressed each one.",
      resources: [
        {
          type: "project",
          id: "adaptive-exercise-recognition",
          title: "Adaptive Exercise Recognition",
        },
      ],
    };
  }

  if (/\bwhat kind of engineer are you\b/.test(normalized)) {
    return {
      reply:
        "I'm primarily an Android engineer, but I naturally lean toward architecture and developer tooling. I enjoy building products, but I'm especially interested in reusable SDKs, Gradle plugins, modular systems, and tools that solve recurring engineering problems.",
      resources: [
        { type: "skills", id: "android", title: "Android Engineering" },
        { type: "skills", id: "architecture", title: "Architecture" },
      ],
    };
  }

  if (/\b(what is your favorite project|your favorite project|fav project|project.*most proud|most proud.*project)\b/.test(normalized)) {
    const favorite = resume.projects.find((project) => project.favorite);
    if (!favorite) {
      return null;
    }

    return {
      reply:
        `${favorite.name} is my favorite project. I built it because architecture rules should be executable inside the developer workflow, not left only in documents or code-review comments.`,
      resources: [
        {
          type: "project",
          id: favorite.id,
          title: favorite.name,
        },
      ],
    };
  }

  return null;
};

const resourcesForIdentityIntent = (
  intent: IdentityFastPathResult["intent"],
): ResourceCard[] => {
  if (intent === "education") {
    return [
      {
        type: "education",
        id: "mechanical-engineering",
        title: "Mechanical Engineering",
      },
    ];
  }

  if (intent === "hometown") {
    return [
      {
        type: "identity",
        id: "profile",
        title: "Nizamuddin Ali Ahmed",
      },
    ];
  }

  return [];
};
