# Phase 2 — Grounded retrieval evaluation

The public demo corpus is fictional Wrenfield Ledger product data. It does not contain personal or third-party material.

## Quick live smoke

```sh
cd server
EVAL_SERVER_URL=https://waguri-agentic-rag-api.onrender.com node eval/demo-baseline.js
```

Requires the demo file to be ready and allowlisted. Uses a single guest session and two requests, respecting the default quota. The script checks known facts, retrieval keyword coverage, citation indices, source document scope and abstention signals. Abstention and keyword matching are heuristic checks; they do not establish semantic faithfulness. Errors are not scored as correct.

Initial manual smoke on 2026-12-26: Team plan $34/month and 10 seats, one cited source, verified (12.4 seconds); unknown revenue correctly declined (7.6 seconds). Two examples are not a benchmark.

## Next evaluation work

The golden set has been expanded from 14 to 45 cases. Continue expanding into a larger, versioned multi-document corpus with paraphrases, cross-document synthesis, negatives, distractors and adversarial prompts. Run the full suite on an authorized evaluation account or isolated local environment rather than circumventing public guest limits. Record first answer and revision separately, judge coverage, latency, failure rate and citation support. Compare retrieval variants on identical fixtures; publish measured results rather than predicted scores.

## Data reset note

Supabase's previous document records and cached answers were cleared. The old vector index still reported extra records after document deletion. They are excluded by the ready-document ownership/allowlist check, but physical orphan cleanup needs a verified Pinecone administrative operation on the dedicated RAG index. Do not delete an entire index unless its scope has been confirmed.

Streaming UX regression: production transport was measured delivering 510+ SSE events in roughly 0.6 s after retrieval. The client now displays genuine incoming deltas at a readable cadence, drains before the done event, and keeps verification ordered. This is presentation pacing; upstream retrieval still takes time.
