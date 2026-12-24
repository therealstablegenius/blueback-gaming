/** Analytic two-bone IK and foot planting. Runs after the animation mixer, with no per-frame allocation. */
import { Matrix4, Quaternion, Vector3 } from 'three';

const a = new Vector3(), b = new Vector3(), c = new Vector3(), t = new Vector3(), ab = new Vector3(), bc = new Vector3(), at = new Vector3(), pole = new Vector3(), axis = new Vector3();
const u = new Vector3(), v = new Vector3(), q = new Quaternion(), pq = new Quaternion(), wq = new Quaternion(), start = new Quaternion(), mid = new Quaternion(), m = new Matrix4();

/** Applies world-space rotation `r` to a bone, whatever its parents are doing. */
export function rotateWorld(bone, r) {
  bone.parent.getWorldQuaternion(pq); bone.getWorldQuaternion(wq);
  bone.quaternion.copy(pq.invert()).multiply(r).multiply(wq).normalize(); bone.updateMatrixWorld(true);
}
/**
 * Moves `end` to `target` by rotating `root` and `joint`. `forward` is the world direction the joint bends toward.
 * weight 0..1 blends with the animated pose. Out-of-reach targets are clamped, so limbs never stretch.
 */
export function solveTwoBone(root, joint, end, target, forward, weight = 1) {
  if (weight <= 0) return;
  start.copy(root.quaternion); mid.copy(joint.quaternion);
  root.getWorldPosition(a); joint.getWorldPosition(b); end.getWorldPosition(c);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  t.copy(target).sub(a);
  const d = Math.min(Math.max(t.length(), Math.abs(l1 - l2) + 1e-4), (l1 + l2) * .9995);
  if (t.lengthSq() < 1e-10) return;
  at.copy(t).normalize();
  // Desired joint position: on the plane through root->target and the bend direction.
  pole.copy(forward).addScaledVector(at, -forward.dot(at));
  if (pole.lengthSq() < 1e-8) { pole.copy(b).sub(a); pole.addScaledVector(at, -pole.dot(at)); if (pole.lengthSq() < 1e-8) pole.set(at.y, -at.x, 0); }
  pole.normalize();
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  u.copy(at).multiplyScalar(along).addScaledVector(pole, out).normalize();
  ab.copy(b).sub(a).normalize(); rotateWorld(root, q.setFromUnitVectors(ab, u));
  joint.getWorldPosition(b); end.getWorldPosition(c);
  bc.copy(c).sub(b).normalize(); v.copy(a).addScaledVector(at, d).sub(b).normalize();
  rotateWorld(joint, q.setFromUnitVectors(bc, v));
  if (weight < 1) { root.quaternion.slerpQuaternions(start, root.quaternion, weight); joint.quaternion.slerpQuaternions(mid, joint.quaternion, weight); root.updateMatrixWorld(true); }
}

const pos = new Vector3(), normal = new Vector3(), tilt = new Quaternion(), up = new Vector3(0, 1, 0), fwd = new Vector3(), rq = new Quaternion(), flat = new Quaternion(), goal = new Vector3();
/** Keeps feet on uneven ground: drops the pelvis to the lower foot, raises the other, tilts feet to the surface. */
export class FootPlanter {
  /** ground(x, z, outNormal) returns height in metres and writes the surface normal. */
  constructor({ figure, hips, legs, ground, maxStep = .4 }) {
    Object.assign(this, { figure, hips, legs, ground, maxStep }); this.pelvis = 0; this.offsets = legs.map(() => 0); this.first = true;
    // Every property this class writes, with the animated value under it and the value it left behind.
    this.touched = [hips.position, ...legs.flatMap((L) => [L.upper.quaternion, L.lower.quaternion, L.foot.quaternion])].map((now) => ({ now, animated: now.clone(), left: null }));
  }
  /** The mixer skips bones whose animated value did not change (paused, held or repeated frames). Without this, corrections would stack. */
  restore() { for (const p of this.touched) { if (p.left && p.now.equals(p.left)) p.now.copy(p.animated); p.animated.copy(p.now); } }
  remember() { for (const p of this.touched) (p.left ??= p.now.clone()).copy(p.now); }
  update(dt, weight = 1) {
    const { figure } = this; this.restore(); figure.updateMatrixWorld(true);
    const base = figure.getWorldPosition(pos).y, blend = this.first ? 1 : 1 - Math.exp(-dt * 14); this.first = false;
    let low = 0;
    this.legs.forEach((L, i) => {
      L.foot.getWorldPosition(goal);
      const want = Math.max(-this.maxStep, Math.min(this.maxStep, this.ground(goal.x, goal.z, normal) - base));
      this.offsets[i] += (want - this.offsets[i]) * blend; low = Math.min(low, this.offsets[i]);
    });
    this.pelvis = low * weight;
    if (weight <= 0) { this.remember(); return; }
    figure.getWorldQuaternion(rq); fwd.set(0, 0, 1).applyQuaternion(rq);
    // Record animated foot targets before the pelvis moves.
    this.legs.forEach((L, i) => { L.target ??= new Vector3(); L.foot.getWorldPosition(L.target); L.target.y += this.offsets[i]; L.keep ??= new Quaternion(); L.foot.getWorldQuaternion(L.keep); });
    this.hips.getWorldPosition(goal); goal.y += this.pelvis;
    m.copy(this.hips.parent.matrixWorld).invert(); this.hips.position.copy(goal.applyMatrix4(m)); this.hips.updateMatrixWorld(true);
    this.legs.forEach((L) => {
      solveTwoBone(L.upper, L.lower, L.foot, L.target, fwd, weight);
      this.ground(L.target.x, L.target.z, normal);
      tilt.setFromUnitVectors(up, normal); flat.identity().slerp(tilt, weight).multiply(L.keep);
      L.foot.getWorldQuaternion(wq); rotateWorld(L.foot, q.copy(flat).multiply(wq.invert()));
    });
    this.remember();
  }
}
