const test = require('node:test');
const assert = require('node:assert/strict');
const emailService = require('../src/services/emailService');

const keys = ['BREVO_API_KEY', 'BREVO_FROM', 'EMAIL_PROVIDER', 'SENDGRID_API_KEY', 'RESEND_API_KEY', 'SMTP_HOST'];
let saved;
test.beforeEach(() => {
  saved = Object.fromEntries(keys.map(k => [k, process.env[k]]));
  keys.forEach(k => delete process.env[k]);
});
test.afterEach(() => {
  keys.forEach(k => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });
});
function configure() {
  process.env.BREVO_API_KEY = 'test-brevo';
  process.env.BREVO_FROM = 'verified@example.com';
}
test('Brevo requires a non-empty key and verified sender', () => {
  assert.equal(emailService.isConfigured(), false);
  process.env.BREVO_API_KEY = 'test';
  assert.equal(emailService.isConfigured(), false);
  process.env.BREVO_FROM = '  ';
  assert.equal(emailService.isConfigured(), false);
  process.env.BREVO_FROM = 'sender@example.com';
  assert.equal(emailService.isConfigured(), true);
});
test('Brevo HTTPS sends branded OTP only to the requested address', async t => {
  configure();
  process.env.BREVO_API_KEY = ' test-brevo ';
  let captured;
  t.mock.method(globalThis,'fetch',async(url, init)=>{captured={url,init};return new Response('{"messageId":"accepted"}',{status:201});});
  await emailService.sendOtpEmail('recipient@example.com','123456');
  assert.equal(captured.url,'https://api.brevo.com/v3/smtp/email');
  assert.equal(captured.init.headers['api-key'],'test-brevo');
  const body=JSON.parse(captured.init.body);
  assert.equal(body.sender.email,'verified@example.com');
  assert.deepEqual(body.to,[{email:'recipient@example.com'}]);
  assert.match(body.htmlContent,/Agentic Knowledge Engine/);
  assert.match(body.htmlContent,/123456/);
  assert.equal(body.subject,'Your Agentic Knowledge Engine verification code');
  assert.doesNotMatch(body.subject,/123456/);
  assert.match(body.htmlContent,/Valid for 10 minutes/);
  assert.match(body.htmlContent,/Never share or forward it/);
  assert.match(body.htmlContent,/href="https:\/\/agentic-rag-assistant-seven\.vercel\.app\/"/);
  assert.match(body.htmlContent,/href="https:\/\/github\.com\/Zephyrex21"/);
  assert.match(body.htmlContent,/href="https:\/\/github\.com\/Zephyrex21\/agentic-rag-assistant"/);
  assert.doesNotMatch(body.htmlContent,/<(?:script|img|iframe)\b/i);
});
test('missing credentials fail closed with no network call or OTP logging', async t => {
  const logger=t.mock.method(console,'log',()=>assert.fail('OTP must not be logged'));
  t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected provider call'));
  await assert.rejects(emailService.sendOtpEmail('recipient@example.com','123456'),/Brevo not configured/);
  assert.equal(logger.mock.callCount(),0);
});
test('old credentials and provider setting cannot activate another mail transport', async t => {
  process.env.EMAIL_PROVIDER='sendgrid';
  process.env.SENDGRID_API_KEY='stale';
  process.env.RESEND_API_KEY='stale';
  process.env.SMTP_HOST='stale';
  t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected provider call'));
  assert.equal(emailService.isConfigured(),false);
  await assert.rejects(emailService.sendOtpEmail('recipient@example.com','123456'),/Brevo not configured/);
});
test('Brevo denial reports only safe status and never falls back', async t => {
  configure();
  process.env.SENDGRID_API_KEY='stale';
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response('provider secret 123456',{status:401});});
  await assert.rejects(emailService.sendOtpEmail('recipient@example.com','123456'),err=>{
    assert.match(err.message,/Brevo 401/);assert.doesNotMatch(err.message,/secret|123456/);return true;
  });
  assert.equal(calls,1);
});
test('an unacknowledged or malformed success response is not presented as sent', async t => {
  configure();
  t.mock.method(globalThis,'fetch',async()=>new Response('{}',{status:201}));
  await assert.rejects(emailService.sendOtpEmail('recipient@example.com','123456'),/delivery failed/);
});
test('network errors are sanitized with no retries', async t => {
  configure();
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;throw new Error('secret recipient detail');});
  await assert.rejects(emailService.sendOtpEmail('recipient@example.com','123456'),err=>!err.message.includes('secret')&&err.message.includes('delivery failed'));
  assert.equal(calls,1);
});
