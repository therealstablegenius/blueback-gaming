/* SHE DEVIL — how the man you play and the two brothers look while they run, stand and fight.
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
    m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uEdge = edge; sh.fragmentShader = 'uniform vec3 uEdge;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '  outgoingLight += uEdge * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6) * (.12 + diffuseColor.rgb);\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => key + '-edge'; });
}
const dress = (mesh) => { mesh.userData.humanReady?.then((ok) => { if (ok) catchLight(mesh); }); };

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
        if (heavy) base.y -= 0.03; base.lerp(_a.set(side * 0.075, 1.5, i ? 0.33 : 0.29), g); base.z += lean * 0.25; pole.set(side * mix(0.55, 0.2, g), -1, 0.05);
        if (jab && i === 1) { base.lerp(_a.set(0.04, 1.5, 0.3), w.load * 0.6); base.lerp(_a.set(0.02, 1.53, aim / s), out); pole.x += 0.5 * out; }
        if (big && i === 0) { // out wide and back, then round in an arc
          base.lerp(_a.set(-0.42, heavy ? 1.5 : 1.34, heavy ? -0.12 : 0.1), w.load); if (out > 0) { const arc = Math.sin(Math.PI * Math.min(1, out)) * (1 - w.over); base.lerp(_a.set(0.05, 1.52, Math.min(aim, 0.9) / s), out); base.x -= 0.3 * arc; } base.x += 0.16 * w.over * out; pole.lerp(_a.set(-1, 0.1, -0.15), Math.max(w.load, out));
        }
        to.multiplyScalar(s); to.z -= hit * 0.06 * s; to.y -= hit * 0.05 * s;
        if (limp > 0) to.lerp(_a.set(side * 0.52, 1.18 + (i ? 0.25 : 0), 0.06).multiplyScalar(s), limp);
        reach(arm.sh, arm.elbow, Math.abs(arm.elbow.position.y), hand(), from, B, to, pole, -1, low);
        const fist = rig.hands?.[i]; if (fist) { fist.scale.set(mix(1.3, 1, limp), mix(0.5, 1, limp), mix(1.25, 1, limp)); fist.rotation.x = 0; } // no finger bones yet: closed up, the hand reads as a fist
      }

      // knocked out: he goes over from the feet and settles on the ground
      if (p.down) { mesh.rotation.x = p.down * (Math.PI / 2 - 0.02) * drop * (1 + 0.03 * Math.sin(Math.min(1, Math.max(0, now.down - 0.75) / 0.25) * Math.PI)); mesh.position.y += 0.13 * s * drop; }
      const body = 0.92 * s * drop * (p.down || 0), yaw = mesh.rotation.y; shade.position.set(mesh.position.x + Math.sin(yaw) * body, group.userData.floor + 0.015, mesh.position.z + Math.cos(yaw) * body); shade.rotation.z = yaw; shade.scale.set(1, 1 + 0.75 * drop, 1);
    },
    remove() { shade.removeFromParent(); shade.geometry.dispose(); shade.material.dispose(); } };
}
