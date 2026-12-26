// Lightweight analysis intent and evidence selection. No provider or DB calls.
const { prioritizeCoverage } = require('./evidenceCoverage');

function analysisIntent(question) {
  const q = String(question || '').trim();
  if (/\b(?:write|create|generate|prepare|produce|draft|give me)\b[^.!?]{0,70}\b(?:brief(?:ing)?|report|executive summary)\b/i.test(q)
      || /^(?:executive summary|report|briefing)\s+(?:of|on|about)\b/i.test(q)) return 'brief';
  if (/^(?:please\s+)?(?:extract|list|identify|pull out)\b[^.!?]{0,100}\b(?:facts|figures|metrics|numbers|requirements|action items)\b/i.test(q)) return 'facts';
  if (/^(?:please\s+)?(?:summari[sz]e|give\s+(?:me\s+)?(?:a\s+)?(?:summary|overview)|provide\s+(?:a\s+)?(?:summary|overview))\b/i.test(q)
      || /^(?:summary|overview)\s+of\b/i.test(q)
      || /\bwhat (?:is|are) (?:this|these|the) (?:document|documents|file|files|report|reports) about\b/i.test(q)) return 'summary';
  return null;
}

function sectionKey(chunk) {
  if (!chunk.documentId) return null;
  const section = String(chunk.section || '').trim();
  if (section && !/^(?:n\/a|unknown|untitled)$/i.test(section)) return JSON.stringify([chunk.documentId, section]);
  // Avoid treating unknown metadata as a real section; use location bands
  // only when a real chunk index exists.
  return Number.isInteger(chunk.chunkIndex) && chunk.chunkIndex >= 0
    ? JSON.stringify([chunk.documentId, Math.floor(chunk.chunkIndex / 3)]) : null;
}

function prioritizeAnalysis(chunks, question) {
  const ranked = prioritizeCoverage(chunks, question);
  if (!['summary', 'brief'].includes(analysisIntent(question))) return ranked;
  const seenDocs = new Set(), seenSections = new Set();
  const leading = [], distinct = [], rest = [];
  for (const chunk of ranked) {
    const key = sectionKey(chunk);
    if (chunk.documentId && !seenDocs.has(chunk.documentId)) {
      seenDocs.add(chunk.documentId);
      if (key) seenSections.add(key);
      leading.push(chunk);
    } else if (key && !seenSections.has(key)) {
      seenSections.add(key);
      distinct.push(chunk);
    } else rest.push(chunk);
  }
  return [...leading, ...distinct, ...rest];
}

function analysisHint(question) {
  switch (analysisIntent(question)) {
    case 'brief': return 'For this requested brief/report, give a concise executive takeaway, cited findings, and evidence gaps; include recommendations only if requested, marking them as inferences. Do not imply exhaustive review of the files.\n';
    case 'summary': return 'For this requested summary, cover the main themes represented in the retrieved excerpts, organize them by topic, and explicitly say if the available evidence is partial. Cite each substantive point; do not claim to have read the complete document.\n';
    case 'facts': return 'For this extraction request, preserve exact values, units and dates where stated, attach citations to each item, and label missing information rather than inferring it.\n';
    default: return '';
  }
}

module.exports = { analysisIntent, prioritizeAnalysis, analysisHint, sectionKey };
