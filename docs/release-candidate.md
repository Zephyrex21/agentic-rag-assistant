# Agentic Knowledge Engine — release candidate

**Status:** historical candidate checklist; see [current release evidence](release-evidence.md) for newer CI, measured results and outstanding gates. Email delivery was subsequently observed; a fresh complete authenticated flow remains a release gate.

## Phase 19 — accessibility and practical usability
A live landing-page and workspace inspection confirmed the navigation controls and identified nested conversation actions. The selection and delete controls are now sibling buttons, with accessible labels and confirmation focus. Folder/category tabs expose selected state, upload browsing has a native button, filtering fields have labels, and workspace entry moves focus to a named main landmark when focus would otherwise fall to the document body. The visual theme and animated hero are preserved.

Keyboard smoke checklist (no model calls needed):
- Open the landing page, navigate to the workspace with Tab/Enter; verify main focus and heading.
- Navigate to a conversation row, reach its delete action independently, cancel without deleting.
- Switch Chats/Documents, verify announced state; tab to browse upload and dismiss file picker.
- At mobile widths (320, 390, 768px), verify drawer Escape, focus restoration, no sideways scrolling.
- Test light/dark themes, reduced-motion preference and browser zoom to 200%.
- Test source explorer with an existing public demo document; change no data.
The browser inspection is not a comprehensive WCAG audit or a substitute for independent users.

## Phase 20 — controlled evaluation
`cd server && npm run eval:regression` runs **226** deterministic positive and negative examples over the 45-case reference fixture; all passed in a local run. It checks missing facts, missing/invalid citations, out-of-scope documents, unsupported passages and explicit abstention. Two public fictional-corpus answers recorded on 2026-12-27 are replayed with sanitized document identifiers; both pass. No additional provider calls.

A fresh expanded live evaluation remains pending until an authenticated evaluation session is available. Use the existing guarded `npm run eval -- --live` command with an already-indexed approved reference document and at most 10 selected cases per authenticated run. Start with four distinct cases (fact-1, paraphrase-1, synthesis-1, abstain-1), no retries; stop on quota or service errors. Record case-wise sourced coverage, citation validity, abstention, elapsed time and manual semantic judgment separately. Guest evaluation now requires an explicitly supplied stable EVAL_GUEST_ID UUID; never rotate guest identities to bypass limits. Historical smoke results and synthetic checks are not an accuracy percentage.

## Phase 21 — handoff
- Review [engineering case study](engineering-case-study.md) and [previous production audit](phase-14-17-production-readiness.md).
- CI: frontend test/typecheck/lint/build and 400 KiB gzipped initial JS budget; backend regression suites, offline evaluation, dependency audit at all reported severities.
- Deployment: GitHub upstream -> Vercel; synchronized fork -> Render. Confirm live commit, health and browser headers. Roll back with the prior deployment if a regression appears.
- Recruiter demonstration: open landing page, explore the static evidence demo, then open the workspace and inspect an indexed passage. Run a real sourced question only within quota.
- Release gate still open: authenticated sign-in smoke and delivery reconfirmation; expanded live evaluation; independent accessibility/mobile review; dependency audit gate (current results in validation report). Do not claim production certification or publish a general model accuracy number.
