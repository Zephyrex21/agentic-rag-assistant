# Phase 35 — security boundaries and regression validation

This release hardens existing request paths, without new model calls or dependencies.

| Boundary | Change |
| --- | --- |
| Cookie-authenticated mutations | Reject explicit untrusted browser origins before session resolution; preserve configured origins, same-origin and origin-less non-browser calls. |
| Query admission | Validate nonempty questions (maximum 8,000 characters), and explicit document filters (maximum 100 IDs, bounded strings) before reserving a pipeline or consuming guest quota. Omitted/empty arrays retain existing all-document semantics. |
| Folder ownership | Look up the destination folder using the requester's owner scope before upload or move; reject missing/foreign folders identically. Null still uncategorizes. |
| Multipart ingestion | Bound field size/count and file/part counts, retaining the existing 20 MB file cap. |
| Streaming responses | Explicit private, no-store, no-transform cache policy for both SSE endpoints. |
| Rate limiting | Test real production middleware with competing forwarded addresses, separate IPs, and unmetered health checks. |

## Validation

Local backend suite: 255 passed, 0 failed, 0 skipped, including 29 new regression tests (28 in securityBoundary and one in rateLimitProduction). Providers and DB are mocked in the new route tests; production rate limiter is exercised locally with no network integrations. No live LLM, embedding, reranking or email traffic was generated. CI should rerun the entire project against the proposed commit.

## Remaining limitations

This is targeted application hardening, not an independent penetration test. Rate limits and guest counters remain process-local; browser-stored bearer tokens still depend on XSS controls. Folder ownership checks are application-level and do not constitute a database-level multi-tenant constraint. Live provider performance and accuracy need separate, budgeted verification. No production configuration or deployment is required to review the change.
