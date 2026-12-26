import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const Q = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/queen-core.js').toString('base64'));
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const how2 = (w) => w.stage.path?.[w.path]?.[3];
/** Plays a challenge the way a careful person would, through the same inputs the page sends. */
let HARD = false;
export function bot(id, limit = 420) {
  const log = [], g = new Q.Game(id, (n, d) => { if (['retry', 'won', 'phase', 'missed'].includes(n)) log.push(n + (d?.why || '')); }, { hard: HARD }), dt = 1 / 60; let wait = 0, seen = null;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0, jump: false, hold: false, use: false, roll: false, fire: false, walk: false}; if (w !== seen) { seen = w; wait = 0; } wait -= dt;
    const go = (x, z, k = 1) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); i.f = k; };
    if (w instanceof Q.Drop) { const [x, , z] = w.stage.pad, d = Math.hypot(x - p.x, z - p.z); go(x, z, d > 1 ? Math.min(1, d / 7) : 0); }
    else if (w instanceof Q.Lane) { const W = w.stage.half; let best = 0, score = -1e9; for (let x = -W + 1; x <= W - 1; x += 0.8) { let v = -Math.abs(x - p.x) * 0.5; for (const q of w.things) { const a = q.s - p.s; if (a > -3 && a < 55 && Math.abs(q.x - x) < q.w + 1.9) v -= 60 - a; } for (const q of [...w.fires, ...w.shots.map((k) => ({s: k.s1, x: k.x1, r: 1.5}))]) { const a = q.s - p.s; if (a > -3 && a < 45 && Math.abs(q.x - x) < q.r + 1.6) v -= 40; } const f = w.foes.find((k) => k.on && k.hp > 0); if (f) v -= Math.abs(f.x - x) * 0.6; if (v > score) { score = v; best = x; } } i.s = Math.max(-1, Math.min(1, (best - p.x) * 0.7)); i.f = 1; i.fire = true; i.roll = w.foes.some((f) => f.prey && f.on && f.s - p.s > 60) && p.boost > 0.3; }
    else {
      const foes = w.foes.filter((f) => f.hp > 0), near = foes.filter((f) => f.awake).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), danger = w.shots.some((s) => { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), v = Math.hypot(s.vx, s.vz); return d < 4.5 && (dx * s.vx + dz * s.vz) / (d * v || 1) > 0.9; }), c = w.cipher, st = w.stage;
      const shield = near.find((f) => f.shield), stone = w.items.find((q) => q.shoot && !q.got), sees = (q) => Q.clear({x: p.x, y: p.y + 1.45, z: p.z}, {x: q.x, y: q.y, z: q.z}, w.solids), rock2 = w.items.filter((q) => q.shoot && !q.got), aim = rock2.find(sees) || (st.path?.length > 3 ? near.find((f) => !f.shield && sees({x: f.x, y: f.y + 1.2, z: f.z})) : near.find((f) => !f.shield)) || stone; const fight = (t) => { const face = Math.atan2(-(t.x - p.x), -(t.z - p.z)); i.yaw = face; i.pitch = Math.atan2((t.y || 0) + (t.shoot ? 0 : 1.2) - p.y - 1.45, Math.hypot(t.x - p.x, t.z - p.z)); i.fire = true; const cover = !Q.clear({x: p.x, y: p.y + 1.45, z: p.z}, {x: t.x, y: (t.y || 0) + 1.2, z: t.z}, w.solids), d = Math.hypot(t.x - p.x, t.z - p.z); i.s = Math.sin(g.t * 1.1) > 0 ? 1 : -1; i.f = cover || d > 16 ? 0.9 : d < 6 ? -0.8 : 0; if (cover && Math.hypot(p.vx, p.vz) < 1.5) { i.f = 0; i.s = Math.sin(g.t * 0.5) > 0 ? 1 : -1; } if (st.path?.length > 3) { i.s = 0; i.f = 0; } if (danger && st.path?.length <= 3) { i.roll = true; } else if (danger && st.path?.length > 3) i.jump = true; };
      const ring = w.rings.find((r) => { const e = Math.hypot(r.x - p.x, r.z - p.z) - r.r; return e > 0 && e < 2.2; }); const rock = w.rocks.find((r) => r.t > 0 && Math.hypot(r.x - p.x, r.z - p.z) < 2.4), burn = w.fires.find((r) => Math.hypot(r.x - p.x, r.z - p.z) < 2);
      if (st.horse && w.tame < 2) { const h = w.horse(); if (Math.hypot(h.x - p.x, h.z - p.z) > 1.6) { go(h.x, h.z); i.walk = true; } if (w.tame >= 1) i.use = n % 20 === 0; }
      else if (p.mounted) { const t = w.items.filter((q) => !q.got).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (t) go(t.x, t.z); }
      else if (aim && p.ground && !(st.path?.length <= 3 && !w.foes.length)) fight(aim); else if (shield && p.ground) { i.s = 1; i.yaw = Math.atan2(-(shield.x - p.x), -(shield.z - p.z)); }
      else if (c && !c.done) { if (c.play <= 0) { const q = c.pads[c.seq[c.round][c.at]]; if (Math.hypot(q[0] - p.x, q[2] - p.z) > 1) p.z > 1 && Math.abs(p.x) < 2.4 ? go(p.x + 5, p.z) : go(q[0], q[2]); else if (n % 16 === 0) i.use = true; } }
      else if (st.path?.length) { const [x, y, z, how] = st.path[w.path], d = Math.hypot(x - p.x, z - p.z); go(x, z, Math.min(1, d / 1.2)); if (how && p.ground) { const ahead = {x: p.x - Math.sin(i.yaw) * 0.75, z: p.z - Math.cos(i.yaw) * 0.75}, floor = w.solids.some((b) => !b.gone && ahead.x > b.x0 && ahead.x < b.x1 && ahead.z > b.z0 && ahead.z < b.z1 && Math.abs(b.y1 - p.y) < 0.4); if (!floor) { if (how === 'hook') i.use = true; i.jump = true; } } if (how === 'hook' && !p.ground && !p.hook && d > 8 && n % 6 === 0) i.use = true; i.hold = !p.ground && d > 2.2 && p.y > y - 0.2; }
      else if (st.exit) go(st.exit[0], st.exit[2]); if (p.ground && i.f > 0.5 && !how2(w) && Math.hypot(p.vx, p.vz) < 0.3 && n % 90 < 45) i.s = 1;
      if (ring && p.ground) i.jump = true; if ((rock || burn) && !p.mounted) { const o = rock || burn; const a = Math.atan2(p.x - o.x || 0.1, p.z - o.z || 0.1), away = angle(a + Math.PI - i.yaw); i.f = Math.cos(away); i.s = -Math.sin(away); i.roll = !!rock && rock.t < 0.5; }
    }
    g.step(dt, i); assert.ok(Number.isFinite(p.x) && Number.isFinite(g.hp), 'numbers stay numbers');
  }
  return {done: g.done, t: g.t, tries: g.falls, log, g};
}
test('episode one: nine challenges, each can be finished, and none is a chore', () => {
  assert.equal(Q.LEVELS.length, 9); for (const l of Q.LEVELS) { const r = bot(l.id); console.log(`# ${l.id} ${l.name}: ${r.done ? 'finished' : 'STUCK'} in ${r.t.toFixed(0)} s, ${r.tries} retries`, r.done ? '' : JSON.stringify({p: r.g.play.p, path: r.g.play.path, stage: r.g.stage, log: r.log.slice(-6)})); assert.ok(l.intro.length > 60 && l.outro.length > 30); if (!process.env.LOOSE) assert.ok(r.done && r.tries <= 3, l.name); }
});

test("Queen's Way: every challenge can still be won, and it really is harder", () => {
  HARD = true; try { for (const l of Q.LEVELS) { const r = bot(l.id, 900); console.log(`# hard ${l.id}: ${r.done ? 'finished' : 'STUCK'} in ${r.t.toFixed(0)} s, ${r.tries} retries`); if (!process.env.LOOSE) assert.ok(r.done, l.name); } } finally { HARD = false; } const a = new Q.Game(1), b = new Q.Game(1, () => {}, {hard: true}); a.hurt(20, 'x'); b.hurt(20, 'x'); assert.equal(a.hp, 80); assert.equal(b.hp, 70);
});
test('the tomb rules: ledges, the wing, the hook, wrong notes, spooked horses and crumbling floors', () => {
  const g = new Q.Game(3), f = g.play, p = f.p, idle = {f: 0, s: 0, yaw: 0, pitch: 0}; for (let i = 0; i < 30; i++) g.step(1 / 60, idle); assert.ok(p.ground); assert.equal(p.y, 0);
  Object.assign(p, {x: 0, y: 6, z: -4, vy: 0, ground: false}); const fall = (hold) => { p.y = 60; p.vy = 0; let n = 0; while (!p.ground && n++ < 3000) f.move(1 / 60, {...idle, hold}); return n; }; assert.ok(fall(true) > fall(false) * 3, 'the wing slows her down');
  const h = new Q.Game(2); while (h.stage < 1) h.next(); const c = h.play; c.foes = []; c.cipher.play = 0; Object.assign(c.p, {x: c.cipher.pads[(c.cipher.seq[0][0] + 1) % 4][0], z: -14}); c.use({yaw: 0}); assert.equal(c.cipher.at, 0); assert.ok(c.cipher.play > 0, 'it plays the song again'); assert.ok(c.solids.some((b) => b.door && !b.gone));
  const k = new Q.Game(7).play; k.tame = 0.5; Object.assign(k.p, {x: 0, z: 6, vx: 6.5}); k.puzzle(0.1); assert.ok(k.tame < 0.5, 'running scares her'); k.p.vx = 0; const t = k.tame; k.puzzle(0.1); assert.ok(k.tame > t);
  const q = new Q.Game(9), hp = q.hp; q.hurt(30, 'x'); assert.equal(q.hp, hp - 30); for (let i = 0; i < 700; i++) q.step(1 / 60, idle); assert.ok(q.hp > 90, 'she heals when it is quiet'); q.hurt(500, 'x'); assert.equal(q.hp, 100); assert.equal(q.falls, 1);
  for (const l of Q.LEVELS) for (const st of l.stages) if (st.mode === 'foot') for (const [x, y, z] of [st.start, ...(st.secrets || []), ...(st.exit ? [st.exit] : [])]) assert.ok(st.solids.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && Math.abs(b.y1 - y) < 0.3), `${l.name}: something to stand on at ${x},${y},${z}`);
});

test('the bow: a full draw drops a gunman in one, a tap does nothing, and it swaps back', () => {
  const g = new Q.Game(2), idle = {f: 0, s: 0, yaw: 0, pitch: 0}; g.next(); const f = g.play; f.spawn('gun', 0, 0, 8, {still: true}); f.foes = f.foes.slice(-1); const one = f.foes[0]; Object.assign(f.p, {x: 0, y: 0, z: 16}); g.step(1 / 60, {...idle, swap: true}); assert.ok(f.p.bow); g.step(1 / 60, {...idle, fire: true}); g.step(1 / 60, idle); assert.equal(one.hp, 30); for (let i = 0; i < 60; i++) g.step(1 / 60, {...idle, fire: true}); assert.equal(f.p.draw, 1); g.step(1 / 60, idle); assert.ok(one.hp <= 0); g.step(1 / 60, {...idle, swap: true}); assert.ok(!f.p.bow);
});

test('wall running: along a tall wall she keeps her height, once per jump, and can kick off it', () => {
  const g = new Q.Game(3), f = g.play, p = f.p; f.solids = [Q.B(0, -1, 0, 4, 1, 4), Q.B(2.5, 0, -20, 1, 9, 40, 'rock', {slick: true})]; f.foes = []; const fly = (s) => { Object.assign(p, {x: 1.5, y: 2, z: 0, vx: s ? 2 : 0, vy: 2, vz: -6.5, ground: false, coyote: 0, wall: 0, walled: false}); let n = 0; while (p.y > 0 && n++ < 400) f.move(1 / 60, {f: 1, s, yaw: 0}); return -p.z; }; const plain = fly(0), wall = fly(0.6); assert.ok(wall > plain + 3, `${wall} past ${plain}`);
  Object.assign(p, {x: 1.5, y: 2, z: 0, vx: 2, vy: 1, vz: -6.5, ground: false, coyote: 0, wall: 0, walled: false}); for (let i = 0; i < 12; i++) f.move(1 / 60, {f: 1, s: 0.6, yaw: 0}); assert.ok(p.wall > 0); f.move(1 / 60, {f: 1, s: 0, yaw: 0, jump: true}); assert.ok(p.vy > 6 && p.vx < -3, 'kicked off');
});

test('vault, slide and guards: over a table in one move, under a blade, and a patrol that has to notice her first', () => {
  const g = new Q.Game(3), f = g.play, p = f.p; f.foes = []; f.traps = []; const go = (solids) => { f.solids = solids; Object.assign(p, {x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, vault: null, slide: 0, roll: 0, hurt: 0}); }, floor = Q.B(0, -1, 0, 60, 1, 60); go([floor, Q.B(0, 0, -4, 4, 1, 1.2, 'table')]);
  for (let i = 0; i < 80 && p.z > -2.4; i++) f.move(1 / 60, {f: 1, s: 0, yaw: 0}); f.move(1 / 60, {f: 1, s: 0, yaw: 0, jump: true}); assert.ok(p.vault, 'started a vault'); for (let i = 0; i < 30; i++) f.move(1 / 60, {f: 1, s: 0, yaw: 0}); assert.ok(p.z < -4.9 && p.y < 0.05 && p.ground, JSON.stringify([p.z, p.y]));
  go([floor]); for (let i = 0; i < 40; i++) f.move(1 / 60, {f: 1, s: 0, yaw: 0}); f.move(1 / 60, {f: 1, s: 0, yaw: 0, walk: true}); assert.ok(p.slide > 0.5 && Math.hypot(p.vx, p.vz) > 9); const hp = g.hp, blade = () => f.shots.push({kind: 'dagger', x: p.x, y: p.y + 1.2, z: p.z, vx: 0, vy: 0, vz: 0, t: 0.02, trap: true}); blade(); f.world(1 / 60); assert.equal(g.hp, hp, 'under it'); p.slide = 0; blade(); f.world(1 / 60); assert.ok(g.hp < hp, 'standing, it hits');
  go([floor]); f.spawn('gun', 0, 0, -14, {still: true, yaw: Math.PI}); const e = f.foes[0]; for (let i = 0; i < 240; i++) f.enemies(1 / 60); assert.ok(!e.awake, 'his back is turned'); e.yaw = 0; for (let i = 0; i < 20; i++) f.enemies(1 / 60); assert.ok(!e.awake && e.alert > 0.25, 'suspicious first'); for (let i = 0; i < 30; i++) f.enemies(1 / 60); assert.ok(e.awake);
  go([floor, Q.B(0, 0, -12, 3, 1.1, 1, 'bar')]); f.foes = []; f.nodes = null; f.spawn('gun', 3, 0, -14, {awake: true}); let duck = 0, up = 0; for (let i = 0; i < 300; i++) { f.enemies(1 / 60); f.foes[0].duck ? duck++ : up++; } assert.ok(duck > 40 && up > 40, `down ${duck}, up ${up}`);
});

test('every line she speaks has its recording', async () => {
  const { execFileSync } = await import('node:child_process'), { existsSync } = await import('node:fs'); const lines = JSON.parse(execFileSync('node', ['deploy/queen-lines.mjs'])); assert.equal(Object.keys(lines).length, 24); for (const n of Object.keys(lines)) assert.ok(existsSync(`axiom0-casino/floor/queen-voice/${n}.mp3`), n);
});
