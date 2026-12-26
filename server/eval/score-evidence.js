const { inspectCitations } = require('../src/services/citationIntegrity');

const normalized = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim();
function contains(text, fact) {
  const needle = normalized(fact);
  if (!needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'u').test(normalized(text));
}
const textOf = (sources) => sources.map(s => s.fullText || s.text || '').join('\n');
const abstention = /(?:not (?:provided|mentioned|available|specified|stated|enough|covered|contain|include)|(?:does|do) not (?:provide|mention|contain|specify|include)|(?:no|insufficient) (?:information|data|evidence)|(?:cannot|can't) (?:determine|find|answer))/i;

function scoreEvidence(item, response, allowedDocumentIds) {
  if (!response || typeof response.answer !== 'string' || !response.answer.trim() || !Array.isArray(response.sources)) {
    throw new Error('Missing complete answer or source array');
  }
  const {answer, sources} = response;
  const facts = item.expectedKeywords || [];
  const citation = inspectCitations(answer, sources);
  const cited = citation.cited.filter(n => Number.isSafeInteger(n) && n >= 1 && n <= sources.length).map(n => sources[n - 1]);
  const coverage = (text) => facts.length ? {
    found: facts.filter(f => contains(text, f)),
    missing: facts.filter(f => !contains(text, f)),
  } : null;
  const answerCoverage = coverage(answer);
  const retrievalCoverage = coverage(textOf(sources));
  const citedCoverage = coverage(textOf(cited));
  const sourceScope = sources.every(s => allowedDocumentIds.includes(s.documentId));
  const abstentionSignal = item.shouldAbstain ? abstention.test(answer) : null;
  const passedSignals = sourceScope && !citation.issue && (item.shouldAbstain
    ? abstentionSignal
    : !!facts.length && citation.valid && !answerCoverage.missing.length && !citedCoverage.missing.length);
  return { passedSignals, sourceScope, citationValid: citation.valid, citationIssue: citation.issue, answerCoverage, retrievalCoverage, citedCoverage, abstentionSignal, verified: response.verified ?? null };
}
module.exports = { contains, scoreEvidence };
