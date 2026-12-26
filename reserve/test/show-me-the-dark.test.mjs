// Reserve nights for Show Me the Dark: wired into a copy of the live game in memory, checked against the map, and played to morning.
import test from 'node:test'; import assert from 'node:assert/strict'; import {existsSync, readFileSync, statSync} from 'node:fs';
import {wire} from '../show-me-the-dark/wire.mjs'; import {ROOT, text, floor, live, after, C, N, MODS as mods, BUILT, lines} from '../show-me-the-dark/load.mjs';
const dt = 1 / 60, still = {f: 0, s: 0, yaw: 0};
const N8 = N.NIGHTS[7], N9 = N.NIGHTS[8], saga = (stage = 0, ledger) => { const g = new C.Saga(N8, () => {}, ledger); for (let i = 0; i < stage; i++) g.next(); return g; };

/** The next step of a way round things, on a 0.6 m grid. The same idea as the live game's own test. */
function way(w, p, t) {
  const G = 0.6, y = p.y, pad = 0.5, key = (a, b) => (a + 2048) * 4096 + b + 2048, ok = new Map(), free = (a, b) => { const k = key(a, b); if (ok.has(k)) return ok.get(k); const x = a * G, z = b * G; let on = false, wall = false; for (const s of w.solids) { if (s.gone) continue; if (x > s.x0 + 0.2 && x < s.x1 - 0.2 && z > s.z0 + 0.2 && z < s.z1 - 0.2 && Math.abs(s.y1 - y) < 0.35) on = true; if (s.y1 > y + 0.4 && s.y0 < y + 1.6 && x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad) { wall = true; break; } } ok.set(k, on && !wall); return on && !wall; };
  const s = [Math.round(p.x / G), Math.round(p.z / G)], e = [Math.round(t[0] / G), Math.round(t[1] / G)], from = new Map([[key(...s), null]]); let edge = [s], best = null, bd = 99;
  for (let n = 0; n < 700 && edge.length && bd >= 1; n++) { const next = []; for (const c of edge) { const d = Math.hypot(c[0] - e[0], c[1] - e[1]); if (d < bd) { bd = d; best = c; } if (d < 1) break; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = c[0] + dx, b = c[1] + dz, k = key(a, b); if (from.has(k) || !free(a, b) || (dx && dz && (!free(a, c[1]) || !free(c[0], b)))) continue; from.set(k, c); next.push([a, b]); } } edge = next; }
  if (!best || bd > 3) return null; const line = []; for (let c = best; c; c = from.get(key(...c))) line.push(c); line.reverse(); const c = line[Math.min(2, line.length - 1)]; return line.length < 3 ? null : [c[0] * G, c[1] * G];
}
/** Plays the night by itself: hides from the wind, keeps to the eye, fights what comes, uses what it passes. */
function play({pick = 0, ledger, limit = 420} = {}) {
  const g = new C.Saga(N8, () => {}, ledger || new C.Ledger()); let path = 0, stage = 0, falls = 0, hop = null;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(Math.min(pick, g.asking.options.length - 1)); continue; } const w = g.play, p = w.p, st = w.stage, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}; if (g.stage !== stage || g.falls !== falls) { stage = g.stage; falls = g.falls; path = 0; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => dist(a) - dist(b))[0], go = (x, z) => { if (n % 12 === 0) hop = p.ground ? way(w, p, [x, z]) : null; const to = hop || [x, z]; face(...to); i.f = 1; };
    const wd = near(w.wardens.filter((q) => q.awake && q.state !== 'DEAD')), foe = near(w.foes.filter((f) => f.hp > 0 && f.awake)), dd = wd ? dist(wd) : 99, fd = foe ? dist(foe) : 99, b = w.blow(), e = w.eye8, blowing = b.k > 0 || b.left < 2.4; if (w.shots.some((q) => dist(q) < 2.6)) i.guard = true;
    if (blowing && (!w.lee || !p.ground)) { const c = near(w.solids.filter((s) => s.cover).map((s) => ({x: Math.max(s.x0 + 0.5, Math.min(s.x1 - 0.5, p.x)), z: s.z1 + 0.8}))); if (dist(c) > 0.35) go(c.x, c.z); i.walk = dist(c) < 1; }
    else if (dd < 5) { if (dd > 2.6 && wd.state === 'STALK' && !blowing) go(wd.x, wd.z); else face(wd.x, wd.z); if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; else if (wd.state === 'STAGGERED' || (dd < 2.4 && wd.state === 'REST')) { i.f = dd > 1.8 && !blowing ? 1 : 0; i.fire = p.guard <= 0; } }
    else if (fd < (blowing ? 2.6 : 5)) { face(foe.x, foe.z); i.f = fd > 1.9 && !blowing ? 1 : 0; i.fire = fd < 2.8 && n % 3 === 0; }
    else if (blowing) i.walk = true;
    else if (e && Math.hypot(e.x - p.x, e.z - p.z) > (e.still ? e.r - 1 : 2)) go(e.x, e.z);
    else { const t = st.path[path], d = Math.hypot(t[0] - p.x, t[2] - p.z), use = t[3] === 'use'; if (d < (use ? 1.4 : 0.9) && (!use || !w.spots.some((s) => !s.done && !s.auto && w.open(s) && Math.hypot(s.x - t[0], s.z - t[2]) < 3.4))) path = Math.min(path + 1, st.path.length - 1); if (!(use && d < 0.8)) { if (t[3] === 'jump') { face(t[0], t[2]); i.f = 1; i.jump = p.ground && d < 3.4; } else go(t[0], t[2]); } }
    if (w.near() && n % 30 === 0) i.use = true; g.step(dt, i);
  } return {g, at: `${g.stage}:${path} ${['x', 'y', 'z'].map((k) => g.play?.p[k].toFixed(1))} ${g.play?.goal?.()?.text}`};
}

test('every reserve night goes into the live files, in order, with the live shape', () => {
  for (const n of BUILT) assert.deepEqual(wire(after, n), after, 'wiring twice changes nothing'); assert.equal(N.NAMES.length, N.NIGHTS.length); assert.equal(N.title(N9), 'Season 2, night one. Come Up Slow.');
  N.NIGHTS.forEach((c, i) => { assert.equal(c.id, i + 1); if (i < N.NAMES.length) assert.equal(c.name, N.NAMES[i]); }); assert.equal(N.label(8), 'night 8'); assert.equal(N.title(N8), 'Night Eight. Paid in Full.');
  const keys = Object.keys(N.NIGHTS[6]); for (const M of N.NIGHTS.slice(7)) { for (const k of keys) assert.ok(k in M, k); assert.equal(M.darkness, M.id); for (const s of M.stages) for (const k of ['mode', 'set', 'start', 'floor', 'solids', 'intro', 'goalText', 'notes', 'spots', 'path', 'foes']) assert.ok(k in s, k);
  assert.ok(M.stages.flatMap((s) => s.spots).filter((q) => q.ask).length >= 2, 'two choices'); for (const q of M.stages.flatMap((s) => s.spots).filter((q) => q.ask)) for (const o of q.ask.options) assert.match(o.ledger[0], /^(mercy|debt|seen)$/); }
});
test('nothing here is on the site: the build does not read reserve/', () => { const b = text('deploy/build-casino.mjs'); assert.doesNotMatch(b, /['"`\/]reserve['"`\/]/); for (const n of BUILT) if (!live.nights.includes(`stl-night-${String(n).padStart(2, '0')}`)) assert.ok(!existsSync(new URL(`axiom0-casino/floor/stl-night-${String(n).padStart(2, '0')}.js`, ROOT))); });
test('night 8: Park Avenue\u2019s corners are where the map says, and no earlier night used it', () => {
  const S = mods[8].PARK, map = JSON.parse(text(`maps/streets/${S.map}.json`)), line = (n) => map.ways.filter((w) => w.name === n).flatMap((w) => w.line), main = line(S.way), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.6177 * Math.PI / 180), (b[1] - a[1]) * 110990), corner = (n) => line(n).find((p) => main.some((q) => q[0] === p[0] && q[1] === p[1]));
  assert.match(map.credit, /OpenStreetMap/); assert.match(floor('stl-nights.html'), /OpenStreetMap contributors/); const at = ['Mississippi Avenue', 'Benton Place', 'Mackay Place'].map(corner); assert.deepEqual(at[0], S.from); let s = 0; Object.values(S.marks).forEach((v, i) => { if (i) s += m(at[i - 1], at[i]); assert.ok(Math.abs(s - v) < 0.6, `${i}: ${s}`); });
  assert.ok(-N8.stages[0].exit[2] > S.marks['BENTON PL'] && -N8.stages[0].exit[2] < S.marks['MACKAY PL']); for (const c of N.NIGHTS.slice(0, 7)) assert.ok(!/Park Avenue/.test(c.stages[0].streetReference?.way || c.place), c.name);
});
test('the wind: it warns, it carries him in the open, a car stops it, and low down a small thing does', () => {
  const at = (x, z, i = still) => { const seen = [], g = new C.Saga(N8, (n) => seen.push(n)), w = g.play; w.foes = []; w.wardens = []; w.spots = []; Object.assign(w.p, {x, y: 0, z}); while (w.blow().left > 0) g.step(dt, still); const warned = seen.includes('gust'), z0 = w.p.z; let low = 100; for (let k = 0; k < 220; k++) { g.step(dt, i); low = Math.min(low, g.hp); } return {moved: w.p.z - z0, low, warned}; };
  const open = at(0, -20); assert.ok(open.warned && open.moved > 5 && open.low < 80, JSON.stringify(open)); const run = at(-1.5, -24, {...still, f: 1}); assert.ok(run.low < 80, 'he can\u2019t outrun it'); const lee = at(-5.4, -10.4); assert.ok(lee.low === 100 && Math.abs(lee.moved) < 0.1, JSON.stringify(lee));
  const w = saga().play, b = {x0: -1, x1: 1, z0: -3, z1: -2, y0: 0, y1: 0.8}; w.solids = [b]; assert.ok(!w.behind({x: 0, y: 0, z: -1})); assert.ok(w.behind({x: 0, y: 0, z: -1}, true)); assert.ok(!w.behind({x: 0, y: 0, z: -4}, true), 'the wrong side of it');
});
test('the wind takes them too', () => { const g = saga(), w = g.play; w.wardens = []; w.foes = w.foes.slice(0, 1); w.spots = []; Object.assign(w.foes[0], {x: 0, z: -20, awake: true}); Object.assign(w.p, {x: -5.4, y: 0, z: -10.4}); for (let k = 0; k < 16 / dt; k++) { w.foes[0].x = 0; w.foes[0].z = -20; g.step(dt, still); } assert.ok(w.foes[0].hp <= 0); });
test('the eye: it waits for what he has to see, it moves only with him, and the ledger sets how wide it is', () => {
  const g = saga(1), w = g.play, e = w.eye8; w.wardens = []; for (let k = 0; k < 12 / dt; k++) { Object.assign(w.p, {x: e.x, z: e.z, y: 0}); g.step(dt, still); } assert.deepEqual([e.x, e.z], [-9, -16], 'waits at the piano'); assert.equal(g.hp, 100);
  w.touch(w.spots[0]); Object.assign(w.p, {x: 20, z: 5, vx: 0, vz: 0}); const x = e.x; for (let k = 0; k < 60; k++) g.step(dt, still); assert.equal(e.x, x, 'not without him'); assert.ok(g.hp < 100, 'out in the wall');
  const L = (kind) => { const l = new C.Ledger(); for (let i = 0; i < 3; i++) l.add(kind, 'x', 1); return saga(1, l).play.eye8.r; }; assert.ok(L('mercy') > e.r && L('debt') < e.r && L('debt') > 6);
});
test('it can be played to morning, whatever he chooses and whatever he owes', () => {
  for (const pick of [0, 1, 2]) for (const kind of ['', 'debt', 'mercy']) { const ledger = new C.Ledger(); if (kind) for (let i = 0; i < 6; i++) ledger.add(kind, 'before', 1); const {g, at} = play({pick, ledger}); assert.ok(g.done, `answer ${pick} ${kind}: stuck at ${at} after ${g.falls} tries`); assert.ok(g.falls <= 8, `${g.falls} tries`); assert.equal(g.ledger.lines.filter((l) => l.ch === 8 && l.text !== 'Fed the sword his own blood.').length, 2); }
});
test('every line has a voice, and a recording kept with it', async () => {
  const kept = JSON.parse(text('reserve/show-me-the-dark/voice/lines.json')), want = await lines(); for (const n of BUILT) { const mine = want[n] ? Object.keys(want[n]).sort() : kept[n]; assert.ok(mine.length > 45, `${n}: ${mine.length}`); assert.deepEqual(kept[n], mine); for (const f of mine) assert.ok(statSync(new URL(`reserve/show-me-the-dark/voice/${f}.mp3`, ROOT)).size > 3000, f); }
});
test('the look has a scene for both stages, and the page is told about every event', () => { const look = text('reserve/show-me-the-dark/stl-look-08.js'); for (const s of N8.stages) assert.match(look, new RegExp(`\\b${s.set}\\b`)); for (const n of ['gust', 'lee', 'carried', 'drift']) assert.ok(N.EVENTS[n], n); assert.match(after.page, /STL\?\.EVENTS/); assert.match(after.kit, /look08\(StlZone/); });

/* ---------------------------------------------- night 9 ---------------------------------------------- */
const nine = (stage = 0, ledger) => { const g = new C.Saga(N9, () => {}, ledger); for (let i = 0; i < stage; i++) g.next(); return g; };
/** Plays night 9 by itself. It climbs until its ears hurt, then stands still, and it stops at the lamps. */
function climb({pick = 0, ledger, limit = 600} = {}) {
  const g = new C.Saga(N9, () => {}, ledger || new C.Ledger()); let path = 0, stage = 0, falls = 0, hop = null, rest = false;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(pick); continue; } const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}, P = w.stage.path; if (g.stage !== stage || g.falls !== falls) { stage = g.stage; falls = g.falls; path = 0; rest = false; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.filter((o) => Math.abs(o.y - p.y) < 1.5).sort((a, b) => dist(a) - dist(b))[0], go = (x, z) => { if (n % 12 === 0) hop = stage === 0 && p.ground ? way(w, p, [x, z]) : null; face(...(hop || [x, z])); i.f = 1; };
    const wd = near(w.wardens.filter((q) => q.awake && q.state !== 'DEAD')), foe = near(w.foes.filter((f) => f.hp > 0 && f.awake)), dd = wd ? dist(wd) : 99, fd = foe ? dist(foe) : 99; if (w.shots.some((q) => dist(q) < 2.6)) i.guard = true;
    const k = w.over9 / w.air; if (k > 0.72) rest = true; if (k < 0.25) rest = false;
    if (dd < 5) { if (dd > 2.6 && wd.state === 'STALK' && !rest) { face(wd.x, wd.z); if (stage === 0) i.f = 1; } else face(wd.x, wd.z); if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; else if (wd.state === 'STAGGERED' || (dd < 2.4 && wd.state === 'REST')) i.fire = p.guard <= 0; if (stage === 1 && dd > 2.6 && !rest && n % 900 > 300) go(P[path][0], P[path][2]); }
    else if (fd < 5) { face(foe.x, foe.z); i.f = fd > 1.9 && !rest ? 1 : 0; i.fire = fd < 2.8 && n % 3 === 0; }
    else { const t = P[path], d = Math.hypot(t[0] - p.x, t[2] - p.z), flat = Math.abs(t[1] - p.y) < 0.5, use = t[3] === 'use', lamp = t[3] === 'lamp'; if (d < (use ? 1.4 : 0.5) && flat && (!lamp || k < 0.1) && (!use || !w.spots.some((s) => !s.done && !s.auto && w.open(s) && Math.hypot(s.x - t[0], s.z - t[2]) < 3.4 && Math.abs(s.y - t[1]) < 3))) path = Math.min(path + 1, P.length - 1); else if (!rest && !((lamp || use) && d < 0.4)) go(t[0], t[2]); }
    if (w.near() && n % 30 === 0) i.use = true; g.step(dt, i);
  } return {g, at: `${g.stage}:${path} ${['x', 'y', 'z'].map((k) => g.play?.p[k].toFixed(1))} over ${g.play?.over9?.toFixed(0)} river ${g.play?.river?.toFixed(1)} ${g.play?.goal?.()?.text}`};
}
test('night 9: Second Street is the Census line, at its own length, with the crossings the file has', () => {
  const S = mods[9].SECOND, all = text('axiom0-casino/floor/local-city-streets.js'), row = (id) => JSON.parse('[' + all.match(new RegExp(`\\["${id}".*?\\]\\]\\]`))[0].slice(1, -1) + ']'), [, name, line] = row(S.source), ix = (p) => line.findIndex((q) => q[0] === p[0] && q[1] === p[1]), a = ix(S.to), b = ix(S.from), m = (p, q) => Math.hypot((q[0] - p[0]) * 111320 * Math.cos(38.6305 * Math.PI / 180), (q[1] - p[1]) * 110990);
  assert.equal(name, S.way); assert.ok(a >= 0 && b > a); const back = line.slice(a, b + 1).reverse(); let s = 0; const at = back.map((p, i) => (s += i ? m(back[i - 1], p) : 0)); for (const [n, v] of Object.entries(S.marks)) { const k = at.findIndex((q) => Math.abs(q - v) < 0.6); assert.ok(k >= 0, `${n}: ${at.map((q) => q.toFixed(1))}`); const p = back[k]; assert.ok(all.includes(`"${n}"`) && all.split('\n').some((r) => r.includes(`"${n}"`) && r.includes(`[${p[0]},${p[1]}]`)), n); }
  assert.ok(-N9.stages[0].exit[2] < S.marks['EADS BRG']); for (const c of N.NIGHTS.slice(0, 8)) assert.ok(!/2ND ST|Second Street/.test((c.stages[0].streetReference?.way || '') + c.place), c.name);
});
test('the bends: down is free, up too fast hurts, walking up does not, and a lamp lets it out faster', () => {
  const at = (from, to, i, secs) => { const g = nine(), w = g.play; w.foes = []; w.wardens = []; w.spots = []; w.solids = w.solids.filter((b) => !b.dray && !b.crates); Object.assign(w.p, {x: 0, y: 0, z: from}); w.blood9 = w.feet(); let low = 100; for (let k = 0; k < secs / dt && (to - w.p.z) * Math.sign(to - from) > 0; k++) { g.step(dt, i); low = Math.min(low, g.hp); } return {low, z: w.p.z}; }, down = {f: 1, s: 0, yaw: 0}, up = {f: 1, s: 0, yaw: Math.PI};
  assert.equal(at(0, -200, down, 40).low, 100, 'running down'); assert.ok(at(-200, -90, up, 30).low < 80, 'running up'); assert.equal(at(-200, -90, {...up, walk: true}, 80).low, 100, 'walking up');
  const out = (x, z) => { const g = nine(), w = g.play; w.foes = []; w.wardens = []; w.spots = []; Object.assign(w.p, {x, y: 0, z}); w.blood9 = w.feet() + 20; for (let k = 0; k < 2 / dt; k++) g.step(dt, still); return w.over9; }; assert.ok(out(-6.1, -140) < 1 && out(0, -140) > 14);
  const air = (kind) => { const l = new C.Ledger(); for (let i = 0; i < 3; i++) l.add(kind, 'x', 1); return nine(1, l).play.air; }; assert.ok(air('mercy') > 30 && air('debt') < 30);
});
test('the river: it waits for the choice, it climbs slower than a careful man, and it only hurts what it reaches', () => {
  const g = nine(1), w = g.play, r = w.stage.river; w.foes = []; w.wardens = []; for (let k = 0; k < 600; k++) g.step(dt, still); assert.equal(w.river, -1.2); assert.ok(r.rise * 3.28 < 2.5 * 0.6, 'even with no lamps there is time to spare'); w.spots[0].done = true; const hp = () => g.hp; for (let k = 0; k < (r.wait + 6) / dt; k++) g.step(dt, still); assert.ok(w.river > 0.8 && hp() === 100); for (let k = 0; k < 4 / dt; k++) g.step(dt, still); assert.ok(hp() < 100 || g.falls);
});
test('night 9 can be played to morning, whatever he chooses and whatever he owes', () => {
  for (const pick of [0, 1, 2]) for (const kind of ['', 'debt', 'mercy']) { const ledger = new C.Ledger(); if (kind) for (let i = 0; i < 6; i++) ledger.add(kind, 'before', 1); const {g, at} = climb({pick, ledger}); assert.ok(g.done, `answer ${pick} ${kind}: stuck at ${at} after ${g.falls} tries`); assert.ok(g.falls <= 6, `${g.falls} tries`); assert.equal(g.ledger.lines.filter((l) => l.ch === 9 && l.text !== 'Fed the sword his own blood.').length, 3); console.log(`# night 9, answer ${pick} ${kind || 'even'}: ${g.t.toFixed(0)} s, ${g.falls} falls`); }
});
test('the look of night 9 has both scenes, and the page is told about every event', () => { const look = text('reserve/show-me-the-dark/stl-look-09.js'); for (const s of N9.stages) assert.match(look, new RegExp(`prototype\\.${s.set} = `)); for (const n of ['ears', 'bends', 'lamp', 'river', 'under']) assert.ok(N.EVENTS[n], n); for (const e of Object.values(N.EVENTS)) if (e.cue) assert.ok(N.SHOUTS.some((o) => o.replace(/!/g, '.').replace(/\.$/, '') === e.cue), e.cue); assert.match(after.kit, /look09\(StlZone/); assert.match(after.build, /'stl-night-09\.js','stl-look-09\.js'/); });

/* ---------------------------------------------- night 10 ---------------------------------------------- */
const N10 = N.NIGHTS[9], ten = (stage = 0, ledger) => { const g = new C.Saga(N10, () => {}, ledger); for (let i = 0; i < stage; i++) g.next(); return g; };
/** Plays night 10 by itself. It never stands on clay: it circles what it fights, and it reads things from the boards. */
function dig({pick = 0, ledger, limit = 420} = {}) {
  const g = new C.Saga(N10, () => {}, ledger || new C.Ledger()); let path = 0, stage = 0, falls = 0, hop = null;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(pick); continue; } const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}, P = w.stage.path; if (g.stage !== stage || g.falls !== falls) { stage = g.stage; falls = g.falls; path = 0; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => dist(a) - dist(b))[0], go = (x, z) => { if (n % 12 === 0) hop = p.ground ? way(w, p, [x, z]) : null; face(...(hop || [x, z])); i.f = 1; };
    const wd = near(w.wardens.filter((q) => q.awake && q.state !== 'DEAD')), foe = near(w.foes.filter((f) => f.hp > 0 && f.awake)), dd = wd ? dist(wd) : 99, fd = foe ? dist(foe) : 99, side = Math.floor(n / 50) % 2 ? 1 : -1; if (w.shots.some((q) => dist(q) < 2.6)) i.guard = true;
    if (dd < 5 && w.face > p.z + 5) { face(wd.x, wd.z); if (dd > 2.6 && wd.state === 'STALK') i.f = 1; else i.s = side; if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; else if (wd.state === 'STAGGERED' || (dd < 2.4 && wd.state === 'REST')) i.fire = p.guard <= 0; }
    else if (fd < 4.5 && w.face > p.z + 5) { face(foe.x, foe.z); if (fd > 1.9) i.f = 1; else i.s = side; i.fire = fd < 2.8 && n % 3 === 0; }
    else { const t = P[path], d = Math.hypot(t[0] - p.x, t[2] - p.z), use = t[3] === 'use'; if (d < (use ? 1.4 : 1) && (!use || !w.spots.some((s) => !s.done && !s.auto && w.open(s) && Math.hypot(s.x - t[0], s.z - t[2]) < 3.4))) path = Math.min(path + 1, P.length - 1); else if (!(use && d < 0.5)) go(t[0], t[2]); }
    if (w.near() && n % 30 === 0) i.use = true; g.step(dt, i);
  } return {g, at: `${g.stage}:${path} ${['x', 'y', 'z'].map((k) => g.play?.p[k].toFixed(1))} sunk ${g.play?.sunk?.toFixed(2)} face ${g.play?.face?.toFixed(0)} ${g.play?.goal?.()?.text}`};
}
test('night 10: Macklind Avenue\u2019s corners are where the map says, and no earlier night used it', () => {
  const S = mods[10].MACKLIND, map = JSON.parse(text(`maps/streets/${S.map}.json`)), line = (n) => map.ways.filter((w) => w.name === n).flatMap((w) => w.line), main = line(S.way), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.617 * Math.PI / 180), (b[1] - a[1]) * 110990);
  assert.match(map.credit, /OpenStreetMap/); const at = ['Wilson Avenue', 'Daggett Avenue', 'Shaw Avenue'].map((n) => line(n).find((p) => main.some((q) => q[0] === p[0] && q[1] === p[1]))); assert.deepEqual(at[0], S.from); let s = 0; Object.values(S.marks).forEach((v, i) => { if (i) s += m(at[i - 1], at[i]); assert.ok(Math.abs(s - v) < 0.6, `${i}: ${s}`); }); assert.ok(at[2][1] > at[0][1], 'he walks north');
  const z = -N10.stages[0].exit[2]; assert.ok(z > S.marks['DAGGETT AVE'] && z < S.marks['SHAW AVE']); for (const c of N.NIGHTS.slice(0, 9)) assert.ok(!/Macklind/.test((c.stages[0].streetReference?.way || '') + c.place), c.name);
});
test('soft ground: standing on clay takes him, a board does not, running gets him out, and every brick makes it quicker', () => {
  const at = (x, y, z, i, secs, set) => { const seen = [], g = new C.Saga(N10, (n) => seen.push(n)), w = g.play; w.foes = []; w.wardens = []; w.spots.forEach((q) => { q.done = true; }); Object.assign(w.p, {x, y, z}); set?.(w); let low = 100; for (let k = 0; k < secs / dt; k++) { g.step(dt, i); low = Math.min(low, g.hp); } return {low, w, seen}; };
  const clay = at(0, 0, -15, still, 6); assert.ok(clay.low < 90 && clay.w.sunk === 1 && clay.seen.includes('sink') && clay.seen.includes('held')); assert.equal(at(2.5, 0.14, -20, still, 20).w.sunk, 0, 'on a board'); assert.equal(at(-8.2, 0.3, -12, still, 20).low, 100, 'on the steps');
  const run = at(-3, 0, -14, {f: 1, s: 0, yaw: 0}, 2, (w) => { w.sunk = 0.95; w.deep10 = true; }); assert.ok(run.w.sunk < 0.1 && run.low === 100 && run.seen.includes('pull'), 'running lets him out'); assert.equal(at(-1.5, 0, -14, {f: 1, s: 0, yaw: 0, walk: true}, 3).w.sunk, 0, 'so does walking, if he never stopped'); assert.ok(at(-3, 0, -14, {f: 1, s: 0, yaw: 0, walk: true}, 2, (w) => { w.sunk = 0.8; }).w.sunk > 0.8, 'but once it has him he has to run');
  const g = ten(), w = g.play, holds = [w.hold]; for (const id of ['brick', 'stoop', 'window']) { w.spots.find((q) => q.id === id).done = true; holds.push(w.hold); } for (let k = 1; k < 4; k++) assert.ok(holds[k] < holds[k - 1]); g.ledger.add('mercy', 'Put a brick back, and left the light on.', 10); assert.equal(w.load, 2); assert.equal(ten(1, g.ledger).play.load, 2, 'and it stays put down in the mine'); assert.equal(ten(1).play.load, 3);
});
test('the mine: the boards rot, and it closes behind him, but never past something he still has to do', () => {
  const g = ten(1), w = g.play; w.foes = []; w.wardens = []; const [x, z] = mods[10].ROTTEN[0]; Object.assign(w.p, {x, y: 0.14, z}); for (let k = 0; k < 1.5 / dt; k++) g.step(dt, still); assert.equal(w.p.y, 0.14); for (let k = 0; k < 1.5 / dt; k++) g.step(dt, still); assert.equal(w.p.y, 0, 'through the board'); assert.equal(w.face, 14, 'it waits for his answer');
  w.spots[0].done = true; const c = w.stage.close, run = {f: 1, s: 0, yaw: 0}; assert.ok(c.rate < 2.4 * 0.8, 'slower than a walk'); void run; Object.assign(w.p, {x: 0, y: 0.14, z: -105}); w.over = false; for (let k = 0; k < 60 / dt; k++) { Object.assign(w.p, {x: 0, z: -105}); g.step(dt, still); } assert.ok(Math.abs(w.face - (-51 + 3.4)) < 0.1, `waits short of the middle: ${w.face}`); w.spots[1].done = true; for (let k = 0; k < 60 / dt; k++) { Object.assign(w.p, {x: 0, z: -105}); g.step(dt, still); } assert.ok(Math.abs(w.face - c.most) < 0.1); assert.equal(g.hp, 100, 'the brick floor at the end is safe'); Object.assign(w.p, {x: 0, y: 0, z: -90}); g.step(dt, still); assert.ok(g.hp < 100, 'and behind the face is not');
});
test('night 10 can be played to morning, whatever he chooses and whatever he owes', () => {
  for (const pick of [0, 1, 2]) for (const kind of ['', 'debt', 'mercy']) { const ledger = new C.Ledger(); if (kind) for (let i = 0; i < 6; i++) ledger.add(kind, 'before', 1); const {g, at} = dig({pick, ledger}); assert.ok(g.done, `answer ${pick} ${kind}: stuck at ${at} after ${g.falls} tries`); assert.ok(g.falls <= 6, `${g.falls} tries`); assert.equal(g.ledger.lines.filter((l) => l.ch === 10 && l.text !== 'Fed the sword his own blood.').length, 4); console.log(`# night 10, answer ${pick} ${kind || 'even'}: ${g.t.toFixed(0)} s, ${g.falls} falls`); }
});
test('the look of night 10 has both scenes, and the page is told about every event', () => { const look = text('reserve/show-me-the-dark/stl-look-10.js'); for (const s of N10.stages) assert.match(look, new RegExp(`prototype\\.${s.set} = `)); for (const n of ['sink', 'held', 'pull', 'creep', 'shut']) { assert.ok(N.EVENTS[n], n); assert.doesNotMatch(live.page, new RegExp(`\\b${n}: \\(`), n); } assert.match(after.kit, /look10\(StlZone/); assert.match(after.build, /'stl-night-10\.js','stl-look-10\.js'/); });

/* ---------------------------------------------- night 11 ---------------------------------------------- */
const N11 = N.NIGHTS[10], eleven = (stage = 0, ledger, seen = []) => { const g = new C.Saga(N11, (n) => seen.push(n), ledger); for (let i = 0; i < stage; i++) g.next(); return g; };
/** Plays night 11 by itself. It runs till its chest is most of the way full, gets down till it's clear, and gets down when the furnace warns it. */
function stoop({pick = 0, ledger, limit = 480} = {}) {
  const g = new C.Saga(N11, () => {}, ledger || new C.Ledger()); let path = 0, stage = 0, falls = 0, hop = null, low = false, coughs = 0;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(pick); continue; } const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}, P = w.stage.path; if (g.stage !== stage || g.falls !== falls) { stage = g.stage; falls = g.falls; path = 0; low = false; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => dist(a) - dist(b))[0], go = (x, z) => { if (n % 12 === 0) hop = p.ground ? way(w, p, [x, z]) : null; face(...(hop || [x, z])); i.f = 1; };
    const wd = near(w.wardens.filter((q) => q.awake && q.state !== 'DEAD')), foe = near(w.foes.filter((f) => f.hp > 0 && f.awake)), dd = wd ? dist(wd) : 99, fd = foe ? dist(foe) : 99; if (w.shots.some((q) => dist(q) < 2.6)) i.guard = true;
    if (w.seen > 72) low = true; if (w.seen < 6) low = false; i.walk = low || w.phase11 !== 'in';
    if (dd < 5) { face(wd.x, wd.z); if (dd > 2.6 && wd.state === 'STALK') i.f = 1; if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; else if (wd.state === 'STAGGERED' || (dd < 2.4 && wd.state === 'REST')) i.fire = p.guard <= 0; }
    else if (fd < 4.5) { face(foe.x, foe.z); if (fd > 1.9) i.f = 1; i.fire = fd < 2.8 && n % 3 === 0; }
    else { const t = P[path], d = Math.hypot(t[0] - p.x, t[2] - p.z), use = t[3] === 'use'; if (d < (use ? 1.4 : 1) && (!use || !w.spots.some((s) => !s.done && !s.auto && w.open(s) && Math.hypot(s.x - t[0], s.z - t[2]) < 3.4))) path = Math.min(path + 1, P.length - 1); else if (!(use && d < 0.5)) go(t[0], t[2]); }
    if (w.near() && n % 30 === 0) i.use = true; g.step(dt, i); if (g.play === w) coughs = Math.max(coughs, w.coughs);
  } return {g, coughs, at: `${g.stage}:${path} ${['x', 'y', 'z'].map((k) => g.play?.p[k].toFixed(1))} chest ${g.play?.seen?.toFixed(0)} ${g.play?.goal?.()?.text}`};
}
test('night 11: Olive Street\u2019s corners are where the map says, and no earlier night used it', () => {
  const S = mods[11].OLIVE, map = JSON.parse(text(`maps/streets/${S.map}.json`)), line = (n) => map.ways.filter((w) => w.name === n).flatMap((w) => w.line), main = line(S.way), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.637 * Math.PI / 180), (b[1] - a[1]) * 110990);
  assert.match(map.credit, /OpenStreetMap/); const at = ['North Compton Avenue', 'North Cardinal Avenue', 'North Garrison Avenue'].map((n) => line(n).find((p) => main.some((q) => q[0] === p[0] && q[1] === p[1]))); assert.deepEqual(at[0], S.from); let s = 0; Object.values(S.marks).forEach((v, i) => { if (i) s += m(at[i - 1], at[i]); assert.ok(Math.abs(s - v) < 0.6, `${i}: ${s}`); }); assert.ok(at[2][0] > at[0][0], 'he walks east');
  const z = -N11.stages[0].exit[2]; assert.ok(z > S.marks['N CARDINAL AVE'] && z < S.marks['N GARRISON AVE']); /* night 1 is on Sixth Street, two miles east, and only crosses Olive */ for (const c of N.NIGHTS.slice(0, 10)) assert.ok(!/Olive/i.test(c.stages[0].streetReference?.way || '') && !/Midtown/.test(c.place), c.name);
});
test('low air: on his feet it fills him, down low or on a grate it doesn\u2019t, and a cough wakes the block', () => {
  const at = (x, z, i, secs, ledger) => { const seen = [], g = eleven(0, ledger, seen), w = g.play; w.wardens = []; w.foes = w.foes.slice(0, 1); w.spots.forEach((q) => { q.done = true; }); Object.assign(w.foes[0], {x: 3, z: z - 25, sight: 1}); Object.assign(w.p, {x, y: 0, z}); let first = 0; for (let k = 0; k < secs / dt; k++) { g.step(dt, i); if (!first && seen.includes('cough')) first = k * dt; } return {g, w, seen, first}; }, down = {...still, walk: true};
  const up = at(0, -16, still, 10); assert.ok(up.first > 8.5 && up.first < 9.5, `${up.first}`); assert.ok(up.g.hp < 100 && up.w.foes[0].awake && up.seen.includes('chest')); assert.equal(at(0, -16, down, 20).w.seen, 0); assert.equal(at(...mods[11].GRATES[1], still, 20).w.seen, 0);
  const g = eleven(), w = g.play; w.seen = 90; w.foes = []; w.wardens = []; Object.assign(w.p, {x: 0, z: -16}); for (let k = 0; k < 3 / dt; k++) g.step(dt, down); assert.ok(w.seen < 1, 'three seconds on the ground clears him'); assert.equal(w.hid, false, 'the page never says he is hidden');
  const L = (kind) => { const l = new C.Ledger(); for (let i = 0; i < 3; i++) l.add(kind, 'x', 1); return eleven(0, l).play.hold; }; assert.ok(L('mercy') > w.hold && L('debt') < w.hold && L('debt') > 6);
  /* never a gap between grates that can't be crossed with a stop to breathe, and no grate inside something */ for (const s of N11.stages) for (const [x, z] of s.low.air) assert.ok(!s.solids.some((b) => b.y1 > 0.1 && b.y0 < 1 && x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.5), `grate ${x},${z}`);
});
test('the furnace: it waits for his answer, it warns him, and it only catches a man who is standing', () => {
  const run = (i, set) => { const seen = [], g = eleven(1, undefined, seen), w = g.play; w.foes = []; w.wardens = []; if (set) w.spots[0].done = true; const [x, z] = mods[11].VENTS[1]; let low = 100; for (let k = 0; k < 13 / dt; k++) { Object.assign(w.p, {x, z}); g.step(dt, i); low = Math.min(low, g.hp); } return {seen, low, w}; };
  assert.ok(!run(still, false).seen.includes('draws')); const up = run(still, true); assert.ok(up.seen.indexOf('draws') < up.seen.indexOf('exhale') && up.seen.includes('scorch') && up.low < 90, 'even on a grate'); const down = run({...still, walk: true}, true); assert.ok(down.seen.includes('exhale') && down.low === 100); const b = N11.stages[1].low.breath; assert.ok(b.warn > 2 && b.every - b.warn - b.out > 5);
});
test('night 11 can be played to morning, whatever he chooses and whatever he owes', () => {
  for (const pick of [0, 1, 2]) for (const kind of ['', 'debt', 'mercy']) { const ledger = new C.Ledger(); if (kind) for (let i = 0; i < 6; i++) ledger.add(kind, 'before', 1); const {g, at, coughs} = stoop({pick, ledger}); assert.ok(g.done, `answer ${pick} ${kind}: stuck at ${at} after ${g.falls} tries`); assert.ok(g.falls <= 6, `${g.falls} tries`); assert.equal(g.ledger.lines.filter((l) => l.ch === 11 && l.text !== 'Fed the sword his own blood.').length, 4); console.log(`# night 11, answer ${pick} ${kind || 'even'}: ${g.t.toFixed(0)} s, ${g.falls} falls, ${coughs} coughs`); }
});
test('the look of night 11 has both scenes, it reads the ledger\u2019s own words, and the page is told about every event', () => {
  const look = text('reserve/show-me-the-dark/stl-look-11.js'), wrote = N11.stages.flatMap((s) => s.spots).flatMap((q) => q.ask?.options || []).map((o) => o.ledger[1]); for (const s of N11.stages) assert.match(look, new RegExp(`prototype\\.${s.set} = `)); for (const [, re] of look.matchAll(/wrote\(\/\^(.*?)\/\)/g)) assert.ok(wrote.some((t) => t.startsWith(re)), re);
  for (const n of ['chest', 'clear11', 'cough', 'draws', 'exhale', 'scorch']) { assert.ok(N.EVENTS[n], n); assert.doesNotMatch(live.page, new RegExp(`\\b${n}: \\(`), n); } for (const e of Object.values(mods[11].EVENTS)) if (e.cue) assert.ok(N.SHOUTS.some((o) => o.replace(/!/g, '.').replace(/\.$/, '') === e.cue), e.cue); assert.match(after.kit, /look11\(StlZone/); assert.match(after.build, /'stl-night-11\.js','stl-look-11\.js'/);
});
