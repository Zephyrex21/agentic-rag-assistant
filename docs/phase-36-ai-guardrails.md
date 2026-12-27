# Phase 36 — AI guardrails and prompt security

## Existing protections
Document passages and tool results were already described as untrusted data; tool calls were bounded and scoped to authorized documents. Citations, evidence coverage and background verification addressed grounding. Answer generation, however, placed application instructions and data in a user-role prompt; there was no dedicated content-safety gate.

## Changes
- High-confidence local request screening on both streaming API routes before guest quota and retrieval, with defense in depth inside RAG.
- Separate system-role safety policy in Groq and NVIDIA generation, agentic planning, rewrite, expansion, reranking and verification. Policy covers prompt disclosure, explicit sexual content, sexualization of minors and harmful actionable requests; neutral educational and prevention content remains permitted.
- Detect known internal prompt fragments and selected credential formats in accumulated output; retain a 256-character suffix during streaming so split chunks do not defeat fixed-fragment detection. Refuse detected unsafe outputs, including old cache hits and generated revisions; reject known unsafe client-supplied revision text.
- Reject suspicious generated search/rewrite/expansion text before retrieval or trace exposure; suppress detected verifier-message leaks. Unknown tool identifiers are no longer echoed.
- Include policy overhead in generation and relevant utility token budgets. No new dependencies or provider calls. Additional prompt tokens and bounded streaming holdback are trade-offs.

## Validation
Local backend suite: 286 passed, 0 failed, 0 skipped; 31 new tests. Tests include both API paths, quota preservation, normal questions, Unicode normalization, cache poisoning, split-stream leakage, provider system roles, tool query safety, and rejected revision output. Existing prompt/planner/agent-loop scripts also passed. Tests introduced in this phase use synthetic fixtures and mocks; no live model calls are necessary for these checks.

## Limits
This is layered, deterministic defense-in-depth, not comprehensive semantic moderation or a guarantee against multilingual, encoded, paraphrased, or multi-turn jailbreaks. Known-pattern output filtering cannot guarantee all harmful prose is recognized; previously released safe-looking text cannot be retracted from a network client. Short answers may be buffered fully. Uploaded source previews remain accessible to authorized users as before. Static prompt templates are public in this open-source repository: do not store secrets, credentials or private configuration in prompts. Background factual verification can still identify an error after initial streaming, and has limited live accuracy evidence.

Recommended next step: a small budgeted adversarial live evaluation for both providers, followed by an optional dedicated moderation model only if the risk and free-tier budget warrant it. Do not claim production moderation certification without independent testing.
