// Conservative estimate, not a provider tokenizer. Budget input separately
// from completion tokens and retain the highest-ranked evidence first.
const { parseIntEnv } = require('../utils/envConfig');
const INPUT_BUDGET = parseIntEnv('LLM_INPUT_TOKEN_BUDGET', 4800, { min: 1800, max: 100000 });
const OUTPUT_BUDGET = parseIntEnv('LLM_OUTPUT_TOKEN_BUDGET', 1200, { min: 256, max: 4000 });
function estimateTokens(text) {
  return Math.ceil(Buffer.byteLength(String(text ?? ''), 'utf8') / 3);
}
function fitHistoryEntry(entry, budget, keepStart = false) {
  if (budget <= 8) return null;
  const chars = Array.from(String(entry.content ?? ''));
  while (chars.length && estimateTokens(chars.join('')) + 8 > budget) {
    const remove = Math.max(1, Math.ceil(chars.length / 4));
    chars.splice(keepStart ? Math.max(0, chars.length - remove) : 0, remove);
  }
  return chars.length ? { ...entry, content: chars.join('') } : null;
}
function trimHistory(history = [], budget = 650) {
  const kept = [];
  let remaining = budget;
  // Keep a slice of the latest user question even after a very long answer.
  // This helps resolve "what about the second one?" within the same budget.
  const lastUser = history.findLastIndex(entry => entry.role === 'user');
  const latestExchangeCost = lastUser >= 0
    ? history.slice(lastUser).reduce((sum, entry) => sum + estimateTokens(entry.content) + 8, 0) : 0;
  const reserve = lastUser >= 0 && lastUser < history.length - 1 && budget >= 48 && latestExchangeCost > budget
    ? fitHistoryEntry(history[lastUser], Math.floor(budget / 3), true) : null;
  if (reserve) remaining -= estimateTokens(reserve.content) + 8;
  for (let i = history.length - 1; i >= 0; i--) {
    if (reserve && i === lastUser) { kept.unshift(reserve); continue; }
    if (remaining <= 16) continue;
    const entry = fitHistoryEntry(history[i], remaining, history[i].role === 'user');
    if (!entry) continue;
    kept.unshift(entry);
    remaining -= estimateTokens(entry.content) + 8;
  }
  return kept;
}
function fitEvidence({ chunks, history = [], build, budget = INPUT_BUDGET }) {
  let selectedHistory = trimHistory(history);
  if (estimateTokens(build([], selectedHistory)) > budget) selectedHistory = [];
  if (estimateTokens(build([], selectedHistory)) > budget) {
    throw new Error('Question or revision is too long for the configured input budget.');
  }
  const selected = [];
  for (const chunk of chunks) {
    if (estimateTokens(build([...selected, chunk], selectedHistory)) <= budget) selected.push(chunk);
  }
  if (chunks.length && !selected.length) {
    // Preserve real source numbering and text (never advertise evidence that
    // was not actually sent). A shortened first excerpt is better than none.
    const first = chunks[0];
    let chars = Array.from(first.text);
    while (chars.length && estimateTokens(build([{ ...first, text: chars.join('') }], selectedHistory)) > budget) {
      chars = chars.slice(0, Math.floor(chars.length * 0.8));
    }
    if (chars.length) selected.push({ ...first, text: chars.join('') });
    else throw new Error('No retrieved evidence fits the configured input budget.');
  }
  return { chunks: selected, history: selectedHistory };
}
module.exports = { estimateTokens, trimHistory, fitEvidence, INPUT_BUDGET, OUTPUT_BUDGET };
