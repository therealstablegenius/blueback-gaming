import * as THREE from './three.module.js';

/**
 * The Guillotine Room prop for THE UNDERGROUND (fiction; the condemned is a practice mannequin on screen, no gore).
 * Gravity-accelerated blade, trigger release, modular prop detachment, rigid-body tumble, and an instanced spark pool.
 * Wired by the Execution Rooms: ExecutionRooms.carryOut() is called when the blade reaches the frame.
 */
export class GuillotineSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.gravity = options.gravity ?? 24.0;
    this.dropHeight = options.dropHeight ?? 4.2;
    this.impactHeight = options.impactHeight ?? 1.15;
    this.onImpact = options.onImpact || null;
    this.state = 'ARMED';
    this.bladeY = this.dropHeight;
    this.bladeVelocity = 0;
    this.target = null;
    this.propPhysics = { active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), angVel: new THREE.Vector3(), radius: 0.14, restitution: 0.35, friction: 0.82 };
    this.maxParticles = 300;
    this.particles = [];
    this._dummy = new THREE.Object3D();
    this._initParticles();
    this.group = new THREE.Group();
    this._buildGuillotineMesh();
    this.scene.add(this.group);
  }
  _buildGuillotineMesh() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x22252a, metalness: 0.85, roughness: 0.25 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.95, roughness: 0.12 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 3.2), woodMat); base.position.y = 0.125; base.castShadow = base.receiveShadow = true; this.group.add(base);
    const catchBin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.65), woodMat); catchBin.position.set(0, 0.45, 0.65); this.group.add(catchBin);
    const postGeo = new THREE.BoxGeometry(0.18, 4.8, 0.22);
    const leftPost = new THREE.Mesh(postGeo, woodMat); leftPost.position.set(-0.55, 2.5, 0);
    const rightPost = new THREE.Mesh(postGeo, woodMat); rightPost.position.set(0.55, 2.5, 0); this.group.add(leftPost, rightPost);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 0.3), woodMat); cap.position.set(0, 4.9, 0); this.group.add(cap);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.55, 0.14), woodMat); frame.position.set(0, this.impactHeight, 0); this.group.add(frame);
    this.bladeAssembly = new THREE.Group(); this.bladeAssembly.position.set(0, this.bladeY, 0);
    const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.08), ironMat); counterweight.position.y = 0.28; this.bladeAssembly.add(counterweight);
    const shape = new THREE.Shape(); shape.moveTo(-0.42, 0.15); shape.lineTo(0.42, 0.15); shape.lineTo(0.42, -0.25); shape.lineTo(-0.42, -0.02); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 }); geo.center();
    const blade = new THREE.Mesh(geo, steelMat); blade.castShadow = true; this.bladeAssembly.add(blade); this.group.add(this.bladeAssembly);
  }
  _initParticles() {
    const geo = new THREE.BoxGeometry(0.03, 0.03, 0.03), mat = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff5500, roughness: 0.3 });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, this.maxParticles); this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(this.particleMesh);
    const d = new THREE.Object3D(); d.scale.set(0, 0, 0); d.updateMatrix();
    for (let i = 0; i < this.maxParticles; i++) { this.particleMesh.setMatrixAt(i, d.matrix); this.particles.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, maxLife: 1.2 }); }
  }
  loadTarget(dummyRoot, detachableTop) { this.target = { root: dummyRoot, topPart: detachableTop, isDetached: false }; this.propPhysics.active = false; }
  releaseBlade() { if (this.state !== 'ARMED') return; this.state = 'DROPPING'; this.bladeVelocity = 0; }
  resetBlade() { this.state = 'ARMED'; this.bladeY = this.dropHeight; this.bladeVelocity = 0; this.bladeAssembly.position.y = this.bladeY; }
  _triggerDetachment() {
    if (!this.target || this.target.isDetached) return; this.target.isDetached = true;
    const top = this.target.topPart, wp = new THREE.Vector3(), wq = new THREE.Quaternion(); top.getWorldPosition(wp); top.getWorldQuaternion(wq);
    this.scene.attach(top); top.position.copy(wp); top.quaternion.copy(wq);
    const pp = this.propPhysics; pp.active = true; pp.pos.copy(wp);
    pp.vel.set((Math.random() - 0.5) * 0.8, 1.6, 2.4 + Math.random() * 0.8); pp.angVel.set(8 + Math.random() * 4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    this._spawnImpactBurst(wp, 120); if (this.onImpact) this.onImpact();
  }
  _spawnImpactBurst(origin, count) {
    let n = 0; for (let i = 0; i < this.maxParticles && n < count; i++) { const p = this.particles[i]; if (p.active) continue; p.active = true; p.pos.copy(origin); const z = Math.random() > 0.35 ? 1 : -1;
      p.vel.set((Math.random() - 0.5) * 2.5, Math.random() * 3.5 + 0.5, z * (1.5 + Math.random() * 4)); p.life = 0; p.maxLife = 0.8 + Math.random() * 0.8; n++; }
  }
  update(dt) {
    if (this.state === 'DROPPING') {
      this.bladeVelocity += this.gravity * dt; this.bladeY -= this.bladeVelocity * dt;
      if (this.bladeY <= this.impactHeight + 0.08 && this.target && !this.target.isDetached) this._triggerDetachment();
      if (this.bladeY <= this.impactHeight - 0.12) { this.bladeY = this.impactHeight - 0.12; this.bladeVelocity = 0; this.state = 'IMPACTED'; }
      this.bladeAssembly.position.y = this.bladeY;
    }
    if (this.propPhysics.active && this.target) {
      const pp = this.propPhysics, top = this.target.topPart; pp.vel.y -= 9.81 * dt; pp.pos.addScaledVector(pp.vel, dt);
      top.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pp.angVel.x * dt, pp.angVel.y * dt, pp.angVel.z * dt)));
      const floorY = 0.25 + pp.radius;
      if (pp.pos.y <= floorY) { pp.pos.y = floorY; pp.vel.y = Math.abs(pp.vel.y) > 0.4 ? -pp.vel.y * pp.restitution : 0; pp.vel.x *= pp.friction; pp.vel.z *= pp.friction; pp.angVel.multiplyScalar(0.85); }
      top.position.copy(pp.pos);
    }
    const d = this._dummy;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i]; if (!p.active) continue; p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; d.scale.set(0, 0, 0); }
      else { p.vel.y -= 9.81 * dt; p.pos.addScaledVector(p.vel, dt); if (p.pos.y <= 0.26) { p.pos.y = 0.26; p.vel.set(0, 0, 0); d.scale.set(1.2, 0.2, 1.2); } else { const k = 1 - (p.life / p.maxLife) * 0.5; d.scale.set(k, k, k); } d.position.copy(p.pos); }
      d.updateMatrix(); this.particleMesh.setMatrixAt(i, d.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
  }
}
