const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
process.env.ENABLE_ANSWER_CACHE='false';
process.env.ENABLE_SELF_VERIFICATION='false';
process.env.ENABLE_AGENTIC_MODE='true';
process.env.ENABLE_PIPELINE_TRACE='true';
function inject(name,exports){const id=require.resolve(path.join(__dirname,'../src/services',name));require.cache[id]={id,filename:id,loaded:true,exports};}
const evidence={documentId:'d',filename:'demo.md',chunkIndex:0,text:'The price is $89.'};
inject('agenticRag',{runAgenticRetrieval:async()=>{await new Promise(r=>setTimeout(r,12));return {chunks:[evidence],listsUsed:[],traceRaw:{mode:'agentic',planningMs:12}};}});
inject('llm',{fitAnswerContext:(_q,chunks,history)=>({chunks,history}),generateAnswerStream:async function*(){await new Promise(r=>setTimeout(r,12));yield 'The price is $89 [1].';}});
const {retrieveAndAnswerStream}=require('../src/services/rag');
test('first completed answer includes elapsed pipeline time, before verification',async()=>{
  const events=[];
  for await(const event of retrieveAndAnswerStream('What is the price?',{documentIds:['d']}))events.push(event);
  const done=events.find(e=>e.type==='done');
  assert.ok(done);
  assert.ok(done.trace.totalMs>=done.trace.stages.find(s=>s.key==='generation').durationMs);
  assert.ok(done.trace.totalMs>=12);
  assert.equal(done.verified,null);
});
