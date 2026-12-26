const { parseIntEnv } = require('../utils/envConfig');
const { runWithQueryEmbeddingMemo } = require('../services/queryEmbeddingMemo');

// Shared across both streaming endpoints on this process. Reject overload
// before the guest counter is consumed; never queue unbounded RAG pipelines.
function createQueryAdmission(max) {
  let active = 0;
  const key = Symbol('querySlot');

  function reserve(req, res, next) {
    if (active >= max) {
      res.set('Retry-After', '5');
      return res.status(429).json({
        error: { code: 'AI_BUSY', message: 'The assistant is busy. Please try again in a few seconds.' },
      });
    }
    active++;
    const slot = { started: false, released: false };
    req[key] = slot;
    const release = () => {
      if (!slot.released) {
        slot.released = true;
        active--;
      }
    };
    slot.release = release;
    const releaseIfNotStarted = () => { if (!slot.started) release(); };
    res.once('finish', releaseIfNotStarted);
    res.once('close', releaseIfNotStarted);
    next();
  }

  function run(handler) {
    return async (req, res, next) => {
      const slot = req[key];
      if (!slot || slot.released || res.destroyed) {
        slot?.release();
        return;
      }
      slot.started = true;
      try {
        await runWithQueryEmbeddingMemo(() => handler(req, res, next));
      } catch (err) {
        next(err);
      } finally {
        // A disconnected client does not release the slot until its work
        // actually stops. This avoids admitting more work during cancellation.
        slot.release();
      }
    };
  }

  return { reserve, run };
}

const queryAdmission = createQueryAdmission(parseIntEnv('MAX_ACTIVE_QUERY_PIPELINES', 2, { min: 1, max: 20 }));
module.exports = { createQueryAdmission, queryAdmission };
