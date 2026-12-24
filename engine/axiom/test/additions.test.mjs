import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorldStreamer } from '../src/grid-streaming.js';
import { assetTierFor, requestedTier, webgpuRequested } from '../src/quality.js';

const tick = () => new Promise((r) => setImmediate(r));

test('downloads stay at medium unless the player asked for high', () => {
  assert.equal(assetTierFor('high'), 'medium');
  assert.equal(assetTierFor('high', true), 'high');
  assert.equal(assetTierFor('low'), 'low');
  assert.equal(requestedTier('?quality=ultra', null), 'ultra');
  assert.equal(requestedTier('', { getItem: () => 'high' }), 'high');
  assert.equal(requestedTier('?quality=nonsense', null), undefined);
  assert.equal(webgpuRequested('?renderer=webgpu'), true);
  assert.equal(webgpuRequested(''), false);
});

test('grid streaming: nearest first, bounded concurrency, LOD swap, unload, abort', async () => {
  const log = [], waiting = [];
  const s = createWorldStreamer({
    cellSize: 10, loadRadius: 16, unloadRadius: 24, hysteresis: 1, maxConcurrent: 2,
    lods: [{ distance: 8, level: 0 }, { distance: Infinity, level: 1 }],
    load: (cell, lod) => new Promise((resolve) => waiting.push(() => resolve(cell.key + '@' + lod))),
    unload: (handle) => log.push(handle),
  });
  const drain = async () => { for (let i = 0; i < 200; i++) { await tick(); waiting.splice(0).forEach((f) => f()); } };
  s.update(5, 5); await tick();
  assert.equal(waiting.length, 2);
  await drain();
  assert.ok(s.stats().loaded >= 5);
  assert.equal(s.stats().byLod[0], 1);
  s.update(15, 5); await drain();
  assert.ok(log.includes('1,0@1'), 'far LOD released after near LOD arrived');
  s.update(1000, 1000); await tick();
  s.dispose(); await drain();
  assert.equal(s.stats().loaded, 0);
  assert.equal(s.stats().inFlight, 0);
});

test('grid streaming: failures stop retrying', async () => {
  let calls = 0;
  const s = createWorldStreamer({ cellSize: 10, loadRadius: 1, maxRetries: 2, load: () => { calls++; throw Error('404'); }, onError: () => {} });
  for (let i = 0; i < 10; i++) { s.update(5, 5); await tick(); await tick(); }
  assert.equal(calls, 3);
});
