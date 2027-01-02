// Body motion for the rigged humans (kc3d/human-motion.js). Runs on the built files: node deploy/build-casino.mjs first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from './dist-casino/casino-floor/three.module.js';
import { createMotion, readMotion, footAt, pace } from './dist-casino/casino-floor/kc3d/human-motion.js';
import { createFighter, createRider, punch } from './dist-casino/casino-floor/she-devil-men.js';
import { buildRunner } from './dist-casino/casino-floor/truth-ave-humans.js';
import { MOVES, HOWARD_MOVES } from './dist-casino/casino-floor/paseo-core.js';
import { giveHands, SHAPES } from './dist-casino/casino-floor/kc3d/human-hands.js';
import { GLTFLoader } from './dist-casino/casino-floor/gltf.js';
import { gunzipSync } from 'node:zlib';
import { makeVehicle } from './dist-casino/casino-floor/kc-vehicles.js';

const file = () => JSON.parse(readFileSync('dist-casino/casino-floor/kc3d/human_motion.json', 'utf8')), motion = readMotion(file());

function figure() { // the joints of human_marcus.glb.gz
  const mesh = new THREE.Group(), j = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const hips = j(mesh, 0, 1.008, 0), spine = j(hips, 0, .0739, -.0219), chestJ = j(spine, 0, .0688, .0095), neck = j(chestJ, 0, .4166, .0316), head = j(neck, 0, .1008, .0335);
  const arms = [-1, 1].map((side) => { const sh = j(chestJ, side * .1898, .2878, .0383); return { side, sh, elbow: j(sh, 0, -.2589, 0) }; });
  const legs = [-1, 1].map((side) => { const hip = j(hips, side * .112, -.02, 0), knee = j(hip, 0, -.4214, 0); return { side, hip, knee, ankle: j(knee, 0, -.4697, 0) }; });
  mesh.userData.rig = { hips, spine, chestJ, neck, head, arms, legs, s: 1, hipY: 1.008 }; return mesh;
}
/** Drives a figure the way Estates does and calls each(leg, down, movement of the planted end of the sole, height). */
function drive(steps, { fps = 60, ground = () => 0, each = () => {} } = {}) {
  const mesh = figure(), m = createMotion({ mesh, motion, ground }), me = { x: 0, z: 0, yaw: 0, speed: 0 }, dt = 1 / fps, prev = [null, null];
  for (const [seconds, want, turn = 0] of steps) for (let i = 0; i < seconds * fps; i++) {
    me.speed += (want - me.speed) * Math.min(1, dt * 8); me.yaw += turn * dt; me.x += Math.sin(me.yaw) * me.speed * dt; me.z += Math.cos(me.yaw) * me.speed * dt;
    mesh.position.set(me.x, ground(me.x, me.z), me.z); mesh.rotation.y = me.yaw; const at = [...mesh.position.toArray(), mesh.rotation.y]; m.update(dt); assert.deepEqual([...mesh.position.toArray(), mesh.rotation.y], at, 'the body is never moved');
    mesh.updateMatrixWorld(true); mesh.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    m.legs.forEach((leg, k) => { const ends = [-.08, .185].map((z) => leg.ankle.localToWorld(new THREE.Vector3(0, -.0969, z))), h = ends.map((p) => p.y - ground(p.x, p.z)), low = h[0] < h[1] ? 0 : 1, was = prev[k]; if (was) each(leg, leg.on && was.on, Math.hypot(ends[low].x - was.ends[low].x, ends[low].z - was.ends[low].z), h[low], m); prev[k] = { ends, on: leg.on }; });
  }
  return { mesh, m, me };
}

test('planted feet stand still at a walk and a run, at 60 and 20 frames a second', () => {
  for (const fps of [60, 20]) for (const speed of [1.2, 2.4, 5.5]) {
    let down = 0, slid = 0; const { me } = drive([[4, speed]], { fps, each: (leg, on, d) => { if (on) { down++; slid += d; } } });
    assert.ok(down > 20, 'feet do touch down'); assert.ok(slid / Math.hypot(me.x, me.z) < .03, `${speed} m/s at ${fps} fps: ${slid.toFixed(3)} m`);
  }
});
test('feet stay on the ground, not under it, level or sloping', () => {
  for (const ground of [() => 0, (x, z) => z * .12]) drive([[2, 2.4], [1, 0], [2, 5.5, .8], [1.5, 0]], { ground, each: (leg, on, d, h) => { assert.ok(h > -.02, `under the ground by ${h}`); if (on) assert.ok(h < .05, `planted but ${h} up`); } });
});
// Knee bend in degrees through one running cycle of the captured take (CMU 16_45), 24 even steps from left heel strike, measured on the BVH itself.
const CAPTURED_KNEE = { L: [35, 44, 47, 45, 42, 35, 28, 23, 24, 18, 28, 43, 60, 75, 89, 98, 99, 94, 83, 68, 51, 36, 30, 30], R: [69, 85, 99, 106, 106, 99, 87, 70, 50, 39, 24, 21, 32, 46, 51, 50, 46, 38, 29, 17, 8, 17, 33, 50] };
function knees(speed) { // the same 24 steps from the figure, running steadily
  const mesh = figure(), m = createMotion({ mesh, motion, ground: () => 0 }), at = [[], []], w = (o) => o.getWorldPosition(new THREE.Vector3()); let z = 0;
  for (let i = 0; i < 900; i++) { z += speed / 240; mesh.position.set(0, 0, z); m.update(1 / 240); if (i < 400) continue; mesh.updateMatrixWorld(true); const f = m.phase * 24, n = Math.round(f) % 24, off = Math.abs(f - Math.round(f));
    m.legs.forEach((l, k) => { if (!at[k][n] || off < at[k][n].off) at[k][n] = { off, deg: w(l.knee).sub(w(l.hip)).angleTo(w(l.ankle).sub(w(l.knee))) * 180 / Math.PI }; }); }
  return { R: at[0].map((x) => x.deg), L: at[1].map((x) => x.deg) };
}
test('running knees bend as the captured knees did, and the trailing leg folds instead of staying straight', () => {
  for (const speed of [4.3, 5.5]) { const got = knees(speed); for (const side of ['L', 'R']) {
    const g = got[side], c = CAPTURED_KNEE[side], name = `${speed} m/s ${side}: ${g.map((x) => x.toFixed(0)).join(' ')}`; assert.equal(g.length, 24);
    assert.ok(Math.sqrt(g.reduce((a, x, i) => a + (x - c[i]) ** 2, 0) / 24) < 12, 'far from the capture, ' + name);
    assert.ok(g.filter((x) => x < 15).length <= 4, 'straight for too long, ' + name);
    assert.ok(Math.max(...g.map((x, i) => Math.abs(x - g[(i + 23) % 24]))) < 32, 'snaps, ' + name); assert.ok(Math.max(...g) > 90, 'heel does not come up, ' + name);
  } }
});
test('a running foot does not skim the ground while it swings', () => {
  for (const speed of [4.3, 5.5]) { let slid = 0; const { me } = drive([[6, speed]], { each: (leg, on, d, h) => { if (h < .03) slid += d; } }); assert.ok(slid / Math.hypot(me.x, me.z) < .16, `${speed} m/s: ${(slid / Math.hypot(me.x, me.z) * 100).toFixed(1)} cm per metre`); }
});
test('the running shoe never turns round, and its ankle stays within reach of the leg', () => {
  const run = file().clips.run, [SOLE, HEEL, BALL] = file().sole, leg = .4214 + .4697;
  for (const side of ['L', 'R']) { const f = run.feet[side]; for (let i = 0; i < run.frames; i++) {
    assert.ok(Math.abs(f.yaw[i]) < .6, `${side} shoe turned ${(f.yaw[i] * 180 / Math.PI).toFixed(0)} degrees at ${i}`);
    const p = f.pitch[i], piv = p > 0 ? BALL : HEEL, c = Math.cos(f.yaw[i]), az = f.z[i] * run.stride + piv + c * (SOLE * Math.sin(p) - piv * Math.cos(p)), ay = f.y[i] + piv * Math.sin(p) + SOLE * Math.cos(p);
    const far = Math.hypot(az - run.hip[i * 3 + 2], ay - (1.008 - .02 + run.hip[i * 3 + 1])) / leg; assert.ok(far < 1.05, `${side} ankle at ${far.toFixed(2)} leg lengths at ${i}`);
  } }
});
test('after a stop both feet settle and then nothing slides', () => {
  let last = 0; const { m } = drive([[1.7, 2.4], [1.6, 0], [2, 0]], { each: (leg, on, d) => { last = Math.max(last * .9, d); } });
  assert.equal(m.going, false); assert.ok(m.legs.every((l) => l.on)); assert.ok(last < .001, String(last));
});
test('the arms hang relaxed when standing', () => { // an earlier take had hands on hips, which pushed them into the shirt
  const { frames, q } = file().clips.idle;
  for (const [joint, most] of [['armR', 25], ['armL', 25], ['elbowR', 50], ['elbowL', 50]]) for (let f = 0; f < frames; f++) {
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(new THREE.Quaternion(...q[joint].slice(f * 4, f * 4 + 4)).normalize()), bent = down.angleTo(new THREE.Vector3(0, -1, 0)) * 180 / Math.PI;
    assert.ok(bent < most, `${joint} bends ${bent.toFixed(0)} degrees at frame ${f}`);
  }
});
test('the head stays upright when standing', () => {
  const { frames, q } = file().clips.idle, at = (joint, f) => new THREE.Quaternion(...q[joint].slice(f * 4, f * 4 + 4)).normalize();
  for (let f = 0; f < frames; f++) {
    const head = ['hips', 'spine', 'chest', 'neck', 'head'].reduce((o, j) => o.multiply(at(j, f)), new THREE.Quaternion()), e = new THREE.Euler().setFromQuaternion(head, 'YXZ'), deg = (v) => Math.abs(v) * 180 / Math.PI;
    assert.ok(deg(e.z) < 15 && deg(e.x) < 20 && deg(e.y) < 35, `frame ${f}: turn ${deg(e.y).toFixed(0)}, nod ${deg(e.x).toFixed(0)}, tilt ${deg(e.z).toFixed(0)}`);
  }
});
test('standing legs are nearly straight, not crouched', () => {
  const bends = []; let n = 0; drive([[1, 2.4], [11, 0]], { each: (leg) => { if (++n > 360) bends.push(leg.knee.quaternion.angleTo(new THREE.Quaternion()) * 180 / Math.PI); } });
  const mean = bends.reduce((a, b) => a + b, 0) / bends.length; assert.ok(mean < 22, `knees average ${mean.toFixed(0)} degrees`);
});
test('swings join up with plants, and strides grow with speed', () => {
  for (const side of ['R', 'L']) for (const v of [.8, 2.4, 3.6, 5.5]) { const { r, stride } = pace(motion, v); let was = footAt(motion, side, 0, r, stride); for (let i = 1; i <= 1000; i++) { const f = footAt(motion, side, i / 1000, r, stride); assert.ok(Math.abs(f.z - was.z) < .02 && Math.abs(f.y - was.y) < .02 && Math.abs(f.x - was.x) < .01, `${side} ${v} at ${i / 1000}`); was = f; } }
  let s = 0; for (const v of [1, 2, 3, 4, 5.5]) { const p = pace(motion, v).stride; assert.ok(p > s); s = p; }
});
test('rest() returns every joint, and the motion picks up again after a jump', () => {
  const { mesh, m } = drive([[1.3, 5.5]]), r = mesh.userData.rig; m.rest(); assert.equal(m.live, false);
  for (const o of [r.hips, r.spine, r.chestJ, r.neck, r.head, ...r.arms.flatMap((a) => [a.sh, a.elbow]), ...r.legs.flatMap((l) => [l.hip, l.knee, l.ankle])]) assert.deepEqual(o.quaternion.toArray(), [0, 0, 0, 1]);
  assert.deepEqual(r.hips.position.toArray(), [0, 1.008, 0]); mesh.position.x += 50; m.update(1 / 60); assert.equal(m.live, true); assert.equal(m.going, false);
});
test('a damaged file or the wrong figure is refused', () => {
  assert.throws(() => readMotion({})); assert.throws(() => readMotion(null)); const a = file(); a.clips.run.q.thighL.pop(); assert.throws(() => readMotion(a), /thighL/); const b = file(); delete b.clips.walk.feet.L; assert.throws(() => readMotion(b), /L foot/); assert.throws(() => createMotion({ mesh: new THREE.Group(), motion, ground: () => 0 }));
});
test('Estates asks for the motion only on capable desktops and credits its source', () => {
  const js = readFileSync('dist-casino/casino-floor/estates.js', 'utf8'), load = js.slice(js.indexOf('async function loadBodyMotion'), js.indexOf('function walk(dt)')); assert.match(load, /if \(coarse \|\| params\.get\('quality'\) === 'low'\) return;/); assert.ok(load.indexOf('pickTier(') < load.indexOf("import('./kc3d/human-motion.js')"));
  assert.doesNotMatch(js, /^import .*human-motion/m); assert.match(file().about, /mocap\.cs\.cmu\.edu/); assert.match(readFileSync('docs/graphics-asset-licenses.md', 'utf8'), /human_motion\.json.*mocap\.cs\.cmu\.edu/);
});

/* She Devil's fist fight (she-devil-men.js): looks only, driven by the fight's own timers. */
function boxer() {
  globalThis.document ||= { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
  const mesh = buildRunner('marcus'), group = new THREE.Group(); group.add(mesh); group.userData.floor = 0; return { mesh, look: createFighter(mesh, { group }) };
}
const still = { along: 0, foe: 1.2, act: null, t: 0, block: false, hp: 100, down: 0 }, world = (o, y = 0) => { o.updateWorldMatrix(true, false); return o.localToWorld(new THREE.Vector3(0, y, 0)); };
test('a punch is fully out exactly when the game lands it, and home when the game ends it', () => {
  for (const m of [MOVES.jab, MOVES.hook, HOWARD_MOVES.jab, HOWARD_MOVES.haymaker]) for (const begin of [.05, .42, .72]) {
    const at = (t) => punch(t, m.wind, m.recover, begin).out; assert.equal(at(m.wind), 1); assert.equal(at(0), 0); assert.ok(at(m.wind + m.recover) < 1e-9);
    for (let i = 1; i <= 50; i++) assert.ok(at(m.wind * i / 50) >= at(m.wind * (i - 1) / 50), 'goes out without a stutter');
  }
});
test('the jab reaches towards the other man at the hit, and comes back if the round ends mid-punch', () => {
  const { mesh, look } = boxer(), fist = () => world(mesh.userData.rig.arms[1].elbow, -.27).z, m = MOVES.jab, pose = Object.freeze({ ...still, act: 'jab', wind: m.wind, recover: m.recover });
  for (let i = 0; i < 30; i++) look.update(1 / 30, still); const guard = fist(); look.update(1 / 30, Object.freeze({ ...pose, t: m.wind })); const out = fist(); assert.ok(out > guard + .25, `${guard.toFixed(2)} to ${out.toFixed(2)}`);
  for (let i = 0; i < 20; i++) look.update(1 / 30, { ...still }); assert.ok(Math.abs(fist() - guard) < .06, 'back at the guard');
});
test('while one hand punches the other stays in front of his chin', () => {
  for (const [act, m, arm] of [['jab', MOVES.jab, 0], ['hook', MOVES.hook, 1]]) { const { mesh, look } = boxer(), { head, arms } = mesh.userData.rig, ahead = () => world(arms[arm].elbow, -.27).z - world(head).z; for (let i = 0; i < 30; i++) look.update(1 / 30, still); const guard = ahead();
    look.update(1 / 30, { ...still, act, wind: m.wind, recover: m.recover, t: m.wind }); assert.ok(ahead() > guard - .05, `${act}: ${guard.toFixed(2)} to ${ahead().toFixed(2)} ahead of the head`); }
});
test('feet hold the ground between steps', () => {
  const { mesh, look } = boxer(); let u = 0, was = null, held = 0;
  for (let i = 0; i < 240; i++) { if (i > 60) u += 2.4 / 60 * (i < 150 ? 1 : 0); mesh.position.z = u; look.update(1 / 60, { ...still, along: u }); const now = look.feet.map((f, k) => ({ on: f.t >= 1, z: world(mesh.userData.rig.legs[k].ankle).z }));
    if (was) now.forEach((n, k) => { if (n.on && was[k].on) { held++; assert.ok(Math.abs(n.z - was[k].z) < .012, `foot ${k} slid ${(n.z - was[k].z).toFixed(3)} at ${i}`); } }); was = now; }
  assert.ok(held > 200);
});
test('a knocked-out man ends flat on the ground whichever way the street runs', () => {
  for (const yaw of [0, 1, 2.5, -1.9]) for (const down of [1, -1]) { const { mesh, look } = boxer(); for (let i = 0; i < 90; i++) { mesh.position.set(0, 0, 0); mesh.rotation.y = yaw; look.update(1 / 60, { ...still, hp: 0, down }); }
    const { head, hips } = mesh.userData.rig, h = world(head), b = world(hips); assert.ok(h.y < .4 && b.y < .4, `head ${h.y.toFixed(2)}, hips ${b.y.toFixed(2)}`); assert.ok((h.x * Math.sin(yaw) + h.z * Math.cos(yaw)) * down > 1.2, 'falls along the way he faces'); }
});

/* She Devil's rider and driver (createRider): he sits on every vehicle from the first frame. */
const KINDS = { car: 'fastback', bike: 'interceptor', truck: 'crewcab', boat: 'boat', plane: 'plane' };
const paper = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : paper()), set: () => true, apply: () => paper() }); // a canvas that accepts any drawing
function seatedOn(mode) {
  globalThis.document = { createElement: () => ({ getContext: () => paper(), style: {} }) };
  const mesh = buildRunner('marcus'), car = makeVehicle(KINDS[mode], 0x1e3a8a, undefined, { open: true }); mesh.scale.setScalar(.92); const look = createRider(mesh, car, mode), rig = mesh.userData.rig, body = (mode === 'bike' && car.userData.body) || car;
  const inCar = (o, x = 0, y = 0, z = 0) => { car.updateMatrixWorld(true); return body.worldToLocal(o.localToWorld(new THREE.Vector3(x, y, z))); };
  return { mesh, car, look, rig, body, inCar, joints: () => [rig.hips, rig.head, ...rig.legs.map((l) => l.ankle), ...rig.arms.map((a) => a.elbow)].map((o) => inCar(o)) };
}
test('he is seated from the first frame and stays on the seat', () => {
  for (const mode of Object.keys(KINDS)) { const s = seatedOn(mode), first = s.joints(), knee = 2 * Math.acos(Math.abs(s.rig.legs[0].knee.quaternion.w)); assert.ok(knee > .7, `${mode}: knees bent ${knee.toFixed(2)}`);
    for (let i = 0; i < 180; i++) { s.look.update(1 / 60, Object.freeze({ duck: false, turn: 0 })); s.joints().forEach((p, k) => assert.ok(p.distanceTo(first[k]) < .03, `${mode}: joint ${k} moved ${p.distanceTo(first[k]).toFixed(3)} at ${i}`)); } }
});
test('on the motorcycle his hips stay on the saddle, feet on the pegs and hands on the bars through a turn', () => {
  const s = seatedOn('bike'), fork = s.body.children.find((o) => o.isGroup && Math.abs(o.position.z - .5) < 1e-6); assert.ok(fork, 'the bars'); assert.equal(s.mesh.parent, s.car.userData.body, 'he leans with the machine');
  for (const turn of [0, .6, -.6]) { fork.rotation.y = turn * .4; s.car.userData.body.rotation.z = turn * .5; for (let i = 0; i < 60; i++) s.look.update(1 / 60, { turn });
    const hips = s.inCar(s.rig.hips); assert.ok(Math.abs(hips.x) < .05 && Math.abs(hips.y - .985) < .03 && Math.abs(hips.z + .3) < .05, `hips ${hips.toArray()}`);
    for (const [i, side] of [[0, -1], [1, 1]]) { const foot = s.inCar(s.rig.legs[i].ankle); assert.ok(Math.abs(foot.x - side * .2) < .03 && foot.y > .4 && foot.y < .62 && Math.abs(foot.z + .27) < .05, `foot ${foot.toArray()}`);
      const wrist = s.inCar(s.rig.arms[i].elbow, 0, -(Math.abs(s.rig.hands?.[0]?.position.y || .27 * s.rig.s)), 0), grip = new THREE.Vector3(side * .285, .1, -.03).applyMatrix4((fork.updateMatrix(), fork.matrix)); assert.ok(wrist.distanceTo(grip) < .1, `wrist ${wrist.distanceTo(grip).toFixed(3)} m from the grip, turn ${turn}`); } }
});
test('the shared seat pose is not part of this: only She Devil and Paseo use it, and both keep it as it was', () => {
  const men = readFileSync('axiom0-casino/floor/she-devil-men.js', 'utf8'); assert.doesNotMatch(men, /kc-vehicles/); assert.doesNotMatch(men, /Math\.random\(/);
  const users = readdirSync('axiom0-casino/floor').filter((f) => f.endsWith('.js') && /import \{[^}]*\bseated\b[^}]*\} from '\.\/kc-vehicles\.js'/.test(readFileSync('axiom0-casino/floor/' + f, 'utf8'))).sort(); assert.deepEqual(users, ['paseo.js', 'she-devil.js']);
});

/* Hand shapes (kc3d/human-hands.js): worked out from the body files, used only where a game asks. */
async function handed(id, jacket = true) {
  globalThis.self ||= globalThis; const b = gunzipSync(readFileSync(`dist-casino/casino-floor/kc3d/human_${id}.glb.gz`)), { scene } = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); scene.updateMatrixWorld(true);
  const human = new THREE.Group(), skins = [], shirts = []; scene.traverse((o) => { if (!o.isSkinnedMesh) return; o.name = o.name.replace('_lod', '_'); if (/_skin_/.test(o.name)) skins.push(o); else if (/_top_/.test(o.name)) shirts.push(o); else if (/_jacket_/.test(o.name) && !jacket) o.name = 'off'; }); const shirt = shirts.map((m) => m.geometry); human.add(scene); const bone = (n) => skins[0].skeleton.bones.find((x) => x.name === n), before = skins.map((m) => ({ geo: m.geometry, pos: m.geometry.attributes.position.array.slice(), index: m.geometry.index.array.slice(), shapes: m.geometry.morphAttributes.position?.length || 0 }));
  const rig = human.userData.rig = { hands: [bone('handR'), bone('handL')], arms: [{ sh: bone('upperArmR') }, { sh: bone('upperArmL') }], face: skins[0] }; return { human, rig, skins, shirts, shirt, before, shapes: giveHands(human) };
}
const BODIES = ['marcus', 'strong', 'marcus_phone', 'strong_phone'];
/** Hand points in metres from the wrist, x towards the palm, with one shape fully on. */
function handPoints(m, s, name) {
  const g = m.geometry, b = m.skeleton.bones.findIndex((x) => x.name === 'hand' + s), w = new THREE.Vector3().setFromMatrixPosition(m.skeleton.bones[b].matrixWorld), k = name && m.morphTargetDictionary[name + s], at = g.attributes, out = [];
  for (let i = 0; i < at.position.count; i++) { let q = 0; for (let c = 0; c < 4; c++) if (at.skinIndex.getComponent(i, c) === b) q += at.skinWeight.getComponent(i, c); if (q <= .5) continue; const p = new THREE.Vector3().fromBufferAttribute(at.position, i), n = new THREE.Vector3().fromBufferAttribute(at.normal, i); if (name) { p.add(new THREE.Vector3().fromBufferAttribute(g.morphAttributes.position[k], i)); n.add(new THREE.Vector3().fromBufferAttribute(g.morphAttributes.normal[k], i)); } p.sub(w); if (s === 'L') { p.x *= -1; n.x *= -1; } out.push({ p, n }); }
  return out;
}
test('a fist closes the fingers into the palm, a grip leaves room for a handlebar, and no shape is the plain hand', async () => {
  for (const id of BODIES) { const { skins, shapes } = await handed(id); assert.ok(shapes, id);
    for (const m of skins) for (const s of 'LR') { const rest = handPoints(m, s), fist = handPoints(m, s, 'fist'), grip = handPoints(m, s, 'grip'), long = (h) => -Math.min(...h.map((v) => v.p.y)), tips = rest.map((v, i) => (v.p.y < -.145 ? i : -1)).filter((i) => i >= 0), mean = (h, a) => tips.reduce((t, i) => t + h[i].p[a], 0) / tips.length;
      assert.ok(m.morphTargetInfluences.every((v) => v === 0), 'relaxed until asked'); assert.ok(long(rest) > .16 && long(fist) < .135 && long(grip) < .15, `${m.name} ${s}: ${long(rest).toFixed(3)}, fist ${long(fist).toFixed(3)}, grip ${long(grip).toFixed(3)}`);
      assert.ok(mean(fist, 'y') > mean(rest, 'y') + .055 && mean(grip, 'y') > mean(rest, 'y') + .035, 'finger ends come up'); assert.ok(mean(grip, 'x') > mean(fist, 'x'), 'a grip stays more open than a fist');
      for (const h of [fist, grip]) h.forEach((v, i) => { assert.ok(Math.abs(v.n.length() - rest[i].n.length()) < .02, 'surface directions keep their length'); assert.ok(v.p.length() < .2); }); } }
});
test('both hands close alike', async () => {
  for (const id of BODIES) { const { skins } = await handed(id); for (const m of skins) for (const n of ['fist', 'grip']) { const box = 'LR'.split('').map((s) => new THREE.Box3().setFromPoints(handPoints(m, s, n).map((v) => v.p))); assert.ok(box[0].min.distanceTo(box[1].min) < .004 && box[0].max.distanceTo(box[1].max) < .004, `${m.name} ${n}`); } }
});
test('the shared body is not touched: same vertices, blink and smile kept in place, only the skin and shirt under a jacket left out', async () => {
  for (const id of BODIES) { const { human, rig, skins, shirts, shirt, before, shapes } = await handed(id);
    skins.forEach((m, i) => { const b = before[i]; assert.notEqual(m.geometry, b.geo); assert.deepEqual(b.geo.attributes.position.array, b.pos); assert.deepEqual(b.geo.index.array, b.index); for (const k of Object.keys(b.geo.attributes)) assert.equal(m.geometry.attributes[k], b.geo.attributes[k], 'shared, not copied');
      assert.equal(b.geo.morphAttributes.position?.length || 0, b.shapes); for (let k = 0; k < b.shapes; k++) assert.equal(m.geometry.morphAttributes.position[k], b.geo.morphAttributes.position[k]); assert.equal(m.morphTargetInfluences.length, b.shapes + SHAPES.length); const cut = 1 - m.geometry.index.count / b.index.length; assert.ok(cut > 0 && cut < .2, `${m.name} left out ${cut.toFixed(3)}`); });
    if (before[0].shapes) assert.equal(skins[0].morphTargetDictionary.blink, 0); else assert.equal(rig.face, null, 'blinking must not move a hand');
    // nothing is left out near the open collar, on the neck, the head or the hands
    for (const m of [...skins, ...shirts]) { const p = m.geometry.attributes.position, used = new Set(m.geometry.index.array), old = new Set((before[skins.indexOf(m)]?.geo || shirt[shirts.indexOf(m)]).index.array); for (const i of old) if (!used.has(i)) assert.ok(Math.abs(p.getX(i)) > .04 && p.getY(i) > 1.1 && p.getY(i) < 1.62, `${m.name} ${p.getX(i).toFixed(3)} ${p.getY(i).toFixed(3)}`); }
    const plain = await handed(id, false); plain.skins.forEach((m, i) => assert.equal(m.geometry.index, plain.before[i].geo.index, 'no jacket: all skin stays')); plain.shirts.forEach((m, i) => assert.equal(m.geometry, plain.shirt[i], 'no jacket: the shirt is untouched'));
    shapes.set(1, { fist: 1 }); assert.equal(skins[0].morphTargetInfluences[skins[0].morphTargetDictionary.fistL], 1); assert.equal(skins[0].morphTargetInfluences[skins[0].morphTargetDictionary.fistR], 0); assert.equal(giveHands(human), shapes, 'asked twice, made once'); }
});
test('only She Devil asks for hand shapes, and a figure without them is left alone', () => {
  const dir = 'axiom0-casino/floor/', files = readdirSync(dir, { recursive: true }).filter((f) => /\.(js|html)$/.test(f) && !/three/.test(f) && readFileSync(dir + f, 'utf8').includes('human-hands')).sort(); assert.deepEqual(files, ['she-devil-men.js']);
  assert.equal(giveHands(buildRunner('marcus')), null); assert.equal(giveHands(new THREE.Group()), null);
});

/* She Devil's street light at night (she-devil-light.js): looks only. */
import { createStreetLight, lampLevel } from './dist-casino/casino-floor/she-devil-light.js';
test('She Devil street light: nothing by day, the nearest lamps by night, and the game is only read', () => {
  const src = readFileSync('axiom0-casino/floor/she-devil-light.js', 'utf8'), game = readFileSync('axiom0-casino/floor/she-devil.js', 'utf8'); assert.doesNotMatch(src, /Math\.random\(/);
  assert.ok(src.includes('FIRST = 10, STEP = 28') && game.includes('for (let s = 10; s < W.L; s += 28)'), 'the light comes from where the lamps stand');
  for (const low of [false, true]) {
    const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(0xd8d0ff, 0x2a1a24, 1), street = createStreetLight({ scene, hemi, low }), look = { hemi: 0.22, fogFar: 900 }, pose = (s, d, out) => out.set(-d, 0, s);
    assert.deepEqual(scene.children.filter((o) => o.isPointLight), street.pool, 'four real lights, first in the list'); assert.equal(street.uniforms.uBody.value.length, low ? 2 : 4);
    const obj = new THREE.Group(), you = Object.freeze({ s: 52, d: 0, mode: 'car', obj }); obj.position.set(0, 0, 52);
    street.street(8.2, 300, true); street.dusk(false, look); street.update(you, [], pose); assert.ok(street.pool.every((l) => l.intensity === 0)); assert.equal(street.uniforms.uLamp.value.r, 0); assert.equal(street.uniforms.uBeam.value.w, 0); assert.equal(hemi.color.getHex(), 0xd8d0ff); assert.equal(hemi.intensity, 1);
    street.dusk(true, look); street.update(you, [], pose); assert.deepEqual(street.pool.map((l) => Math.round(l.position.z)), [38, 38, 66, 66], 'a pair behind and a pair ahead'); assert.ok(street.pool.every((l) => l.intensity > 0)); assert.ok(street.uniforms.uBeam.value.w > 0 && street.uniforms.uLamp.value.r > 0);
    // Each pair fades out before it changes over, so nothing jumps as you pass a lamp.
    const sum = (s) => { street.update({ ...you, s }, [], pose); const at = {}; for (const l of street.pool) if (l.intensity) at[l.position.z] = l.intensity; return at; }, a = sum(65.999), b = sum(66.001); for (const z of new Set([...Object.keys(a), ...Object.keys(b)])) assert.ok(Math.abs((a[z] || 0) - (b[z] || 0)) < 1, z);
    street.update({ ...you, mode: 'foot' }, [], pose); assert.equal(street.uniforms.uBeam.value.w, 0, 'no headlights on foot');
    street.street(42, 300, false); street.dusk(true, look); street.update({ ...you, mode: 'boat' }, [], pose); assert.ok(street.pool.every((l) => l.intensity === 0)); assert.equal(street.uniforms.uLamp.value.r, 0, 'no lamps on the river');
  }
  // The shader edit depends on three.js's own text; if that changes the street would quietly go back to plain.
  assert.ok(THREE.ShaderChunk.lights_fragment_begin.includes('pointLight = pointLights[ i ];'));
});

/* She Devil's day sky, daylight and snow (she-devil-sky.js): looks only. */
import { createDaySky, cloudCover } from './dist-casino/casino-floor/she-devil-sky.js';
test('She Devil sky: clouds follow the weather, night is left alone, and the sun keeps one direction', () => {
  const src = readFileSync('axiom0-casino/floor/she-devil-sky.js', 'utf8'), game = readFileSync('axiom0-casino/floor/she-devil.js', 'utf8'); assert.doesNotMatch(src, /Math\.random\(/); assert.ok(game.includes('air.light(night, sky.state)') && game.includes('air.frame(skyC,') && game.includes('air.sun('));
  assert.equal(cloudCover('snow', null), 1); assert.ok(cloudCover('clear', null) < cloudCover('partly', null)); assert.ok(cloudCover('partly', { ok: true, cloud: 80 }) > cloudCover('partly', { ok: true, cloud: 20 })); assert.equal(cloudCover('partly', { ok: true, cloud: 80 }, true), cloudCover('partly', null), 'a forced sky ignores the airport');
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(0xd8d0ff, 0x2a1a24, 1), camera = new THREE.PerspectiveCamera(), street = createStreetLight({ scene, hemi, low: true }), air = createDaySky({ scene, sun, hemi, street, low: true }), purple = new THREE.Color(0x5b1a8a), fog = new THREE.Color();
  const look = { sky: [.75, .85, .95], sun: 1, hemi: .55, fogFar: 900 }, state = Object.freeze({ kind: 'clear', daylight: 1, look, weather: { ok: true, cloud: 0, wind: 8 }, ground: { cover: 0 } }), man = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()), shade = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ transparent: true })); man.add(body, shade);
  const late = { ...state, daylight: 0, hours: 22 }; street.dusk(1, look); const cold = hemi.intensity; air.light(1, late); assert.equal(hemi.intensity, cold, 'the night fill is not touched'); assert.equal(air.dome.visible, false); fog.setRGB(.1, .1, .2); const was = fog.getHex(); air.frame(fog, late, null, .1, purple, 0); assert.equal(fog.getHex(), was); assert.equal(street.uniforms.uDay.value, 0);
  air.sun(new THREE.Vector3(), camera, []); air.sun(new THREE.Vector3(), camera, []); assert.equal(sun.shadow.autoUpdate, false, 'no shadow map drawn at night'); assert.equal(sun.position.y, 260);
  street.dusk(false, look); air.light(false, state); assert.equal(air.dome.visible, true); assert.ok(hemi.intensity > look.hemi && street.uniforms.uDay.value === 1); air.frame(fog, state, null, .1, purple, 0); assert.deepEqual(air.uniforms.uHaze.value.toArray(), fog.toArray(), 'the sky meets the fog colour'); assert.equal(street.uniforms.snowCover.value, 0); air.frame(fog, state, { cover: { value: .75 } }, .1, purple, 0); assert.equal(street.uniforms.snowCover.value, .75);
  const way = (x) => { air.sun(new THREE.Vector3(x, 0, x * 3), camera, [man]); return sun.position.clone().sub(sun.target.position).normalize(); }; assert.ok(way(0).distanceTo(way(731.3)) < 1e-6); assert.equal(sun.shadow.autoUpdate, true); assert.equal(body.castShadow, true); assert.equal(shade.castShadow, false, 'the soft patch under him throws nothing');
});

/* She Devil's street kit (she-devil-street-kit.js): looks only. */
import * as Kit from './dist-casino/casino-floor/she-devil-street-kit.js';
import { MISSIONS, MODE_SPEC } from './dist-casino/casino-floor/she-devil-core.js';
import { streetKit } from './deploy/build-casino.mjs';
const kitStreets = MISSIONS.filter((m) => m.mode !== 'boat' && m.mode !== 'plane').map((m) => {
  const L = new THREE.CatmullRomCurve3(m.pts.map((p) => new THREE.Vector3((p[1] - m.pts[0][1]) * 111320 * Math.cos(m.pts[0][0] * Math.PI / 180) * m.squeeze, 0, -(p[0] - m.pts[0][0]) * 111320 * m.squeeze)), false, 'centripetal', 0.5).getLength(), H = MODE_SPEC[m.mode].half, w = m.mode === 'foot' ? 8 : 10, blds = []; for (let s = 6; s < L; s += m.mode === 'foot' ? 9 : 13) for (const side of [1, -1]) blds.push({ s, side, d: H + 11, w, dep: 12, h: 10 }); return { m, L, H, blds };
});
test('She Devil street kit: the same street every time, behind the curb, clear of what matters', () => {
  const src = readFileSync('axiom0-casino/floor/she-devil-street-kit.js', 'utf8'), game = readFileSync('axiom0-casino/floor/she-devil.js', 'utf8'); assert.doesNotMatch(src, /[=(,+*]\s*Math\.random\(/, "never uses the game's random numbers");
  // The kit works these out for itself; if the game moves something, this is where it shows.
  assert.deepEqual({ ...Kit.LAMP }, { first: 10, step: 28 }); assert.ok(game.includes('for (let s = 10; s < W.L; s += 28)')); assert.ok(game.includes("for (let s = 24, k = 0; s < W.L - 16; s += m.mode === 'foot' ? 55 : boat ? 260 : 130, k++) { const side = k % 2 ? 1 : -1")); assert.ok(game.includes('lm(g, W.L * 0.2, 1, 15)') && game.includes('lm(g, 4, -1, 15)'));
  assert.equal(kitStreets.length, 4);
  for (const { m, L, H, blds } of kitStreets) {
    const before = JSON.stringify(blds), a = Kit.plan(m, H, L, blds); assert.deepEqual(Kit.plan(m, H, L, blds), a); assert.equal(JSON.stringify(blds), before);
    assert.ok(a.fronts.length > blds.length * 0.8, m.id); assert.ok(a.props.length > 20, m.id); assert.ok(new Set(a.fronts.map((o) => o.kind)).size >= 4);
    for (const o of a.props) { assert.ok(Math.abs(o.d) >= H + 0.6, `${m.id} ${o.kind} is on the road`); for (let s = 10; s < L; s += 28) assert.ok(Math.hypot(o.s - s, Math.abs(o.d) - H - 0.8) > 1, `${o.kind} in a lamp post`); }
    for (const t of m.threats) if (t.kind === 'ex' || t.kind === 'wife') for (const o of a.props) assert.ok(Math.abs(o.s - L * t.at) >= 5, `${m.id} ${o.kind} beside ${t.kind}`);
    for (let s = 24, k = 0; s < L - 16; s += m.mode === 'foot' ? 55 : 130, k++) for (const o of a.props) if (o.side === (k % 2 ? 1 : -1)) assert.ok(o.kind === 'tree' ? o.s < s - 34 || o.s > s + 7 : Math.abs(o.s - s) >= 4.5, `${m.id} ${o.kind} in front of the billboard at ${s}`);
    for (let i = 0; i < a.props.length; i++) for (let j = 0; j < i; j++) { const p = a.props[i], q = a.props[j]; if (p.side === q.side) assert.ok(Math.hypot(p.s - q.s, p.d - q.d) > 1, `${p.kind} in ${q.kind}`); }
  }
});
test('She Devil street kit: sound shapes, a light far version, and maps that ship', () => {
  const tris = {}; for (const [kind, make] of [...Object.entries(Kit.FRONTS), ...Object.entries(Kit.PROPS)]) for (const plain of [false, true]) {
    const s = new Kit.Shape(plain); if (Kit.FRONTS[kind]) make(s, 12); else make(s, false); const g = s.geometry(), p = g.attributes.position; (tris[kind] ||= []).push(g.index.count / 3);
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), kind); assert.ok(Math.max(...g.index.array) < p.count); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) assert.ok(uv.getX(i) >= -0.001 && uv.getX(i) <= 1.001 && uv.getY(i) >= -0.001 && uv.getY(i) <= 1.001, `${kind} map place`);
    g.computeBoundingBox(); if (Kit.FRONTS[kind]) assert.ok(g.boundingBox.max.z < 2.2 && g.boundingBox.max.y < 5.2, `${kind} reaches out too far`);
  }
  console.log('street kit triangles near/far', JSON.stringify(tris)); for (const [k, [near, far]] of Object.entries(tris)) assert.ok(near < 2200 && far < near && far < 260, `${k} ${near} ${far}`);
  const wanted = Kit.KIT_MAPS.flatMap((n) => [Kit.kitFile(n, false), Kit.kitFile(n, true)]); assert.deepEqual(Object.keys(streetKit).sort(), wanted.sort());
  // The shader edits depend on three.js's own text.
  assert.ok(THREE.ShaderChunk.lights_fragment_begin.includes('pointLight = pointLights[ i ];') && THREE.ShaderChunk.normal_fragment_begin.includes('gl_FrontFacing ? 1.0 : - 1.0'));
});
test('She Devil street kit: only what the camera cannot see is left out', () => {
  const eye = { x: 0, z: 0, fx: 0, fz: 1, t: 0.6 }; assert.ok(Kit.inView(eye, 0, 50, 1) && Kit.inView(eye, 29, 50, 1) && Kit.inView(eye, -31, 50, 1) && Kit.inView(eye, 0, 900, 1)); assert.ok(!Kit.inView(eye, 0, -30, 6) && !Kit.inView(eye, 60, 50, 6) && !Kit.inView(eye, -60, 50, 6));
  // Whatever falls inside the picture is kept, also after the camera has moved 2 m and turned 2.8 degrees since the last look.
  for (let i = 0; i < 4000; i++) { const h = (n) => Kit.hash(i, n), a = h(1) * 6.283, t = 0.27 + h(2) * 0.9, r = 1 + h(3) * 8, e = { x: h(4) * 80, z: h(5) * 80, fx: Math.sin(a), fz: Math.cos(a), t }, b = a + (h(6) - 0.5) * 0.097, m = h(7) * 6.283, x0 = e.x + Math.cos(m) * 1.4, z0 = e.z + Math.sin(m) * 1.4, d = h(8) * 300, c = (h(9) * 2 - 1) * t * d; const q = h(10) * 6.283, x = x0 + Math.sin(b) * d + Math.cos(b) * c + Math.cos(q) * r * 0.99, z = z0 + Math.cos(b) * d - Math.sin(b) * c + Math.sin(q) * r * 0.99; assert.ok(Kit.inView(e, x, z, r), `${i}`); }
});
test('She Devil street kit: building a street never uses the game\'s random numbers', () => {
  const { m, L, H, blds } = kitStreets[1], real = Math.random, doc = globalThis.document; let used = 0; Math.random = () => { used++; return 0.5; };
  globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
  try {
    const light = { uniforms: { uLamp: { value: new THREE.Color(0, 0, 0) }, uStreet: { value: new THREE.Vector2(9, L) } } }, hemi = { intensity: 1 }, g = { add(o) { o.parent = g; this.kit = o; } }, pose = (s, d, out) => out.set(-d, 0, s), way = () => new THREE.Vector3(0, 0, 1), out = () => new THREE.Vector3(-1, 0, 0);
    const kit = Kit.createStreetKit({ light, hemi, low: true }); kit.build(g, { mission: m, H, L, blds, pose, tanAt: way, norAt: out }); assert.equal(kit.ready, false); assert.equal(g.kit.visible, false, 'nothing shows until the maps are here');
    for (let s = 0; s < 400; s += 40) kit.update(s, false); const shown = () => g.kit.children.filter((o) => !/front|fight/.test(o.name)).reduce((n, o) => n + o.count, 0), all = shown(); assert.ok(all > 0); kit.update(300, false); const a = shown(); kit.update(300, true); assert.ok(shown() < a, 'a fight clears the sidewalk in front of the camera');
    assert.equal(used, 0);
  } finally { Math.random = real; globalThis.document = doc; }
});
test('She Devil dusk and dawn: lamps fade with the light, nothing jumps, and the rain and snow are drawn small and soft', async () => {
  const { daylightAt, skyLook } = await import('./dist-casino/casino-floor/kc-sky.js'), rise = 7.4, set = 17.1; // skyLook and daylightAt are pure
  assert.equal(lampLevel(1), 0); assert.equal(lampLevel(0), 1); assert.equal(lampLevel(daylightAt(12, rise, set)), 0); assert.ok(lampLevel(daylightAt(set, rise, set)) > .3 && lampLevel(daylightAt(set, rise, set)) < .7, 'half up at sunset'); assert.equal(lampLevel(daylightAt(set + .3, rise, set)), 1); assert.ok(Math.abs(lampLevel(daylightAt(rise - .1, rise, set)) - lampLevel(daylightAt(set + .1, rise, set))) < 1e-9, 'dawn is dusk backwards');
  for (const kind of ['clear', 'partly', 'cloudy', 'rain', 'snow', 'storm', 'fog']) {
    const scene = new THREE.Scene(), theirs = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial()); scene.add(theirs);
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.3), hemi = new THREE.HemisphereLight(0xd8d0ff, 0x2a1a24, 1), street = createStreetLight({ scene, hemi }), air = createDaySky({ scene, sun, hemi, street, forced: true }), fog = new THREE.Color(), purple = new THREE.Color(0x3b0a4f), lie = { cover: { value: 0 } }; street.street(8.2, 300, true);
    const see = (hours) => { const daylight = daylightAt(hours, rise, set), look = skyLook(daylight, kind), level = lampLevel(daylight), state = { hours, daylight, kind, look, weather: null, ground: { cover: 0, wet: kind === 'rain' ? 1 : 0 } }; hemi.intensity = look.hemi; sun.intensity = 2.3 * look.sun; street.dusk(level, look); air.light(level, state); fog.setRGB(...look.sky); air.frame(fog, state, lie, 0, purple, 0);
      const S = street.uniforms, A = air.uniforms, dome = air.dome.visible ? 1 : 0; // the dome may only come or go while it is the plain sky's own colour
      return [S.uLamp.value.r / 230, S.uNight.value, S.uDay.value, S.uPaint.value, ...S.uBounce.value.toArray(), ...hemi.color.toArray(), ...hemi.groundColor.toArray(), hemi.intensity / 2.5, sun.intensity / 2.3 * sun.shadow.intensity, ...sun.color.toArray(), ...fog.toArray(), ...(dome ? [...A.uTop.value.toArray(), ...A.uHaze.value.toArray(), ...A.uDim.value.toArray()] : [...look.sky, ...look.sky, ...look.sky]), dome * A.uWarmth.value, ...(air.fall?.uniforms.uTint.value.toArray() || [])]; };
    for (const [from, to] of [[6.4, 8.4], [16.1, 18.1]]) { let was = see(from); for (let h = from; h < to; h += 20 / 3600) { const now = see(h); now.forEach((v, i) => assert.ok(Number.isFinite(v) && Math.abs(v - was[i]) < .03, `${kind} ${h.toFixed(3)} value ${i}: ${was[i]} to ${v}`)); was = now; } } // kc-sky.js looks at the clock every 20 seconds
    assert.equal(theirs.visible, false); assert.equal(!!air.fall?.mesh.visible, kind === 'rain' || kind === 'storm' || kind === 'snow'); assert.equal(street.uniforms.uWet.value, kind === 'rain' ? 1 : 0);
  }
  assert.match(readFileSync('axiom0-casino/floor/she-devil-sky.js', 'utf8'), /mix\(\.0045, \.011, uSnow\)/, 'a flake is at most about 8 px across on a 720-line screen');
});

/* She Devil's resolution on a slow device (bb-pace.js driving the AXIOM governor): looks only. */
import { createPace, PACE } from './dist-casino/casino-floor/bb-pace.js';
import { QualityGovernor, requestedTier } from './dist-casino/casino-floor/axiom-quality.js';
/** Plays `seconds` on a made-up device. cost(share, t): ms for one frame when `share` of the full resolution is drawn. */
function device(full, cost, seconds, playing = () => true) {
  const changes = [], pace = createPace({ QualityGovernor, full, apply: (r) => changes.push({ t: Math.round(t), share: +(r / full).toFixed(3) }) }); let t = 0;
  while (t < seconds * 1000) { const ms = cost(pace.ratio / full, t); t += ms; pace.frame(ms, playing(t)); }
  return { changes, pace, share: pace.ratio / full, turns: changes.filter((c, i) => i > 1 && Math.sign(c.share - changes[i - 1].share) !== Math.sign(changes[i - 1].share - changes[i - 2].share)).length };
}
const paced = (fixed, pixels, hz = 60) => (share) => Math.ceil((fixed + pixels * share * share) * hz / 1000 - 1e-9) * 1000 / hz; // a screen shows a frame only on its own beat
test('She Devil pace: a device that keeps up is never changed', () => {
  for (const hz of [120, 60, 48, 30]) assert.deepEqual(device(1.5, () => 1000 / hz, 300).changes, [], hz + ' frames a second');
  let n = 0; assert.deepEqual(device(1.5, () => (++n % 150 ? 16.7 : 220), 300).changes, [], 'a hitch now and then');
  assert.deepEqual(device(1.5, () => (++n % 4 ? 16.7 : 33.4), 300).changes, [], 'uneven frames');
});
test('She Devil pace: menus, loading and tab switches are not slowness', () => {
  assert.deepEqual(device(1.5, () => 90, 120, () => false).changes, [], 'cards and menus');
  assert.deepEqual(device(1.5, (s, t) => (t % 20000 < 1500 ? 120 : 16.7), 200, (t) => t % 20000 > 400).changes, [], 'a slow start to every mission');
  assert.deepEqual(device(1.5, (s, t) => (t % 9000 < 40 ? 60000 : 16.7), 2000).changes, [], 'tab switches');
  assert.deepEqual(device(1.5, (s, t) => (t % 9000 < 200 ? 480 : 16.7), 200).changes, [], 'half-second stalls');
});
test('She Devil pace: a slow device steps down gently, gets faster and stays put', () => {
  const r = device(1.5, (s) => 8 + 42 * s * s, 600), shares = r.changes.map((c) => c.share);
  assert.ok(shares.length >= 2 && shares.length <= 4, JSON.stringify(r.changes)); assert.ok(r.changes[0].t > 2500, 'not at once'); assert.ok(r.share >= PACE.floor && r.share < 1); assert.ok(8 + 42 * r.share ** 2 < 36.8);
  for (let i = 1; i < shares.length; i++) assert.ok(shares[i - 1] - shares[i] < 0.13, 'small steps'); assert.equal(r.pace.stopped, null);
  for (const [fixed, pixels] of [[8, 42], [12, 26], [5, 35], [15, 40], [20, 25], [10, 60]]) for (const cost of [paced(fixed, pixels), paced(fixed, pixels, 90), (s) => fixed + pixels * s * s]) {
    const d = device(1.5, cost, 1800); assert.ok(d.turns <= 2, `pumps: ${fixed}+${pixels} ${JSON.stringify(d.changes)}`); assert.ok(d.changes.every((c) => c.share >= PACE.floor - 1e-3)); assert.ok(d.changes.every((c) => c.t < 120000), 'settled within two minutes'); }
});
test('She Devil pace: full resolution returns when there is room, and when fewer pixels do not help', () => {
  const back = device(1.5, (s, t) => (t < 20000 ? 8 + 42 * s * s : 4 + 14 * s * s), 90); assert.ok(back.changes.length > 3); assert.equal(back.share, 1); assert.equal(back.turns, 1, 'down once, up once');
  const stuck = device(1.5, () => 55, 300); assert.equal(stuck.pace.stopped, 'no gain'); assert.equal(stuck.share, 1); assert.ok(stuck.changes.at(-1).t < 20000);
});
test('She Devil pace: high and ultra choices are kept, and the wiring only reads the game', () => {
  const kept = (v) => ({ getItem: (k) => (k === 'bb-quality' ? v : null) });
  assert.equal(requestedTier('?quality=high', kept('low')), 'high'); assert.equal(requestedTier('', kept('ultra')), 'ultra'); assert.equal(requestedTier('?quality=low', kept('high')), 'low'); assert.equal(requestedTier('', kept(null)), undefined);
  const game = readFileSync('dist-casino/casino-floor/she-devil.js', 'utf8'), src = readFileSync('dist-casino/casino-floor/bb-pace.js', 'utf8');
  assert.match(game, /if \(\['high', 'ultra'\]\.includes\(requestedTier\(\)\)\) return;/); assert.match(game, /pace\?\.frame\(raw \* 1000, run\.phase === 'play' \|\| run\.phase === 'fight'\);[^\n]*\n  renderer\.render\(scene, camera\);\n\}/, 'right before the frame is drawn'); assert.equal(game.match(/(?<![\w-])pace(\?\.| = )/g).length, 3, 'used nowhere else');
  assert.doesNotMatch(src, /Math\.random\(|performance\.|Date\.|setTimeout|document|window/); assert.ok(readFileSync('dist-casino/casino-floor/axiom-quality.js', 'utf8').length < 9000);
});
