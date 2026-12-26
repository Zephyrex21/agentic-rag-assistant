const { AsyncLocalStorage } = require('node:async_hooks');

const storage = new AsyncLocalStorage();
const MAX_ENTRIES = 12;

// Exact query text only, scoped to the lifetime of a single request.
// Never retain document embeddings or share results across users.
function runWithQueryEmbeddingMemo(work) {
  return storage.run(new Map(), work);
}

function memoizeQueryEmbedding(text, work) {
  const memo = storage.getStore();
  if (!memo || typeof text !== 'string') return work();
  if (memo.has(text)) return memo.get(text);
  if (memo.size >= MAX_ENTRIES) return work();
  const pending = Promise.resolve().then(work);
  memo.set(text, pending);
  pending.catch(() => {
    if (memo.get(text) === pending) memo.delete(text);
  });
  return pending;
}

module.exports = { runWithQueryEmbeddingMemo, memoizeQueryEmbedding };
