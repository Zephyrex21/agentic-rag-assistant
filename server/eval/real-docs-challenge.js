// Fixed public technical-document challenge for the offline retrieval proxy.
// No provider calls, credentials, embeddings or production DB access.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {baseline}=require('./retrieval-baseline');
const {contains}=require('./score-evidence');
const names=['docs/architecture.md','docs/phase-38-reliability-grounding.md','docs/release-evidence.md'];
const docs=names.map(filename=>({filename,text:fs.readFileSync(path.join(__dirname,'../..',filename),'utf8')}));
const cases=[
 {id:'ex-01',type:'explicit',question:'What are the NVIDIA fallback timeout and retry limits?',expectedKeywords:['25-second SDK timeout','zero automatic retries']},
 {id:'ex-02',type:'explicit',question:'How many default bounded planner rounds or tool calls are allowed?',expectedKeywords:['three bounded rounds/tool calls']},
 {id:'ex-03',type:'explicit',question:'Which phases recorded the initial JavaScript gzip reduction and its final size?',expectedKeywords:['72,169 bytes','41.0% reduction']},
 {id:'ex-04',type:'explicit',question:'Does cancellation forcibly abort an already in-flight provider call?',expectedKeywords:['already in-flight provider call','not forcibly aborted']},
 {id:'para-01',type:'paraphrase',question:'Can someone use a site password instead of proving which account owns the uploaded files?',expectedKeywords:['not a substitute for user identity','User ownership and guest isolation']},
 {id:'para-02',type:'paraphrase',question:'If the assistant has started talking, can another model restart its answer from scratch?',expectedKeywords:['Once answer text is emitted','not replayed from another provider']},
 {id:'para-03',type:'paraphrase',question:'Would changing from one document-vector representation to another require storing document vectors again?',expectedKeywords:['Embedding model changes require re-ingestion']},
 {id:'para-04',type:'paraphrase',question:'What if a number is expressed in a different unit or in words: can this validator prove it?',expectedKeywords:['identical attribute phrases and units','converted','paraphrased evidence']},
 {id:'cross-01',type:'cross-document',question:'What bounds expensive document question answering and what happens when verification exceeds its cooperative deadline?',expectedKeywords:['cap active expensive streams','no new revision','not forcibly aborted']},
 {id:'cross-02',type:'cross-document',question:'How does scoped semantic caching avoid returning a differently ordered or quantified answer?',expectedKeywords:['ready-corpus signature','polarity/order/quantity intent mismatch']},
 {id:'cross-03',type:'cross-document',question:'Which checks distinguish lexical retrieval from factual correctness, and how many answerable cases retained all expected facts in the top three?',expectedKeywords:['not semantic correctness','32/34 answerable cases']},
 {id:'cross-04',type:'cross-document',question:'What does the private NVIDIA smoke test show and what restriction applies to the public deployment?',expectedKeywords:['HTTP 200','not the quality','production license guard']},
];
const combined=docs.map(d=>d.text).join('\n');
for(const c of cases){if(!c.expectedKeywords.every(k=>contains(combined,k)))throw Error('Missing gold phrase for '+c.id);}
const report={...baseline(docs,cases),runAt:new Date().toISOString(),apiCalls:0,documents:docs.map(d=>({path:d.filename,sha256:crypto.createHash('sha256').update(d.text).digest('hex')})),cases};
console.log(JSON.stringify(report,null,2));
if(process.env.EVAL_OUTPUT)fs.writeFileSync(process.env.EVAL_OUTPUT,JSON.stringify(report,null,2)+'\n');
