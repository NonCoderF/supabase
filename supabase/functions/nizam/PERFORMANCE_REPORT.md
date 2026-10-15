# Digital Me performance diagnostic

## Observed request path

`nizam/index.ts` performs request parsing, local keyword retrieval, prompt assembly, one OpenAI Chat Completions request, and either JSON or SSE output. The active path does not call embeddings or download GitHub repositories. Retrieval is cached in-process after the first knowledge-index build and is bounded to eight chunks before prompt assembly.

## Streaming instrumentation

Every request already has a client/request ID and a `PerformanceTrace`. Development/debug logs include retrieval, prompt assembly, model call count, and total request time. The streaming path now records:

- `firstModelTokenRelativeMs`: first model delta relative to request start.
- `browserFirstRenderRelativeMs`: first SSE text write relative to request start.
- `modelCompletionRelativeMs`: stream completion relative to request start.
- `finalGenerationMs`: the complete streaming generation duration, not just the initial `fetch` handshake.

The existing SSE protocol remains `event: text` with a JSON string delta and `event: done` with the resource payload. Buffered responses remain `{ reply, resources }`.

## Likely 18–20 second contributors

The local pipeline is synchronous but small: normalization, cached in-memory scoring, bounded context selection, and string assembly. The dominant variable is therefore the provider request and model time-to-first-token, followed by output generation. Large conversation history or unnecessary knowledge chunks can increase provider latency; the active path limits history in the prompt builder and retrieval results before generation. Client/proxy buffering can also make a real stream appear buffered even when the function forwards deltas.

The new measurements should be collected in development/debug logs before changing model, output length, or infrastructure. No fixed response-time promise is made because provider latency and network conditions are external.

## Recommended next diagnostic steps

1. Compare `retrievalMs + promptAssemblyMs` against `firstModelTokenRelativeMs` for the same request IDs.
2. If local stages are small and first-token latency is high, inspect provider/model choice, request size, and regional network path.
3. If first-token latency is low but browser render is high, inspect the client fetch/SSE reader and any reverse proxy buffering.
4. Keep repository evidence static/versioned; refresh it ahead of requests rather than cloning or fetching GitHub from the function.

