import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
const V = await import('./deploy/stl-lines.mjs'), {C, N} = V, dt = 1 / 60;
/** The next step of the shortest way on this floor, on a 0.6 m grid, or null when there isn't one. */
function way(w, p, t, avoid = []) {
  const G = 0.6, y = p.y, pad = 0.5, key = (a, b) => a * 4096 + b, ok = new Map(), free = (a, b) => { const k = key(a + 2048, b + 2048); if (ok.has(k)) return ok.get(k); const x = a * G, z = b * G; let floor = false, wall = false; for (const s of w.solids) { if (s.gone) continue; if (x > s.x0 + 0.2 && x < s.x1 - 0.2 && z > s.z0 + 0.2 && z < s.z1 - 0.2 && Math.abs(s.y1 - y) < 0.35) floor = true; if (s.y1 > y + 0.4 && s.y0 < y + 1.6 && x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad) { wall = true; break; } } const v = floor && !wall && !avoid.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6); ok.set(k, v); return v; };
  const s = [Math.round(p.x / G), Math.round(p.z / G)], e = [Math.round(t[0] / G), Math.round(t[2] / G)], from = new Map([[key(s[0] + 2048, s[1] + 2048), null]]); let edge = [s], best = null, bd = 99; for (let n = 0; n < 700 && edge.length; n++) { const next = []; for (const c of edge) { const d = Math.hypot(c[0] - e[0], c[1] - e[1]); if (d < bd) { bd = d; best = c; } if (d < 1) { next.length = 0; edge = []; break; } for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = c[0] + dx, b = c[1] + dz, k = key(a + 2048, b + 2048); if (from.has(k) || !free(a, b) || (dx && dz && (!free(a, c[1]) || !free(c[0], b)))) continue; from.set(k, c); next.push([a, b]); } } if (bd < 1) break; edge = next; }
  if (!best || bd > 3) return null; const line = []; for (let c = best; c; c = from.get(key(c[0] + 2048, c[1] + 2048))) line.push(c); line.reverse(); const c = line[Math.min(2, line.length - 1)]; return line.length < 3 ? null : [c[0] * G, y, c[1] * G];
}
/** Plays a night by itself: follows the path, uses what it passes, fights what it meets, and keeps looking at the wax when it can. */
export function bot(night, {pick = 0, ledger = new C.Ledger(), limit = 420} = {}) {
  const g = new C.Saga(N.NIGHTS[night - 1], () => {}, ledger); let path = 0, stage = -1, stay = -1, since = 0, tries = 0, leap = 0, hop = null;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(Math.min(pick, g.asking.options.length - 1)); continue; } const w = g.play, p = w.p, st = w.stage, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0, half: 0.92}; if (g.stage !== stage || g.falls !== tries) { stage = g.stage; tries = g.falls; path = 0; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => dist(a) - dist(b))[0];
    const foe = near(w.foes.filter((f) => f.hp > 0 && f.awake && Math.abs(f.y - p.y) < 1.8)), fd = foe ? dist(foe) : 99, wd = near(w.wardens.filter((q) => q.awake && q.state !== 'DEAD' && Math.abs(q.y - p.y) < 1)), dd = wd ? dist(wd) : 99, doll = near(w.dolls.filter((d) => d.awake && d.broken <= 0 && Math.abs(d.y - p.y) < 1.5)), ld = doll ? dist(doll) : 99;
    const blocked = () => { const a = p.z - Math.cos(i.yaw) * 0.6 * i.f; return w.trains.some((q) => Math.abs(a - q.z) < 2.4 && Math.abs(p.z - q.z) >= 2 && [0, 0.3, 0.6, 0.9, 1.2, 1.5].some((s) => w.on(q, p.x, w.t + s, 6))); };
    if (w.shots.some((q) => dist(q) < 2.6 && q.y < p.y + 2.2 && !q.trap)) i.guard = true; const copy = near(w.copies.filter((c) => c.here && Math.abs(c.y - p.y) < 1.5)), cd = copy ? dist(copy) : 99; const spot = w.near(); if (spot && n % 30 === 0) i.use = true;
    if (wd && dd < 6 && dd < fd + 1) { face(wd.x, wd.z); if (wd.state === 'TELL' && wd.t > 0.38) i.guard = true; else if (wd.state === 'STAGGERED' || (dd < 2.4 && wd.state === 'REST')) { i.f = dd > 1.8 ? 1 : 0; i.fire = p.guard <= 0; } }
    else if (foe && fd < 7 && Math.abs(p.z - foe.z) < 7) { face(foe.x, foe.z); i.f = fd > 1.9 ? 1 : 0; const a = {x: p.x - Math.sin(i.yaw) * 1.2, z: p.z - Math.cos(i.yaw) * 1.2}; if (!w.solids.some((b) => !b.gone && a.x > b.x0 && a.x < b.x1 && a.z > b.z0 && a.z < b.z1 && Math.abs(b.y1 - p.y) < 0.5)) i.f = 0; if (fd < 2.8) i.fire = n % 3 === 0; if (i.f && Math.hypot(p.vx, p.vz) < 0.4 && n % 40 > 20) { i.s = 1; if (n % 40 === 30) i.jump = true; } }
    else if (cd < 2.4 && p.ground) { face(copy.x, copy.z); i.fire = n % 3 === 0; }
    else if (ld < 2.6) { face(doll.x, doll.z); i.fire = n % 3 === 0; i.f = ld > 1.9 ? 1 : 0; }
    else { const t = st.path[path]; if (!t) { path = st.path.length - 1; continue; } const d = Math.hypot(t[0] - p.x, t[2] - p.z), use = t[3] === 'use'; const shut = t[3] === 'edge' && w.solids.some((b) => b.root && !b.gone && Math.abs(b.z0 - t[2]) < 4); if (!shut && t[3] !== 'hide' && d < (use ? 1.4 : 0.9) && (p.ground || !t[3] || use) && (!use || !w.spots.some((s) => !s.done && !s.auto && w.open(s) && Math.hypot(s.x - t[0], s.z - t[2]) < 3))) path = Math.min(path + 1, st.path.length - 1); if (t[3] === 'edge' && w.solids.some((b) => b.root && !b.gone && Math.abs(b.z0 - p.z) < 4)) { face(p.x, p.z - 5); i.f = 0; if (!g.lit) i.edge = n % 20 === 0; else i.fire = n % 3 === 0; } if (t[3] === 'step') i.roll = Math.floor(n / 20) % 2 === 0;
      if (n % 12 === 0) hop = p.ground && (!t[3] || use) && d > 1.2 ? way(w, p, t) : null; const to = hop || t; face(to[0], to[2]); i.f = use && d < 1 ? 0 : 1; if ((t[3] === 'jump' || t[3] === 'leap') && p.ground && !p.vault) { const ax = p.x - Math.sin(i.yaw) * 0.55, az = p.z - Math.cos(i.yaw) * 0.55, on = w.solids.some((b) => !b.gone && ax > b.x0 && ax < b.x1 && az > b.z0 && az < b.z1 && Math.abs(b.y1 - p.y) < 0.3), wall = w.solids.some((b) => !b.gone && p.x > b.x0 - 1.3 && p.x < b.x1 + 1.3 && p.z > b.z0 - 1.3 && p.z < b.z1 + 1.3 && b.y1 > p.y + 0.4 && b.y1 < p.y + 2.4 && !b.slick); if (!on || wall) i.jump = true; leap = 1; } else if (t[3] === 'leap' && !p.ground && p.vy < -3.5 && leap) { i.jump = true; leap = 0; }
      if (!t[3] && Math.hypot(p.vx, p.vz) < 0.4 && n % 60 > 30) { i.s = n % 240 > 120 ? 1 : -1; if (n % 60 === 40) i.jump = true; } }
    if (st.path?.[path]?.[3] === 'leap' && !p.hook) { const h = w.hookable(i.yaw); if (h && h.z < p.z && Math.hypot(h.x - p.x, h.z - p.z) < 13) i.use = true; } if (st.surge && p.ground && p.y > 1) { const q = w.tide(); if (q.left < 6.4 && Math.abs((st.path[path]?.[1] ?? 0) - p.y) > 0.5) { i.f = 0; i.s = 0; i.jump = false; } } if (st.balls && i.f) { const ax = p.x - Math.sin(i.yaw) * 1.2, az = p.z - Math.cos(i.yaw) * 1.6; if (st.balls.some((q) => (az - q.z) * (p.z - q.z) <= 0 || Math.abs(az - q.z) < 1.9 ? Math.abs(p.z - q.z) > 1.7 && [0, 0.15, 0.3, 0.45, 0.6].some((k) => Math.abs(w.crane(q, w.t + k).x - ax) < 2.6) : false)) { i.f = 0; i.s = 0; i.jump = false; } } if (w.trains.length && i.f && blocked()) { i.f = 0; i.s = 0; i.jump = false; }
    if (w.seen !== undefined) { const t = st.path[path], c = w.coat, hide = t?.[3] === 'hide' && Math.hypot(t[0] - p.x, t[2] - p.z) < 1.5, hot = w.eyes.some((e) => e.hp > 0 && (e.mad > 0 || (e.z < p.z + 4 && e.z > p.z - 26 && Math.hypot(e.x - p.x, e.z - p.z) < 13))) || (c && c.state !== 'GONE' && c.state !== 'EMPTY' && !(c.z > p.z + 4 && dist(c) > 6)); if (stay !== path) { stay = path; since = w.t; } if (hide && hot && w.t - since < 34) { i.f = 0; i.s = 0; i.jump = false; i.walk = true; path = stay; if (c && c.state === 'HUNT') { face(c.x, c.z); i.gun = n % 40 === 0; } } else if (c?.state === 'HUNT' && dist(c) < 9 && w.gun > 0) { face(c.x, c.z); i.gun = n % 30 === 0; }
      if (hide && !hot) path = Math.min(path + 1, st.path.length - 1); const e = near(w.eyes.filter((q) => q.hp > 0)); if (e && w.gun > 0 && w.seen > 45) { const b = w.body(e), L = Math.hypot(b.x - p.x, b.z - p.z); face(b.x, b.z); i.pitch = Math.atan2(b.y - p.y - 1.5, L); i.gun = true; i.f = 0; } }
    g.step(dt, i);
  } return {g, at: `${g.stage}:${path} ${Object.values(g.play?.p || {}).slice(0, 3)} ${g.play?.goal?.()?.text}`};
}
test('every night can be played to the end, whatever you choose', () => { for (const c of N.NIGHTS.slice(0, 7)) /* 8 on: reserve/test/show-me-the-dark.test.mjs */ for (const pick of [0, 1, 2]) { const {g, at} = bot(c.id, {pick}); assert.ok(g.done, `night ${c.id}, answer ${pick}: stuck at ${at} after ${g.falls} tries`); assert.ok(g.falls <= 8, `night ${c.id}: ${g.falls} tries`); } });
test('what you choose goes in the ledger', () => { const {g} = bot(1, {pick: 0}), h = bot(1, {pick: 1}); assert.ok(g.ledger.count('mercy') >= 2 && g.ledger.weight > 0); assert.ok(h.g.ledger.count('debt') >= 1); });
test('seasons: eight nights each, and the count starts over', () => { assert.equal(N.label(8), 'night 8'); assert.equal(N.label(9, true), 'Season 2, night 1'); assert.equal(N.title({id: 16, name: 'X'}), 'Season 2, night eight. X.'); N.NIGHTS.forEach((c, i) => { assert.equal(c.id, i + 1); assert.equal(c.name, N.NAMES[i]); }); });
test('the streets are the real ones, and as long as they really are', () => {
  const m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.6285 * Math.PI / 180), (b[1] - a[1]) * 110990); for (const s of [N.SIXTH, N.COMPTON, N.CARTER, N.CHEROKEE, N.BROADWAY, N.VIRGINIA, N.OSAGE].filter(Boolean)) { const way = s.map ? JSON.parse(readFileSync(new URL(`./maps/streets/${s.map}.json`, import.meta.url), 'utf8')).ways.filter((w) => w.name === s.way).map((w) => [w.id, w.name, w.line]) : V.W.filter((w) => w[1] === s.way); assert.ok(way.length, s.way); const near = Math.min(...way.flatMap((w) => w[2]).map((p) => m(p, s.from))); assert.ok(near < 60, `${s.way} is ${near | 0} m from where the night starts`); }
});
test('the trains: they come when they come, they hit hard, and they hit everybody', () => { const g = new C.Saga(N.NIGHTS[1]); g.next(); const w = g.play, q = w.trains[0]; w.foes = w.foes.slice(0, 1); const f = w.foes[0]; let n = 0; while (!w.on(q, 0) && n++ < 4000) g.step(dt, {f: 0, s: 0, yaw: 0}); Object.assign(w.p, {x: 0, y: 0, z: q.z}); Object.assign(f, {x: -2, z: q.z, y: 0}); const hp = g.hp; g.step(dt, {f: 0, s: 0, yaw: 0}); assert.ok(g.hp <= hp - 40); assert.ok(Math.abs(w.p.z - q.z) > 2); assert.ok(f.hp <= 0); });
test('the picture: it does what he did, and it only hurts him if he waits for it', () => { const g = new C.Saga(N.NIGHTS[2]); const w = g.play; w.foes = []; w.wardens = []; w.copy(); const c = w.copies[0]; Object.assign(w.p, {x: 0, y: 0, z: 6}); for (let i = 0; i < 150; i++) g.step(dt, {f: 1, s: 0, yaw: 0}); assert.ok(c.here || c.broken <= 0); const hp = g.hp; for (let i = 0; i < 400 && g.hp === hp; i++) g.step(dt, {f: 0, s: 0, yaw: 0}); assert.ok(g.hp < hp, 'it reaches him when he stops'); assert.ok(c.broken > 0); });
test('the cold: it climbs, orange takes it off, blue puts it on, and only a shadow step goes through ice', () => {
  const still = {f: 0, s: 0, yaw: 0}, at = (x, z, sec, i = still) => { const g = new C.Saga(N.NIGHTS[3]), w = g.play; w.foes = []; w.wardens = []; w.cold = 50; Object.assign(w.p, {x, y: 0, z}); for (let k = 0; k < sec / dt; k++) g.step(dt, i); return {g, w}; };
  assert.ok(at(0, -25, 2).w.cold > 53); assert.ok(at(-2, -9, 1.5).w.cold < 10); assert.ok(at(2.4, -36, 1.5).w.cold > 65); const f = at(0, -25, 0); f.w.cold = 100; const hp = f.g.hp; for (let k = 0; k < 130; k++) f.g.step(dt, still); assert.ok(f.g.hp < hp);
  const run = at(0, -55, 1.2, {f: 1, s: 0, yaw: 0, fire: true}); assert.ok(run.w.p.z > -57.8, 'a sword and a run do nothing'); for (let k = 0; k < 90; k++) run.g.step(dt, {f: 1, s: 0, yaw: 0, roll: k < 5}); assert.ok(run.w.p.z < -58.5, 'through: ' + run.w.p.z);
});
test('the water: it warns you, it takes you if you stay down, it leaves you if you climb, and it takes them too', () => {
  const g = new C.Saga(N.NIGHTS[4]), w = g.play, still = {f: 0, s: 0, yaw: 0}; w.wardens = []; w.foes = w.foes.slice(0, 1); Object.assign(w.foes[0], {x: 6, z: -24, awake: false}); w.t = 10; Object.assign(w.p, {x: 0, y: 0, z: -24}); while (w.tide().left > 0) g.step(dt, still); const hp = g.hp; for (let i = 0; i < 200; i++) g.step(dt, still); assert.ok(g.hp < hp && w.p.z > -24, 'swept back'); assert.ok(w.foes[0].hp <= 0);
  const h = new C.Saga(N.NIGHTS[4]), q = h.play; q.foes = []; q.wardens = []; q.t = 10; Object.assign(q.p, {x: -4, y: 1.3, z: -13}); for (let i = 0; i < 900; i++) h.step(dt, still); assert.equal(h.hp, 100);
});
test('the roots: only a lit sword, and on this night it isn\u2019t a debt', () => {
  const g = new C.Saga(N.NIGHTS[4]), w = g.play; w.foes = []; w.wardens = []; Object.assign(w.p, {x: 0, y: 0, z: -45}); const r = w.solids.find((b) => b.root); for (let i = 0; i < 60; i++) g.step(dt, {f: 0, s: 0, yaw: 0, fire: true}); assert.ok(!r.gone); g.step(dt, {f: 0, s: 0, yaw: 0, edge: true}); for (let i = 0; i < 60; i++) g.step(dt, {f: 0, s: 0, yaw: 0, fire: true}); assert.ok(r.gone); assert.equal(g.ledger.count('debt'), 0); assert.equal(g.ledger.count('seen'), 1);
});
test('Night 5: North Broadway\u2019s corners, Howard Street among them, are where the map says', () => {
  const ways = JSON.parse(readFileSync(new URL('./maps/streets/stl-old-north.json', import.meta.url), 'utf8')).ways, B = ways.filter((w) => w.name === 'North Broadway').flatMap((w) => w.line), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.648 * Math.PI / 180), (b[1] - a[1]) * 110990), at = (n) => ways.filter((w) => w.name === n).flatMap((w) => w.line).find((p) => B.some((q) => q[0] === p[0] && q[1] === p[1])); const all = ['Brooklyn Street', 'Mound Street', 'North 7th Street', 'Howard Street'].map(at); assert.deepEqual(all[0], N.BROADWAY.from); let s = 0; Object.values(N.BROADWAY.marks).forEach((v, i) => { if (i) s += m(all[i - 1], all[i]); assert.ok(Math.abs(s - v) < 0.6, `${i}: ${s}`); });
});
test('the cranes: they swing on their own time, they hurt, they take anybody, and a dodge goes under', () => {
  const at = (roll) => { const g = new C.Saga(N.NIGHTS[5]), w = g.play, q = w.stage.balls[0]; w.wardens = []; w.foes = w.foes.slice(0, 1); Object.assign(w.foes[0], {x: 1.2, z: q.z, y: 0, awake: false}); Object.assign(w.p, {x: 0, y: 0, z: q.z}); for (let i = 0; i < 400 && g.hp === 100 && w.foes[0].hp > 0; i++) { Object.assign(w.p, {x: 0, z: q.z}); if (roll) w.p.roll = 0.2; g.step(dt, {f: 0, s: 0, yaw: 0}); } return {g, w}; }; const a = at(false); assert.ok(a.g.hp < 70 || a.w.foes[0].hp <= 0); const b = at(true); assert.ok(b.w.foes[0].hp <= 0); assert.equal(b.g.hp, 100);
});
test('Night 7, the lights: they find him in the open, they lose him under a porch or down by a car, and a shot puts one out and turns the rest', () => {
  const still = {f: 0, s: 0, yaw: 0}, at = (x, z, i = still, sec = 9) => { const g = new C.Saga(N.NIGHTS[6]), w = g.play; w.foes = []; w.wardens = []; Object.assign(w.p, {x, y: 0, z}); let top = 0; for (let k = 0; k < sec / dt; k++) { g.step(dt, i); top = Math.max(top, w.seen); } return {g, w, top}; };
  assert.ok(at(0, -32, still, 30).top > 95, 'the open'); assert.equal(at(7, -32, still, 30).top, 0, 'a porch'); assert.equal(at(1.8, -57, {...still, walk: true}, 30).top, 0, 'down by a car'); assert.ok(at(1.8, -57, still, 30).top > 20, 'standing by a car');
  const {g, w} = at(0, -28, still, 0.1); w.gun = 1; const e = w.eyes[0], b = w.body(e); w.p.yaw = Math.atan2(-(b.x - w.p.x), -(b.z - w.p.z)); g.step(dt, {f: 0, s: 0, yaw: w.p.yaw, pitch: Math.atan2(b.y - 1.5, Math.hypot(b.x - w.p.x, b.z - w.p.z)), gun: true}); assert.equal(e.hp, 0); assert.equal(w.gun, 0); assert.ok(w.eyes[1].look, 'the others heard');
});
test('Night 7, the coat: a closet hides him, a hall does not, a sword does nothing, a bullet does', () => {
  const run = (x, z, walk, sec = 40) => { const g = new C.Saga(N.NIGHTS[6]); g.next(); const w = g.play; Object.assign(w.p, {x, y: 0, z}); let low = 100, min = 99; for (let k = 0; k < sec / dt; k++) { g.step(dt, {f: 0, s: 0, yaw: 0, walk}); low = Math.min(low, g.hp); min = Math.min(min, Math.hypot(w.coat.x - w.p.x, w.coat.z - w.p.z)); } return {g, w, low, min}; };
  const a = run(4.6, -43, true); assert.ok(a.min < 9 && a.low === 100, `closet ${a.min} ${a.low}`); assert.ok(run(0, -42, false).low < 60);
  const g = new C.Saga(N.NIGHTS[6]); g.next(); const w = g.play, c = w.coat; Object.assign(w.p, {x: 0, y: 0, z: -40}); w.solids = w.solids.filter((s) => !s.sofa); Object.assign(c, {x: 0, z: -42}); g.step(dt, {f: 0, s: 0, yaw: 0, fire: true}); assert.notEqual(c.state, 'EMPTY'); g.step(dt, {f: 0, s: 0, yaw: 0, gun: true}); assert.equal(c.state, 'EMPTY'); assert.equal(w.gun, 3);
});
test('Night 7: Osage Street\u2019s corners are where the map says', () => {
  const ways = JSON.parse(readFileSync(new URL('./maps/streets/stl-dutchtown.json', import.meta.url), 'utf8')).ways, B = ways.filter((w) => w.name === 'Osage Street').flatMap((w) => w.line), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.58 * Math.PI / 180), (b[1] - a[1]) * 110990), at = (n) => ways.filter((w) => w.name === n).flatMap((w) => w.line).find((p) => B.some((q) => q[0] === p[0] && q[1] === p[1]));
  assert.deepEqual(at('Louisiana Avenue'), N.OSAGE.from); const v = at('Virginia Avenue'), c = at('South Compton Avenue'), d = m(N.OSAGE.from, v); assert.ok(Math.abs(d - N.OSAGE.marks['VIRGINIA AVE']) < 0.6, d); assert.ok(Math.abs(d + m(v, c) - N.OSAGE.marks['S COMPTON AVE']) < 0.6);
});
test('Night 6: Virginia Avenue\u2019s corners are where the map says', () => {
  const ways = JSON.parse(readFileSync(new URL('./maps/streets/stl-carondelet.json', import.meta.url), 'utf8')).ways, B = ways.filter((w) => w.name === 'Virginia Avenue').flatMap((w) => w.line), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.66 * Math.PI / 180), (b[1] - a[1]) * 110990), at = (n) => ways.filter((w) => w.name === n).flatMap((w) => w.line).filter((p) => B.some((q) => q[0] === p[0] && q[1] === p[1]));
  assert.ok(at('Haven Street').some((p) => m(p, N.VIRGINIA.from) < 0.01)); const k = at('Krauss Street').find((p) => Math.abs(m(N.VIRGINIA.from, p) - 82.3) < 0.7); assert.ok(k); assert.ok(at('Loughborough Avenue').some((p) => Math.abs(82.3 + m(k, p) - 191.2) < 0.9));
});
test('Night 4: Cherokee Street\u2019s corners are where the map says', () => {
  const ways = JSON.parse(readFileSync(new URL('./maps/streets/stl-cherokee-street.json', import.meta.url), 'utf8')).ways, line = ways.filter((w) => w.name === 'Cherokee Street').flatMap((w) => w.line), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(38.5935 * Math.PI / 180), (b[1] - a[1]) * 110990); const corner = (n) => ways.filter((w) => w.name === n).flatMap((w) => w.line).find((p) => line.some((q) => q[0] === p[0] && q[1] === p[1]));
  assert.deepEqual(corner('South Jefferson Avenue'), N.CHEROKEE.from); assert.ok(Math.abs(m(N.CHEROKEE.from, corner('Texas Avenue')) - N.CHEROKEE.marks['TEXAS AVE']) < 0.5); assert.ok(Math.abs(m(N.CHEROKEE.from, corner('Ohio Avenue')) - N.CHEROKEE.marks['OHIO AVE']) < 0.5);
});
test('Night 1 cross streets use retained TIGER distances and inventory associations', () => {
  const source = JSON.parse(readFileSync(new URL('./docs/street-atlas/sources/stl-night1-tiger2025.geojson', import.meta.url), 'utf8'));
  assert.equal(source.features.length, 7);
  const six = source.features.find((f) => f.properties.LINEARID === N.SIXTH.source)?.geometry.coordinates;
  assert.ok(six?.length > 10);
  const R = 6371008.8, rad = (n) => n * Math.PI / 180, metres = (a, b) => Math.hypot(rad(b[0] - a[0]) * Math.cos(rad((a[1] + b[1]) / 2)), rad(b[1] - a[1])) * R;
  const nearest = (target) => { let best = {d: Infinity, s: 0}, s = 0; for (let i = 1; i < six.length; i++) { const a = six[i - 1], b = six[i], lat = (a[1] + b[1] + target[1]) / 3, c = Math.cos(rad(lat)), ax = rad(a[0]) * c * R, ay = rad(a[1]) * R, bx = rad(b[0]) * c * R, by = rad(b[1]) * R, tx = rad(target[0]) * c * R, ty = rad(target[1]) * R, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((tx - ax) * dx + (ty - ay) * dy) / (dx * dx + dy * dy))), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = metres(p, target), at = s + metres(a, p); if (d < best.d) best = {d, s: at}; s += metres(a, b); } return best; };
  const start = nearest(N.SIXTH.from); assert.ok(start.d < 0.6, `stage start offset ${start.d.toFixed(2)} m`);
  const cross = (name) => { let best = {d: Infinity}; for (const f of source.features.filter((q) => q.properties.FULLNAME === name)) for (const p of f.geometry.coordinates) { const n = nearest(p); if (n.d < best.d) best = n; } return best; };
  const locust = cross('Locust St'), olive = cross('Olive St'), charles = cross('St Charles St');
  assert.ok(locust.d < 0.01 && olive.d < 0.01);
  assert.ok(Math.abs(start.s - locust.s - N.SIXTH.marks['LOCUST ST']) < 0.15);
  assert.ok(Math.abs(start.s - olive.s - N.SIXTH.marks['OLIVE ST']) < 0.15);
  assert.ok(charles.d > 106 && charles.d < 108, `retained St Charles source gap ${charles.d.toFixed(1)} m`);
  const inventory = readFileSync(new URL('./docs/street-atlas/stl.csv', import.meta.url), 'utf8').split('\n').filter((row) => /^stl-(?:n_6th_st|locust_st|olive_st|st_charles_st),/.test(row));
  assert.equal(inventory.length, 4); for (const row of inventory) assert.match(row, /Show Me the Dark: Night 1/);
});
test('the wax: still while you look, on you when you don\u2019t, and the sword only buys time', () => {
  const g = new C.Saga(N.NIGHTS[0]); g.next(); const w = g.play, d = w.dolls[0]; w.wardens = []; w.dolls = [d]; Object.assign(w.p, {x: -9, y: 0, z: -4 + 1.2}); Object.assign(w.p, {x: -4, z: -11}); const yaw = Math.atan2(-(d.x + 4), -(d.z + 11)), x0 = d.x; for (let i = 0; i < 90; i++) g.step(dt, {f: 0, s: 0, yaw, half: 0.9}); assert.equal(d.x, x0); assert.ok(d.awake); const hp = g.hp; for (let i = 0; i < 240 && g.hp === hp; i++) g.step(dt, {f: 0, s: 0, yaw: yaw + Math.PI, half: 0.9}); assert.ok(g.hp < hp); d.broken = 0; Object.assign(d, {x: w.p.x - 1.6, z: w.p.z}); g.step(dt, {f: 0, s: 0, yaw, half: 0.9, fire: true}); assert.ok(d.broken > 0); d.broken = dt / 2; for (let i = 0; i < 10; i++) g.step(dt, {f: 0, s: 0, yaw, half: 0.9}); assert.equal(d.x, d.home.x);
});
test('every line has its recording', () => { const n = Object.keys(V.files); assert.ok(n.length > 25); for (const t of N.LINES) assert.ok(t[1]); if (process.env.RECORDING) return; const dir = new URL('./axiom0-casino/floor/stl-voice/', import.meta.url); assert.deepEqual(n.filter((f) => !existsSync(new URL(f + '.mp3', dir))), []); assert.equal(readdirSync(dir).filter((f) => f.endsWith('.mp3')).length, n.length); });

test('Compton and Carter street markers match connected OSM source stations', () => {
  const read = (file) => JSON.parse(readFileSync(new URL('./docs/street-atlas/sources/' + file, import.meta.url), 'utf8'));
  const { ways } = read('stl-night23-osm-2026-12-23.json');
  const tiger = read('stl-night23-tiger2026.geojson').features;
  const scale = 111320 * Math.cos(38.65 * Math.PI / 180);
  const project = ([lon, lat]) => [lon * scale, lat * 110990];
  const near = (line, coordinate) => {
    const [x, y] = project(coordinate);
    let best = { distance: Infinity }, along = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = project(line[i - 1]), [bx, by] = project(line[i]);
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      if (!len) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len ** 2));
      const distance = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (distance < best.distance) best = { distance, station: along + t * len };
      along += len;
    }
    return best;
  };
  const joinWays = (ids, reverseStart = false) => {
    const first = ways[ids[0]].line.slice();
    const line = reverseStart ? first.reverse() : first;
    for (const id of ids.slice(1)) {
      const next = ways[id].line.slice();
      if (String(next.at(-1)) === String(line.at(-1))) next.reverse();
      assert.deepEqual(next[0], line.at(-1), `Way ${id} disconnected`);
      line.push(...next.slice(1));
    }
    return line;
  };
  const compton = joinWays([1370958808, 625012080, 28656114, 28656115, 624289405, 151147589], true);
  const carter = joinWays([909958118, 707239566, 707239565, 6417228, 707239567]);
  const check = (stage, line, name, point, wayId, tigerId) => {
    const origin = near(line, stage.from), hit = near(line, point);
    assert.ok(origin.distance < 2 && hit.distance < 0.02, name);
    assert.ok(Math.abs(hit.station - origin.station - stage.marks[name]) < 0.15, name);
    assert.ok(near(ways[wayId].line, point).distance < 0.02, name);
    const independent = tiger.find((f) => f.properties.LINEARID === tigerId).geometry.coordinates;
    assert.ok(near(independent, point).distance < 4.1, `TIGER centerline disagrees for ${name}`);
  };
  check(N.COMPTON, compton, 'MARKET ST', [-90.2272834, 38.6310354], 836091104, '1105046637988');
  check(N.COMPTON, compton, 'SPRUCE ST', [-90.2276334, 38.6300211], 6409689, '110451966643');
  check(N.COMPTON, compton, 'I-64 NORTH CARRIAGEWAY', [-90.22746472945, 38.6305108088], 118575697, '11040500349467');
  check(N.COMPTON, compton, 'I-64 SOUTH CARRIAGEWAY', [-90.22757330009, 38.63019075099], 649845592, '11040260857477');
  check(N.CARTER, carter, 'PECK ST', [-90.2108366, 38.6676188], 6423758, '110451963638');
  check(N.CARTER, carter, 'N GRAND BLVD', [-90.2117039, 38.6682237], 624281516, '110451964204');
  check(N.CARTER, carter, 'OBEAR AVE', [-90.212867, 38.6687329], 6425802, '110451964609');
  assert.equal(ways[28656114].tags.bridge, 'yes');
  assert.equal(ways[28656114].tags.layer, '1');
  assert.ok(N.CARTER.marks['OBEAR AVE'] > 205.5);
  assert.ok(-N.NIGHTS[2].stages[0].exit[2] < N.CARTER.marks['OBEAR AVE']);
  assert.equal(N.NIGHTS[1].stages[0].streetReference, N.COMPTON);
  assert.equal(N.NIGHTS[2].stages[0].streetReference, N.CARTER);
  const inventory = readFileSync(new URL('./docs/street-atlas/stl.csv', import.meta.url), 'utf8');
  const newRows = inventory.trim().split('\n').filter((r) => r.endsWith(',v23'));
  assert.equal(newRows.length, 4);
  assert.ok(newRows.every((r) => /,Identified only,/.test(r)));
  assert.doesNotMatch(inventory, /^stl-(obear_ave|i_64),/m);
});

test('Nights 4 and 5 use shared source corner nodes and distinguish closed background streets', () => {
 const source = JSON.parse(readFileSync('docs/street-atlas/sources/stl-night45-osm-2026-12-23.json', 'utf8'));
 const rows = readFileSync('docs/street-atlas/v25-stl-nights.csv', 'utf8').trim().split('\n').slice(1).map(line => line.split(','));
 assert.equal(rows.length, 7);
 for (const [space, , , cross, key, station, lat, lon, node, main, side] of rows) {
   const route = source.routes.find(route => route.gameSpace === space);
   const reference = N.NIGHTS.find(night => space.endsWith(String(night.id))).stages[0].streetReference;
   assert.ok(Object.values(reference.marks).includes(+station), cross);
   for (const way of [+main, +side]) assert.ok(route.osmWays.find(row => row.id === way).nodes.some(([id, x, y]) => id === +node && x === +lon && y === +lat), cross);
   assert.equal(Boolean(key), cross !== 'North 7th Street' && cross !== 'Howard Street');
 }
});

test('Nights 6 and 7: independent source nodes, stage bounds and unique street associations', () => {
  const read = name => readFileSync(new URL('./docs/street-atlas/' + name, import.meta.url), 'utf8');
  const source = JSON.parse(read('sources/stl-night67-osm-2026-12-23.json'));
  const tiger = JSON.parse(read('sources/stl-night67-tiger2026.geojson'));
  const inventory = read('stl.csv').trim().split('\n').slice(1);
  const rows = read('v26-stl-nights.csv').trim().split('\n').slice(1).map(line => line.split(','));
  const metres = (a,b) => Math.hypot((a[0]-b[0])*111195*Math.cos((a[1]+b[1])*Math.PI/360),(a[1]-b[1])*111195);
  const newKeys = inventory.filter(row => row.endsWith(',v26')).map(row => row.split(',')[0]).sort();
  assert.deepEqual(newKeys, ['stl-haven_st','stl-krauss_st','stl-louisiana_ave','stl-osage_st','stl-virginia_ave']);
  assert.equal(new Set(inventory.map(row => row.split(',')[0])).size, inventory.length);
  assert.equal(rows.length, 6);
  for (const route of source.routes) {
    const night = N.NIGHTS.find(n => route.gameSpace.endsWith(String(n.id)));
    const stage = night.stages[0], ref = stage.streetReference;
    assert.ok(stage.solids.some(s => Math.abs((s.z0+s.z1)/2+route.stageEndM)<0.01 && s.x0 < -30 && s.x1 > 30 && s.y1 > 2));
    const corners = rows.filter(row => row[0] === route.gameSpace);
    let previous = ref.from, distance = 0;
    for (const [, main, key, cross, crossKey, station, lat, lon, node, mainWay, sideWay, mainDate, sideDate, mainTiger, sideTiger, offset] of corners) {
      assert.equal(main, ref.way);
      assert.ok(Object.values(ref.marks).includes(+station), cross);
      const p = [+lon,+lat];
      distance += metres(previous,p); previous = p;
      assert.ok(Math.abs(distance - +station)<0.9, cross);
      for (const [id, name, date] of [[mainWay,main,mainDate],[sideWay,cross,sideDate]]) {
        const w = route.osmWays.find(w => w.id === +id);
        assert.ok(w.version > 0 && w.name === name && w.timestamp === date);
        assert.ok(w.nodes.some(([n,x,y]) => n === +node && x === +lon && y === +lat), cross);
      }
      const independentOffset = Math.max(...[mainTiger,sideTiger].map(id => {
        const f = tiger.features.find(f => f.properties.LINEARID === id);
        assert.ok(f);
        return Math.min(...f.geometry.coordinates.map(q => metres(q,p)));
      }));
      assert.ok(independentOffset < 5 && Math.abs(independentOffset - +offset) < 0.06, cross);
      assert.equal(Boolean(crossKey), +station < route.stageEndM);
      for (const k of [key,crossKey].filter(Boolean)) {
        const matching = inventory.filter(r => r.startsWith(k+','));
        assert.equal(matching.length,1,k);
        assert.ok(matching[0].split(',')[3].includes(route.gameSpace),k);
        assert.match(matching[0], /,Identified only,/);
      }
    }
    if (night.id === 7) {
      const [first, second] = [664120690,1040961796].map(id => route.osmWays.find(w => w.id === id));
      assert.ok(first.nodes.some(([id]) => id === 53160853) && second.nodes.some(([id]) => id === 53160853));
    }
  }
  assert.ok(!inventory.some(row => row.startsWith('stl-loughborough_ave,')));
});
