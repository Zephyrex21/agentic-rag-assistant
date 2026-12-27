const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chunkDocument } = require('../src/services/chunking');
const { referenceMatches } = require('../eval/run-eval');
test('reference check allows the exact indexed reference with an added demo disclaimer', () => {
  const chunks = chunkDocument(fs.readFileSync(path.join(__dirname,'../eval/golden-document.md'),'utf8'),'golden-document.md');
  assert.equal(referenceMatches(chunks),true);
  assert.equal(referenceMatches([{text:'This document is entirely fictional and intended for testing grounded retrieval and citations. It does not describe a real company.'}, ...chunks]),true);
  assert.equal(referenceMatches([{text:'Fictional demonstration only'}, ...chunks]),false);
  assert.equal(referenceMatches([...chunks, {text:'Team actually costs $340.'}]),false);
  assert.equal(referenceMatches([...chunks].reverse()),false);
  assert.equal(referenceMatches([...chunks, chunks[0]]),false);
  assert.equal(referenceMatches(chunks.slice(0,-1)),false);
  assert.equal(referenceMatches([{text:'Unrelated pricing $34'}]),false);
  assert.equal(referenceMatches([]),false);
});
