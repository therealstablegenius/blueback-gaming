/**
 * ============================================================================
 * BLUEBACK GAMING — AEROSPACE 3D ASSET & HARDPOINT RIGGING ENGINE
 * ============================================================================
 * Binds NASA-3D-Resources (.glb) or procedural spacecraft meshes directly to
 * HyperAerospaceCore 6-DOF state vectors, GNC gimbal commands, and telemetry.
 */
import * as THREE from './three.module.js';
import { GLTFLoader } from './gltf.js'; // the repo's bundled loader (deploy/build-casino.mjs builds it from gltf-src.js)

export class AerospaceAssetRig {
  constructor(scene, physicsCore) {
    this.scene = scene;
    this.core = physicsCore;
    this.loader = new GLTFLoader();

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.meshContainer = new THREE.Group();
    this.root.add(this.meshContainer);

    this.thrusters = [];
    this._tempVec = new THREE.Vector3();
    this._tempQuat = new THREE.Quaternion();
  }

  /**
   * Loads a NASA .glb model, normalizes scale to exact real-world meters,
   * upgrades materials to aerospace PBR, and attaches engine gimbal hardpoints.
   */
  async loadNASAAsset(glbUrl, targetLengthMeters = 37.2, hardpointDefs = []) {
    const gltf = await this.loader.loadAsync(glbUrl);
    const model = gltf.scene;

    // Normalize bounding box to true aerospace metric dimensions
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1.0;
    const scaleFactor = targetLengthMeters / maxDim;
    model.scale.setScalar(scaleFactor);

    // Center model at vehicle Center of Mass (CoM)
    box.setFromObject(model);
    const center = new THREE.Vector3();
    box.getCenter(center);
    model.position.sub(center);

    // Upgrade textures/materials for orbital solar illumination
    model.traverse((child) => {
      if (child.isMesh && child.material) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material.envMapIntensity = 1.4;
        child.material.needsUpdate = true;
      }
    });

    this.meshContainer.add(model);

    // Attach propulsion & RCS hardpoints
    for (const hp of hardpointDefs) {
      this.attachThrusterHardpoint(hp);
    }

    return this.root;
  }

  /**
   * Creates a gimbaled thruster nozzle + volumetric blackbody exhaust cone
   */
  attachThrusterHardpoint({
    name = 'MainEngine',
    position = [0, -18.0, 0],
    direction = [0, -1, 0],
    maxRadius = 1.2,
    maxLength = 14.0,
    colorHex = 0x55aaff,
  }) {
    const mount = new THREE.Group();
    mount.name = name;
    mount.position.set(position[0], position[1], position[2]);

    const geom = new THREE.ConeGeometry(maxRadius, maxLength, 24, 1, true);
    geom.translate(0, -maxLength * 0.5, 0);

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const plumeMesh = new THREE.Mesh(geom, mat);
    const dir = new THREE.Vector3(...direction).normalize();
    plumeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);

    mount.add(plumeMesh);
    this.root.add(mount);

    this.thrusters.push({
      mount,
      plumeMesh,
      material: mat,
      maxLength,
    });
  }

  /**
   * Zero-allocation per-frame sync between HyperAerospaceCore and Three.js
   */
  syncVisuals(elapsedTimeSec) {
    const s = this.core.state;

    // 1. Apply 6-DOF position & attitude quaternion
    this.root.position.set(s[0], s[1], s[2]);
    this.root.quaternion.set(s[7], s[8], s[9], s[6]); // Three.js uses (x, y, z, w)

    // 2. Compute normalized throttle ratio from GNC command force
    const fx = this.core.force[0];
    const fy = this.core.force[1];
    const fz = this.core.force[2];
    const thrustMag = Math.hypot(fx, fy, fz);
    const throttle = Math.min(1.0, thrustMag / Math.max(1.0, this.core.maxThrust));

    // 3. Drive thruster gimbal angle & Mach shock-diamond flicker
    const flicker = 0.94 + 0.06 * Math.sin(elapsedTimeSec * 95.0);
    for (let i = 0; i < this.thrusters.length; i++) {
      const t = this.thrusters[i];
      if (throttle > 0.01) {
        t.material.opacity = Math.min(0.92, throttle * 0.85 * flicker);
        t.plumeMesh.scale.set(
          0.7 + 0.3 * throttle,
          throttle * flicker,
          0.7 + 0.3 * throttle
        );
        // Subtle TVC (Thrust Vector Control) gimbal deflection from GNC lateral forces
        t.mount.rotation.z = THREE.MathUtils.clamp(-fx / this.core.maxThrust, -0.18, 0.18);
        t.mount.rotation.x = THREE.MathUtils.clamp(fz / this.core.maxThrust, -0.18, 0.18);
      } else {
        t.material.opacity = 0.0;
      }
    }
  }
}
