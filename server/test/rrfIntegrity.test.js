const test = require('node:test');
const assert = require('node:assert/strict');
const {reciprocalRankFusion,normalizeRrfScore,RRF_K}=require('../src/services/rrf');
test('duplicate records cannot inflate a retriever contribution or displace unique hits',()=>{
  const clean=reciprocalRankFusion([[{id:'a'},{id:'b'}],[{id:'b'},{id:'c'}]]);
  const duplicated=reciprocalRankFusion([[{id:'a'},{id:'a'},{id:'a'},{id:'b'},{id:null}], [{id:'b'},{id:'b'},{id:'c'}]]);
  assert.deepEqual(duplicated,clean);
  assert.equal(clean[0].id,'b');
  assert.equal(clean[0].rrfScore,1/(RRF_K+2)+1/(RRF_K+1));
  assert.ok(clean.every(c=>normalizeRrfScore(c.rrfScore,2)<=1));
});
