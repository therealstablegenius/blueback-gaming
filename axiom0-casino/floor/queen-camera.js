/** Over the shoulder: Howard's ThirdPersonCameraRig (2026-12-22). Shoulder swap, aim zoom, recoil, wider view at speed, never inside a wall. */
import * as THREE from './three.module.js';
import { rayHit } from './queen-ballistics.js';
const L = THREE.MathUtils.lerp, C = THREE.MathUtils.clamp, E = new THREE.Euler(0, 0, 0, 'YXZ'), R = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
export class QueenCamera {
  constructor(camera, { still = false } = {}) { Object.assign(this, { camera, still, yaw: 0, pitch: -0.1, side: 1, x: 0.62, d: 3.4, fov: 62, kick: 0, kickY: 0, shake: 0, aim: false }); }
  look(dx, dy, k = 0.0022) { this.yaw -= dx * k; this.pitch = C(this.pitch - dy * k, -1.15, 1.1); }
  recoil(k = 1) { this.kick += 0.022 * k; this.kickY += (Math.random() - 0.5) * 0.014 * k; this.rumble(0.02 * k); }
  rumble(n) { if (!this.still) this.shake = Math.min(0.3, this.shake + n); }
  /** s: { speed, wall, hook, glide, far: extra distance, solids }. */
  update(dt, at, s) {
    const k = (n) => Math.min(1, dt * n), aim = this.aim && !s.glide; this.kick = L(this.kick, 0, k(14)); this.kickY = L(this.kickY, 0, k(14)); this.shake = L(this.shake, 0, k(10)); const tall = innerHeight > innerWidth, off = aim ? { x: 0.5, y: 1.6, z: 1.55 } : { x: tall ? 0.36 : 0.6, y: 1.56, z: 3.3 + (s.far || 0) }; this.x = L(this.x, off.x * this.side, k(11)); E.set(this.pitch + this.kick, this.yaw + this.kickY, 0, 'YXZ'); this.camera.quaternion.setFromEuler(E); R.set(1, 0, 0).applyQuaternion(this.camera.quaternion); B.set(0, 0, 1).applyQuaternion(this.camera.quaternion);
    P.set(at.x, at.y + off.y, at.z); const side = rayHit(P, R.clone().multiplyScalar(Math.sign(this.x) || 1), s.solids || [], Math.abs(this.x) + 0.25); P.addScaledVector(R, side ? Math.sign(this.x) * Math.max(0, side.d - 0.25) : this.x); const h = rayHit(P, B, s.solids || [], off.z + 0.35), want = h ? Math.max(0.5, h.d - 0.28) : off.z; this.d = L(this.d, want, k(want < this.d ? 24 : 7)); this.camera.position.copy(P).addScaledVector(B, this.d); if (this.shake > 0.001) { this.camera.position.x += (Math.random() - 0.5) * this.shake; this.camera.position.y += (Math.random() - 0.5) * this.shake; }
    const f = (aim ? 44 : Math.min(80, 62 + Math.min(8, s.speed * 0.7) + (this.still ? 0 : s.wall ? 7 : s.hook ? 9 : s.glide ? 10 : 0))) + (tall ? 12 : 0); this.fov = L(this.fov, f, k(7)); if (Math.abs(this.camera.fov - this.fov) > 0.05) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  }
}
