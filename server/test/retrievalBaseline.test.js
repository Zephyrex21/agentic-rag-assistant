const test=require('node:test');
const assert=require('node:assert/strict');
const {baseline}=require('../eval/retrieval-baseline');
test('lexical retrieval baseline is deterministic and reports the answerable corpus without hiding misses',()=>{
  const r=baseline();
  assert.deepEqual(r,baseline());
  assert.equal(r.overall.cases,34);
  assert.equal(r.excludedAbstention,11);
  assert.equal(r.missesAt3.length,34-r.overall.fusionAt3);
  assert.ok(r.overall.fusionAt3>=r.overall.fusionAt1);
  assert.ok(r.overall.lexicalAt3>=r.overall.lexicalAt1);
});
