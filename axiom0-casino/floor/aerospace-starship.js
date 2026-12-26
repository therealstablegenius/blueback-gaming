/**
 * ============================================================================
 * BLUEBACK GAMING — SPACEX-STYLE PROCEDURAL ORBITAL VEHICLE & FLAP RIG · Howard Rice
 * ============================================================================
 * Generates a 50m stainless-steel spacecraft with ceramic TPS heat-shield,
 * articulated forward/aft aerodynamic flaps, and gimbaled engine bells.
 * An original procedural shape: no real company's markings or names.
 */
import * as THREE from './three.module.js';

export class ProceduralStarshipRig {
  constructor(scene, physicsCore) {
    this.scene = scene;
    this.core = physicsCore;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.flaps = [];
    this._buildHull();
    this._buildFlaps();
    this._buildEngineSkirt();
  }

  _buildHull() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 0.92, roughness: 0.24 });
    const heatShieldMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, metalness: 0.15, roughness: 0.85 });
    // Main cylindrical propellant tank section (9m diameter, 32m height)
    const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 32.0, 36, 1, false), steelMat);
    bodyMesh.position.y = -4.0; this.root.add(bodyMesh);
    // Ogive nosecone (18m height)
    const noseMesh = new THREE.Mesh(new THREE.ConeGeometry(4.5, 18.0, 36), steelMat);
    noseMesh.position.y = 21.0; this.root.add(noseMesh);
    // Windward ceramic TPS heat-shield overlay (+Z belly)
    const tpsBody = new THREE.Mesh(new THREE.CylinderGeometry(4.53, 4.53, 32.0, 24, 1, true, -Math.PI * 0.45, Math.PI * 0.9), heatShieldMat);
    tpsBody.position.y = -4.0; this.root.add(tpsBody);
  }

  _buildFlaps() {
    const flapMat = new THREE.MeshStandardMaterial({ color: 0x22252b, metalness: 0.4, roughness: 0.6 });
    const configs = [
      { name: 'FwdPort', pos: [-4.4, 17.5, 0], size: [3.2, 6.5, 0.35], side: -1 },
      { name: 'FwdStbd', pos: [4.4, 17.5, 0], size: [3.2, 6.5, 0.35], side: 1 },
      { name: 'AftPort', pos: [-4.5, -15.5, 0], size: [4.6, 9.0, 0.45], side: -1 },
      { name: 'AftStbd', pos: [4.5, -15.5, 0], size: [4.6, 9.0, 0.45], side: 1 },
    ];
    for (const cfg of configs) {
      const hinge = new THREE.Group(); hinge.position.set(...cfg.pos);
      const geom = new THREE.BoxGeometry(...cfg.size); geom.translate(cfg.side * cfg.size[0] * 0.5, 0, 0);
      hinge.add(new THREE.Mesh(geom, flapMat)); this.root.add(hinge);
      this.flaps.push({ hinge, side: cfg.side, isForward: cfg.pos[1] > 0 });
    }
  }

  _buildEngineSkirt() {
    const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x3b3f47, metalness: 0.88, roughness: 0.35, side: THREE.DoubleSide });
    // 3 sea-level gimbaled engine nozzles
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 2.2, 20, 1, true), nozzleMat);
      nozzle.position.set(Math.cos(angle) * 1.4, -20.5, Math.sin(angle) * 1.4); this.root.add(nozzle);
    }
  }

  syncVisuals() {
    const s = this.core.state;
    this.root.position.set(s[0], s[1], s[2]);
    this.root.quaternion.set(s[7], s[8], s[9], s[6]);
    // Deflect aero flaps proportionally to GNC pitch & roll torque demands
    const pitchCmd = THREE.MathUtils.clamp(this.core.torque[0] / 8000.0, -0.65, 0.65);
    const rollCmd = THREE.MathUtils.clamp(this.core.torque[2] / 8000.0, -0.45, 0.45);
    for (let i = 0; i < this.flaps.length; i++) {
      const f = this.flaps[i], pitchSign = f.isForward ? 1.0 : -1.0;
      f.hinge.rotation.y = f.side * (pitchCmd * pitchSign + rollCmd * f.side);
    }
  }
}
