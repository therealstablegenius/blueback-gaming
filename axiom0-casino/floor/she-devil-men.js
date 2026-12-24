/* SHE DEVIL — how the man you play and the two brothers look while they run, ride, stand and fight.
 *
 * Looks only. Everything here reads the game's own numbers (place, speed, move timers, health) and poses joints. It never
 * writes them back, never calls Math.random, and every part falls back to the original motion if a file does not load. */
import * as THREE from './three.module.js';
import { animateHuman } from './truth-ave-humans.js';

const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const near = (rate, dt) => 1 - Math.exp(-rate * dt);

/* ---------------- grounding and night light ---------------- */
let spot = null;
/** A soft dark patch where a body stands. One small quad; the figures cast no other shadow. */
function contact(w, l) {
  if (!spot) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(0.45, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); spot = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.name = 'contact-shadow'; return m;
}
const edge = { value: new THREE.Color(0) };
/** Street light catching the outline of a body, so a dark figure does not melt into a dark road. Off by day. */
export function nightEdge(night) { edge.value.setHex(night ? 0x8d8797 : 0).multiplyScalar(0.5); }
function catchLight(root) {
  const seen = new Set();
  root.traverse((o) => { if (!o.isSkinnedMesh || seen.has(o.material)) return; const m = o.material, was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || ''; seen.add(m);
    m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uEdge = edge; sh.fragmentShader = 'uniform vec3 uEdge;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '  outgoingLight += uEdge * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.0) * (.34 + diffuseColor.rgb * .8);\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => key + '-edge'; });
}
let handKit = null;
/** Night outline, and hands that can close (kc3d/human-hands.js). If that file does not load he keeps the plain hands. */
const dress = (mesh) => { mesh.userData.humanReady?.then(async (ok) => { if (!ok) return; catchLight(mesh); (await (handKit ||= import('./kc3d/human-hands.js'))).giveHands(mesh); }).catch((e) => console.warn('Hand shapes unavailable; plain hands kept.', e?.message || e)); };

/* ---------------- on foot ---------------- */
let kit = null;
const loadKit = () => (kit ||= import('./kc3d/human-motion.js').then(async (m) => ({ ...m, motion: await m.loadMotion() })));
/** The captured walk and run with planted feet (kc3d/human-motion.js), once the body and the motion file are here. */
export function createRunner(mesh) {
  let motion = null; dress(mesh); const shade = contact(0.95, 1.15); shade.position.y = 0.02; mesh.add(shade);
  mesh.userData.humanReady?.then(async (ok) => { if (!ok) return; const k = await loadKit(); motion = k.createMotion({ mesh, motion: k.motion, ground: () => mesh.position.y }); }).catch((e) => console.warn('Body motion unavailable; original motion kept.', e?.message || e));
  return { get planted() { return !!motion?.live; }, get motion() { return motion; },
    update(dt, v, stress) {
      if (!motion || v < -0.05) { motion?.rest(); animateHuman(mesh, dt, Math.abs(v), stress); return; } // stepping backwards keeps the original motion
      if (!motion.live) animateHuman(mesh, 0, 0, 0);
      const r = mesh.userData.rig; r.breath += dt * (1.2 + stress * 2.4 + v / 6); motion.update(dt); r.chestJ.scale.setScalar(1 + Math.sin(r.breath) * (0.01 + stress * 0.014));
    } };
}

/* ---------------- the fight ---------------- */
const _k = new V(), _a = new V(), _d = new V(), _f = new V(), _x = new V(), _y = new V(), _z = new V(), _m = new THREE.Matrix4(), _qa = new Q(), _qb = new Q();
const basis = (dir, x, out) => { _y.copy(dir).negate(); _z.crossVectors(x, _y).normalize(); return out.setFromRotationMatrix(_m.makeBasis(x, _y, _z)); };
/** Two-bone reach: puts the end of a limb at `to` with its middle joint towards `pole`. sign: 1 knees, -1 elbows (they fold the other way). Returns the lower bone's turn. */
function reach(root, mid, l1, l2, from, parent, to, pole, sign, out) {
  _d.subVectors(to, from); const D = clamp(_d.length(), Math.abs(l1 - l2) + 0.04, (l1 + l2) * 0.997); _d.normalize();
  _f.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  const cos = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); _k.copy(_d).multiplyScalar(cos).addScaledVector(_f, Math.sqrt(1 - cos * cos)); _x.crossVectors(_f, _d).normalize().multiplyScalar(sign);
  basis(_k, _x, _qa); _a.copy(_d).multiplyScalar(D).addScaledVector(_k, -l1).normalize(); basis(_a, _x, out);
  root.quaternion.copy(_qb.copy(parent).invert()).multiply(_qa); mid.quaternion.copy(_qb.copy(_qa).invert()).multiply(out); return out;
}
/** Shape of one punch from its own timer. out = how far the fist is out (1 exactly when the game lands the hit), load = the wind-up, over = the follow-through. */
export function punch(t, wind, recover, begin) {
  const p = clamp(t / wind, 0, 1), r = clamp((t - wind) / recover, 0, 1), out = t < wind ? ease((p - begin) / (1 - begin)) ** 1.4 : 1 - ease((r - 0.12) / 0.88);
  return { out, load: t < wind ? ease(p / Math.max(begin, 0.01)) * (1 - out) : 0, over: t < wind ? 0 : Math.sin(Math.PI * Math.min(1, r * 1.6)) };
}
const PUNCH = { jab: { arm: 1, begin: 0.05 }, hook: { arm: 0, begin: 0.42 }, bro_jab: { arm: 1, begin: 0.62 }, bro_haymaker: { arm: 0, begin: 0.72 } };
const FEET = [{ x: -0.15, z: -0.27, yaw: -0.85, tip: 0.3 }, { x: 0.13, z: 0.24, yaw: -0.12, tip: 0 }]; // right foot behind, left foot in front

/**
 * One fighter. `along` is the game's own place on the line of the fight, measured the way he faces.
 * pose: { along, foe (metres to the other man), act, t, wind, recover, block, hp, down (0 or which way he falls: 1 forward, -1 back) }
 */
export function createFighter(mesh, { group, heavy = false }) {
  const rig = mesh.userData.rig; dress(mesh); const shade = contact(0.95, 1.2); group.add(shade); mesh.rotation.order = 'YXZ'; // so a fall goes the way he faces, whatever way the street runs
  const feet = FEET.map((f) => ({ ...f, at: null, from: 0, t: 1, y: 0 })), now = { guard: 0, hit: 0, hitBig: 1, down: 0, u: null, v: 0, clock: heavy ? 1.7 : 0, kind: null, w: { out: 0, load: 0, over: 0 } }; let hp = null;
  const P = new V(), H = new Q(), S = new Q(), C = new Q(), B = new Q(), low = new Q(), from = new V(), to = new V(), pole = new V(), e = new E();
  const hand = () => Math.abs(rig.hands?.[0]?.position.y || 0.27 * rig.s);
  return { mesh, feet, now, shade,
    update(dt, p) {
      const s = rig.s, hipY = rig.hipY ?? 0.98 * s; animateHuman(mesh, dt, 0, 0.3); // breathing, blinking and eyes; the rest is set below
      now.clock += dt; if (hp !== null && p.hp < hp) { now.hit = 1; now.hitBig = clamp((hp - p.hp) / 14, 0.25, 1.5); } hp = p.hp; now.hit *= 1 - near(6.5, dt); now.guard = mix(now.guard, p.block ? 1 : 0, near(20, dt)); if (p.down) now.down += dt; else now.down = 0;
      if (now.u === null) now.u = p.along; now.v = mix(now.v, dt > 0 ? clamp((p.along - now.u) / dt, -3, 3) : 0, near(12, dt)); now.u = p.along;
      const fall = p.down ? clamp(now.down / 0.75, 0, 1) : 0, drop = fall * fall, limp = ease(fall * 1.6), live = p.down ? null : PUNCH[(heavy && p.act ? 'bro_' : '') + p.act], w = now.w;
      if (live) { now.kind = live; Object.assign(w, punch(p.t, p.wind, p.recover, live.begin)); } else for (const n of ['out', 'load', 'over']) w[n] *= 1 - near(14, dt); // a punch cut short comes back, it does not vanish
      const kind = now.kind;
      const jab = kind?.arm === 1 ? w : null, big = kind?.arm === 0 ? w : null, out = w.out, sway = Math.sin(now.clock * (heavy ? 3.1 : 4.6)), g = now.guard, hit = now.hit * now.hitBig * (1 - fall);

      // hips and trunk: bladed stance, weight into each punch, back from each hit
      const turnHip = -0.5 + (jab ? 0.12 * out - 0.05 * w.load : 0) + (big ? 0.72 * out - 0.2 * w.load : 0), turnChest = -0.16 + (jab ? 0.36 * out - 0.12 * w.load : 0) + (big ? 0.62 * out - 0.42 * w.load : 0);
      const lean = 0.1 + g * 0.1 + (jab ? 0.12 * out : 0) + (big ? 0.2 * out - 0.06 * w.load : 0) - hit * (g > 0.5 ? 0.14 : 0.34) + clamp(now.v * 0.03, -0.08, 0.08);
      const bend = (0.085 + g * 0.045 + 0.012 * sway + (big ? 0.05 * w.load : 0) + Math.min(0.05, Math.abs(now.v) * 0.02)) * s, k = 1 - limp;
      P.set(0.012 * Math.sin(now.clock * (heavy ? 1.55 : 2.3)) * k, hipY - bend * k - 0.1 * s * Math.sin(Math.PI * fall), (0.03 + 0.1 * out - 0.05 * w.load - 0.09 * hit) * s * k); rig.hips.position.copy(P);
      rig.hips.quaternion.copy(H.setFromEuler(e.set(lean * 0.35 * k, turnHip * k, 0, 'YXZ'))); rig.spine.quaternion.copy(S.setFromEuler(e.set(lean * 0.65 * k, turnChest * 0.4 * k, 0, 'YXZ'))); rig.chestJ.quaternion.copy(C.setFromEuler(e.set((0.08 + g * 0.1) * k, turnChest * 0.6 * k, (big ? -0.1 * out : 0) + 0.02 * sway * k, 'YXZ')));
      const face = -(turnHip + turnChest) * k; rig.neck.quaternion.setFromEuler(e.set((-lean * 0.5 + g * 0.16 - hit * 0.3) * k, face * 0.5 + hit * 0.25, 0, 'YXZ')); rig.head.quaternion.setFromEuler(e.set((0.1 - lean * 0.3 + g * 0.12 - hit * 0.25) * k + (p.down < 0 ? 0.2 * limp : 0), face * 0.5 + hit * 0.3, hit * 0.12 + 0.35 * limp, 'YXZ'));
      if (rig.jaw) rig.jaw.rotation.x = 0.05 + 0.12 * Math.min(1, hit) + 0.1 * out;

      // feet hold their place on the ground; when the game moves him they step, one at a time
      const far = feet.map((f) => (f.at === null ? 9 : Math.abs(p.along + f.z * s - f.at))), busy = feet.some((f) => f.t < 1), pickUp = far[0] > far[1] ? 0 : 1;
      for (const [i, f] of feet.entries()) {
        const want = p.along + f.z * s + clamp(now.v * 0.09, -0.16, 0.16); if (f.at === null || far[i] > 1.1) { f.at = want; f.t = 1; }
        if (!p.down && f.t >= 1 && ((i === pickUp && !busy && far[i] > 0.1) || far[i] > 0.42)) { f.from = f.at; f.t = 0; }
        if (f.t < 1) { f.t = Math.min(1, f.t + dt / 0.15); f.at = mix(f.from, want, ease(f.t)); } f.y = f.t < 1 ? 0.055 * Math.sin(Math.PI * f.t) : 0;
        const leg = rig.legs[i], piv = i === 0 && big ? out : 0, yaw = mix(f.yaw, f.yaw * 0.2 + 0.12, piv) * (1 - limp * 0.5), tip = (f.tip + piv * 0.45 + (i === 0 && jab ? 0.2 * out : 0)) * k, sole = hipY + leg.hip.position.y + leg.knee.position.y + leg.ankle.position.y;
        from.copy(leg.hip.position).applyQuaternion(H).add(P); const side = Math.sin(yaw), ahead = Math.cos(yaw), roll = 0.12 * s * (1 - Math.cos(tip));
        to.set(f.x * s + side * roll, sole + f.y + 0.13 * s * Math.sin(tip), f.at - p.along + ahead * roll);
        if (limp > 0) { to.lerp(_a.set((i ? 0.17 : -0.12) * s, 0.04 * s + sole + (i ? 0.02 : 0.1) * s * Math.sin(Math.PI * fall), (i ? 0.02 : -0.02) * s), limp); }
        reach(leg.hip, leg.knee, Math.abs(leg.knee.position.y), Math.abs(leg.ankle.position.y), from, H, to, pole.set(side * 0.8 + (i ? 0.12 : -0.12), 0, ahead), 1, low);
        leg.ankle.quaternion.copy(_qb.copy(low).invert()).multiply(_qa.setFromEuler(e.set(tip + limp * 0.5, yaw, 0, 'YXZ')));
      }

      // arms: a guard at the chin, and each punch goes to where the other man's head is
      B.copy(H).multiply(S).multiply(C); const chest = _z.copy(rig.chestJ.position).applyQuaternion(_qa.copy(H).multiply(S)).add(_x.copy(rig.spine.position).applyQuaternion(H)).add(P).clone(), aim = clamp(p.foe - 0.2 * s, 0.5, 1.05);
      for (const [i, arm] of rig.arms.entries()) {
        const side = i ? 1 : -1, bob = 0.014 * Math.sin(now.clock * (heavy ? 3.1 : 4.6) + i * 1.9);
        from.copy(arm.sh.position).applyQuaternion(B).add(chest); const base = i ? to.set(0.1, 1.45 + bob, 0.35) : to.set(-0.09, 1.45 + bob, 0.25); // the lead hand is a little in front
        if (heavy) base.y -= 0.03; base.lerp(_a.set(side * 0.075, 1.5, i ? 0.4 : 0.38), g); base.z += lean * 0.25; if (jab && i === 0) base.z += 0.17 * out; if (big && i === 1) { base.z += 0.12 * out; base.x += 0.09 * out; } // the guarding hand goes with his head, or it would sink into his neck
        pole.set(side * mix(0.55, 0.2, g), -1, 0.05);
        if (jab && i === 1) { base.lerp(_a.set(0.04, 1.5, 0.3), w.load * 0.6); base.lerp(_a.set(0.02, 1.53, aim / s), out); pole.x += 0.5 * out; }
        if (big && i === 0) { // out wide and back, then round in an arc
          base.lerp(_a.set(-0.42, heavy ? 1.5 : 1.34, heavy ? -0.12 : 0.1), w.load); if (out > 0) { const arc = Math.sin(Math.PI * Math.min(1, out)) * (1 - w.over); base.lerp(_a.set(0.05, 1.52, Math.min(aim, 0.9) / s), out); base.x -= 0.3 * arc; } base.x += 0.16 * w.over * out; pole.lerp(_a.set(-1, 0.1, -0.15), Math.max(w.load, out));
        }
        to.multiplyScalar(s); to.z -= hit * 0.06 * s; to.y -= hit * 0.05 * s;
        if (limp > 0) to.lerp(_a.set(side * 0.52, 1.18 + (i ? 0.25 : 0), 0.06).multiplyScalar(s), limp);
        reach(arm.sh, arm.elbow, Math.abs(arm.elbow.position.y), hand(), from, B, to, pole, -1, low);
        const fist = rig.hands?.[i]; if (fist) { fist.rotation.x = 0; if (rig.shapes) { rig.shapes.set(i, { fist: 1 - limp }); fist.scale.setScalar(1); } else fist.scale.set(mix(1.3, 1, limp), mix(0.5, 1, limp), mix(1.25, 1, limp)); } // a real fist that opens when he is knocked out; without the shapes the hand is pressed short
      }

      // knocked out: he goes over from the feet and settles on the ground
      if (p.down) { mesh.rotation.x = p.down * (Math.PI / 2 - 0.02) * drop * (1 + 0.03 * Math.sin(Math.min(1, Math.max(0, now.down - 0.75) / 0.25) * Math.PI)); mesh.position.y += 0.13 * s * drop; }
      const body = 0.92 * s * drop * (p.down || 0), yaw = mesh.rotation.y; shade.position.set(mesh.position.x + Math.sin(yaw) * body, group.userData.floor + 0.015, mesh.position.z + Math.cos(yaw) * body); shade.rotation.z = yaw; shade.scale.set(1, 1 + 0.75 * drop, 1);
    },
    remove() { shade.removeFromParent(); shade.geometry.dispose(); shade.material.dispose(); } };
}

/* ---------------- riding and driving ---------------- */
/** Where he sits and what he holds, in metres on the vehicle: hips, feet (ankle side, sole height, forward), hands (side, height, forward), lean of the trunk. */
const SIT = {
  bike: { hip: [0, 0.985, -0.3], lean: 0.5, foot: [0.2, 0.432, -0.27], toe: 0.12, out: 0.42, knee: 0.35, duck: 0.42 }, // hands come from the bars themselves
  car: { hip: [0.36, 0.44, -0.12], lean: -0.14, foot: [0.13, 0.27, 0.62], toe: -0.5, hand: [0.16, 0.84, 0.36], knee: 0.12, duck: 0.45, light: 0.11 }, // the light figure sits taller: this much lower keeps his hair under the roof
  truck: { hip: [0.42, 1.05, 0.05], lean: -0.06, foot: [0.14, 0.74, 0.66], toe: -0.35, hand: [0.17, 1.42, 0.5], knee: 0.14, duck: 0.45 },
  boat: { hip: [0, 1.06, -0.72], lean: 0.14, foot: [0.16, 0.64, -0.32], toe: 0, hand: [0.17, 1.25, -0.17], knee: 0.3, duck: 0.35 },
  plane: { hip: [0.22, 1.28, 0.62], lean: -0.04, foot: [0.09, 1.0, 1.2], toe: -0.4, hand: [0.13, 1.5, 1.1], knee: 0.12, duck: 0.3 },
};
/** Seats him on a vehicle and keeps him there: hips on the seat, feet and hands on their places, whatever body has loaded. The game's own numbers are only read. */
export function createRider(mesh, vehicle, mode) {
  const rig = mesh.userData.rig, at = SIT[mode], bike = mode === 'bike', frame = (bike && vehicle.userData.body) || vehicle, size = mesh.scale.x; dress(mesh); frame.add(mesh); mesh.rotation.set(0, 0, 0); // on a motorcycle he belongs to the part that leans
  const fork = bike ? frame.children.find((o) => o.isGroup && Math.abs(o.position.z - 0.5) < 1e-6 && Math.abs(o.position.y - 0.95) < 1e-6) : null;
  const P = new V(), H = new Q(), S = new Q(), C = new Q(), B = new Q(), low = new Q(), from = new V(), to = new V(), pole = new V(), chest = new V(), e = new E(), now = { duck: 0, tilt: 0, t: 0 };
  let strap = null; mesh.userData.humanReady?.then((ok) => { const o = ok && mesh.getObjectByName('bag-strap'); if (o) strap = { o, at: o.position.clone(), q: o.quaternion.clone() }; });
  const local = (v) => v.sub(mesh.position).divideScalar(size);
  const update = (dt, { duck = false, turn = 0 } = {}) => {
    const s = rig.s, hipY = rig.hipY ?? 0.98 * s; animateHuman(mesh, dt, 0, 0); // breathing, blinking and eyes; the rest is set below
    now.t += dt; now.duck = mix(now.duck, duck ? 1 : 0, near(9, dt)); now.tilt = mix(now.tilt, clamp(turn, -1, 1), near(6, dt)); const d = now.duck, tilt = now.tilt, lean = at.lean + d * at.duck + (bike && !rig.hands ? 0.3 : 0); // the light figure has shorter arms: he bends further to reach the bars
    mesh.position.set(at.hip[0], at.hip[1] - hipY * size - (bike ? 0 : d * 0.16) - (rig.hands ? 0 : at.light || 0), at.hip[2]); rig.hips.position.copy(P.set(bike ? tilt * -0.03 : 0, hipY, 0));
    rig.hips.quaternion.copy(H.setFromEuler(e.set(lean * 0.45, 0, 0, 'YXZ'))); rig.spine.quaternion.copy(S.setFromEuler(e.set(lean * 0.35, 0, tilt * 0.06, 'YXZ'))); rig.chestJ.quaternion.copy(C.setFromEuler(e.set(lean * 0.2 + 0.01 * Math.sin(now.t * 1.7), -tilt * 0.05, tilt * 0.06, 'YXZ')));
    rig.neck.quaternion.setFromEuler(e.set(-lean * 0.45, -tilt * 0.12, -tilt * 0.1, 'YXZ')); rig.head.quaternion.setFromEuler(e.set(-lean * 0.4 + (bike ? 0.05 : 0.02) + d * 0.1, -tilt * 0.14, -tilt * 0.12, 'YXZ')); // eyes stay on the road, head nearer level than the machine
    for (const [i, leg] of rig.legs.entries()) {
      const side = i ? 1 : -1, sole = hipY + leg.hip.position.y + leg.knee.position.y + leg.ankle.position.y;
      from.copy(leg.hip.position).applyQuaternion(H).add(P); local(to.set(mesh.position.x + side * at.foot[0], at.foot[1] + sole * size, at.foot[2]));
      reach(leg.hip, leg.knee, Math.abs(leg.knee.position.y), Math.abs(leg.ankle.position.y), from, H, to, pole.set(side * at.knee, bike ? 0.55 : 1, 1), 1, low);
      leg.ankle.quaternion.copy(_qb.copy(low).invert()).multiply(_qa.setFromEuler(e.set(at.toe, side * 0.12, 0, 'YXZ')));
    }
    B.copy(H).multiply(S).multiply(C); chest.copy(rig.chestJ.position).applyQuaternion(_qa.copy(H).multiply(S)).add(_x.copy(rig.spine.position).applyQuaternion(H)).add(P);
    if (strap) { _qa.setFromEuler(e.set(-lean * 0.2, 0, 0, 'YXZ')); strap.o.quaternion.copy(_qa).multiply(strap.q); strap.o.position.copy(strap.at).applyQuaternion(_qa); strap.o.position.z += lean * 0.07; } // the bag strap follows the bend of his back
    if (fork) fork.updateMatrix();
    for (const [i, arm] of rig.arms.entries()) {
      const side = i ? 1 : -1; from.copy(arm.sh.position).applyQuaternion(B).add(chest);
      if (fork) to.set(side * 0.285, 0.1, -0.03).applyMatrix4(fork.matrix).add(rig.shapes ? _a.set(0, 0.06, -0.061) : _a.set(0, 0.045, -0.045)); // the wrist sits just behind and above the grip
      else { const a = tilt * 0.5; to.set(mesh.position.x + side * at.hand[0] * Math.cos(a), at.hand[1] + side * at.hand[0] * Math.sin(a), at.hand[2] - 0.07); }
      reach(arm.sh, arm.elbow, Math.abs(arm.elbow.position.y), Math.abs(rig.hands?.[0]?.position.y || 0.27 * s), from, B, local(to), pole.set(side * (at.out || 0.5), -1, -0.1), -1, low);
      const fist = rig.hands?.[i]; if (fist) { if (rig.shapes) { rig.shapes.set(i, { grip: 1 }); fist.scale.setScalar(1); } else fist.scale.set(1.2, 0.6, 1.2); if (fork) fist.quaternion.copy(_qb.copy(low).invert()).multiply(_qa.setFromEuler(e.set(-1.15, side * 0.1, 0, 'YXZ'))).multiply(_qb.setFromAxisAngle(_y.set(0, 1, 0), side * -1.35)); else fist.rotation.x = -0.5; } // palms down over the grips
    }
  };
  update(0); return { update, now };
}
