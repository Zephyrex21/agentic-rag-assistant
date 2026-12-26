const { createHash, timingSafeEqual } = require('node:crypto');

function canRunDeepHealth(provided, key, production) {
  if (!key) return !production;
  if (typeof provided !== 'string') return false;
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(key), digest(provided));
}

// One provider probe at a time; even authorized refreshes share a result.
function createDeepHealthCache(check, ttlMs = 60_000, now = Date.now) {
  let result;
  let expires = 0;
  let pending;
  return async () => {
    if (pending) return pending;
    if (expires > now()) return result;
    pending = Promise.resolve().then(check).then((value) => {
      result = value;
      expires = now() + ttlMs;
      return result;
    }).finally(() => { pending = undefined; });
    return pending;
  };
}

module.exports = { canRunDeepHealth, createDeepHealthCache };
