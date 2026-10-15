import { parseResume } from "../resume/resumeParser.ts";
import { isPersonalCodingJourneyQuery } from "./intentDetector.ts";
import { normalizeCanonicalQuery } from "./queryNormalizer.ts";

export type BiographyFastPathResult = {
  intent: "biography";
  reply: string;
};

const biographyFastPathQuestions = [
  /^where did you learn coding$/,
  /^how did you learn coding$/,
  /^are you self-taught$/,
  /^you are self-taught$/,
  /^where did you learn react native$/,
  /^how did you learn react native$/,
  /^what is your react native journey$/,
  /^how did you get into react native$/,
  /^when did you start learning react$/,
  /^when did you start learning react native$/,
  /^how many years of professional react native experience do you have$/,
  /^how many years.*react native experience$/,
  /^which company did you use react native at$/,
  /^what did you (?:work on|build) at geekworkx$/,
];

export const getBiographyFastPathReply = (question?: string): string => {
  if (question && (/\b(learn|journey|get into) react native\b/.test(question) || /\b(?:which company|what did you (?:work on|build))\b.*\b(?:react native|geekworkx)\b/.test(question))) {
    return "I started learning and using React Native in 2020, while working at Geekworkx on CRM applications. Later, I focused primarily on native Android development while continuing to follow React Native in the background. More recently, I applied that experience to building my AI-powered OCR application.";
  }

  if (question && /\bwhen did you start learning react( native)?\b/.test(question)) {
    return "I started learning and using React Native in 2020, while working at Geekworkx on CRM applications. Later, my professional focus shifted primarily to native Android development, while I continued following React Native developments in the background. I later applied that experience while building my AI-powered OCR application.";
  }

  if (question && /\bhow many years.*react native experience\b/.test(question)) {
    return "I do not have a verified number of full-time professional React Native years, so I would not claim one. My confirmed hands-on React Native project experience includes the OCR application and the React Native implementation of Tapori AI. My main professional specialization has been native Android, with earlier practical React experience in CRM applications at Geekwork Technologies.";
  }

  const resume = parseResume();

  return `I'm self-taught. I studied ${resume.education.degree.replace("Bachelor of Engineering in ", "")}, then learned Java, Data Structures, Algorithms, and Kotlin on my own before moving into Android development.`;
};

export const getBiographyFastPath = (
  userPrompt: string,
): BiographyFastPathResult | null => {
  const normalized = normalizeCanonicalQuery(userPrompt);

  if (
    isPersonalCodingJourneyQuery(userPrompt) &&
    biographyFastPathQuestions.some((pattern) => pattern.test(normalized))
  ) {
    return {
      intent: "biography",
      reply: getBiographyFastPathReply(normalized),
    };
  }

  return null;
};
