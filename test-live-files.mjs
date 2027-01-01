import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { pick, decide, UNPUBLISHED } from './deploy/live-files.mjs';
test('live file guard samples across the whole list and skips unpublished sources', () => {
  const files = Array.from({ length: 5000 }, (_, i) => `v/${i}.mp3`), s = pick(files, 200, .5);
  assert.ok(s.length >= 199 && s.length <= 201); assert.equal(new Set(s).size, s.length); assert.ok(files.indexOf(s.at(-1)) > 4900);
  assert.deepEqual(pick(['a.js', 'three-src.js', 'river-run.js'], 9, 0), ['a.js']); assert.ok(!UNPUBLISHED.test('riverboat.js'));
});
test('live file guard is report-only even for widespread loss', () => {
  assert.equal(decide(0), 'ok'); assert.equal(decide(2), 'report'); assert.equal(decide(150), 'report');
});
test('legacy restore flag fails before repository or network access', () => {
  const r = spawnSync(process.execPath, ['deploy/live-files.mjs', '--restore'], {encoding:'utf8'});
  assert.equal(r.status, 2); assert.match(r.stderr, /report-only/);
});
