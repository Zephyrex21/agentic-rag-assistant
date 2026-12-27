# Phases 22–26 — validation and release evidence

## 22 — Bounded live benchmark

One fresh production guest question on the approved fictional Wrenfield Ledger demo: a 15-person team requires 6,000 transactions/month. The answer selected Ledger Pro at $89/month and cited pricing passage 3, which explicitly lists unlimited seats and transactions. Starter and Team cannot satisfy both requirements. Manual source check passed; background verifier completion was not observed. No retries or additional guest identities. The observed agent trace showed 3.7 s planning (including a 2.5 s search), 0 ms merge and 642 ms generation; its reported 0 ms total was incorrect. The streaming done event now records elapsed time before background verification; a mocked timing regression prevents recurrence. Prior saved traces are not rewritten.

This is one fresh live question, not an accuracy percentage. For further evaluation use an authorized account and the existing golden harness, one question at a time; stop at quota/provider failures. Track factual completeness, citation support, abstention, errors and latency separately.

## 23 — Existing engineering documents

Run `node server/eval/engineering-documents.js`. This exercises production Markdown chunking and the local lexical/RRF proxy against the project README, engineering case study and validation report. At the pre-change reference snapshot, 8/8 cases had complete expected keyword coverage at top 3 for both rankers; at top 1, lexical 4/8 and fused 2/8. This is offline evidence coverage, not generated-answer accuracy or production vector retrieval. No new document uploads or provider calls.

## 24 — Security and reliability

Expired/deleted account sessions cannot authorize non-auth mutations; auth recovery remains available and guest reads remain scoped. Tests cover OTP single-use and attempt caps, private guest conversation scopes, public demo document allowlist, and independent provider fallback. A Groq rate-limit or network failure skips another Groq streaming attempt; model retirement can still use the model backup; no retry after partial answer text. No production authentication or DB configuration is changed. A complete independent penetration test is not claimed.

## 25 — Measurements

Baseline CI run 52099077901: 218 backend route/regression tests, 161 frontend tests, 6 real Chromium scenarios (mocked APIs), 122,388 bytes initial JavaScript gzip and zero reported dependency advisories. The added Lighthouse lab audit records performance, accessibility, best practices and SEO on the built landing page, plus a real screenshot, without requesting a generated answer. Lab scores are not field measurements, and the audit is informational. Real network/cold-start latency and independent accessibility testing remain separate.

## 26 — Portfolio evidence and recording plan

Use the CI artifact `frontend-lab-audit` for the real landing screenshot; add a workspace and evidence screenshot from the fictional public demo (no email, API key, private files or real user history). A 60–75 second screen recording:
1. 0–12 s: open the landing page, show capability cards and theme.
2. 12–24 s: open workspace, choose the Wrenfield demo document.
3. 24–42 s: show a previously recorded cited answer or submit one approved question within quota.
4. 42–58 s: open the exact supporting passage and pipeline trace, explaining retrieval and verification.
5. 58–75 s: show repository, tests and limitations. Never advertise an unmeasured accuracy number.

The video is a recording plan, not an already recorded video. Keep the existing public URLs and use the case study for truthful resume claims.
