const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectCitations } = require('../src/services/citationIntegrity');
const { tokensMatch } = require('../src/services/answerCache');
const { runBackgroundVerification, runWithBackgroundDeadline } = require('../src/services/rag');

const source = fullText => ({ fullText, filename: 'fixture.md' });
const cases = [
  ['wrong duration', 'The refund period is 45 days (Source 1).', ['The refund period is 30 days.'], false],
  ['correct duration', 'The refund period is 30 days (Source 1).', ['The refund period is 30 days.'], true],
  ['wrong percentage', 'The completion rate is 95% (Source 1).', ['The completion rate is 85 percent.'], false],
  ['decimal match', 'The completion rate is 85.5% (Source 1).', ['The completion rate is 85.5 percent.'], true],
  ['decimal mismatch', 'The completion rate is 85.5% (Source 1).', ['The completion rate is 85.6 percent.'], false],
  ['wrong citation despite correct uncited passage', 'The refund period is 45 days (Source 1).', ['The refund period is 30 days.', 'The refund period is 45 days.'], false],
  ['ambiguous cited values', 'The refund period is 45 days (Sources 1, 2).', ['The refund period is 30 days.', 'The refund period is 45 days.'], true],
  ['different units deferred', 'The refund period is 1 month (Source 1).', ['The refund period is 30 days.'], true],
  ['different subject deferred', 'The refund period is 45 days (Source 1).', ['The delivery period is 30 days.'], true],
  ['calculation deferred', 'The calculated total is 15 days (Source 1).', ['The first stage is 10 days. The second stage is 5 days.'], true],
  ['qualifier deferred', 'The refund period is approximately 30 days (Source 1).', ['The refund period is 29 days.'], true],
  ['only last claim attributed', 'The refund period is 45 days. The delivery period is 7 days (Source 1).', ['The refund period is 30 days. The delivery period is 7 days.'], true],
  ['invalid source', 'The refund period is 30 days (Source 2).', ['The refund period is 30 days.'], false],
  ['no citation', 'The refund period is 30 days.', ['The refund period is 30 days.'], false],
];
for (const [name, answer, passages, valid] of cases) {
  test('grounding fixture: ' + name, () => assert.equal(inspectCitations(answer, passages.map(source)).valid, valid));
}
for (const [a,b,expected] of [
  ['Which goods are eligible?', 'Which goods are not eligible?', false],
  ['What happened before launch?', 'What happened after launch?', false],
  ['What is the maximum duration?', 'What is the minimum duration?', false],
  ['What goods are included?', 'What goods are excluded?', false],
  ['What is the refund period?', 'What is the refund window?', true],
  ['What is the latest policy?', 'Tell me the latest policy', true],
]) test('cache intent: ' + a + ' / ' + b, () => assert.equal(tokensMatch(a,b),expected));

const args = () => ({
  question:'What is the refund period?', fullAnswer:'The refund period is 30 days (Source 1).',
  finalSources:[source('The refund period is 30 days.')], workingChunks:[{id:'a', text:'The refund period is 30 days.',filename:'fixture.md'}],
  listsUsed:[], traceRaw:{}, history:[], streamStart:Date.now(),
});
test('expired verification never starts a revision or second verifier', async () => {
  let finishCheck, checked = 0, revised = 0, background;
  const started = new Promise(resolve => {
    background = runWithBackgroundDeadline(cancelled => runBackgroundVerification({...args(), isCancelled:cancelled,
      verifyAnswerFn:() => { checked++; resolve(); return new Promise(done => { finishCheck = done; }); },
      generateAnswerFn:async () => { revised++; return 'never'; },
    }), 20);
  });
  await started;
  assert.equal(await background, null);
  finishCheck({passed:false, issue:'Wrong quantity'});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(checked,1);
  assert.equal(revised,0);
});
test('zero timeout does not call work', async () => {
  assert.equal(await runWithBackgroundDeadline(() => { throw Error('unexpected call'); },0),null);
});
test('disconnect during revision prevents second verification', async () => {
  let disconnected=false, checks=0;
  const result=await runBackgroundVerification({...args(),isCancelled:()=>disconnected,
    verifyAnswerFn:async()=>{checks++; return {passed:false,issue:'Wrong quantity'};},
    generateAnswerFn:async()=>{disconnected=true; return 'The refund period is 30 days (Source 1).';},
  });
  assert.equal(result,null); assert.equal(checks,1);
});
test('failed revision provider returns a negative verdict instead of losing known failure', async () => {
  const result=await runBackgroundVerification({...args(),verifyAnswerFn:async()=>({passed:false,issue:'Wrong quantity'}),
    generateAnswerFn:async()=>{throw Error('provider unavailable');}});
  assert.equal(result.type,'verified'); assert.equal(result.verified,false);
});
test('unchecked revision is not offered to user', async () => {
  let checks=0;
  const result=await runBackgroundVerification({...args(),verifyAnswerFn:async()=>++checks===1?{passed:false,issue:'Wrong quantity'}:{passed:null,issue:null},
    generateAnswerFn:async()=> 'The refund period is 30 days (Source 1).'});
  assert.equal(result.type,'verified'); assert.equal(result.verified,false); assert.equal(checks,2);
});
