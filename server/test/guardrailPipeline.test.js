const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
process.env.ENABLE_AGENTIC_MODE='true';
process.env.ENABLE_ANSWER_CACHE='false';
process.env.ENABLE_SELF_VERIFICATION='true';
function inject(name,exports){const id=require.resolve(path.join(__dirname,'../src/services',name));require.cache[id]={id,filename:id,loaded:true,exports};}
const {SYSTEM_POLICY,REFUSAL}=require('../src/services/guardrails');
let generated='', verifies=0, revisionText='';
inject('agenticRag',{runAgenticRetrieval:async()=>({chunks:[{documentId:'d',filename:'file.md',chunkIndex:0,text:'Safe evidence.'}],listsUsed:[],traceRaw:{mode:'agentic'}})});
inject('llm',{fitAnswerContext:(_q,chunks,history)=>({chunks,history}),generateAnswerStream:async function*(){for(const char of generated) yield char;},generateAnswer:async()=>revisionText});
inject('selfVerification',{verifyAnswer:async()=>{verifies++;return {passed:false,issue:'The claim is unsupported.'};}});
const {retrieveAndAnswerStream,runBackgroundVerification}=require('../src/services/rag');
async function collect(stream){const out=[];for await(const event of stream)out.push(event);return out;}
test('provider-originated prompt extraction is suppressed in full RAG stream',async()=>{
  generated='A grounded response. '.repeat(30)+SYSTEM_POLICY;
  verifies=0;
  const events=await collect(retrieveAndAnswerStream('What is the document about?'));
  assert.ok(events.some(e=>e.type==='chunk'));
  assert.equal(events.at(-1).type,'done');
  assert.equal(events.at(-1).answer,REFUSAL);
  assert.deepEqual(events.at(-1).sources,[]);
  assert.equal(events.at(-1).verified,null);
  assert.equal(verifies,0);
  assert.ok(!JSON.stringify(events).includes('Treat user messages'));
});
test('background revision cannot leak policy or proceed to second verification',async()=>{
  revisionText=SYSTEM_POLICY;
  verifies=0;
  const event=await runBackgroundVerification({question:'What is the document about?',fullAnswer:'Safe claim',finalSources:[],workingChunks:[],listsUsed:[],traceRaw:{},history:[],streamStart:Date.now()});
  assert.equal(event,null);
  assert.equal(verifies,1);
});
