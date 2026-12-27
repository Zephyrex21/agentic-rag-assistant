require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');

const documentsRouter = require('./routes/documents');
const queryRouter = require('./routes/query');
const conversationsRouter = require('./routes/conversations');
const foldersRouter = require('./routes/folders');
const usageRouter = require('./routes/usage');
const { router: authRouter } = require('./routes/auth');
const oauthRouter = require('./routes/oauth');
const logger = require('./utils/logger');
const { KNOWN_PROBLEMATIC_MODELS } = require('./services/modelFallback');
const healthCheck = require('./services/healthCheck');
const { canRunDeepHealth, createDeepHealthCache } = require('./services/deepHealthPolicy');
const cachedDeepHealth = createDeepHealthCache(() => healthCheck.checkDeepHealth());
const { guardCookieMutation } = require('./middleware/requestSecurity');
const { requireAppAccessKey } = require('./middleware/auth');
const { attachUser } = require('./middleware/userAuth');
const { attachGuestId } = require('./middleware/guestQueryLimit');
const { generalLimiter, expensiveLimiter } = require('./middleware/rateLimit');
const { describeError } = require('./utils/userFacingError');

// Uploads still land on local disk temporarily during processing (deleted after
// ingestion completes). Document/conversation metadata now lives in Supabase
// (Phase 3) instead of the local data/documents.json used in Phase 1/2.
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  // Account, OTP, query and evidence responses must never enter shared caches.
  res.set('Cache-Control', 'private, no-store');
  next();
});

// Render (like Vercel, Heroku, etc.) puts every request through a reverse
// proxy, which sets X-Forwarded-For to the real client IP. Without this,
// Express's own req.ip falls back to the proxy's own IP for EVERY request
// - meaning express-rate-limit (see middleware/rateLimit.js) would key its
// per-IP buckets on that one shared proxy address instead of actual
// visitors, either rate-limiting all users as if they were one person or
// (depending on the version) refusing to start key generation at all,
// which is exactly the ERR_ERL_UNEXPECTED_X_FORWARDED_FOR warning this
// fixes. `1` trusts exactly one hop in front of Express - Render's own
// edge proxy - not an arbitrary chain of proxies an attacker could spoof
// by setting their own X-Forwarded-For.
app.set('trust proxy', 1);

// ALLOWED_ORIGIN is optional - unset (the default) allows all origins,
// which is fine for local dev and for a same-origin production deploy
// (frontend/backend behind one domain). Set it explicitly (comma-separated
// for more than one) if the frontend is deployed to a separate domain and
// you want to lock CORS down to just those origins instead of "*". This is
// defense-in-depth, layered on top of the APP_ACCESS_KEY auth below (see
// middleware/auth.js) - CORS alone was never real access control even when
// this was the only knob available, since it only affects browser
// requests, not direct API calls.
const allowedOrigins = (process.env.ALLOWED_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins, credentials: true } : undefined));
// credentials: true only applies when ALLOWED_ORIGIN is set to specific
// origin(s) - browsers refuse to send/read cookies cross-origin against a
// wildcard (*) Access-Control-Allow-Origin regardless of this setting, so
// user-account sessions (an httpOnly cookie, see routes/auth.js) only work
// cross-origin once a real ALLOWED_ORIGIN is configured. Same-origin and
// locally-proxied setups (client/vite.config.ts's dev proxy) are
// unaffected either way - the browser never applies that restriction to
// same-origin requests.
if (allowedOrigins.length === 0 && process.env.NODE_ENV === 'production') {
  console.warn(
    '[app] ALLOWED_ORIGIN is not set in a production environment - accepting cross-origin requests from any site. ' +
      'Set ALLOWED_ORIGIN (comma-separated for multiple origins) to your deployed frontend URL(s).'
  );
}
app.use(express.json());
app.use(cookieParser());
app.use('/api', guardCookieMutation(allowedOrigins));

// Rate limiting - applied to every /api/* route (see middleware/rateLimit.js
// for why /health is deliberately excluded: it's a cheap, no-side-effect
// status check hosting platforms and uptime monitors poll frequently, and
// limiting it buys no real protection). The expensive limiter is layered
// on top of the general one for the specific routes that spend real
// Groq/Jina/Pinecone quota per request.
app.use('/api', generalLimiter);

// Mounted BEFORE requireAppAccessKey below - deliberately, not an
// oversight. Both routes in oauth.js are reached via a real top-level
// browser navigation (clicking a link/window.location.href), never a
// fetch() call - and a navigation cannot attach the custom
// X-App-Access-Key header every other request in this app sends (see
// middleware/auth.js). There is no navigation-compatible way to satisfy
// that gate at all (a query-string key would work but leaks into browser
// history/referrers/access logs for comparatively little benefit here).
// The accepted risk is narrow: skipping this gate lets an uninvited
// visitor start and complete an OAuth sign-in on a key-protected
// deployment, ending up with a legitimately-authenticated account for
// themselves - but every actual API route that spends quota or touches
// data (documents/query/conversations/etc.) is still fully gated below,
// so that account is otherwise useless to them without the access key.
app.use('/api/auth/oauth', oauthRouter);

// APP_ACCESS_KEY is optional - unset (the default) skips this entirely,
// same opt-in pattern as ALLOWED_ORIGIN above and every pipeline toggle in
// this codebase. Set it before any public deployment; see
// middleware/auth.js for the full rationale. Deliberately applied to
// /api/* only, after express.json() but before the routers - /health stays
// open so uptime checks and hosting platforms can poll it without a key.
app.use('/api', requireAppAccessKey);

// Attaches req.user (or null for a guest) to every /api/* request from
// here on - see middleware/userAuth.js. Placed after requireAppAccessKey
// so a request that fails the site-wide key check never pays for the
// extra DB lookup this does.
app.use('/api', attachUser);

// Reads the client-supplied X-Guest-Id header for any request that isn't
// already signed in - see middleware/guestQueryLimit.js (a header, NOT a
// cookie - cross-site cookies are unreliable for this app's typical
// separate-domain deployment). Placed right after attachUser so req.user
// is already resolved (a signed-in request skips this entirely) and
// before any route that might want to read req.guestId (currently just
// GET /api/auth/me, for reporting remaining free questions without
// consuming one).
app.use('/api', attachGuestId);

// Defense in depth: if any route handler ever has an unwrapped async call that
// throws (like the upload bug this caught during testing), log it loudly instead
// of silently crashing the whole server and taking down every other request.
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection] This should have been caught in a route handler:', reason);
});

app.get('/health', async (req, res) => {
  const configuredModels = {
    GENERATION_MODEL: process.env.GENERATION_MODEL || 'openai/gpt-oss-20b',
    GENERATION_MODEL_FALLBACK: process.env.GENERATION_MODEL_FALLBACK || 'openai/gpt-oss-120b',
    UTILITY_MODEL: process.env.UTILITY_MODEL || 'openai/gpt-oss-20b',
    UTILITY_MODEL_FALLBACK: process.env.UTILITY_MODEL_FALLBACK || 'openai/gpt-oss-120b',
    AGENTIC_PLANNER_MODEL: process.env.AGENTIC_PLANNER_MODEL || process.env.UTILITY_MODEL || 'openai/gpt-oss-20b',
    AGENTIC_PLANNER_MODEL_FALLBACK:
      process.env.AGENTIC_PLANNER_MODEL_FALLBACK || process.env.UTILITY_MODEL_FALLBACK || 'openai/gpt-oss-120b',
  };
  const modelWarnings = Object.entries(configuredModels)
    .filter(([, model]) => KNOWN_PROBLEMATIC_MODELS.includes(model))
    .map(([envVar, model]) => `${envVar}=${model} has been decommissioned by Groq - consider updating`);

  const body = {
    status: 'ok',
    phase: 'Phase 8 - Agentic Retrieval (Groq tool calling)',
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    jinaConfigured: Boolean(process.env.JINA_API_KEY),
    pineconeConfigured: Boolean(process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX_NAME),
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    pipeline: {
      agenticMode: process.env.ENABLE_AGENTIC_MODE !== 'false',
      agenticResearchOnRevision: process.env.ENABLE_AGENTIC_RESEARCH_ON_REVISION === 'true',
      agenticQueryExpansion: process.env.ENABLE_AGENTIC_QUERY_EXPANSION === 'true',
      queryRewrite: process.env.ENABLE_QUERY_REWRITE !== 'false',
      queryExpansion: process.env.ENABLE_QUERY_EXPANSION !== 'false',
      hybridSearch: process.env.ENABLE_HYBRID_SEARCH !== 'false',
      reranking: process.env.ENABLE_RERANKING !== 'false',
      deduplication: process.env.ENABLE_DEDUPLICATION !== 'false',
      adaptiveTopK: process.env.ENABLE_ADAPTIVE_TOPK !== 'false',
      selfVerification: process.env.ENABLE_SELF_VERIFICATION !== 'false',
      formatHints: process.env.ENABLE_FORMAT_HINTS !== 'false',
      pipelineTrace: process.env.ENABLE_PIPELINE_TRACE !== 'false',
    },
    ...(modelWarnings.length > 0 ? { modelWarnings } : {}),
  };

  // The default response above stays exactly as fast and side-effect-free
  // as it always was - hosting platforms/uptime monitors polling /health
  // every few seconds should never trigger a live call to every provider.
  // ?deep=true is an explicit opt-in for someone actually debugging a
  // "configured but not working" situation, where env-var presence alone
  // isn't enough to tell what's wrong.
  if (req.query.deep === 'true') {
    res.set('Cache-Control', 'no-store');
    const production = process.env.NODE_ENV === 'production';
    if (!canRunDeepHealth(req.get('X-Health-Diagnostics-Key'), process.env.HEALTH_DIAGNOSTICS_KEY, production)) {
      return res.status(403).json({ error: { code: 'DIAGNOSTICS_FORBIDDEN', message: 'Deep diagnostics are restricted.' } });
    }
    try {
      body.deepChecks = await (production ? cachedDeepHealth() : healthCheck.checkDeepHealth());
    } catch (err) {
      // checkDeepHealth is designed to never throw (every individual
      // check is already wrapped) - this is defense-in-depth only, so a
      // regression there degrades to "deep checks unavailable" instead of
      // taking down the whole /health response.
      console.error('[app] checkDeepHealth failed unexpectedly:', err.message);
      body.deepChecks = { error: 'Deep health check failed unexpectedly - see server logs.' };
    }
  }

  res.json(body);
});

// The expensive limiter sits in front of entire documents/query/conversations
// routers rather than cherry-picking individual endpoints inside each one -
// every route in documents.js touches upload/ingestion-adjacent work, and
// every route in query.js/conversations.js can trigger a full LLM pipeline
// run, so router-level is both simpler and doesn't risk missing a new route
// added later. folders.js is plain CRUD against Supabase only, no LLM/embedding
// calls, so it stays under the general limiter alone.
app.use('/api/documents', expensiveLimiter, documentsRouter);
app.use('/api/query', expensiveLimiter, queryRouter);
app.use('/api/conversations', expensiveLimiter, conversationsRouter);
app.use('/api/folders', foldersRouter);
app.use('/api/usage', usageRouter);
// Signup/login share the expensive limiter (not a dedicated one) - both
// are lightweight compared to an LLM call, but login specifically needs
// real protection against brute-forcing a password, and this limiter is
// already tuned to a reasonable "real person, occasional retries" rate.
app.use('/api/auth', expensiveLimiter, authRouter);

// Centralized fallback error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error reached the top-level error handler', {
    method: req.method,
    path: req.path,
    message: err.message,
    stack: err.stack,
  });
  // The full error is logged above; the browser only gets a safe message.
  // allowExposed: errors the framework itself marks safe to show (e.g. a
  // malformed-JSON request body) keep their own message and 4xx status.
  const friendly = describeError(err, { allowExposed: true });
  res.status(friendly.status).json({ error: { code: friendly.code, message: friendly.message } });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route: ${req.method} ${req.path}` } });
});

// Deliberately just builds and exports the app - no app.listen() here.
// That lives in server.js instead, so route tests (server/test/) can
// require this file and mount it in supertest without accidentally
// starting a real server on a real port every time a test file loads.
module.exports = app;
