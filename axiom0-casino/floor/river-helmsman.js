/**
 * RIVER RUN HELMSMEN — the person at your wheel, and Howard at his. Looks only: this reads what the boats have done and never changes it.
 * Each is one skinned mesh of 17 bones (baked by tools/characters/bake_helm.mjs). Nothing is played back. Every frame the body is balanced over two feet that
 * never leave their spots, then arms and legs are solved to reach: palms stay on the rim whatever the wheel and the body do.
 * Forward is +z, port (left) is +x, and steering left is positive, as in riverboat.js.
 */
import captainData from './river-captain.js';

/** The wheel in the boat's own metres (river-boat.js draws it here): hub, radius, and the slanted plane it turns in. lock: how far it turns at full rudder. */
export const WHEEL = Object.freeze({ y: 0.98, z: 0.84, r: 0.2, up: Object.freeze([0, 0.864, 0.503]), lock: 0.8 });
const GRIP = Object.freeze({ x: 0.036, y: -0.107, slope: -0.25 }); // where the rim runs through a closed hand, from the wrist: baked into the hands
const GLOW = 0.11; // how much light the dash gives
const SKY = 0.24; // how much moonlit sky falls on Howard's skin
const NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'foreArmL', 'handL', 'upperArmR', 'foreArmR', 'handR', 'upperLegL', 'lowerLegL', 'footL', 'upperLegR', 'lowerLegR', 'footR'];
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', foreArmL: 'upperArmL', handL: 'foreArmL', upperArmR: 'chest', foreArmR: 'upperArmR', handR: 'foreArmR', upperLegL: 'hips', lowerLegL: 'upperLegL', footL: 'lowerLegL', upperLegR: 'hips', lowerLegR: 'upperLegR', footR: 'lowerLegR' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Bytes to plain arrays. */
export function unpack(d) {
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, v = new DataView(bytes(d.v)), n = v.byteLength / 18, out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), skinIndex: new Uint8Array(n * 4), skinWeight: new Float32Array(n * 4), surf: new Float32Array(n * 2), index: new Uint16Array(bytes(d.i)) };
  for (let i = 0; i < n; i++) { const o = i * 18; for (let k = 0; k < 3; k++) { out.position[i * 3 + k] = v.getInt16(o + k * 2, true) / 12000; out.normal[i * 3 + k] = v.getInt8(o + 6 + k) / 127; out.color[i * 3 + k] = (v.getUint8(o + 9 + k) / 255) ** 2; out.skinIndex[i * 4 + k] = v.getUint8(o + 12 + k); } const a = v.getUint8(o + 15) / 255, b = Math.min(1 - a, v.getUint8(o + 16) / 255), s = v.getUint8(o + 17); out.skinWeight.set([a, b, 1 - a - b], i * 4); out.surf.set([(s & 127) / 127, s >> 7], i * 2); }
  return out;
}

/**
 * The dash screens light whoever stands behind them: one soft light worked out per vertex, no lamp added to the scene. By day it is lost in the sun. at: the screens, in the body's metres.
 * sky: for a coloured screen that would paint a whole face. Skin (whatever is not suit) then keeps only a thin edge of it, and a faint neutral light from above and ahead, as from a moonlit sky, shows the face.
 */
function dashLit(m, at, tint, sky = 0) {
  m.onBeforeCompile = (o) => {
    Object.assign(o.uniforms, { uDash: { value: at }, uTint: { value: tint }, uSky: { value: sky } });
    o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 surf; varying vec2 vSurf; varying float vDash; varying float vSky; uniform vec3 uDash;').replace('#include <project_vertex>', '#include <project_vertex>\n vSurf = surf; { vec3 q = uDash - transformed; float d = length(q); vec3 n = normalize(objectNormal); vDash = max(0.0, dot(n, q / d) * .8 + .2) / (.25 + d * d); vSky = .42 + .58 * max(0.0, dot(n, vec3(.38, .55, .74))); }');
    o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSurf; varying float vDash; varying float vSky; uniform vec3 uTint; uniform float uSky;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y * .55;').replace('#include <emissivemap_fragment>', `float bare = uSky > 0. ? 1. - vSurf.y : 0., edge = 1. - abs(dot(normal, normalize(vViewPosition)));
 totalEmissiveRadiance += vSurf.y * vec3(.0045, .0008, .0105) + vDash * uTint * (diffuseColor.rgb + .03) * mix(1., .02 + .3 * edge * edge * edge, bare) + bare * uSky * vSky * vec3(.62, .9, 1.2) * (diffuseColor.rgb + .012);`);
  }; m.customProgramCacheKey = () => 'river-helmsman'; return m;
}

/**
 * Howard's photo was lit by a warm lamp from one side; his head is lit by the river's sky. This takes the photo's own broad light and cast out and puts his skin's colour in, so that face and head are one skin.
 * Everything finer (eyes, glasses, brows, beard, mouth, creases) is his photo, untouched in shape. px: RGBA, changed in place; its alpha fades out inside the hairline, temples and jaw.
 */
export function evenFace(px, w, h, skin) {
  const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), n = w * h, wide = 17;
  const inside = (x, y) => { const v = (y - h * 0.5) / (h * 0.475), u = (x - w * 0.465) / (w * (v > 0 ? 0.375 - 0.055 * v * v : 0.375)); return Math.hypot(u, v); }, C = [0, 1, 2].map((k) => Float32Array.from({ length: n }, (_, i) => lin(px[i * 4 + k]))), W = Float32Array.from({ length: n }, (_, i) => { const l = C[0][i]; return inside(i % w, i / w | 0) < 1 ? clamp((l - 0.06) / 0.1, 0.02, 1) : 0; }); // the light is read from skin, hardly at all from brows, eyes and frames
  const blur = (a) => { for (let pass = 0; pass < 3; pass++) for (const [len, lines, step, jump] of [[w, h, 1, w], [h, w, w, 1]]) { const row = new Float32Array(len); for (let l = 0; l < lines; l++) { let sum = 0; const o = l * jump; for (let i = 0; i < len; i++) row[i] = a[o + i * step]; for (let i = -wide; i < len; i++) { if (i + wide < len) sum += row[i + wide]; if (i - wide - 1 >= 0) sum -= row[i - wide - 1]; if (i >= 0) a[o + i * step] = sum; } } for (let i = 0; i < n; i++) a[i] /= 2 * wide + 1; } return a; };
  const weight = blur(W.slice()), light = C.map((c) => blur(c.map((v, i) => v * W[i])));
  for (let i = 0; i < n; i++) { const r = inside(i % w, i / w | 0), e = clamp((1 - r) / 0.45), a = e * e * (3 - 2 * e); const q = C.map((c, k) => c[i] / Math.max(1e-4, light[k][i] / Math.max(1e-5, weight[i]))), l = q[0] * 0.4 + q[1] * 0.45 + q[2] * 0.15, soft = l < 1 ? l ** (0.62 + 0.38 * clamp((0.75 - r) / 0.3)) * 1.04 : l; /* shade counts for less towards the edge */ for (let k = 0; k < 3; k++) px[i * 4 + k] = srgb(clamp(skin[k] * soft * (0.7 + 0.3 * q[k] / Math.max(l, 1e-3)))); px[i * 4 + 3] = 255 * a; }
}

/** Adds plain geometry, each part to one bone; suit: with the cloth's glow. */
function join(d, parts) {
  const cat = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; }, out = { ...d };
  for (const { geometry: g, color, rough, bone = 4, suit = 0 } of parts) { const n = g.attributes.position.count, base = out.position.length / 3, fill = (v) => Float32Array.from({ length: n * v.length }, (_, i) => v[i % v.length]); out.position = cat(out.position, g.attributes.position.array); out.normal = cat(out.normal, g.attributes.normal.array); out.color = cat(out.color, fill([color.r, color.g, color.b])); out.skinIndex = cat(out.skinIndex, Uint8Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : bone)); out.skinWeight = cat(out.skinWeight, fill([1, 0, 0, 0])); out.surf = cat(out.surf, fill([rough, suit])); out.index = cat(out.index, Uint16Array.from(g.index.array, (i) => i + base)); }
  return out;
}

/**
 * data: baked body (unpacked). at: where the feet stand in the boat [x, y, z]. size: scale. floor: the sole's height, the wheel's heights are measured from it.
 * Returns { mesh, triangles, pose(), update(dt, t, state), reach() }.
 */
export function createHelmsman({ THREE, data, joints, at, size = 1, floor, name, seed = 1, stance = [0.15, -0.17], wheel = null, tint = 0x3fb4d8, sky = 0 }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), J = Object.fromEntries(NAMES.map((n) => [n, V(...joints[n])]));
  const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['skinWeight', 4], ['surf', 2]]) g.setAttribute(k, new THREE.BufferAttribute(data[k], n)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(data.skinIndex, 4)); g.setIndex(new THREE.BufferAttribute(data.index, 1));
  const glow = { at: new THREE.Vector3(0, floor + 1.2 - at[1], 1.03 - at[2]).divideScalar(size), tint: new THREE.Color(tint).multiplyScalar(GLOW) }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, side: THREE.DoubleSide /* folds at the elbows and the inside of the collar */ });
  dashLit(m, glow.at, glow.tint, sky);
  const bones = NAMES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }), B = Object.fromEntries(bones.map((b) => [b.name, b])), rel = {};
  for (const n of NAMES) { const p = PARENT[n]; rel[n] = J[n].clone(); if (p) { rel[n].sub(J[p]); B[p].add(B[n]); } B[n].position.copy(rel[n]); }
  const mesh = new THREE.SkinnedMesh(g, m); mesh.name = name; mesh.add(B.hips); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(...at); mesh.scale.setScalar(size);
  mesh.bind(new THREE.Skeleton(bones, NAMES.map((n) => new THREE.Matrix4().makeTranslation(-J[n].x, -J[n].y, -J[n].z))), new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(V(0, 0.95, 0.1), 1.25); mesh.boundingBox = new THREE.Box3(V(-0.8, -0.1, -0.7), V(0.8, 2, 0.9));
  // The river is hundreds of kilometres long, and a graphics card rounds such positions to several millimetres: enough to push a face through its own skin. So the bones are handed over measured from this body, not from the start of the river.
  { const sk = mesh.skeleton, inv = new THREE.Matrix4(), one = new THREE.Matrix4(); mesh.bindMode = 'detached'; mesh.bindMatrixInverse.identity(); sk.computeBoneTexture(); /* now, not at the first drawing: making it takes a random number, and those belong to the game while you play */ sk.update = () => { inv.copy(mesh.matrixWorld).invert(); bones.forEach((b, i) => one.multiplyMatrices(inv, b.matrixWorld).multiply(sk.boneInverses[i]).toArray(sk.boneMatrices, i * 16)); if (sk.boneTexture) sk.boneTexture.needsUpdate = true; }; }

  // the wheel, measured in this body's own metres
  const hub = V(0 - at[0], floor + WHEEL.y - at[1], WHEEL.z - at[2]).divideScalar(size), R = WHEEL.r / size, up = V(...WHEEL.up), toward = V(0, WHEEL.up[2], -WHEEL.up[1]); // toward: out of the wheel, to the driver
  const rim = (a, out) => out.set(Math.cos(a) * R, 0, 0).addScaledVector(up, Math.sin(a) * R).add(hub), basis = (x, y, z, q) => q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const HANDS = [1, -1].map((sx) => { const E = V(0, GRIP.slope, 1).normalize(), P = V(-sx, 0, 0), F = V().crossVectors(E, P).multiplyScalar(sx); return { sx, side: sx > 0 ? 'L' : 'R', hold: V(-sx * GRIP.x, GRIP.y, 0), back: basis(P, F, E.clone().multiplyScalar(sx), Q()).invert(), a0: sx > 0 ? 0.3 : Math.PI - 0.42 }; });
  const FEET = stance.map((x, i) => ({ side: i ? 'R' : 'L', at: V(x, J.footL.y, i ? -0.1 : 0.09), q: Q().setFromAxisAngle(V(0, 1, 0), Math.sign(x) * 0.24), pole: V(Math.sign(x) * 0.22, 0, 1) }));
  const SEG = { arm: J.upperArmL.distanceTo(J.foreArmL), fore: J.foreArmL.distanceTo(J.handL), thigh: J.upperLegL.distanceTo(J.lowerLegL), shin: J.lowerLegL.distanceTo(J.footL) };

  const S = { wheel: 0, steer: 0, push: 0, lean: 0, look: 0, tilt: 0, roll: 0, pitch: 0, fresh: true }, e = new THREE.Euler(), M = {}, W = {}; for (const n of ['hips', 'spine', 'chest']) M[n] = new THREE.Matrix4();
  const one = V(1, 1, 1), t0 = V(), t1 = V(), t2 = V(), d = V(), u = V(), f = V(), x = V(), y = V(), z = V(), goal = V(), K = V(), q0 = Q(), qa = Q(), qb = Q(), qc = Q(), qh = Q(), m0 = new THREE.Matrix4(), short = { L: 0, R: 0 };
  /** Two bones from A to goal, the middle joint towards pole. bend: +1 the lower bone folds forward (elbow), -1 back (knee). Leaves world turns in qa (upper) and qb (lower). */
  function solve(A, l1, l2, pole, bend) { d.copy(goal).sub(A); const far = d.length(), D = clamp(far, 0.05, (l1 + l2) * 0.998); d.divideScalar(far); const c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D); u.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); K.copy(A).addScaledVector(d, l1 * c).addScaledVector(u, l1 * Math.sqrt(Math.max(0, 1 - c * c)));
    u.copy(K).sub(A).normalize(); f.copy(A).addScaledVector(d, D).sub(K).normalize(); x.crossVectors(f, u).normalize().multiplyScalar(bend); const set = (dir, q) => { y.copy(dir).negate(); z.crossVectors(x, y); basis(x, y, z, q); }; set(u, qa); set(f, qb); return far - D; }
  const turn = (n, rx, ry, rz) => B[n].quaternion.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
  function pose(t, calm, fast, bob) {
    const still = calm ? 0 : 1, breath = Math.sin(t * 1.75 + seed) * (calm ? 0.35 : 1), idle = still * (Math.sin(t * 0.47 + seed * 2) * 0.7 + Math.sin(t * 0.29 + seed) * 0.3), over = S.lean;
    B.hips.position.set(over * 0.05 + idle * 0.014, J.hips.y - 0.045 - 0.03 * fast - bob - Math.abs(S.push) * 0.012, -0.045 - S.push * 0.03); turn('hips', 0.05 + S.push * 0.03, S.steer * 0.07 - 0.05, -S.roll * 0.35 + idle * 0.012);
    turn('spine', 0.07 + 0.05 * fast + S.pitch * 0.5 + S.push * 0.07, S.steer * 0.05, -over * 0.07 - S.roll * 0.3 - idle * 0.02); turn('chest', 0.07 + 0.03 * fast + S.pitch * 0.3 + S.push * 0.06 - breath * 0.016, S.steer * 0.08 + S.look * 0.1, -over * 0.05 - S.roll * 0.2);
    turn('neck', -0.09 - 0.03 * fast - S.push * 0.05 + breath * 0.006 + S.tilt * 0.4, S.look * 0.34, over * 0.03); turn('head', -0.08 - 0.04 * fast - S.push * 0.06 + S.tilt * 0.6, S.look * 0.52, over * 0.05 + S.look * 0.03);
    M.hips.compose(B.hips.position, B.hips.quaternion, one); M.spine.multiplyMatrices(M.hips, m0.compose(rel.spine, B.spine.quaternion, one)); M.chest.multiplyMatrices(M.spine, m0.compose(rel.chest, B.chest.quaternion, one)); qc.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).invert();
    for (const h of HANDS) { const a = h.a0 - S.wheel, s = h.side, A = B['upperArm' + s].position.copy(rel['upperArm' + s]); A.y += breath * 0.0035; // shoulders ride on the breath
      rim(a, goal); t1.set(-Math.sin(a), 0, 0).addScaledVector(up, Math.cos(a)).multiplyScalar(h.sx).normalize(); t0.set(-Math.cos(a), 0, 0).addScaledVector(up, -Math.sin(a)).multiplyScalar(0.98).addScaledVector(toward, 0.2).normalize(); t0.addScaledVector(t1, -t0.dot(t1)).normalize(); t2.crossVectors(t1, t0).multiplyScalar(h.sx); // thumb along the rim, palm to the hub, fingers over and away
      basis(t0, t2, t1.multiplyScalar(h.sx), qh).multiply(h.back); goal.addScaledVector(t0.copy(h.hold).applyQuaternion(qh), -1);
      d.copy(A).applyMatrix4(M.chest).sub(goal).negate(); const need = d.length() - (SEG.arm + SEG.fore) * 0.992; if (need > 0) A.add(d.setLength(Math.min(need, 0.04)).applyQuaternion(qc)); // at full lock the shoulder comes forward with the arm
      short[s] = solve(A.clone().applyMatrix4(M.chest), SEG.arm, SEG.fore, t0.set(h.sx * 0.62, -1, -0.3), 1);
      q0.copy(qb).invert().multiply(qh); const tw = 2 * Math.atan2(q0.y, q0.w), w = Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.55; qb.multiply(q0.setFromAxisAngle(t0.set(0, 1, 0), w)); // half the wrist's twist happens along the forearm, as it does in life
      B['upperArm' + s].quaternion.copy(qc).multiply(qa); B['foreArm' + s].quaternion.copy(qa.invert()).multiply(qb); B['hand' + s].quaternion.copy(qb.invert()).multiply(qh); }
    qc.copy(B.hips.quaternion).invert(); for (const l of FEET) { const s = l.side; goal.copy(l.at); solve(t0.copy(rel['upperLeg' + s]).applyMatrix4(M.hips), SEG.thigh, SEG.shin, l.pole, -1); B['upperLeg' + s].quaternion.copy(qc).multiply(qa); B['lowerLeg' + s].quaternion.copy(qa.invert()).multiply(qb); B['foot' + s].quaternion.copy(qb.invert()).multiply(l.q); }
    if (wheel) wheel.rotation.z = -S.wheel;
  }
  const api = { mesh, bones: B, triangles: data.index.length / 3, state: S, short, tint: glow.tint,
    /** How far each palm is from the rim, and each ankle from its spot, in this body's metres. For tests. */
    error() { mesh.updateMatrixWorld(true); const inv = mesh.matrixWorld.clone().invert(), w = (n, o) => o.clone().applyMatrix4(B[n].matrixWorld).applyMatrix4(inv); return { hands: HANDS.map((h) => w('hand' + h.side, h.hold).distanceTo(rim(h.a0 - S.wheel, V()))), feet: FEET.map((l) => w('foot' + l.side, V()).distanceTo(l.at)) }; },
    /** steer -1..1, v m/s, push: how hard the boat is gaining (+) or losing (-) speed -1..1, roll and pitch of the boat, look: where the eyes want to be, radians to port. calm: reduced motion. */
    update(dt, t, { steer = 0, v = 0, push = 0, roll = 0, pitch = 0, look = 0, calm = false }) {
      const k = S.fresh ? 1 : 1 - Math.exp(-clamp(dt, 0, 0.1) * 7), k2 = S.fresh ? 1 : 1 - Math.exp(-clamp(dt, 0, 0.1) * 3.2), fast = clamp(Math.abs(v) / 26), to = (n, w, q) => { S[n] += (w - S[n]) * q; }; S.fresh = false;
      // a glance now and then: a bank, the screens on the dash, back to the water ahead
      const beat = t / 3.4 + seed * 3.7, n = Math.floor(beat), r = hash(n + seed * 31), g = calm || beat - n > 0.55 ? 0 : r < 0.2 ? 0.75 : r < 0.4 ? -0.75 : 0, down = !calm && beat - n < 0.35 && r > 0.8 ? 0.34 : 0;
      to('wheel', clamp(steer, -1, 1) * WHEEL.lock, k); to('steer', clamp(steer, -1, 1), k2); to('lean', clamp(steer, -1, 1) * (0.25 + 0.75 * fast) * (calm ? 0.4 : 1), k2); to('push', clamp(push, -1, 1) * (calm ? 0.3 : 1), k2); to('roll', roll, k); to('pitch', pitch, k); { const most = clamp(dt, 0, 0.1) * 2.4, w = (clamp(look + steer * 0.3 + g * (1 - Math.abs(steer)), -1.05, 1.05) - S.look) * k2; S.look += clamp(w, -most, most); } /* a head never whips round */ to('tilt', down, k2);
      pose(t, calm, fast, calm ? 0 : fast * (Math.sin(t * 6.1 + seed) * 0.6 + Math.sin(t * 9.7) * 0.4) * 0.009);
    } };
  pose(0, true, 0, 0); return api;
}

/** Your captain. */
export const createCaptain = ({ THREE, floor, wheel }) => createHelmsman({ THREE, data: unpack(captainData), joints: captainData.joints, at: [0, floor, 0.42], floor, wheel, name: 'river-captain', seed: 1 });

/**
 * Howard. His head is his own, taken as it is from the character the other games use (truth-ave-humans.js buildHoward: face, glasses, mole on the right side of his face);
 * only the photo's dark background is trimmed off. His ring, aura and light stay behind: they would cut through the console, and his boat has its lantern.
 * Resolves only when his face has loaded; if anything is missing the helm stays empty.
 */
export async function createHoward({ THREE, floor, wheel, scale }) {
  const photo = new Image(); photo.src = '/media/dealer-howard.jpg'; const [{ buildHoward }, { default: body }] = await Promise.all([import('./truth-ave-humans.js'), import('./river-howard.js'), photo.decode()]);
  const his = buildHoward(), rig = his.userData.rig, k = 0.93 / rig.s * (1.8 / 1.78), J = body.joints, fit = new THREE.Matrix4().makeTranslation(0, J.head[1] + 0.045, J.head[2] - 0.008).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(0, -0.1 * rig.s, 0)), parts = []; let face = null;
  for (const o of rig.head.children) { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix).applyMatrix4(fit); if (o.material.map) face = new THREE.Mesh(g, o.material); else parts.push({ geometry: g, color: o.material.color, rough: 0.5 }); }
  { const o = rig.neck.children.find((c) => c.isMesh), g = o.geometry.clone(); g.computeBoundingBox(); const b = g.boundingBox, tall = b.max.y - b.min.y; g.translate(0, -b.min.y, 0).scale(0.063 / b.max.x, 0.2 / tall, 0.063 / b.max.x).rotateX(0.16).translate(0, J.neck[1] - 0.12, J.head[2] - 0.038); parts.push({ geometry: g, color: o.material.color, rough: 0.5 }); } // his own neck, fitted between the collar and the chin
  { const g = new THREE.LatheGeometry([[0.112, -0.05], [0.108, 0.0], [0.098, 0.05], [0.0865, 0.095], [0.081, 0.13], [0.0795, 0.158], [0.075, 0.164], [0.06, 0.156]].map((q) => new THREE.Vector2(...q)), 26); g.scale(1, 1, 1.04).rotateX(0.16).translate(0, J.neck[1] - 0.12, J.head[2] - 0.037); parts.push({ geometry: g, color: new THREE.Color(0x0b0b10), rough: 0.6, bone: 3 }); } // a plain dark roll-neck, round that neck, closes the collar of his jacket
  if (!face || !parts.length) throw Error('no Howard');
  // the same crop as his own model, evened to the colour of his own head
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d', { willReadFrequently: true }), skin = parts[0].color; x.drawImage(photo, 78, 40, 164, 210, 0, 0, 256, 320); const pic = x.getImageData(0, 0, 256, 320); evenFace(pic.data, 256, 320, [skin.r, skin.g, skin.b]); x.putImageData(pic, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; face.material = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5, envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const size = 1.9 / 1.8 / scale, step = 0.1; // his own height, though his boat is drawn 1.25 times life size: he stands on a step
  const man = createHelmsman({ THREE, data: join(unpack(body), parts), joints: J, at: [0, floor + step, 0.47], size, floor, wheel, name: 'river-howard', seed: 2.3, tint: 0xff5a48, sky: SKY });
  dashLit(face.material, new THREE.Vector3(0, WHEEL.y + 0.22 - step, 0.56).divideScalar(size).sub(new THREE.Vector3(...J.head)), man.tint, SKY); face.geometry.setAttribute('surf', new THREE.BufferAttribute(Float32Array.from({ length: face.geometry.attributes.position.count * 2 }, (_, i) => i % 2 ? 0 : 0.5), 2)); face.material.customProgramCacheKey = () => 'river-howard-face';
  face.name = 'river-howard-face'; face.geometry.translate(-J.head[0], -J.head[1], -J.head[2]); man.bones.head.add(face); man.triangles += face.geometry.index.count / 3; return man;
}
