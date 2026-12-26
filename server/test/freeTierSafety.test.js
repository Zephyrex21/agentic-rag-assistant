const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const { EventEmitter } = require('node:events');
const { createQueryAdmission } = require('../src/middleware/queryAdmission');
const { memoizeQueryEmbedding, runWithQueryEmbeddingMemo } = require('../src/services/queryEmbeddingMemo');
const { canRunDeepHealth, createDeepHealthCache } = require('../src/services/deepHealthPolicy');

test('embedding memo deduplicates parallel and sequential exact queries but isolates requests', async () => {
  let calls = 0;
  const embed = (q) => memoizeQueryEmbedding(q, async () => [++calls]);
  await runWithQueryEmbeddingMemo(async () => {
    assert.deepEqual(await Promise.all([embed('x'), embed('x')]), [[1], [1]]);
    assert.deepEqual(await embed('x'), [1]);
    assert.deepEqual(await embed('X'), [2]);
  });
  await runWithQueryEmbeddingMemo(async () => assert.deepEqual(await embed('x'), [3]));
  assert.deepEqual(await embed('x'), [4]);
});

test('embedding failures are not retained', async () => {
  await runWithQueryEmbeddingMemo(async () => {
    await assert.rejects(memoizeQueryEmbedding('x', async () => { throw new Error('temporary'); }));
    assert.deepEqual(await memoizeQueryEmbedding('x', async () => [1]), [1]);
  });
});

test('admission rejects before guest debit and releases after completion', async () => {
  const app = express();
  const admission = createQueryAdmission(1);
  let debit = 0;
  let release, started;
  const waiting = new Promise((resolve) => { release = resolve; });
  const ready = new Promise((resolve) => { started = resolve; });
  app.post('/', admission.reserve, (req, res, next) => { debit++; next(); }, admission.run(async (req, res) => {
    started(); await waiting; res.json({ ok: true });
  }));
  const first = request(app).post('/').then((res) => res);
  await ready;
  const busy = await request(app).post('/');
  assert.equal(busy.status, 429);
  assert.equal(busy.body.error.code, 'AI_BUSY');
  assert.equal(debit, 1);
  assert.equal(busy.headers['retry-after'], '5');
  release();
  assert.equal((await first).status, 200);
  assert.equal((await request(app).post('/')).status, 200);
});

test('admission keeps a disconnected running request reserved until work stops; releases rejected guest', async () => {
  const admission = createQueryAdmission(1);
  function response() {
    const res = new EventEmitter();
    res.set = () => res; res.status = (code) => { res.code = code; return res; }; res.json = () => res;
    return res;
  }
  const req = {}, res = response();
  admission.reserve(req, res, () => {});
  let finish;
  const work = admission.run(() => new Promise((resolve) => { finish = resolve; }))(req, res, assert.fail);
  res.emit('close');
  const busy = response();
  admission.reserve({}, busy, assert.fail);
  assert.equal(busy.code, 429);
  finish(); await work;
  const rejected = response();
  admission.reserve({}, rejected, () => rejected.emit('finish'));
  let admitted = false;
  admission.reserve({}, response(), () => { admitted = true; });
  assert.equal(admitted, true);
});

test('deep diagnostics enforce secret in production and when explicitly configured', () => {
  assert.equal(canRunDeepHealth(undefined, undefined, true), false);
  assert.equal(canRunDeepHealth(undefined, undefined, false), true);
  assert.equal(canRunDeepHealth('wrong', 'secret', true), false);
  assert.equal(canRunDeepHealth('secret', 'secret', true), true);
  assert.equal(canRunDeepHealth(undefined, 'secret', false), false);
});

test('deep diagnostics coalesce calls, reuse TTL, and retry after expiry', async () => {
  let calls = 0, clock = 0;
  const check = createDeepHealthCache(async () => ++calls, 100, () => clock);
  assert.deepEqual(await Promise.all([check(), check()]), [1, 1]);
  assert.equal(await check(), 1);
  clock = 100;
  assert.equal(await check(), 2);
});

test('deep diagnostics recover from unexpected errors without caching rejection', async () => {
  let calls = 0;
  const check = createDeepHealthCache(async () => {
    if (++calls === 1) throw new Error('failed');
    return 'ok';
  });
  await assert.rejects(check());
  assert.equal(await check(), 'ok');
});
