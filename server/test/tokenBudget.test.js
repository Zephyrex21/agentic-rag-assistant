const test = require('node:test');
const assert = require('node:assert/strict');
const {estimateTokens,fitEvidence,trimHistory} = require('../src/services/tokenBudget');
test('budget preserves recent history and bounded evidence order',()=>{
  const chunks = [{id:'a',text:'a'.repeat(900)},{id:'b',text:'b'.repeat(900)},{id:'c',text:'c'.repeat(900)}];
  const build=(cs,hs)=>JSON.stringify({cs,hs});
  const result=fitEvidence({chunks,history:[],build,budget:650});
  assert.deepEqual(result.chunks.map(c=>c.id),['a','b']);
  assert.ok(estimateTokens(build(result.chunks,result.history))<=650);
  assert.equal(trimHistory([{role:'user',content:'old'.repeat(500)},{role:'assistant',content:'recent'}],50).at(-1).content,'recent');
});
test('oversized evidence is shortened with original source id',()=>{
  const result=fitEvidence({chunks:[{id:'a',text:'a'.repeat(5000)}],build:cs=>JSON.stringify(cs),budget:100});
  assert.equal(result.chunks[0].id,'a');
  assert.ok(estimateTokens(JSON.stringify(result.chunks))<=100);
});
test('private demo scope never expands an unauthorized scope to all documents',()=>{
  const {restrictGuestScope}=require('../src/services/guestScope');
  process.env.ENABLE_PRIVATE_GUEST_SESSIONS='true';
  process.env.GUEST_DEMO_DOCUMENT_IDS='public-a,public-b';
  try {
    assert.deepEqual(restrictGuestScope(['private'],null),[]);
    assert.deepEqual(restrictGuestScope(undefined,null),['public-a','public-b']);
    assert.deepEqual(restrictGuestScope(['private'],'signed-in'),['private']);
  } finally {delete process.env.ENABLE_PRIVATE_GUEST_SESSIONS;delete process.env.GUEST_DEMO_DOCUMENT_IDS;}
});
