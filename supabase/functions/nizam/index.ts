// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { sanitizeHistory, type ChatMessage } from "./history.ts";
import { resolveConversation } from "./conversationContext.ts";
import { callOpenAIChat, streamOpenAIChat, type OpenAIMessage } from "./openaiClient.ts";
import { buildSimpleSystemPrompt } from "./prompts/simplePromptBuilder.ts";
import { resolveTurnResources } from "./resources/resourceResolver.ts";
import { identityProfile } from "./knowledge/identityProfile.ts";
import { retrieveLocalKeywordKnowledge } from "./retrieval/localKeywordRetriever.ts";
import { addPerformanceStage, createPerformanceTrace, createPipelineRequestId, logPerformanceTrace, logPipelineDebug } from "./debug/pipelineDebug.ts";
import { formatExternalSearchContext, searchGoogle } from "./externalSearch.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const DIGITAL_NIZAM_DEBUG_TOKEN = Deno.env.get("DIGITAL_NIZAM_DEBUG_TOKEN");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type RequestBody = {
  prompt?: string;
  history?: unknown;
};

const isAuthorizedDebugRequest = (req: Request): boolean =>
  Boolean(DIGITAL_NIZAM_DEBUG_TOKEN) &&
  req.headers.get("x-digital-nizam-debug-token") === DIGITAL_NIZAM_DEBUG_TOKEN;

const containsAffirmativeHistoricalClaim = (answer: string): boolean =>
  /\bi (?:have |previously )?(?:built|worked on|used|implemented|integrated|developed|experienced|created|deployed)\b/i
    .test(answer) &&
  !/\bi (?:have not|haven't|did not|didn't|would|wouldn't)\b/i.test(answer);

const needsExternalVerification = (query: string, hasProjectContext: boolean): boolean => {
  if (hasProjectContext && !/\b(search|internet|online|source|verify|latest|current|recent|news)\b/i.test(query)) return false;
  return /\b(search the internet|search online|look (it|this|that) up|latest|current|today|recent|newest|news|verify|source|fact.?check|which movie|which film|dialogue|quote|who invented|where was .* born|what year did|how many)\b/i.test(query);
};

const isImageFollowUp = (query: string): boolean =>
  /\b(show|find|get|give|display|see|any)\b.*\b(poster|posters|image|images|picture|pictures|photo|photos|portrait|logo|cover)\b/i.test(query);

const jsonResponse = (
  body: Record<string, unknown>,
  status = 200,
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const readRequest = async (req: Request): Promise<{
  prompt?: string;
  history: ChatMessage[];
  historyWasInvalid: boolean;
}> => {
  if (req.method === "GET") {
    return {
      prompt: new URL(req.url).searchParams.get("prompt")?.trim() ?? undefined,
      history: [],
      historyWasInvalid: false,
    };
  }

  const body: RequestBody = await req.json();

  return {
    prompt: typeof body.prompt === "string" ? body.prompt.trim() : undefined,
    history: sanitizeHistory(body.history),
    historyWasInvalid: body.history !== undefined && !Array.isArray(body.history),
  };
};

const handleSimpleGeneration = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const requestId = req.headers.get("x-digital-nizam-client-request-id") || createPipelineRequestId();
  const performanceTrace = createPerformanceTrace();
  const remoteMetrics = { llmCalls: performanceTrace.llmCalls, embeddingCalls: performanceTrace.embeddingCalls };
  const includeDebugTrace = isAuthorizedDebugRequest(req);
  const { prompt, history, historyWasInvalid } = await readRequest(req);
  if (historyWasInvalid) return jsonResponse({ error: "history must be an array" }, 400);
  if (!prompt) return jsonResponse({ error: "prompt required" }, 400);

  const normalizedPrompt = prompt
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bwhats\b/g, "what is");
  if (
    /\bwhat kind of engineer are you\b/.test(normalizedPrompt) ||
    /\bwhat (?:(?:is|are) )?your (?:speciality|specialty|specialization)\b/.test(normalizedPrompt) ||
    /\bwhat do you specialize in\b/.test(normalizedPrompt)
  ) {
    return jsonResponse({
      reply: "My speciality is mobile application development across React Native, native Android, and Flutter. I am a native Android engineer by professional depth, with Kotlin, Jetpack Compose, architecture, performance, and developer tooling experience. My core idea is to use React Native where it fits the product and cross-platform needs, native Android when deep platform control or Android-specific performance matters, and Flutter when its Dart and widget ecosystem are the better fit. I also build practical React Native applications whenever that is the right product decision.",
      resources: [
        { type: "skills", id: "android", title: "Android Engineering" },
        { type: "skills", id: "architecture", title: "Architecture" },
      ],
    });
  }

  const conversation = resolveConversation(prompt, history);
  const resolvedPrompt = conversation.resolvedQuery;
  if (conversation.ambiguousReference) {
    return jsonResponse({
      reply: "Which project do you mean? Please name it so I can answer accurately.",
      resources: [],
    });
  }

  const retrievalStartedAt = performance.now();
  const retrieval = await retrieveLocalKeywordKnowledge(
    resolvedPrompt,
    history.map((message) => message.content),
    { includePrivate: true },
  );
  addPerformanceStage(performanceTrace, "retrievalMs", retrievalStartedAt);
  performanceTrace.stages.embeddingMs = 0;
  performanceTrace.stages.keywordSearchMs = performanceTrace.stages.retrievalMs;
  logPipelineDebug(requestId, "raw_retrieval_results", { query: retrieval.query, strategy: retrieval.strategy, results: retrieval.diagnostics });
  logPipelineDebug(requestId, "router", { resolvedProjects: retrieval.projects, detectedIntent: retrieval.intent });
  if (!OPENAI_API_KEY) return jsonResponse({ error: "OpenAI API key is not configured" }, 500);

  const factualSearchQuery = resolvedPrompt.replace(/\nThe previous assistant answer is context only and is not verified evidence\./i, "").trim();
  const searchRequested = needsExternalVerification(factualSearchQuery, conversation.referencedProjects.length > 0);
  const includeImages = isImageFollowUp(prompt) || isImageFollowUp(factualSearchQuery);
  const externalSearch = searchRequested
    ? await searchGoogle(factualSearchQuery, includeImages).catch((error) => {
      logPipelineDebug(requestId, "external_search", { attempted: true, succeeded: false, error: error instanceof Error ? error.message : "unknown search error" });
      return null;
    })
    : null;
  if (searchRequested) {
    logPipelineDebug(requestId, "external_search", {
      attempted: true,
      succeeded: Boolean(externalSearch),
      evidenceCount: externalSearch?.sources.length ?? 0,
      cached: externalSearch?.cached ?? false,
    });
  }

  const promptStartedAt = performance.now();
  const builtPrompt = buildSimpleSystemPrompt({
    userPrompt: resolvedPrompt,
    recentConversation: history,
    knowledgeChunks: retrieval.chunks,
    conversationContext: conversation,
    externalSearchContext: externalSearch
      ? formatExternalSearchContext(externalSearch)
      : searchRequested
      ? "No live external search evidence was available. Do not claim the question was verified."
      : undefined,
  });
  addPerformanceStage(performanceTrace, "promptAssemblyMs", promptStartedAt);
  logPipelineDebug(requestId, "final_generation_context", {
    historyMessages: history.length,
    retrievedIds: retrieval.chunks.map((chunk) => chunk.id),
    estimatedTokens: builtPrompt.estimatedTokens,
    contextSizeChars: builtPrompt.systemPrompt.length,
    resolvedProjects: conversation.referencedProjects.map((project) => project.name),
    detectedIntent: retrieval.intent,
  });

  const messages: OpenAIMessage[] = [
    { role: "system", content: builtPrompt.systemPrompt },
    ...history,
    { role: "user", content: resolvedPrompt },
  ];
  const resources = resolveTurnResources(
    resolvedPrompt,
    history.map((message) => message.content),
    retrieval.chunks,
  ).slice(0, 4);

  const wantsStream = req.headers.get("accept")?.includes("text/event-stream") === true;
  if (wantsStream) {
    const generationStartedAt = performance.now();
    const streamed = await streamOpenAIChat(OPENAI_API_KEY, messages, { ...remoteMetrics, purpose: "stream_generation" });
    addPerformanceStage(performanceTrace, "finalGenerationMs", generationStartedAt);
    if (!streamed.ok || !streamed.body) {
      return jsonResponse({ error: "OpenAI request failed", status: streamed.status }, 502);
    }

    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const reader = streamed.body.getReader();
    let sseBuffer = "";
    let firstModelTokenAt: number | undefined;
    let firstClientWriteAt: number | undefined;
    const output = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const { done, value } = await reader.read();
        if (done) {
          addPerformanceStage(performanceTrace, "finalGenerationMs", generationStartedAt);
          controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ resources, sources: externalSearch?.sources ?? [], media: externalSearch?.media ?? [], verification: externalSearch ? { status: externalSearch.evidenceStatus, provider: externalSearch.provider, cached: externalSearch.cached } : null })}\n\n`));
          controller.close();
          logPerformanceTrace(requestId, performanceTrace, {
            stream: true,
            promptTokenEstimate: builtPrompt.estimatedTokens,
            firstModelTokenRelativeMs: firstModelTokenAt === undefined ? null : Math.round((firstModelTokenAt - performanceTrace.startedAt) * 100) / 100,
            browserFirstRenderRelativeMs: firstClientWriteAt === undefined ? null : Math.round((firstClientWriteAt - performanceTrace.startedAt) * 100) / 100,
            modelCompletionRelativeMs: Math.round((performance.now() - performanceTrace.startedAt) * 100) / 100,
            llmCallCount: performanceTrace.llmCalls.length,
            embeddingCallCount: performanceTrace.embeddingCalls.length,
          });
          return;
        }
        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split(/\r?\n/);
        sseBuffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") continue;
          try {
            const delta = JSON.parse(payload)?.choices?.[0]?.delta?.content;
            if (typeof delta === "string" && delta) {
              firstModelTokenAt ??= performance.now();
              firstClientWriteAt ??= performance.now();
              controller.enqueue(encoder.encode(`event: text\ndata: ${JSON.stringify(delta)}\n\n`));
            }
          } catch (_error) {
            // The next SSE chunk completes split JSON records.
          }
        }
      },
      cancel() { reader.cancel(); },
    });
    return new Response(output, { status: 200, headers: { ...corsHeaders, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" } });
  }

  const generationStartedAt = performance.now();
  const generated = await callOpenAIChat(OPENAI_API_KEY, messages, 220, 0.7, { ...remoteMetrics, purpose: "final_generation" });
  addPerformanceStage(performanceTrace, "finalGenerationMs", generationStartedAt);
  if (!generated.ok) return jsonResponse({ error: "OpenAI request failed", status: generated.status }, 502);

  const responsePayload = {
    reply: generated.message,
    resources,
    ...(externalSearch ? { sources: externalSearch.sources, media: externalSearch.media, verification: { status: externalSearch.evidenceStatus, provider: externalSearch.provider, cached: externalSearch.cached } } : {}),
    ...(includeDebugTrace ? { debug: { requestId, retrieval, promptTokenEstimate: builtPrompt.estimatedTokens, llmCallCount: performanceTrace.llmCalls.length, embeddingCallCount: performanceTrace.embeddingCalls.length } } : {}),
  };
  const response = jsonResponse(responsePayload);
  logPerformanceTrace(requestId, performanceTrace, {
    keywordRetrievalMs: performanceTrace.stages.retrievalMs,
    promptAssemblyMs: performanceTrace.stages.promptAssemblyMs,
    promptTokenEstimate: builtPrompt.estimatedTokens,
    generationTotalMs: performanceTrace.stages.finalGenerationMs,
    llmCallCount: performanceTrace.llmCalls.length,
    embeddingCallCount: performanceTrace.embeddingCalls.length,
    totalRequestMs: Math.round((performance.now() - performanceTrace.startedAt) * 100) / 100,
  });
  return response;
};

// @ts-ignore
serve(async (req: Request): Promise<Response> => {
  const requestId = req.headers.get("x-digital-nizam-client-request-id") || createPipelineRequestId();
  try {
    return await handleSimpleGeneration(req);
  } catch (error) {
    console.error(JSON.stringify({
      type: "digital_nizam_error",
      requestId,
      errorCategory: "unhandled_request_error",
      error: error instanceof Error ? error.message : "unknown error",
    }));
    return jsonResponse({ error: "Digital Me request failed", requestId }, 500);
  }
});

/* Legacy multi-stage handler retained temporarily for regression reference; production returns above.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const requestId = req.headers.get("x-digital-nizam-client-request-id") || createPipelineRequestId();
    const performanceTrace = createPerformanceTrace();
    const remoteMetrics = { llmCalls: performanceTrace.llmCalls, embeddingCalls: performanceTrace.embeddingCalls };
    const includeDebugTrace = isAuthorizedDebugRequest(req);
    logPipelineDebug(requestId, "knowledge_initialization", getKnowledgeDiagnostics());
    const { prompt, history, historyWasInvalid } = await readRequest(req);

    if (historyWasInvalid) {
      return jsonResponse({ error: "history must be an array" }, 400);
    }

    if (!prompt) {
      return jsonResponse({ error: "prompt required" }, 400);
    }

    const normalized = normalizeQuery(prompt);
    const directIdentityAnswer = getIndexIdentityAnswer(normalized);

    if (directIdentityAnswer) {
      logDecision({
        normalized,
        scope: "personal",
        intent: "identity",
        subtype: directIdentityAnswer.subtype,
        answerMode: "verified",
        retrievedIds: ["identity-1"],
        resourceIds: directIdentityAnswer.resources.map((resource) => `${resource.type}:${resource.id}`),
        fastPath: true,
        openAICalled: false,
        queryExpanded: false,
        validationRetryUsed: false,
      });

      return jsonResponse({
        reply: directIdentityAnswer.reply,
        resources: directIdentityAnswer.resources,
      });
    }

    const detected = detectIntent(prompt);
    const localScope = detected.intent === "general" ? detectQueryScope(prompt) : "personal";
    const temporalAnswer = getTemporalAnswer(prompt);

    if (temporalAnswer) {
      logDecision({
        normalized,
        scope: localScope,
        intent: detected.intent,
        temporalIntent: resolveTemporalState(prompt).intent,
        subtype: detected.identitySubtype,
        answerMode: "verified",
        retrievedIds: [],
        resourceIds: temporalAnswer.resources.map((resource) => `${resource.type}:${resource.id}`),
        fastPath: true,
        openAICalled: false,
        queryExpanded: false,
        validationRetryUsed: false,
      });

      return jsonResponse(temporalAnswer);
    }

    const templateAnswer = getTemplateAnswer(prompt);

    if (templateAnswer) {
      logDecision({
        normalized,
        scope: localScope,
        intent: detected.intent,
        temporalIntent: resolveTemporalState(prompt).intent,
        subtype: detected.identitySubtype,
        answerMode: "verified",
        retrievedIds: [],
        resourceIds: templateAnswer.resources.map((resource) => `${resource.type}:${resource.id}`),
        fastPath: true,
        openAICalled: false,
        queryExpanded: false,
        validationRetryUsed: false,
      });

      return jsonResponse(templateAnswer);
    }

    let understanding: QueryUnderstanding | null = null;
    const routerStartedAt = performance.now();
    understanding = buildFallbackUnderstanding(history.length > 0 ? "personal" : localScope, detected.intent);
    addPerformanceStage(performanceTrace, "contextResolutionMs", routerStartedAt);
    logPipelineDebug(requestId, "router", {
      mode: understanding.mode,
      intent: understanding.intent,
      topics: understanding.topics,
      retrievalQueries: understanding.retrievalQueries,
      needsPersonalMemory: understanding.needsPersonalMemory,
      needsGeneralKnowledge: understanding.needsGeneralKnowledge,
      personalClaimsMustBeVerified: understanding.personalClaimsMustBeVerified,
      shouldSurfaceResources: understanding.shouldSurfaceResources,
      confidence: understanding.confidence,
      contextDependent: understanding.contextDependent,
      resolvedQuestion: understanding.resolvedQuestion,
      activeTopic: understanding.activeTopic,
      references: understanding.references,
      activeEvidenceIds: understanding.activeEvidenceIds,
      discussedConcepts: understanding.discussedConcepts,
    });
    const scope = understanding.mode === "general" ? "general" : "personal";
    const resolvedQuestion = understanding.resolvedQuestion || prompt;
    const retrievalStartedAt = performance.now();
    const retrievalQuestion = [prompt, ...history.slice(-6).map((message) => message.content)].join("\n");
    const retrieval = await retrieveSemanticKnowledge(OPENAI_API_KEY, retrievalQuestion, understanding);
    addPerformanceStage(performanceTrace, "retrievalMs", retrievalStartedAt);
    performanceTrace.stages.embeddingMs = 0;
    performanceTrace.stages.keywordSearchMs = performanceTrace.stages.retrievalMs;
    logPipelineDebug(requestId, "semantic_retrieval_query", {
      query: retrieval.semanticQuery,
      strategy: retrieval.strategy,
    });
    logPipelineDebug(requestId, "raw_retrieval_results", {
      results: retrieval.diagnostics,
    });
    const performancePath = "FAST";
    logPipelineDebug(requestId, "router", {
      performancePath,
      pathReason: "local hybrid retrieval; final model handles context and relevance",
    });
    const rerankingStartedAt = performance.now();
    const evidence = {
      chunks: retrieval.chunks,
      connections: [] as EvidenceConnection[],
      strategy: "retrieval_order" as const,
    };
    addPerformanceStage(performanceTrace, "rerankingMs", rerankingStartedAt);
    logPipelineDebug(requestId, "reranked_personal_evidence", {
      rerankerPath: "local_fast_path",
      strategy: evidence.strategy,
      retrievalQuestion,
      activeTopic: understanding.activeTopic,
      activeEvidenceIds: understanding.activeEvidenceIds,
      recentConcepts: understanding.discussedConcepts,
      candidates: retrieval.diagnostics.map(({ id, title, score }) => ({ id, title, score })),
      rerankedCandidates: evidence.chunks.map((chunk, rank) => ({
        id: chunk.id,
        title: chunk.title,
        rank: rank + 1,
        retrievalScore: retrieval.diagnostics.find((candidate) => candidate.id === chunk.id)?.score ?? null,
      })),
      selected: evidence.chunks.map((chunk) => ({ id: chunk.id, title: chunk.title })),
      whySelected: evidence.connections.map((connection) => ({
        evidenceId: connection.evidenceId,
        relevance: connection.relevance,
        reason: connection.informsReasoning,
      })),
      rejectedIds: retrieval.chunks.filter((candidate) =>
        !evidence.chunks.some((selected) => selected.id === candidate.id)
      ).map((chunk) => chunk.id),
    });
    logPipelineDebug(requestId, "accepted_personal_evidence", {
      strategy: evidence.strategy,
      selected: evidence.chunks.map((chunk) => ({
        id: chunk.id,
        title: chunk.title,
        contentPreview: chunk.content.replace(/\s+/g, " ").slice(0, 220),
      })),
      connections: evidence.connections,
    });
    const chunks = evidence.chunks;
    logTemporalConflictWarnings(chunks);

    const promptStartedAt = performance.now();
    const builtPrompt = buildSystemPrompt(prompt, {
      knowledgeChunks: chunks,
      evidenceConnections: evidence.connections,
      understanding,
    });
    addPerformanceStage(performanceTrace, "promptAssemblyMs", promptStartedAt);
    logPipelineDebug(requestId, "final_generation_context", {
      question: resolvedQuestion,
      mode: understanding.mode,
      intent: understanding.intent,
      topics: understanding.topics,
      relevantExperienceIds: chunks.map((chunk) => chunk.id),
      experienceConnections: evidence.connections,
      needsGeneralKnowledge: understanding.needsGeneralKnowledge,
      historyMessages: history.length,
      estimatedTokens: builtPrompt.estimatedTokens,
    });

    if (!OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY is not configured");
      return jsonResponse({ error: "OpenAI API key is not configured" }, 500);
    }

    const messages: OpenAIMessage[] = [
      {
        role: "system",
        content: builtPrompt.systemPrompt,
      },
      ...history,
      {
        role: "user",
        content: prompt,
      },
    ];

    // Stream both general and personal answers. Generation-time evidence rules protect personal claims;
    // blocking verification remains observable only on the exceptional/debug path.
    const wantsStream = req.headers.get("accept")?.includes("text/event-stream") === true;
    if (!includeDebugTrace && wantsStream) {
      const streamEvidenceResources = understanding.contextDependent && !understanding.shouldSurfaceResources
        ? { resources: [], diagnostics: [] }
        : selectEvidenceBackedResources(understanding.topics, chunks);
      const streamExplicitResources = understanding.shouldSurfaceResources
        ? resolveRelevantResources(prompt, understanding.topics, [...builtPrompt.memories, ...chunks])
        : [];
      const streamResources = [...streamEvidenceResources.resources, ...streamExplicitResources]
        .filter((resource, index, all) => all.findIndex((candidate) => candidate.type === resource.type && candidate.id === resource.id) === index)
        .slice(0, 4);
      let streamed: Response;
      try {
        streamed = await streamOpenAIChat(OPENAI_API_KEY, messages, { ...remoteMetrics, purpose: "stream_generation" });
      } catch (streamError) {
        console.error("Streaming generation request failed; falling back to buffered generation", streamError);
        streamed = new Response(null, { status: 599 });
      }
      if (streamed.ok && streamed.body) {
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        const reader = streamed.body.getReader();
        let sseBuffer = "";
        let firstModelTokenAt: number | undefined;
        let firstClientWriteAt: number | undefined;
        const output = new ReadableStream<Uint8Array>({
          async pull(controller) {
            const { done, value } = await reader.read();
            if (done) {
              controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ resources: streamResources })}\n\n`));
              controller.close();
              logPerformanceTrace(requestId, performanceTrace, {
                performancePath,
                stream: true,
                firstModelTokenRelativeMs: firstModelTokenAt === undefined ? null : Math.round((firstModelTokenAt - performanceTrace.startedAt) * 100) / 100,
                firstClientWriteRelativeMs: firstClientWriteAt === undefined ? null : Math.round((firstClientWriteAt - performanceTrace.startedAt) * 100) / 100,
                retrievalCandidateCount: retrieval.chunks.length,
                selectedEvidenceCount: chunks.length,
                promptTokenEstimate: builtPrompt.estimatedTokens,
                conversationHistorySize: history.length,
              });
              return;
            }
            sseBuffer += decoder.decode(value, { stream: true });
            const lines = sseBuffer.split(/\r?\n/);
            sseBuffer = lines.pop() ?? "";
            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const payload = line.slice(6).trim();
              if (payload === "[DONE]") continue;
              try {
                const delta = JSON.parse(payload)?.choices?.[0]?.delta?.content;
                if (typeof delta === "string" && delta) {
                  const isFirstToken = firstModelTokenAt === undefined;
                  firstModelTokenAt ??= performance.now();
                  firstClientWriteAt ??= performance.now();
                  controller.enqueue(encoder.encode(`event: text\ndata: ${JSON.stringify(delta)}\n\n`));
                  if (isFirstToken) logPipelineDebug(requestId, "final_generation_context", {
                    streamEvent: "first_token_and_client_write",
                    firstModelTokenRelativeMs: Math.round((firstModelTokenAt - performanceTrace.startedAt) * 100) / 100,
                    firstClientWriteRelativeMs: Math.round((firstClientWriteAt - performanceTrace.startedAt) * 100) / 100,
                  });
                }
              } catch (_error) {
                // SSE chunks may split JSON records; the next chunk remains authoritative.
              }
            }
          },
          cancel() {
            reader.cancel();
          },
        });
        return new Response(output, {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" },
        });
      }
    }

    let validationRetryUsed = false;
    let unsupportedClaims: string[] = [];
    let synthesisFeedback: string[] = [];
    const validationDiagnostics: Record<string, unknown> = {};
    const generationStartedAt = performance.now();
    let generated = await callOpenAIChat(OPENAI_API_KEY, messages, 100, 0.7, { ...remoteMetrics, purpose: "final_generation" });
    addPerformanceStage(performanceTrace, "finalGenerationMs", generationStartedAt);

    if (!generated.ok) {
      console.error("OpenAI error status:", generated.status);
      console.error("OpenAI error body:", generated.body);
      console.error("Retrieved ids:", builtPrompt.resumeSections.map((section) => section.id));
      console.error("Estimated prompt size:", builtPrompt.estimatedTokens);
      console.error("History count:", history.length);

      return jsonResponse({
        error: "OpenAI request failed",
        status: generated.status,
      }, 502);
    }

    let message = personalizeAnswer(
      prompt,
      generated.message,
      builtPrompt.scope,
      builtPrompt.resumeSections,
    );
    if (includeDebugTrace) validationDiagnostics.initialDraft = message;
    let validation = validatePersonalAnswer(builtPrompt.scope, message, prompt);
    if (includeDebugTrace) validationDiagnostics.initialLocalValidation = validation;

    const requiresClaimVerification = understanding.mode === "personal" || chunks.length > 0 ||
      containsAffirmativeHistoricalClaim(message);
    if (understanding.personalClaimsMustBeVerified && requiresClaimVerification) {
      const claimVerificationStartedAt = performance.now();
      const verificationResult = await callOpenAIChat(
        OPENAI_API_KEY,
        buildClaimVerificationMessages(
          resolvedQuestion,
          message,
          builtPrompt.resumeSections,
          chunks,
          understanding.mode === "blended" && chunks.length > 0,
        ),
        160,
        0,
        { ...remoteMetrics, purpose: "claim_verification" },
      );
      const verification = verificationResult.ok
        ? parseClaimVerification(verificationResult.message)
        : null;
      if (includeDebugTrace) validationDiagnostics.initialClaimVerification = verification;
      if (verification && !verification.supported) {
        unsupportedClaims = verification.unsupportedClaims;
        validation = { ok: false, kind: "personal", reason: "unsupported_personal_claim" };
      } else if (verification && !verification.experienceInformed) {
        synthesisFeedback = verification.synthesisFeedback;
        validation = { ok: false, kind: "personal", reason: "insufficient_experience_transfer" };
      }
      performanceTrace.stages.claimVerificationMs = Math.round((performance.now() - claimVerificationStartedAt) * 100) / 100;
    }

    if (!validation.ok) {
      validationRetryUsed = true;
      const retryPrompt = buildSystemPrompt(prompt, {
        retry: true,
        temporalRepair: validation.kind === "temporal",
        claimRepair: unsupportedClaims,
        synthesisRepair: synthesisFeedback,
        knowledgeChunks: chunks,
        evidenceConnections: evidence.connections,
        understanding,
      });
      const retryMessages: OpenAIMessage[] = [
        {
          role: "system",
          content: retryPrompt.systemPrompt,
        },
        ...history,
        {
          role: "user",
          content: prompt,
        },
      ];

      const retryGenerationStartedAt = performance.now();
      generated = await callOpenAIChat(OPENAI_API_KEY, retryMessages, 100, 0.7, { ...remoteMetrics, purpose: "retry_generation" });
      performanceTrace.stages.retryGenerationMs = Math.round((performance.now() - retryGenerationStartedAt) * 100) / 100;

      if (!generated.ok) {
        console.error("OpenAI retry error status:", generated.status);
        console.error("OpenAI retry error body:", generated.body);

        return jsonResponse({
          error: "OpenAI request failed",
          status: generated.status,
        }, 502);
      }

      message = personalizeAnswer(
        prompt,
        generated.message,
        retryPrompt.scope,
        retryPrompt.resumeSections,
      );
      if (includeDebugTrace) validationDiagnostics.retryDraft = message;
      validation = validatePersonalAnswer(retryPrompt.scope, message, prompt);
      if (includeDebugTrace) validationDiagnostics.retryLocalValidation = validation;

      const retryRequiresClaimVerification = understanding.mode === "personal" || chunks.length > 0 ||
        containsAffirmativeHistoricalClaim(message);
      if (validation.ok && understanding.personalClaimsMustBeVerified && retryRequiresClaimVerification) {
        const retryClaimVerificationStartedAt = performance.now();
        const verificationResult = await callOpenAIChat(
          OPENAI_API_KEY,
          buildClaimVerificationMessages(
            resolvedQuestion,
            message,
            retryPrompt.resumeSections,
            chunks,
            understanding.mode === "blended" && chunks.length > 0,
          ),
          160,
          0,
          { ...remoteMetrics, purpose: "retry_claim_verification" },
        );
        const verification = verificationResult.ok
          ? parseClaimVerification(verificationResult.message)
          : null;
        if (includeDebugTrace) validationDiagnostics.retryClaimVerification = verification;
        if (verification && !verification.supported) {
          validation = { ok: false, kind: "personal", reason: "unsupported_personal_claim_after_retry" };
        } else if (verification && !verification.experienceInformed) {
          validation = { ok: false, kind: "personal", reason: "insufficient_experience_transfer_after_retry" };
        }
        performanceTrace.stages.retryClaimVerificationMs = Math.round((performance.now() - retryClaimVerificationStartedAt) * 100) / 100;
      }

      if (!validation.ok && retryPrompt.scope === "personal") {
        const synthesisOnlyFailure = validation.reason?.startsWith("insufficient_experience_transfer") === true;
        if (!synthesisOnlyFailure) {
          message = understanding.intent === "technical_experience" || isConcretePersonalFactQuery(prompt)
            ? "I can't honestly claim that specific experience from what I've verified about my work. I can still explain how I'd approach it using the engineering experience I do have."
            : "My practical take is to break the problem down, validate the risky assumptions early, and let real feedback guide the next decision.";
        }
      }
    }

    const resourceStartedAt = performance.now();
    const evidenceResourceSelection = understanding.contextDependent && !understanding.shouldSurfaceResources
      ? { resources: [], diagnostics: [] }
      : selectEvidenceBackedResources(understanding.topics, chunks);
    const explicitlyRequestedResources = understanding.shouldSurfaceResources
      ? resolveRelevantResources(prompt, understanding.topics, [...builtPrompt.memories, ...chunks])
      : [];
    const resources = [...evidenceResourceSelection.resources, ...explicitlyRequestedResources]
      .filter((resource, index, all) =>
        all.findIndex((candidate) => candidate.type === resource.type && candidate.id === resource.id) === index
      )
      .slice(0, 4);
    addPerformanceStage(performanceTrace, "resourceSelectionMs", resourceStartedAt);
    logPipelineDebug(requestId, "resource_selection", {
      requested: understanding.shouldSurfaceResources,
      candidates: evidenceResourceSelection.diagnostics,
      resourceIds: resources.map((resource) => `${resource.type}:${resource.id}`),
    });

    logDecision({
      normalized,
      scope: builtPrompt.scope,
      intent: builtPrompt.intent,
      temporalIntent: resolveTemporalState(prompt).intent,
      subtype: builtPrompt.subtype,
      answerMode: builtPrompt.answerMode,
      retrievedIds: [
        ...builtPrompt.resumeSections.map((section) => section.id),
        ...chunks.map((chunk) => chunk.id),
      ],
      resourceIds: resources.map((resource) => `${resource.type}:${resource.id}`),
      fastPath: false,
      openAICalled: true,
      queryExpanded: false,
      validationRetryUsed,
    });

    const responsePayload = {
      reply: message,
      resources,
      ...(includeDebugTrace
        ? {
          debug: {
            requestId,
            knowledge: getKnowledgeDiagnostics(),
            router: understanding,
            contextualResolution: {
              currentMessage: prompt,
              contextDependent: understanding.contextDependent,
              activeTopic: understanding.activeTopic,
              references: understanding.references,
              resolvedSemanticQuery: resolvedQuestion,
              activeEvidence: understanding.activeEvidenceIds,
              freshRetrieval: retrieval.diagnostics.map(({ id, title, score }) => ({ id, title, score })),
            },
            retrieval: {
              query: retrieval.semanticQuery,
              strategy: retrieval.strategy,
              results: retrieval.diagnostics.map(({ id, title, score }) => ({ id, title, score })),
            },
            reranking: {
              strategy: evidence.strategy,
              selected: evidence.chunks.map((chunk) => ({ id: chunk.id, title: chunk.title })),
              rejectedIds: retrieval.chunks.filter((candidate) =>
                !evidence.chunks.some((selected) => selected.id === candidate.id)
              ).map((chunk) => chunk.id),
              connections: evidence.connections,
            },
            selectedEvidenceIds: chunks.map((chunk) => chunk.id),
            resources: {
              requested: understanding.shouldSurfaceResources,
              candidates: evidenceResourceSelection.diagnostics,
              selected: resources.map((resource) => ({ id: resource.id, type: resource.type })),
            },
            generation: {
              model: "gpt-4o-mini",
              maxOutputTokens: 600,
              relevantExperienceIds: chunks.map((chunk) => chunk.id),
              validation: validationDiagnostics,
            },
          },
        }
        : {}),
    };
    const serializationStartedAt = performance.now();
    const response = jsonResponse(responsePayload);
    addPerformanceStage(performanceTrace, "serializationMs", serializationStartedAt);
    logPerformanceTrace(requestId, performanceTrace, {
      retrievalCandidateCount: retrieval.chunks.length,
      rerankerCandidateCount: retrieval.chunks.length,
      selectedEvidenceCount: chunks.length,
      promptTokenEstimate: builtPrompt.estimatedTokens,
      conversationHistorySize: history.length,
    });
    return response;
  } catch (err) {
    console.error("Edge function error:", err);

    return jsonResponse({
      error: "Internal server error",
      details: err instanceof Error ? err.message : String(err),
    }, 500);
  }
});
*/

type DecisionLog = {
  normalized: string;
  scope: string;
  intent: string;
  temporalIntent?: string;
  subtype?: string;
  answerMode: string;
  retrievedIds: string[];
  resourceIds: string[];
  fastPath: boolean;
  openAICalled: boolean;
  queryExpanded: boolean;
  validationRetryUsed: boolean;
};

const getIndexIdentityAnswer = (
  normalizedQuery: string,
): { reply: string; resources: Array<{ type: "identity"; id: string; title?: string; subtitle?: string }>; subtype: string } | null => {
  if (/^where were you born$/.test(normalizedQuery)) {
    const birthplace = identityProfile.birthplace?.trim();

    if (!birthplace) {
      return {
        reply: "I haven't added my verified birthplace to the information available to this assistant, so I don't want to invent it.",
        resources: [],
        subtype: "birthplace",
      };
    }

    return {
      reply: `I was born in ${birthplace}.`,
      resources: [
        {
          type: "identity",
          id: "birthplace",
          title: "Birthplace",
          subtitle: birthplace,
        },
      ],
      subtype: "birthplace",
    };
  }

  return null;
};

const logDecision = (decision: DecisionLog): void => {
  console.log("Normalized query:", decision.normalized);
  console.log("Scope:", decision.scope);
  console.log("Intent:", decision.intent);
  console.log("Temporal intent:", decision.temporalIntent ?? "");
  console.log("Subtype:", decision.subtype ?? "");
  console.log("Answer mode:", decision.answerMode);
  console.log("Retrieved ids:", decision.retrievedIds);
  console.log("Resource ids:", decision.resourceIds);
  console.log("Fast path used:", decision.fastPath);
  console.log("OpenAI called:", decision.openAICalled);
  console.log("Query expansion used:", decision.queryExpanded);
  console.log("Validation retry used:", decision.validationRetryUsed);
};

const logTemporalConflictWarnings = (chunks: Array<{ content: string; id: string; source: string }>): void => {
  if (Deno.env.get("ENVIRONMENT") !== "development" && Deno.env.get("DENO_ENV") !== "development") {
    return;
  }

  const staleCurrentEmployer = chunks.find((chunk) =>
    /currently (working|work|employed).*vantage circle|current (role|employer|company).*vantage circle/i.test(chunk.content)
  );

  if (staleCurrentEmployer) {
    console.warn(
      "Temporal conflict warning: stale current-employment wording found in retrieved source",
      staleCurrentEmployer.source,
      staleCurrentEmployer.id,
    );
  }
};
