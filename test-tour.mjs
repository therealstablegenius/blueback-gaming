import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAX_GUESTS, TourHub} from './src/tour-hub.ts';
import {openStore} from './local.mjs';
import * as T from './src/tour-core.mjs';
const {GUIDE, GUIDE_THEMES, HISTORY, HISTORY_THEMES} = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/kc-tour-data.js').toString('base64'));

function town() {
  let clock = T.EVERY * 500_000 - 60_000, id = 0; const socks = [], ctx = {acceptWebSocket() {}, getWebSockets: (t) => (t === 'tour' ? [...socks] : [])}, hub = new TourHub(ctx, openStore(), () => clock);
  const sit = (name, x = 10, z = 10) => { const s = {sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.att); }, close() {}}; s.att = {hub: 'tour', id: 'p' + ++id, name, m: 'walk', x, y: 0, z, r: 0, dep: -1, seat: -1, of: '', open: false, w: 0, n: 0, said: 0}; socks.push(s);
    s.say = (m) => hub.message(s, typeof m === 'string' ? m : JSON.stringify(m)); s.last = (t) => s.sent.filter((m) => m.t === t).at(-1); s.count = (t) => s.sent.filter((m) => m.t === t).length; s.drop = () => { socks.splice(socks.indexOf(s), 1); hub.close(s); }; s.at = (m, x, z) => s.say({t: 'pos', m, x, y: 0, z, r: 0}); return s; };
  return {sit, pass: (ms) => { clock += ms; }, dep: () => T.boarding(clock), now: () => clock};
}

test('the bus keeps to the clock: smooth, forward, every stop, then done', () => {
  const n = 500_000, seen = new Set(); let was = 0, end = null; for (let ms = T.leaves(n) - 60_000; ms < T.leaves(n) + T.TRIP + 1000; ms += 500) { const a = T.busAt(n, ms); assert.ok(a.s >= was - 1e-6 && a.s - was <= T.SPEED * 0.5 + 0.01, `${was} -> ${a.s}`); was = a.s; if (a.stop !== null && a.stop !== undefined) seen.add(a.stop); end = a.state; }
  assert.equal(end, 'done'); assert.equal(seen.size, T.STOPS.length); assert.equal(new Date(T.leaves(n)).getUTCMinutes(), 0, 'on the hour'); assert.deepEqual(T.buses(T.leaves(n) + 60_000), [n + 1, n]); assert.ok(!T.doors(n, T.leaves(n) - 700_000) && T.doors(n, T.leaves(n) - 500_000) && T.doors(n, T.leaves(n) + 60_000) && !T.doors(n, T.leaves(n) + T.TRIP + 1)); assert.equal(T.departures(T.leaves(n))[0], n + 1); assert.ok(T.TRIP < T.EVERY); assert.ok(Math.abs(was - T.LENGTH) < 5);
});
test('the wing: glides down, climbs on the motor, turns, and does not go through the ground', () => {
  let g = {x: 0, y: 200, z: 0, yaw: 0, v: 11, vy: 0, bank: 0}; for (let i = 0; i < 200; i++) g = T.stepGlide(g, 0.05, {ahead: 0, turn: 0, up: false, brake: false}, 0); assert.ok(g.y < 199 && g.y > 150, 'sinks gently ' + g.y); assert.ok(Math.hypot(g.x, g.z) > 60);
  const low = g.y; for (let i = 0; i < 200; i++) g = T.stepGlide(g, 0.05, {ahead: 0, turn: 1, up: true, brake: false}, 0); assert.ok(g.y > low + 5); assert.ok(Math.abs(g.yaw) > 0.5); for (let i = 0; i < 8000; i++) g = T.stepGlide(g, 0.05, {ahead: 0, turn: 0, up: false, brake: true}, 0); assert.ok(g.y >= 0 && Number.isFinite(g.x));
});
test('strangers share a bus: own seats, a full bus says so, an old bus is gone', () => {
  const S = town(), dep = S.dep(), all = Array.from({length: T.SEATS + 1}, (_, i) => S.sit('R' + i)); for (const s of all) s.say({t: 'board', dep}); const seats = all.slice(0, T.SEATS).map((s) => s.last('boarded').seat); assert.equal(new Set(seats).size, T.SEATS); assert.equal(all.at(-1).last('nobus').why, 'full'); assert.equal(all[0].last('riders').list.length, T.SEATS);
  S.pass(2000); all[2].say({t: 'hyper'}); assert.equal(all[0].last('hyper').name, 'R2'); assert.equal(all.at(-1).count('hyper'), 0, 'only that bus');
  all[3].say({t: 'off'}); assert.equal(all[0].last('riders').list.length, T.SEATS - 1); all.at(-1).say({t: 'board', dep}); assert.equal(all.at(-1).last('boarded').seat, seats[3]); all.at(-1).say({t: 'board', dep: dep - 50}); assert.equal(all.at(-1).last('nobus').why, 'gone'); all.at(-1).say({t: 'board', dep: dep + 9}); assert.equal(all.at(-1).last('nobus').why, 'early'); all[0].drop(); assert.equal(all[1].last('riders').list.length, T.SEATS - 1); assert.ok(all[1].last('tally').online === 0, 'only people who have come in count, not the booking form');
});
test('reservations: a held seat, your code, cancelling, a full tour, and unclaimed seats let go', () => {
  const S = town(), dep = S.dep() + 3, all = Array.from({length: 10}, (_, i) => S.sit('B' + i)), codes = []; for (const s of all.slice(0, 9)) for (let k = 0; k < 3; k++) { s.say({t: 'book', dep, seat: 7}); const b = s.last('booked'); if (codes.length < T.SEATS && b) codes.push(b); }
  assert.equal(all[8].last('nobook').why, 'full'); assert.equal(new Set(codes.map((c) => c.seat)).size, T.SEATS); assert.equal(all[9].last('tally').booked[dep], T.SEATS); all[0].say({t: 'book', dep: dep + 1}); assert.equal(all[0].last('nobook').why, 'enough'); all[9].say({t: 'book', dep: dep + 90}); assert.equal(all[9].last('nobook').why, 'gone'); all[9].say({t: 'book', dep: 'x'}); all[9].say({t: 'cancel', dep, code: 'guess'}); assert.equal(all[9].last('canceled').ok, false);
  all[0].say({t: 'cancel', dep, code: codes[0].code}); assert.equal(all[0].last('canceled').ok, true); assert.equal(all[9].last('tally').booked[dep], T.SEATS - 1); assert.ok(!JSON.stringify(all[9].sent).includes(codes[1].code), 'nobody else sees a code');
  S.pass(3 * T.EVERY); all[9].say({t: 'board', dep}); assert.equal(all[9].last('boarded').seat, codes[0].seat, 'only the free seat'); all[8].say({t: 'board', dep}); assert.equal(all[8].last('nobus').why, 'full'); all[1].say({t: 'board', dep, code: codes[4].code}); assert.equal(all[1].last('boarded').seat, codes[4].seat); S.pass(200_000); all[8].say({t: 'board', dep}); assert.ok(all[8].last('boarded'), 'unclaimed seats go to walk-ups');
  all[2].say({t: 'hello', name: 'Dee'}); all[2].say({t: 'hello', name: 'Dee'}); assert.equal(all[3].count('here'), 1); assert.equal(all[3].last('here').name, 'Dee'); assert.equal(all[3].last('tally').online, 1);
});
test('Ezmerelda has a clean recording for every line, short enough for the stop', async () => {
  const {lines} = await import('./deploy/tour-lines.mjs'), L = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/kc-tour-lines.js').toString('base64')); assert.equal(L.AT.length, T.STOPS.length); assert.equal(L.NEXT.length, T.STOPS.length); assert.ok(L.SAY.promo.includes(JSON.parse(readFileSync('axiom0-casino/floor/campaign/pack.json', 'utf8')).paidFor), 'the campaign line says who paid');
  for (const [id, text] of Object.entries(lines)) { const f = readFileSync('axiom0-casino/floor/tour-voice/' + id + '.mp3'); assert.ok(f.length > 8000, text); let i = 0; if (f.toString('latin1', 0, 3) === 'ID3') i = 10 + ((f[6] << 21) | (f[7] << 14) | (f[8] << 7) | f[9]); assert.equal(f[i], 0xff); assert.equal((f[i + 2] >> 2) & 3, 1, '48 kHz'); } for (const t of L.AT) assert.ok(readFileSync('axiom0-casino/floor/tour-voice/' + L.clip(t) + '.mp3').length / 12000 < T.DWELL / 1000 - 3, 'fits the stop: ' + t.slice(0, 30));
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
test('Troy: 35th until four, 51st until midnight, then home, and his billboard never goes dark', async () => {
  const src = readFileSync('axiom0-casino/floor/kc-honk.js', 'utf8').replace(/^import .*$/gm, ''), H = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64')), at = (h) => Date.UTC(2026, 11, 22, h + 6), m = (lat, lon) => ({x: (lon + 94.55) * 86000, z: -(lat - 39.05) * 111000}), p = m(39.062572, -94.55328), q = m(39.033704, -94.554811);
  assert.equal(H.onCorner(at(9)).name, '35th & Prospect'); assert.equal(H.onCorner(at(17)).name, '51st & Prospect'); assert.equal(H.onCorner(at(26)), null); assert.deepEqual([9, 17, 26].map((h) => H.cornerNear(m, p.x, p.z, at(h)).staffed), [true, false, false]); assert.equal(H.cornerNear(m, q.x, q.z, at(17)).staffed, true); assert.equal(H.cornerNear(m, q.x, q.z, at(9)), null); assert.match(H.whereIsHe(at(26)), /8 AM/); assert.match(H.whereIsHe(at(17)), /51st/);
});
test('18th & Vine screen: public KC Scout cameras, asked for once a minute, hidden behind buildings', async () => {
  const src = readFileSync('axiom0-casino/floor/kc-street-cam.js', 'utf8').replace(/^import .*$/gm, ''), L = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  for (let i = 0; i < L.CAMERAS.length; i++) assert.match(L.pictureURL(i, 0), /^https:\/\/www\.kcscout\.net\/TransSuite\.VCS\.CameraSnapshots\/M07\w+-\d+\.jpg\?t=0$/);
  assert.equal(L.pictureURL(0, 1000), L.pictureURL(0, 59_000)); assert.notEqual(L.pictureURL(0, 1000), L.pictureURL(0, 61_000));
  const wall = [{x: 4, z: -5}, {x: 6, z: -5}, {x: 6, z: 5}, {x: 4, z: 5}]; assert.ok(L.crosses({x: 0, z: 0}, {x: 10, z: 0}, wall)); assert.ok(!L.crosses({x: 0, z: 9}, {x: 10, z: 9}, wall));
  const free = L.lotOpen({x: 100, z: 50}); assert.equal(free(92, 60), false); for (const [x, z] of [[108, 60], [92, 40], [70, 60], [92, 80]]) assert.equal(free(x, z), true);
  assert.match(readFileSync('src/site-assets.ts', 'utf8'), /const KC3D = .*kcscout\.net/);
});
