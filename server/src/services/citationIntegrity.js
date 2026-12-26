// A whole citation group. Accepts the shapes the generation prompt asks for -
// "(Source 1)" and "(Source 1, Source 3)" - plus variants models produce
// anyway: "(Sources 1, 2)", "(Sources 1 and 2)", "(Sources 1-3)" (also with an
// en/em dash or "to"). Before this, "(Sources 1-3)" matched nothing, so those
// sources were never counted as cited (and the client never made badges).
// NOTE: client/src/lib/citations.ts keeps its own copy of this pattern.
const CITATION_GROUP_RE = /\(Sources?\s+\d+(?:\s*(?:,|&|and|-|\u2013|\u2014|to)\s*(?:Sources?\s+)?\d+)*\)/i;

// A range like 1-3 expands to 1,2,3. Capped so a malformed "(Sources 1-999)"
// can never flood the result with hundreds of numbers.
const MAX_CITATION_RANGE = 12;

/** Turns one matched citation group into the source numbers it names. */
function expandCitationGroup(group) {
  const numbers = [];
  const re = /(\d+)(?:\s*(?:-|\u2013|\u2014|\bto\b)\s*(?:Sources?\s+)?(\d+))?/gi;
  let m;
  // eslint-disable-next-line no-cond-assign
  while ((m = re.exec(group)) !== null) {
    const start = parseInt(m[1], 10);
    if (m[2] === undefined) {
      numbers.push(start);
      continue;
    }
    const end = parseInt(m[2], 10);
    if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && end >= start && end - start < MAX_CITATION_RANGE) {
      for (let offset = 0; offset <= end - start; offset++) numbers.push(start + offset);
    } else {
      numbers.push(start, end);
    }
  }
  return numbers;
}

function extractCitedSourceNumbers(answerText) {
  const cited = new Set();
  const groupRegex = new RegExp(CITATION_GROUP_RE.source, 'gi');
  let groupMatch;
  // eslint-disable-next-line no-cond-assign
  while ((groupMatch = groupRegex.exec(String(answerText ?? ''))) !== null) {
    for (const n of expandCitationGroup(groupMatch[0])) cited.add(n);
  }
  return cited;
}

// Structural coverage is a necessary condition, not proof that a claim
// is supported by a passage. Use the same parser as the answer renderer's
// server-side citation flags, so verification and cache share its contract.
function inspectCitations(answer, sources) {
  const cited = [...extractCitedSourceNumbers(answer)];
  const count = Array.isArray(sources) ? sources.length : 0;
  const invalid = cited.filter(n => !Number.isSafeInteger(n) || n < 1 || n > count);
  const malformedRange = [...String(answer ?? '').matchAll(new RegExp(CITATION_GROUP_RE.source, 'gi'))]
    .some(([group]) => [...group.matchAll(/(\d+)\s*(?:-|\u2013|\u2014|\bto\b)\s*(?:Sources?\s+)?(\d+)/gi)]
      .some(([, first, last]) => Number(last) < Number(first) || Number(last) - Number(first) >= MAX_CITATION_RANGE));
  const issue = invalid.length
    ? 'The answer references unavailable citation numbers: ' + invalid.join(', ') + '. Cite only supplied sources.'
    : malformedRange ? 'The answer contains a malformed citation range. Use explicit valid source numbers.' : null;
  return { cited, invalid, valid: cited.length > 0 && !issue, issue };
}

module.exports = { extractCitedSourceNumbers, expandCitationGroup, inspectCitations };
