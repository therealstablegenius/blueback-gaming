import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const Q = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/queen-core.js').toString('base64'));
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Plays a challenge the way a careful person would, through the same inputs the page sends. */
export function bot(id, limit = 420) {
  const log = [], g = new Q.Game(id, (n, d) => { if (['retry', 'won', 'phase', 'missed'].includes(n)) log.push(n + (d?.why || '')); }), dt = 1 / 60; let wait = 0, seen = null;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0, jump: false, hold: false, use: false, roll: false, fire: false, walk: false}; if (w !== seen) { seen = w; wait = 0; } wait -= dt;
    const go = (x, z, k = 1) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); i.f = k; };
    if (w instanceof Q.Drop) { const [x, , z] = w.stage.pad, d = Math.hypot(x - p.x, z - p.z); go(x, z, d > 1 ? Math.min(1, d / 7) : 0); }
    else if (w instanceof Q.Lane) { const W = w.stage.half; let best = 0, score = -1e9; for (let x = -W + 1; x <= W - 1; x += 0.8) { let v = -Math.abs(x - p.x) * 0.5; for (const q of w.things) { const a = q.s - p.s; if (a > -3 && a < 55 && Math.abs(q.x - x) < q.w + 1.9) v -= 60 - a; } for (const q of [...w.fires, ...w.shots.map((k) => ({s: k.s1, x: k.x1, r: 1.5}))]) { const a = q.s - p.s; if (a > -3 && a < 45 && Math.abs(q.x - x) < q.r + 1.6) v -= 40; } const f = w.foes.find((k) => k.on && k.hp > 0); if (f) v -= Math.abs(f.x - x) * 0.6; if (v > score) { score = v; best = x; } } i.s = Math.max(-1, Math.min(1, (best - p.x) * 0.7)); i.f = 1; i.fire = true; i.roll = w.foes.some((f) => f.prey && f.on && f.s - p.s > 60) && p.boost > 0.3; }
    else {
      const foes = w.foes.filter((f) => f.hp > 0), near = foes.filter((f) => f.awake).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), danger = w.shots.some((s) => { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), v = Math.hypot(s.vx, s.vz); return d < 4.5 && (dx * s.vx + dz * s.vz) / (d * v || 1) > 0.9; }), c = w.cipher, st = w.stage;
      const shield = near.find((f) => f.shield), stone = w.items.find((q) => q.shoot && !q.got), aim = stone || near.find((f) => !f.shield); const fight = (t) => { const face = Math.atan2(-(t.x - p.x), -(t.z - p.z)); i.yaw = face; i.pitch = Math.atan2((t.y || 0) + (t.shoot ? 0 : 1.2) - p.y - 1.45, Math.hypot(t.x - p.x, t.z - p.z)); i.fire = true; const cover = !Q.clear({x: p.x, y: p.y + 1.45, z: p.z}, {x: t.x, y: (t.y || 0) + 1.2, z: t.z}, w.solids), d = Math.hypot(t.x - p.x, t.z - p.z); i.s = Math.sin(g.t * 1.1) > 0 ? 1 : -1; i.f = cover || d > 16 ? 0.9 : d < 6 ? -0.8 : 0; if (st.path?.length > 3) { i.s = 0; i.f = 0; } if (danger && st.path?.length <= 3) { i.roll = true; } else if (danger && st.path?.length > 3) i.jump = true; };
      const ring = w.rings.find((r) => { const e = Math.hypot(r.x - p.x, r.z - p.z) - r.r; return e > 0 && e < 2.2; }); const rock = w.rocks.find((r) => r.t > 0 && Math.hypot(r.x - p.x, r.z - p.z) < 2.4), burn = w.fires.find((r) => Math.hypot(r.x - p.x, r.z - p.z) < 2);
      if (st.horse && w.tame < 2) { const h = w.horse(); if (Math.hypot(h.x - p.x, h.z - p.z) > 1.6) { go(h.x, h.z); i.walk = true; } if (w.tame >= 1) i.use = n % 20 === 0; }
      else if (p.mounted) { const t = w.items.filter((q) => !q.got).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (t) go(t.x, t.z); }
      else if (aim && p.ground) fight(aim); else if (shield && p.ground) { i.s = 1; i.yaw = Math.atan2(-(shield.x - p.x), -(shield.z - p.z)); }
      else if (c && !c.done) { if (c.play <= 0) { const q = c.pads[c.seq[c.round][c.at]]; if (Math.hypot(q[0] - p.x, q[2] - p.z) > 1) go(q[0], q[2]); else if (n % 16 === 0) i.use = true; } }
      else if (st.path?.length) { const [x, y, z, how] = st.path[w.path], d = Math.hypot(x - p.x, z - p.z); go(x, z, Math.min(1, d / 1.2)); if (how && p.ground) { const ahead = {x: p.x - Math.sin(i.yaw) * 0.75, z: p.z - Math.cos(i.yaw) * 0.75}, floor = w.solids.some((b) => !b.gone && ahead.x > b.x0 && ahead.x < b.x1 && ahead.z > b.z0 && ahead.z < b.z1 && Math.abs(b.y1 - p.y) < 0.4); if (!floor) { if (how === 'hook') i.use = true; i.jump = true; } } if (how === 'hook' && !p.ground && !p.hook && d > 8 && n % 6 === 0) i.use = true; i.hold = !p.ground && d > 2.2 && p.y > y - 0.2; }
      else if (st.exit) go(st.exit[0], st.exit[2]);
      if (ring && p.ground) i.jump = true; if ((rock || burn) && !p.mounted) { const o = rock || burn; const a = Math.atan2(p.x - o.x || 0.1, p.z - o.z || 0.1), away = angle(a + Math.PI - i.yaw); i.f = Math.cos(away); i.s = -Math.sin(away); i.roll = !!rock && rock.t < 0.5; }
    }
    g.step(dt, i); assert.ok(Number.isFinite(p.x) && Number.isFinite(g.hp), 'numbers stay numbers');
  }
  return {done: g.done, t: g.t, tries: g.falls, log, g};
}
test('episode one: nine challenges, each can be finished, and none is a chore', () => {
  assert.equal(Q.LEVELS.length, 9); for (const l of Q.LEVELS) { const r = bot(l.id); console.log(`# ${l.id} ${l.name}: ${r.done ? 'finished' : 'STUCK'} in ${r.t.toFixed(0)} s, ${r.tries} retries`, r.done ? '' : JSON.stringify({p: r.g.play.p, path: r.g.play.path, stage: r.g.stage, log: r.log.slice(-6)})); assert.ok(l.intro.length > 60 && l.outro.length > 30); if (!process.env.LOOSE) assert.ok(r.done && r.tries <= 3, l.name); }
});
