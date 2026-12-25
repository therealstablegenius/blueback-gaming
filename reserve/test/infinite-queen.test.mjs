// Reserve challenges for Infinite Queen: added to the live rules in memory, checked against the street map, and played to the end.
import test from 'node:test'; import assert from 'node:assert/strict'; import {existsSync, readdirSync, statSync} from 'node:fs'; import * as acorn from 'acorn';
import {wire, BUILT} from '../infinite-queen/wire.mjs'; import {ROOT, Q, MODS, text, live, after, level, own, lines} from '../infinite-queen/load.mjs';
const dt = 1 / 60, still = {f: 0, s: 0, yaw: 0, pitch: 0}, hush = (g) => { g.play.foes = []; g.play.traps = []; return g; }, L10 = level(10), {HERD, STREET} = MODS[10], at = (stage = 0, on) => { const g = new Q.Game(10, on); while (g.stage < stage) g.next(); return g; };

/** Plays challenge 10 with the same inputs the page sends: runs for the next tag, and gets up on something when the bricks shake. */
function play10({hard = false, limit = 420} = {}) {
  const g = new Q.Game(10, () => {}, {hard}); let up = null;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}, go = (x, z) => { i.yaw = Math.atan2(-(x - p.x), -(z - p.z)); i.f = 1; }, d = (o) => Math.hypot(o.x - p.x, o.z - p.z), shoot = (f) => { i.yaw = Math.atan2(-(f.x - p.x), -(f.z - p.z)); i.pitch = Math.atan2(f.y + (f.drover ? 1.6 : 1.2) - p.y - 1.45, d(f)); i.fire = true; }, t = w.until(p.z), foe = w.foes.filter((f) => f.hp > 0 && f.awake).sort((a, b) => d(a) - d(b))[0];
    if (!w.stage.drive.pen) {
      const want = w.items.filter((q) => !q.got).sort((a, b) => b.z - a.z)[0] || {x: 0, z: w.stage.exit[2]}, tops = w.solids.filter((b) => !b.gone && !b.slick && b.y1 > HERD.clear && b.y1 < 2 && b.x1 - b.x0 < 9).map((b) => ({b, x: Math.max(b.x0 + 1, Math.min(b.x1 - 1, p.x)), z: Math.max(b.z0 + 1, Math.min(b.z1 - 1, p.z))})), near = tops.filter((q) => !q.b.crumble).sort((a, b) => d(a) - d(b))[0], high = p.ground && p.y > HERD.clear;
      const soon = w.herd.front === null && w.herd.left < d(near) / 6 + 0.9 + (near.z < p.z ? 0 : 0.4), danger = t !== null || soon; if (danger) up = near; else up = null;
      if (up) { if (high && !w.p.on?.crumble) { if (foe) shoot(foe); } else { go(up.x, up.z); if (d(up) < 3.4 && p.ground && Math.hypot(p.vx, p.vz) > 3) i.jump = true; if (p.ground && Math.hypot(p.vx, p.vz) < 0.5) i.jump = n % 20 < 3; } }
      else if (foe && d(foe) < 20 && w.herd.left > 3.4 && Q.clear({x: p.x, y: p.y + 1.45, z: p.z}, {x: foe.x, y: foe.y + 1.2, z: foe.z}, w.solids)) { shoot(foe); i.s = Math.sin(g.t * 1.3) > 0 ? 1 : -1; }
      else { go(want.x, want.z); if (p.ground && Math.hypot(p.vx, p.vz) < 0.4) i.s = 1; }
    } else {
      const b = w.drover, coming = w.herd.warned || w.herd.front !== null; if (b?.shield && (coming || w.herd.left < 1.2)) { const side = p.x < 0 ? -1 : 1, out = t !== null && t < 1.15; if (out) go(side * 9, p.z); else if (Math.abs(p.x) > 1.2) go(0, 2); } else if (Math.abs(p.x) < 6.6) go(p.x < 0 ? -9 : 9, p.z); else if (b) { shoot(b); i.s = Math.sin(g.t * 1.1) > 0 ? 0.7 : -0.7; } if (w.shots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.4)) i.roll = true;
    }
    g.step(dt, i); assert.ok(Number.isFinite(p.x + p.y + p.z + g.hp), 'numbers stay numbers');
  } return g;
}
test('every reserve challenge goes in after the ninth, in order, in the live shape, and the nine are untouched', () => {
  assert.deepEqual(Q.LEVELS.map((l) => l.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, ...BUILT]); assert.deepEqual(BUILT.reduce(wire, after), after, 'wiring twice changes nothing'); const nine = Q.LEVELS[2]; let dark = 9;
  for (const n of BUILT) { const l = level(n); for (const k of Object.keys(nine)) assert.equal(typeof l[k], typeof nine[k], k); assert.ok(l.darkness > dark); dark = l.darkness; assert.ok(l.intro.length > 60 && l.outro.length > 30); for (const s of l.stages) for (const [x, y, z] of [s.start, ...(s.secrets || []), ...(s.exit ? [s.exit] : [])]) assert.ok(s.solids.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && Math.abs(b.y1 - y) < 0.3), `something to stand on at ${x},${y},${z}`); }
  const cut = (s) => s.slice(s.indexOf("{ id: 1, name: 'The Power & Light Drop'"), s.indexOf('const MODES')).split('\n').slice(0, 9); assert.deepEqual(cut(after.core), cut(live.core)); for (const [k, s] of Object.entries(after)) if (['core', 'page'].includes(k)) acorn.parse(s, {ecmaVersion: 'latest', sourceType: 'module'});
  assert.match(after.html, /OpenStreetMap contributors/); assert.throws(() => Q.addLevel({level: () => ({id: 40})}), /out of order/);
});
test('nothing here is on the site: the build does not read reserve/', () => { assert.doesNotMatch(text('deploy/build-casino.mjs'), /['"`\/]reserve['"`\/]/); for (const n of BUILT) if (!live.page.includes(`queen-level-${n}`)) assert.ok(!existsSync(new URL(`axiom0-casino/floor/queen-level-${n}.js`, ROOT))); });
test('challenge 10: the block is the real one, full length, with no cross street on the way, and no earlier challenge used it', () => {
  const map = JSON.parse(text(STREET.map)), of = (n) => map.ways.filter((w) => w.name === n).flatMap((w) => w.line), g = of(STREET.way), has = (n, p) => of(n).some((q) => q[0] === p[0] && q[1] === p[1]), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(39.099 * Math.PI / 180), (b[1] - a[1]) * 110990);
  assert.equal(map.credit, STREET.credit); assert.ok(has('Genessee Street', STREET.from) && has('West 12th Street', STREET.from) && has('Genessee Street', STREET.to) && has('West 14th Street', STREET.to)); const on = [...new Map(g.map((p) => [p + '', p])).values()].filter((p) => p[1] <= STREET.from[1] && p[1] >= STREET.to[1]).sort((a, b) => b[1] - a[1]);
  assert.ok(Math.abs(on.slice(1).reduce((s, p, i) => s + m(on[i], p), 0) - STREET.length) < 0.6); for (const p of on.slice(1, -1)) for (const w of map.ways) if (w.name && w.name !== STREET.way) assert.ok(!w.line.some((q) => q[0] === p[0] && q[1] === p[1]), w.name); assert.ok(-L10.stages[0].exit[2] > STREET.length); for (const l of Q.LEVELS.slice(0, 9)) assert.doesNotMatch(l.place + l.name, /Genessee|Bottoms/);
});
test('the drive: it warns, it goes over anybody in the street, a dock is out of reach, and a roll does not save her', () => {
  const run = (x, y, z, inp = still) => { const seen = [], g = hush(at(0, (n, d) => { if (n === 'herd') seen.push(d.warn ? 'warn' : 'pass'); if (n === 'hurt') seen.push(d.why); })), w = g.play; Object.assign(w.p, {x, y, z}); let low = 100, t = 0, heard = 0; for (; t < 16; t += dt) { g.step(dt, inp); if (seen[0] === 'warn' && !heard) heard = t; low = Math.min(low, g.hp); if (w.herd.pass && w.herd.front === null) break; } return {seen, low, heard}; };
  const open = run(0, 0, -40); assert.deepEqual(open.seen, ['warn', 'pass', 'herd']); assert.ok(open.low < 65 && open.low > 55, 'it hurts, once'); assert.ok(Math.abs(open.heard - 4) < 0.1); assert.equal(run(-9.6, 1.5, -34).low, 100, 'on the dock'); assert.ok(run(12, 0, -40).low < 65, 'the edge is no better'); assert.ok(run(0, 0, -40, {...still, roll: true}).low < 65);
  const g = at(0), w = g.play; w.foes = w.foes.filter((f) => f.kind === 'knife').slice(0, 1); Object.assign(w.p, {x: -9.6, y: 1.5, z: -34}); while (w.herd.pass < 1 || w.herd.front !== null) g.step(dt, still); assert.ok(w.foes[0].hp <= 0, 'it does not care whose side he is on');
});
test('there is always somewhere to get to in time, and the rotten docks give way', () => {
  const [s] = L10.stages, tops = s.solids.filter((b) => b.y1 === 1.5 || b.y1 === 1.6).filter((b) => b.y0 === 0 && !b.crumble); for (let z = -2; z > -STREET.length; z -= 2) for (const x of [-11, 0, 11]) { const d = Math.min(...tops.map((b) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)))); assert.ok(d / Q.RUN < HERD.warn + Math.min(1.5, (8 - z) / HERD.speed) + 0.4, `${x},${z}: ${d.toFixed(1)} m`); }
  const g = hush(at(0)), w = g.play, b = w.solids.find((q) => q.crumble); Object.assign(w.p, {x: (b.x0 + b.x1) / 2, y: b.y1, z: (b.z0 + b.z1) / 2}); w.herd.left = 99; let t = 0; while (w.p.y > 1 && t < 9) { g.step(dt, still); t += dt; } assert.ok(t > 2 && t < 3.2, String(t));
});
test('the Drover: bullets stop at half, only the herd opens him, and he gets up again', () => {
  const g = at(1), w = g.play, d = w.drover; w.damage(d, 330); g.step(dt, still); assert.ok(d.shield); const hp = d.hp; Object.assign(w.p, {x: -9, z: d.z, yaw: 0}); for (let i = 0; i < 40; i++) w.shoot(Math.atan2(-(d.x - w.p.x), -(d.z - w.p.z)), 0); assert.equal(d.hp, hp);
  for (let t = 0; d.shield && t < 20; t += dt) { d.x = 0; d.z = 0; w.p.hurt = 9; g.step(dt, still); } assert.ok(!d.shield && d.hp <= hp - 70); for (let t = 0; !d.shield && t < 9; t += dt) { d.x = 12; w.p.hurt = 9; g.step(dt, still); } assert.ok(d.shield, 'up again');
});
test('challenge 10 can be finished, on both settings', () => { for (const hard of [false, true]) { const g = play10({hard, limit: hard ? 900 : 420}); assert.ok(g.done, `stuck at stage ${g.stage} ${JSON.stringify([g.play.p.x, g.play.p.y, g.play.p.z, g.play.goal(), g.falls, g.play.drover?.hp])}`); assert.ok(g.falls <= (hard ? 8 : 3), `${g.falls} retries`); console.log(`# challenge 10${hard ? ', Queen\u2019s Way' : ''}: ${g.t.toFixed(0)} s, ${g.falls} retries`); } });
test('a returning player gets the new challenge, and the ninth still ends the episode', () => { assert.match(after.page, /save\.done && save\.open < LEVELS\.length/); assert.match(after.page, /nine \? 'End of Episode I'/); assert.match(after.page, /addLevel\(level10\); look10\(Zone, SETS/); for (const n of ['herd', 'whistle']) assert.match(after.page, new RegExp(`${n}: \\(`)); });
/** Plays challenge 11: lights the next lamp, runs to it, takes the bulbs, and lights the Lamplighter up. */
function play11({hard = false, limit = 420, shoot: light = true} = {}) {
  const g = new Q.Game(11, () => {}, {hard}), R = MODS[11].DARK.reach;
  for (let n = 0; n < limit / dt && !g.done; n++) {
    const w = g.play, p = w.p, i = {f: 0, s: 0, yaw: p.yaw || 0, pitch: 0}, d = (o) => Math.hypot(o.x - p.x, o.z - p.z), near = (l) => l.sort((a, b) => d(a) - d(b))[0], face = (o) => { i.yaw = Math.atan2(-(o.x - p.x), -(o.z - p.z)); }, go = (o) => { face(o); i.f = 1; }, aim = (o, y) => { face(o); i.pitch = Math.atan2(y - p.y - 1.45, d(o)); i.fire = true; };
    const foe = near(w.foes.filter((f) => f.hp > 0 && f.awake && (w.bright(f) || d(f) < 4) && Q.clear({x: p.x, y: p.y + 1.45, z: p.z}, {x: f.x, y: f.y + 1.2, z: f.z}, w.solids))), live = w.lamps.filter((l) => !l.dead), out = (l) => !l.on || l.t < 2.4;
    if (w.shots.some((q) => d(q) < 2.4)) i.roll = true;
    if (!w.stage.yard) {
      const want = w.items.filter((q) => !q.got).sort((a, b) => b.z - a.z)[0] || {x: 0, z: w.stage.exit[2]}, down = want.z < p.z - 4, next = near(live.filter((l) => out(l) && (down ? l.z < p.z + 6 && l.z > want.z - 12 : d(l) < 20) && d(l) < 30));
      if (light && next && w.p.cool <= 0 && w.p.reload <= 0) aim(next, 4.3); else if (light && w.dread > 0.4 && w.foes.some((f) => f.hp > 0 && f.awake && d(f) < 22) && near(live.filter((l) => l.on && l.t > 1 && d(l) < 24 && (!down || l.z < p.z + 9)))) go(near(live.filter((l) => l.on && l.t > 1 && d(l) < 24 && (!down || l.z < p.z + 9))));
      else if (foe && d(foe) < 20 && w.dread < 0.4) { aim(foe, foe.y + 1.2); i.s = Math.sin(g.t * 1.3) > 0 ? 1 : -1; }
      else if (light && w.bright(p) && g.hp < 60) { const l = near(live.filter(out)); if (l && d(l) < 12 && p.cool <= 0) aim(l, 4.3); }
      else go({x: Math.abs(want.z - p.z) > 9 ? Math.max(-4, Math.min(4, want.x)) : want.x, z: want.z}); if (p.ground && Math.hypot(p.vx, p.vz) < 0.4 && i.f) i.s = 1;
    } else {
      const b = w.lighter, by = b && near(live.filter((l) => out(l) && Math.hypot(l.x - b.x, l.z - b.z) < R - 0.5)), home = near(live.filter((l) => l.on && l.t > 1.5)), own = near(live.filter(out));
      if (!w.bright(p) || (home && w.dread > 0.2)) { if (home && d(home) < 12) go(home); else if (own) { aim(own, 4.3); i.f = 1; } } else if (b && w.bright(b)) { aim(b, b.y + 1.6); i.s = Math.sin(g.t * 1.1) > 0 ? 0.6 : -0.6; } else if (by) aim(by, 4.3); else if (own) aim(own, 4.3);
    }
    g.step(dt, i); assert.ok(Number.isFinite(p.x + p.y + p.z + g.hp), 'numbers stay numbers');
  } return g;
}
const at11 = (stage = 0, on = () => {}) => { const g = new Q.Game(11, on); while (g.stage < stage) g.next(); return g; }, S11 = MODS[11];
test('challenge 11: two real blocks of The Paseo, full length, with Thirteenth where it is, and no earlier challenge used them', () => {
  const S = S11.PASEO, map = JSON.parse(text(S.map)), same = (a, b) => a[0] === b[0] && a[1] === b[1], has = (n, p) => map.ways.some((w) => w.name === n && w.line.some((q) => same(q, p))), m = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(39.098 * Math.PI / 180), (b[1] - a[1]) * 110990); assert.equal(map.credit, S.credit); assert.ok(has('East 12th Street', S.from) && has('East 14th Street', S.to));
  let here = S.from, sum = 0; const cross = []; while (!same(here, S.to)) { const w = map.ways.find((q) => q.name === S.way && same(q.line[0], here)); assert.ok(w, 'the way goes on'); for (let k = 1; k < w.line.length; k++) { sum += m(w.line[k - 1], w.line[k]); for (const o of map.ways) if (o.name && o.name !== S.way && !same(w.line[k], S.to) && o.line.some((q) => same(q, w.line[k]))) { assert.equal(o.name, 'East 13th Street'); if (!cross.some((c) => Math.abs(c - sum) < 0.01)) cross.push(sum); } } here = w.line.at(-1); }
  assert.ok(Math.abs(sum - S.length) < 0.6, String(sum)); assert.equal(cross.length, 2); cross.forEach((c, k) => assert.ok(Math.abs(c - S.cross[k]) < 0.6)); const l = level(11); assert.ok(-l.stages[0].exit[2] > S.length); for (const e of [-1, 1]) assert.ok(!l.stages[0].solids.some((b) => b.y1 > 2 && b.x0 < e * 20 && b.x1 > e * 20 && b.z0 < -146 && b.z1 > -146), 'Thirteenth is open'); for (const o of Q.LEVELS.slice(0, 10)) assert.doesNotMatch(o.place + o.name, /Paseo/);
});
test('the dark: it waits two seconds, then it bites, a roll does not save her, and a lamp does', () => {
  const run = (lamp, inp = still) => { const seen = [], g = hush(at11(0, (n) => seen.push(n))), w = g.play; for (const l of w.lamps) l.on = false; Object.assign(w.p, {x: 0, z: -64}); if (lamp) { const l = w.lamps.find((q) => !q.dead && Math.abs(q.z + 61) < 1); l.on = true; l.t = 99; } let first = 0, low = 100; for (let t = 0; t < 6; t += dt) { const h = g.hp; g.step(dt, inp); if (g.hp < h && !first) first = t; low = Math.min(low, g.hp); } return {seen, first, low}; };
  const dark = run(false); assert.ok(dark.seen.indexOf('dark') >= 0 && dark.seen.indexOf('dark') < dark.seen.indexOf('hurt'), 'she is told first'); assert.ok(Math.abs(dark.first - 2) < 0.1); assert.ok(dark.low < 65 && dark.low > 30); assert.ok(run(false, {...still, roll: true}).low < 75); assert.equal(run(true).low, 100);
});
test('a bullet lights a lamp, it burns down, a broken one never lights, and nobody in the dark can be aimed at', () => {
  const g = hush(at11()), w = g.play, p = w.p, l = w.lamps[1], look = (o) => [Math.atan2(-(o.x - p.x), -(o.z - p.z)), Math.atan2(o.y - 1.45, Math.hypot(o.x - p.x, o.z - p.z))]; w.shoot(...look(l)); g.step(dt, still); assert.ok(l.on && l.t > 10); for (let t = 0; t < 11.2; t += dt) g.step(dt, still); assert.ok(!l.on);
  const b = w.lamps.find((q) => q.dead); for (const q of w.lamps) if (q !== b) q.dead = true; Object.assign(p, {x: 0, z: b.z + 10}); assert.equal(w.target(...look(b)), null);
  w.spawn('gun', 0, 0, p.z - 12); const f = w.foes[0]; assert.equal(w.target(0, 0), null, 'in the dark'); Object.assign(b, {on: true, t: 9}); assert.equal(w.target(0, 0).f, f, 'in the light'); b.on = false; f.z = p.z - 3; assert.equal(w.target(0, 0).f, f, 'right on top of her');
});
test('there is always another lamp in range, and never more dark between two of them than she can live through', () => {
  const s = level(11).stages[0], good = s.lamps.filter((l) => !l[2]?.dead); for (let k = 1; k < good.length; k++) { const gap = Math.hypot(good[k][0] - good[k - 1][0], good[k][1] - good[k - 1][1]), dark = Math.max(0, gap - 2 * S11.DARK.reach) / Q.RUN, bites = Math.max(0, Math.ceil((dark - S11.DARK.brave) / S11.DARK.every)); assert.ok(gap < 42, 'in range'); assert.ok(bites <= 3 && bites * S11.DARK.hurt * 1.5 < 60, `${gap} m`); }
  for (const q of s.items) assert.ok(!s.solids.some((b) => b.y1 > 0.3 && q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1)); for (const [x, z] of s.lamps) assert.ok(!s.solids.some((b) => b.y1 > 1 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), 'no lamp inside anything');
});
test('the Lamplighter puts out lamps near him, blacks out the yard at half, and hunts her only in the dark', () => {
  const seen = [], g = at11(1, (n) => seen.push(n)), w = g.play, b = w.lighter, l = w.lamps[5]; Object.assign(l, {on: true, t: 9}); Object.assign(b, {x: l.x, z: l.z + 2}); g.step(dt, still); assert.ok(l.t <= 1.6 && seen.includes('snuff')); for (const q of w.lamps) Object.assign(q, {on: true, t: 9}); w.damage(b, b.max * 0.55); g.step(dt, still); assert.ok(seen.includes('blackout')); assert.ok(w.lamps.every((q) => !q.on)); assert.equal(b.phase, 2);
  const run = (on) => { Object.assign(w.p, {x: 0, z: 17}); Object.assign(b, {x: 0, z: 5, cool: 99, wind: 0}); g.hp = 100; for (let t = 0; t < 1.5; t += dt) { Object.assign(w.lamps[0], {on, t: 9}); g.step(dt, still); } return Math.hypot(b.x - w.p.x, b.z - w.p.z); }; assert.ok(run(false) < 6.5, 'he comes'); assert.ok(run(true) > 7, 'he keeps off');
});
test('challenge 11 can be finished, on both settings, and not without lighting anything', () => { for (const hard of [false, true]) { const g = play11({hard, limit: hard ? 900 : 420}); assert.ok(g.done, `stuck at stage ${g.stage} ${JSON.stringify([g.play.p.x, g.play.p.z, g.play.goal(), g.falls, g.play.lighter?.hp])}`); assert.ok(g.falls <= (hard ? 8 : 3), `${g.falls} retries`); console.log(`# challenge 11${hard ? ', Queen\u2019s Way' : ''}: ${g.t.toFixed(0)} s, ${g.falls} retries`); } assert.ok(play11({limit: 120, shoot: false}).stage < 1); });
test('the page hears challenge 11, and draws it', () => { assert.match(after.page, /addLevel\(level11\); look11\(Zone, SETS/); for (const n of ['dark', 'lampout', 'snuff', 'blackout']) assert.match(after.page, new RegExp(`${n}: \\(`)); acorn.parse(text('reserve/infinite-queen/queen-look-11.js'), {ecmaVersion: 'latest', sourceType: 'module'}); });
test('every line has a voice, and a recording kept with it', async () => {
  const kept = JSON.parse(text('reserve/infinite-queen/voice/lines.json')), want = await lines(); for (const n of BUILT) { const mine = want[n] ? Object.keys(want[n]).sort() : kept[n]; assert.ok(mine.length >= 8); for (const x of own(n)) assert.ok(mine.includes(x)); assert.deepEqual(kept[n], mine); for (const f of mine) assert.ok(statSync(new URL(`reserve/infinite-queen/voice/${f}.mp3`, ROOT)).size > 3000, f); }
  assert.equal(readdirSync(new URL('reserve/infinite-queen/voice/', ROOT)).filter((f) => f.endsWith('.mp3')).length, new Set(Object.values(kept).flat()).size);
});
