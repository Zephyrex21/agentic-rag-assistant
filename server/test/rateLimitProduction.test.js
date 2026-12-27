const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');

// Separate test process: exercise production middleware, not the bypass used
// by other tests. No provider clients or database are loaded.
process.env.NODE_ENV = 'production';
process.env.RATE_LIMIT_WINDOW_MS = '60000';
process.env.RATE_LIMIT_MAX = '3';
process.env.RATE_LIMIT_EXPENSIVE_MAX = '2';
const { generalLimiter, expensiveLimiter } = require('../src/middleware/rateLimit');
const app = express();
app.set('trust proxy', 1);
app.use('/api', generalLimiter);
app.post('/api/query', expensiveLimiter, (req,res) => res.json({ ok:true }));
app.get('/api/read', (req,res) => res.json({ ok:true }));
app.get('/health', (req,res) => res.json({ ok:true }));

test('production rate limiting blocks costly calls, bounds overall requests, and isolates IPs', async () => {
  const post = (ip, spoofed) => request(app).post('/api/query').set('X-Forwarded-For', spoofed ? spoofed + ', ' + ip : ip);
  const read = ip => request(app).get('/api/read').set('X-Forwarded-For',ip);
  assert.equal((await post('192.0.2.1','198.51.100.10')).status,200);
  assert.equal((await post('192.0.2.1','198.51.100.11')).status,200);
  const throttled = await post('192.0.2.1','198.51.100.12');
  assert.equal(throttled.status,429);
  assert.equal(throttled.body.error.code,'RATE_LIMITED');
  assert.ok(throttled.headers['retry-after']);
  assert.equal((await read('192.0.2.1')).status,429);
  assert.equal((await post('192.0.2.2')).status,200);
  for (let i=0;i<5;i++) assert.equal((await request(app).get('/health').set('X-Forwarded-For','192.0.2.1')).status,200);
});
