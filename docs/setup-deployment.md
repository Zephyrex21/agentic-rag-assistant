# Setup and deployment

[Back to README](../README.md) · [API reference](api-reference.md)

## Prerequisites

Use Node.js 22 or later for the full monorepo, npm, Git, and accounts for Groq, Jina AI, Pinecone and Supabase. Brevo is needed for email OTP delivery; Google/GitHub OAuth and NVIDIA are optional. Provider free-tier limits and terms change.

## Database and local development

1. In a fresh Supabase project, execute [schema.sql](../server/supabase/schema.sql), then every `migration_*.sql` in [server/supabase](../server/supabase) in ascending numeric order, including authentication, answer cache and private guest sessions. Apply each once; back up existing projects and only run unapplied migrations.
2. Create a Pinecone cosine index with 768 dimensions, matching the default Jina embedding configuration.
3. Copy [server/.env.example](../server/.env.example) to `server/.env` (PowerShell: `Copy-Item .env.example .env` from server). Populate required server-side secrets. Do not commit this file.
4. Run the backend with `cd server && npm ci && npm start` (default port 5000).
5. In another terminal, run `cd client && npm ci && npm run dev`. Vite proxies local API requests.

## Configuration checklist

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Generation, planner and utility tasks |
| `JINA_API_KEY` | Embeddings |
| `PINECONE_API_KEY`, `PINECONE_INDEX_NAME` | Vector index |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Server-side persistence; never expose service-role key |
| `JWT_SECRET` | Strong, stable session-signing secret |
| `BREVO_API_KEY`, `BREVO_FROM` | HTTPS transactional email with verified sender |
| `FRONTEND_URL`, `BACKEND_URL`, `ALLOWED_ORIGIN` | Deployment origins and authentication redirects |
| `ENABLE_PRIVATE_GUEST_SESSIONS`, `GUEST_DEMO_DOCUMENT_IDS` | Isolated guests and explicit public demo allowlist |
| `APP_ACCESS_KEY` | Optional additional deployment-wide access gate |
| `HEALTH_DIAGNOSTICS_KEY` | Optional protected deep-health access |
| `NVIDIA_API_KEY`, `NVIDIA_FALLBACK_ENABLED`, `NVIDIA_FALLBACK_MODEL` | Optional private-testing fallback; defaults disabled |
| `NVIDIA_FALLBACK_LICENSED` | Explicit production authorization only when appropriately licensed |

The complete defaults, tuning knobs, model choices and OAuth configuration are in [the example environment](../server/.env.example). Do not set production flags to bypass provider terms. Use a dev environment for free NVIDIA prototype evaluation.

## Hosting

| Component | Platform | Root / commands |
|---|---|---|
| Backend | Render | `server`; build `npm ci`; start `npm start`; health path `/health` |
| Frontend | Vercel | `client`; build `npm run build`; output `dist` |

Set the client build-time `VITE_API_BASE_URL` to the backend origin when deployed separately. Match CORS to your actual frontend origin and set the backend/frontend URLs for auth. Preserve a stable JWT secret across redeployments. Set private guest mode for a public demo; do not allowlist private documents. Configure Brevo with a verified sender; check delivery and spam-folder guidance. Do not use free-tier monitoring to imply guaranteed uptime.

## Release checklist

- Review and merge tested code into the canonical main repo; synchronize the deployment fork.
- Check exact Git commit, build status and live backend `/health` response; the normal check does not consume provider quota.
- Deploy the frontend after hosting limits permit; validate desktop/mobile, theme, guest demo, OTP sign-in and one authorized cited query.
- Confirm the live browser build with a Lighthouse run; lab scores are not field data.
- Run expanded evaluation within approved quota, recording limitations. Use previous deployment rollback if release fails; database mutations are not rolled back automatically.
- Never change plan/billing, expose credentials or disable primary providers merely to force a fallback.
