// Build-time entry (deploy/build-casino.mjs bundles it to casino-floor/axiom-ik.js; 'three' stays
// external -> ./three.module.js). Inverse kinematics for skinned limbs.
// Run after the AnimationMixer update and before render. Assumes uniform bone scale.
import { Quaternion, Vector3 } from 'three';
export { CCDIKSolver } from '../../node_modules/three/examples/jsm/animation/CCDIKSolver.js';

const a = new Vector3(), b = new Vector3(), c = new Vector3(), t = new Vector3();
const u = new Vector3(), v = new Vector3(), axis = new Vector3(), pv = new Vector3();
const delta = new Quaternion(), world = new Quaternion(), parent = new Quaternion();
const upper0 = new Quaternion(), lower0 = new Quaternion();
const EPS = 1e-5;
const clamp1 = (x) => Math.min(1, Math.max(-1, x));
const pos = (bone, out) => out.setFromMatrixPosition(bone.matrixWorld);

// Apply a world-space rotation to a bone about its own origin, then refresh its subtree.
function rotateWorld(bone, q) {
  bone.getWorldQuaternion(world);
  if (bone.parent) bone.parent.getWorldQuaternion(parent).invert(); else parent.identity();
  bone.quaternion.copy(parent.multiply(q).multiply(world)).normalize();
  bone.updateWorldMatrix(false, true);
}

/**
 * Analytic two-bone IK (hip-knee-ankle or shoulder-elbow-wrist).
 * target/pole are world-space Vector3; pole picks the side the knee/elbow bends toward.
 * Returns false (pose untouched) for degenerate limbs.
 */
export function solveTwoBoneIK(upper, lower, end, target, { pole = null, weight = 1 } = {}) {
  if (weight <= 0) return false;
  upper.updateWorldMatrix(true, true);
  pos(upper, a); pos(lower, b); pos(end, c);
  const lab = a.distanceTo(b), lbc = b.distanceTo(c);
  t.subVectors(target, a);
  if (lab < EPS || lbc < EPS || t.lengthSq() < EPS * EPS) return false;
  upper0.copy(upper.quaternion); lower0.copy(lower.quaternion);
  const reach = Math.min(Math.max(t.length(), Math.abs(lab - lbc) + EPS), lab + lbc - EPS);

  // Bend axis: the limb plane, or the pole plane when the limb is straight.
  u.subVectors(c, a).normalize(); v.subVectors(b, a).normalize();
  axis.crossVectors(u, v);
  if (axis.lengthSq() < 1e-8) {
    if (pole) pv.subVectors(pole, a); else pv.set(0, 0, 1);
    axis.crossVectors(u, pv);
    if (axis.lengthSq() < 1e-8) axis.crossVectors(u, pv.set(1, 0, 0));
  }
  axis.normalize();
  const rootNow = Math.acos(clamp1(u.dot(v)));
  const rootWanted = Math.acos(clamp1((lab * lab + reach * reach - lbc * lbc) / (2 * lab * reach)));
  const kneeNow = Math.acos(clamp1(u.subVectors(a, b).normalize().dot(v.subVectors(c, b).normalize())));
  const kneeWanted = Math.acos(clamp1((lab * lab + lbc * lbc - reach * reach) / (2 * lab * lbc)));
  rotateWorld(upper, delta.setFromAxisAngle(axis, rootWanted - rootNow));
  rotateWorld(lower, delta.setFromAxisAngle(axis, kneeWanted - kneeNow));

  // Aim the whole limb at the target.
  pos(lower, b); pos(end, c);
  rotateWorld(upper, delta.setFromUnitVectors(u.subVectors(c, a).normalize(), v.copy(t).normalize()));

  // Twist about the root-target axis so the middle joint faces the pole.
  if (pole) {
    pos(lower, b);
    axis.copy(t).normalize();
    u.subVectors(b, a).addScaledVector(axis, -u.dot(axis));
    v.subVectors(pole, a).addScaledVector(axis, -v.dot(axis));
    if (u.lengthSq() > 1e-10 && v.lengthSq() > 1e-10) {
      const angle = Math.atan2(pv.crossVectors(u, v).dot(axis), u.dot(v));
      rotateWorld(upper, delta.setFromAxisAngle(axis, angle));
    }
  }
  if (weight < 1) {
    upper.quaternion.slerpQuaternions(upper0, delta.copy(upper.quaternion), weight);
    lower.quaternion.slerpQuaternions(lower0, delta.copy(lower.quaternion), weight);
    upper.updateWorldMatrix(false, true);
  }
  return true;
}

const footTarget = new Vector3(), footPole = new Vector3(), footPos = new Vector3();
/**
 * Keep an animated foot on uneven ground: only lifts a foot that is below ground + ankleHeight.
 * groundHeight(x, z) is supplied by the game; forward is the character's facing direction.
 */
export function plantFoot({ hip, knee, foot }, groundHeight, { ankleHeight = 0.08, forward, weight = 1 } = {}) {
  foot.updateWorldMatrix(true, false);
  pos(foot, footPos);
  const floor = groundHeight(footPos.x, footPos.z) + ankleHeight;
  if (!(footPos.y < floor)) return false;
  footTarget.set(footPos.x, floor, footPos.z);
  let pole = null;
  if (forward) pole = footPole.setFromMatrixPosition(knee.matrixWorld).add(forward);
  return solveTwoBoneIK(hip, knee, foot, footTarget, { pole, weight });
}
