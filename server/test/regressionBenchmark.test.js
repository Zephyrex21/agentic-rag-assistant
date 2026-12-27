const test = require('node:test');
const assert = require('node:assert/strict');
const {runBenchmark} = require('../eval/regression-benchmark');
test('all generated evidence mutations and recorded live replay pass without providers', () => {
  const r=runBenchmark();
  assert.equal(r.fixtureCases,45);
  assert.equal(r.checks,226);
  assert.equal(r.passed,r.checks,JSON.stringify(r.failures));
  assert.equal(r.recordedCases.length,2);
  assert.ok(r.recordedCases.every(c=>c.passed));
});
