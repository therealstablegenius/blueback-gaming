// Wicked Cricket: all 81 episodes, played from start to finish by a Cricket who can't see, only follow the way through.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
const {N, W, C, files} = await import('./deploy/wicked-lines.mjs'), dt = 1 / 60;
const over = (b, x, z, m = 0) => !b.gone && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
/** The next step of a way there on this floor, on a 0.6 m grid. */
function way(w, p, t) {
  const G = 0.6, y = p.y, ok = new Map(), key = (a, b) => (a + 2048) * 4096 + b + 2048, free = (a, b) => { const k = key(a, b); if (ok.has(k)) return ok.get(k); const x = a * G, z = b * G; const v = w.solids.some((s) => over(s, x, z, -0.2) && Math.abs(s.y1 - y) < 0.4) && !w.solids.some((s) => s.y1 > y + 0.4 && s.y0 < y + 1.6 && over(s, x, z, 0.5)); ok.set(k, v); return v; };
  const s = [Math.round(p.x / G), Math.round(p.z / G)], e = [Math.round(t[0] / G), Math.round(t[2] / G)], from = new Map([[key(...s), null]]); let edge = [s], best = null, bd = 99; for (let n = 0; n < 500 && edge.length && bd >= 1; n++) { const next = []; for (const c of edge) { const d = Math.hypot(c[0] - e[0], c[1] - e[1]); if (d < bd) { bd = d; best = c; } for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = c[0] + dx, b = c[1] + dz, k = key(a, b); if (from.has(k) || !free(a, b) || (dx && dz && (!free(a, c[1]) || !free(c[0], b)))) continue; from.set(k, c); next.push([a, b]); } } edge = next; }
  if (!best || bd > 3) return null; const line = []; for (let c = best; c; c = from.get(key(...c))) line.push(c); line.reverse(); return line.length < 3 ? null : [line[2][0] * G, y, line[2][1] * G];
}
export function bot(id, {pick = 0, ledger = new C.Ledger(), limit = 500} = {}) {
  const heard = new Set(), g = new W.Sermon(N.NIGHTS[id - 1], (n, d) => { heard.add(n); }, ledger); let path = 0, key = '', hop = null, from = null, air = 0, why = '', since = 0, last = 0; const took = [];
  for (let n = 0; n < limit / dt && !g.done; n++) {
    if (g.asking) { g.answer(Math.min(pick, g.asking.options.length - 1)); continue; } const w = g.play, p = w.p, st = w.stage, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0, half: 0.92}; if (key !== g.stage + ':' + g.falls) { if (key && !key.startsWith(g.stage + ':')) took.push(g.t - since), since = g.t; key = g.stage + ':' + g.falls; path = 0; hop = null; }
    const face = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); }, dist = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => dist(a) - dist(b))[0], floorAt = (x, z) => w.solids.some((b) => over(b, x, z) && Math.abs(b.y1 - p.y) < 0.5);
    if (w.near() && n % 20 === 0) i.use = true; if (w.shots.some((q) => dist(q) < 2.8 && q.y < p.y + 2.2)) i.guard = true;
    const foe = near(w.foes.filter((f) => f.hp > 0 && f.awake && Math.abs(f.y - p.y) < 1.8)), fd = foe ? dist(foe) : 99, us = near(w.wardens.filter((q) => q.awake && q.state !== 'DEAD' && Math.abs(q.y - p.y) < 1)), ud = us ? dist(us) : 99, doll = near(w.dolls.filter((d) => d.awake && d.broken <= 0)), ld = doll ? dist(doll) : 99, copy = near(w.copies.filter((c) => c.here && Math.abs(c.y - p.y) < 1.5)), cd = copy ? dist(copy) : 99, k = w.king;
    if ((ud < 6 || fd < 5 || ld < 2.2) && g.blood > 60 && n % 60 === 0) i.gun = true; if (k?.state === 'HOVER' && g.blood > 60 && n % 90 === 0) i.gun = true;
    if (k && k.hp > 0) { face(k.x, k.z); const d = dist(k); if (k.state === 'FALLEN') { i.f = d > 2 ? 1 : 0; i.fire = d < 3 && n % 3 === 0; } else if (k.state === 'TELL' && k.t > 0.4 || k.state === 'STRIKE') i.guard = true; }
    else if (us && ud < 7 && ud < fd + 1 && (ud < 3 || clearTo(w, p, us))) { face(us.x, us.z); if (us.state === 'TELL' && us.t > 0.38) i.guard = true; else if (us.state === 'STAGGERED' || (ud < 2.4 && us.state === 'REST')) { i.f = ud > 1.8 ? 1 : 0; i.fire = p.guard <= 0; } }
    else if (st.nave) { face(0, 0); i.f = dist({x: 0, z: 0}) > 4 ? 0.4 : 0; }
    else if (foe && !w.ball?.on && fd < (st.waves ? 40 : 8) && (st.waves || clearTo(w, p, foe))) { const to = fd > 3 ? way(w, p, [foe.x, foe.y, foe.z]) || [foe.x, 0, foe.z] : [foe.x, 0, foe.z]; face(to[0], to[2]); i.f = fd > 1.9 ? 1 : 0; if (!floorAt(p.x - Math.sin(i.yaw) * 1.2, p.z - Math.cos(i.yaw) * 1.2)) i.f = 0; if (fd < 2.8) { face(foe.x, foe.z); i.fire = n % 3 === 0; } if (i.f && Math.hypot(p.vx, p.vz) < 0.4 && n % 40 > 20) { i.s = 1; i.jump = n % 40 === 30; } }
    else if (ld < 2.6) { face(doll.x, doll.z); i.fire = n % 3 === 0; i.f = ld > 1.9 ? 1 : 0; }
    else if (st.waves && !w.cleared()) { face(0, 0); i.f = Math.hypot(p.x, p.z) > 3 ? 0.5 : 0; }
    else {
      const t = st.path[path]; if (!t) { path = st.path.length - 1; continue; } const d = Math.hypot(t[0] - p.x, t[2] - p.z), kind = t[3], left = w.spots.some((q) => !q.done && w.open(q) && Math.hypot(q.x - t[0], q.z - t[2]) < 2.2 && Math.abs(q.y - t[1]) < 2); const next = () => { path = Math.min(path + 1, st.path.length - 1); hop = null; from = null; };
      if (path < st.path.length - 1 && d < (left ? 1.3 : 1) && !left && (p.ground || kind === 'jump') && Math.abs(p.y - t[1]) < 1.6 && !['hide', 'isle', 'bells', 'hop'].includes(kind)) { next(); if (kind === 'jump') { i.f = 1; const q = st.path[path]; face(q[0], q[2]); i.jump = true; } }
      const run = (x, z, y) => { if (n % 10 === 0) hop = p.ground && Math.hypot(x - p.x, z - p.z) > 1.2 ? way(w, p, [x, y, z]) : null; const to = hop || [x, y, z]; face(to[0], to[2]); i.f = 1; };
      if (kind === 'hop') { const [,,,, x, z, y] = t; if (p.y > y - 0.2 && p.ground) { next(); } else if (p.ground && d > 0.75 && p.y < y - 0.5 && !from) { face(t[0], t[2]); i.f = d > 1 ? 0.8 : 0.35; } else { from = 1; face(x, z); i.f = 1; if (p.ground) { i.jump = true; } if (p.ground && p.y < y - 0.5 && (since2(g) % 90) === 89) from = null; } }
      else if (kind === 'hide') { const lamp = near([...w.eyes]), nx = st.path[path + 1]; if (d > 0.5) { run(t[0], t[2], t[1]); if (d < 1.4) i.f = 0.5; } else if (!left && w.seen < 8 && !w.eyes.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 5 || Math.hypot(e.x - (p.x + nx[0]) / 2, e.z - (p.z + nx[2]) / 2) < 5 || Math.hypot(e.x - nx[0], e.z - nx[2]) < 5)) next(); else if (!left && (air += dt) > 12) { air = 0; next(); } void lamp; }
      else if (kind === 'isle') { if (d < 1.4 && p.y > t[1] - 0.2 && p.ground) { const T = w.tide(); if (!left && T.left > 4.6) next(); } else { face(t[0], t[2]); i.f = 1; if (d < 4.4 && p.ground && p.y < t[1] - 0.5) i.jump = true; } }
      else if (kind === 'iron') { const b = st.balls[t[4]], clearly = [0.1, 0.3, 0.5, 0.7, 0.9].every((s) => { const q = w.crane(b, w.t + s); return Math.abs(q.x - p.x) > 2.3 || q.y > 3.6; }); if (from || clearly) { from = 1; face(t[0], t[2]); i.f = 1; } }
      else if (kind === 'bells') { const c = w.cipher; if (c.done) next(); else if (c.play <= 0) { const q = c.pads[c.seq[c.round][c.at]], r = Math.hypot(q[0] - p.x, q[2] - p.z); face(q[0], q[2]); i.f = r > 1.2 ? 1 : 0; i.use = r < 1.5 && n % 25 === 0; } }
      else { const trap = w.trains.some((q) => { const a = p.z + Math.sign(t[2] - p.z) * 1.4; return Math.abs(a - q.z) < 2.8 && Math.abs(p.z - q.z) >= 2 && [0, 0.3, 0.6, 0.9, 1.2, 1.5].some((s) => w.on(q, p.x, w.t + s, 6)); }); run(t[0], t[2], t[1]); if (left && d < 1) i.f = 0; if (trap) i.f = 0; if (kind === 'jump' || (!hop && p.ground)) { const a = (m) => [p.x - Math.sin(i.yaw) * m, p.z - Math.cos(i.yaw) * m], wall = w.solids.some((b) => over(b, ...a(1.1), 0.1) && b.y1 > p.y + 0.4 && b.y1 < p.y + 2 && !b.slick && b.y0 < p.y + 1); if (wall && p.ground) i.jump = true; } if (p.ground && kind !== 'jump') { const e = floorAt(p.x - Math.sin(i.yaw) * 0.7, p.z - Math.cos(i.yaw) * 0.7); if (!e && !hop && path && st.path[path - 1]?.[3] === 'jump') i.jump = true; } }
      if (cd < 2.4) i.fire = n % 3 === 0; if (cd < 4 && g.blood > 60 && n % 60 === 0) i.gun = true;
      if (path !== last) { last = path; air = 0; }
    }
    g.step(dt, i); why = `${st.form} at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} path ${path}/${st.path.length} ${JSON.stringify(st.path[path])} goal ${w.goal().text}`;
  } took.push(g.t - since); return {g, done: g.done, t: g.t, tries: g.falls, heard, why, took};
}
const since2 = (g) => Math.floor(g.t * 60);
const clearTo = (w, p, f) => !w.solids.some((b) => { if (b.gone || b.y1 < p.y + 0.5 || b.y0 > p.y + 1.4) return false; for (let k = 1; k < 10; k++) { if (over(b, p.x + (f.x - p.x) * k / 10, p.z + (f.z - p.z) * k / 10)) return true; } return false; });
const ONLY = process.env.EP?.split(',').map(Number);
test('nine series of nine, and every one can be finished', () => {
  assert.equal(N.NIGHTS.length, 81); assert.equal(new Set(N.NAMES).size, 81); const ledger = new C.Ledger(), bad = [], secs = []; for (const c of N.NIGHTS) { if (ONLY && !ONLY.includes(c.id)) continue; const r = bot(c.id, {pick: c.id % 3, ledger: new C.Ledger()}); secs.push(r.t); if (!r.done) bad.push(`${c.series}-${c.ep} ${c.forms} ${r.why}`); if (!r.done || r.tries > 4 || process.env.ALL) console.log(`# ${c.series}-${c.ep} ${c.forms.padEnd(3)} ${r.done ? 'ok' : 'STUCK'} ${r.took.map((x) => x.toFixed(0)).join('+')} s, ${r.tries} falls ${r.done ? '' : r.why}`); } void ledger; console.log('# straight through:', (secs.reduce((a, b) => a + b, 0) / 60).toFixed(0), 'minutes'); assert.deepEqual(bad, []);
});
