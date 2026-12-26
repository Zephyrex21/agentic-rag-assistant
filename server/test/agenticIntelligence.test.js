const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, evidenceFor, calculationContext } = require('../src/services/calculator');
const { runAgentPlanner, executeToolCalls } = require('../src/services/agenticRag');
const { buildPrompt, fitAnswerContext } = require('../src/services/llm');
const chunks = [{id:'a',filename:'demo.md',text:'Team costs $34 per month.'},{id:'b',filename:'demo.md',text:'Pro costs $89 per month.'}];
const calc = {operation:'subtract',left:89,right:34};
const call = (id, name, args) => ({id,function:{name,arguments:JSON.stringify(args)}});
test('calculator computes supported arithmetic and rejects unsafe inputs', () => {
  assert.equal(calculate(calc).result,55);
  assert.equal(calculate({operation:'add',left:0.1,right:0.2}).result,0.3);
  assert.equal(calculate({operation:'percent_change',left:50,right:75}).result,50);
  assert.equal(calculate({operation:'percent_of',left:200,right:15}).result,30);
  for(const input of [{operation:'divide',left:1,right:0},{operation:'add',left:'1',right:2},{operation:'eval',left:1,right:2},{operation:'multiply',left:1e12,right:1e12}]) assert.throws(()=>calculate(input));
});
test('calculator requires numeric evidence; generation only sees retained passages', () => {
  const result = calculate(calc);
  assert.deepEqual(evidenceFor(result,chunks,'Price difference?'),[2,1]);
  assert.equal(evidenceFor(result,chunks.slice(0,1),'Price difference?'),null);
  assert.equal(evidenceFor(result,[{text:'134 and 189'}],'Price difference?'),null);
  assert.equal(evidenceFor(result,[],'Calculate 89 - 34'),null);
  assert.match(calculationContext([result],chunks,'Price difference?'),/"result":55/);
  assert.equal(calculationContext([result],chunks.slice(0,1),'Price difference?'),'');
  assert.match(buildPrompt('Price difference?',chunks,[],null,[result]),/DERIVED CALCULATIONS/);
  assert.doesNotMatch(buildPrompt('Price difference?',chunks.slice(0,1),[],null,[result]),/DERIVED CALCULATIONS/);
  assert.equal(fitAnswerContext('Price difference?',chunks,[],null,[result]).chunks.length,2);
});
test('calculator dispatch returns derived result without synthetic chunks or external calls',async()=>{
  let [result] = await executeToolCalls([call('a','calculate',calc)],null,'Price difference?',null,chunks);
  assert.equal(result.calculation.result,55); assert.deepEqual(result.chunks,[]);
  [result] = await executeToolCalls([call('a','calculate',calc)],null,'Price difference?',null,[]);
  assert.equal(result.calculation,null); assert.match(result.summary,/rejected/);
});
test('parallel requests cannot exceed the actual tool budget',async()=>{
  let executed = [];
  const plan = await runAgentPlanner('compare prices',[],null,3,{
    callPlannerTurn:async()=>({role:'assistant',tool_calls:Array.from({length:9},(_,i)=>call(String(i),'search_documents',{query:'price '+i}))}),
    executeToolCalls:async calls=>{executed.push(...calls);return calls.map(c=>({toolCallId:c.id,summary:'found',chunks:[],step:{tool:'search_documents'}}));}
  });
  assert.equal(executed.length,3);assert.equal(plan.steps.length,3);
});
test('duplicate search requests do not execute twice',async()=>{
  let executed=0, turn=0;
  await runAgentPlanner('compare prices',[],null,3,{
    callPlannerTurn:async()=>({role:'assistant',tool_calls:[call(String(++turn),'search_documents',{query:turn===1?'Team price':' TEAM  PRICE '})]}),
    executeToolCalls:async calls=>{executed+=calls.length;return calls.map(c=>({toolCallId:c.id,summary:'found',chunks,step:{tool:'search_documents'}}));}
  });
  assert.equal(executed,1);
});
test('search then calculator produces derived context for the generator',async()=>{
  let turn=0;
  const plan=await runAgentPlanner('price difference?',[],null,3,{
    callPlannerTurn:async()=> (++turn===1?{role:'assistant',tool_calls:[call('s','search_documents',{query:'prices'})]}:turn===2?{role:'assistant',tool_calls:[call('c','calculate',calc)]}:{role:'assistant',tool_calls:[]}),
    executeToolCalls:async (calls, ids, question, user, accumulated)=> calls[0].function.name==='search_documents'?[{toolCallId:'s',summary:'found',chunks,step:{tool:'search_documents'}}]:executeToolCalls(calls,ids,question,user,accumulated)
  });
  assert.equal(plan.calculations[0].result,55);
  assert.match(buildPrompt('price difference?',plan.chunks,[],null,plan.calculations),/"result":55/);
});
