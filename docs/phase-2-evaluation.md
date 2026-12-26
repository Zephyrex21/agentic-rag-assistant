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

Expand the existing 14-question golden set into a larger, versioned corpus with paraphrases, cross-document synthesis, negatives, distractors and adversarial prompts. Run the full suite on an authorized evaluation account or isolated local environment rather than circumventing public guest limits. Record first answer and revision separately, judge coverage, latency, failure rate and citation support. Compare retrieval variants on identical fixtures; publish measured results rather than predicted scores.

## Data reset note

Supabase's previous document records and cached answers were cleared. The old vector index still reported extra records after document deletion. They are excluded by the ready-document ownership/allowlist check, but physical orphan cleanup needs a verified Pinecone administrative operation on the dedicated RAG index. Do not delete an entire index unless its scope has been confirmed.
