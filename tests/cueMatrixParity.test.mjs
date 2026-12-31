import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildCueMatrix, EMOTIONS, ACTIONS } from '../scripts/generateCueMatrix.mjs';
import { resolveCueByPair, resolveOfficerCue } from '../src/systems/cueRigBridge.js';

test('buildCueMatrix outputs 10,000 cues and matches resolveCueByPair parity', (t) => {
  const tmpFile = path.join(os.tmpdir(), `cues_${Date.now()}.json`);
  t.after(() => {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  });

  const res = buildCueMatrix({ format: 'json', outPath: tmpFile });
  assert.equal(res.count, 10000);

  const cues = JSON.parse(fs.readFileSync(tmpFile, 'utf8'));
  assert.equal(cues.length, 10000);

  const first = resolveCueByPair(EMOTIONS[0], ACTIONS[0]);
  assert.equal(first.id, cues[0].id);
  assert.equal(first.tag, cues[0].tag);
  assert.equal(first.arousal, cues[0].arousal);

  const last = resolveCueByPair(EMOTIONS[99], ACTIONS[99]);
  assert.equal(last.id, '10000');
  assert.equal(last.id, cues[9999].id);

  const midIdx = 42 * 100 + 33;
  const mid = resolveCueByPair(EMOTIONS[42], ACTIONS[33]);
  assert.equal(mid.id, cues[midIdx].id);
  assert.equal(mid.priority, cues[midIdx].priority);
});

test('resolveOfficerCue binds enforcement phases and fallback line', () => {
  const officer = {
    voiceLines: { pullOver: 'Pull it onto the shoulder.' }
  };
  const packet = resolveOfficerCue(officer, 'pullOver', { chirpHz: 1180, squelchTailMs: 140 });
  assert.equal(packet.fallbackLine, 'Pull it onto the shoulder.');
  assert.equal(packet.dsp.chirpHz, 1180);
  assert.ok(packet.cue?.id);
});
