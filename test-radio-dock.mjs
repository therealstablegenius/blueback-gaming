// Focused offline tests: source assets only, never fetch or play external music.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const floor='axiom0-casino/floor/',dir=mkdtempSync(join(tmpdir(),'bb-dock-'));
writeFileSync(join(dir,'package.json'),'{"type":"module"}');
for(const file of ['sexchun8.js','sexchun8-lines.js','bb-music.js'])writeFileSync(join(dir,file),readFileSync(floor+file));
const {Station}=await import(pathToFileURL(join(dir,'sexchun8.js')).href);
const {Jukebox}=await import(pathToFileURL(join(dir,'bb-music.js')).href);
test.after(()=>rmSync(dir,{recursive:true,force:true}));
// The December 27 station change keeps live audio running when the panel folds.
// The station switch and master mute are still responsible for stopping it.
test('folding saves the choice without interrupting an active station', t => {
  const events = [], writes = [], frame = {}, queue = [['playVideo', []]];
  const old = globalThis.dispatchEvent;
  t.after(() => { if (old === undefined) delete globalThis.dispatchEvent; else globalThis.dispatchEvent = old; });
  globalThis.dispatchEvent = e => events.push([e.type, e.detail]);
  const s = {
    set: { on: true, open: true }, expanded: true, live: true, allowed: true, held: false,
    frame, queue, keep() { writes.push(this.set.open); }, draw() { this.drawn = true; },
    tick() { this.ticks = (this.ticks ?? 0) + 1; },
    cmd() { assert.fail('folding sent a playback command'); },
    rest() { assert.fail('folding stopped playback'); },
  };
  Station.prototype.setExpanded.call(s, false);
  Station.prototype.setExpanded.call(s, false);
  assert.equal(s.expanded, false);
  assert.equal(s.live, true);
  assert.equal(s.frame, frame);
  assert.deepEqual(s.queue, [['playVideo', []]]);
  assert.equal(s.drawn, true);
  assert.deepEqual(writes, [false]);
  Station.prototype.setExpanded.call(s, true);
  assert.equal(s.ticks, 1);
  assert.deepEqual(writes, [false, true]);
  assert.deepEqual(events, [['blueback-music-panel', { expanded: false }], ['blueback-music-panel', { expanded: true }]]);
});

test('folded station follows the same clock and never loads a provider when off, muted or held', t => {
  const old = globalThis.document;
  t.after(() => { if (old === undefined) delete globalThis.document; else globalThis.document = old; });
  globalThis.document = { hidden: false };
  t.mock.method(Date, 'now', () => Date.parse('2026-12-26T18:00:55Z'));
  function run(expanded, overrides = {}) {
    const events = [];
    const s = {
      live: true, allowed: true, held: false, expanded, n: -1, youtube: true, dead: new Set(),
      wave: { start() { events.push('wave'); } }, draw() {}, level() {},
      frameUp() { events.push('request'); }, cmd(name) { events.push(name); },
      fillGap: Station.prototype.fillGap, ...overrides,
    };
    Station.prototype.tick.call(s);
    Station.prototype.tick.call(s);
    return events;
  }
  const folded = run(false);
  assert.deepEqual(folded, run(true));
  assert.deepEqual(folded, ['request', 'loadVideoById', 'unMute', 'playVideo']);
  for (const state of [{live:false}, {allowed:false}, {held:true}]) assert.deepEqual(run(false, state), []);
  const local = run(false, {youtube:false});
  assert.ok(local.includes('wave') && !local.includes('request'));
  globalThis.document.hidden = true;
  assert.deepEqual(run(false), []);
});

test('immediate master mute discards delayed playback and stops both audio sources', () => {
  const calls = [];
  const s = { frame:{}, ready:false, queue:[['playVideo', []]], talking:true,
    wave:{stop(immediate){assert.equal(immediate,true);calls.push('wave');}},
    voice:{pause(){calls.push('voice');}}, cmd(c){calls.push(c);} };
  Station.prototype.rest.call(s, true);
  assert.deepEqual(s.queue, []);
  assert.deepEqual(calls, ['wave','mute','pauseVideo','voice']);
  assert.equal(s.talking,false);
});
test('legacy location jukebox waits behind the same Music button',()=>{
  const old=globalThis.BBStation;
  try{
    globalThis.BBStation={on:false,expanded:false};
    const j=new Jukebox({classList:{contains:()=>true}});j.warmUp=()=>{throw Error('no hidden media creation')};
    const artist=j.play('amy',50);assert.ok(artist);assert.equal(j.pending,'amy');assert.equal(j.lastVol,50);assert.equal(j.frame,null);
    j.stop();assert.equal(j.pending,null);assert.equal(j.artist,null);
  }finally{if(old===undefined)delete globalThis.BBStation;else globalThis.BBStation=old;}
});
test('phone adopts the shared boombox into the Music tab; no radio-imposed layout changes',()=>{
  const js=readFileSync(floor+'sexchun8.js','utf8'),css=readFileSync(floor+'sexchun8.css','utf8'),phone=readFileSync(floor+'phone-hud.js','utf8');
  assert.match(js,/anchor\.setAttribute\('aria-controls','sx8-boombox'\)/);
  assert.match(js,/anchor\.setAttribute\('aria-expanded',String\(this\.expanded\)\)/);
  assert.match(js,/this\.expanded \? '' : ' sx8-fold'/);
  assert.doesNotMatch(js,/p\.style\.maxHeight|this\.dock\(Q|this\.scan\(W/);
  assert.match(css,/\.sx8\.sx8-fold\{[^}]*pointer-events:none/);
  assert.match(css,/\.sx8-fold \.sx8-close\{display:none\}/);
  assert.match(phone,/'MUSIC', '#car-radio,\.bb-jukebox,\.sx8-dock'/);
  assert.match(phone,/setExpanded\(false\)/);
});
