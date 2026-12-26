const test=require('node:test');
const assert=require('node:assert/strict');
const supabase=require('../src/db/supabaseClient');
const store=require('../src/db/otpStore');
const expected={codeHash:'hash',createdAt:'2026-12-26T00:00:00Z',attempts:2};
function mockQuery(t,result) {
  const calls=[];
  const chain={};
  for(const method of ['from','delete','update','eq','lt','gt','select']) chain[method]=(...args)=>{calls.push([method,...args]);return chain;};
  chain.maybeSingle=async()=>({data:result,error:null});
  t.mock.method(supabase,'getSupabase',()=>chain);
  return calls;
}
test('OTP consumption uses atomic filters and reports whether a row was removed',async(t)=>{
  const calls=mockQuery(t,{email:'test@example.com'});
  assert.equal(await store.deleteByEmail('test@example.com',expected,true),true);
  assert.ok(calls.some(c=>c[0]==='eq'&&c[1]==='code_hash'&&c[2]==='hash'));
  assert.ok(calls.some(c=>c[0]==='eq'&&c[1]==='created_at'));
  assert.ok(calls.some(c=>c[0]==='lt'&&c[1]==='attempts'&&c[2]===5));
  assert.ok(calls.some(c=>c[0]==='gt'&&c[1]==='expires_at'));
});
test('OTP compare-and-swap attempts do not overwrite a concurrent increment',async(t)=>{
  const calls=mockQuery(t,null);
  assert.equal(await store.incrementAttempts('test@example.com',expected),null);
  assert.ok(calls.some(c=>c[0]==='eq'&&c[1]==='attempts'&&c[2]===2));
  assert.ok(calls.some(c=>c[0]==='update'&&c[1].attempts===3));
});
