/**
 * Hand shapes for the skinned bodies (human_*.glb.gz): a fist and a grip, worked out from the mesh's own fingers when a game asks.
 * The files have no finger bones. giveHands() finds each finger in the mesh, bends it at its three joints, and keeps the result
 * as morph targets on a copy that shares the original's vertex data. Nothing to download, and other games keep the plain bodies.
 *   const hands = giveHands(human); hands?.set(1, { fist: 1 });   // 0 = right, 1 = left; no shape at all is the relaxed rest pose
 */
import * as THREE from '../three.module.js';

const V = THREE.Vector3, Q = THREE.Quaternion, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const SHAPES = ['fistR', 'gripR', 'fistL', 'gripL'];
/** Extra bend at the knuckle, middle and end joint, in radians, on top of the relaxed curl; swing = how far the thumb folds over. */
const BEND = { fist: { finger: [1.12, 1.35, 0.7], thumb: 1 }, grip: { finger: [0.62, 0.95, 0.5], thumb: 0.8 } };
/** The four fingers across the hand, metres from the wrist (+z towards the thumb): where one ends and the next begins, and the height of its knuckle. */
const FINGERS = [{ to: -0.0275, knuckle: -0.08 }, { to: -0.002, knuckle: -0.088 }, { to: 0.0275, knuckle: -0.092 }, { to: 1, knuckle: -0.09 }];
const made = new WeakMap(), bare = new WeakMap(); // one copy per body part, with and without a jacket over it

const weight = (geo, i, bones) => { let w = 0; for (let c = 0; c < 4; c++) if (bones.has(geo.attributes.skinIndex.getComponent(i, c))) w += geo.attributes.skinWeight.getComponent(i, c); return w; };

/** Moves one point p and its normal n for one shape. Works on the left hand; the right is mirrored by the caller. */
function shaper(points) {
  const thumb = (p) => p.z > 0.0605 && p.y < -0.078, rows = FINGERS.map(() => []); // the thumb is clear of the palm below this height
  for (const p of points) if (p.y < -0.105 && !thumb(p)) rows[FINGERS.findIndex((f) => p.z < f.to)].push(p);
  if (rows.some((r) => r.length < 3)) return null; // not a hand this was made for
  const mean = (r) => r.reduce((a, p) => a.add(p), new V()).divideScalar(r.length), fingers = rows.map((r, k) => {
    const low = Math.min(...r.map((p) => p.y)), tip = mean(r.filter((p) => p.y < low + 0.012)), root = new V(-0.012, FINGERS[k].knuckle, mean(r).z), long = tip.clone().sub(root);
    const joint = (t, out) => root.clone().addScaledVector(long, t).add(new V(out, 0, 0)); // the relaxed finger bows away from the palm
    const at = [root, joint(0.46, 0.012), joint(0.76, 0.007)], ends = [at[1], at[2], tip]; return { at, dir: at.map((a, i) => ends[i].clone().sub(a).normalize()) };
  });
  const base = new V(-0.018, -0.034, 0.04), end = mean(points.filter(thumb)), along = end.clone().sub(base), reach = along.length(), way = along.clone().normalize(), q = new Q(), d = new V(), fold = new Q().setFromUnitVectors(way, new V(-0.042, -0.055, 0.004).normalize()), wrap = new Q().setFromUnitVectors(way, new V(-0.02, -0.03, -0.06).normalize()), knuckle = base.clone().addScaledVector(along, 0.6), q2 = new Q(), axis = new V(0, 0, 1);
  return (p, n, shape) => {
    d.copy(p).sub(base); const t = d.dot(way) / reach, off = d.addScaledVector(way, -t * reach).length(), isThumb = smooth(0.034, 0.024, off) * smooth(0.12, 0.55, t);
    if (isThumb > 0 && (thumb(p) || p.y > -0.088)) { const k = isThumb * shape.thumb, e = smooth(0.5, 0.7, t); q.identity().slerp(fold, k); q2.identity().slerp(wrap, k); d.copy(knuckle).sub(base).applyQuaternion(q).add(base); // two joints: the root swings in, the end lies across the fingers
      if (e > 0) { const a = p.clone().sub(base).applyQuaternion(q).add(base), b = p.clone().sub(knuckle).applyQuaternion(q2).add(d); p.copy(a.lerp(b, e)); n.applyQuaternion(q.slerp(q2, e)); } else { p.sub(base).applyQuaternion(q).add(base); n.applyQuaternion(q); } return; }
    if (p.y > -0.06) return; const f = fingers[FINGERS.findIndex((k) => p.z < k.to)];
    for (let j = 2; j >= 0; j--) { const r = j ? 0.006 : 0.012, k = smooth(-r, r, d.copy(p).sub(f.at[j]).dot(f.dir[j])); if (k > 0) { q.setFromAxisAngle(axis, -shape.finger[j] * k); p.sub(f.at[j]).applyQuaternion(q).add(f.at[j]); n.applyQuaternion(q); } }
  };
}

/**
 * Under a jacket the skin and the shirt lie so close to it that they break through when an arm comes up.
 * This leaves out what the jacket's shoulders cover anyway: outside the open collar, from the chest to the top of the shoulder.
 */
function uncovered(mesh) {
  const pos = mesh.geometry.attributes.position, from = mesh.geometry.index.array, keep = [], hid = (i) => Math.abs(pos.getX(i)) > 0.078 && pos.getY(i) > 1.2 && pos.getY(i) < 1.57;
  for (let t = 0; t < from.length; t += 3) if (!hid(from[t]) && !hid(from[t + 1]) && !hid(from[t + 2])) keep.push(from[t], from[t + 1], from[t + 2]);
  return keep;
}
/** A mesh's geometry with the same vertex data (shared, not copied), to be changed freely. */
const sharing = (geo) => { const out = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) out.setAttribute(k, a); out.boundingSphere = geo.boundingSphere; return out; };
/** The shirt worn under a jacket. */
function shirt(mesh) { const geo = mesh.geometry; if (!made.has(geo)) { const out = sharing(geo); out.setIndex(uncovered(mesh)); made.set(geo, out); } return made.get(geo); }

/** The body's skin with the hand shapes added. */
function withHands(mesh) {
  const kept = mesh.userData.covered ? made : bare; if (kept.has(mesh.geometry)) return kept.get(mesh.geometry);
  const geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, bind = mesh.skeleton.boneInverses, count = pos.count, out = sharing(geo); let ok = true;
  const P = SHAPES.map(() => new Float32Array(count * 3)), N = SHAPES.map(() => new Float32Array(count * 3));
  for (const [s, side] of [['R', -1], ['L', 1]]) {
    const at = mesh.userData.handBones[s], size = new V().setFromMatrixScale(bind[at]).x, wrist = new V().setFromMatrixPosition(bind[at]).multiplyScalar(-1 / size), own = new Set([at]), list = [], points = [];
    for (let i = 0; i < count; i++) if (weight(geo, i, own) > 0.5) { const p = new V().fromBufferAttribute(pos, i).sub(wrist); p.x *= side; list.push(i); points.push(p); }
    const move = shaper(points); if (!move) { ok = false; break; }
    for (const name of ['fist', 'grip']) { const k = SHAPES.indexOf(name + s), p = new V(), n = new V(), m = new V(); list.forEach((i, j) => { p.copy(points[j]); n.fromBufferAttribute(nor, i); n.x *= side; m.copy(n); move(p, n, BEND[name]); p.sub(points[j]); n.sub(m); P[k].set([p.x * side, p.y, p.z], i * 3); N[k].set([n.x * side, n.y, n.z], i * 3); }); }
  }
  if (!ok) { kept.set(geo, null); return null; }
  // shapes the body already has (blink and smile on the large bodies) keep their places; the hands come after them
  const was = geo.morphAttributes.position || [], wasN = geo.morphAttributes.normal, none = was.length && !wasN ? new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3) : null; if (was.length && !geo.morphTargetsRelative) { kept.set(geo, null); return null; }
  out.morphTargetsRelative = true; out.morphAttributes.position = [...was, ...P.map((a) => new THREE.Float32BufferAttribute(a, 3))]; out.morphAttributes.normal = [...(wasN || was.map(() => none)), ...N.map((a) => new THREE.Float32BufferAttribute(a, 3))];
  out.setIndex(mesh.userData.covered ? uncovered(mesh) : geo.index); kept.set(geo, out); return out;
}

/** Call once the skinned body is on (human.userData.humanReady gave true). Returns null, and changes nothing, on any other figure. */
export function giveHands(human) {
  const rig = human.userData.rig; if (!rig?.hands) return null; if (rig.shapes) return rig.shapes;
  const skins = [], shirts = []; let jacket = false; human.traverse((o) => { const part = o.isSkinnedMesh && /_(skin|top|jacket)_\d$/.exec(o.name)?.[1]; if (part === 'skin') skins.push(o); else if (part === 'top') shirts.push(o); else if (part) jacket = true; }); if (!skins.length) return null;
  const [R, L] = rig.hands; for (const m of skins) { m.userData.handBones = { R: m.skeleton.bones.indexOf(R), L: m.skeleton.bones.indexOf(L) }; m.userData.covered = jacket; }
  const next = skins.map(withHands); if (next.some((g) => !g)) return null;
  if (jacket) for (const m of shirts) m.geometry = shirt(m);
  const parts = skins.map((m, i) => { const own = m.morphTargetInfluences || [], first = own.length; m.geometry = next[i]; m.morphTargetInfluences = [...own, 0, 0, 0, 0]; m.morphTargetDictionary = { ...m.morphTargetDictionary, ...Object.fromEntries(SHAPES.map((n, k) => [n, first + k])) }; return { list: m.morphTargetInfluences, first }; });
  if (rig.face && parts[skins.indexOf(rig.face)]?.first === 0) rig.face = null; // blinking writes to a face's first two shapes: this one has none, and its first shapes are now hands
  return (rig.shapes = { set(hand, { fist = 0, grip = 0 } = {}) { for (const { list, first } of parts) { list[first + hand * 2] = fist; list[first + hand * 2 + 1] = grip; } } });
}
