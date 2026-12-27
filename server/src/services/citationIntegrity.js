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

// Deliberately narrow numeric check: compare complete, direct subject/value
// statements (e.g. "The refund period is 30 days.") against the cited
// passages only. Do not infer arithmetic, conversions, inequalities or
// paraphrases; those remain the model verifier's responsibility.
const DIRECT_QUANTITY = /^(?:the )?([a-z][a-z -]{2,70}?) (?:is|was|are|were) (\d+(?:\.\d+)?) (%|percent|days?|hours?|minutes?|seconds?|weeks?|months?|years?)$/i;

function quantities(text) {
  return String(text ?? '').replace(/(\d)%/g, '$1 %')
    .split(/(?<!\d)\.(?=\s|$)|(?<=\d)\.(?=\s|$)|[!?\n]/)
    .map(sentence => sentence.trim().replace(/^[-*]\s+/, '').replace(/\s+/g, ' '))
    .map(sentence => DIRECT_QUANTITY.exec(sentence))
    .filter(Boolean)
    .map(([, subject, value, unit]) => ({
      subject: subject.toLowerCase(),
      value: Number(value),
      unit: /^(%|percent)$/i.test(unit) ? '%' : unit.toLowerCase().replace(/s$/, ''),
    }));
}

function inspectDirectQuantities(answer, sources) {
  // Only check a complete claim immediately followed by its citation group.
  // Multiple/ambiguous values for the same attribute are not a contradiction.
  const groups = new RegExp(CITATION_GROUP_RE.source, 'gi');
  let start = 0;
  for (const match of String(answer ?? '').matchAll(groups)) {
    const claimText = answer.slice(start, match.index).trim().replace(/^[.!?]\s*/, '');
    start = match.index + match[0].length;
    const lastSentence = claimText.split(/\.(?=\s|$)|[!?\n]/).at(-1);
    const claims = quantities(lastSentence);
    const numbers = expandCitationGroup(match[0]);
    const evidence = numbers.flatMap(n => quantities(sources[n - 1]?.fullText ?? sources[n - 1]?.text));
    for (const claim of claims) {
      const values = new Set(evidence.filter(e => e.subject === claim.subject && e.unit === claim.unit).map(e => e.value));
      if (values.size === 1 && !values.has(claim.value)) {
        return 'A directly stated numeric claim conflicts with its cited passage. Check the value and citation.';
      }
    }
  }
  return null;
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
    : malformedRange ? 'The answer contains a malformed citation range. Use explicit valid source numbers.' : inspectDirectQuantities(answer, Array.isArray(sources) ? sources : []);
  return { cited, invalid, valid: cited.length > 0 && !issue, issue };
}

module.exports = { extractCitedSourceNumbers, expandCitationGroup, inspectCitations };
