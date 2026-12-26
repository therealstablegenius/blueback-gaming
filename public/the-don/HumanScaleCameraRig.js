import * as T from '../casino-floor/three.module.js';

// Metres, +Y up, the existing Blueback fleet points along local -Z.
const presets = {
  ground: [1.22, .15, 2.6, 6.8, 1.1, 8, 60],
  sub: [1.15, .85, 3.2, 9.5, .5, 10, 62],
  air: [1.28, 1.1, 3.8, 13.5, .8, 16, 65]
};
export class HumanScaleCameraRig {
  constructor(camera, {reducedMotion = false} = {}) {
    this.camera = camera;
    this.reducedMotion = reducedMotion;
    this.mode = 'chase';
    this.eye = new T.Vector3();
    this.target = new T.Vector3();
    this.look = new T.Vector3();
    this.position = new T.Vector3();
    this.orientation = new T.Quaternion();
    camera.near = .1;
    camera.far = 2500;
    camera.updateProjectionMatrix();
  }
  reset(mode = 'chase') {
    this.mode = mode;
    this.initialized = false;
  }
  toggleView() {
    this.reset(this.mode === 'chase' ? 'cockpit' : 'chase');
    return this.mode;
  }
  update(vehicle, domain = 'air', dt = .016, paceRatio = 0) {
    const [y, z, height, distance, focusY, lead, fov] = presets[domain] || presets.air;
    const {camera, position, orientation, eye, target, look} = this;
    const snap = !this.initialized || this.reducedMotion;
    const elapsed = T.MathUtils.clamp(dt, 0, .1);
    const wide = Math.max(0, 1 - camera.aspect);
    const desired = fov + wide * 20 + (this.reducedMotion ? 0 : T.MathUtils.clamp(paceRatio, 0, 1) * 6);
    if (Math.abs(camera.fov - desired) > .05) {
      camera.fov = T.MathUtils.lerp(camera.fov, desired, snap ? 1 : 1 - Math.exp(-6 * elapsed));
      camera.updateProjectionMatrix();
    }
    vehicle.getWorldPosition(position);
    vehicle.getWorldQuaternion(orientation);
    camera.up.set(0, 1, 0);
    if (this.mode === 'cockpit') {
      if (vehicle.userData.cockpitEye) eye.copy(vehicle.userData.cockpitEye);
      else eye.set(0, y, -z);
      camera.position.copy(eye.applyQuaternion(orientation).add(position));
      target.set(0, focusY, -lead).applyQuaternion(orientation).add(position);
      if (!this.reducedMotion) camera.up.applyQuaternion(orientation);
      camera.lookAt(target);
    } else {
      // Stabilize the horizon. Widen the trailing distance for narrow screens.
      eye.set(0, height, distance * (1 + wide * .85)).applyQuaternion(orientation).add(position);
      target.set(0, focusY, -lead).applyQuaternion(orientation).add(position);
      const alpha = snap ? 1 : 1 - Math.exp(-10 * elapsed);
      camera.position.lerp(eye, alpha);
      look.lerp(target, alpha);
      camera.lookAt(look);
    }
    this.initialized = true;
  }
}
