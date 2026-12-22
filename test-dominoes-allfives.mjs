import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
// Floor modules are browser scripts: load a copy as .cjs.
const dir = mkdtempSync(join(tmpdir(), 'df-'));
writeFileSync(join(dir, 'af.cjs'), readFileSync('axiom0-casino/floor/dominoes-allfives.js', 'utf8'));
const {AllFives, scoreOf, openSum, round5} = (await import(pathToFileURL(join(dir, 'af.cjs')).href)).default;
const T = (a, b) => ({id: a + '-' + b, a, b, dbl: a === b});
const seeded = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
function rig(player, ai, turn = 'player') { const g = new AllFives({rng: seeded(1)}); g.hands.player = player; g.hands.ai = ai; g.boneyard = []; g.turn = turn; return g; }

test('scoring helpers: fives only, rounding to nearest five', () => {
  assert.equal(scoreOf(10), 10); assert.equal(scoreOf(7), 0); assert.equal(scoreOf(0), 0); assert.equal(round5(12), 10); assert.equal(round5(13), 15);
});
test('a lone opening tile scores all its pips; a double counts both halves', () => {
  let g = rig([T(5, 5), T(1, 2)], [T(0, 1)]); g.play('player', '5-5', 'CENTER'); assert.equal(g.scores.player, 10);
  g = rig([T(2, 3), T(1, 2)], [T(0, 1)]); g.play('player', '2-3', 'CENTER'); assert.equal(g.scores.player, 5);
  g = rig([T(1, 2), T(3, 3)], [T(0, 1)]); g.play('player', '1-2', 'CENTER'); assert.equal(g.scores.player, 0);
});
test('open ends sum: 5-5 spinner, then 5-2 and 5-0 on the arms scores the ends', () => {
  const g = rig([T(5, 5), T(5, 2), T(1, 1)], [T(5, 0), T(6, 6)], 'player');
  g.play('player', '5-5', 'CENTER');                       // 10
  g.play('ai', '5-0', 'LEFT');                              // left end 0, right end is the double: 0 + 10 = 10
  assert.equal(g.scores.ai, 10);
  g.play('player', '5-2', 'RIGHT');                         // ends 0 + 2 = 2, no score
  assert.equal(g.scores.player, 10); assert.equal(g._sum(), 2);
});
test('spinner up/down arms open only after both sides of the spinner are played', () => {
  const g = rig([T(6, 6), T(6, 1), T(6, 2)], [T(6, 3), T(6, 4), T(1, 1)], 'player');
  g.play('player', '6-6', 'CENTER'); assert.deepEqual(g.activeArms(), ['LEFT', 'RIGHT']);
  g.play('ai', '6-3', 'LEFT'); assert.deepEqual(g.activeArms(), ['LEFT', 'RIGHT']);
  g.play('player', '6-1', 'RIGHT'); assert.deepEqual(g.activeArms(), ['LEFT', 'RIGHT', 'UP', 'DOWN']);
  assert.ok(g.legalMoves('ai').some((m) => m.arm === 'UP'));
});
test('a tile only plays where its pips match, and the turn passes', () => {
  const g = rig([T(1, 2), T(3, 4)], [T(2, 5), T(0, 0)]);
  g.play('player', '1-2', 'CENTER'); assert.equal(g.turn, 'ai');
  assert.equal(g.play('ai', '0-0', 'LEFT'), null);
  assert.ok(g.play('ai', '2-5', 'RIGHT'));
  assert.equal(g.arms.RIGHT.pip, 5);
});
test('going out scores the other hand rounded to five; the match ends at the target', () => {
  const g = rig([T(1, 2)], [T(6, 6), T(5, 4)]); g.target = 100; g.scores.player = 0;
  g.play('player', '1-2', 'CENTER'); assert.equal(g.roundOver, true); assert.equal(g.roundWinner, 'player'); assert.equal(g.scores.player, 20); // 6-6 + 5-4 = 21, rounded to 20
  const h = rig([T(1, 2)], [T(6, 6), T(6, 5)]); h.target = 20; h.play('player', '1-2', 'CENTER'); assert.equal(h.matchOver, true); assert.equal(h.matchWinner, 'player');
});
test('a locked board goes to the lower hand by the pip difference', () => {
  const g = rig([T(0, 1), T(0, 0)], [T(6, 5), T(6, 6)]);
  g.play('player', '0-1', 'CENTER'); g.hands.player = [T(2, 2)]; g.hands.ai = [T(6, 6)];
  assert.ok(g.pass('ai')); assert.equal(g.roundOver, true, 'neither hand can move, so the board is locked'); assert.equal(g.roundWinner, 'player'); assert.equal(g.scores.player, round5(12 - 4));
});
test('long arms fold 90 degrees and tiles never overlap', () => {
  const g = new AllFives({rng: seeded(11)}); g.hands.player = []; g.hands.ai = []; g.boneyard = [];
  g.hands.player = [T(0, 1), T(3, 3)]; g.turn = 'player'; g.hands.ai = [T(6, 6)];
  g.play('player', '0-1', 'CENTER');
  // chain along RIGHT with 1-2, 2-3, ... built by hand
  let pip = 1; const chain = [];
  for (let i = 0; i < 9; i++) { const n = (pip + 1) % 7; chain.push(T(pip, n)); pip = n; }
  g.hands.player = chain.slice().concat([T(3, 3)]); g.hands.ai = [T(6, 6), T(6, 5)];
  for (const t of chain) { g.turn = 'player'; assert.ok(g.play('player', t.id, 'RIGHT'), 'plays ' + t.id); }
  assert.ok(g.arms.RIGHT.turned, 'arm folded'); assert.ok(g.arms.RIGHT.dy !== 0);
  const boxes = g.tiles.map((t) => { const w = t.rot === 90 ? 1 : 2, h = t.rot === 90 ? 2 : 1; return {x0: t.cx - w / 2, x1: t.cx + w / 2, y0: t.cy - h / 2, y1: t.cy + h / 2}; });
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; assert.ok(a.x1 <= b.x0 + 1e-6 || b.x1 <= a.x0 + 1e-6 || a.y1 <= b.y0 + 1e-6 || b.y1 <= a.y0 + 1e-6, `overlap ${i}/${j}`); }
});
test('the AI never reads the player hand: same table + same passes give the same move whatever the player holds', () => {
  const mk = (playerTiles) => { const g = rig(playerTiles, [T(5, 5), T(5, 2), T(3, 4), T(0, 1)], 'player'); g.hands.player = playerTiles; g.play('player', playerTiles[0].id, 'CENTER'); g.hands.player = playerTiles.slice(1); return g; };
  const a = mk([T(1, 3), T(2, 6), T(0, 4), T(1, 6)]), b = mk([T(1, 3), T(0, 6), T(2, 4), T(6, 6)]);
  a.rng = seeded(5); b.rng = seeded(5);
  assert.equal(a.hands.player.length, b.hands.player.length);
  const ma = a.aiMove(10), mb = b.aiMove(10); assert.equal(ma.tile.id, mb.tile.id); assert.equal(ma.arm, mb.arm);
});
test('200 simulated matches finish with every tile accounted for and no illegal move', () => {
  const rng = seeded(7); let done = 0;
  for (let n = 0; n < 200; n++) {
    const g = new AllFives({rng, target: 100}); let guard = 0;
    while (!g.matchOver && guard++ < 3000) {
      if (g.roundOver) { g.newRound(); continue; }
      const who = g.turn, mv = who === 'ai' ? g.aiMove(6) : g.legalMoves('player')[0];
      if (mv) assert.ok(g.play(who, mv.tile.id, mv.arm)); else assert.ok(g.drawOrPass(who));
      const total = g.hands.player.length + g.hands.ai.length + g.boneyard.length + g.tiles.length; assert.equal(total, 28);
    }
    if (g.matchOver) done++;
  }
  assert.equal(done, 200);
});
