# Agentic Knowledge Engine — validation report (release hardening)

> Historical snapshot. For the newer Phase 28–29 CI/Lighthouse results and the NVIDIA private inference test, see [release evidence](release-evidence.md).

## Security and production reliability
- Mermaid 13.0.0 upgrade resolves the two prior low-severity advisories. Local registry audit after the compatible dependency changes reported 0 frontend advisories, including dev dependencies. The CI gate now fails on any reported severity on both applications. Audits are snapshots, not absolute security guarantees.
- Mermaid render input is bounded at 10,000 characters; sanitized strict-mode output, concrete theme colors and a plain-text fallback remain.
- Reciprocal rank fusion now ignores duplicate items within each individual ranked list, avoiding multiple votes for the same hit from one retriever. Test coverage uses duplicated and clean lists.
- Live evaluation rejects extra, missing, reordered or altered reference chunks before invoking the model, except the exact known fictional disclaimer prefix. The recorded seven-chunk public demo passed this check. Guest runs require an explicitly supplied stable UUID; no rotating identities, no retries.

## Provider-free reference evaluation
- 45 fixture questions: 34 answerable and 11 abstention cases.
- 226 deterministic scorer mutation checks and two historical live-response replays.
- New lexical retrieval diagnostic, run with `node server/eval/retrieval-baseline.js`:

| Method | Complete expected-fact coverage @1 | @3 |
| --- | --- | --- |
| Lexical BM25-style proxy | 27/34 | 32/34 |
| Lexical + section-heading RRF proxy | 26/34 | 32/34 |

The benchmark uses actual chunking and RRF functions with local lexical ranks. It does not exercise vector search, Postgres FTS, reranking, generation or semantic correctness. The two fusion misses at three are fact-13 and synth-7. No claim of improved fused ranking or overall RAG accuracy is made. No fresh provider calls were used.

## Real-browser regression gate
Run `cd client && npm ci && npm run build && npx playwright install chromium && npm run test:e2e`. The suite checks desktop workspace, theme persistence, deferred fetches, structural axe rules, 320/390px mobile layout and drawer focus, Mermaid SVG and failed-diagram fallback, and citation disclosure. All API responses are synthetic and writes are blocked. This tests the built frontend rather than production integrations. It is not a WCAG certification.

Verified on the code revision in PR #4: frontend 159 unit/component tests passed, backend 218 route/regression tests passed (plus standalone suites), 4 Chromium browser scenarios passed, initial JavaScript 117,935 bytes gzip, both dependency audits 0 advisories. This is an automated test report, not an independent accessibility certification.

## Remaining release gates
Brevo and authenticated live evaluation remain deferred. Independent users, comprehensive assistive-technology testing and cold-start/real-network latency remain unmeasured. See [case study](engineering-case-study.md) for truthful recruiter-facing presentation.
