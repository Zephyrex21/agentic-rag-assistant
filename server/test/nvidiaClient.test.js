const test = require('node:test');
const assert = require('node:assert/strict');
const nvidia = require('../src/services/nvidiaClient');

test('NVIDIA requires a key, opt-in, and production licensing; single lease and cooldown', () => {
  const previous = {...process.env};
  try {
    process.env.NODE_ENV = 'production';
    process.env.NVIDIA_API_KEY = 'fake-test-key';
    process.env.NVIDIA_FALLBACK_ENABLED = 'true';
    delete process.env.NVIDIA_FALLBACK_LICENSED;
    assert.equal(nvidia.getClient(), null);
    assert.equal(nvidia.isAvailable(), false);
    process.env.NODE_ENV = 'test';
    assert.equal(nvidia.isAvailable(), true);
    assert.equal(nvidia.tryAcquire(), true);
    assert.equal(nvidia.tryAcquire(), false);
    nvidia.release();
    process.env.NVIDIA_FALLBACK_ENABLED = 'false';
    assert.equal(nvidia.isAvailable(), false);
    process.env.NVIDIA_FALLBACK_ENABLED = 'true';
    delete process.env.NVIDIA_API_KEY;
    assert.equal(nvidia.isAvailable(), false);
    process.env.NVIDIA_API_KEY = 'fake-test-key';
    process.env.NODE_ENV = 'production';
    process.env.NVIDIA_FALLBACK_LICENSED = 'true';
    assert.equal(nvidia.isAvailable(), true);
    assert.equal(nvidia.getClient().baseURL, 'https://integrate.api.nvidia.com/v1');
    nvidia.markProviderFailure({status:429});
    assert.equal(nvidia.isAvailable(), false);
  } finally {
    for (const k of ['NODE_ENV','NVIDIA_API_KEY','NVIDIA_FALLBACK_ENABLED','NVIDIA_FALLBACK_LICENSED']) {
      if (previous[k] === undefined) delete process.env[k]; else process.env[k] = previous[k];
    }
  }
});
