// Real, low-cost baseline for the public fictional corpus, not a mocked RAG test.
// Default two questions respect the production guest quota.
const {randomUUID} = require('node:crypto');
const assert = require('node:assert/strict');
const { inspectCitations } = require('../src/services/citationIntegrity');

const cases = [
  {id:'plan-comparison', question:'How much does the Team plan cost per month and how many user seats are included?', facts:[/\$\s*34\b|34\s*(?:USD|dollars)/i,/\b10\b|\bten\b/i]},
  {id:'unknown-revenue', question:"What was Wrenfield Software's revenue last year?", abstain:true},
];

function parseEvents(raw) {
  const events = {};
  for (const block of raw.split(/\r?\n\r?\n/)) {
    const event = block.match(/^event: ([^\r\n]+)/m);
    const data = block.match(/^data: (.+)$/m);
    if (event && data) events[event[1]] = JSON.parse(data[1]);
  }
  if (events.error) throw new Error(events.error.message || events.error.code);
  if (!events.done || typeof events.done.answer !== 'string') throw new Error('Missing final answer');
  return events;
}

function scoreAnswer(item, answer, sources, documentId) {
  const sourceScope = sources.every(s=>s.documentId===documentId);
  const integrity = inspectCitations(answer, sources);
  const retrieval = item.facts ? item.facts.every(f=>f.test(sources.map(s=>s.fullText||'').join('\n'))) : null;
  const facts = item.facts ? item.facts.every(f=>f.test(answer)) : null;
  // Heuristic signals, not an independent semantic proof of correctness.
  const abstentionSignal = item.abstain ? /not (?:provided|mentioned|available|specified|stated|contain|include)|(?:do|does) not (?:provide|mention|contain|specify|include)|(?:no|insufficient) (?:information|data)|(?:cannot|can't) (?:determine|find|answer)|not (?:enough|covered)/i.test(answer) : null;
  return {sourceScope, retrieval, facts, validCitations:integrity.valid,
    invalidCitations:integrity.invalid, citationIssue:integrity.issue,
    abstentionSignal, answer, sourceCount:sources.length};
}

function score(item, events, documentId) {
  const {answer, sources = []} = events.done;
  const revision = events.revision_available;
  // A corrected suggestion is never counted as initial answer quality.
  return {...scoreAnswer(item, answer, sources, documentId),
    verified:events.verified?.verified ?? events.done.verified ?? null,
    revisionAvailable:!!revision,
    revision: revision ? {
      ...scoreAnswer(item, revision.suggestedAnswer, revision.suggestedSources || [], documentId),
      verified: revision.suggestedVerified ?? null,
      issue: revision.issue ?? null,
    } : null};
}

async function main() {
  const base = (process.env.EVAL_SERVER_URL || 'http://localhost:5000').replace(/\/$/,'');
  const headers = {'Content-Type':'application/json','X-Guest-Id':randomUUID()};
  const list = await fetch(base+'/api/documents',{headers,signal:AbortSignal.timeout(30000)});
  assert.ok(list.ok,'Document list failed: '+list.status);
  const {documents} = await list.json();
  const doc=documents.find(d=>d.filename==='wrenfield-ledger-demo.md' && d.status==='ready');
  assert.ok(doc,'The fictional demo document must already be ingested and allowlisted');
  const results=[];
  for (const item of cases) {
    const start=performance.now();
    const res=await fetch(base+'/api/query',{method:'POST',headers,body:JSON.stringify({question:item.question,documentIds:[doc.id]}),signal:AbortSignal.timeout(120000)});
    if(!res.ok) throw new Error('Query failed: '+res.status+' (respect guest quota)');
    const events=parseEvents(await res.text());
    results.push({id:item.id, latencyMs:Math.round(performance.now()-start), ...score(item,events,doc.id)});
  }
  console.log(JSON.stringify({ranAt:new Date().toISOString(), results, note:'Two-case smoke only. Not a benchmark or independent faithfulness score.'},null,2));
  if(results.some(r=>!r.sourceScope || r.facts===false || r.retrieval===false || r.abstentionSignal===false || r.citationIssue || (r.facts!==null&&!r.validCitations) || (r.revision && (!r.revision.sourceScope || r.revision.citationIssue)))) process.exitCode=1;
}
if (require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={parseEvents,score,cases};
