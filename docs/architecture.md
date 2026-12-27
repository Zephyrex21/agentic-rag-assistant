# Architecture and engineering trade-offs

[Back to README](../README.md) · [Release evidence](release-evidence.md)

## End-to-end evidence flow

| Layer | Responsibility | Cost / reliability decision |
|---|---|---|
| Ingestion | Parse uploads, chunk by structure or word windows, persist metadata, create embeddings and index vectors | Async status polling; batched embeddings, PDF timeout, exact-content duplicate detection |
| Request admission | Validate request and user/guest scope, cap active expensive streams | Avoid duplicate excessive work; never use the entire private corpus if scope is invalid |
| Semantic cache | Search verified answers within owner/document scope and ready-corpus signature | Hits skip expensive downstream work; one embedding/vector lookup remains |
| Agentic planner | Select from read-only search/list tools and deterministic calculation | Default three bounded rounds/tool calls; repeated searches suppressed; deterministic fallback |
| Hybrid retrieval | Parallel vector and Postgres full-text search, RRF, deduplication, reranking | Adaptive top-K and bounded candidates; query expansion per agent search disabled by default |
| Generation | Fit source excerpts/history into the token budget; stream answer text with citations | Groq primary; independent NVIDIA fallback only when allowed |
| Verification | Check whether answer claims are supported; offer replacement when needed | Background verification is bounded and cancellable; extra agentic research is opt-in |
| Presentation | Map citations to exact passages and render pipeline trace | No separate model call for inspection; Mermaid loaded only for diagrams |

## Provider behavior

```mermaid
flowchart LR
 A["Answer generation"] --> B["Groq primary"]
 B -->|Model retired| C["Groq backup"]
 B -->|Provider outage / quota| D["NVIDIA if enabled and permitted"]
 C -->|Failure before output| D
 B -->|Success| E["Stream answer"]
 C -->|Success| E
 D -->|Success| E
 D -->|Not available| F["Friendly error"]
```

A provider-wide Groq failure does not repeatedly try another Groq model. Once answer text is emitted, the stream is not replayed from another provider. NVIDIA is a generation fallback only: planner and utility operations remain Groq-backed, and Jina remains the single embedding provider because different embedding spaces are not interchangeable. NVIDIA uses a 25-second SDK timeout, zero automatic retries, a single in-flight fallback lease and error cooldowns. Its optional free hosted endpoint is for development/testing; the production license guard must not be bypassed.

## Evidence and correctness

- Exact indexed passages and stable source identifiers underpin citation navigation.
- Cross-document questions preserve document-specific evidence and report missing/conflicting facts instead of inventing support.
- Deterministic arithmetic derives results from existing numeric operands, not fabricated sources.
- Background verification is a second model judgment, not a proof of factual truth. A revision is a suggestion until accepted.
- The transparent lexical proxy benchmark measures fact coverage, not semantic correctness or production vector retrieval.

## Trust model

Application access and account authorization are separate. The optional shared deployment key is not a substitute for user identity. User ownership and guest isolation scope database rows, keyword search and vector queries. A public demo should enable private guest sessions and explicitly allowlist fictional public documents. Secrets are server-only. JWT sessions and OTP attempt limits are backed by tests; production mailbox delivery still needs a release smoke check.

Untrusted document text can contain prompt injection attempts. Source delimiters and explicit instructions narrow risk but do not eliminate it. Rate limits, admission caps, maximum upload/parse time and scoped retrieval limit additional risk. No independent penetration test or comprehensive WCAG certification is claimed.

## Performance and limitations

- Landing runtime defers workspace providers and API fetches until entry; the five-stage hero scene repaints only when its inputs change, with CSS motion between stages.
- The measured CI lab result is 98 Lighthouse performance; production field performance and cold-start latency remain separate.
- Free-tier provider quotas and cold starts can still prevent timely answers.
- The cache is corpus-versioned; unreachable old cache rows/vectors lack a fully automated garbage-collection process.
- Usage tracking is in-memory, not a durable billing meter; pagination exists at API level but is not fully wired to workspace lists.
- PDF extraction is bounded; exact content hashing does not deduplicate semantically equivalent re-exports. Embedding model changes require re-ingestion.
