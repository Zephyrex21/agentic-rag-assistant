# Phase 7 — Efficient document analysis

This update is deliberately designed for the existing free-tier deployment. No new service, background job, embedding model, scheduled work, per-document summarization pipeline, database migration, or model request was added.

## User-facing features
- Guided summary, fact extraction, comparison, and evidence brief prompts in the existing chat workspace. Each is an ordinary user-initiated chat request (not an automatic batch).
- Deterministic analysis-intent detection. Summary and brief requests prioritize distinct retrieved documents and sections (or chunk-index bands where headings are absent), keeping candidate and generation limits unchanged.
- The existing answer call receives a small task-specific instruction to cite findings, preserve exact numbers/units, state evidence gaps, and avoid implying exhaustive document review.
- Bounded history retains the latest user question even when it is followed by a long assistant answer, improving follow-up context without raising the history token budget.
- Developer inspector shows the number of actual search variants for each search tool step.

## Request efficiency

The agent already produces focused search queries. Previously each search could call the expansion model and run the original plus two alternate hybrid searches. With the default configuration, each agent search now skips the secondary expansion and runs just one hybrid search. At the existing cap of three search tools, this changes up to nine hybrid-search variants to three; it also avoids up to three expansion-model requests. These are structural estimates, not measured provider quota or latency. Reranking, answer generation, verification, fallback, and cache behavior remain in place.

Fixed-pipeline query expansion remains configured as before (identical normalized variants are now discarded). The optional ENABLE_AGENTIC_QUERY_EXPANSION=true restores secondary expansion if deliberately needed; leave it off for limited quotas. No increase in the existing planner, input, output or reranking budgets.

## Safety and limitations
Existing authorization, document scoping, guest limits and authentication are unchanged. Summaries and reports use only retrieved evidence, not a guaranteed exhaustive read of all documents. Model behavior, recall, response time, provider rate limits and free-tier availability still require live evaluation; fewer searches may trade some recall for speed and quota savings.

Regression tests cover intent, ordering, source numbers, input budgets, follow-up history and one actual mocked embedding call per agent search with zero expansion calls.
