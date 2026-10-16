import { getBiographyFastPath } from "../retrieval/biographyFastPath.ts";
import { getIdentityFastPath, type IdentityFastPathResult } from "../retrieval/identityFastPath.ts";
import { normalizeQuery } from "../retrieval/queryNormalizer.ts";
import { parseResume } from "../resume/resumeParser.ts";
import type { ResourceCard } from "../resources/resourceResolver.ts";

export type TemplateAnswer = {
  reply: string;
  resources: ResourceCard[];
};

export const getSpecialityAnswer = (query: string): TemplateAnswer | null => {
  const normalized = normalizeQuery(query);
  if (
    !/\bwhat kind of engineer are you\b/.test(normalized) &&
    !/\bwhat (?:(?:is|are) )?your (?:speciality|specialty|specialization)\b/.test(normalized) &&
    !/\bwhat do you specialize in\b/.test(normalized)
  ) {
    return null;
  }

  return {
    reply:
      "My speciality is mobile application development across React Native, native Android, and Flutter. I am a native Android engineer by professional depth, with Kotlin, Jetpack Compose, architecture, performance, and developer tooling experience. My core idea is to use React Native where it fits the product and cross-platform needs, native Android when deep platform control or Android-specific performance matters, and Flutter when its Dart and widget ecosystem are the better fit. I also build practical React Native applications whenever that is the right product decision.",
    resources: [
      { type: "skills", id: "android", title: "Android Engineering" },
      { type: "skills", id: "architecture", title: "Architecture" },
    ],
  };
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
      resources: /\breact native\b/i.test(normalizeQuery(query)) ? [] : [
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

  const speciality = getSpecialityAnswer(normalized);
  if (speciality) return speciality;

  if (/\b(why react native instead of flutter|react native or flutter|why did you choose react native|why react native over native android)\b/.test(normalized)) {
    return {
      reply: "I would not choose a framework by default. The decision depends on product requirements, target platforms, existing expertise, team capabilities, native integrations, maintenance cost, and the long-term diversity of the product. My React Native experience began in 2020 at Geekworkx, where I worked on CRM applications, while my main professional background became native Android. That made React Native a natural option to apply mobile engineering knowledge across a suitable application, and I used it hands-on in OCR and the React Native implementation of Tapori AI. React and React Native are related but not identical: React is the UI library model, while React Native renders through native platform primitives and adds mobile-specific constraints and integrations. Flutter can be a strong choice when Dart, its widget model, and its ecosystem fit the team and product better; native Android is often preferable when Android-only depth or direct platform control dominates.",
      resources: [
        { type: "project", id: "tapori-ai", title: "Tapori AI" },
        { type: "experience", id: "geekworkx-technologies", title: "React Native CRM experience at Geekworkx" },
      ],
    };
  }

  if (/\b(why did you build ocr|why did you create ocr|why react native for ocr|why use react native for ocr)\b/.test(normalized)) {
    return {
      reply: "I identified a practical need for an application that could capture images and transform them into useful structured information through AI. React Native was a practical choice because I already had React exposure and extensive native Android experience. It let me work with a component-based UI, TypeScript, camera capabilities, asynchronous APIs, and AI-powered image analysis while building a real application.",
      resources: [{ type: "project", id: "ocr", title: "OCR" }],
    };
  }

  if (/\bhow does your ocr gallery work\b|\bocr.*(saved images|saved image|gallery|flatlist)\b/.test(normalized)) {
    return {
      reply: "The inspected OCR main branch does not implement a saved-image gallery, image-selection flow, or FlatList for saved images. Its verified flow is camera permission, image capture, a local captured-image hand-off, navigation to analysis, multipart upload, validated AI response, and loading/error/result states. A gallery or FlatList would be a proposed extension, not an existing OCR feature.",
      resources: [{ type: "project", id: "ocr", title: "OCR" }],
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
