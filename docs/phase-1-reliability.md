# Phase 1 — production reliability

- Generation packs ranked evidence within an estimated input budget and limits output; the exact provider tokenizer and rolling TPM are not modeled. Recent conversation history is bounded. Source indices correspond to the excerpts actually sent.
- Backend auth fails closed on database errors; ownership fields are never silently omitted. Revision writes check conversation membership and do not trust client-provided verification flags.
- Only explicit successful verification can populate the cache. Cache identity incorporates ready document IDs and versions; old cache rows are no longer served, and conversational follow-ups bypass semantic caching.
- Provider calls have bounded SDK request timeouts; NVIDIA authentication/availability failures trigger a temporary cooldown. Deep health reports NVIDIA configuration and circuit-breaker status without contacting NVIDIA.
- Backend dependencies have been updated and the production audit rechecked.

## Activate private guest mode
1. In Supabase SQL Editor run `server/supabase/migration_010_private_guest_sessions.sql`. It is additive; it does not delete existing conversations.
2. Review the ownerless document rows and approve only non-private demo files. Set `GUEST_DEMO_DOCUMENT_IDS` to their comma-separated UUIDs (empty means no guest document access).
3. Set `ENABLE_PRIVATE_GUEST_SESSIONS=true` on the backend. Redeploy.
4. Verify two browsers see separate guest conversation histories, authenticated users retain their private documents, and a guest cannot modify demo files. Old shared guest chats remain in the database but are hidden by this mode.

Use the cheap `/health` endpoint for uptime monitoring; avoid polling `/health?deep=true`, which calls dependencies. Free hosting and external provider quotas still limit uptime and availability.
