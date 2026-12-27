const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
process.env.ENABLE_ANSWER_CACHE='false';
process.env.ENABLE_AGENTIC_MODE='true';
process.env.ENABLE_SELF_VERIFICATION='true';
process.env.BACKGROUND_VERIFICATION_TIMEOUT_MS='30';
function inject(name,exports){const id=require.resolve(path.join(__dirname,'../src/services',name));require.cache[id]={id,filename:id,loaded:true,exports};}
let revised, finishRevision, verifyCalls=0;
inject('agenticRag',{runAgenticRetrieval:async()=>({chunks:[{documentId:'d',filename:'policy.md',chunkIndex:0,text:'The refund period is 30 days.'}],listsUsed:[],traceRaw:{mode:'agentic'}})});
inject('llm',{fitAnswerContext:(_q,chunks,history)=>({chunks,history}),generateAnswerStream:async function*(){yield 'The refund period is 45 days (Source 1).';},generateAnswer:async()=>{revised=true;return new Promise(resolve=>{finishRevision=resolve;});}});
inject('selfVerification',{verifyAnswer:async()=>{verifyCalls++;return {passed:false,issue:'The quantity conflicts with evidence.'};}});
const {retrieveAndAnswerStream}=require('../src/services/rag');
test('stream flags contradictory final answer and retains negative verdict if repair times out', async()=>{
  const events=[];
  for await (const event of retrieveAndAnswerStream('What is the refund period?')) events.push(event);
  assert.equal(events.find(e=>e.type==='done').verified,false);
  assert.equal(events.at(-1).type,'verified');
  assert.equal(events.at(-1).verified,false);
  assert.equal(revised,true);
  finishRevision('The refund period is 30 days (Source 1).');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(verifyCalls,1);
});
