/** The people in Judge Howard's court when the graphics are turned up: the same bodies as the other games, sat down and dressed for court. Howard has his own face and his mole. */
import * as THREE from './three.module.js';
import { buildHuman, buildHoward, animateHuman } from './truth-ave-humans.js';
const cloth = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
function pose(p) {
  const r = p.rig, sway = Math.sin(p.t * 0.9 + p.k) * 0.012; animateHuman(p.root, p.dt, 0);
  if (p.seated) { r.hips.position.y = p.seat + 0.11; for (const L of r.legs) { L.hip.rotation.x = -1.42; L.knee.rotation.x = 1.38; L.ankle.rotation.x = 0; L.hip.rotation.z = L.side * 0.06; } }
  const talk = p.talk, g = Math.sin(p.t * 2.3) * talk;
  r.arms.forEach((A, i) => { const rest = p.seated ? [-0.62, -1.0] : [-0.08, -0.32]; A.sh.rotation.x = rest[0] - (i ? 0.28 : 0.1) * talk + g * (i ? 0.1 : 0.03); A.sh.rotation.z = A.side * (p.seated ? 0.1 : 0.07); A.elbow.rotation.x = rest[1] - (i ? 0.55 : 0.1) * talk + g * 0.12; });
  r.neck.rotation.x = 0.03 + Math.sin(p.t * 2.7) * 0.035 * talk; r.neck.rotation.y = p.look + sway + Math.sin(p.t * 1.3) * 0.06 * talk; if (r.jaw) r.jaw.rotation.x = talk * 0.09 * Math.abs(Math.sin(p.t * 9.5) * Math.sin(p.t * 3.1));
}
/** A judge's robe over Howard's suit: shoulders, body and sleeves, white collar. */
function robe(root) {
  root.userData.rig.head.scale.setScalar(1.24); for (const A of root.userData.rig.arms) A.sh.position.x *= 0.8; root.userData.rig.neck.position.y -= 0.05 * root.userData.rig.s; // his collar comes up to his jaw
  const r = root.userData.rig, s = r.s, black = cloth(0x0c0c10, 0.72), add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const body = add(r.chestJ, new THREE.CylinderGeometry(0.2 * s, 0.36 * s, 0.8 * s, 28, 1, true), black, 0, -0.08 * s, 0.02 * s); body.scale.z = 0.8;
  const yoke = add(r.chestJ, new THREE.SphereGeometry(0.29 * s, 28, 18), black, 0, 0.14 * s, 0); yoke.scale.set(1.02, 0.74, 0.72);
  for (const A of r.arms) { add(A.sh, new THREE.CylinderGeometry(0.09 * s, 0.105 * s, 0.32 * s, 14, 1, true), black, 0, -0.14 * s, 0); add(A.elbow, new THREE.CylinderGeometry(0.1 * s, 0.15 * s, 0.24 * s, 14, 1, true), black, 0, -0.1 * s, 0); add(A.sh, new THREE.SphereGeometry(0.1 * s, 14, 10), black, 0, 0, 0); }
  for (const x of [-1, 1]) { const c = add(r.chestJ, new THREE.BoxGeometry(0.055 * s, 0.075 * s, 0.012 * s), cloth(0xf4f1ea), x * 0.034 * s, 0.305 * s, 0.13 * s); c.rotation.set(-0.75, 0, x * 0.35); }
}
const SUIT = (jacket, skin, extra = {}) => ({ jacket, top: 0xe9e6dd, legs: jacket, shoes: 0x120f0e, skin, hair: 0x15100d, height: 1.78, build: 'lean', phoneBody: true, ...extra });
const CAST = {
  witness: [SUIT(0x6b5a48, 0x9a6b4c, { height: 1.72, legs: 0x2b2d33 }), 0], prosecution: [SUIT(0x1c2740, 0x8a5a3c, { height: 1.8 }), 0], defense: [SUIT(0x3a3f47, 0xb98a63, { height: 1.7 }), 0],
  defendant: [SUIT(0x55616e, 0x6b4430, { top: 0xdfe3e6, legs: 0x23262c, height: 1.79 }), 0.46], bailiff: [SUIT(0x2c3138, 0x5a3727, { height: 1.88, build: 'strong', top: 0x2c3138 }), 0],
};
const JURY = [0x5b4a3a, 0x31404f, 0x6b5f50, 0x2f4a41, 0x74505a, 0x46505a, 0x7a6a35, 0x3a2f4a, 0x8a8378, 0x274a5b, 0x5a2f2a, 0x4a4a4a], SKIN = [0x3b2417, 0x64402a, 0xb98a63, 0x7d5236, 0xd3a681, 0x4d2f1f, 0x9a6b48, 0xe6c0a0, 0x5a3727, 0xc39470, 0x6b4430, 0x8a5a3c], HAIR = [0x15100d, 0x241812, 0x6b5a48, 0x120d0a, 0x9a9a98, 0x3b2a1a];
/**
 * actors: the plain figures by role, hidden once these are in. spots: { bailiff, jurors: [[x, y, z, turn]], public: [...] }. full: false on a phone, where the one body small enough to send is dressed for every part; bodies for the jury and the public too (not on a phone).
 * Returns { update(dt, t, speaker), people }.
 */
export function seatCourt(scene, actors, { bailiff, jurors, gallery = [], full = false }) {
  const people = [], put = (role, root, x, y, z, ry, seat) => { root.position.set(x, y, z); root.rotation.y = ry; root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(root); const p = { role, root, rig: root.userData.rig, seated: seat > 0, seat, talk: 0, look: 0, t: people.length * 3.1, k: people.length, dt: 0 }; people.push(p); return p; };
  const J = actors.judge; J.visible = false; const h = buildHoward(), hw = h.userData.howard; h.remove(hw.halo, hw.aura, hw.glow); hw.suit.color.set(0x0c0c10); hw.suit.emissiveIntensity = 0; hw.suit.metalness = 0; hw.suit.roughness = 0.8; for (const c of [...h.userData.rig.chestJ.children]) if (c.material?.isMeshBasicMaterial) c.removeFromParent();
  h.traverse((o) => { if (o.material?.color?.getHex() === 0x7a4a30) { o.material = o.material.clone(); o.material.color.set(0x55311d); o.material.roughness = 0.62; } }); robe(h); put('judge', h, J.position.x, J.position.y + 0.1, J.position.z + 0.1, 0, 0.92); h.name = 'JUDGE_HOWARD';
  for (const [role, [look, seat]] of Object.entries(CAST)) { const a = actors[role], [x, y, z, ry] = a ? [a.position.x, a.position.y, a.position.z, a.rotation.y] : bailiff; if (a) a.visible = false; const q = put(role, buildHuman(full ? look : { ...look, name: 'MARCUS ' + role }), x, y, z, ry, seat); if (role === 'bailiff') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.01, 7), new THREE.MeshStandardMaterial({ color: 0xd2a93a, metalness: 0.8, roughness: 0.3 })); b.rotation.x = Math.PI / 2; b.position.set(0.085, 0.2, 0.17); q.rig.chestJ.add(b); } }
  if (full) {
    const someone = (i) => buildHuman(SUIT(JURY[i % 12], SKIN[(i * 5) % 12], { height: 1.62 + ((i * 7) % 10) * 0.025, hair: HAIR[i % 6], legs: 0x2a2d33, top: JURY[(i + 5) % 12] }));
    jurors.forEach(([x, y, z, ry], i) => put(i ? 'juror' : 'jury', someone(i), x, y, z, ry, 0.47)); gallery.forEach(([x, y, z, ry], i) => put('public', someone(i + 12), x, y, z, ry, 0.6));
  }
  return { people, update(dt, t, speaker) { for (const p of people) { p.dt = dt; p.t += dt; const on = p.role === speaker ? 1 : 0; p.talk += (on - p.talk) * Math.min(1, dt * 6); pose(p); } } };
}
