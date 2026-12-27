// Browser cookies are ambient credentials; CORS does not prevent a request
// from reaching a handler. Bearer-only and non-browser API clients are unaffected.
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function guardCookieMutation(allowedOrigins) {
  const allowed = new Set(allowedOrigins);
  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method) || !req.cookies?.session) return next();
    const origin = req.get('Origin');
    const sameOrigin = `${req.protocol}://${req.get('Host')}`;
    const crossSite = req.get('Sec-Fetch-Site') === 'cross-site';
    if ((origin && origin !== sameOrigin && !allowed.has(origin)) || (!origin && crossSite)) {
      return res.status(403).json({ error: { code: 'UNTRUSTED_ORIGIN', message: 'This request origin is not allowed.' } });
    }
    next();
  };
}

const MAX_QUESTION_LENGTH = 8000;
const MAX_DOCUMENT_IDS = 100;
function validateQueryInput(req, res, next) {
  const { question, documentIds } = req.body || {};
  const reject = (code, message) => res.status(400).json({ error: { code, message } });
  if (typeof question !== 'string' || !question.trim()) {
    return reject('MISSING_QUESTION', 'Request body must include a non-empty "question" string.');
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return reject('QUESTION_TOO_LONG', 'Questions must be at most 8000 characters.');
  }
  // Omitted or [] keeps the existing all-documents semantics. Any malformed
  // explicit filter must fail rather than silently becoming an unrestricted query.
  if (documentIds !== undefined && (!Array.isArray(documentIds) || documentIds.length > MAX_DOCUMENT_IDS ||
      documentIds.some(id => typeof id !== 'string' || !id.length || id.length > 100 || id.trim() !== id || !/^[a-zA-Z0-9_-]+$/.test(id)))) {
    return reject('INVALID_DOCUMENT_SCOPE', 'Select up to 100 valid document IDs.');
  }
  next();
}
module.exports = { guardCookieMutation, validateQueryInput };
