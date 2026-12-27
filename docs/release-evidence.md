# Release evidence and reproducibility

[Back to README](../README.md) · [Case study](engineering-case-study.md) · [Historical validation](validation-report.md)

## Evidence recorded on 27 December 2026

| Check | Baseline | Phase 28–29 | Source |
|---|---:|---:|---|
| Lighthouse performance | 87 | 98 | Mobile lab audit |
| Accessibility | 100 | 100 | Mobile lab audit |
| Best practices | 96 | 100 | Mobile lab audit |
| SEO | 91 | 100 | Mobile lab audit |
| Largest Contentful Paint | 2.54 s | 2.13 s | Mobile lab audit |
| Total Blocking Time | 368 ms | 1 ms | Mobile lab audit; first optimized run 0 ms |
| Initial JavaScript gzip | 122,388 bytes | 72,169 bytes | CI bundle budget (41.0% reduction) |
| Backend route/regression tests | 218 | 227 passed | CI |
| Frontend unit/component tests | 161 | 163 passed | CI |
| Browser scenarios | 6 | 6 passed | Chromium, mocked APIs |
| Dependency audit | 0 reported | 0 reported | Both lockfiles at audit time |

Sources: [baseline CI 52099077901](https://github.com/Zephyrex21/agentic-rag-assistant/actions/runs/52099077901), [optimized audit 52101857701](https://github.com/Zephyrex21/agentic-rag-assistant/actions/runs/52101857701) and [final CI 52102390102](https://github.com/Zephyrex21/agentic-rag-assistant/actions/runs/52102390102). Each optimized run produced 98/100 performance. Screenshot: [built landing page](screenshots/homepage-ci.jpg). The production rollout was deferred after the free Vercel daily deployment limit; these numbers are lab measurements, not live field metrics. No LLM call was required for the frontend audits.

## Independent provider test

Waguri Render deployment from [fork PR #33](https://github.com/wagurikaoruko013524-arch/agentic-rag-assistant/pull/33) ran a private synthetic NVIDIA inference on 27 December: HTTP 200, final answer present, reasoning present, 14,714 ms elapsed. Exactly one call was sent; no user documents or secrets were logged. The build diagnostic was subsequently switched off for future deployments, and normal backend health returned HTTP 200. This establishes connectivity/inference, not the quality of NVIDIA-generated RAG answers or production fallback activation. The production licensing safeguard was unchanged.

## Evaluation layers

| Layer | Evidence | Interpretation |
|---|---|---|
| Corpus integrity | 45 fixture cases (34 answerable, 11 abstention); 34/34 expected answer facts preserved after chunking | Test corpus integrity, not answer accuracy |
| Scorer regression | 226 deterministic positive/negative mutations plus two recorded live-response replays | Evaluator behavior |
| Lexical retrieval proxy | Complete expected-fact coverage @3 for 32/34 answerable cases | Offline local ranker, not production hybrid/vector retrieval |
| Engineering docs | Updated portfolio-docs snapshot: 8/8 top-three coverage for both rankers; lexical 4/8 and fused 3/8 at top one | Offline lexical/RRF proxy; no model calls |
| Controlled live answers | Two historical factual/abstention responses and a later Wrenfield team-plan question with a checked cited source | Small smoke sample; no accuracy percentage |

Wrenfield example: a fictional team of 15 with 6,000 monthly transactions required Ledger Pro at $89/month; the cited pricing passage supported unlimited seats and transactions. See [Phases 22–26 evidence](phase-22-26-validation.md) for dataset, caveats and observed timings.

## Reproduce without API consumption

From `server/`:

```bash
npm ci
npm run test:routes
npm run eval
npm run eval:regression
node eval/retrieval-baseline.js
node eval/engineering-documents.js
```

From `client/`:

```bash
npm ci
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Inspect the [CI workflow](../.github/workflows/ci.yml) and download the `frontend-lab-audit` artifact for the Lighthouse JSON and screenshot while retained. Provider-backed evaluation requires an already-indexed matching reference document and an authorized account/guest scope. Default live evaluation uses two questions; guest identity must remain stable. The runner stops at the first request failure.

```bash
EVAL_SERVER_URL=http://localhost:5000 EVAL_DOCUMENT_ID=your-document-id EVAL_GUEST_ID=your-stable-uuid npm run eval -- --live
```

For authenticated sessions use protected `EVAL_SESSION_TOKEN` and explicitly select bounded cases with `EVAL_CASE_IDS` / `EVAL_LIMIT`. Never commit tokens or user answer captures. Record source coverage, citation validity, abstention, first/revised answer separately and manual semantic judgment.

## Final release gates

- Production frontend deployment and fresh live Lighthouse measurement.
- Fresh end-to-end OTP sign-in and scoped document workflow, then an expanded bounded live answer benchmark.
- Independent accessibility/security and user feedback review; real-network and cold-start latency.
- Capture workspace/evidence screenshots and a 60–75 second demo recording using an authorized fictional corpus. The landing screenshot above is real; a video has not yet been recorded.
