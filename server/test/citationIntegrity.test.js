const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectCitations, expandCitationGroup } = require('../src/services/citationIntegrity');

const sources = Array.from({ length: 3 }, (_, i) => ({
  sourceNumber: i + 1, filename: 'fixture.md', fullText: 'Fact ' + i,
}));

test('valid numbered, grouped and range citations share the same source map', () => {
  const checked = inspectCitations('A (Source 1). B (Sources 2–3). C (Source 1 and 3).', sources);
  assert.deepEqual(checked.cited, [1, 2, 3]);
  assert.deepEqual(checked.invalid, []);
  assert.equal(checked.valid, true);
});

test('invalid references are not verifiable, even alongside a valid number', () => {
  const checked = inspectCitations('A (Sources 0, 1, 4).', sources);
  assert.deepEqual(checked.invalid, [0, 4]);
  assert.equal(checked.valid, false);
  assert.match(checked.issue, /0, 4/);
});

test('reversed and excessive ranges are invalid without expanding unboundedly', () => {
  assert.equal(inspectCitations('A (Sources 3-1).', sources).valid, false);
  assert.equal(inspectCitations('A (Sources 1-999).', sources).valid, false);
  assert.equal(inspectCitations('A (Sources 1-20).', Array(20)).valid, false);
  assert.equal(expandCitationGroup('(Sources 999999999999999999999-999999999999999999999)').length, 2);
  assert.equal(inspectCitations('A (Sources 999999999999999999999-999999999999999999999).', sources).valid, false);
});

test('absent evidence or citations never qualifies as grounded', () => {
  assert.equal(inspectCitations('Not enough information.', sources).valid, false);
  assert.equal(inspectCitations('Hello!', []).valid, false);
  assert.equal(inspectCitations('A (Source 1).', []).valid, false);
});

test('verifier rejects nonexistent citations before reaching an LLM', async () => {
  const { verifyAnswer } = require('../src/services/selfVerification');
  const result = await verifyAnswer('What?', 'A (Source 4).', sources);
  assert.equal(result.passed, false);
  assert.match(result.issue, /unavailable citation numbers: 4/);
  assert.deepEqual(await verifyAnswer('Hi', 'Hello!', []), { passed: null, issue: null });
});

test('verifier checks claim attribution and does not award a pass to uncited answers', async t => {
  const groq = require('../src/services/groqClient');
  let prompt;
  t.mock.method(groq, 'getClient', () => ({
    chat: { completions: { create: async args => {
      assert.equal(args.messages[0].role, 'system');
      prompt = args.messages.find(m => m.role === 'user').content;
      return { choices: [{ message: { content: '{"passed": true}' } }] };
    } } },
  }));
  const filename = require.resolve('../src/services/selfVerification');
  delete require.cache[filename];
  const { verifyAnswer } = require(filename);
  try {
    assert.equal((await verifyAnswer('What?', 'Fact 0 (Source 1).', sources)).passed, true);
    assert.match(prompt, /specific numbered source/);
    assert.match(prompt, /different, uncited source/);
    assert.equal((await verifyAnswer('What?', 'Fact 0.', sources)).passed, null);
  } finally {
    delete require.cache[filename];
  }
});
