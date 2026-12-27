const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.SUPABASE_URL = 'https://dummy.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy';
process.env.PINECONE_API_KEY = 'dummy';
process.env.PINECONE_INDEX_NAME = 'dummy';
process.env.ALLOWED_ORIGIN = 'https://trusted.example';
process.env.GUEST_QUERY_LIMIT = '2';

const rag = require('../src/services/rag');
const documents = require('../src/db/documentStore');
const folders = require('../src/db/folderStore');
const conversations = require('../src/db/conversationStore');
const users = require('../src/db/userStore');
const { signToken } = require('../src/services/authTokens');
const app = require('../src/app');

const routes = ['/api/query', '/api/conversations/c1/messages'];
const invalidInputs = [
  [{ question: 'x'.repeat(8001) }, 'QUESTION_TOO_LONG'],
  [{ question: 'test', documentIds: 'd1' }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: null }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: [null] }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: [''] }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: [' d1'] }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: [{ $in: ['d1'] }] }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: Array(101).fill('d1') }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: ['d'.repeat(101)] }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: 'test', documentIds: ['a,b'] }, 'INVALID_DOCUMENT_SCOPE'],
  [{ question: {} }, 'MISSING_QUESTION'],
];

for (const route of routes) {
  for (const [index, [body, code]] of invalidInputs.entries()) {
    test(`${route}: invalid payload ${index + 1} fails before retrieval or conversation lookup`, async t => {
      const stream = t.mock.method(rag, 'retrieveAndAnswerStream', async function* () { throw Error('unexpected retrieval'); });
      const lookup = t.mock.method(conversations, 'getConversation', async () => { throw Error('unexpected lookup'); });
      const res = await request(app).post(route).send(body);
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, code);
      assert.equal(stream.mock.calls.length, 0);
      assert.equal(lookup.mock.calls.length, 0);
    });
  }
}
test('invalid guest questions do not debit the two-query allowance; valid scope survives', async t => {
  const stream = t.mock.method(rag, 'retrieveAndAnswerStream', async function* (question, opts) {
    assert.equal(question, 'x'.repeat(8000));
    assert.deepEqual(opts.documentIds, ['doc-1']);
    yield { type: 'no_info', answer: 'No evidence.' };
  });
  const send = body => request(app).post('/api/query').set('X-Guest-Id', 'security-test-guest').send(body);
  for (let i = 0; i < 3; i++) assert.equal((await send({ question: 'test', documentIds: false })).status, 400);
  for (let i = 0; i < 2; i++) assert.equal((await send({ question: 'x'.repeat(8000), documentIds: ['doc-1'] })).status, 200);
  assert.equal((await send({ question: 'valid' })).status, 403);
  assert.equal(stream.mock.calls.length, 2);
});
test('cross-origin cookie mutations are rejected before resolving a session', async t => {
  const lookup = t.mock.method(users, 'findById', async () => { throw Error('unexpected lookup'); });
  for (const headers of [{ Origin: 'https://evil.example' }, { Origin: 'null' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    const res = await request(app).post('/api/query').set('Cookie', 'session=' + signToken('owner-1')).set(headers).send({ question: 'test' });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'UNTRUSTED_ORIGIN');
  }
  assert.equal(lookup.mock.calls.length, 0);
});
test('trusted frontend, same-origin and header-only requests still work', async t => {
  t.mock.method(users, 'findById', async id => ({ id, email: 'owner@example.test' }));
  t.mock.method(rag, 'retrieveAndAnswerStream', async function* (q, opts) {
    assert.equal(opts.userId, 'owner-1');
    yield { type: 'no_info', answer: 'No evidence.' };
  });
  const token = signToken('owner-1');
  const base = () => request(app).post('/api/query').send({ question: 'test' });
  assert.equal((await base().set('Cookie', 'session=' + token).set('Origin','https://trusted.example')).status, 200);
  assert.equal((await base().set('Cookie', 'session=' + token).set('Host','same.example').set('Origin','http://same.example')).status, 200);
  assert.equal((await base().set('Authorization', 'Bearer ' + token)).status, 200);
});
test('folder assignment cannot target another owner or missing folder', async t => {
  t.mock.method(users, 'findById', async id => ({ id, email: 'owner@example.test' }));
  t.mock.method(documents, 'get', async (id, scope) => { assert.equal(scope.userId, 'owner-1'); return { id }; });
  const lookup = t.mock.method(folders, 'get', async (id, scope) => {
    assert.equal(id, 'other-folder'); assert.equal(scope.userId, 'owner-1'); return null;
  });
  const move = t.mock.method(documents, 'moveToFolder', async () => { throw Error('unexpected move'); });
  const create = t.mock.method(documents, 'create', async () => { throw Error('unexpected create'); });
  const auth = 'Bearer ' + signToken('owner-1');
  const patch = await request(app).patch('/api/documents/d1/folder').set('Authorization',auth).send({folderId:'other-folder'});
  const upload = await request(app).post('/api/documents/upload').set('Authorization',auth).field('folderId','other-folder').attach('file',Buffer.from('test'),'test.txt');
  for (const res of [patch,upload]) { assert.equal(res.status,404); assert.equal(res.body.error.code,'FOLDER_NOT_FOUND'); }
  assert.equal(lookup.mock.calls.length,2);
  assert.equal(move.mock.calls.length,0);
  assert.equal(create.mock.calls.length,0);
});
test('folder assignment rejects omitted and malformed values; null uncategorizes', async t => {
  t.mock.method(documents, 'get', async id => ({ id }));
  const lookup = t.mock.method(folders, 'get', async () => { throw Error('unexpected lookup'); });
  const move = t.mock.method(documents, 'moveToFolder', async (id, folderId) => ({ id, folderId }));
  for (const body of [{}, {folderId:[]}, {folderId:' '}]) {
    const res = await request(app).patch('/api/documents/d1/folder').send(body);
    assert.equal(res.status,400);
  }
  const res = await request(app).patch('/api/documents/d1/folder').send({folderId:null});
  assert.equal(res.status,200);
  assert.equal(res.body.folderId,null);
  assert.equal(lookup.mock.calls.length,0);
  assert.equal(move.mock.calls.length,1);
});
test('multipart fields have bounded size and count', async t => {
  const create = t.mock.method(documents, 'create', async () => { throw Error('unexpected create'); });
  const res = await request(app).post('/api/documents/upload').field('folderId','a'.repeat(1025)).attach('file',Buffer.from('test'),'test.txt');
  assert.equal(res.status,400);
  assert.equal(create.mock.calls.length,0);
});
