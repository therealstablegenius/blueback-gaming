// ============================================================================
// IN THE MARGIN — range-rappel.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoRappelController.js: belay rappel — KeyG stake anchor, S rope feed (120 m max), W jumar ascent, Shift friction brake, Space wall kick-off, wind pendulum sway, radial tether constraint, auto-detach.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoRappelController.js
import * as THREE from './three.module.js';

export class MandingoRappelController {
  constructor(scene, terrainField, audioEngine) {
    this.scene = scene;
    this.terrain = terrainField;
    this.audio = audioEngine;

    this.isRappelling = false;
    this.anchorPos = new THREE.Vector3();
    this.wallNormal = new THREE.Vector3();
    this.tetherLength = 0;
    this.maxRopeLength = 120.0;

    // Visual Belay Line & Anchor Stake
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const mat = new THREE.LineBasicMaterial({ color: 0xe85d3f });
    this.line = new THREE.Line(geo, mat);
    this.line.frustumCulled = false;
    this.line.visible = false;
    this.scene.add(this.line);

    const stakeGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8);
    const stakeMat = new THREE.MeshStandardMaterial({ color: 0xd9a05b, metalness: 0.8, roughness: 0.3 });
    this.stakeMesh = new THREE.Mesh(stakeGeo, stakeMat);
    this.stakeMesh.visible = false;
    this.scene.add(this.stakeMesh);

    window.addEventListener('keydown', (e) => {
      if (!document.pointerLockElement) return;
      if (e.code === 'KeyG') this.toggleRappel();
    });
  }

  bindPlayer(player, traversal) {
    this.player = player;
    this.traversal = traversal;
  }

  toggleRappel() {
    if (!this.player) return;

    if (this.isRappelling) {
      this.detach();
      return;
    }

    // Anchor belay stake at player's feet or nearest ledge
    const groundY = this.terrain.sample(this.player.pos.x, this.player.pos.z);
    const { normal } = this.terrain.getNormalAndSlope(this.player.pos.x, this.player.pos.z);

    this.traversal.releaseGrapple();
    this.traversal.isClimbing = false;

    this.isRappelling = true;
    this.anchorPos.set(this.player.pos.x, Math.max(groundY + 0.3, this.player.pos.y - 1.2), this.player.pos.z);
    this.wallNormal.copy(normal);
    this.tetherLength = 2.0;

    this.line.visible = true;
    this.stakeMesh.visible = true;
    this.stakeMesh.position.copy(this.anchorPos);
    this.audio.playPitonStrike();
  }

  detach() {
    this.isRappelling = false;
    this.line.visible = false;
    this.stakeMesh.visible = false;
  }

  update(dt, keys, activeWind) {
    if (!this.isRappelling || !this.player) return;

    // Feed out rope (S) or Ascend Jumar (W)
    const feedRate = keys['ShiftLeft'] ? 2.5 : 14.0; // Shift engages belay friction brake
    if (keys['KeyS']) {
      this.tetherLength = Math.min(this.maxRopeLength, this.tetherLength + feedRate * dt);
    }
    if (keys['KeyW']) {
      this.tetherLength = Math.max(1.5, this.tetherLength - 8.5 * dt);
      this.player.stamina = Math.max(0, this.player.stamina - 6.0 * dt);
    }

    // Pendulum gravity + wind sway while suspended
    this.player.vel.y -= 24.0 * dt;
    this.player.vel.x += activeWind.x * 0.18 * dt;
    this.player.vel.z += activeWind.z * 0.18 * dt;

    // Lateral pendulum swing with A / D
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.traversal.camera.quaternion);
    camRight.y = 0;
    camRight.normalize();
    if (keys['KeyA']) this.player.vel.addScaledVector(camRight, -10.0 * dt);
    if (keys['KeyD']) this.player.vel.addScaledVector(camRight, 10.0 * dt);

    // Wall kick-off jump with Space
    if (keys['Space']) {
      this.player.vel.y = 9.0;
      this.player.vel.addScaledVector(this.wallNormal, 11.0);
    }

    // Enforce Radial Rope Tension Constraint
    const offset = this.player.pos.clone().sub(this.anchorPos);
    const dist = offset.length();
    if (dist > this.tetherLength) {
      const dir = offset.normalize();
      this.player.pos.copy(this.anchorPos).addScaledVector(dir, this.tetherLength);

      // Cancel outward radial velocity
      const radialVel = this.player.vel.dot(dir);
      if (radialVel > 0) {
        this.player.vel.addScaledVector(dir, -radialVel);
      }
      this.player.vel.multiplyScalar(0.96);
    }

    // Auto-detach when safely grounded at bottom of cliff
    const groundY = this.terrain.sample(this.player.pos.x, this.player.pos.z);
    if (this.player.pos.y <= groundY + this.player.height + 0.1 && this.tetherLength > 4.0) {
      this.detach();
    }

    // Update rope line geometry
    const posAttr = this.line.geometry.attributes.position;
    posAttr.setXYZ(0, this.anchorPos.x, this.anchorPos.y, this.anchorPos.z);
    posAttr.setXYZ(1, this.player.pos.x, this.player.pos.y - 0.5, this.player.pos.z);
    posAttr.needsUpdate = true;
  }
}
