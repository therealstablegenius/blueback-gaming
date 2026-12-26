// I-70's resolution governor: harmless on devices that keep up, helps ones that don't, backs out when it can't help.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QualityGovernor } from '../../engine/axiom/src/quality.js';

// The floor folder is not marked as ES modules, so load it the way the other suites do.
const { createPace } = await import('data:text/javascript;base64,' + readFileSync('axiom0-casino/floor/i70-pace.js').toString('base64'));

function drive(full, frameMs, seconds) {
  const calls = [], pace = createPace({ QualityGovernor, full, apply: (r) => calls.push(r) });
  for (let t = 0; t < seconds * 1000;) { const ms = frameMs(pace.ratio, t); pace.frame(ms); t += ms; }
  return { calls, pace };
}
const pixels = (ratio, full) => (ratio / full) ** 2;

test('a device that keeps up is never touched, including 30 fps low-power screens', () => {
  for (const ms of [1000 / 120, 1000 / 60, 1000 / 30]) assert.deepEqual(drive(2, () => ms, 120).calls, [], ms + ' ms');
  let n = 0; assert.deepEqual(drive(2, () => (++n % 200 ? 16.7 : 180), 120).calls, [], 'odd hitches');
  assert.deepEqual(drive(2, (r, t) => (t > 5000 && t < 5600 ? 60000 : 16.7), 90).calls, [], 'hidden tab');
});
test('a phone short of pixel power drops resolution, gets faster and never goes under the floor', () => {
  const { calls, pace } = drive(2, (r) => 10 + 40 * pixels(r, 2), 30);
  assert.ok(calls.length > 0); assert.ok(pace.ratio < 2 && Math.min(...calls) >= 1.2 - 1e-9); assert.equal(pace.off, null);
  assert.ok(Math.min(...drive(1, (r) => 10 + 60 * pixels(r, 1), 30).calls) >= 0.75);
});
test('when the slow spell ends, full resolution returns', () => {
  const { calls, pace } = drive(2, (r, t) => (t < 4000 ? 50 : 12), 90);
  assert.ok(calls.length > 1); assert.equal(pace.ratio, 2);
});
test('when fewer pixels do not help, full resolution returns for good', () => {
  const { calls, pace } = drive(2, () => 50, 60);
  assert.equal(pace.off, 'no gain'); assert.equal(pace.ratio, 2); assert.equal(calls.at(-1), 2);
});
test('an error keeps the game running at full resolution', () => {
  class Broken { constructor() { this.scale = 1; } sample() { throw Error('x'); } }
  const pace = createPace({ QualityGovernor: Broken, full: 2, apply() {} }); pace.frame(16); assert.equal(pace.off, 'failed'); assert.equal(pace.ratio, 2);
});
test('it cannot reach the drive', () => {
  assert.doesNotMatch(readFileSync('axiom0-casino/floor/i70-pace.js', 'utf8'), /\bst\.|Math\.random|fetch\(|localStorage|record\./);
  assert.ok(readFileSync('engine/axiom/src/quality.js', 'utf8').length < 8000 && !/^import /m.test(readFileSync('engine/axiom/src/quality.js', 'utf8')));
});
