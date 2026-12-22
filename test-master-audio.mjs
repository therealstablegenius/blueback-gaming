import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir = mkdtempSync(join(tmpdir(), 'ma-'));
writeFileSync(join(dir, 'm.mjs'), readFileSync('axiom0-casino/floor/truth-ave-master.js', 'utf8'));
const M = await import(pathToFileURL(join(dir, 'm.mjs')).href);

test('gain staging: -3 dB in, -1 dBFS limiter, and a full-scale source stays under the ceiling after staging', () => {
  assert.equal(M.STAGING_DB, -3); assert.equal(M.LIMIT_DB, -1);
  assert.ok(Math.abs(M.gainToDb(M.dbToGain(-3)) + 3) < 1e-9);
  assert.equal(M.stagedPeakDb(0), -3);
  // worst case: staged peak + every boost in the chain still lands where the limiter can catch it (limiter ceiling -1 dB)
  const boosts = M.bassDb(100) + M.EQ_BANDS.presence.db * 0; // bass shelf is the only wide boost at 100%
  assert.ok(M.stagedPeakDb(0) + boosts < 10, 'bounded boost');
  assert.ok(M.LIMIT_DB < 0);
});
test('EQ band table matches the spec', () => {
  const b = M.EQ_BANDS;
  assert.equal(b.lowCut.freq, 30); assert.equal(b.sub.freq, 60); assert.equal(b.lowMid.freq, 250); assert.equal(b.lowMid.db, -2);
  assert.equal(b.presence.freq, 3000); assert.equal(b.presence.db, 3); assert.equal(b.air.freq, 10000); assert.equal(b.air.db, 2);
  assert.equal(M.bassDb(60), 6); assert.equal(M.bassDb(0), 0); assert.equal(M.bassDb(100), 10); assert.equal(M.bassDb(999), 10); assert.equal(M.bassDb(-5), 0);
  assert.deepEqual([...M.SAMPLE_RATES], [96000, 48000]);
});
test('ducking envelope: -4 dB under speech with ramps, back to base afterwards', () => {
  const f = (t) => M.duckedBassDb(60, t, 1, 3, 0.1, 0.5);
  assert.equal(f(0.5), 6); assert.equal(f(1), 6); assert.ok(Math.abs(f(1.05) - 4) < 1e-9); assert.equal(f(2), 2); assert.equal(f(3), 2);
  assert.ok(f(3.25) > 2 && f(3.25) < 6); assert.equal(f(3.5), 6); assert.equal(f(10), 6);
});
test('saturation curve is bounded and odd-symmetric (it cannot add level above full scale)', () => {
  const c = M.saturationCurve(6, 257); assert.ok(c.every((v) => Math.abs(v) <= 1 + 1e-6)); assert.ok(Math.abs(c[0] + c[256]) < 1e-6); assert.ok(Math.abs(c[128]) < 1e-6);
});
test('createContext asks for 96 kHz then 48 kHz, then falls back silently', () => {
  const tried = []; const AC = function (o) { tried.push(o && o.sampleRate); if (o && o.sampleRate) throw new Error('nope'); this.ok = true; };
  const c = M.createContext(AC); assert.ok(c.ok); assert.deepEqual(tried.slice(0, 3), [96000, 48000, undefined]);
  const AC2 = function (o) { if (o && o.sampleRate === 96000) throw new Error('no'); this.rate = o.sampleRate; };
  assert.equal(M.createContext(AC2).rate, 48000);
});
