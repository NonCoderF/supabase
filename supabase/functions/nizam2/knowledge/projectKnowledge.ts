import type { KnowledgeRecord } from "./types.ts";

export const projectKnowledge: KnowledgeRecord[] = [
  {
    id: "projects-sentinelops",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "SentinelOps",
    content: `## SentinelOps

Status: Ongoing independent engineering project. SentinelOps is not completed or production-deployed.

Purpose: Build an infrastructure reliability platform to monitor services, identify operational failures, collect diagnostic information, and support controlled automated recovery.

Planned architecture and scope: Linux server and service health monitoring; Docker container and Kubernetes workload observability; event-driven incident processing with Apache Kafka; Prometheus metrics and Grafana visualization; automated diagnostics and recovery workflows using Python, Bash, and PowerShell; PostgreSQL incident history and diagnostic records; Kubernetes and Helm deployment management; CI/CD automation, operational runbooks, and secure service communication.

Planned technology stack: Linux, Docker, Kubernetes, Helm, Apache Kafka, PostgreSQL, Prometheus, Grafana, Python, Bash, PowerShell, and GitHub Actions.

Relationship to my experience: SentinelOps extends my production engineering background in troubleshooting, performance and reliability improvement, API and network integration diagnosis, CI/CD and release workflows, automation, and maintainable architecture. It is independent project work, not claimed professional Kubernetes or infrastructure administration experience.

Common questions:
- What is SentinelOps? An ongoing infrastructure reliability and automated recovery platform project.
- What problem is it designed to solve? Detecting operational failures, preserving diagnostic context, and supporting controlled recovery workflows.
- Is SentinelOps completed? No. It is ongoing, with the architecture and scope currently planned.
- What is relevant to SRE? Production troubleshooting, incident investigation, performance work, automation, CI/CD, observability-oriented thinking, and maintainable systems design.
- What is established professional experience versus project scope? Android and production application engineering are professional experience; SentinelOps technologies are planned independent project work unless explicitly marked otherwise.` ,
    topics: ["sentinelops","infrastructure reliability","automated recovery","observability","incident detection","sre","planned project"],
    keywords: ["sentinelops","linux","docker","kubernetes","helm","kafka","apache kafka","postgresql","prometheus","grafana","python","bash","powershell","github actions","ongoing","not completed","not production deployed","sre","production troubleshooting"],
    verified: true,
    priority: 85,
  },
  {
    id: "projects-1",
    source: "typescript:projects",
    category: "projects",
    type: "fact",
    title: "Projects",
    content: `# Projects

Purpose: Single source of truth for public projects, product thinking, architecture, trade-offs, lessons, repositories, demos, and common questions.`,
    topics: ["projects","purpose","single","source","truth","for","public","product","thinking","architecture","trade-offs","lessons","repositories","demos","and","common","questions."],
    keywords: ["projects","purpose","single","source","truth","for","public","product","thinking","architecture","trade-offs","lessons","repositories","demos","and","common","questions."],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-2",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Adaptive Exercise Recognition",
    content: `## Adaptive Exercise Recognition

Status: Production Android computer-vision experience from my work on Vantage Fit.

Problem: Recognize exercises such as squats from mobile-camera input while remaining reliable under real user behavior.

Architecture: Camera frames produced pose landmarks. The initial squat detector tracked joint movement as a waveform/cycle and counted a repetition near a 90% confidence threshold. As rule-based recognition became difficult to generalize, classification moved to an on-device TensorFlow Lite model for exercises including squats, push-ups, and jumping jacks.

Technology: Android, ML Kit Pose Detection, TensorFlow Lite, camera processing, device orientation APIs, Android sensors, and validation gates.

Challenges: Users could mimic squat movement while lying down, rotate the phone, exercise in poor lighting, or show a prerecorded squat video. These cases caused false positives even when pose landmarks and movement appeared valid.

Engineering decisions: Smooth noisy pose/joint coordinates before movement analysis; add standing-posture and skeletal-orientation checks; reject unreliable input under poor lighting; use device orientation as a precondition; and combine camera inference with an independent device-sensor or physical-context signal for liveness. Model training and personalization stayed separate from TensorFlow Lite, which was used for on-device inference.

Lessons learned: A vision result should not be trusted alone when it can be gamed. Real session feedback exposed assumptions that normal QA missed, and independent validation signals made the system more reliable.

Common questions:
- Did I use TensorFlow Lite? Yes. I used it for on-device exercise classification, including squat detection.
- What problems did I face? Posture-`,
    topics: ["adaptive","exercise","recognition","status","production","android","computer-vision","experience","from","work","vantage","fit.","problem","recognize","exercises","such","squats","mobile-camera","input","while","remaining","reliable","under","real"],
    keywords: ["adaptive","exercise","recognition","status","production","android","computer-vision","experience","from","work","vantage","fit.","problem","recognize","exercises","such","squats","mobile-camera","input","while","remaining","reliable","under","real","user","behavior.","architecture","camera","frames","produced","pose","landmarks.","the","initial","squat","detector","tracked","joint","movement","waveform"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-3",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "ArchGuard",
    content: `## ArchGuard

Status: Public project and favorite project.

Mission: Turn architecture guidelines into executable build rules.

Problem: Architecture rules often live in documents or code review comments. That makes them easy to miss and hard to enforce consistently.

Architecture: Open-source Gradle plugin with feature-first architecture support, layer validation, configurable rules, a declarative DSL, and HTML reports.

Technology: Kotlin, Gradle plugin development, declarative DSL design, build automation, HTML reporting.

Engineering decisions: I chose build-time validation because the best place to catch architecture drift is inside the developer workflow. The plugin should make architecture visible and repeatable instead of depending only on manual review.

Challenges: Balancing rule strictness with developer experience; making the tool useful without turning architecture into ceremony.

Trade-offs: Strict rules protect structure, but too much rigidity slows teams. The goal is practical enforcement, not architectural policing.

Lessons learned: Architecture becomes stronger when it is automated, visible, and close to where developers work.

Interesting story: ArchGuard came from caring about the gap between what teams say their architecture is and what the codebase actually allows over time.

Future roadmap: Improve architecture automation, reporting, configuration, and developer experience.

Repository: https://github.com/NonCoderF/ArchGuard

Demo: Not provided.

Related articles: Not explicitly provided.

Common questions:
- Why ArchGuard? Because I wanted architecture rules to be executable, not only documented.
- Why Gradle? Because Gradle sits directly in the Android build workflow.
- Why is it my favorite? It combines architecture, Gradle internals, automati`,
    topics: ["archguard","status","public","project","and","favorite","project.","mission","turn","architecture","guidelines","into","executable","build","rules.","problem","rules","often","live","documents","code","review","comments.","that"],
    keywords: ["archguard","status","public","project","and","favorite","project.","mission","turn","architecture","guidelines","into","executable","build","rules.","problem","rules","often","live","documents","code","review","comments.","that","makes","them","easy","miss","hard","enforce","consistently.","open-source","gradle","plugin","with","feature-first","support","layer","validation","configurable"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-4",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "SonicBridge",
    content: `## SonicBridge

Developer: Nizamuddin Ali Ahmed. Category: real-time audio streaming / Android / networking / web audio.
Status: Published production project. The Android Mobile receiver and Android TV transmitter are officially available on Google Play, and the browser receiver is deployed on Vercel. It remains a local-network system, not a cloud audio streaming service.

Official links: Android Mobile https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge ; Android TV https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge.tv ; Web App https://sonicbridge-navy.vercel.app/ ; TV source https://github.com/NonCoderF/Wifi-Sound-Transmitter-TV-App .

Pipeline: Android TV playback -> MediaProjection -> AudioPlaybackCaptureConfiguration -> AudioRecord -> PCM packetization -> bounded capture queue -> separate bounded queue per client -> WebSocket over TCP/IP -> Android/Web receiver -> AudioTrack or Web Audio. This is TCP networking on the local LAN.

Format and calculation: signed 16-bit little-endian PCM, 48,000 Hz stereo. 48,000 * 2 * 2 = 192,000 bytes/sec; at 10 ms per packet, 192,000 * 0.010 = 1,920 bytes. That is 100 nominal packets/sec and 1.536 Mbps raw audio. Packet duration is not measured end-to-end latency.

Freshness-first algorithm: capture and per-client queue capacity are each 3 packets, or 30 ms of PCM payload. When full, stale audio is discarded to prioritize recent audio. This can create gaps or jitter. It does not remove TCP buffering, retransmission delay, head-of-line blocking, or Wi-Fi jitter.

Concurrency: Network reception must not wait for slow audio processing/playback. Separate receive and playback work improves responsiveness. Independent per-client queues are intended to keep one slow receiver from stalling all receivers, without claiming stronger guarantees than the available source supports.

Verified TV technologies: Kotlin, MediaProjection, AudioPlaybackCaptureConfiguration, AudioRecord, Ktor WebSocket server, WebSocket/TCP, Kotlin Coroutines, Jetpack Compose for TV, and foreground service. The Android receiver role is to connect, consume binary PCM, feed AudioTrack, and handle lifecycle/network interruptions; exact receiver buffering/thread details are not asserted without its source.

Discovery: An earlier documented receiver implementation derived the first three IPv4 octets, scanned hosts 1-254 in batches of 32, checked port 8080, and verified WebSocket /audio. It assumed /24; ConnectivityManager, LinkProperties, and CIDR calculation are improvements only if verified in latest receiver source. Browser networking is security-restricted and cannot be treated like native subnet scanning.

Web deployment: Vercel hosts the frontend; the intended audio path is browser directly to the TV over local Wi-Fi, not through Vercel. HTTPS/mixed-content, local-network permissions, and ws/wss rules can affect connectivity. Do not claim universal browser support or measured production connectivity.

Synchronization: wired-headphone Android testing had excellent perceived lip-sync, but no verified end-to-end latency measurement exists. Distinguish perceived sync, 10 ms packets, 30 ms application queues, network time, playback buffering, and measured latency. Never claim 0 ms, guaranteed sync, or 99% accuracy.

Interview guidance: Explain SonicBridge as a distributed audio system; PCM was chosen for a simple low-delay path at the cost of bandwidth; small packets and bounded queues favor freshness; TCP is practical and browser-compatible but can head-of-line block; Wi-Fi degradation can cause drops/jitter; Vercel serves UI only; it differs from Bluetooth through local Wi-Fi and software playback. Future ideas, not completed claims: Opus, mDNS/NSD, QR pairing, authentication, wider browser support, better jitter/adaptive buffering, latency diagnostics, and equalizer controls.`,
    topics: ["sonicbridge","real-time audio","android tv","web audio","websocket","tcp","pcm","audiorecord","audiotrack","mediaprojection","low latency","freshness-first","bounded queue","multi-client","discovery","vercel"],
    keywords: ["sonicbridge","1920 bytes","10 ms","100 packets","1.536 mbps","48000 hz","stereo","signed 16-bit","little-endian","30 ms","stale packets","head-of-line blocking","socket blocking","port 8080","/audio","cidr","connectivitymanager","linkproperties","local wifi","no cloud","future"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-5",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Tapori AI",
    content: `## Tapori AI

Status: Public Android app.

Mission: Build an Android AI chatbot.

Problem: I wanted to connect Android product engineering with OpenAI-powered AI.

Architecture: Modular Android approach with clear integration boundaries.

Technology: Android, Kotlin, OpenAI, modular architecture.

Engineering decisions: Keep AI integration behind maintainable boundaries so the app remains understandable as the product grows.

Challenges: AI products still need reliable integration, clear UX, and strong application architecture.

Trade-offs: AI features can move quickly, but the app architecture should not become messy just because the product is experimental.

Lessons learned: AI products are not only prompts. They need product thinking, integration reliability, architecture, and user experience.

Interesting story: I watched too many Bollywood gangster movies and wanted someone to talk to, so I built Tapori AI as a chat companion with a tapori-inspired personality.

Future roadmap: Explore better Android AI experiences and practical AI product ideas.

Repository: https://github.com/NonCoderF/tapori-ai

Play Store: https://play.google.com/store/apps/details?id=com.sparkstudios.tapori.ai.chatbot

Related articles: Not explicitly provided.

Common questions:
- Why Tapori AI? I watched too many Bollywood gangster movies and wanted someone to talk to, so I built a tapori-inspired AI chat companion through the lens of Android engineering.
- What did it teach me? AI work still needs strong app architecture.`,
    topics: ["tapori","status","public","android","app.","mission","build","chatbot.","problem","wanted","connect","product","engineering","with","openai-powered","ai.","architecture","modular","approach","clear","integration","boundaries.","technology","kotlin"],
    keywords: ["tapori","status","public","android","app.","mission","build","chatbot.","problem","wanted","connect","product","engineering","with","openai-powered","ai.","architecture","modular","approach","clear","integration","boundaries.","technology","kotlin","openai","architecture.","decisions","keep","behind","maintainable","boundaries","the","app","remains","understandable","grows.","challenges","products","still","need"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-6",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Biometric SDK",
    content: `## Biometric SDK

Status: Public project.

Mission: Make Android biometric authentication reusable and easier to integrate.

Problem: Biometric authentication can become repetitive across apps.

Architecture: Reusable Android SDK.

Technology: Android biometric authentication, fingerprint authentication, face authentication.

Engineering decisions: Hide integration complexity while keeping the API clear for developers.

Challenges: Designing an SDK surface that feels simple without hiding important authentication behavior.

Trade-offs: A reusable SDK should be easy to adopt, but it must still respect security-sensitive flows and platform behavior.

Lessons learned: Good SDKs reduce repeated work and make the correct path easy.

Interesting story: The project connects directly to my interest in plug-and-play developer experience.

Future roadmap: Improve SDK usability and integration experience.

Repository: https://github.com/NonCoderF/biometric-sdk

Demo: Not provided.

Related articles: Plug-and-play biometric authentication article.

Common questions:
- Why build a biometric SDK? To reduce repeated authentication integration work.
- What makes a good SDK? Clear API, reliable behavior, and low integration friction.`,
    topics: ["biometric","sdk","status","public","project.","mission","make","android","authentication","reusable","and","easier","integrate.","problem","can","become","repetitive","across","apps.","architecture","sdk.","technology","fingerprint","face"],
    keywords: ["biometric","sdk","status","public","project.","mission","make","android","authentication","reusable","and","easier","integrate.","problem","can","become","repetitive","across","apps.","architecture","sdk.","technology","fingerprint","face","authentication.","engineering","decisions","hide","integration","complexity","while","keeping","the","api","clear","for","developers.","challenges","designing","surface"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-7",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Orhan",
    content: `## Orhan

Status: Public portfolio project with insufficient details in this knowledge system.

Mission: Not shared publicly here.

Problem: Not shared publicly here.

Architecture: Not shared publicly here.

Technology: Not shared publicly here.

Engineering decisions: Not shared publicly here.

Challenges: Not shared publicly here.

Trade-offs: Not shared publicly here.

Lessons learned: Not shared publicly here.

Future roadmap: Not shared publicly here.

Repository: Not provided.

Demo: Not provided.

Related articles: Not provided.

Common questions: If asked, say I have not shared enough detail about Orhan to explain it accurately.`,
    topics: ["orhan","status","public","portfolio","project","with","insufficient","details","this","knowledge","system.","mission","not","shared","publicly","here.","problem","architecture","technology","engineering","decisions","challenges","trade-offs","lessons"],
    keywords: ["orhan","status","public","portfolio","project","with","insufficient","details","this","knowledge","system.","mission","not","shared","publicly","here.","problem","architecture","technology","engineering","decisions","challenges","trade-offs","lessons","learned","future","roadmap","repository","provided.","demo","related","articles","common","questions","asked","say","have","enough","detail","about"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-8",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Sally Launcher",
    content: `## Sally Launcher

Status: Public portfolio project.

Mission: Explore deeper Android platform behavior through a custom launcher.

Problem: I wanted to go beyond normal app screens and understand launcher-level Android experiences.

Architecture: Custom Android launcher with gallery, music player, and video player capabilities.

Technology: Android launcher development, gallery, music player, video player.

Engineering decisions: Build at the platform-experience level instead of only inside a single app flow.

Challenges: Launcher behavior, media experiences, user flow, and Android platform behavior.

Trade-offs: Launcher work gives deeper platform control, but it demands careful UX and platform thinking.

Lessons learned: Platform-level Android work teaches how users move through the device, not just through one app.

Interesting story: Sally Launcher reflects my curiosity about Android beyond standard application screens.

Future roadmap: Improve platform-level Android experiences only within the facts available here.

Repository: Not provided.

Demo: Not provided.

Related articles: Not explicitly provided.`,
    topics: ["sally","launcher","status","public","portfolio","project.","mission","explore","deeper","android","platform","behavior","through","custom","launcher.","problem","wanted","beyond","normal","app","screens","and","understand","launcher-level"],
    keywords: ["sally","launcher","status","public","portfolio","project.","mission","explore","deeper","android","platform","behavior","through","custom","launcher.","problem","wanted","beyond","normal","app","screens","and","understand","launcher-level","experiences.","architecture","with","gallery","music","player","video","capabilities.","technology","development","player.","engineering","decisions","build","the","platform-experience"],
    verified: true,
    priority: 70,
  },
  {
    id: "projects-9",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Shockwave",
    content: `## Shockwave

Status: Future vision only. Not launched, not shipped, not built as a completed product.

Mission: Explore affordable immersive entertainment, home audio, acoustic engineering, AI room planning, and product design.

Problem: Future-facing idea around making immersive audio and entertainment more accessible.

Architecture: Not defined publicly here.

Technology: Future-facing interest in audio engineering and AI room planning.

Engineering decisions: Discuss only as vision, not completed work.

Challenges: Not known yet because it is a future vision.

Trade-offs: Not known yet.

Lessons learned: Not applicable as completed project.

Future roadmap: Continue exploring the idea as a product vision.

Repository: Not provided.

Demo: Not provided.

Related articles: Not provided.

Common questions: If asked, clearly say it is a future-facing idea, not a shipped product.`,
    topics: ["shockwave","status","future","vision","only.","not","launched","shipped","built","completed","product.","mission","explore","affordable","immersive","entertainment","home","audio","acoustic","engineering","room","planning","and","product"],
    keywords: ["shockwave","status","future","vision","only.","not","launched","shipped","built","completed","product.","mission","explore","affordable","immersive","entertainment","home","audio","acoustic","engineering","room","planning","and","product","design.","problem","future-facing","idea","around","making","more","accessible.","architecture","defined","publicly","here.","technology","interest","planning.","decisions"],
    verified: true,
    priority: 70,
  }
];
