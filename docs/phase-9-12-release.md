# Agentic Knowledge Engine — Phases 9–12

## Phase 9 — Evaluation and evidence validation

`npm run eval` performs a provider-free reference audit by running the production Markdown chunker on the fictional golden document. The reference set has 45 questions: 34 answerable, 11 abstention. All 34 answerable cases retained their specified reference facts across six chunks. This is a fixture integrity measurement, not a measurement of live model accuracy or retrieval ranking.

The explicit `--live` option requires an existing matching document ID, defaults to two questions, respects the guest allowance, and permits up to ten selected cases when an authorized evaluation token is available. There is no automatic ingestion, LLM judge, retry or full-suite provider fan-out. The JSON output separates expected fact coverage in retrieved passages, in cited passages and in answers, scope, citation validity, abstention signal and revision quality. Human semantic review is still necessary, especially for contradictions and unsupported claims.

## Phase 10 — Workspace usability

Mobile drawer: labelled modal navigation, Escape/Tab keyboard handling, outside-content inert state, focus return and desktop breakpoint cleanup. Chat: dynamic viewport height, safe-area spacing, mobile input sizing, jump to latest message, reduced-motion-aware autoscroll and concise screen reader status. Existing hero, branding, streaming pipeline, and URLs are unchanged.

## Phase 11 — Email delivery and security

A live Render log inspection found SendGrid HTTP 401, Resend HTTP 403 and SMTP timeout. Render free web services block common SMTP ports; new SendGrid accounts use temporary trials rather than a perpetual free plan. Brevo HTTPS is the sole email transport (no extra SDK or LLM usage). Legacy email transports and dependencies were removed. Google/GitHub OAuth remains unchanged.

1. Create a free account at https://www.brevo.com/ and activate transactional sending.
2. In Settings, configure a verified sender; authenticate a domain if available. Brevo may temporarily substitute a shared compliant sending address for free-mail senders. Delivery and eligibility depend on account approval and sender policy.
3. Under SMTP & API, create an API key. Store it directly in the Waguri Render service Environment settings. Add `BREVO_API_KEY=<secret>` and `BREVO_FROM=<verified sender email>`. Do not put the API key in the frontend, GitHub or chat.
4. Save and deploy. Request one sign-in code from the live website, check spam if needed, then complete sign-in. Confirm the provider accepted the message and the login succeeds. No provider key is created or modified by this release.

One-time-code consumption now uses conditional database deletion: only one successful verification can consume a code. Wrong attempts use compare-and-swap so concurrent guesses cannot silently overwrite attempt counts. No schema migration required. Missing Brevo credentials fail closed; only Brevo is invoked. The OTP dialog reminds users to check Spam or Junk after a successful request. Authentication still requires an actual approved provider and end-to-end delivery confirmation.

## Phase 12 — Release audit

- No additional AI provider or paid infrastructure; no changes to deployment URLs, data or environment secrets.
- Offline harness and regression tests exercise evidence coverage, source isolation, quota protection and authentication.
- Production deployment status and CI are separate from actual live semantic accuracy, inbox deliverability and external accessibility audits.
- Remaining work: explicitly configured email provider and one end-to-end OTP test, controlled live accuracy evaluation with manual evidence review, devices/accessibility audit, monitored provider quotas and confirmed cleanup of obsolete orphan vectors if necessary.

Resume-ready description (no invented accuracy or latency metrics):

> Built Agentic Knowledge Engine, a full-stack RAG workspace with tool-calling retrieval, hybrid vector/full-text search, reciprocal rank fusion, reranking, streaming cited responses and inspectable verification traces. Designed quota-conscious request memoization, concurrency admission, and a deterministic evidence-evaluation harness with 45 reference cases; deployed React/Express on Vercel and Render backed by Supabase and Pinecone.
