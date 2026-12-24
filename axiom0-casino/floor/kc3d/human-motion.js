/* Body motion for the rigged humans (kc3d/humans.js), used by Blueback Estates for the player on foot.
 *
 * The walk, run and idle poses are real motion capture (CMU database; docs/graphics-asset-licenses.md), retargeted by
 * tools/characters/retarget_motion.py. Everything between them is computed here: blending by speed, holding a planted
 * foot still in the world, stepping into a stance after a stop, the first step of a start, and leaning.
 *
 * Looks only. It reads where the game put the body and poses the joints; it never moves the body. */
import * as THREE from '../three.module.js';

export const MOTION_FILE = 'human_motion.json';
const V = THREE.Vector3, Q = THREE.Quaternion, UP = new V(0, 1, 0), RIGHT = new V(1, 0, 0), FWD = new V(0, 0, 1), TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mod1 = (v) => v - Math.floor(v), wrap = (a) => a - TAU * Math.round(a / TAU), near = (rate, dt) => 1 - Math.exp(-rate * dt);
const GO = 0.3, HALT = 0.22; // m/s: where walking starts and where it becomes standing
const STANCE = { x: 0.105, z: [-0.03, 0.03], yaw: 0.13 }; // where the feet rest when standing; R, L

/** Checks the file and unpacks it. Throws on anything unexpected so the caller keeps the original motion. */
export function readMotion(json) {
  const { joints, clips, sole } = json || {}; if (!Array.isArray(joints) || !Array.isArray(sole)) throw new Error('motion file is not usable');
  const out = { joints, sole, clips: {} };
  for (const name of ['idle', 'walk', 'run']) {
    const c = clips?.[name], n = c?.frames; if (!(n > 1) || c.hip?.length !== n * 3) throw new Error(`motion clip ${name} is not usable`);
    const q = joints.map((j) => { if (c.q?.[j]?.length !== n * 4) throw new Error(`motion clip ${name} has no ${j}`); return Float32Array.from(c.q[j], (v) => v / 10000); });
    if (name !== 'idle') for (const s of ['R', 'L']) for (const k of ['x', 'y', 'z', 'pitch', 'yaw']) if (c.feet?.[s]?.[k]?.length !== n) throw new Error(`motion clip ${name} has no ${s} foot`);
    out.clips[name] = { ...c, q };
  }
  return out;
}

const at = (a, n, t) => { const f = mod1(t) * n, i = Math.floor(f) % n; return mix(a[i], a[(i + 1) % n], f - Math.floor(f)); };
const _qa = new Q(), _qb = new Q();
function quatAt(a, n, t, out) { const f = mod1(t) * n, i = Math.floor(f) % n; return out.fromArray(a, i * 4).slerp(_qb.fromArray(a, ((i + 1) % n) * 4), f - Math.floor(f)); }

const CLEAR = 0.04, LAND = 0.06; // m, and share of the swing, for a running foot coming down
/** Where a foot is in its cycle at phase p, with walk and run lined up so both plant and lift together. r = share of run. */
export function footAt(motion, side, p, r, stride, out = {}) {
  const w = motion.clips.walk, n = motion.clips.run, a = w.feet[side], b = n.feet[side];
  const clip = mix(w.stride, n.stride, r), k = Math.min(clip, stride);
  // strides longer than the captured one: a walk spreads its feet further apart, a run spends the extra distance in the air, so
  // the foot is down for less of the cycle and the leg never has to reach further than it did in the capture
  const span = mix(stride, k, r), share = mix(a.plant[1], b.plant[1], r), dur = share * (span / stride), start = mix(a.plant[0], b.plant[0], r) + (share - dur) / 2;
  const u = mod1(p - start), down = u < dur, s = down ? u / dur : (u - dur) / (1 - dur);
  const ta = a.plant[0] + (down ? s * a.plant[1] : a.plant[1] + s * (1 - a.plant[1])), tb = b.plant[0] + (down ? s * b.plant[1] : b.plant[1] + s * (1 - b.plant[1]));
  const get = (k) => mix(at(a[k], w.frames, ta), at(b[k], n.frames, tb), r);
  out.u = u; out.dur = dur; out.down = down; out.swing = down ? 0 : s; out.x = get('x'); out.y = down ? 0 : Math.max(get('y'), Math.min(1, 2 * r) * CLEAR * ease((s - 0.4) / 0.3) * ease((1 - s) / LAND)); // a running foot stays clear until just before it lands, or it would skim the ground at full speed
  out.pitch = get('pitch'); out.yaw = get('yaw');
  // planted: slides back exactly as fast as the body moves on, so a foot that is down stands still
  const plantZ = mix(at(a.z, w.frames, a.plant[0]), at(b.z, n.frames, b.plant[0]), r);
  // swinging: any spread left over only moves the two ends apart, so the knee still folds and the foot still slows before it lands
  if (down) out.z = plantZ * span - u * stride; else out.z = get('z') * k + (span - k) * (s < 0.5 ? (plantZ - share) * (1 - 2 * s) ** 2 : plantZ * ease((s - 0.5) / 0.35));
  return out;
}

/** Length of one full cycle (two steps) and share of run at a speed. */
export function pace(motion, v) {
  const { walk, run } = motion.clips, r = ease((v - 2.7) / 1.9), s = Math.max(v, 0.6);
  return { r, stride: mix(walk.stride * Math.sqrt(s / walk.speed), run.stride * (s / run.speed) ** 0.4, r) };
}

/**
 * @param mesh   a human whose skinned body is on (await mesh.userData.humanReady first)
 * @param motion from readMotion
 * @param ground (x, z) => height of the ground under a point
 */
export function createMotion({ mesh, motion, ground }) {
  const rig = mesh.userData.rig, [SOLE, HEEL, BALL] = motion.sole; if (!rig?.legs?.[1]?.ankle || !rig.hips) throw new Error('this figure has no rig to move');
  const parts = [rig.hips, rig.spine, rig.chestJ, rig.neck, rig.head, rig.arms[0].sh, rig.arms[0].elbow, rig.arms[1].sh, rig.arms[1].elbow, rig.legs[0].hip, rig.legs[1].hip];
  if (motion.joints.join() !== 'hips,spine,chest,neck,head,armR,elbowR,armL,elbowL,thighR,thighL' || parts.some((p) => !p)) throw new Error('motion file does not match the rig');
  const all = [...parts, ...rig.legs.flatMap((l) => [l.knee, l.ankle])], restHips = new V(0, rig.hipY, 0); // the rig's rest pose is no rotation anywhere
  const pose = motion.joints.map(() => new Q()), hip = new V(), lean = { x: 0, z: 0 }, last = { x: 0, z: 0, yaw: 0, v: 0 };
  const legs = rig.legs.map((l, i) => ({ ...l, i, name: i ? 'L' : 'R', sign: i ? 1 : -1, l1: Math.abs(l.knee.position.y), l2: Math.abs(l.ankle.position.y), on: true, lock: { x: 0, z: 0, yaw: 0 }, off: null, step: null, tilt: 0, now: { x: 0, z: 0, yaw: 0, y: 0, pitch: 0 }, t: {} }));
  let live = false, going = false, phase = 0, idleT = 0, blend = 0, drop = 0, speed = 0;

  const spot = (leg, b, out) => { // the standing place for a foot, a little ahead if the body is still coming to rest
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = STANCE.x * leg.sign, z = STANCE.z[leg.i] + b.v / 8; out.x = b.x + c * x + s * z; out.z = b.z - s * x + c * z; out.yaw = b.yaw + STANCE.yaw * leg.sign; return out;
  };
  const gaitSpot = (leg, b, p) => {
    const t = footAt(motion, leg.name, phase, p.r, p.stride, leg.t), s = Math.sin(b.yaw), c = Math.cos(b.yaw), { x, z } = t; t.wx = b.x + c * x + s * z; t.wz = b.z - s * x + c * z; t.wyaw = b.yaw + t.yaw; return t;
  };
  const offset = (leg, from = 0) => { const n = leg.now, t = leg.t; leg.off = { x: n.x - t.wx, z: n.z - t.wz, yaw: wrap(n.yaw - t.wyaw), y: n.y - t.y, from }; };
  const plant = (leg) => { leg.on = true; leg.off = leg.step = null; leg.lock.x = leg.now.x; leg.lock.z = leg.now.z; leg.lock.yaw = leg.now.yaw; leg.now.y = 0; };
  function begin(b) { for (const leg of legs) { spot(leg, { ...b, v: 0 }, leg.now); leg.now.y = leg.now.pitch = leg.tilt = 0; plant(leg); } going = false; blend = 0; drop = 0; speed = 0; lean.x = lean.z = 0; Object.assign(last, b, { v: 0 }); live = true; }

  function startWalking(b, p) { // the foot already in the air goes first, otherwise the one behind
    const behind = (l) => (l.now.x - b.x) * Math.sin(b.yaw) + (l.now.z - b.z) * Math.cos(b.yaw), lead = legs.find((l) => !l.on) || (behind(legs[0]) <= behind(legs[1]) + 0.01 ? legs[0] : legs[1]);
    const f = footAt(motion, lead.name, 0, p.r, p.stride, {}), start = mod1(0 - f.u); phase = mod1(start + f.dur + (1 - f.dur) * 0.4); going = true;
    for (const leg of legs) { const t = gaitSpot(leg, b, p); leg.step = null; leg.tilt = leg.now.pitch - t.pitch; if (leg === lead) { leg.on = false; offset(leg, t.swing); } }
  }
  function stopWalking() { going = false; for (const leg of legs) if (!leg.on) { leg.off = null; leg.step = { ...leg.now, t: 0, dur: 0.26 }; } }

  function walkFeet(b, p, dt) {
    for (const leg of legs) {
      const t = gaitSpot(leg, b, p), n = leg.now;
      if (leg.on && (Math.hypot(leg.lock.x - t.wx, leg.lock.z - t.wz) > 0.34 || Math.abs(wrap(leg.lock.yaw - t.wyaw)) > 0.95)) { leg.on = false; offset(leg); leg.off.quick = 0; } // a hard turn: pick the foot up and put it where it belongs
      if (leg.on && !t.down) { leg.on = false; offset(leg); }
      if (!leg.on && t.down && !(leg.off?.quick < 1)) { n.x = t.wx; n.z = t.wz; n.yaw = t.wyaw; plant(leg); }
      if (leg.on) { n.x = leg.lock.x; n.z = leg.lock.z; n.yaw = leg.lock.yaw; n.y = 0; }
      else {
        const o = leg.off; let k = 0, up = 0;
        if (o) { if (o.quick !== undefined) { o.quick += dt / 0.2; k = 1 - ease(o.quick); up = 0.07 * Math.sin(Math.PI * clamp(o.quick, 0, 1)); } else k = 1 - ease((t.swing - o.from) / Math.max(0.05, (1 - o.from) * 0.92)); }
        n.x = t.wx + (o ? o.x * k : 0); n.z = t.wz + (o ? o.z * k : 0); n.yaw = t.wyaw + (o ? o.yaw * k : 0); n.y = Math.max(0, t.y + (o ? o.y * k : 0), up);
      }
      leg.tilt *= 1 - near(9, dt); n.pitch = t.pitch + leg.tilt;
    }
  }
  const _s = {};
  function standFeet(b, dt) { // settle one foot at a time
    if (legs.every((l) => l.on)) {
      const far = (l) => { spot(l, b, _s); return Math.hypot(l.lock.x - _s.x, l.lock.z - _s.z) + Math.abs(wrap(l.lock.yaw - _s.yaw)) * 0.15; }, a = far(legs[0]), c = far(legs[1]), leg = a > c ? legs[0] : legs[1];
      if (Math.max(a, c) > 0.07) { leg.on = false; leg.step = { ...leg.now, t: 0, dur: 0.34 }; }
    }
    for (const leg of legs) {
      const n = leg.now, s = leg.step;
      if (s) {
        s.t += dt / s.dur; const k = ease(s.t); spot(leg, b, _s); n.x = mix(s.x, _s.x, k); n.z = mix(s.z, _s.z, k); n.yaw = s.yaw + wrap(_s.yaw - s.yaw) * k; n.pitch = s.pitch * (1 - k);
        n.y = s.y * (1 - k) + clamp(Math.hypot(_s.x - s.x, _s.z - s.z) * 0.25, 0.02, 0.07) * Math.sin(Math.PI * clamp(s.t, 0, 1)); if (s.t >= 1) plant(leg);
      } else n.pitch *= 1 - near(9, dt);
    }
  }

  const _h = new Q(), _d = new V(), _f = new V(), _k = new V(), _x = new V(), _y = new V(), _z = new V(), _m = new THREE.Matrix4(), _th = new Q(), _sh = new Q(), _ft = new Q(), _p = new V(), _a = new V();
  const basis = (dir, x, out) => { _y.copy(dir).negate(); _z.crossVectors(x, _y).normalize(); return out.setFromRotationMatrix(_m.makeBasis(x, _y, _z)); };
  function ankleOf(leg, b, out) { // where the ankle must be, in the body's own space
    const n = leg.now, k = mesh.scale.x || 1, gy = ground(n.x, n.z), s = Math.sin(n.yaw), c = Math.cos(n.yaw), e = 0.12;
    leg.slope = clamp(Math.atan2(ground(n.x - s * e, n.z - c * e) - ground(n.x + s * e, n.z + c * e), 2 * e), -0.5, 0.5);
    const a = n.pitch, piv = a > 0 ? BALL : HEEL, along = piv - piv * Math.cos(a) + SOLE * Math.sin(a), up = piv * Math.sin(a) + SOLE * Math.cos(a), sl = leg.slope;
    const f = along * Math.cos(sl) + up * Math.sin(sl), h = up * Math.cos(sl) - along * Math.sin(sl), dx = (n.x + s * f * k - b.x) / k, dz = (n.z + c * f * k - b.z) / k, bs = Math.sin(b.yaw), bc = Math.cos(b.yaw);
    return out.set(bc * dx - bs * dz, (gy - mesh.position.y + n.y) / k + h, bs * dx + bc * dz);
  }

  function solve(b, dt, r) { // r = share of run
    const reach = mix(0.998, 0.992, r), air = mix(0.998, 0.997, r); // a running leg is never quite straight, and in a run the pelvis gives for a swinging leg too
    const hips = rig.hips; hips.quaternion.copy(_h.setFromEuler(new THREE.Euler(lean.x * 0.5, 0, lean.z))).multiply(pose[0]); hip.x -= Math.sin(lean.z) * restHips.y; hip.z += Math.sin(lean.x) * 0.12;
    hips.position.set(restHips.x + hip.x, restHips.y + hip.y, restHips.z + hip.z);
    let need = 0; for (const leg of legs) { ankleOf(leg, b, leg.a ??= new V()); _p.copy(leg.hip.position).applyQuaternion(hips.quaternion).add(hips.position); const L = (leg.l1 + leg.l2) * (leg.on || leg.step ? reach : air), flat = Math.hypot(leg.a.x - _p.x, leg.a.z - _p.z); need = Math.max(need, (_p.y - leg.a.y - Math.sqrt(Math.max(0, L * L - flat * flat))) * (leg.on || leg.step ? 1 : r)); }
    need = Math.min(need, 0.2); drop = need > drop ? need : mix(drop, need, near(10, dt)); hips.position.y -= drop;
    for (const [i, part] of parts.entries()) if (i > 0 && i < 9) part.quaternion.copy(pose[i]);
    rig.spine.quaternion.premultiply(_qa.setFromAxisAngle(RIGHT, lean.x * 0.5)); rig.neck.quaternion.premultiply(_qa.setFromEuler(new THREE.Euler(-lean.x * 0.7, 0, -lean.z * 0.7)));
    for (const leg of legs) {
      _p.copy(leg.hip.position).applyQuaternion(hips.quaternion).add(hips.position); _d.subVectors(leg.a, _p); const D = clamp(_d.length(), 0.25, (leg.l1 + leg.l2) * 0.9995); _d.normalize();
      _f.copy(FWD).applyQuaternion(pose[9 + leg.i]).applyQuaternion(hips.quaternion); _f.lerp(_a.set(Math.sin(wrap(leg.now.yaw - b.yaw)), 0, Math.cos(wrap(leg.now.yaw - b.yaw))), 0.4); _f.addScaledVector(_d, -_f.dot(_d)).normalize(); // the knee points between the captured direction and the toes
      const cos = clamp((leg.l1 * leg.l1 + D * D - leg.l2 * leg.l2) / (2 * leg.l1 * D), -1, 1); _k.copy(_d).multiplyScalar(cos).addScaledVector(_f, Math.sqrt(1 - cos * cos)); _x.crossVectors(_f, _d).normalize();
      basis(_k, _x, _th); _a.copy(_d).multiplyScalar(D).addScaledVector(_k, -leg.l1).normalize(); basis(_a, _x, _sh);
      _ft.setFromAxisAngle(UP, leg.now.yaw - b.yaw).multiply(_qa.setFromAxisAngle(RIGHT, leg.now.pitch + leg.slope));
      leg.hip.quaternion.copy(_qa.copy(hips.quaternion).invert()).multiply(_th); leg.knee.quaternion.copy(_qa.copy(_th).invert()).multiply(_sh); leg.ankle.quaternion.copy(_qa.copy(_sh).invert()).multiply(_ft);
    }
  }

  const b = { x: 0, z: 0, yaw: 0, v: 0 };
  return {
    legs, get phase() { return phase; }, get going() { return going; }, get live() { return live; },
    /** Call once a frame, after the game has placed the body. */
    update(dt) {
      if (!(dt > 0)) return; b.x = mesh.position.x; b.z = mesh.position.z; b.yaw = mesh.rotation.y; const moved = Math.hypot(b.x - last.x, b.z - last.z); b.v = moved / dt;
      if (!live || moved > Math.max(1, dt * 14)) { b.v = 0; begin(b); } // first frame, or the game moved the player somewhere else
      const was = speed; speed = mix(speed, b.v, near(20, dt)); const p = pace(motion, speed);
      if (!going && b.v > GO) startWalking(b, p); else if (going && b.v < HALT) stopWalking();
      if (going) { phase = mod1(phase + moved / p.stride); walkFeet(b, p, dt); } else standFeet(b, dt);
      blend = mix(blend, going ? 1 : 0, near(9, dt)); idleT += dt;
      const { idle, walk, run } = motion.clips, ti = idleT / idle.seconds, g = blend * clamp(speed / 1.4, going ? 0.45 : 0, 1); // slow steps swing less
      for (let i = 0; i < pose.length; i++) { quatAt(walk.q[i], walk.frames, phase, pose[i]); if (p.r > 0) pose[i].slerp(quatAt(run.q[i], run.frames, phase, _qa), p.r); if (g < 1) pose[i].slerp(quatAt(idle.q[i], idle.frames, ti, _qa), 1 - g); }
      const h = (c, n, t, k) => { const f = mod1(t) * n, i = Math.floor(f) % n; return mix(c[i * 3 + k], c[((i + 1) % n) * 3 + k], f - Math.floor(f)); };
      hip.fromArray([0, 1, 2].map((k) => mix(h(idle.hip, idle.frames, ti, k) * (k === 0 ? 0.5 : 1), mix(h(walk.hip, walk.frames, phase, k), h(run.hip, run.frames, phase, k), p.r), g)));
      const turn = wrap(b.yaw - last.yaw) / dt, side = going ? clamp(-speed * turn / 9.8 * 0.5, -0.2, 0.2) : 0, push = clamp((speed - was) / dt * 0.02, -0.13, 0.13); lean.z = mix(lean.z, side, near(7, dt)); lean.x = mix(lean.x, push, near(7, dt));
      solve(b, dt, p.r); Object.assign(last, b);
    },
    /** Puts every joint back to rest, so the original motion (which only sets some of them) can carry on. Safe to call every frame. */
    rest() { if (!live) return; live = false; for (const o of all) o.quaternion.identity(); rig.hips.position.copy(restHips); },
  };
}

export async function loadMotion(url = new URL(MOTION_FILE, import.meta.url)) { const r = await fetch(url); if (!r.ok) throw new Error(`${MOTION_FILE}: ${r.status}`); return readMotion(await r.json()); }
