// In-memory coverage policy; never searches for or grants access to documents.
const COMPARISON = /\b(?:compar(?:e|es|ing|ison)|contrast|differences?|similarities|versus|vs\.?|disagree(?:ment)?|conflict(?:s|ing)?|reconcile|contradict(?:ion|s|ory)?|(?:across|between|both|all)\s+(?:the\s+)?(?:documents|files|reports|sources)|synthesi[sz](?:e|is))\b/i;
const isCrossDocument = question => COMPARISON.test(String(question || ''));
const documentCount = chunks => new Set(chunks.map(c => c.documentId).filter(Boolean)).size;

// Keep the highest-ranked passage per known document before filling spare
// slots in original relevance order. Unknown document IDs are not grouped.
function prioritizeCoverage(chunks, question) {
  if (!isCrossDocument(question) || documentCount(chunks) < 2) return chunks;
  const seen = new Set();
  const first = [], rest = [];
  for (const chunk of chunks) {
    if (chunk.documentId && !seen.has(chunk.documentId)) {
      seen.add(chunk.documentId);
      first.push(chunk);
    } else rest.push(chunk);
  }
  return [...first, ...rest];
}
module.exports = { isCrossDocument, documentCount, prioritizeCoverage };
