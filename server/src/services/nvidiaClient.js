const OpenAI = require('openai');
const NVIDIA_FALLBACK_MODEL = process.env.NVIDIA_FALLBACK_MODEL || 'nvidia/nemotron-3.5-super-vl-120b-a12b';

// NVIDIA-hosted free API access is for development/testing. Public production
// requires appropriate licensing. Fail closed, even when a key is present.
let client = null;
let unavailableUntil = 0;
let inFlight = false;
function isConfigured() { return Boolean(process.env.NVIDIA_API_KEY?.trim()); }
function isEnabled() {
  return isConfigured() && process.env.NVIDIA_FALLBACK_ENABLED === 'true' &&
    (process.env.NODE_ENV !== 'production' || process.env.NVIDIA_FALLBACK_LICENSED === 'true');
}
function isAvailable() { return isEnabled() && !inFlight && Date.now() >= unavailableUntil; }
function markProviderFailure(err) {
  const status = err?.status;
  const delay = [401,402,403,404].includes(status) ? 300000 : status === 429 ? 60000 : 30000;
  unavailableUntil = Math.max(unavailableUntil, Date.now() + delay);
}
function getClient() {
  if (!isEnabled()) return null;
  if (!client) client = new OpenAI({
    apiKey: process.env.NVIDIA_API_KEY.trim(),
    baseURL: 'https://integrate.api.nvidia.com/v1',
    timeout: 25000,
    maxRetries: 0,
  });
  return client;
}
function tryAcquire() {
  if (!isAvailable()) return false;
  inFlight = true;
  return true;
}
function release() { inFlight = false; }
module.exports = { getClient, isConfigured, isEnabled, isAvailable, markProviderFailure, tryAcquire, release, NVIDIA_FALLBACK_MODEL };
