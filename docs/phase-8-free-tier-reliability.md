# Phase 8 — Free-tier reliability

No new providers, subscriptions, database schema changes or extra LLM calls.

- Exact retrieval-query embeddings are reused within a single request, including concurrent lookups. The memo stores at most 12 entries, drops failed operations, excludes document ingestion, and is not shared across users or requests.
- Both question-stream routes share a process-local admission limit (default two active pipelines). Overload returns HTTP 429 with `AI_BUSY` and `Retry-After: 5` before guest credits are consumed. Disconnected work retains its slot until the handler finishes. This is not a distributed or daily quota.
- Jina requests have a default 15-second timeout per attempt. Existing rate-limit retry policy remains bounded.
- Public shallow health checks never call providers. Production deep checks are disabled unless an operator sets a strong random `HEALTH_DIAGNOSTICS_KEY` and sends it as a header (never a URL parameter). Authorized production probes coalesce and reuse a result for 60 seconds.
- Existing authentication, URLs, frontend and retrieval quality settings remain unchanged.

Optional backend settings: `MAX_ACTIVE_QUERY_PIPELINES` (2), `JINA_REQUEST_TIMEOUT_MS` (15000), `HEALTH_DIAGNOSTICS_KEY` (unset). No new setting is required to deploy.

Validation: automated offline regression tests cover memo isolation, coalescing, failure recovery, overload, cancellation, and deep diagnostics access. Actual provider latency and token savings depend on workloads; no production benchmark or additional paid calls are implied.
