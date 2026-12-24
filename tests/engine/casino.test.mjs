// The casino build ships engine/axiom. Browser proof is in engine/axiom/tools/visual-live.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCasino } from '../../deploy/build-casino.mjs';
import { sitePagePolicy } from '../../src/site-assets.ts';

buildCasino();
const read = (f) => readFileSync('dist-casino/casino-floor/' + f, 'utf8');

test('both bundles import the shared three build and carry the same API', async () => {
  assert.match(read('axiom.webgl.js'), /from\s*"\.\/three\.module\.js"/);
  assert.match(read('axiom.webgpu.js'), /from\s*"\.\/three\.webgpu\.js"/);
  for (const f of ['axiom.webgl.js', 'axiom.webgpu.js']) assert.doesNotMatch(read(f), /from\s*"three(\/|")/);
  const api = await import('../../dist-casino/casino-floor/axiom.webgl.js');
  for (const name of ['AssetLibrary', 'createAssetLoader', 'QualityGovernor', 'WorldStreamer', 'createWorldStreamer', 'FootPlanter', 'CCDIKSolver', 'SpatialAudio', 'createRenderer']) {
    assert.equal(typeof api[name], 'function', name);
  }
});

test('the KTX2 worker has no dynamic code and gets the WASM-only policy of the chess worker', () => {
  const worker = read('axiom-ktx2-worker.js');
  assert.doesNotMatch(worker, /newFunc\(Function,/);
  assert.equal(sitePagePolicy('/casino-floor/axiom-ktx2-worker.js'), sitePagePolicy('/casino-floor/stockfish-19-lite-single.js'));
  assert.equal(sitePagePolicy('/casino-floor/axiom.webgl.js'), undefined);
});
