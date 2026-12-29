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
test('folding keeps the queued provider, saves panel state and leaves the live mixer untouched', () => {
  const previous = globalThis.dispatchEvent;
  const events = [];
  const actions = [];
  const queue = [['playVideo', []]];
  const frame = {};
  const station = {
    expanded: true, set: {open: true}, ready: false, queue, frame, live: true, allowed: true, held: false,
    keep() { actions.push('save'); },
    draw() { actions.push('draw'); },
    tick() { actions.push('tick'); },
    cmd() { assert.fail('Folding must leave provider commands untouched'); },
    rest() { assert.fail('Folding must leave radio playback untouched'); },
  };
  try {
    globalThis.dispatchEvent = event => events.push(event.detail);
    Station.prototype.setExpanded.call(station, false);
    assert.equal(station.expanded, false);
    assert.equal(station.set.open, false);
    assert.equal(station.frame, frame);
    assert.equal(station.queue, queue);
    assert.deepEqual(queue, [['playVideo', []]]);
    assert.deepEqual(actions, ['save', 'draw']);
    Station.prototype.setExpanded.call(station, true);
    assert.equal(station.set.open, true);
    assert.deepEqual(actions, ['save', 'draw', 'save', 'tick', 'draw']);
    assert.deepEqual(events, [{expanded: false}, {expanded: true}]);
  } finally {
    if (previous === undefined) delete globalThis.dispatchEvent;
    else globalThis.dispatchEvent = previous;
  }
});
test('a folded live station advances its clock and issues the same provider commands as the open station', () => {
  const previous = globalThis.document, now = Date.now;
  try {
    globalThis.document = {hidden: false};
    Date.now = () => Date.parse('2026-12-26T18:00:55Z');
    function run(expanded) {
      const commands = [];
      const station = {
        live: true, allowed: true, held: false, expanded, n: -1, youtube: true, dead: new Set(),
        wave: {start() {}, stop() {}}, draw() {}, level() {},
        frameUp() { commands.push('frame'); },
        cmd(name, args) { commands.push([name, args]); },
      };
      Station.prototype.tick.call(station);
      assert.equal(station.begun, true);
      assert.equal(station.gap, false);
      assert.deepEqual(commands.map(command => Array.isArray(command) ? command[0] : command),
        ['frame', 'loadVideoById', 'unMute', 'playVideo']);
      return commands;
    }
    assert.deepEqual(run(false), run(true));
  } finally {
    Date.now = now;
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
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
  assert.match(js,/this\.expanded \? '' : ' sx8-fold'/);
  assert.doesNotMatch(js,/p\.style\.maxHeight|this\.dock\(Q|this\.scan\(W/);
  assert.match(css,/\.sx8\.sx8-fold\{[^}]*pointer-events:none/);
  assert.match(phone,/'MUSIC', '#car-radio,\.bb-jukebox,\.sx8-dock'/);
  assert.match(phone,/setExpanded\(false\)/);
});
