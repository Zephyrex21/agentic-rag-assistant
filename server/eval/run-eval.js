// Quota-conscious manual evaluation. Default validates the reference corpus
// locally; live mode is explicit and never creates/ingests documents.
require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { chunkDocument } = require('../src/services/chunking');
const { contains, scoreEvidence } = require('./score-evidence');
const { parseEvents } = require('./demo-baseline');
const questions = require('./golden-questions.json');

function auditCorpus() {
  const doc = fs.readFileSync(path.join(__dirname, 'golden-document.md'), 'utf8');
  const chunks = chunkDocument(doc, 'golden-document.md');
  const text = chunks.map(c => c.text).join('\n');
  const answerable = questions.filter(q => !q.shouldAbstain && q.expectedKeywords?.length);
  const gaps = answerable.map(q => ({ id:q.id, missing:q.expectedKeywords.filter(f => !contains(text,f)) })).filter(q=>q.missing.length);
  return { mode:'offline corpus integrity', total:questions.length, answerable:answerable.length, abstentionCases:questions.filter(q=>q.shouldAbstain).length, chunks:chunks.length, completeReferenceCases:answerable.length-gaps.length, gaps, note:'Checks reference fact coverage after actual chunking, not live retrieval or answer accuracy.' };
}

async function main() {
  if (!process.argv.includes('--live')) {
    const report = auditCorpus();
    console.log(JSON.stringify(report,null,2));
    if (report.gaps.length) process.exitCode=1;
    return;
  }
  const base = (process.env.EVAL_SERVER_URL || 'http://localhost:5000').replace(/\/$/,'');
  const token = process.env.EVAL_SESSION_TOKEN;
  const limit = Number(process.env.EVAL_LIMIT || 2);
  if (!Number.isInteger(limit) || limit < 1 || limit > (token ? 10 : 2)) throw new Error('EVAL_LIMIT must be 1–2 for guests, or 1–10 for an authenticated evaluation account.');
  const doc = process.env.EVAL_DOCUMENT_ID;
  if (!doc) throw new Error('Set EVAL_DOCUMENT_ID to an already-ingested reference document. No upload is performed.');
  const ids = (process.env.EVAL_CASE_IDS || 'fact-4,abstain-4').split(',').map(s=>s.trim()).filter(Boolean);
  if (ids.length > limit || new Set(ids).size !== ids.length) throw new Error('Select distinct case IDs within EVAL_LIMIT.');
  const cases = ids.map(id => {const q=questions.find(q=>q.id===id); if(!q) throw new Error('Unknown case: '+id); return q;});
  const headers = {'Content-Type':'application/json','X-Guest-Id':randomUUID()};
  if(token) headers.Authorization='Bearer '+token;
  if(process.env.EVAL_APP_ACCESS_KEY) headers['X-App-Access-Key']=process.env.EVAL_APP_ACCESS_KEY;
  const results=[];
  for(const item of cases){
    const start=performance.now();
    try {
      const response=await fetch(base+'/api/query',{method:'POST',headers,body:JSON.stringify({question:item.question,documentIds:[doc]}),signal:AbortSignal.timeout(120000)});
      if(!response.ok) throw new Error('HTTP '+response.status);
      const events=parseEvents(await response.text());
      const revision=events.revision_available;
      results.push({id:item.id,elapsedMs:Math.round(performance.now()-start),first:scoreEvidence(item,events.done,[doc]),revision:revision?scoreEvidence(item,{answer:revision.suggestedAnswer,sources:revision.suggestedSources||[],verified:revision.suggestedVerified},[doc]):null});
    } catch(err) {
      results.push({id:item.id,error:err.message,elapsedMs:Math.round(performance.now()-start)});
      break; // no automatic retries or quota escalation
    }
  }
  console.log(JSON.stringify({mode:'live heuristic evidence checks',requested:cases.length,completed:results.filter(r=>r.first).length,passedFirst:results.filter(r=>r.first?.passedSignals).length,results,note:'No LLM judge; heuristic signals are not semantic correctness or independent faithfulness.'},null,2));
  if(results.length!==cases.length || results.some(r=>r.error||!r.first?.passedSignals)) process.exitCode=1;
}

if(require.main===module) main().catch(err=>{console.error(err.message);process.exitCode=1;});
module.exports={auditCorpus};
