// ============================================================================
// IN THE MARGIN — range-wildlife.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoWildlifeSystem.js: 24 instanced Crowned Eagles soaring on thermals with shader wing-flap, 36 Klipspringer antelope that bound away uphill within 38 m.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoWildlifeSystem.js
import * as THREE from './three.module.js';

export class MandingoWildlifeSystem {
  constructor(scene, terrainField) {
    this.scene = scene;
    this.terrain = terrainField;

    this._initEagles();
    this._initKlipspringers();
  }

  _initEagles() {
    this.eagleCount = 24;
    // Swept-wing raptor silhouette geometry
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.3);
    wingShape.lineTo(1.8, 0.1);
    wingShape.lineTo(2.2, -0.35);
    wingShape.lineTo(0.4, -0.25);
    wingShape.lineTo(0, -0.6);
    wingShape.lineTo(-0.4, -0.25);
    wingShape.lineTo(-2.2, -0.35);
    wingShape.lineTo(-1.8, 0.1);
    wingShape.closePath();

    const geo = new THREE.ShapeGeometry(wingShape);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        void main() {
          vec3 pos = position;
          float span = abs(pos.x);
          // Articulated wing flap driven by instance phase
          float flap = sin(uTime * 5.5 + instanceMatrix[3][0] * 0.05) * 0.38 * span;
          pos.y += flap;
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        void main() {
          gl_FragColor = vec4(0.16, 0.12, 0.09, 1.0); // Dark crowned eagle plumage
        }
      `
    });
    this.eagleMat = mat;
    this.eagleMesh = new THREE.InstancedMesh(geo, mat, this.eagleCount);

    this.eagles = [];
    for (let i = 0; i < this.eagleCount; i++) {
      this.eagles.push({
        centerX: (Math.sin(i * 19.3) * 0.5) * 900,
        centerZ: (Math.cos(i * 13.7) * 0.5) * 2600,
        radius: 45 + (i % 5) * 18,
        altitude: 340 + (i % 7) * 48,
        speed: 0.28 + (i % 4) * 0.06,
        phase: i * 1.1
      });
    }
    this.scene.add(this.eagleMesh);
  }

  _initKlipspringers() {
    this.herdCount = 36;
    const bodyGeo = new THREE.BoxGeometry(0.45, 0.65, 1.05);
    bodyGeo.translate(0, 0.55, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x7d6b4f, roughness: 0.85 });
    this.herdMesh = new THREE.InstancedMesh(bodyGeo, mat, this.herdCount);

    this.herd = [];
    for (let i = 0; i < this.herdCount; i++) {
      const x = Math.sin(i * 31.7) * 450;
      const z = Math.cos(i * 23.1) * 1400;
      this.herd.push({
        x,
        z,
        vx: 0,
        vz: 0,
        yaw: i * 0.8,
        hopPhase: i * 1.7
      });
    }
    this.scene.add(this.herdMesh);
  }

  update(dt, elapsed, playerPos) {
    // 1. Update Soaring Crowned Eagles
    this.eagleMat.uniforms.uTime.value = elapsed;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < this.eagleCount; i++) {
      const e = this.eagles[i];
      const angle = elapsed * e.speed + e.phase;
      const x = e.centerX + Math.cos(angle) * e.radius;
      const z = e.centerZ + Math.sin(angle) * e.radius;
      const y = e.altitude + Math.sin(elapsed * 0.7 + e.phase) * 14.0;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -angle, 0.28); // Banked into thermal turn
      dummy.scale.setScalar(1.3);
      dummy.updateMatrix();
      this.eagleMesh.setMatrixAt(i, dummy.matrix);
    }
    this.eagleMesh.instanceMatrix.needsUpdate = true;

    // 2. Update Cliff-Dwelling Klipspringers (Flee & Bound when player approaches)
    for (let i = 0; i < this.herdCount; i++) {
      const k = this.herd[i];
      const dx = k.x - playerPos.x;
      const dz = k.z - playerPos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 38.0 * (k.nerve ?? 1) && dist > 0.1) {
        // Bound away uphill
        k.vx = (dx / dist) * 9.5;
        k.vz = (dz / dist) * 9.5;
        k.yaw = Math.atan2(k.vx, k.vz);
        k.hopPhase += dt * 16.0;
      } else {
        k.vx *= 0.88;
        k.vz *= 0.88;
      }

      k.x += k.vx * dt;
      k.z += k.vz * dt;
      const groundY = this.terrain.sample(k.x, k.z);
      const speed = Math.hypot(k.vx, k.vz);
      const hopY = speed > 0.8 ? Math.abs(Math.sin(k.hopPhase)) * 0.75 : 0;

      dummy.position.set(k.x, groundY + hopY, k.z);
      dummy.rotation.set(0, k.yaw, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      this.herdMesh.setMatrixAt(i, dummy.matrix);
    }
    this.herdMesh.instanceMatrix.needsUpdate = true;
  }
}
