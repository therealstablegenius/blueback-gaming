/** Hands where they belong: two-bone reach from Howard's TraversalIKSolver (2026-12-22), for limbs that hang down their own -y. */
import * as THREE from './three.module.js';
const S = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), W = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
const point = (joint, dir, k) => { joint.parent.getWorldQuaternion(W).invert(); Q.setFromUnitVectors(DOWN, dir.clone().normalize().applyQuaternion(W)); joint.quaternion.slerp(Q, k); joint.updateMatrixWorld(true); };
/** Bends root and mid so the end of the limb reaches target, with the elbow or knee toward pole. k blends from the pose it had. */
export function reach(root, mid, target, pole, a, b, k = 1) {
  root.parent.updateWorldMatrix(true, false); root.updateMatrixWorld(true); root.getWorldPosition(S); D.subVectors(target, S); const d = Math.max(Math.abs(a - b) + 0.02, Math.min((a + b) * 0.995, D.length())); D.normalize(); const c = (a * a + d * d - b * b) / (2 * a * d), h = Math.sqrt(Math.max(0, 1 - c * c)) * a;
  P.subVectors(pole, S); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-6) P.set(0, 0, 1); P.normalize(); E.copy(S).addScaledVector(D, c * a).addScaledVector(P, h); point(root, E.clone().sub(S), k); const m = mid.getWorldPosition(new THREE.Vector3()); point(mid, target.clone().sub(m), k);
}
