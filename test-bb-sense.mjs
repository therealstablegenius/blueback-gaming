import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os'; import { pathToFileURL } from 'node:url';
const floor = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'sense-')); writeFileSync(join(dir, 'core.mjs'), readFileSync(floor + 'bb-sense-core.js', 'utf8'));
const { Body, Room, Things, Notes, HowardSees, whenWas, gossipLine, NOTES_KEY } = await import(pathToFileURL(join(dir, 'core.mjs')).href);
/** A person in the picture: head at (x, y), size 1 = where they started. arms: [left wrist, right wrist] or null (in the lap). */
function person({ x = 0.5, y = 0.35, size = 1, arms = [null, null] } = {}) { const j = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 })), s = 0.14 * size, set = (i, a, b, v = 0.95) => { j[i] = { x: a, y: b, v }; }; set(0, x, y); set(7, x + 0.05 * size, y - 0.01); set(8, x - 0.05 * size, y - 0.01); set(11, x + s, y + 0.22 * size); set(12, x - s, y + 0.22 * size); [0, 1].forEach((k) => { const sg = k ? -1 : 1, a = arms[k]; set(13 + k, x + sg * s * 1.2, y + 0.42 * size); set(15 + k, a ? a[0] : x + sg * s, a ? a[1] : y + 0.6, a ? 0.95 : 0.2); }); return j; }
const rig = () => { const log = [], b = new Body((e, d) => log.push([e, d])); let t = 0; return { b, log, names: () => log.map((l) => l[0]), run: (s, f) => { const end = t + s; for (; t < end; t += 0.1) b.feed(t, typeof f === 'function' ? f(t) : f); } }; };
test('body: arrive, wave, lean, duck, hands up, leave and sit back down; stillness and scratching say nothing', () => {
  let r = rig(); r.run(20, person()); assert.deepEqual(r.names(), ['arrive'], 'sitting still is only an arrival');
  r.run(2.5, (t) => person({ arms: [null, [0.32 + 0.07 * Math.sin(t * 9), 0.3]] })); r.run(1, person()); assert.deepEqual(r.names(), ['arrive', 'wave']);
  r.run(2, person({ arms: [null, [0.45, 0.33]] })); assert.equal(r.names().length, 2, 'a hand held at the face is not a wave');
  r.run(5, person()); r.run(1.5, person({ size: 1.45 })); r.run(1.5, person()); assert.deepEqual(r.names().slice(2), ['leanin', 'upright']);
  r.run(1.5, person({ y: 0.62 })); r.run(1.5, person()); assert.deepEqual(r.names().slice(4), ['duck', 'rise']);
  r.run(1, person({ arms: [[0.72, 0.1], [0.28, 0.1]] })); r.run(1, person()); assert.deepEqual(r.names().slice(6), ['handsup', 'handsdown']);
  r.run(1, person({ y: 0.12 })); r.run(6, null); r.run(1, person()); assert.deepEqual(r.names().slice(8), ['stand', 'leave', 'return']); const back = r.log.at(-1)[1]; assert.ok(back.stood && back.away > 5 && back.away < 7.5, 'knows you stood up and how long it was');
  r = rig(); r.run(5, person()); r.run(0.3, person({ y: 0.5 })); r.run(2, null); assert.deepEqual(r.names(), ['arrive', 'duck'], 'ducking out of the picture is a duck, not leaving'); r.run(4, null); assert.equal(r.names().at(-1), 'leave');
  r = rig(); r.run(3, person()); r.run(0.8, null); r.run(3, person()); assert.deepEqual(r.names(), ['arrive'], 'a missed frame or two is nothing'); r = rig(); r.run(0.2, person()); r.run(2, null); assert.deepEqual(r.names(), []);
});
test('room and things: no flicker, no one-look guesses', () => {
  const log = [], R = new Room((e) => log.push(e)); for (let t = 0; t < 3; t += 0.1) R.feed(t, t % 0.8 < 0.4 ? 20 : 120); assert.deepEqual(log, []); for (let t = 3; t < 6; t += 0.1) R.feed(t, 20); for (let t = 6; t < 9; t += 0.1) R.feed(t, 50); assert.deepEqual(log, ['dark'], 'half-lit does not flip it back'); for (let t = 9; t < 12; t += 0.1) R.feed(t, 110); assert.deepEqual(log, ['dark', 'light']);
  const seen = [], T = new Things((e, d) => seen.push(e + ':' + d.name)), cup = [{ name: 'cup', score: 0.7 }]; T.feed(cup); T.feed([]); T.feed(cup); assert.deepEqual(seen, []); T.feed(cup); assert.deepEqual(seen, ['thing:cup']); for (let i = 0; i < 5; i++) T.feed([{ name: 'person', score: 0.99 }, { name: 'dog', score: 0.8 }, { name: 'cat', score: 0.6 }]); assert.deepEqual(seen, ['thing:cup', 'thing:dog', 'thinggone:cup'], 'people are never a thing, and one animal is one animal');
});
test('notes: You were here Tuesday. You had a dog. Kept, dropped at 90 days, forgotten, and never written when remembering is off', () => {
  let saved = null, now = new Date(2026, 11, 15, 19).getTime(); const make = (keep = true) => new Notes({ load: () => JSON.parse(JSON.stringify(saved)), save: (d) => { saved = d && JSON.parse(JSON.stringify(d)); }, clock: () => now, keep });
  let n = make(); n.begin(); assert.equal(n.recall(), null, 'nothing to say the first time'); n.thing('dog'); n.tell('Keisha', 'came in with a dog', 'Kansas City'); now += 3 * 86400000; n = make(); n.begin(); assert.equal(n.recall(), 'You were here Tuesday. You had a dog.');
  assert.equal(gossipLine(n.heard('the mall')), 'Keisha in Kansas City says you came in with a dog.'); assert.equal(n.heard('Kansas City'), null, 'not where you are standing'); n.tell('Marcus', 'came in with a dog', 'Kansas City'); assert.match(gossipLine(n.heard('the mall')), /^Marcus/); n.tell('Dee', 'came in with a dog', 'Kansas City'); assert.match(gossipLine(n.heard('the mall')), /^Everybody/);
  assert.equal(whenWas(now, now), 'earlier today'); assert.equal(whenWas(now - 86400000, now), 'yesterday'); n.forget(); assert.equal(saved, null); assert.equal(n.recall(), null);
  n = make(false); n.begin(); n.thing('cup'); assert.equal(saved, null, 'off means nothing is written'); n = make(); n.begin(); n.thing('cup'); now += 91 * 86400000; assert.equal(make().before, null, 'dropped after 90 days');
  saved = { visits: [{ t: 'x' }, null, { t: now, things: ['<img>', 'cup'], did: 'no' }], told: 5 }; assert.deepEqual(make().d.visits.map((v) => v.things), [['cup']], 'a damaged or edited save is cleaned'); assert.equal(NOTES_KEY, 'bb-seen-v1');
});
test('Howard: one man in every store, and he only says what is true', () => {
  const n = new Notes(), H = new HowardSees(n); n.begin(); assert.equal(H.line('return', { away: 12, stood: true }), 'You sat back down.'); assert.equal(H.counter(10), null, 'the first store is just a store'); assert.equal(H.counter(10), null); n.thing('cup'); assert.equal(H.counter(11), 'Me again. You still have a cup?'); assert.match(H.counter(12), /once/);
  assert.match(H.answer('What can you see?'), /a cup/); assert.match(H.answer('who are you'), /Howard/); assert.ok(H.answer('')); for (const e of ['wave', 'handsup', 'leanin', 'duck', 'dark', 'light', 'stand']) assert.ok(H.line(e)); assert.equal(H.line('thinggone'), null);
});
test('the camera stays home: own policy for the worker, no senders, no camera facts in the talk request', async () => {
  const src = (f) => readFileSync(floor + f, 'utf8'); for (const f of ['bb-sense.js', 'bb-sense-core.js', 'bb-vision-src.js', 'howard-sees.js', 'kc-sees.js']) assert.doesNotMatch(src(f), /fetch\(|WebSocket|sendBeacon|XMLHttp|innerHTML|https?:\/\//, f);
  assert.match(src('kc-souls-view.js'), /filter\(\(m\) => !m\.local\)/); assert.doesNotMatch(src('kc-sees.js'), /world\.remember|book\.add/); assert.match(src('kc-sees.js'), /local: true/);
  assert.match(readFileSync('src/site-assets.ts', 'utf8'), /vision\/worker\.js'\)return SF_WORKER/); assert.equal(JSON.parse(readFileSync('package.json')).devDependencies['@mediapipe/tasks-vision'], '0.10.21');
});
