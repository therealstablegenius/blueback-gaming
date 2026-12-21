// AXIOM Hyper-Engine module tests (node --test). Pure logic + build outputs; browser proof is in
// tests/visual/run.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCasino } from '../../deploy/build-casino.mjs';
import { buildAssets } from '../../tools/assets/build-assets.mjs';
import { sitePagePolicy } from '../../src/site-assets.ts';

// Test the shipped artifacts: the built modules share ./three.module.js, exactly as games load them.
buildCasino();
const built = (f) => import('../../dist-casino/casino-floor/' + f);
const THREE = await built('three.module.js');
const { TIERS, TIER_SETTINGS, applyQuality, createDynamicResolution, detectTier, resolveTier } = await built('axiom-quality.js');
const { createWorldStreamer } = await built('axiom-streaming.js');
const { createSpatialAudio } = await built('axiom-audio-space.js');
const { plantFoot, solveTwoBoneIK } = await built('axiom-ik.js');
const { createRenderer, webgpuRequested } = await built('axiom-renderer.js');

const tick = () => new Promise((r) => setTimeout(r, 0));

test('quality: software and weak devices stay on the existing low look', () => {
  const desktop = { webgl2: true, cores: 16, deviceMemory: 8, maxTextureSize: 16384 };
  assert.equal(detectTier({ ...desktop, gpu: 'ANGLE (Google, SwiftShader)' }), 'low');
  assert.equal(detectTier({ ...desktop, gpu: 'x', mobile: true }), 'low');
  assert.equal(detectTier({ ...desktop, gpu: 'Intel UHD 620' }), 'medium');
  assert.equal(detectTier({ ...desktop, gpu: 'NVIDIA GeForce RTX 3060' }), 'high');
  assert.equal(detectTier({ ...desktop, gpu: 'NVIDIA GeForce RTX 4080' }), 'ultra');
  assert.deepEqual(TIERS, ['low', 'medium', 'high', 'ultra']);
  assert.equal(TIER_SETTINGS.low.dynamicResolution, false);
  const touched = [];
  applyQuality({ setPixelRatio: (v) => touched.push(v), shadowMap: {} }, 'low');
  assert.deepEqual(touched, []);
  assert.equal(resolveTier({ win: { location: { search: '?quality=ultra' } } }).tier, 'ultra');
});

test('dynamic resolution: drops when slow, probes back up, ignores pauses', () => {
  const d = createDynamicResolution({ window: 5 });
  for (let i = 0; i < 100; i++) d.sample(40);
  assert.equal(d.scale, 0.6);
  d.sample(5000);
  for (let i = 0; i < 400; i++) d.sample(16.7);
  assert.equal(d.scale, 1);
});

test('streaming: nearest first, bounded concurrency, LOD swap, unload, abort', async () => {
  const log = [], waiting = [];
  const s = createWorldStreamer({
    cellSize: 10, loadRadius: 16, unloadRadius: 24, hysteresis: 1, maxConcurrent: 2,
    lods: [{ distance: 8, level: 0 }, { distance: Infinity, level: 1 }],
    load: (cell, lod) => new Promise((resolve) => waiting.push(() => resolve(cell.key + '@' + lod))),
    unload: (handle) => log.push(handle),
  });
  const drain = async () => { for (let i = 0; i < 200; i++) { await tick(); waiting.splice(0).forEach((f) => f()); } };
  s.update(5, 5);
  await tick();
  assert.equal(waiting.length, 2);
  await drain();
  assert.ok(s.stats().loaded >= 5);
  assert.equal(s.stats().byLod[0], 1);
  s.update(15, 5); await drain();
  assert.ok(log.includes('1,0@1'), 'far LOD released after near LOD arrived');
  s.update(1000, 1000);
  await tick();
  s.dispose();
  await drain();
  assert.equal(s.stats().loaded, 0);
  assert.equal(s.stats().inFlight, 0);
});

test('streaming: failures stop retrying', async () => {
  let calls = 0;
  const s = createWorldStreamer({ cellSize: 10, loadRadius: 1, maxRetries: 2, load: () => { calls++; throw new Error('404'); }, onError: () => {} });
  for (let i = 0; i < 10; i++) { s.update(5, 5); await tick(); await tick(); }
  assert.equal(calls, 3);
});

test('spatial audio: only routes through a panner and follows the camera', () => {
  const param = () => ({ value: 0 }), log = [];
  const names = ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'];
  const listener = Object.fromEntries(names.map((n) => [n, param()]));
  const context = {
    destination: {}, listener,
    createPanner: () => ({ positionX: param(), positionY: param(), positionZ: param(), connect: (d) => log.push(['connect', d]), disconnect: () => log.push(['disconnect']) }),
  };
  const space = createSpatialAudio(context), e = space.emitter({ x: 1, y: 2, z: 3 });
  assert.equal(e.panner.positionZ.value, 3);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(4, 5, 6); camera.updateMatrixWorld();
  space.updateListener(camera);
  assert.deepEqual([listener.positionX.value, listener.forwardZ.value, listener.upY.value], [4, -1, 1]);
  e.dispose();
  assert.equal(log.at(-1)[0], 'disconnect');
});

function leg() {
  const root = new THREE.Group(), hip = new THREE.Bone(), knee = new THREE.Bone(), foot = new THREE.Bone();
  root.position.set(2, 0, -1); root.rotation.y = 0.7;
  hip.position.y = 1; knee.position.set(0, -0.5, 0.02); foot.position.set(0, -0.5, -0.02);
  root.add(hip); hip.add(knee); knee.add(foot); root.updateMatrixWorld(true);
  return { root, hip, knee, foot };
}
const at = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);

test('two-bone IK reaches targets, keeps bone lengths, bends toward the pole', () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let i = 0; i < 200; i++) {
    const { root, hip, knee, foot } = leg();
    const target = at(hip).add(new THREE.Vector3(rnd() * 0.8, -0.3 - Math.abs(rnd()) * 0.7, rnd() * 0.8));
    const pole = at(hip).add(new THREE.Vector3(0, -0.5, 2));
    const lengths = [at(hip).distanceTo(at(knee)), at(knee).distanceTo(at(foot))];
    assert.ok(solveTwoBoneIK(hip, knee, foot, target, { pole }));
    root.updateMatrixWorld(true);
    const reach = Math.min(at(hip).distanceTo(target), lengths[0] + lengths[1]);
    const want = at(hip).add(target.clone().sub(at(hip)).setLength(reach));
    assert.ok(at(foot).distanceTo(want) < 1e-3, 'miss ' + at(foot).distanceTo(want));
    assert.ok(Math.abs(at(hip).distanceTo(at(knee)) - lengths[0]) < 1e-6);
    const axis = target.clone().sub(at(hip)).normalize();
    const side = (p) => p.clone().sub(at(hip)).addScaledVector(axis, -p.clone().sub(at(hip)).dot(axis));
    if (side(at(knee)).length() > 0.02) assert.ok(side(at(knee)).dot(side(pole)) > 0);
  }
});

test('plantFoot lifts only a foot below the ground; weight 0 is a no-op', () => {
  const chain = leg();
  assert.equal(plantFoot(chain, () => -1), false);
  assert.equal(solveTwoBoneIK(chain.hip, chain.knee, chain.foot, new THREE.Vector3(), { weight: 0 }), false);
  assert.ok(plantFoot(chain, () => 0.2));
  assert.ok(Math.abs(at(chain.foot).y - 0.28) < 1e-3);
});

test('build:assets writes meshopt LODs and leaves the source alone', async () => {
  const out = mkdtempSync(join(tmpdir(), 'axiom-assets-'));
  try {
    const before = readFileSync('tests/engine/fixture.glb');
    const built = await buildAssets({ input: 'tests/engine/fixture.glb', output: out, ktx2: false, log: () => {} });
    assert.equal(built.length, 3);
    assert.ok(built[0].triangles > built[1].triangles && built[1].triangles > built[2].triangles);
    assert.ok(readFileSync(join(out, built[0].file)).includes('EXT_meshopt_compression'));
    assert.deepEqual(readFileSync('tests/engine/fixture.glb'), before);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test('KTX2 worker gets the same WASM-only policy as the chess worker', () => {
  assert.equal(sitePagePolicy('/casino-floor/axiom-ktx2-worker.js'), sitePagePolicy('/casino-floor/stockfish-19-lite-single.js'));
  assert.equal(sitePagePolicy('/casino-floor/axiom-loader.js'), undefined);
});

test('renderer factory: WebGL2 by default and whenever WebGPU is unavailable', async () => {
  const fake = { ...THREE, WebGLRenderer: class { constructor(p) { this.p = p; } } };
  assert.equal(webgpuRequested(''), false);
  assert.equal(webgpuRequested('?renderer=webgpu'), true);
  const plain = await createRenderer({ THREE: fake, webgpu: false, loadWebGPU: () => assert.fail('must not load') });
  assert.equal(plain.backend, 'webgl2');
  for (const gpu of [undefined, { requestAdapter: async () => null }]) {
    const r = await createRenderer({ THREE: fake, webgpu: true, gpu });
    assert.equal(r.backend, 'webgl2');
    assert.ok(r.fallbackReason);
  }
});
