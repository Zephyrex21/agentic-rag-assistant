const test = require('node:test');
const assert = require('node:assert/strict');
const { score, parseEvents, cases } = require('../eval/demo-baseline');

test('smoke scoring separates first-answer failures from corrected suggestions', () => {
  const sources = [{documentId:'fixture-doc',fullText:'Team costs $34 for 10 seats.'}];
  const report = score(cases[0], {
    done: {answer:'Team costs $999 (Source 2).',sources,verified:null},
    revision_available: {
      suggestedAnswer:'Team costs $34 and includes 10 seats (Source 1).',
      suggestedSources:sources,suggestedVerified:true,issue:'Wrong price and reference'
    }
  }, 'fixture-doc');
  assert.equal(report.retrieval,true);
  assert.equal(report.facts,false);
  assert.equal(report.validCitations,false);
  assert.deepEqual(report.invalidCitations,[2]);
  assert.equal(report.revision.facts,true);
  assert.equal(report.revision.validCitations,true);
  assert.equal(report.revision.verified,true);
});

test('scope violations are detected separately in the revision', () => {
  const report = score(cases[1], {
    done:{answer:'Revenue is not provided.',sources:[]},
    revision_available:{suggestedAnswer:'Revenue is not provided.',suggestedSources:[{documentId:'wrong'}]}
  },'fixture-doc');
  assert.equal(report.sourceScope,true);
  assert.equal(report.revision.sourceScope,false);
});

test('SSE failures and truncated streams cannot be scored as answers', () => {
  assert.throws(()=>parseEvents('event: error\ndata: {"message":"unavailable"}\n\n'),/unavailable/);
  assert.throws(()=>parseEvents('event: chunk\ndata: {"text":"partial"}\n\n'),/Missing final answer/);
});
