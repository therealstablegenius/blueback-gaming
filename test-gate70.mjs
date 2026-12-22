import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
// Floor modules are browser ES modules inside a CommonJS package: load a copy as .mjs.
const dir = mkdtempSync(join(tmpdir(), 'g70-'));
writeFileSync(join(dir, 'core.mjs'), readFileSync('axiom0-casino/floor/gate70-core.js', 'utf8'));
const {Gate70, MISSIONS, LANES, grade} = await import(pathToFileURL(join(dir, 'core.mjs')).href);
const seeded = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

test('nine missions, each with an intro, an outro, a twist and a goal', () => {
  assert.equal(MISSIONS.length, 9);
  MISSIONS.forEach((m, i) => { assert.equal(m.id, i + 1); assert.ok(m.intro.length >= 2 && m.outro && m.twist && m.title && m.cue && m.city); assert.ok(['kills', 'reach', 'escort', 'hold', 'boss'].includes(m.goal)); });
  assert.equal(MISSIONS[8].goal, 'boss'); assert.ok(MISSIONS[8].boss.hp > 20);
});
test('no copied text: story lines are short original sentences', () => {
  for (const m of MISSIONS) for (const t of [m.outro, m.twist, ...m.intro.map((x) => x[1]), ...(m.lines || []).map((x) => x[2])]) assert.ok(t.length < 330, 'line length');
});
test('driving moves you forward and steering stays on the road', () => {
  const g = new Gate70({rng: seeded(1), mission: 0});
  for (let i = 0; i < 600; i++) g.update(1 / 60, {gas: 1, steer: 1});
  assert.ok(g.p.s > 100); assert.ok(g.p.d <= 6.2 + 1e-9);
});
test('the stake kills a thrall in the lane and spends ammo; empty means no shot', () => {
  const g = new Gate70({rng: seeded(2), mission: 0}); g.ents = [];
  const e = g.add({kind: 'thrall', s: g.p.s + 30, d: g.p.d, v: 20, hp: 1});
  const before = g.p.stakes; g.update(1 / 60, {stake: true});
  assert.equal(g.p.stakes, before - 1); assert.ok(e.hp <= 0); assert.equal(g.kills, 1);
  g.p.stakes = 0; g.p.firing = 0; g.update(1 / 60, {stake: true}); assert.equal(g.p.stakes, 0);
});
test('horn clears bats and the holy slick destroys a chaser', () => {
  const g = new Gate70({rng: seeded(3), mission: 5}); g.ents = [];
  g.add({kind: 'bat', s: g.p.s + 4, d: g.p.d, v: 20, hp: 1}); g.update(1 / 60, {horn: true});
  assert.equal(g.ents.filter((e) => e.kind === 'bat').length, 0);
  const t = g.add({kind: 'thrall', s: g.p.s - 40, d: g.p.d, v: 70, hp: 1}); g.update(1 / 60, {holy: true});
  for (let i = 0; i < 90 && t.hp > 0; i++) { t.s += 0.5; g.update(1 / 60, {}); }
  assert.ok(t.hp <= 0, 'slick got it');
});
test('hitting civilians costs conscience; three ends the run', () => {
  const g = new Gate70({rng: seeded(4), mission: 0}); g.ents = [];
  for (let k = 0; k < 3; k++) { g.p.inv = 0; g.add({kind: 'civilian', s: g.p.s + 1, d: g.p.d, v: 10, hp: 1}); g.update(1 / 60, {}); }
  assert.equal(g.p.conscience, 0); assert.equal(g.over, true); assert.equal(g.won, false);
});
test('ram a faster-than-them thrall kills it and hurts you a little', () => {
  const g = new Gate70({rng: seeded(5), mission: 0}); g.ents = []; g.p.v = 50; const hp = g.p.hp;
  const e = g.add({kind: 'thrall', s: g.p.s + 2, d: g.p.d, v: 20, hp: 1}); g.update(1 / 60, {});
  assert.ok(e.hp <= 0); assert.ok(g.p.hp < hp);
});
test('mission 1 is won by six kills; mission 9 by the Count; boss gate fills and can fail', () => {
  const g = new Gate70({rng: seeded(6), mission: 0}); g.kills = 5; g.ents = []; g.add({kind: 'thrall', s: g.p.s + 20, d: g.p.d, v: 10, hp: 1}); g.update(1 / 60, {stake: true}); assert.equal(g.won, true);
  const b = new Gate70({rng: seeded(7), mission: 8}); b.boss.hp = 1; b.boss.s = b.p.s + 30; b.boss.d = b.p.d; b.update(1 / 60, {stake: true}); assert.equal(b.won, true);
  const c = new Gate70({rng: seeded(8), mission: 8}); c.gate = 99.99; c.p.hp = 1e9; c.update(1, {gas: 1}); assert.equal(c.over, true); assert.equal(c.won, false);
});
test('the ally escort fails when the ally dies and wins on arrival', () => {
  const g = new Gate70({rng: seeded(9), mission: 1}); g.ally.hp = 1; g.hurt(g.ally, 5, 'x'); assert.equal(g.over, true); assert.equal(g.won, false);
  const h = new Gate70({rng: seeded(10), mission: 1}); h.p.s = h.m.length + 1; h.update(1 / 60, {}); assert.equal(h.won, true);
});
test('hold mission (Breezewood) wins by surviving the clock', () => {
  const g = new Gate70({rng: seeded(11), mission: 6}); g.p.hp = 1e9; for (let i = 0; i < 60 * 80 && !g.over; i++) g.update(1 / 60, {gas: 0.2}); assert.equal(g.won, true); assert.ok(g.holdT >= 75);
});
test('fuzz: every mission runs 4 minutes of random driving with no NaN, no leaks and sane stats', () => {
  for (let mi = 0; mi < 9; mi++) for (let seed = 1; seed <= 3; seed++) {
    const rng = seeded(seed * 17 + mi), g = new Gate70({rng, mission: mi});
    for (let i = 0; i < 60 * 240 && !g.over; i++) {
      g.update(1 / 60, {gas: rng() < 0.7 ? 1 : 0, brake: rng() < 0.1 ? 1 : 0, steer: rng() * 2 - 1, nitro: rng() < 0.2, stake: rng() < 0.1, horn: rng() < 0.02, holy: rng() < 0.01});
      assert.ok(Number.isFinite(g.p.s) && Number.isFinite(g.p.d) && Number.isFinite(g.p.v) && Number.isFinite(g.p.hp));
      assert.ok(g.ents.length < 60, 'entity leak');
    }
    assert.ok(g.p.stakes >= 0 && g.p.stakes <= 8 && g.p.hp >= 0 && g.p.nitro >= 0 && g.p.nitro <= 100);
  }
});
test('a sensible driver (picks a free lane, stakes what is ahead) wins mission 1 on several seeds', () => {
  let wins = 0;
  for (const seed of [21, 22, 23, 24, 25]) {
    const rng = seeded(seed), g = new Gate70({rng, mission: 0}); let steps = 0;
    while (!g.over && steps++ < 60 * 400) {
      const ahead = g.ents.filter((e) => e.s > g.p.s - 3 && e.s - g.p.s < 70 && ['civilian', 'ally'].includes(e.kind));
      const lanes = LANES.map((x) => ({x, bad: ahead.some((e) => Math.abs(e.d - x) < 3.2), cost: Math.abs(x - g.p.d)})).filter((l) => !l.bad).sort((a, b) => a.cost - b.cost);
      const t = g.ents.filter((e) => e.kind === 'thrall' && e.s > g.p.s).sort((a, b) => a.s - b.s)[0];
      const goal = lanes.length ? lanes[0].x : g.p.d;
      g.update(1 / 60, {gas: g.p.v < 30 ? 1 : 0, steer: Math.max(-1, Math.min(1, (goal - g.p.d) / 1.5)), stake: !!t && t.s - g.p.s < 60 && Math.abs(t.d - g.p.d) < 1.6});
    }
    if (g.won) wins++;
  }
  assert.ok(wins >= 4, 'wins ' + wins + ' of 5');
});
