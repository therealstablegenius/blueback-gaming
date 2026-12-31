import test from 'node:test';
import assert from 'node:assert/strict';
import { Bone, Group, Object3D, Quaternion, Vector3 } from 'three';
import { TIERS, TIER_ORDER, pickTier, QualityGovernor } from '../src/quality.js';
import { WorldStreamer } from '../src/streaming.js';
import { solveTwoBone, FootPlanter } from '../src/ik.js';
import { SpatialAudio } from '../src/audio.js';

test('tier choice is conservative and an explicit setting always wins', () => {
  assert.equal(pickTier({ softwareGPU: true, memoryGB: 32, cores: 32 }), 'low');
  assert.equal(pickTier({ mobile: true, memoryGB: 4, cores: 8 }), 'low');
  assert.equal(pickTier({ mobile: true, memoryGB: 8, cores: 8 }), 'medium');
  assert.equal(pickTier({ backend: 'webgpu', memoryGB: 8, cores: 12 }), 'high');
  assert.equal(pickTier({ backend: 'webgl2', memoryGB: 8, cores: 12 }), 'medium');
  assert.equal(pickTier({ override: 'ultra', mobile: true }), 'ultra');
  for (const t of TIER_ORDER) assert.ok(TIERS[t].minScale >= .5);
});
test('governor holds steady on a device that hits its target', () => {
  const calls = [], g = new QualityGovernor({ tier: 'high', onScale: (s) => calls.push(s), onTier: (t) => calls.push(t) });
  for (let i = 0; i < 3600; i++) g.sample(16.7);
  assert.deepEqual(calls, []);
});
test('governor lowers resolution before tier, then recovers slowly', () => {
  const log = [], g = new QualityGovernor({ tier: 'high', onScale: (s) => log.push(['scale', s]), onTier: (t) => log.push(['tier', t]) });
  while (g.tier === 'high' && log.length < 50) g.sample(30);
  assert.equal(log[0][0], 'scale'); assert.equal(log.at(-1)[1], 'medium');
  g.setTier('medium'); g.scale = .7; log.length = 0;
  for (let t = 0; t < 5000; t += 16.7) g.sample(16.7);
  assert.equal(log.length, 0, 'does not raise early');
  for (let t = 0; t < 60000; t += 16.7) g.sample(16.7);
  assert.equal(g.scale, 1);
});
test('governor backs off when raising keeps failing, and ignores hidden-tab gaps', () => {
  const g = new QualityGovernor({ tier: 'low' }); g.scale = .8; let changes = 0; g.onScale = () => changes++;
  for (let t = 0; t < 180000;) { const ms = g.scale > .81 ? 24 : 16.7; g.sample(ms); t += ms; }
  assert.ok(changes < 24, `quality pulsed ${changes} times in 3 minutes`);
  const h = new QualityGovernor({ tier: 'low' }); for (let i = 0; i < 100; i++) h.sample(4000);
  assert.equal(h.scale, 1);
});

const tick = () => new Promise((r) => setImmediate(r));
test('streaming loads nearest first, respects concurrency and does not thrash at a border', async () => {
  const order = [], gone = []; let live = 0, peak = 0;
  const s = new WorldStreamer({ cells: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: i, x: i * 20, z: 0 })), radius: 50, concurrency: 2,
    load: async (c) => { order.push(c.id); peak = Math.max(peak, ++live); await tick(); live--; return c.id; }, unload: (h) => gone.push(h) });
  s.update(0, 0); for (let i = 0; i < 12; i++) await tick();
  assert.deepEqual(order, [0, 1, 2]); assert.ok(peak <= 2); assert.ok(s.settled());
  for (let i = 0; i < 20; i++) { s.update(i % 2 ? 9 : 11, 0); await tick(); }
  assert.deepEqual(gone, []); assert.equal(order.filter((x) => x === 3).length, 1);
  s.update(140, 0); for (let i = 0; i < 12; i++) await tick();
  assert.deepEqual(gone.sort(), [0, 1, 2, 3]);
});
test('streaming aborts late cells without leaking them, and retries failures after a delay', async () => {
  const freed = []; let release, clock = 0, tries = 0, fail = true;
  const s = new WorldStreamer({ cells: [{ id: 'a', x: 0, z: 0 }], radius: 10, now: () => clock, load: () => new Promise((r) => { release = r; }), unload: (h) => freed.push(h) });
  s.update(0, 0); s.update(500, 0); release('late'); await tick(); await tick();
  assert.deepEqual(freed, ['late']); assert.equal(s.counts().idle, 1);
  const r = new WorldStreamer({ cells: [{ id: 'b', x: 0, z: 0 }], radius: 10, now: () => clock, onError() {}, load: async () => { tries++; if (fail) throw Error('offline'); return 'ok'; }, unload() {} });
  for (let i = 0; i < 5; i++) { r.update(0, 0); await tick(); }
  assert.equal(tries, 1); clock = 5000; fail = false; r.update(0, 0); await tick(); await tick();
  assert.equal(r.counts().ready, 1);
});

function leg(x = 0) {
  const upper = new Bone(), lower = new Bone(), foot = new Bone();
  upper.position.set(x, 0, 0); upper.rotation.x = -.15; lower.position.set(0, -.43, 0); lower.rotation.x = .3; foot.position.set(0, -.42, 0);
  upper.add(lower); lower.add(foot); return { upper, lower, foot };
}
test('two-bone IK reaches targets, bends forward, keeps limb length and survives extremes', () => {
  const root = new Group(); root.rotation.y = 1.1; root.position.set(3, 1, -2); const L = leg(); root.add(L.upper); root.updateMatrixWorld(true);
  const hip = L.upper.getWorldPosition(new Vector3()), fwd = new Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new Quaternion()));
  for (const d of [[.1, -.7, .1], [-.1, -.5, .2], [.05, -.8, -.1]]) {
    const target = hip.clone().add(new Vector3(...d)); solveTwoBone(L.upper, L.lower, L.foot, target, fwd);
    const foot = L.foot.getWorldPosition(new Vector3()), knee = L.lower.getWorldPosition(new Vector3());
    assert.ok(foot.distanceTo(target) < 1e-4, `missed by ${foot.distanceTo(target)}`);
    assert.ok(knee.clone().sub(hip.clone().lerp(foot, .5)).dot(fwd) > 0, 'knee bends forward');
    assert.ok(Math.abs(knee.distanceTo(hip) - .43) < 1e-6);
  }
  for (const d of [[0, -5, 0], [0, 0, 0], [0, -1e-7, 0]]) { solveTwoBone(L.upper, L.lower, L.foot, hip.clone().add(new Vector3(...d)), fwd); assert.ok(L.foot.getWorldPosition(new Vector3()).toArray().every(Number.isFinite)); }
});
test('foot planter puts both feet on a slope', () => {
  const figure = new Group(), hips = new Bone(); hips.position.y = .84; const l = leg(.12), r = leg(-.12); hips.add(l.upper, r.upper); figure.add(hips); figure.updateMatrixWorld(true);
  const rest = [l, r].map((k) => k.foot.getWorldPosition(new Vector3()).y), slope = (x, z, n) => { n.set(-.5, 1, 0).normalize(); return x * .5; };
  new FootPlanter({ figure, hips, legs: [l, r], ground: slope }).update(1 / 60);
  [l, r].forEach((k, i) => { const p = k.foot.getWorldPosition(new Vector3()); assert.ok(Math.abs(p.y - rest[i] - p.x * .5) < .006, `foot ${i} floats by ${p.y - rest[i] - p.x * .5}`); });
});
test('repeating a frame does not stack foot corrections, and turning them off restores the animated pose', () => {
  const figure = new Object3D(), hips = new Object3D(), leg = (x) => { const upper = new Object3D(), lower = new Object3D(), foot = new Object3D(); upper.position.set(x, 0, 0); lower.position.set(0, -.45, .02); foot.position.set(0, -.45, -.02); hips.add(upper); upper.add(lower); lower.add(foot); return { upper, lower, foot }; };
  figure.add(hips); hips.position.y = .98; const legs = [leg(.1), leg(-.1)], f = new FootPlanter({ figure, hips, legs, ground: (x, z, n) => { n.set(-.5, 1, 0).normalize(); return x * .5; } });
  f.update(1 / 60); const once = [hips.position.y, legs[0].foot.getWorldPosition(new Vector3()).y];
  for (let i = 0; i < 50; i++) f.update(1 / 60);
  assert.ok(Math.abs(hips.position.y - once[0]) < 1e-6); assert.ok(Math.abs(legs[0].foot.getWorldPosition(new Vector3()).y - once[1]) < 1e-5);
  f.update(1 / 60, 0); assert.equal(hips.position.y, .98); assert.ok(legs[0].upper.quaternion.angleTo(new Object3D().quaternion) < 1e-6);
});
test('spatial audio always routes through the output the game supplies', () => {
  const wires = [], param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } }), node = (name) => ({ name, connect(o) { wires.push([name, o.name]); }, disconnect() {} });
  const context = { currentTime: 0, destination: node('speakers'), listener: {}, createPanner: () => ({ ...node('panner'), positionX: param(), positionY: param(), positionZ: param() }), createBiquadFilter: () => ({ ...node('filter'), frequency: param() }), createGain: () => ({ ...node('level'), gain: param() }) };
  const a = new SpatialAudio({ context, output: node('muted-bus') }), h = a.place(node('clip'), { x: 4 });
  assert.deepEqual(wires.at(-1), ['level', 'muted-bus']); assert.ok(!wires.some((w) => w[1] === 'speakers')); assert.equal(h.panner.positionX.value, 4);
  h.remove(); assert.equal(a.sources.size, 0);
});

test('disposing a listed-cell streamer is terminal, including stale updates and zero handles', async () => {
  let loads = 0;
  const freed = [];
  const s = new WorldStreamer({
    cells: [{ id: 'one', x: 0, z: 0 }], radius: 10,
    load: async () => { loads++; return 0; }, unload: (h) => freed.push(h),
  });
  s.update(0, 0); await tick();
  assert.equal(s.counts().ready, 1);
  s.dispose();
  s.dispose();
  // A queued render callback must not revive a disposed scene.
  for (let i = 0; i < 30; i++) { s.update(0, 0); await tick(); }
  assert.equal(loads, 1);
  assert.deepEqual(freed, [0]);
  assert.deepEqual(s.counts(), { idle: 1, loading: 0, ready: 0 });
  assert.equal(s.settled(), false);
});

test('disposing while a listed cell loads releases its late zero handle once', async () => {
  let resolve, loads = 0;
  const freed = [];
  const s = new WorldStreamer({
    cells: [{ id: 'one', x: 0, z: 0 }, { id: 'two', x: 1, z: 0 }], radius: 10, concurrency: 1,
    load: () => { loads++; return new Promise((r) => { resolve = r; }); }, unload: (h) => freed.push(h),
  });
  s.update(0, 0); s.dispose(); s.update(0, 0);
  resolve(0); await tick(); await tick();
  s.update(0, 0); await tick();
  assert.equal(loads, 1);
  assert.deepEqual(freed, [0]);
  assert.deepEqual(s.counts(), { idle: 2, loading: 0, ready: 0 });
  assert.equal(s.active, 0);
});

test('a stale frame after disposal cannot restart a successfully unloaded cell', async () => {
  let loads = 0;
  const freed = [];
  const s = new WorldStreamer({
    cells: [{ id: 'one', x: 0, z: 0 }], radius: 10,
    load: async () => 'cell-' + ++loads, unload: (h) => freed.push(h),
  });
  s.update(0, 0); await tick();
  s.dispose();
  for (let i = 0; i < 30; i++) { s.update(0, 0); await tick(); }
  assert.equal(loads, 1);
  assert.deepEqual(freed, ['cell-1']);
  assert.equal(s.counts().ready, 0);
});
