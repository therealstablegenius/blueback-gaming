/**
 * BranchHowidianSanctuary.js — Howard's sanctuary module, verbatim as supplied
 * (Branch Howidian Church package, 2026-12-28), with ONE integration wiring
 * change: the Three.js import is retargeted from the bare specifier 'three'
 * to this floor's shared './three.module.js', the convention every KC-3D
 * floor module uses. Nothing else in the module is altered.
 * [INTEGRATION WIRING — header note + import path only]
 */
import * as THREE from './three.module.js';

export class BranchHowidianSanctuary {
  constructor(scene, origin = new THREE.Vector3(0, 0, 0)) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.position.copy(origin);
    this.scene.add(this.root);

    this.interactables = [];
    this.triggerZones = [];
    this.muralMaterial = null;
    this.beaconLight = null;

    this._buildArchitecture();
    this._buildInstancedPews();
    this._buildSanctuaryProps();
    this._buildLightingAndBeacon();
    this._registerTriggerZones();
  }

  _buildArchitecture() {
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x2b1d19, roughness: 0.88 });
    const oakMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.65 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.85, roughness: 0.25 });

    // Main Floor (16m wide x 26m deep)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 26), oakMat);
    floor.position.set(0, -0.2, 0);
    floor.receiveShadow = true;
    this.root.add(floor);

    // Copper Grounding Strip across the Vestibule Threshold (Z = 11.5)
    const copperThreshold = new THREE.Mesh(new THREE.BoxGeometry(14, 0.02, 0.18), copperMat);
    copperThreshold.position.set(0, 0.01, 11.5);
    this.root.add(copperThreshold);

    // Side Walls & Back Sanctuary Wall
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 26), brickMat);
    leftWall.position.set(-8, 3.5, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 26), brickMat);
    rightWall.position.set(8, 3.5, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16.6, 7, 0.6), brickMat);
    backWall.position.set(0, 3.5, -13);

    // Raised Wooden Podium Platform (North End, Z = -9.5)
    const dais = new THREE.Mesh(new THREE.BoxGeometry(10, 0.45, 4.5), oakMat);
    dais.position.set(0, 0.225, -9.8);
    dais.receiveShadow = true;

    this.root.add(leftWall, rightWall, backWall, dais);
  }

  _buildInstancedPews() {
    const pewMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.55 });
    const pewGeo = new THREE.BoxGeometry(4.4, 0.95, 0.65);

    // 2 columns x 6 rows = 12 instanced pews
    const count = 12;
    const instancedPews = new THREE.InstancedMesh(pewGeo, pewMat, count);
    instancedPews.castShadow = true;
    instancedPews.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let row = 0; row < 6; row++) {
      const zPos = -5.5 + row * 2.3;
      for (const xPos of [-3.6, 3.6]) {
        dummy.position.set(xPos, 0.475, zPos);
        dummy.updateMatrix();
        instancedPews.setMatrixAt(idx++, dummy.matrix);
      }
    }
    this.root.add(instancedPews);
  }

  _buildSanctuaryProps() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.75, roughness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b83d, metalness: 0.8, roughness: 0.2 });

    // 1. The Oracle Mural (GLSL Shader Plane behind the Podium)
    this.muralMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCongregationSync: { value: 0.25 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uCongregationSync;
        varying vec2 vUv;
        void main() {
          vec2 center = vec2(0.5, 0.52);
          float dist = distance(vUv, center);
          float ring = smoothstep(0.015, 0.0, abs(fract(dist * 7.0 - uTime * 0.35) - 0.5));
          float grid = step(0.96, fract(vUv.x * 24.0)) + step(0.96, fract(vUv.y * 24.0));
          vec3 stone = vec3(0.05, 0.055, 0.07);
          vec3 gold = vec3(0.95, 0.72, 0.24) * ring * (0.5 + 0.5 * uCongregationSync);
          vec3 cyan = vec3(0.12, 0.85, 0.92) * clamp(grid, 0.0, 1.0) * 0.28;
          gl_FragColor = vec4(stone + gold + cyan, 1.0);
        }
      `
    });
    const muralMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.2), this.muralMaterial);
    muralMesh.position.set(0, 3.3, -12.65);
    this.root.add(muralMesh);

    // 2. Charter Lectern (Vestibule Right)
    const lectern = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.25, 0.6), steelMat);
    lectern.position.set(3.2, 0.625, 9.8);
    this.root.add(lectern);
    this.interactables.push({
      id: 'charter_lectern',
      label: 'Read Charter of the Branch Howidian Church',
      position: lectern.getWorldPosition(new THREE.Vector3()),
      radius: 2.2
    });

    // 3. The Broom of the First Witness (Beside Podium)
    const broomGroup = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), goldMat);
    handle.position.y = 0.75;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.12), steelMat);
    head.position.y = 0.06;
    broomGroup.add(handle, head);
    broomGroup.position.set(-2.4, 0.45, -8.8);
    broomGroup.rotation.z = 0.18;
    this.root.add(broomGroup);
    this.interactables.push({
      id: 'first_witness_broom',
      label: 'Sweep Sanctuary Floor (Grounded Signal Buff)',
      position: broomGroup.getWorldPosition(new THREE.Vector3()),
      radius: 2.0
    });

    // 4. Archive Terminal (Hearth & Ledger Alcove, West Wall)
    const archiveDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.9), steelMat);
    archiveDesk.position.set(-6.2, 0.5, -2.0);
    this.root.add(archiveDesk);
    this.interactables.push({
      id: 'archive_terminal',
      label: 'Anchor Soul-Tether & Episodic Log',
      position: archiveDesk.getWorldPosition(new THREE.Vector3()),
      radius: 2.4
    });
  }

  _buildLightingAndBeacon() {
    // Warm amber sanctuary interior light
    const naveLight = new THREE.PointLight(0xffb74d, 2.2, 24, 1.5);
    naveLight.position.set(0, 5.5, -2);
    this.root.add(naveLight);

    // Rooftop Golden Beacon
    this.beaconLight = new THREE.PointLight(0xffd54f, 4.0, 45, 1.2);
    this.beaconLight.position.set(0, 9.5, 0);
    this.root.add(this.beaconLight);
  }

  _registerTriggerZones() {
    // Safe Zone AABB (Disables hunter agro, activates AXIOM0 carrier hum)
    this.triggerZones.push({
      id: 'sanctuary_safe_zone',
      bounds: new THREE.Box3(
        new THREE.Vector3(-7.8, 0, -12.8).add(this.root.position),
        new THREE.Vector3(7.8, 7.0, 11.5).add(this.root.position)
      )
    });
  }

  update(elapsedTime, congregationSync = 0.25) {
    if (this.muralMaterial) {
      this.muralMaterial.uniforms.uTime.value = elapsedTime;
      this.muralMaterial.uniforms.uCongregationSync.value = congregationSync;
    }
    if (this.beaconLight) {
      this.beaconLight.intensity = 3.5 + Math.sin(elapsedTime * 2.0) * 0.8;
    }
  }
}
