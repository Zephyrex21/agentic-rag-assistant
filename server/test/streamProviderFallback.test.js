const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
function inject(name, exports) {
  const id = require.resolve(path.join(__dirname, '../src/services', name));
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
process.env.GENERATION_MODEL = 'primary';
process.env.GENERATION_MODEL_FALLBACK = 'backup';
const calls = [];
let behavior, available = true;
const client = provider => ({chat:{completions:{create: async options => {
  calls.push(provider + ':' + options.model);
  assert.equal(options.messages[0].role, 'system');
  assert.match(options.messages[0].content, /Never reveal/);
  assert.equal(options.messages[1].role, 'user');
  return behavior(provider, options.model);
}}}});
inject('groqClient', {getClient:()=>client('groq')});
inject('nvidiaClient', {getClient:()=>client('nvidia'),isAvailable:()=>available,markProviderFailure:()=>{},tryAcquire:()=>available,release:()=>{},NVIDIA_FALLBACK_MODEL:process.env.NVIDIA_FALLBACK_MODEL||'nvidia/nemotron-3.5-super-vl-120b-a12b'});
const {generateAnswerStream,generateAnswer} = require('../src/services/llm');
const chunk = content => ({choices:[{delta:{content}}]});
async function* ok(){yield chunk('answer');}
async function collect(){let text='';for await(const part of generateAnswerStream('test',[])) text+=part;return text;}
test('quota failure skips same-provider backup and attempts independent fallback once', async()=>{
  calls.length=0; available=true;
  behavior=(provider)=>{if(provider==='groq')throw Object.assign(new Error('rate limit'),{status:429});return ok();};
  assert.equal(await collect(),'answer');
  assert.deepEqual(calls,['groq:primary','nvidia:'+ (process.env.NVIDIA_FALLBACK_MODEL||'nvidia/nemotron-3.5-super-vl-120b-a12b')]);
});
test('model retirement alone tries backup model before independent provider', async()=>{
  calls.length=0;
  behavior=(_provider,model)=>{if(model==='primary')throw Object.assign(new Error('decommissioned'),{status:400});return ok();};
  assert.equal(await collect(),'answer');
  assert.deepEqual(calls,['groq:primary','groq:backup']);
});
test('partial response never replays another provider',async()=>{
  calls.length=0;
  behavior=()=> (async function*(){yield chunk('partial');throw new Error('stream interrupted');})();
  await assert.rejects(collect,/stream interrupted/);
  assert.deepEqual(calls,['groq:primary']);
});
test('outage without independent provider stops after one attempt',async()=>{
  calls.length=0;available=false;
  behavior=()=>{throw new Error('network timeout');};
  await assert.rejects(collect,/network timeout/);
  assert.deepEqual(calls,['groq:primary']);
});

test('non-streaming quota failure uses NVIDIA exactly once', async()=>{
  calls.length=0; available=true;
  behavior=(provider)=>{if(provider==='groq')throw Object.assign(new Error('rate limit'),{status:429});return {choices:[{message:{content:'grounded answer'}}]};};
  assert.equal(await generateAnswer('test',[]),'grounded answer');
  assert.deepEqual(calls,['groq:primary','nvidia:'+(process.env.NVIDIA_FALLBACK_MODEL||'nvidia/nemotron-3.5-super-vl-120b-a12b')]);
});
test('NVIDIA reasoning tokens are not streamed to the user', async()=>{
  calls.length=0; available=true;
  behavior=(provider)=>{if(provider==='groq')throw new Error('network timeout');return (async function*(){yield {choices:[{delta:{reasoning_content:'hidden reasoning'}}]};yield chunk('grounded answer');})();};
  assert.equal(await collect(),'grounded answer');
});

