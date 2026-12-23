import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAX_GUESTS, TourHub} from './src/tour-hub.ts';
import * as T from './src/tour-core.mjs';
const {GUIDE, GUIDE_THEMES, HISTORY, HISTORY_THEMES} = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/kc-tour-data.js').toString('base64'));

function town() {
  let clock = T.EVERY * 6_000_000 + 60_000, id = 0; const socks = [], ctx = {acceptWebSocket() {}, getWebSockets: (t) => (t === 'tour' ? [...socks] : [])}, hub = new TourHub(ctx, () => clock);
  const sit = (name, x = 10, z = 10) => { const s = {sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.att); }, close() {}}; s.att = {hub: 'tour', id: 'p' + ++id, name, m: 'walk', x, y: 0, z, r: 0, dep: -1, seat: -1, of: '', open: false, w: 0, n: 0, said: 0}; socks.push(s);
    s.say = (m) => hub.message(s, typeof m === 'string' ? m : JSON.stringify(m)); s.last = (t) => s.sent.filter((m) => m.t === t).at(-1); s.count = (t) => s.sent.filter((m) => m.t === t).length; s.drop = () => { socks.splice(socks.indexOf(s), 1); hub.close(s); }; s.at = (m, x, z) => s.say({t: 'pos', m, x, y: 0, z, r: 0}); return s; };
  return {sit, pass: (ms) => { clock += ms; }, dep: () => T.buses(clock).at(-1), now: () => clock};
}

test('the bus keeps to the clock: smooth, forward, every stop, then done', () => {
  const n = 6_000_000, seen = new Set(); let was = 0, end = null; for (let ms = T.leaves(n) - 60_000; ms < T.leaves(n) + T.TRIP + 1000; ms += 500) { const a = T.busAt(n, ms); assert.ok(a.s >= was - 1e-6 && a.s - was <= T.SPEED * 0.5 + 0.01, `${was} -> ${a.s}`); was = a.s; if (a.stop !== null && a.stop !== undefined) seen.add(a.stop); end = a.state; }
  assert.equal(end, 'done'); assert.equal(seen.size, T.STOPS.length); assert.ok(T.buses(T.leaves(n)).length >= 6); assert.ok(Math.abs(was - T.LENGTH) < 5);
});
test('the wing: glides down, climbs on the motor, turns, and does not go through the ground', () => {
  let g = {x: 0, y: 200, z: 0, yaw: 0, v: 11, vy: 0, bank: 0}; for (let i = 0; i < 200; i++) g = T.stepGlide(g, 0.05, {ahead: 0, turn: 0, up: false, brake: false}, 0); assert.ok(g.y < 199 && g.y > 150, 'sinks gently ' + g.y); assert.ok(Math.hypot(g.x, g.z) > 60);
  const low = g.y; for (let i = 0; i < 200; i++) g = T.stepGlide(g, 0.05, {ahead: 0, turn: 1, up: true, brake: false}, 0); assert.ok(g.y > low + 5); assert.ok(Math.abs(g.yaw) > 0.5); for (let i = 0; i < 8000; i++) g = T.stepGlide(g, 0.05, {ahead: 0, turn: 0, up: false, brake: true}, 0); assert.ok(g.y >= 0 && Number.isFinite(g.x));
});
test('strangers share a bus: own seats, a full bus says so, an old bus is gone', () => {
  const S = town(), dep = S.dep(), all = Array.from({length: T.SEATS + 1}, (_, i) => S.sit('R' + i)); for (const s of all) s.say({t: 'board', dep}); const seats = all.slice(0, T.SEATS).map((s) => s.last('boarded').seat); assert.equal(new Set(seats).size, T.SEATS); assert.equal(all.at(-1).last('nobus').why, 'full'); assert.equal(all[0].last('riders').list.length, T.SEATS);
  all[3].say({t: 'off'}); assert.equal(all[0].last('riders').list.length, T.SEATS - 1); all.at(-1).say({t: 'board', dep}); assert.equal(all.at(-1).last('boarded').seat, seats[3]); all.at(-1).say({t: 'board', dep: dep - 50}); assert.equal(all.at(-1).last('nobus').why, 'gone'); all.at(-1).say({t: 'board', dep: dep + 9}); assert.equal(all.at(-1).count('nobus'), 3); all[0].drop(); assert.equal(all[1].last('riders').list.length, T.SEATS - 1); assert.equal(all[1].last('tally').online, T.SEATS);
});
test('two to a car: only an open seat, only one friend, and everybody is told when it ends', () => {
  const S = town(), a = S.sit('Ann'), b = S.sit('Bo'), c = S.sit('Cy'); a.at('280zx', 0, 0); b.say({t: 'seat', of: 'p1'}); assert.equal(b.count('noseat'), 1, 'closed seat'); a.say({t: 'open', on: true}); a.at('280zx', 1, 0); assert.equal(b.last('pos').open, true);
  b.say({t: 'seat', of: 'p1'}); assert.equal(b.last('riding').name, 'Ann'); assert.equal(a.last('passenger').name, 'Bo'); c.say({t: 'seat', of: 'p1'}); assert.equal(c.count('noseat'), 1); a.at('280zx', 5000, 0); assert.equal(b.last('pos').x, 5000, 'the passenger goes too'); b.at('walk', 9, 9); assert.equal(b.att.m, 'pass', 'a passenger cannot wander off without getting out');
  a.say({t: 'pos', m: '280zx', x: 5000, y: 0, z: 0, r: 0, o: true}); assert.equal(b.last('pos').with, 'Bo'); a.at('walk', 5000, 0); assert.equal(b.count('out'), 1); assert.equal(a.last('passenger').id, null); a.at('transam', 0, 0); a.say({t: 'open', on: true}); b.say({t: 'seat', of: 'p1'}); a.say({t: 'board', dep: S.dep()}); assert.equal(b.count('out'), 2); assert.equal(b.att.of, '');
  a.say({t: 'off'}); a.at('challenger', 0, 0); a.say({t: 'open', on: true}); b.say({t: 'seat', of: 'p1'}); a.drop(); assert.equal(b.count('out'), 3); assert.ok(c.last('gone')); c.at('cycle', 0, 0); c.say({t: 'open', on: true}); b.say({t: 'seat', of: 'p3'}); assert.equal(b.last('noseat') && b.att.of, '', 'no passenger on a bicycle');
});
test('who hears whom: neighbours and busmates, not the whole city; clean words; no flooding; junk ignored', () => {
  const S = town(), a = S.sit('Ann'), b = S.sit('Bo', 100, 0), c = S.sit('Cy', 9000, 0); a.at('walk', 0, 1); assert.equal(b.count('pos'), 1); assert.equal(c.count('pos'), 0); a.say({t: 'say', text: 'hello'}); assert.equal(b.last('say').text, 'hello'); assert.equal(c.count('say'), 0); a.say({t: 'say', text: 'again'}); assert.equal(b.count('say'), 1, 'one line at a time'); S.pass(2000);
  a.say({t: 'say', text: 'see https://spam.example now'}); assert.equal(b.last('say').text, 'see [hidden] now'); for (const [said, heard] of [['call 816-555-0143 ok', 'call [hidden] ok'], ['me@home.org', '[hidden]'], ['Built in 1914, 217 feet up. The Vine.', 'Built in 1914, 217 feet up. The Vine.']]) { S.pass(2000); a.say({t: 'say', text: said}); assert.equal(b.last('say').text, heard); } for (const junk of ['{', 'null', '[]', '{"t":"pos"}', '{"t":"pos","m":"bus","x":0,"y":0,"z":0,"r":0}', '{"t":"board"}', '{"t":"seat"}', '{"t":"say","text":5}', 'x'.repeat(500)]) a.say(junk); a.at('walk', 1e9, 0); assert.ok(Math.abs(a.att.x) < 100);
  const n = b.count('pos'); S.pass(20_000); for (let i = 0; i < 200; i++) a.at('walk', i / 10, 0); assert.ok(b.count('pos') - n <= 80); assert.ok(MAX_GUESTS >= 100);
});
test('every place has a theme, a name and a note, and mapped ones are in the city', () => {
  for (const [list, themes] of [[HISTORY, HISTORY_THEMES], [GUIDE, GUIDE_THEMES]]) { assert.ok(list.length >= 99); for (const p of list) { assert.ok(themes[p.theme] && p.name && p.note.length > 15, p.name); if (Array.isArray(p.at)) assert.ok(p.at[0] > 38.8 && p.at[0] < 39.4 && p.at[1] < -94.3 && p.at[1] > -94.8, p.name); } assert.equal(new Set(list.map((p) => p.name)).size, list.length); for (const t of themes.keys()) assert.ok(list.some((p) => p.theme === t)); }
  const js = readFileSync('axiom0-casino/floor/kc-tour.js', 'utf8'); assert.ok(!/innerHTML/.test(js), 'names and chat go in as text'); assert.ok(/play credits/i.test(js));
});
