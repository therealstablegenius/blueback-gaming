// ============================================================================
// IN THE MARGIN — range-paraglider.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoParaglider.js: the FLY traversal mode — KeyV deploy, airspeed/sink polar, bank steering, orographic ridge lift + five thermal columns, returns vario climb rate, touchdown auto-stow.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoParaglider.js
import * as THREE from './three.module.js';

export class MandingoParaglider {
  constructor(scene, camera, terrainField, audioEngine) {
    this.scene = scene;
    this.camera = camera;
    this.terrain = terrainField;
    this.audio = audioEngine;

    this.deployed = false;
    this.airspeed = 16.0;
    this.bankAngle = 0;
    this.pitchAngle = -0.08;

    // 6 Sun-heated Thermal Updraft Columns across the Mandingo basins
    this.thermals = [
      { x: -120, z: -920, radius: 95, strength: 13.5 },
      { x: 160,  z: -480, radius: 110, strength: 15.0 },
      { x: -80,  z: 140,  radius: 90, strength: 12.5 },
      { x: 190,  z: 620,  radius: 120, strength: 16.5 },
      { x: -140, z: 980,  radius: 100, strength: 14.0 }
    ];

    this._buildCanopyVisuals();
    this._bindInput();
  }

  _buildCanopyVisuals() {
    this.rig = new THREE.Group();
    this.rig.visible = false;

    // Curved 7-cell paraglider wing overhead
    const wingGeo = new THREE.CylinderGeometry(4.2, 4.2, 9.5, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
    wingGeo.rotateZ(Math.PI / 2);
    wingGeo.scale(1.0, 0.35, 0.45);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xe86f2c,
      roughness: 0.6,
      side: THREE.DoubleSide
    });
    const wingMesh = new THREE.Mesh(wingGeo, wingMat);
    wingMesh.position.set(0, 4.6, -0.3);
    this.rig.add(wingMesh);

    // Suspension risers connecting wing to harness
    const lineMat = new THREE.LineBasicMaterial({ color: 0x222222 });
    const riserPts = [
      new THREE.Vector3(-0.35, 0.2, 0), new THREE.Vector3(-3.6, 4.1, -0.3),
      new THREE.Vector3(0.35, 0.2, 0),  new THREE.Vector3(3.6, 4.1, -0.3),
      new THREE.Vector3(-0.35, 0.2, 0), new THREE.Vector3(-1.5, 4.5, -0.3),
      new THREE.Vector3(0.35, 0.2, 0),  new THREE.Vector3(1.5, 4.5, -0.3)
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(riserPts);
    this.rig.add(new THREE.LineSegments(lineGeo, lineMat));

    this.scene.add(this.rig);
  }

  _bindInput() {
  }

  bindPlayer(player, traversal, rappel) {
    this.player = player;
    this.traversal = traversal;
    this.rappel = rappel;
  }

  toggleDeploy() {
    if (!this.player) return;
    if (this.deployed) {
      this.stow();
      return;
    }

    const groundY = this.terrain.sample(this.player.pos.x, this.player.pos.z);
    // Require at least 3.5m ground clearance or jump launch to inflate wing
    if (this.player.pos.y - groundY < 3.5 && this.player.grounded) {
      this.player.vel.y = 11.0;
      this.player.pos.y += 1.5;
    }

    this.traversal.releaseGrapple();
    this.traversal.isClimbing = false;
    this.rappel.detach();

    this.deployed = true;
    this.rig.visible = true;
    this.airspeed = 17.5;
    this.bankAngle = 0;
  }

  stow() {
    this.deployed = false;
    this.rig.visible = false;
    this.bankAngle = 0;
  }

  update(dt, player, keys, activeWind) {
    if (!this.deployed) return 0;

    // 1. Steering & Pitch Controls
    const targetBank = (keys['KeyA'] ? 0.72 : 0) + (keys['KeyD'] ? -0.72 : 0);
    this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, targetBank, dt * 3.5);
    // Thinner air: the International Standard Atmosphere, at the altitude on the dial. The wing has to fly faster to carry the same weight.
    const altM = player.pos.y + 950, sigma = Math.pow(1 - 2.25577e-5 * altM, 4.2559), thin = 1 / Math.sqrt(sigma);
    // A coordinated turn: rate = g tan(bank) / V, and the load on the wing goes up as 1 / cos(bank)
    const load = 1 / Math.cos(this.bankAngle);
    player.yaw += 9.81 * Math.tan(this.bankAngle) / (this.airspeed * thin) * dt;

    // Speed bar (W = dive faster / higher sink, S = flare / minimum sink)
    if (keys['KeyW']) this.airspeed = Math.min(28.0, this.airspeed + 12.0 * dt);
    else if (keys['KeyS']) this.airspeed = Math.max(10.5, this.airspeed - 12.0 * dt);
    else this.airspeed = THREE.MathUtils.lerp(this.airspeed, 16.5, dt * 1.5);

    // 2. Aerodynamic Lift Calculation (Orographic Ridge Lift + Thermal Columns)
    const { normal } = this.terrain.getNormalAndSlope(player.pos.x, player.pos.z);
    // Wind blowing uphill against a steep slope deflects upward
    const windwardFactor = Math.max(0, -(normal.x * activeWind.x + normal.z * activeWind.z));
    const groundY = this.terrain.sample(player.pos.x, player.pos.z);
    const agl = Math.max(0, player.pos.y - groundY);
    const ridgeLift = windwardFactor * 0.42 * Math.exp(-agl / 140.0);

    let thermalLift = 0;
    for (const t of this.thermals) {
      const d = Math.hypot(player.pos.x - t.x, player.pos.z - t.z);
      if (d < t.radius && agl < 780) {
        thermalLift += t.strength * (1.0 - d / t.radius);
      }
    }

    // Polar sink rate curve
    const baseSink = (-1.65 - Math.pow((this.airspeed - 14.0) * 0.14, 2)) * Math.pow(load, 1.5) * thin;
    const netVerticalVel = baseSink + ridgeLift + thermalLift;

    // 3. Integrate Airspeed + Wind Drift
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const tas = this.airspeed * thin; // true airspeed
    player.vel.x = forward.x * tas + activeWind.x * 0.65;
    player.vel.z = forward.z * tas + activeWind.z * 0.65;
    player.vel.y = THREE.MathUtils.lerp(player.vel.y, netVerticalVel, dt * 4.0);

    player.pos.addScaledVector(player.vel, dt);
    player.pos.x = THREE.MathUtils.clamp(player.pos.x, -1150, 1150);
    player.pos.z = THREE.MathUtils.clamp(player.pos.z, -1750, 1750);
    player.grounded = false;

    this.air = { tas, load, sigma, glide: tas / -baseSink, over: Math.hypot(player.vel.x, player.vel.z) / Math.max(0.1, -player.vel.y), climb: player.vel.y };

    // 4. Touchdown Auto-Stow
    const newGroundY = this.terrain.sample(player.pos.x, player.pos.z);
    if (player.pos.y <= newGroundY + player.height) {
      player.pos.y = newGroundY + player.height;
      player.vel.set(0, 0, 0);
      player.grounded = true;
      this.stow();
      return 0;
    }

    // 5. Sync Overhead Canopy Rig
    this.rig.position.copy(player.pos);
    this.rig.rotation.set(0, player.yaw, this.bankAngle);

    return player.vel.y; // what the vario really reads: the rate you are going up or down
  }
}
