// ============================================================================
// IN THE MARGIN — Mandingo Vertical Traversal (Howard's supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoVerticalTraversal.js:
// grappling hook (75 m raycast vs ecosystem colliders + terrain raymarch,
// catenary rope, reel-in, momentum release), piton wall-climbing, and ledge
// mantling onto column/hoodoo caprock. Per Howard's wiring instructions it is
// instantiated after the ecosystem, updated before ecosystem.update in the
// physics loop, and the solver's standard gravity line is gated on
// (!traversal.isClimbing && traversal.grappleState === 'IDLE').
// NOTE: one section of Howard's paste (the wall-climb block) arrived flattened;
// it was reconstructed faithfully in the saved vendor file and is carried over
// here unchanged. STATUS: integrated, NOT run-tested — pending Howard's run
// approval for his supplied code. Statically syntax-checked only.
// ============================================================================
import * as THREE from './three.module.js';

export class MandingoVerticalTraversal {
  constructor(scene, camera, terrainField, ecosystem) {
    this.scene = scene;
    this.camera = camera;
    this.terrain = terrainField;
    this.ecosystem = ecosystem;

    // Grapple State
    this.maxGrappleRange = 75.0;
    this.grappleState = 'IDLE'; // 'IDLE' | 'REELING' | 'SUSPENDED'
    this.anchorPoint = new THREE.Vector3();
    this.ropeLength = 0;
    this.targetCollider = null;

    // Piton Climbing State
    this.isClimbing = false;
    this.pitonNormal = new THREE.Vector3();
    this.pitonList = [];
    this.maxPitons = 24;

    this._initVisuals();
    this._initHUD();
    this._bindInputs();
  }

  // ==========================================================================
  // 1. ROPE CATENARY MESH, ANCHOR CLAW & PITON INSTANCES
  // ==========================================================================
  _initVisuals() {
    // Segmented rope line for real-time catenary sag & tension tautness
    this.ropeSegments = 24;
    const ropeGeo = new THREE.BufferGeometry();
    const positions = new Float32Array((this.ropeSegments + 1) * 3);
    ropeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const ropeMat = new THREE.LineBasicMaterial({
      color: 0xd9a05b, // Braided hemp/kevlar expedition cord
      linewidth: 2
    });
    this.ropeLine = new THREE.Line(ropeGeo, ropeMat);
    this.ropeLine.frustumCulled = false;
    this.ropeLine.visible = false;
    this.scene.add(this.ropeLine);

    // Grappling hook claw head at anchor point
    const hookGeo = new THREE.ConeGeometry(0.28, 0.75, 4);
    hookGeo.rotateX(Math.PI / 2);
    const hookMat = new THREE.MeshStandardMaterial({ color: 0x333840, metalness: 0.85, roughness: 0.25 });
    this.hookMesh = new THREE.Mesh(hookGeo, hookMat);
    this.hookMesh.visible = false;
    this.scene.add(this.hookMesh);

    // Instanced Iron Pitons driven into rock walls
    const pitonGeo = new THREE.CylinderGeometry(0.06, 0.02, 0.65, 6);
    pitonGeo.rotateX(Math.PI / 2);
    const pitonMat = new THREE.MeshStandardMaterial({ color: 0xb85d3b, metalness: 0.7, roughness: 0.4 });
    this.pitonInstanced = new THREE.InstancedMesh(pitonGeo, pitonMat, this.maxPitons);
    this.pitonInstanced.count = 0;
    this.scene.add(this.pitonInstanced);
  }

  // ==========================================================================
  // 2. DYNAMIC RETICLE & CLIMBING PROMPT OVERLAY
  // ==========================================================================
  _initHUD() {
    const reticle = document.createElement('div');
    reticle.id = 'grapple-reticle';
    reticle.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.45);
      border-radius: 50%; pointer-events: none; z-index: 15; transition: all 0.1s;
    `;
    document.body.appendChild(reticle);
    this.reticle = reticle;

    const prompt = document.createElement('div');
    prompt.id = 'climb-prompt';
    prompt.style.cssText = `
      position: fixed; top: 54%; left: 50%; transform: translateX(-50%);
      color: #e89b54; font-family: 'Courier New', monospace; font-size: 12px;
      font-weight: bold; text-shadow: 0 1px 4px #000; pointer-events: none; z-index: 15;
    `;
    document.body.appendChild(prompt);
    this.prompt = prompt;
  }

  _bindInputs() {
    // The game drives every key and button (expedition.js), so nothing fires twice.
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ==========================================================================
  // 3. ANALYTICAL RAYCAST AGAINST BASALT COLUMNS, HOODOOS & CLIFFS
  // ==========================================================================
  scanTarget() {
    const origin = this.camera.position.clone();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

    let bestDist = this.maxGrappleRange;
    let bestHit = null;
    let bestNormal = new THREE.Vector3(0, 1, 0);
    let bestCollider = null;

    // A. Ray-Cylinder intersection against Basalt Columns, Hoodoos & Boulders
    for (let i = 0; i < this.ecosystem.colliders.length; i++) {
      const c = this.ecosystem.colliders[i];
      const ocX = origin.x - c.x;
      const ocZ = origin.z - c.z;

      const a = dir.x * dir.x + dir.z * dir.z;
      if (a < 0.0001) continue;

      const b = 2.0 * (ocX * dir.x + ocZ * dir.z);
      const cTerm = ocX * ocX + ocZ * ocZ - c.radius * c.radius;
      const disc = b * b - 4 * a * cTerm;

      if (disc >= 0) {
        const t = (-b - Math.sqrt(disc)) / (2 * a);
        if (t > 1.5 && t < bestDist) {
          const hitY = origin.y + dir.y * t;
          if (hitY >= c.minY && hitY <= c.maxY) {
            bestDist = t;
            bestHit = origin.clone().addScaledVector(dir, t);
            bestNormal.set(bestHit.x - c.x, 0, bestHit.z - c.z).normalize();
            bestCollider = c;
          }
        }
      }
    }

    // B. Raymarch against Terrain Escarpments
    const stepSize = 1.2;
    for (let t = 2.0; t < bestDist; t += stepSize) {
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;
      const groundY = this.terrain.sample(px, pz);

      if (py <= groundY) {
        bestDist = t;
        bestHit = new THREE.Vector3(px, groundY, pz);
        bestNormal = this.terrain.getNormalAndSlope(px, pz).normal;
        bestCollider = null;
        break;
      }
    }

    return bestHit ? { point: bestHit, normal: bestNormal, distance: bestDist, collider: bestCollider } : null;
  }

  // ==========================================================================
  // 4. GRAPPLE & PITON ACTIONS
  // ==========================================================================
  fireGrapple() {
    const hit = this.scanTarget();
    if (!hit) return;

    this.isClimbing = false;
    this.grappleState = 'REELING';
    this.anchorPoint.copy(hit.point);
    this.ropeLength = hit.distance;
    this.targetCollider = hit.collider;

    this.ropeLine.visible = true;
    this.hookMesh.visible = true;
    this.hookMesh.position.copy(this.anchorPoint);
    this.hookMesh.lookAt(this.anchorPoint.clone().add(hit.normal));
  }

  releaseGrapple(jumpImpulse = false, player = null) {
    if (this.grappleState !== 'IDLE' && jumpImpulse && player) {
      player.vel.y = Math.max(player.vel.y + 11.0, 14.0);
    }
    this.grappleState = 'IDLE';
    this.ropeLine.visible = false;
    this.hookMesh.visible = false;
    this.targetCollider = null;
  }

  togglePitonClimb() {
    if (this.isClimbing) {
      this.isClimbing = false;
      return;
    }

    const hit = this.scanTarget();
    if (hit && hit.distance <= 3.6) {
      this.releaseGrapple();
      this.isClimbing = true;
      this.pitonNormal.copy(hit.normal);
      this.targetCollider = hit.collider;

      // Synthesized piton-strike foley (Howard's wiring note: the strike call
      // lives inside togglePitonClimb; audioEngine is injected by the game).
      if (this.audioEngine && this.audioEngine.playPitonStrike) this.audioEngine.playPitonStrike();

      // Drive visual piton into the rock surface
      if (this.pitonList.length < this.maxPitons) {
        const dummy = new THREE.Object3D();
        dummy.position.copy(hit.point).addScaledVector(hit.normal, 0.15);
        dummy.lookAt(hit.point.clone().add(hit.normal));
        dummy.updateMatrix();
        this.pitonInstanced.setMatrixAt(this.pitonList.length, dummy.matrix);
        this.pitonList.push(hit.point.clone());
        this.pitonInstanced.count = this.pitonList.length;
        this.pitonInstanced.instanceMatrix.needsUpdate = true;
      }
    }
  }

  // ==========================================================================
  // 5. PHYSICS INTEGRATION & ROPE CATENARY SOLVER
  // ==========================================================================
  update(dt, elapsed, player, keys) {
    const target = this.scanTarget();

    // Update Reticle & Context Prompts
    if (this.isClimbing) {
      this.reticle.style.borderColor = '#4cd97b';
      this.reticle.style.transform = 'translate(-50%, -50%) scale(1.2)';
      this.prompt.textContent = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'DRAG ↕ CLIMB  |  DRAG ↔ SHIMMY  |  JUMP: MANTLE  |  PITON: DETACH' : '[W/S] CLIMB  |  [A/D] SHIMMY  |  [SPACE] MANTLE  |  [F] DETACH';
    } else if (this.grappleState !== 'IDLE') {
      this.reticle.style.borderColor = '#e89b54';
      this.prompt.textContent = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'JUMP: VAULT RELEASE  |  GRAPPLE: DETACH' : '[SPACE] VAULT RELEASE  |  [RIGHT-CLICK / R] DETACH';
    } else if (target) {
      this.reticle.style.borderColor = '#e89b54';
      this.reticle.style.transform = 'translate(-50%, -50%) scale(1.35)';
      this.prompt.textContent = target.distance <= 3.6
        ? `[F] DRIVE PITON (${target.distance.toFixed(1)}m)  |  [LMB / E] GRAPPLE`
        : `[LMB / E] GRAPPLE ANCHOR (${target.distance.toFixed(1)}m)`;
    } else {
      this.reticle.style.borderColor = 'rgba(255,255,255,0.4)';
      this.reticle.style.transform = 'translate(-50%, -50%) scale(1.0)';
      this.prompt.textContent = '';
    }

    // A. Grapple Winch & Pendulum Constraint
    if (this.grappleState === 'REELING') {
      const toAnchor = this.anchorPoint.clone().sub(player.pos);
      const dist = toAnchor.length();

      if (dist < 2.6 || player.stamina <= 2) {
        // Auto-transition to wall climb if near a spire/cliff
        this.releaseGrapple(false);
        this.togglePitonClimb();
      } else {
        const pullDir = toAnchor.normalize();
        const reelSpeed = keys['ShiftLeft'] ? 36.0 : 25.0;
        player.vel.lerp(pullDir.multiplyScalar(reelSpeed), dt * 6.5);
        player.grounded = false;
        player.stamina = Math.max(0, player.stamina - 6.0 * dt);

        if (keys['Space']) {
          this.releaseGrapple(true, player);
        }
      }
    }

    // B. Piton Wall-Climbing & Ledge Mantling Physics
    if (this.isClimbing) {
      player.grounded = false;
      player.vel.set(0, 0, 0);

      const climbSpeed = keys['ShiftLeft'] ? 9.5 : 5.5;
      const wallRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), this.pitonNormal).normalize();

      // On a terrain face there is no column to hug: go up and down the face itself, and stand up where it eases off.
      if (!this.targetCollider) {
        const { normal, slopeDeg } = this.terrain.getNormalAndSlope(player.pos.x, player.pos.z), flat = Math.hypot(normal.x, normal.z);
        const go = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
        if (flat > 0.01) { this.pitonNormal.copy(normal); const run = climbSpeed * dt * Math.max(0.15, normal.y) * go; player.pos.x -= normal.x / flat * run; player.pos.z -= normal.z / flat * run; }
        player.pos.y = this.terrain.sample(player.pos.x, player.pos.z) + player.height + 0.02;
        if (go) player.stamina = Math.max(0, player.stamina - 8.5 * dt);
        if (slopeDeg < 24) { this.eased = (this.eased || 0) + dt; if (this.eased > 0.35) { this.eased = 0; this.isClimbing = false; player.grounded = true; } } else this.eased = 0;
      } else if (keys['KeyW']) {
        player.pos.y += climbSpeed * dt;
        player.stamina = Math.max(0, player.stamina - 8.5 * dt);
      }
      if (keys['KeyS'] && this.targetCollider) {
        player.pos.y -= climbSpeed * dt;
        if (player.pos.y <= this.terrain.sample(player.pos.x, player.pos.z) + player.height) { this.isClimbing = false; player.grounded = true; }
      }
      if (keys['KeyA']) {
        player.pos.addScaledVector(wallRight, -climbSpeed * 0.75 * dt);
        player.stamina = Math.max(0, player.stamina - 5.0 * dt);
      }
      if (keys['KeyD']) {
        player.pos.addScaledVector(wallRight, climbSpeed * 0.75 * dt);
        player.stamina = Math.max(0, player.stamina - 5.0 * dt);
      }

      // Keep player hugged against the rock/column surface & update normal on cylindrical spires
      if (this.targetCollider) {
        const c = this.targetCollider;
        const radial = new THREE.Vector3(player.pos.x - c.x, 0, player.pos.z - c.z);
        if (radial.lengthSq() > 0.001) {
          this.pitonNormal.copy(radial.normalize());
          player.pos.x = c.x + this.pitonNormal.x * (c.radius + 0.85);
          player.pos.z = c.z + this.pitonNormal.z * (c.radius + 0.85);
        }

        // Ledge Mantle check when reaching top of Basalt Column or Sandstone Hoodoo
        if (player.pos.y >= c.maxY - 0.6) {
          this.isClimbing = false;
          player.pos.y = c.maxY + player.height + 0.3;
          player.pos.addScaledVector(this.pitonNormal, -(0.85 + Math.min(c.radius * 0.7, 2.2))); // Step onto the caprock
          player.vel.y = 0;
        }
      }

      // Leap off wall with Space
      if (keys['Space']) {
        this.isClimbing = false;
        player.vel.copy(this.pitonNormal).multiplyScalar(12.0);
        player.vel.y = 13.5;
      }

      // Drop if stamina exhausted
      if (player.stamina <= 0) {
        this.isClimbing = false;
      }
    }

    // C. Render Dynamic Rope Catenary Curve
    if (this.ropeLine.visible) {
      const handOrigin = player.pos.clone()
        .add(new THREE.Vector3(0, -0.45, 0))
        .add(new THREE.Vector3(0.35, 0, -0.5).applyQuaternion(this.camera.quaternion));
      const posAttr = this.ropeLine.geometry.attributes.position;
      const dist = handOrigin.distanceTo(this.anchorPoint);
      const sagAmount = Math.max(0.15, (dist * 0.04) * Math.sin(elapsed * 14.0) * 0.25 + 0.35);

      for (let i = 0; i <= this.ropeSegments; i++) {
        const t = i / this.ropeSegments;
        const pt = new THREE.Vector3().lerpVectors(handOrigin, this.anchorPoint, t);
        // Parabolic rope sag peaking at midpoint
        pt.y -= Math.sin(t * Math.PI) * sagAmount;
        posAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      posAttr.needsUpdate = true;
    }
  }
}
