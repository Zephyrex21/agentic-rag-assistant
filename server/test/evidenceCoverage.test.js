const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isCrossDocument, prioritizeCoverage, documentCount } = require('../src/services/evidenceCoverage');
const { dedupeChunks } = require('../src/services/dedup');
const { buildPrompt, fitAnswerContext } = require('../src/services/llm');
const { buildRerankPrompt } = require('../src/services/reranker');
const { buildTrace, buildAgenticTrace } = require('../src/services/traceBuilder');
const chunk = (id, documentId, text = 'Relevant evidence') => ({id, documentId, filename: documentId + '.pdf', text});
const chunks = [chunk('1','A'),chunk('2','A'),chunk('3','B'),chunk('4','C'),chunk('5','B')];
test('cross-document evidence is prioritized only on comparative intent', () => {
  assert.equal(isCrossDocument('compare both documents'), true);
  assert.equal(isCrossDocument('What is the cost?'), false);
  assert.deepEqual(prioritizeCoverage(chunks, 'Compare costs').map(c=>c.id), ['1','3','4','2','5']);
  assert.strictEqual(prioritizeCoverage(chunks, 'What is the cost?'), chunks);
  assert.equal(documentCount(chunks), 3);
});
test('identical passages in distinct documents remain available for comparisons', () => {
  assert.deepEqual(dedupeChunks(chunks, .82, true).map(c=>c.id), ['1','3','4']);
  assert.equal(dedupeChunks(chunks,.82).length, 1);
});
test('answer fitting and source numbering preserve comparative order', () => {
  const fitted = fitAnswerContext('Compare the reports', chunks, []);
  assert.deepEqual(fitted.chunks.map(c=>c.id), ['1','3','4','2','5']);
  const prompt = buildPrompt('Compare reports', fitted.chunks);
  assert.match(prompt, /Source 2: B.pdf/);
  assert.match(prompt, /coverage is incomplete/);
  assert.match(buildRerankPrompt('Compare reports', chunks), /do not select unrelated passages/);
  assert.doesNotMatch(buildPrompt('What is the cost?', chunks), /coverage is incomplete/);
});
test('coverage trace exposes only counts and works in both retrieval modes', () => {
  const evidenceCoverage = { documentsRetrieved: 3, documentsUsed: 2 };
  for (const build of [buildTrace, buildAgenticTrace]) {
    assert.deepEqual(build({ evidenceCoverage }).stages.find(s=>s.key==='generation').data.evidenceCoverage, evidenceCoverage);
  }
});
