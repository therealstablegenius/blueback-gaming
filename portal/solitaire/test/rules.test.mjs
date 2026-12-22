import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../rules.js';

const C = (s, r, up = true) => ({ s, r, up });
const empty = () => ({ stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], draw: 1, score: 0, moves: 0, passes: 0, time: 0, won: false });

test('deal lays out 28 tableau cards with the last of each column face up', () => {
  const s = R.deal();
  assert.equal(s.tab.flat().length, 28);
  assert.equal(s.stock.length, 24);
  s.tab.forEach((col, i) => { assert.equal(col.length, i + 1); col.forEach((c, k) => assert.equal(c.up, k === i)); });
  assert.equal(new Set([...s.stock, ...s.tab.flat()].map(R.cardId)).size, 52);
});

test('foundations build up by suit from the ace', () => {
  assert.ok(R.canFound(C(0, 1), []));
  assert.ok(!R.canFound(C(0, 2), []));
  assert.ok(R.canFound(C(0, 2), [C(0, 1)]));
  assert.ok(!R.canFound(C(1, 2), [C(0, 1)]));
});

test('tableau builds down in alternating colours, kings to empty columns', () => {
  assert.ok(R.canTab(C(0, 13), []));
  assert.ok(!R.canTab(C(0, 12), []));
  assert.ok(R.canTab(C(1, 6), [C(0, 7)]));
  assert.ok(!R.canTab(C(3, 6), [C(0, 7)]));
  assert.ok(!R.canTab(C(1, 6), [C(0, 7, false)]));
});

test('moving a run flips the card under it and scores', () => {
  const s = empty();
  s.tab[0] = [C(2, 9, false), C(0, 8), C(1, 7)];
  s.tab[1] = [C(1, 9)];
  const n = R.move(s, { kind: 'tab', i: 0, index: 1 }, { kind: 'tab', i: 1 });
  assert.ok(n);
  assert.deepEqual(n.tab[1].map(c => c.r), [9, 8, 7]);
  assert.ok(n.tab[0][0].up);
  assert.equal(n.score, 5);
  assert.equal(s.tab[0].length, 3, 'original state is untouched');
});

test('a broken sequence cannot be picked up', () => {
  const s = empty();
  s.tab[0] = [C(0, 8), C(3, 7)];
  assert.equal(R.pickable(s, { kind: 'tab', i: 0, index: 0 }), null);
});

test('stock draws one or three and recycles with a penalty', () => {
  let s = empty(); s.stock = [C(0, 1, false), C(0, 2, false), C(0, 3, false)]; s.score = 150;
  s = R.drawStock(s); assert.equal(s.waste.length, 1); assert.ok(s.waste[0].up);
  s = R.drawStock(R.drawStock(s)); assert.equal(s.stock.length, 0);
  s = R.drawStock(s); assert.equal(s.stock.length, 3); assert.equal(s.passes, 1); assert.equal(s.score, 50);
  let t = empty(); t.draw = 3; t.stock = [C(0, 1, false), C(0, 2, false), C(0, 3, false), C(0, 4, false)];
  t = R.drawStock(t); assert.equal(t.waste.length, 3);
});

test('tapping prefers a foundation, then a non-empty column', () => {
  const s = empty();
  s.waste = [C(0, 1)];
  assert.deepEqual(R.autoTarget(s, { kind: 'waste' }), { kind: 'found', i: 0 });
  s.waste = [C(1, 12)]; s.tab[2] = [C(0, 13)];
  assert.deepEqual(R.autoTarget(s, { kind: 'waste' }), { kind: 'tab', i: 2 });
  s.tab[0] = [C(0, 13)];
  assert.equal(R.autoTarget(s, { kind: 'tab', i: 0, index: 0 }), null, 'a lone king does not hop between empty columns');
});

test('auto-complete finishes a fully revealed game', () => {
  let s = empty();
  for (let suit = 0; suit < 4; suit++) for (let r = 13; r >= 1; r--) s.tab[suit].push(C(suit, r));
  assert.ok(R.canAutoComplete(s));
  let guard = 0;
  while (!s.won && guard++ < 60) s = R.autoStep(s);
  assert.ok(s.won);
  assert.equal(R.foundCount(s), 52);
});

test('hints exist on a fresh deal or the stock can be drawn', () => {
  for (let k = 0; k < 50; k++) { const s = R.deal(); assert.ok(R.hints(s).length > 0 || s.stock.length > 0); }
});
