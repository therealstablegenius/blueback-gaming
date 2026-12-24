import test from 'node:test';
import assert from 'node:assert/strict';
import { pick, decide, UNPUBLISHED } from './deploy/live-files.mjs';
const now = Date.parse('2026-12-24T02:00:00Z'), run = (event, min, status = 'completed') => ({ event, status, createdAt: new Date(now - min * 60e3).toISOString() });
test('live file guard samples across the whole list and skips unpublished sources', () => {
  const files = Array.from({ length: 5000 }, (_, i) => `v/${i}.mp3`), s = pick(files, 200, .5);
  assert.ok(s.length >= 199 && s.length <= 201); assert.equal(new Set(s).size, s.length); assert.ok(files.indexOf(s.at(-1)) > 4900);
  assert.deepEqual(pick(['a.js', 'three-src.js', 'river-run.js'], 9, 0), ['a.js']); assert.ok(!UNPUBLISHED.test('riverboat.js'));
});
test('live file guard republishes once, waits for running deploys, and stops instead of looping', () => {
  assert.equal(decide(0, [], now), 'ok'); assert.equal(decide(2, [], now), 'report');
  assert.equal(decide(150, [run('push', 5)], now), 'restore'); assert.equal(decide(150, [run('push', 1, 'in_progress')], now), 'deploying');
  assert.equal(decide(150, [run('workflow_dispatch', 10), run('workflow_dispatch', 60)], now), 'gave-up');
  assert.equal(decide(150, [run('workflow_dispatch', 10), run('workflow_dispatch', 240)], now), 'restore');
});
