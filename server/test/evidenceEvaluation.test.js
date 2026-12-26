const test = require('node:test');
const assert = require('node:assert/strict');
const { contains, scoreEvidence } = require('../eval/score-evidence');
const { auditCorpus } = require('../eval/run-eval');

const item={expectedKeywords:['$34','10 seats']};
const sources=[{documentId:'demo',fullText:'Team costs $34 for 10 seats.'},{documentId:'demo',fullText:'Starter is free.'}];
test('reference facts survive production markdown chunking',()=>{
  const report=auditCorpus();assert.equal(report.total,45);assert.equal(report.completeReferenceCases,report.answerable);assert.deepEqual(report.gaps,[]);
});
test('numeric keyword coverage avoids substring false positives',()=>{
  assert.equal(contains('The price is $340','34'),false);
  assert.equal(contains('The price is $34','34'),true);
  assert.equal(contains('There are 110 seats','10 seats'),false);
});
test('evidence signals require actual cited sources to contain expected facts',()=>{
  const correct=scoreEvidence(item,{answer:'$34 for 10 seats (Source 1)',sources},['demo']);
  const incorrect=scoreEvidence(item,{answer:'$34 for 10 seats (Source 2)',sources},['demo']);
  assert.equal(correct.passedSignals,true);
  assert.equal(incorrect.passedSignals,false);
  assert.deepEqual(incorrect.retrievalCoverage.missing,[]);
  assert.deepEqual(incorrect.citedCoverage.missing,item.expectedKeywords);
});
test('out-of-scope and malformed citations fail even with right facts',()=>{
  assert.equal(scoreEvidence(item,{answer:'$34 for 10 seats (Source 3)',sources},['demo']).passedSignals,false);
  assert.equal(scoreEvidence(item,{answer:'$34 for 10 seats (Source 1)',sources},['other']).passedSignals,false);
});
test('abstention signals and empty responses are distinguished',()=>{
  assert.equal(scoreEvidence({shouldAbstain:true},{answer:'Revenue is not provided.',sources:[]},['demo']).passedSignals,true);
  assert.equal(scoreEvidence({shouldAbstain:true},{answer:'Revenue was $100.',sources:[]},['demo']).passedSignals,false);
  assert.throws(()=>scoreEvidence(item,{answer:'',sources:[]},['demo']));
});
