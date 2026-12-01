import type { KnowledgeRecord } from "./types.ts";

export const projectKnowledge: KnowledgeRecord[] = [
  {
    id: "projects-15",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "SentinelOps",
    content: `## SentinelOps

Type: Ongoing Independent Engineering Project.
Description: Infrastructure Reliability & Automated Recovery Platform.
Status: Under development. SentinelOps is not presented as completed, production-deployed, or available as a working demo.

Origin story: A real server outage led DevOps teams to blame one another instead of focusing on resolving the failure. I also witnessed a company discussion panel where half a day was spent debating what happened and who was responsible. That made me ask why teams should spend so much time assigning blame when systems should be designed to detect failures, contain their impact, and recover in a controlled manner. That question led to SentinelOps.

Purpose: A project designed to monitor infrastructure and services, detect operational failures, support incident diagnostics, and automate controlled recovery.

Planned technology stack: Linux, Docker, Kubernetes, Helm, Apache Kafka, PostgreSQL, Prometheus, Grafana, Python, Bash, PowerShell, and GitHub Actions.

Engineering connection: SentinelOps builds on my professional experience with production troubleshooting, performance optimization, CI/CD, automation, backend integrations, and real-time systems. Those are established engineering experience; the SentinelOps infrastructure stack and recovery capabilities are ongoing independent project work, not claims of completed Kubernetes administration or production deployment.

Common questions:
- What is SentinelOps? An ongoing infrastructure reliability and automated recovery platform project.
- What problem does it solve? It is designed to detect service and infrastructure failures, preserve diagnostic context, and support controlled recovery workflows.
- How does it detect failures? The planned scope combines service health monitoring, Docker and Kubernetes workload observability, Prometheus metrics, and event-driven incident processing with Apache Kafka. These are planned capabilities, not completed functionality.
- Is SentinelOps completed? No. It is under development.
- What technologies does it use? The planned stack is Linux, Docker, Kubernetes, Helm, Apache Kafka, PostgreSQL, Prometheus, Grafana, Python, Bash, PowerShell, and GitHub Actions.` ,
    topics: ["sentinelops", "infrastructure reliability", "automated recovery", "observability", "incident detection", "sre"],
    keywords: ["sentinelops", "sentinel ops", "infrastructure reliability", "automated recovery", "server outage", "outage", "blame", "incident responsibility", "contain impact", "controlled recovery", "linux", "docker", "kubernetes", "helm", "apache kafka", "postgresql", "prometheus", "grafana", "python", "bash", "powershell", "github actions", "ongoing", "under development", "production troubleshooting", "real-time systems"],
    verified: true,
    priority: 110,
  },
  {
    id: "projects-17",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Exercise Instruction Compiler",
    content: `## Exercise Instruction Compiler

Origin story: My former colleague Rupal Das asked whether it was possible to have a coach-ready model that could detect any exercise and guide someone through it. That question initiated my investigation into SLMs, VLMs, TensorFlow Lite, and rule-based algorithms, and led to the Exercise Instruction Compiler.

Pipeline: Exercise Instruction Catalogue -> Exercise Instruction Compiler -> Skeletal Movement Analysis -> Runtime Evaluation -> Real-time Guidance.

Current prototype: An Android application with 5,632 exercise records, 30,622 instructions, 33 skeletal landmarks, joint-angle analysis, instruction-level feedback, repetition counting, and an approximately 29 MB fresh installation.

Status boundary: These are capabilities of the current prototype. Recognition breadth, guidance quality, robustness across users and environments, and production readiness still require validation. Do not present the prototype as a production-ready coach for every exercise.

Engineering approaches explored: SLMs, VLMs, TensorFlow Lite, and rule-based algorithms. Explain the pipeline and user-visible capabilities at a high level; do not reveal internal compiler implementation details.

Common questions:
- Who is Rupal Das? A former colleague whose question about a coach-ready exercise model initiated this investigation.
- What currently works? The Android prototype supports the documented catalogue, skeletal landmark and joint-angle analysis, instruction-level feedback, and repetition counting.
- Is it production-ready? Not yet; the prototype capabilities still require broader validation.` ,
    topics: ["exercise instruction compiler", "exercise guidance", "exercise catalogue", "skeletal movement analysis", "runtime evaluation", "real-time guidance", "android prototype", "rupal das"],
    keywords: ["exercise instruction compiler", "exercise instruction catalogue", "exercise catalogue", "coach-ready model", "detect any exercise", "guide someone", "rupal das", "former colleague", "slm", "slms", "vlm", "vlms", "tensorflow lite", "rule-based algorithms", "skeletal movement analysis", "runtime evaluation", "real-time guidance", "5632", "5,632", "30622", "30,622", "33 skeletal landmarks", "joint-angle analysis", "instruction-level feedback", "repetition counting", "29 mb", "android prototype", "validation", "production-ready"],
    verified: true,
    priority: 112,
  },
  {
    id: "projects-16",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "SentinalOops",
    content: `## SentinalOops

Developer: Nizamuddin Ali Ahmed.
Repository: https://github.com/NonCoderF/SentinalOops
Type: Self-developed independent DevOps observability, incident monitoring, and recovery project.
Status: Demonstration and test-environment project. Do not present it as a commercial production deployment or claim that recovery operations are fully autonomous unless implementation evidence supports that claim.

Overview: SentinalOops demonstrates engineering beyond mobile applications through containerized services, monitoring infrastructure, alerting, operational APIs, and recovery workflows. It monitors service health and operational metrics, helps visualize infrastructure and application behavior, and presents incident information through a dedicated interface.

Architecture and technologies: Docker and containerized services; Prometheus for metrics collection and monitoring; Grafana for dashboards and visualizations; Alertmanager for alert management; backend services and operational APIs; service health monitoring; and test-environment workflows for incident investigation and recovery.

Capabilities: The project integrates Prometheus, Grafana, and Alertmanager; presents monitoring and incident information; provides an email recovery pane and manual recovery commands; and demonstrates service interruption and recovery scenarios through a test environment. Recovery should be described as supported or operator-assisted unless the implementation confirms autonomous recovery.

Professional significance: SentinalOops shows that I build across frontend, backend, containerization, CI/CD, observability, and operational tooling, not only native Android applications. My professional designation is Software Engineer — Systems-Minded, with 6+ years of professional software engineering experience and native Android as my strongest specialization.

Common questions:
- What is SentinalOops? A self-developed DevOps observability, incident monitoring, and recovery project.
- Who developed SentinalOops? Nizamuddin Ali Ahmed.
- What technologies were used? Docker, Prometheus, Grafana, Alertmanager, backend services, operational APIs, and service health monitoring.
- How does it monitor services? Containerized services expose operational health and metrics that Prometheus collects, while Grafana visualizes them and Alertmanager manages alerts.
- How does recovery work? The test environment demonstrates interruption and recovery workflows, including an email recovery pane and manual recovery commands; do not describe this as fully autonomous without implementation confirmation.
- Is Nizamuddin only an Android developer? No. Native Android is his strongest specialization, and SentinalOops demonstrates broader DevOps, backend, containerization, observability, and operational tooling work.
- Where is the source code? https://github.com/NonCoderF/SentinalOops` ,
    topics: ["sentinaloops", "devops", "observability", "incident monitoring", "service health", "docker", "prometheus", "grafana", "alertmanager", "recovery workflows", "operational tooling"],
    keywords: ["sentinaloops", "sentinal oops", "monitoring project", "devops project", "observability platform", "devops observability", "incident monitoring", "incident investigation", "service health", "docker", "containerized services", "prometheus", "metrics collection", "grafana", "dashboards", "alertmanager", "alert management", "backend services", "operational apis", "email recovery pane", "manual recovery commands", "service interruption", "recovery workflows", "ci/cd", "systems-minded", "software engineer"],
    verified: true,
    priority: 109,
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

Developer: Nizamuddin Ali Ahmed.
Category: Real-time audio streaming / Android / networking / web audio.
Status: Published production project. The Android Mobile receiver and Android TV transmitter are officially available on Google Play, and the browser receiver is deployed on Vercel. It remains a local-network system, not a cloud audio streaming service.

Mission and problem: Capture audio playing on an Android TV and deliver it to an Android phone or compatible browser over the same Wi-Fi network. The goal is low perceived audio-video delay and audio freshness for private listening without Bluetooth or a relay service.

Official links: Android Mobile https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge ; Android TV https://play.google.com/store/apps/details?id=com.sparkstudios.sonicbridge.tv ; Web App https://sonicbridge-navy.vercel.app/ ; TV source https://github.com/NonCoderF/Wifi-Sound-Transmitter-TV-App .

Audio pipeline: Android TV playback -> MediaProjection -> AudioPlaybackCaptureConfiguration -> AudioRecord -> PCM packetization -> bounded capture queue -> separate bounded queue per client -> WebSocket over TCP/IP -> Android or browser receiver -> AudioTrack or Web Audio playback. This is TCP networking on the local LAN. Capture, transmission, reception, and playback are separate concerns; slow playback must not block network reception.

Verified TV-side technologies: Kotlin, MediaProjection, AudioPlaybackCaptureConfiguration/Audio Playback Capture API, AudioRecord, Ktor WebSocket server, WebSocket, TCP/IP, Kotlin Coroutines, Jetpack Compose for TV, and foreground service. The documented Android receiver uses AudioTrack; the web receiver uses browser WebSocket/Web Audio concepts where supported, but its current source-level details are not available in this backend repository.

PCM algorithm: 48,000 Hz, 2-channel stereo, signed 16-bit PCM, little-endian, 1,920 bytes per packet, 10 ms per packet, nominally 100 packets/second. Calculation: 48,000 samples/sec * 2 channels * 2 bytes/sample = 192,000 bytes/sec; 192,000 * 0.010 sec = 1,920 bytes. Small frequent packets reduce the amount of audio that must wait in a chunk, but packet duration is not a measured end-to-end latency figure.

Freshness-first buffering: The documented design uses a capture queue capacity of 3 packets and a separate queue of 3 packets per client. Each queue can represent 30 ms of PCM payload. When full, stale audio is dropped so recent audio wins. This favors freshness over completeness: a receiver that falls behind may hear gaps or jitter instead of increasingly delayed old audio. These application queues do not eliminate TCP buffering, retransmission delay, head-of-line blocking, or Wi-Fi jitter.

Socket blocking and concurrency: Network reception must not wait for slow audio processing or playback. Separating receive work from AudioTrack/Web Audio work improves responsiveness and reduces the chance that playback stalls delay packet handling or destabilize a connection. The exact receiver coroutine/thread implementation and stronger multi-client guarantees are not asserted without its source.

Multi-client streaming: The transmitter's intended design keeps independent bounded queues for connected WebSocket clients, so one slow receiver does not automatically stall every receiver. Queue management and coroutine scheduling trade uninterrupted continuity for bounded freshness. Packet dropping remains possible under backpressure.

TV discovery and Android receiver: The documented receiver can connect manually by IP and is intended to discover TVs on the local network. An earlier implementation obtained a local IPv4 address, assumed a /24, scanned hosts 1-254 in batches of 32, probed port 8080, and verified a WebSocket handshake at /audio. A /24 assumption can miss larger subnets; ConnectivityManager, LinkProperties, and actual CIDR calculation are improvements only when verified in the latest receiver source. The receiver's role is to connect, consume binary PCM frames, feed AudioTrack, maintain lifecycle/reconnection behavior, and survive network interruptions; exact buffering and coroutine details are not claimed here. Browser discovery is constrained by browser security and is not equivalent to unrestricted native subnet scanning.

Web receiver and deployment: Vercel hosts the frontend only. The intended path is browser -> direct local WebSocket connection -> TV transmitter; audio is not intended to pass through Vercel. Browser support depends on secure-context/mixed-content rules, local-network permission behavior, and whether the TV endpoint is reachable with the required ws/wss scheme. Do not claim universal compatibility or verified production connectivity. AudioWorklet, visualizations, and exact browser buffering are not asserted unless source or test evidence confirms them.

Synchronization: Wired-headphone Android testing produced excellent perceived lip-sync, but no verified end-to-end latency measurement exists. Keep perceived sync quality, 10 ms packet duration, 30 ms application queue capacity, network time, playback buffering, and measured latency distinct. Never claim 0 ms latency, guaranteed synchronization, or 99% accuracy.

Technical interview answers:
- What is SonicBridge? A local Wi-Fi distributed audio system that captures Android TV playback and sends fresh PCM audio to Android or web playback clients.
- Why build it? To solve private TV listening as a practical Android audio, networking, and synchronization problem.
- How is TV audio captured? MediaProjection authorizes AudioPlaybackCaptureConfiguration, which feeds AudioRecord.
- Why PCM? It keeps the path simple and avoids codec delay; the trade-off is much higher bandwidth than Opus.
- Why 10 ms packets? 1,920-byte packets are a small, regular unit that limits chunking delay and supports responsive queue management.
- How is bitrate calculated? 48,000 * 2 * 2 = 192,000 bytes/sec = 1.536 Mbps raw PCM.
- How is latency minimized? Local Wi-Fi, small packets, bounded queues, separate receive/playback work, and stale-packet dropping.
- Why discard old packets? Fresh audio is more useful for lip-sync than playing an ever-growing backlog.
- What if Wi-Fi degrades? Queues can fill and drop stale packets; gaps/jitter are possible, while TCP can still add retransmission and head-of-line delay.
- How was socket blocking addressed? Keep network reception independent from slow audio processing/playback.
- How do multiple receivers connect? WebSocket clients are handled with separate bounded per-client queue state in the documented design.
- Why separate queues? One slow receiver should not impose its backpressure on all others.
- Why WebSocket over TCP? It provides a practical bidirectional, browser-compatible framing layer on reliable local TCP; TCP is not a perfect real-time transport.
- What are TCP limitations? Retransmission and head-of-line blocking can increase delay during loss; application queues cannot remove that.
- How does discovery work? Native receiver discovery scans the local subnet and verifies port 8080 plus /audio; exact CIDR improvements require source verification.
- How does the browser receive audio? It opens a WebSocket directly to the TV and converts PCM through browser audio APIs where supported.
- Why Vercel? It serves the web UI globally; the design keeps the audio path local and direct.
- Does audio pass through Vercel? No, not in the intended architecture.
- How is it different from Bluetooth? It uses local Wi-Fi and software playback, trading universal pairing simplicity for network setup and TCP/jitter constraints.
- What would improve next? Opus, mDNS/NSD, QR pairing, authentication, broader browser support, better jitter/adaptive buffering, measured latency diagnostics, and equalizer controls. These are future ideas unless separately verified as implemented.

Future ideas, clearly not completed claims: Opus compression, mDNS/NSD discovery, QR pairing, secure device authentication, wider browser compatibility, better jitter management, measured latency diagnostics, adaptive buffering, and equalizer controls.`,
    topics: ["sonicbridge","real-time audio","android tv","web audio","networking","websocket","tcp","pcm","audio record","audio track","mediaprojection","audio playback capture","low latency","freshness-first","bounded queue","multi-client","discovery","browser","vercel"],
    keywords: ["sonicbridge","sonic bridge","1920 bytes","10 ms","100 packets","1.536 mbps","48000 hz","stereo","signed 16-bit","little-endian","capture queue","client queue","30 ms","stale packets","head-of-line blocking","socket blocking","port 8080","/audio","cidr","connectivitymanager","linkproperties","websocket","audio worklet","audiocontext","local wifi","no cloud","future"],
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

Development period: 2025 (approximate; this is a development period, not a precise launch date).

Mission: Build an Android AI chatbot.

Problem: I wanted to connect Android product engineering with OpenAI-powered AI.

Architecture: Modular Android approach with clear integration boundaries.

Technology: Android, Kotlin, Jetpack Compose, Firebase, Supabase Edge Functions, AI integration, Razorpay, OpenAI, and modular Android architecture.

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
  },
  {
    id: "projects-10",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "FindMyRecipe",
    content: `## FindMyRecipe

Status: Public Android application.

Development period: Mid 2026 (approximate; this is a development period, not a precise launch date).

Origin story: Almost every day, my mother asked, "What should I cook today?" My usual answer was, "Anything you wish!" Even when plenty of vegetables were available, deciding what to cook was difficult. Sometimes I would finish a meal, open the refrigerator, and realize we could have cooked something else. That everyday problem inspired FindMyRecipe.

Mission: Help users photograph ingredients and discover practical recipes they can make.

Product flow: The Android app captures ingredient photos with CameraX, lets the user choose a cuisine, compresses the images locally, encodes them as Base64, and sends them to a Supabase Edge Function.

Backend: The recipe backend is the \`cook\` Edge Function at \`supabase/functions/cook/index.ts\`, implemented with Deno and TypeScript. It validates the request, sends the images to OpenAI's Responses API using \`gpt-4.1-mini\` for structured ingredient recognition, generates cuisine-aware recipes, and returns structured JSON.

Recipe enrichment: The backend searches Openverse for recipe images and caches successful results in Supabase through the \`recipe_image_cache\` table. It returns recipe details such as used, missing, and optional ingredients, preparation time, difficulty, servings, steps, and image-source links.

Android technology: Kotlin, Jetpack Compose, Hilt, Retrofit, CameraX, AI Vision, Material 3, Gson, OkHttp, Kotlin Coroutines, StateFlow, and Coil.

Repository: https://github.com/NonCoderF/CookWare

Play Store: https://play.google.com/store/apps/details?id=com.sparkstudios.findmyrecipe

Common questions:
- What is FindMyRecipe? An Android app that turns ingredient photos into cuisine-aware recipe suggestions.
- What backend does it use? A Supabase Edge Function named \`cook\`, not the \`nizam\` function.
- What was technically challenging? Coordinating camera capture, image compression, Base64 transport, structured AI output, recipe validation, image search, and cache-backed enrichment across Android and a serverless backend.`,
    topics: ["findmyrecipe", "find my recipe", "cookware", "recipe", "recipes", "ingredients", "camera", "android", "ai", "supabase", "cook", "edge function"],
    keywords: ["findmyrecipe", "find my recipe", "cookware", "recipe", "recipes", "ingredients", "camera", "android", "ai", "supabase", "cook", "edge function", "openai", "openverse", "jetpack compose", "camerax", "retrofit"],
    verified: true,
    priority: 92,
  },
  {
    id: "projects-11",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "FormFit",
    content: `## FormFit

Status: Public Android fitness application.

Development period: Autumn 2026, after FindMyRecipe (approximate; this is a development period, not a precise launch date).

Origin story: FormFit was a natural continuation of FindMyRecipe. FindMyRecipe helps answer what to cook; after enjoying the food, I asked how to burn those calories. That thought inspired FormFit, an Android application for exercise recognition and movement tracking. Frustration with fitness apps putting useful capabilities behind premium subscriptions and my interest in dancing also influenced the product and the Record & Repeat concept.

Features: Push-up tracking, squat tracking, jumping-jack tracking, treadmill running, and Record & Repeat. Record & Repeat is a movement-practice concept for capturing reference movements from a video playing on a TV, analyzing human poses, and practicing with the device camera. Do not describe that concept as a completed or shipped capability unless a verified implementation record is added.

Android architecture: Kotlin, Jetpack Compose, MVVM, Clean Architecture, CameraX, ML Kit Pose Detection, TensorFlow Lite, body-landmark analysis, movement recognition, repetition counting, and on-device inference. These details describe the project's stated engineering direction; the Record & Repeat capability remains explicitly unverified as a completed feature.

Engineering focus: Camera input is converted into body landmarks, movement is recognized from those landmarks, and repetitions are counted locally. The important boundary is between pose/landmark input, exercise recognition, and repetition counting; general exercise-recognition experience should not be presented as proof that every FormFit feature is shipped.

Repository: https://github.com/NonCoderF/fitness

Play Store: https://play.google.com/store/apps/details?id=com.sparkstudios.formfit

Common questions:
- What inspired FormFit? The idea of burning calories after the food-discovery concept behind FindMyRecipe, alongside frustration with fitness subscriptions and my interest in dancing.
- What is Record & Repeat? A movement-practice concept inspired by copying dance videos from a TV; its completion status is not verified here.
- How does FormFit detect exercises? Through camera-based body-landmark analysis, movement recognition, repetition counting, and on-device inference as described by the project brief.`,
    topics: ["formfit", "form fit", "fitness", "exercise", "workout", "push ups", "pushups", "squats", "jumping jacks", "treadmill", "record and repeat", "dance", "camera", "pose", "ml kit", "tensorflow lite", "on device", "engineering challenges"],
    keywords: ["formfit", "form fit", "fitness app", "exercise tracking", "push-up tracking", "pushup tracking", "squat tracking", "jumping jack tracking", "treadmill running", "record & repeat", "record and repeat", "dance movement", "burn calories", "findmyrecipe continuation", "kotlin", "jetpack compose", "mvvm", "clean architecture", "camerax", "ml kit pose detection", "tensorflow lite", "body landmarks", "movement recognition", "repetition counting", "on-device inference", "subscription frustration", "engineering challenges", "technical challenges", "architecture"],
    verified: true,
    priority: 92,
  },
  {
    id: "projects-12",
    source: "typescript:projects",
    category: "projects",
    type: "experience",
    title: "From Recipes to Repetitions",
    content: `## From Recipes to Repetitions

FindMyRecipe and FormFit are connected through the origin story. My mother repeatedly asked what we should cook, which led to FindMyRecipe. After the food-discovery idea, the next question was how to burn those calories, which inspired FormFit.

FindMyRecipe answers what to cook; FormFit addresses how to exercise afterward. They are separate Android applications with separate purposes. No shared database, backend integration, calorie synchronization, or API communication between them is documented. Their connection is conceptual, not technical.`,
    relationships: [{
      relationship: "inspired_by",
      source: "FormFit",
      target: "FindMyRecipe",
      explanation: "FormFit originated from the idea of burning calories after the food-discovery concept behind FindMyRecipe.",
      integration: "conceptual",
      technicalIntegrationVerified: false,
    }],
    topics: ["from recipes to repetitions", "recipes to repetitions", "findmyrecipe and formfit", "project relationship", "everyday experiences", "build what you wish existed", "food and fitness", "cooking and exercise"],
    keywords: ["from recipes to repetitions", "recipes to repetitions", "findmyrecipe formfit", "findmyrecipe and formfit", "find my recipe form fit", "relationship between projects", "connected projects", "connected", "conceptual connection", "burn calories", "what to cook", "mother cooking question", "fitness subscriptions", "bedroom dancer", "eat and exercise"],
    verified: true,
    priority: 94,
  },
  {
    id: "projects-13",
    source: "typescript:projects",
    category: "projects",
    type: "experience",
    title: "Project Development Timeline",
    content: `## Project Development Timeline

The approximate development chronology is: Tapori AI in 2025, FindMyRecipe in mid 2026, then FormFit in autumn 2026. FormFit came after FindMyRecipe. These are development periods, not precise start, completion, or launch dates.

This progression reflects an evolution from conversational AI, to AI-powered recipe discovery using ingredient vision, to computer-vision-based fitness tracking. The projects remain separate Android applications.

Common questions:
- Which project did I build in 2025? Tapori AI.
- When was FindMyRecipe developed? Mid 2026.
- When was FormFit developed? Autumn 2026, after FindMyRecipe.
- What is the chronological order? Tapori AI, then FindMyRecipe, then FormFit.`,
    topics: ["project development timeline", "chronology", "timeline", "tapori ai", "findmyrecipe", "formfit", "ai projects", "development order"],
    keywords: ["project development timeline", "chronology", "chronological order", "timeline", "2025", "mid 2026", "autumn 2026", "tapori ai", "findmyrecipe", "formfit", "before", "after", "developed", "development period", "ai projects"],
    verified: true,
    priority: 96,
  },
  {
    id: "projects-14",
    source: "typescript:projects",
    category: "projects",
    type: "project",
    title: "Digital Me",
    content: `## Digital Me

Status: Active portfolio assistant backend.

Architecture: Portfolio chat UI sends a prompt and conversation history to the Supabase Edge Function named \`nizam\`. The function normalizes and retrieves relevant verified TypeScript knowledge records with deterministic local keyword/entity matching, builds a grounded system prompt, calls OpenAI's Chat Completions API with \`gpt-4o-mini\`, and returns a JSON response or an SSE stream with optional project resources.

Technology: TypeScript, Deno, Supabase Edge Functions, local static knowledge records, deterministic project-alias and intent retrieval, OpenAI Chat Completions API, and JSON/SSE response formatting.

Important boundary: This implementation does not use a vector database or embeddings on the active request path. The knowledge source is versioned static project and professional knowledge in this function. Requests may include recent conversation so follow-up references can be resolved by the model and retrieval context.

Repository: Not provided.
Common questions:
- What powers Digital Me? A Supabase Edge Function, local verified knowledge retrieval, a grounded prompt, and OpenAI generation.
- Does it use a vector database? Not on the active path documented here.` ,
    topics: ["digital me", "digital nizam", "portfolio assistant", "supabase", "edge function", "retrieval", "openai", "chat completions", "deno", "typescript"],
    keywords: ["digital me", "digital nizam", "portfolio assistant", "nizam", "supabase edge function", "local retrieval", "keyword retrieval", "project aliases", "intent", "openai", "gpt-4o-mini", "typescript", "deno", "sse"],
    verified: true,
    priority: 94,
  },
];
