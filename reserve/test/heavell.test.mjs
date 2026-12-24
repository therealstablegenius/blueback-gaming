// Reserve side chapters for HEAVELL: wired into a copy of the live game in memory, checked against the map, and played to the end.
import test from 'node:test'; import assert from 'node:assert/strict'; import {existsSync, statSync} from 'node:fs';
import {wire} from '../heavell/wire.mjs'; import {ROOT, text, floor, live, after, C, L, MODS as mods, BUILT, lines} from '../heavell/load.mjs';
const dt = 1 / 60, still = {f: 0, s: 0, yaw: 0}, S1 = mods[1].CHAPTER, saga = (stage = 0, ledger, on = () => {}) => { const g = new C.Saga(S1, on, ledger || new C.Ledger()); for (let i = 0; i < stage; i++) g.next(); return g; };

/** Plays it by itself: rides the cable, gets off at the bells, finds a place in the wall, fights what comes. */
function play({pick = 0, ledger, limit = 420} = {}) {
  const g = saga(0, ledger), seen = new Set(); let path = 0, stage = 0, falls = 0; g.on = (n) => seen.add(n);
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(pick); continue; } const w = g.play, p = w.p, st = w.stage, q = st.line, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}; if (g.stage !== stage || g.falls !== falls) { stage = g.stage; falls = g.falls; path = 0; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => dist(a) - dist(b))[0], go = (x, z) => { face(x, z); i.f = 1; };
    const wd = near(w.wardens.filter((o) => o.awake && o.state !== 'DEAD')), foe = near(w.foes.filter((f) => f.hp > 0 && f.awake)), dd = wd ? dist(wd) : 99, fd = foe ? dist(foe) : 99, tunnel = q && q.car > 2, holes = mods[1].HOLES;
    /* in the tunnel he only leaves a hole when there's time to reach the next one */ const danger = q && (w.run <= 0 || w.wait < q.warn + (tunnel ? 2.6 : 0.4)), safe = tunnel ? Math.abs(p.x) > 2.75 : q && Math.abs(p.x) > 2.3;
    if (w.shots.some((o) => dist(o) < 2.6)) i.guard = true;
    if (danger) { if (tunnel) { const h = near(holes.map(([e, z]) => ({x: e * 3.1, z}))); if (!safe) { if (Math.abs(p.z - h.z) > 0.5 && Math.abs(p.x) < 2.2) go(Math.sign(h.x) * 1.7, h.z); else go(h.x, h.z); } } else if (!safe) go((p.x < 0 ? -1 : 1) * 3.4, p.z); if (safe && dd < 3) { face(wd.x, wd.z); if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; } else if (safe && fd < 2.8) { face(foe.x, foe.z); i.fire = n % 3 === 0; } }
    else if (dd < 5) { face(wd.x, wd.z); i.f = dd > 2.6 && wd.state === 'STALK' ? 1 : 0; if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; else if (wd.state === 'STAGGERED' || (dd < 2.4 && wd.state === 'REST')) { i.f = dd > 1.8 ? 1 : 0; i.fire = p.guard <= 0; } }
    else if (fd < 5) { face(foe.x, foe.z); i.f = fd > 1.9 ? 1 : 0; i.fire = fd < 2.8 && n % 3 === 0; }
    else { const t = st.path[path], d = Math.hypot(t[0] - p.x, t[2] - p.z), use = t[3] === 'use'; if (d < (use ? 1.2 : 0.9) && (!use || !w.spots.some((s) => !s.done && !s.auto && w.open(s) && Math.hypot(s.x - t[0], s.z - t[2]) < 2.4))) path = Math.min(path + 1, st.path.length - 1); if (!(use && d < 0.7)) go(t[0], t[2]); if (tunnel && Math.abs(p.x) > 2 && Math.abs(t[0]) < 1) go(0, p.z); }
    if (w.near() && n % 30 === 0) i.use = true; g.step(dt, i);
  } return {g, seen, at: `${g.stage}:${path} ${['x', 'y', 'z'].map((k) => g.play?.p[k].toFixed(1))} ${g.play?.goal?.()?.text} hp ${g.hp}`};
}

test('it goes into the live files beside the 36 chapters, never among them', () => {
  assert.deepEqual(BUILT.reduce(wire, after), after, 'wiring twice changes nothing'); assert.deepEqual(C.CHAPTERS.map((c) => c.id), [1, 2, 3]); assert.equal(C.SAGA.flatMap((s) => s[1]).length, 36); assert.ok(!C.SAGA.flatMap((s) => s[1]).includes(S1.name));
  const Ch = C.CHAPTERS[1]; for (const k of Object.keys(Ch)) assert.ok(k in S1, k); for (const s of S1.stages) for (const k of ['mode', 'set', 'start', 'floor', 'solids', 'intro', 'goalText', 'notes', 'spots', 'path']) assert.ok(k in s, k);
  const asks = S1.stages.flatMap((s) => s.spots).filter((q) => q.ask); assert.equal(asks.length, 3); for (const q of asks) { assert.deepEqual(q.ask.options.map((o) => o.ledger[0]), ['mercy', 'debt', 'seen']); assert.ok(q.ask.options.every((o) => !o.wish), 'no wish is made here'); }
  assert.equal(L.title(S1), 'Side chapter. Two Bells.'); assert.equal(L.morning('s1'), 'Two Bells, finished!'); assert.equal(L.morning(2), 'The First Wish, finished!'); assert.ok(S1.darkness > 3);
  if (!live.sides) for (const f of ['page', 'kit', 'lines', 'html', 'build', 'loader', 'sides']) assert.notEqual(after[f], live[f], f); assert.match(after.html, /OpenStreetMap contributors/);
});
test('nothing here is on the site: the build does not read reserve/', () => { assert.doesNotMatch(text('deploy/build-casino.mjs'), /['"`\/]reserve['"`\/]/); if (!live.sides) for (const f of ['heavell-side-01.js', 'heavell-side-look-01.js', 'heavell-sides.js']) assert.ok(!existsSync(new URL('axiom0-casino/floor/' + f, ROOT)), f); });
test('West Eighth\u2019s corners are where the map says, and the tunnel is 810 feet', () => {
  const E = mods[1].EIGHTH, map = JSON.parse(text(`maps/streets/${E.map}.json`)), line = (n) => map.ways.filter((w) => w.name === n).flatMap((w) => w.line), main = line(E.way), corner = (n) => line(n).find((p) => main.some((q) => q[0] === p[0] && q[1] === p[1])), a = corner('Mulberry Street'), b = corner('West 9th Street');
  assert.match(map.credit, /OpenStreetMap/); assert.deepEqual(a, E.from); const m = Math.hypot((b[0] - a[0]) * 111320 * Math.cos(39.105 * Math.PI / 180), (b[1] - a[1]) * 110990); assert.ok(Math.abs(m - E.marks['W 9TH ST']) < 0.6, String(m)); const plug = S1.stages[0].solids.find((s) => s.plug); assert.ok(Math.abs(-plug.z1 - m) < 1.5); assert.ok(Math.abs(mods[1].BORE - 810 * 0.3048) < 0.1);
  for (const c of C.CHAPTERS) assert.ok(!/Eighth|tunnel/i.test(c.place), c.name);
});
test('the line: it carries him, two bells stop it, and the car runs down whatever is still on it', () => {
  const go = (x, i = still) => { const log = [], g = saga(0, null, (n) => log.push(n)), w = g.play; w.foes = []; w.wardens = []; w.spots = []; Object.assign(w.p, {x, z: -40}); const z0 = w.p.z; for (let k = 0; k < 60; k++) g.step(dt, i); const ride = z0 - w.p.z; w.wait = w.stage.line.warn + 0.05; w.p.z = -60; let low = 100, bell = 0; for (let k = 0; k < 60 * 9; k++) { g.step(dt, still); if (log.includes('bells') && !bell) bell = k; low = Math.min(low, g.hp); } return {ride, low, log}; };
  const on = go(0), off = go(3.4), run = go(0, {...still, f: 1}), walk = go(3.4, {...still, f: 1}); assert.ok(on.ride > 3, `carried ${on.ride}`); assert.ok(Math.abs(off.ride) < 0.01); assert.ok(run.ride > walk.ride + 3, 'faster than he can run'); for (const r of [on, off]) assert.ok(r.log.indexOf('bells') >= 0 && r.log.indexOf('bells') < r.log.indexOf('car'), 'the bells come first'); assert.ok(on.low <= 58 && on.log.includes('ranover')); assert.equal(off.low, 100);
});
test('in the tunnel only a place in the wall will do, and every one of them can be reached in time', () => {
  const at = (x, z) => { const g = saga(1), w = g.play; w.foes = []; w.wardens = []; w.spots = []; Object.assign(w.p, {x, z}); w.wait = w.stage.line.warn + 0.05; let low = 100; for (let k = 0; k < 60 * 10; k++) { g.step(dt, still); low = Math.min(low, g.hp); } return low; }, {HOLES} = mods[1]; assert.ok(at(1.9, -45) < 60, 'flat to the wall isn\u2019t enough'); for (const [e, z] of HOLES) assert.equal(at(e * 3, z), 100, `the hole at ${z}`);
  const q = S1.stages[1].line; for (let k = 1; k < HOLES.length; k++) assert.ok((HOLES[k - 1][1] - HOLES[k][1]) / 2 / 6.6 < q.warn - 0.8, 'half way between two of them there is time to spare');
});
test('the car takes Wardens off the line for good, and a man who owes hears the bells sooner', () => {
  const g = saga(1), w = g.play; w.foes = []; w.spots = []; w.wardens = w.wardens.slice(0, 1); Object.assign(w.wardens[0], {x: 0, z: -40, awake: false}); Object.assign(w.p, {x: 3, z: -35}); w.p.x = 3; w.wait = 3.7; for (let k = 0; k < 60 * 9; k++) { w.wardens[0].x = 0; w.wardens[0].z = -40; g.step(dt, still); } assert.equal(w.wardens[0].state, 'DEAD');
  const every = (kind) => { const l = new C.Ledger(); for (let i = 0; i < 3; i++) l.add(kind, 'x', 1); return saga(1, l).play.every; }; assert.ok(every('debt') < every('seen') && every('seen') < every('mercy')); assert.ok(every('debt') > S1.stages[1].line.warn + 5);
});
test('stepping in beside the man in the wall rings the bells', () => { const log = [], g = saga(1, null, (n) => log.push(n)), w = g.play, [e, z] = mods[1].HOLES[mods[1].WALKER]; w.foes = []; w.wardens = []; Object.assign(w.p, {x: e * 3, z}); w.wait = 12; w.touch(w.near()); g.answer(0); g.step(dt, still); assert.ok(log.includes('bells')); for (let k = 0; k < 60 * 9; k++) g.step(dt, still); assert.equal(g.hp, 100); });
test('it can be played to the end, whatever he chooses, owes or wished', () => {
  for (const pick of [0, 1, 2]) for (const [kind, wish] of [['', null], ['debt', 'fast'], ['mercy', null]]) { const ledger = new C.Ledger({wish}); if (kind) for (let i = 0; i < 6; i++) ledger.add(kind, 'before', 1); const {g, seen, at} = play({pick, ledger}); console.log(`# answer ${pick} ${kind || 'even'}: ${g.t.toFixed(0)} s, ${g.falls} tries, stage ${g.stage}`); assert.ok(g.done, `answer ${pick} ${kind}: stuck at ${at} after ${g.falls} tries`); assert.ok(g.falls <= 6, `${g.falls} tries`); assert.ok(seen.has('car')); assert.equal(g.ledger.lines.filter((l) => l.ch === 's1' && l.text !== 'Fed the sword his own blood.').length, 3); assert.equal(g.ledger.wish, wish); }
});
test('every line has a voice, and a recording kept with it', async () => {
  const kept = JSON.parse(text('reserve/heavell/voice/lines.json')), want = await lines(); for (const n of BUILT) { const mine = want[n] ? Object.keys(want[n]).sort() : kept[n]; assert.ok(mine.length > 60, `${n}: ${mine.length}`); assert.deepEqual(kept[n], mine); for (const f of mine) assert.ok(statSync(new URL(`reserve/heavell/voice/${f}.mp3`, ROOT)).size > 3000, f); }
  for (const s of S1.stages) for (const t of [...s.intro, ...s.spots.flatMap((q) => [...q.lines, ...(q.ask?.options.flatMap((o) => o.lines) || [])])]) assert.equal(L.VOICED.get(t[1]), t[0]);
});
test('the look has a place for every stage, and the page is told about every event', () => { const look = text('reserve/heavell/heavell-side-look-01.js'); for (const s of S1.stages) assert.match(look, new RegExp(`\\b${s.set}\\b`)); for (const n of ['bells', 'car', 'ranover', 'clear']) assert.ok(mods[1].EVENTS[n], n); assert.match(after.page, /SIDE_EVENTS/); assert.match(after.kit, /sideLook01\(SIDE_LOOKS/); assert.ok(!floor('heavell.js').includes('SIDE_EVENTS') || live.sides); });
