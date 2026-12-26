const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
process.env.NODE_ENV='test';
process.env.ENABLE_PRIVATE_GUEST_SESSIONS='true';
process.env.GUEST_DEMO_DOCUMENT_IDS='public-doc';
const app = require('../src/app');
const conversationStore = require('../src/db/conversationStore');
const documents = require('../src/db/documentStore');
const idA='6a10995a-8255-41a1-a213-68eabce97a30';
const idB='6a10995a-8255-41a1-a213-68eabce97a31';
test('guest conversation lists are scoped to distinct non-reversible session keys',async t=>{
  const keys=[];
  t.mock.method(conversationStore,'listConversations',async options=>{keys.push(options.guestKey);return [];});
  assert.equal((await request(app).get('/api/conversations').set('X-Guest-Id',idA)).status,200);
  assert.equal((await request(app).get('/api/conversations').set('X-Guest-Id',idB)).status,200);
  assert.notEqual(keys[0],keys[1]);
  assert.notEqual(keys[0],idA);
  assert.equal((await request(app).get('/api/conversations')).status,400);
});
test('private demo restricts document listing and guest mutations',async t=>{
  t.mock.method(documents,'list',async()=>[{id:'public-doc',filename:'Example'},{id:'private-doc',filename:'Private'}]);
  const response=await request(app).get('/api/documents').set('X-Guest-Id',idA);
  assert.equal(response.status,200);
  assert.deepEqual(response.body.documents.map(d=>d.id),['public-doc']);
  assert.equal((await request(app).delete('/api/documents/public-doc').set('X-Guest-Id',idA)).status,403);
});
