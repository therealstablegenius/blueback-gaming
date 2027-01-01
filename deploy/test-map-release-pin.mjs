import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectCandidate, sha256, hashResponse, verifyPublished } from './map-release-pin.mjs';
const files = {'kc-3d.js': Buffer.from('visiphone createKCSky openBigBlue createOnTheBeat'), 'kc-3d.html': Buffer.from('<script src="kc-3d.js"></script>')};
const pins = Object.fromEntries(Object.entries(files).map(([f,v]) => [f,sha256(v)]));
test('reviewed combined build passes; stale weather-only build is rejected even if its hash matches', () => {
  assert.doesNotThrow(() => inspectCandidate(files,pins));
  const stale = {...files, 'kc-3d.js': Buffer.from('createKCSky openBigBlue createOnTheBeat')};
  assert.throws(() => inspectCandidate(stale,{...pins,'kc-3d.js':sha256(stale['kc-3d.js'])}), /missing Visiphone/);
});
test('hashes and required modules are mandatory', () => {
  assert.throws(() => inspectCandidate(files,{}), /invalid reviewed/);
  assert.throws(() => inspectCandidate({...files,'kc-3d.js':Buffer.concat([files['kc-3d.js'],Buffer.from(' stale')])},pins), /hash mismatch/);
  const noWeather = {...files,'kc-3d.js':Buffer.from('visiphone openBigBlue createOnTheBeat')};
  assert.throws(() => inspectCandidate(noWeather,pins), /missing live KC weather/);
});
test('bounded streaming hashes the full body, rejects missing/empty/oversize assets', async () => {
  assert.equal(await hashResponse(new Response(files['kc-3d.js'])), pins['kc-3d.js']);
  await assert.rejects(hashResponse(new Response('x',{status:404})), /HTTP status/);
  await assert.rejects(hashResponse(new Response('')), /Empty/);
  await assert.rejects(hashResponse(new Response(Buffer.alloc(8*1024*1024+1))), /safe streaming limit/);
});
test('published check is read-only and catches wrong bytes', async () => {
  const observed=[];
  await verifyPublished('https://bluebackgaming.com',pins,async (url,opts)=>{
    observed.push({url:String(url),method:opts.method});
    return new Response(files[url.pathname.split('/').at(-1)]);
  });
  assert.equal(observed.length,2); assert.ok(observed.every(x=>x.method===undefined));
  await assert.rejects(verifyPublished('https://bluebackgaming.com',pins,async()=>new Response('stale')), /Live map hash mismatch/);
});
