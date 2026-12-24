import test from 'node:test';
import assert from 'node:assert/strict';
import {DragHub, GIVE_UP_MS, NO_SHOW_MS} from './src/drag-hub.ts';
import * as D from './src/drag-core.mjs';

function strip() {
  let clock = 1_800_000_000_000, id = 0; const socks = [], ctx = {acceptWebSocket() {}, getWebSockets: (t) => (t === 'drag' ? [...socks] : [])}, hub = new DragHub(ctx, () => clock, () => 0.5);
  const sit = (name) => { const s = {name, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.att); }}; s.att = {hub: 'drag', id: 'p' + ++id, name: 'Racer', car: 'orbiter', q: 'idle', since: 0, code: '', foe: '', ready: false, at: 0, ev: [], res: null, wins: 0, beat: 0, n: 0, w: 0}; socks.push(s);
    s.say = (m) => hub.message(s, JSON.stringify(m)); s.last = (t) => s.sent.filter((m) => m.t === t).at(-1); s.drop = () => { hub.close(s); socks.splice(socks.indexOf(s), 1); }; return s; };
  return {hub, sit, at: (ms) => { clock = ms; }, pass: (ms) => { clock += ms; }, now: () => clock};
}
/** Drives a car the way a person would, over the wire. */
function drive(S, me, car, react, points = 0.95) { const green = me.last('race').at, run = new D.Run(car); const put = (k, n) => { const e = run.press(k, n); if (e) { S.at(green + e.n * 1000 / D.HZ + 60); me.say({t: 'e', k: e.k, n: e.n}); } }; put('go', Math.floor(react * D.HZ)); while (run.racer.time === null) { run.advance(run.n + 1); if (run.racer.gear < 4 && run.racer.rpm > points && !run.racer.gap) put('shift', run.n); if (run.racer.s > 60 && run.racer.burst === D.BURST && !run.racer.burning) put('fire', run.n); } S.at(green + run.n * 1000 / D.HZ + 60); me.say({t: 'done'}); return run.racer; }
function matched(S, a, b, x = {}, y = {}) { a.say({t: 'find', name: 'Ann', car: 'orbiter', ...x}); b.say({t: 'find', name: 'Bo', car: 'valkyrie', ...y}); a.say({t: 'ready'}); b.say({t: 'ready'}); }

test('a run is its presses: late news replays to exactly the same car', () => {
  const live = new D.Run('interceptor'), late = new D.Run('interceptor'); for (const [k, n] of [['go', 20], ['shift', 260], ['shift', 520], ['fire', 530], ['shift', 900], ['shift', 1500]]) { live.advance(n); const e = live.press(k, n); assert.ok(e); late.advance(n + 70); late.hear(e.k, e.n); }
  live.advance(4000); late.advance(4000); assert.ok(live.racer.time > 6); assert.deepEqual([live.racer.time, live.racer.s, live.racer.v, live.racer.gear], [late.racer.time, late.racer.s, late.racer.v, late.racer.gear]);
  assert.equal(new D.Run('orbiter').press('shift', 10), null, 'no shifting a parked car'); const r = new D.Run('orbiter'); r.press('go', 0); assert.equal(r.press('go', 5), null); assert.ok(new D.Run('orbiter').press('go', -40).n < 0, 'a red light is a real run');
});
test('two strangers are paired, race, and hear the same verdict from both sides', () => {
  const S = strip(), a = S.sit(), b = S.sit(), c = S.sit(); c.say({t: 'host', name: 'Cy', car: 'dually'}); matched(S, a, b);
  assert.deepEqual(a.last('race').foe, {name: 'Bo', car: 'valkyrie'}); assert.equal(a.last('race').at, b.last('race').at); assert.ok(!c.last('found'), 'someone waiting on a friend is left alone');
  const green = a.last('race').at, ra = drive(S, a, 'orbiter', 0.12), rb = drive(S, b, 'valkyrie', 0.5, 0.8); void green; const x = a.last('result'), y = b.last('result');
  assert.equal(x.how, 'win'); assert.equal(y.how, 'lose'); assert.deepEqual(x.me, y.foe); assert.ok(Math.abs(x.me.time - ra.time) < 1e-9); assert.ok(Math.abs(y.me.time - rb.time) < 1e-9); assert.deepEqual([x.wins, y.wins], [[1, 0], [0, 1]]);
  assert.equal(b.sent.filter((m) => m.t === 'e').length, 6, 'and saw every press');
  a.say({t: 'again', car: 'dually'}); assert.equal(b.last('rematch').car, 'dually'); assert.equal(a.sent.filter((m) => m.t === 'race').length, 1); b.say({t: 'again'}); assert.equal(b.last('race').foe.car, 'dually'); assert.deepEqual(b.last('race').wins, [0, 1]);
});
test('a red light loses to a slow clean run, and quick reactions beat quick cars', () => { const S = strip(), a = S.sit(), b = S.sit(); matched(S, a, b, {}, {car: 'dually'}); drive(S, a, 'orbiter', -0.05); drive(S, b, 'dually', 0.9, 0.75); assert.equal(a.last('result').how, 'lose'); assert.ok(a.last('result').me.left < 0); assert.equal(b.last('result').how, 'win'); assert.equal(D.verdict({left: 0.1, time: 9}, {left: 0.1, time: 9}), 'tie'); assert.equal(D.verdict(null, null), 'tie'); });
test('cheating: no made-up times, no presses from the future or worked out afterwards, no swapping cars', () => {
  const S = strip(), a = S.sit(), b = S.sit(); matched(S, a, b); const green = a.last('race').at, ev = () => a.att.ev.length;
  a.say({t: 'done', time: 1, res: {left: 0, time: 1}}); assert.equal(a.att.res, null); S.at(green + 100); a.say({t: 'e', k: 'shift', n: 10}); assert.equal(ev(), 0, 'go comes first'); a.say({t: 'e', k: 'go', n: 240}); assert.equal(ev(), 0, 'not from the future'); a.say({t: 'e', k: 'go', n: 10}); a.say({t: 'e', k: 'go', n: 12}); assert.equal(ev(), 1);
  a.say({t: 'done'}); assert.equal(a.att.res, null, 'nobody finishes in a tenth of a second'); S.at(green + 6000); a.say({t: 'e', k: 'shift', n: 300}); assert.equal(ev(), 1, 'four seconds late is not a shift'); for (const n of [1.5, '9', NaN, -9999, 1e9, null]) a.say({t: 'e', k: 'shift', n}); a.say({t: 'e', k: 'win', n: 1440}); assert.equal(ev(), 1);
  a.say({t: 'e', k: 'shift', n: 1430}); a.say({t: 'e', k: 'shift', n: 1400}); assert.equal(ev(), 2, 'nothing goes back in time'); a.say({t: 'again', car: 'interceptor'}); assert.equal(a.att.car, 'orbiter'); assert.ok(!b.sent.some((m) => m.t === 'e' && m.n === 300));
  const junk = S.sit(); for (const raw of ['', 'null', '[]', '{', '7', '"x"', '{"t":{}}', '{"t":"join","code":{}}', 'x'.repeat(400)]) S.hub.message(junk, raw); S.hub.message(junk, new ArrayBuffer(4)); assert.equal(junk.att.q, 'idle');
  for (let i = 0; i < 200; i++) junk.say({t: 'ping', c: i}); assert.ok(junk.sent.filter((m) => m.t === 'pong').length <= 60, 'a flood is ignored');
});
test('walking away: no-shows lose, leavers lose, stalled cars lose, sleepers lose their place', () => {
  let S = strip(), a = S.sit(), b = S.sit(); matched(S, a, b); const green = a.last('race').at; drive(S, a, 'orbiter', 0.2); assert.equal(a.last('result'), undefined); S.at(green + NO_SHOW_MS + 50); a.say({t: 'done'}); assert.equal(a.last('result').how, 'win'); assert.equal(b.last('result').me, null);
  S = strip(); a = S.sit(); b = S.sit(); matched(S, a, b); S.at(a.last('race').at + 900); b.drop(); assert.deepEqual([a.last('gone').won, a.att.q], [true, 'idle']);
  S = strip(); a = S.sit(); b = S.sit(); matched(S, a, b); const g = a.last('race').at; S.at(g + 200); b.say({t: 'e', k: 'go', n: 24}); drive(S, a, 'orbiter', 0.3); S.at(g + GIVE_UP_MS + 50); a.say({t: 'done'}); assert.equal(a.last('result').how, 'win');
  S = strip(); a = S.sit(); b = S.sit(); const c = S.sit(); a.say({t: 'find'}); b.say({t: 'find'}); b.say({t: 'ready'}); assert.equal(b.last('race'), undefined); b.say({t: 'find'}); assert.ok(a.last('dropped')); assert.equal(a.att.q, 'idle'); c.say({t: 'find'}); assert.ok(c.last('found') && b.att.foe === c.att.id);
  S = strip(); a = S.sit(); b = S.sit(); matched(S, a, b); a.say({t: 'cancel'}); assert.equal(b.att.q, 'idle'); a.say({t: 'e', k: 'go', n: 0}); assert.equal(a.att.ev.length, 0);
});
test('a friend\u2019s invite works once, for that friend, and names are cleaned', () => {
  const S = strip(), a = S.sit(), b = S.sit(), c = S.sit(); a.say({t: 'host', name: '<img src=x>', car: 'crewcab'}); const code = a.last('hosting').code; assert.match(code, /^[A-Z2-9]{5}$/); assert.equal(a.att.name, 'Racer'); b.say({t: 'join', code: 'ZZZZZ'}); assert.ok(b.last('nocode')); b.say({t: 'join', code: code.toLowerCase(), name: '  Bo Diesel ', car: 'nope'}); assert.deepEqual(a.last('found').foe, {name: 'Bo Diesel', car: 'orbiter'}); c.say({t: 'join', code}); assert.ok(c.last('nocode'));
  a.say({t: 'join', code: ''}); assert.ok(a.last('nocode'), 'an empty code opens nothing');
});
