# Phase 38 — Reliability and grounding

## Changes

- A cooperative deadline cancels the remaining background verification stages: no new revision, re-search or second verifier is started after cancellation is observed. An already in-flight provider call is not forcibly aborted. Timers are disposed on terminal paths; a zero timeout disables background work.
- Invalid citation groups and simple, directly contradicted numeric statements are flagged before a final answer is saved. Checks compare identical attribute phrases and units only against referenced passages. Ambiguous, absent, converted, calculated and paraphrased evidence still needs the existing model verifier. This is a contradiction detector, not a general proof of factual entailment.
- The existing citation integrity gate also applies to cache reads and writes; a polarity/order/quantity intent mismatch vetoes a semantic cache hit. More conservative cache misses can cause normal retrieval; no provider calls were added per pipeline.
- Failed or unavailable correction verification does not produce an offered correction. A known failed check is persisted against the original even if correction times out. A successfully checked suggestion is still opt-in.
- No new environment variables, migration, API provider or periodic traffic.

## Reproduction (no live API keys)

```sh
cd server
node --test test/reliabilityGrounding.test.js test/citationIntegrity.test.js test/answerCache.test.js
npm run test:routes
npm run test:cancellation
```

The new fixtures cover 14 citation/quantity cases, six cache intent pairs, and cancellation/failure lifecycle cases. These are deterministic engineering tests, not a live RAG accuracy benchmark. Real-document provider accuracy, independent adversarial testing, and uptime history remain separate release gates.
