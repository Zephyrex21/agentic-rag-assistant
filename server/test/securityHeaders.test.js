const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
process.env.NODE_ENV = 'test';
const app = require('../src/app');
test('health and API errors use safe response headers without exposing Express', async () => {
  for(const path of ['/health', '/api/not-a-route']){
    const response = await request(app).get(path);
    assert.equal(response.headers['x-content-type-options'],'nosniff');
    assert.equal(response.headers['x-frame-options'],'DENY');
    assert.equal(response.headers['referrer-policy'],'no-referrer');
    assert.match(response.headers['cache-control'], /no-store/);
    assert.equal(response.headers['x-powered-by'], undefined);
  }
});
