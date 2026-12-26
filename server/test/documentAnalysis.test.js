const test = require('node:test');
const assert = require('node:assert/strict');
const { analysisIntent, analysisHint, prioritizeAnalysis } = require('../src/services/documentAnalysis');
const { fitAnswerContext, buildPrompt } = require('../src/services/llm');
const { estimateTokens, trimHistory, INPUT_BUDGET } = require('../src/services/tokenBudget');

const evidence = [
  {id:'a1',documentId:'a',filename:'A.pdf',section:'Intro',text:'Introduction to the plan.'},
  {id:'a2',documentId:'a',filename:'A.pdf',section:'Intro',text:'More introductory context.'},
  {id:'a3',documentId:'a',filename:'A.pdf',section:'Results',text:'Results of the plan.'},
  {id:'b1',documentId:'b',filename:'B.pdf',section:'Conclusion',text:'Conclusion of the report.'},
];
test('recognizes document analysis requests without classifying ordinary fact questions', () => {
  assert.equal(analysisIntent('Summarize the key points of these documents.'),'summary');
  assert.equal(analysisIntent('Create a concise evidence brief of the available documents.'),'brief');
  assert.equal(analysisIntent('List the key facts and figures from the documents.'),'facts');
  assert.equal(analysisIntent('What are the results of the summary?'),null);
  assert.equal(analysisHint('What is the price?'),'');
});
test('summary and brief prioritize distinct documents and sections without adding sources', () => {
  assert.deepEqual(prioritizeAnalysis(evidence,'Summarize the file').map(c=>c.id),['a1','b1','a3','a2']);
  assert.strictEqual(prioritizeAnalysis(evidence,'What was the result?'),evidence);
  assert.deepEqual(prioritizeAnalysis(evidence,'Compare these reports').map(c=>c.id),['a1','b1','a2','a3']);
});
test('brief and extraction instructions cite only available evidence and are budget bounded', () => {
  const q='Create a concise evidence brief of the documents';
  const fitted=fitAnswerContext(q,evidence,[]);
  assert.deepEqual(fitted.chunks.map(c=>c.id),['a1','b1','a3','a2']);
  const prompt=buildPrompt(q,fitted.chunks,fitted.history);
  assert.match(prompt,/Do not imply exhaustive review/);
  assert.match(prompt,/Source 2: B.pdf/);
  assert.ok(estimateTokens(prompt)<=INPUT_BUDGET);
  assert.match(buildPrompt('Extract the key facts',evidence),/preserve exact values, units and dates/);
  assert.doesNotMatch(buildPrompt('What was the result?',evidence),/requested brief\/report/);
});
test('long assistant responses retain the latest user question in a bounded history', () => {
  const history=[{role:'user',content:'Old context'},{role:'assistant',content:'Old reply'},{role:'user',content:'Compare Team and Pro plans'},{role:'assistant',content:'Very long response '.repeat(300)}];
  const trimmed=trimHistory(history,100);
  assert.ok(trimmed.some(t=>t.role==='user'&&t.content.includes('Team and Pro')));
  assert.equal(trimmed.at(-1).role,'assistant');
  assert.ok(trimmed.reduce((n,t)=>n+estimateTokens(t.content)+8,0)<=100);
});
