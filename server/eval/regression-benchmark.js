// Offline evaluation of the scorer and recorded live responses; no provider calls.
const fs = require('node:fs');
const path = require('node:path');
const {chunkDocument} = require('../src/services/chunking');
const {scoreEvidence} = require('./score-evidence');
const questions = require('./golden-questions.json');
const recorded = require('./recorded-smoke.json');
const DOC = 'fictional-demo';

function runBenchmark() {
  const chunks = chunkDocument(fs.readFileSync(path.join(__dirname,'golden-document.md'),'utf8'),'golden-document.md');
  const sources = chunks.map(c=>({documentId:DOC,fullText:c.text}));
  const citations = sources.map((_,i)=>'(Source '+(i+1)+')').join(' ');
  const checks = [];
  const add = (q, variant, response, expected) => {
    const actual = scoreEvidence(q,response,[DOC]).passedSignals;
    checks.push({id:q.id,variant,expected,actual,pass:actual===expected});
  };
  for(const q of questions) {
    if(q.shouldAbstain) {
      add(q,'explicit abstention',{answer:'The information is not provided.',sources:[]},true);
      add(q,'invented answer',{answer:'The answer is definitely 123456789.',sources:[]},false);
    } else {
      const facts = q.expectedKeywords.join('; ');
      add(q,'reference-supported',{answer:facts+' '+citations,sources},true);
      add(q,'missing answer facts',{answer:'Unrelated response '+citations,sources},false);
      add(q,'no citation',{answer:facts,sources},false);
      add(q,'invalid citation',{answer:facts+' (Source 999)',sources},false);
      add(q,'wrong document scope',{answer:facts+' (Source 1)',sources:[{documentId:'other',fullText:facts}]},false);
      add(q,'unsupported citation',{answer:facts+' (Source 1)',sources:[{documentId:DOC,fullText:'Unrelated passage.'}]},false);
    }
  }
  const replay = recorded.cases.map(c=>{
    const q = questions.find(item=>item.id===c.id);
    return {id:c.id,passed:scoreEvidence(q,c,[DOC]).passedSignals};
  });
  return {mode:'offline scorer regression and recorded-response replay',fixtureCases:questions.length,checks:checks.length,passed:checks.filter(c=>c.pass).length,failures:checks.filter(c=>!c.pass),recordedCases:replay, note:'Synthetic checks assess deterministic scorer behavior, not RAG retrieval or model correctness. Recorded responses are historical, not fresh live queries.'};
}
if(require.main===module){
  const report=runBenchmark();
  console.log(JSON.stringify(report,null,2));
  if(report.failures.length || report.recordedCases.some(c=>!c.passed)) process.exitCode=1;
}
module.exports={runBenchmark};
