import test from 'node:test';
import assert from 'node:assert/strict';
import { observation, describeStage, mountGauge } from '../axiom0-casino/floor/river-stage.js';
const now = Date.parse('2026-12-25T17:03:19Z');
const row = {primary:10.07, primaryUnit:'ft', validTime:'2026-12-25T14:30:00Z'};
const data = {lid:'KCDM7', usgsId:'06893000', status:{observed:row, forecast:{...row,primary:9.9}}};

test('fixed KC gauge, observed only, Chicago time and expiry', () => {
  const s = observation(data, now);
  assert.equal(s.feet, 10.07);
  assert.match(describeStage(s, now), /Delayed observation.*10\.07 ft.*8:30/);
  assert.match(describeStage(s, s.at), /^Observed/);
  assert.match(describeStage(s, s.at + 3600000, true), /^Cached · Delayed/);
  assert.match(describeStage(s, s.at + 21600000), /unavailable/);
  assert.equal(observation(data, s.at - 1), null);
  assert.equal(observation({...data,lid:'other'}, now), null);
  assert.equal(observation({...data,usgsId:'other'}, now), null);
  assert.equal(observation({...data,status:{forecast:row}}, now), null);
  for (const patch of [{primary:-9999},{primary:NaN},{primary:null},{primary:'12'},{primaryUnit:'m'},{validTime:'2026-12-25'},{validTime:'bad'}]) {
    assert.equal(observation({...data,status:{observed:{...row,...patch}}}, now), null);
  }
});
test('user-triggered only, cache, timeout policy, failure and offline recovery',async t=>{
  let clock=now, reads=0, respond=()=>new Response(JSON.stringify(data));
  t.mock.method(Date,'now',()=>clock);
  t.mock.method(globalThis,'fetch',async (url, options)=>{
    reads++;
    assert.equal(url,'https://api.water.noaa.gov/nwps/v1/gauges/06893000');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.ok(options.signal instanceof AbortSignal);
    return respond();
  });
  const panel=new EventTarget(), output={textContent:''}, cast=new EventTarget();
  globalThis.document=Object.assign(new EventTarget(),{hidden:false,getElementById:()=>cast});
  globalThis.window=new EventTarget();
  panel.closest=()=>null;
  const toggle=async open=>{panel.open=open;panel.dispatchEvent(new Event('toggle'));await new Promise(r=>setImmediate(r))};
  try {
    mountGauge(panel, output);
    assert.equal(reads,0);
    await Promise.all([toggle(true),toggle(true)]);
    assert.match(output.textContent,/10\.07 ft/);
    await toggle(false);await toggle(true);assert.equal(reads,1);
    clock+=900000;
    respond=()=>new Response('',{status:429});
    await toggle(true);assert.match(output.textContent,/Cached/);
    await toggle(true);assert.equal(reads,2);
    clock+=21600000;respond=()=>{throw Error('offline')};
    await toggle(true);assert.match(output.textContent,/unavailable/);
    clock+=900000;
    respond=()=>new Response(JSON.stringify({...data,status:{observed:{...row,primary:11,validTime:new Date(clock).toISOString()}}}));
    await toggle(true);assert.match(output.textContent,/Observed · 11\.00 ft/);
    cast.dispatchEvent(new Event('click'));assert.equal(panel.open,false);
  } finally {await toggle(false);delete globalThis.document;delete globalThis.window}
});
