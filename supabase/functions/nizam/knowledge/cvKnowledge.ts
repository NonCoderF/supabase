import type { KnowledgeRecord } from "./types.ts";

// Latest CV alignment layer. Keep these records small and explicit so retrieval
// can select only the relevant company or project instead of sending the whole CV.
const record = (
  id: string,
  title: string,
  type: KnowledgeRecord["type"],
  content: string,
  keywords: string[],
  priority = 120,
): KnowledgeRecord => ({
  id,
  source: "latest-cv-2026",
  category: type === "experience" ? "employment" : type === "project" ? "projects" : "identity",
  type,
  title,
  content,
  topics: keywords,
  keywords,
  verified: true,
  priority,
});

export const latestCvKnowledge: KnowledgeRecord[] = [
  record("cv-profile", "Latest CV profile", "fact", `Nizamuddin Ali Ahmed is a Senior Mobile Engineer with 6+ years of experience. His specialization is Android, React Native, CI/CD, and computer vision. He has production Android experience and hands-on React Native/TypeScript experience. His professional summary includes an Expo-based OCR application with clean architecture, Supabase AI integration, and automated APK delivery.`, ["nizamuddin", "nizam", "senior mobile engineer", "android", "react native", "typescript", "ci/cd", "computer vision", "6+ years"]),
  record("cv-vantage-circle", "Vantage Circle employment", "experience", `Vantage Circle — Senior Android Developer, July 2020 to May 2026. I worked in a five-member Agile team using Jira, Git, and Confluence: organizing sprint tasks, tracking bugs, maintaining technical documentation, and using branches, pull requests, code reviews, and release readiness practices. I migrated 60%+ of a legacy MVP to MVVM, modernized 25+ screens with Jetpack Compose and Material 3, built camera-based workout recognition using pose landmarks and TensorFlow Lite for squats, push-ups, and jumping jacks, and added posture, lighting, and sensor validation. I designed feature-based modules for Classifieds and MyVouchers, migrated SQLite to Room, integrated Retrofit, Apollo GraphQL, Coroutines, and Firebase, investigated performance with Android Profiler, applied Kalman filtering to location signals, and supported Android 15 platform changes.`, ["vantage circle", "vantage", "senior android developer", "employment", "mvvm", "jetpack compose", "material 3", "pose landmarks", "tensorflow lite", "room", "retrofit", "apollo graphql", "coroutines", "firebase", "android profiler", "kalman", "android 15", "jira", "git", "confluence", "agile", "pull requests", "code reviews"]),
  record("cv-geekworkx", "Geekworkx Technologies employment", "experience", `Geekworkx Technologies — Web & App Developer, June 2018 to June 2020. I developed Android applications including Wify Cab and Ind Cab, used React Native for CRM applications, integrated REST services, and resolved production issues.`, ["geekworkx", "geekworkx technologies", "wify cab", "ind cab", "react native", "crm", "rest", "employment"]),
  record("cv-kbg", "KBG Software employment", "experience", `KBG Software — Android Developer, April 2018 to June 2018. I maintained school-focused Android applications, delivered features, fixed defects, and integrated REST APIs.`, ["kbg software", "android developer", "school applications", "rest apis", "employment"]),
  record("cv-project-ocr", "React Native OCR App", "project", `Featured independent project (2026). A React Native, Expo, and TypeScript OCR application with Camera and Saved tabs, image capture and gallery integration, Supabase AI analysis, Zod DTO validation, domain/data/presentation layers, Jest tests, and GitHub Actions APK builds. This is an independent project, not employment experience.`, ["ocr", "ocr app", "react native ocr", "react native", "expo", "typescript", "camera", "saved tabs", "gallery", "supabase", "ai analysis", "zod", "dto", "clean architecture", "jest", "github actions", "apk builds"]),
  record("cv-project-findmyrecipe", "FindMyRecipe", "project", `Independent Android project (2026) for ingredient-photo recipe discovery. It uses Jetpack Compose, Hilt, Retrofit, Supabase Edge Functions, and AI vision.`, ["findmyrecipe", "find my recipe", "ingredient photo", "recipe discovery", "jetpack compose", "hilt", "retrofit", "supabase edge functions", "ai vision"]),
  record("cv-project-formfit", "FormFit", "project", `Independent camera-based fitness tracking project (2026) using ML Kit pose detection, TensorFlow Lite, exercise analysis, and Record & Repeat.`, ["formfit", "form fit", "fitness", "camera", "ml kit pose detection", "tensorflow lite", "exercise analysis", "record repeat"]),
  record("cv-project-digital-me", "Digital Me", "project", `Independent conversational portfolio assistant project (2026). It combines knowledge retrieval, focused LLM context, and backend diagnostics through the existing Supabase nizam Edge Function.`, ["digital me", "digital nizam", "conversational portfolio", "knowledge retrieval", "focused llm context", "backend diagnostics", "supabase", "edge function"]),
  record("cv-project-tapori", "Tapori AI", "project", `Independent project (2025): a Mumbai-style AI assistant with chat and authentication, a credit system, Razorpay payments, and Supabase Edge Functions.`, ["tapori", "tapori ai", "mumbai ai assistant", "chat", "authentication", "credits", "razorpay", "supabase edge functions"]),
  record("cv-project-archguard", "ArchGuard", "project", `Independent project (2026): a Gradle plugin and CLI for enforceable Android architecture rules, validation, and reporting.`, ["archguard", "gradle plugin", "gradle cli", "android architecture", "architecture rules", "validation", "reporting"]),
  record("cv-project-sonicbridge", "SonicBridge", "project", `Independent Android TV/mobile local-network audio streaming project (2026) using AudioPlaybackCapture, WebSockets, PCM, and AudioTrack.`, ["sonicbridge", "sonic bridge", "android tv", "android mobile", "local network audio", "audioplaybackcapture", "websockets", "pcm", "audiotrack"]),
  record("cv-project-biometric", "Biometric SDK", "project", `Independent reusable Android authentication library (2025) with a lifecycle-aware implementation around Android BiometricPrompt.`, ["biometric sdk", "biometric", "android authentication", "lifecycle aware", "biometricprompt"]),
];
