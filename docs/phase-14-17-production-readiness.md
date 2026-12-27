# Phases 14–17 — Production readiness

## Phase 14: Dependency security

A lockfile audit identified 11 frontend advisories (2 critical, 5 high, 2 moderate, 2 low) and 3 backend advisories (1 high, 2 moderate). A compatible `npm audit fix --package-lock-only --ignore-scripts` resolved all critical, high and moderate reports. Post-fix audit: backend 0, frontend 2 low (KaTeX via Mermaid). The offered fix requires a major Mermaid upgrade, which is intentionally deferred rather than forced. CI now checks both lockfiles with `npm audit --audit-level=high`. These counts are the registry audit snapshot, not a guarantee of absence of security defects.

API responses now use no-store, nosniff, a no-referrer policy and frame protection; Vercel static responses have matching browser security headers and disallow unneeded camera/microphone/location permissions. Existing authentication, OAuth, email, CORS controls and data are unchanged.

## Phase 15: Performance

- Three list requests (documents, folders and conversations) no longer fire on the landing page; the first workspace entry activates them once. State is retained when navigating back home.
- Guest-limit and OAuth-error authentication dialogs load on demand; the workspace and Mermaid remain split.
- The Vite manifest powers a CI budget of 400 KiB gzip for statically imported JavaScript, excluding dynamically loaded chunks and CSS. This is a regression guard, not a Lighthouse score or a simulated network measurement.

## Phase 16: Evaluation

Provider-free corpus integrity: **45 cases**, comprising **34 answerable** and **11 abstention** cases; all 34 answerable reference cases retain all expected facts after the production chunker (6 reference chunks). This does not test ranking or model accuracy.

Live production baseline (2026-12-27, Phase 13 backend; same retrieval/generation code as this release): verified the seven publicly allowlisted indexed passages against the fictional golden document, including its extra disclaimer. Exactly two sequential guest queries, no retries, ingestion or judge-model calls:

| Case | Observed answer | Evidence signals | Full response duration |
| --- | --- | --- | --- |
| fact-4 | Team costs $34/month | Expected fact present in answer and cited source; scope and citation validation passed; verification returned true | 11.19s |
| abstain-4 | Sources do not contain annual profit | Correct abstention, no invented amount; scope/citation checks passed; no verification result | 9.26s |

Both responses were inspected against the indexed demo passages. 2/2 selected smoke cases passed. Durations include complete streamed responses and network time; they are neither first-token latency nor representative performance statistics. No general accuracy percentage is claimed.

Reproduce on an already indexed reference (no upload or retries):

```bash
cd server
npm run eval
EVAL_SERVER_URL=https://waguri-agentic-rag-api.onrender.com EVAL_DOCUMENT_ID=YOUR_APPROVED_REFERENCE_ID EVAL_GUEST_ID=YOUR_STABLE_UUID EVAL_LIMIT=2 EVAL_CASE_IDS=fact-4,abstain-4 npm run eval -- --live
```

Live evaluation now checks actual indexed text against the complete reference before requesting any answer. Guests are limited to two cases per invocation; a stable EVAL_GUEST_ID is now required for guest evaluation to preserve caller identity. A supplied authenticated evaluation session permits at most ten selected cases. Never rotate guest IDs to evade quotas. The scorer reports deterministic signals, not independent semantic faithfulness.

## Phase 17: Resume presentation

See [engineering case study](engineering-case-study.md). Remaining caveats: two low-severity dependency advisories, larger controlled live evaluation, real-world performance/accessibility measurement, and Brevo email delivery validation.
