# Talk To Nizam Edge Function

The `nizam` Edge Function keeps the existing GET/POST API and returns a compatible response with `reply` plus optional structured resource cards:

```json
{
  "reply": "ArchGuard is the project I'm most proud of...",
  "resources": [
    {
      "type": "project",
      "id": "archguard",
      "title": "ArchGuard"
    }
  ]
}
```

Runtime flow:

1. Parse `prompt` and sanitize optional `history`.
2. Run deterministic fast paths for obvious stable facts.
3. Detect intent locally.
4. Retrieve only relevant sections from the cached parsed resume/story index.
5. Resolve resource cards locally from the selected resume sections and exact fast-path/resource matches.
6. Build a small system prompt from the stable persona plus only the selected resume/story sections.
7. Call OpenAI once with the system prompt, sanitized recent history, and the latest user prompt.

Token controls:

- The structured resume is parsed once and cached in the Edge Function isolate.
- General technical questions receive only the tiny persona prompt and no resume sections.
- Personal questions receive only the smallest matching resume/story section set.
- Client history keeps only `user` and `assistant` messages, capped to 8 messages and 1000 characters each.
- Exact simple identity questions bypass OpenAI entirely.

The resume retriever is deterministic and intentionally conservative. It avoids broad matches such as treating `from` in `StateFlow from a ViewModel` as a hometown question.

Primary resume modules:

- `resume/resumeSource.ts`: structured resume JSON source.
- `resume/resumeParser.ts`: parse/cache boundary.
- `resume/resumeIndex.ts`: independently retrievable resume sections.
- `resume/resumeRetriever.ts`: deterministic section retrieval.

Resource card rendering belongs in the portfolio frontend. This repository currently contains Supabase functions and an admin chat viewer, but not the public portfolio chat UI. The backend now exposes stable `resources` data for that frontend to render without another request.
