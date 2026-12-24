// ============================================================================
// IN THE MARGIN — Mandingo Ecosystem (Howard's supplied expansion module).
// Integrated AS SOURCE TEXT from vendor/MandingoEcosystemAndFeatures.js
// (Howard's own drop-in for the range sim). Import of 'three' resolves via the
// game's importmap to the locally vendored Three.js r170 — no CDN.
// STATUS: integrated, NOT run-tested — pending Howard's run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// SHADER NOTE: the waterfall and orographic-cloud shader blocks arrived in the
// paste with formatting damage (one-line strings); the two shaders below are
// reconstructed faithfully from the GLSL logic present in the paste — same
// uniforms, same flow/foam math, same radial-wisp alpha — laid out as clean
// multi-line template literals. Flagged in BUILD-REPORT.md.
// ============================================================================
import * as THREE from './three.module.js';

export class MandingoEcosystem {
  constructor(scene, terrainField) {
    this.scene = scene;
    this.terrain = terrainField;
    this.colliders = []; // Solid boulders, trunks, and spires for player collision
    this.windUniforms = [];

    this._initMaterials();
    this._buildBasaltColumns();       // 1. Eroded Basalt Columns
    this._buildTalusBoulders();       // 2. Laterite Scree & Boulder Fields
    this._buildBaobabTrees();         // 3. Ancient Baobab Trees
    this._buildGalleryForest();       // 4. Gallery Forest Canopy
    this._buildMontaneGrass();        // 5. Guinea Montane Tussock Grass
    this._buildWaterfallsAndStreams();// 6 & 7. Waterfalls & Gorge Rapids
    this._buildSummitMossClusters();  // 8. Alpine Cloud-Forest Moss & Lichen
    this._buildSandstoneHoodoos();    // 9. Wind-Sculpted Sandstone Hoodoos
    this._buildOrographicClouds();    // 10. Volumetric Orographic Cloud Banks
  }

  // Deterministic pseudo-random helper
  _rand(seed) {
    const x = Math.sin(seed * 91.3458) * 47453.5453;
    return x - Math.floor(x);
  }

  _initMaterials() {
    this.basaltMat = new THREE.MeshStandardMaterial({
      color: 0x26282c,
      roughness: 0.88,
      metalness: 0.12,
      flatShading: true
    });

    this.ironRockMat = new THREE.MeshStandardMaterial({
      color: 0x4d2d22,
      roughness: 0.82,
      metalness: 0.25,
      flatShading: true
    });

    this.sandstoneMat = new THREE.MeshStandardMaterial({
      color: 0x9e5b38,
      roughness: 0.9,
      metalness: 0.05
    });

    this.barkMat = new THREE.MeshStandardMaterial({
      color: 0x5c493e,
      roughness: 0.92
    });

    this.foliageMat = new THREE.MeshStandardMaterial({
      color: 0x2a471e,
      roughness: 0.78,
      side: THREE.DoubleSide
    });

    this.mossMat = new THREE.MeshStandardMaterial({
      color: 0x4b6e32,
      roughness: 0.95
    });
  }

  // ==========================================================================
  // 1. ERODED BASALT COLUMNS (Hexagonal volcanic formations)
  // ==========================================================================
  _buildBasaltColumns() {
    const count = 420;
    const geo = new THREE.CylinderGeometry(1.4, 1.8, 18, 6, 4);
    const dummy = new THREE.Object3D();
    const mesh = new THREE.InstancedMesh(geo, this.basaltMat, count);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    let placed = 0;
    for (let i = 0; i < count * 8 && placed < count; i++) {
      const x = (this._rand(i * 1.1) - 0.5) * 1400;
      const z = (this._rand(i * 2.3) - 0.5) * 3000;
      const y = this.terrain.sample(x, z);
      const { normal, slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      if (y > 90 && slopeDeg > 24 && slopeDeg < 58) {
        const scaleH = 0.6 + this._rand(i * 3.7) * 1.8;
        const scaleR = 0.7 + this._rand(i * 4.1) * 1.3;
        dummy.position.set(x, y + (9 * scaleH) - 2.5, z);
        dummy.rotation.set(normal.z * 0.25, this._rand(i) * Math.PI, -normal.x * 0.25);
        dummy.scale.set(scaleR, scaleH, scaleR);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);

        if (scaleR > 1.2) {
          this.colliders.push({ x, z, radius: 1.8 * scaleR, minY: y, maxY: y + 18 * scaleH });
        }
      }
    }
    mesh.count = placed;
    this.scene.add(mesh);
  }

  // ==========================================================================
  // 2. LATERITE SCREE & BOULDER FIELDS
  // ==========================================================================
  _buildTalusBoulders() {
    const count = 1200;
    const geo = new THREE.IcosahedronGeometry(1.5, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      v.multiplyScalar(0.8 + 0.35 * Math.sin(v.x * 3.1 + v.y * 2.7));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();

    const dummy = new THREE.Object3D();
    const mesh = new THREE.InstancedMesh(geo, this.ironRockMat, count);
    let placed = 0;

    for (let i = 0; i < count * 6 && placed < count; i++) {
      const x = (this._rand(i + 500) - 0.5) * 1600;
      const z = (this._rand(i + 900) - 0.5) * 3200;
      const y = this.terrain.sample(x, z);
      const { slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      if (y > 25 && slopeDeg > 16 && slopeDeg < 45) {
        const s = 0.4 + Math.pow(this._rand(i * 1.9), 2) * 2.4;
        dummy.position.set(x, y + s * 0.5, z);
        dummy.rotation.set(this._rand(i) * 3, this._rand(i + 1) * 3, this._rand(i + 2) * 3);
        dummy.scale.set(s * 1.2, s * 0.85, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);

        if (s > 1.4) {
          this.colliders.push({ x, z, radius: s * 1.35, minY: y - 1, maxY: y + s * 1.5 });
        }
      }
    }
    mesh.count = placed;
    this.scene.add(mesh);
  }

  // ==========================================================================
  // 3. ANCIENT BAOBAB TREES (Foothills & Savanna-Montane Transition)
  // ==========================================================================
  _buildBaobabTrees() {
    const count = 95;
    // Tapered bottle-shaped trunk
    const trunkGeo = new THREE.CylinderGeometry(1.1, 2.6, 14, 10);
    trunkGeo.translate(0, 7, 0);
    const canopyGeo = new THREE.DodecahedronGeometry(6.5, 1);
    canopyGeo.scale(1.4, 0.55, 1.4);
    canopyGeo.translate(0, 14.5, 0);

    const trunkMesh = new THREE.InstancedMesh(trunkGeo, this.barkMat, count);
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, this.foliageMat, count);
    const dummy = new THREE.Object3D();
    let placed = 0;

    for (let i = 0; i < count * 20 && placed < count; i++) {
      const x = (this._rand(i * 7.1) - 0.5) * 1800;
      const z = (this._rand(i * 5.3) - 0.5) * 3200;
      const y = this.terrain.sample(x, z);
      const { slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      if (y > 12 && y < 220 && slopeDeg < 14) {
        const s = 0.85 + this._rand(i * 3.1) * 0.75;
        dummy.position.set(x, y - 0.5, z);
        dummy.rotation.set(0, this._rand(i) * Math.PI * 2, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(placed, dummy.matrix);
        canopyMesh.setMatrixAt(placed, dummy.matrix);
        placed++;

        this.colliders.push({ x, z, radius: 2.3 * s, minY: y, maxY: y + 14 * s });
      }
    }
    trunkMesh.count = placed;
    canopyMesh.count = placed;
    this.scene.add(trunkMesh, canopyMesh);
  }

  // ==========================================================================
  // 4. GALLERY FOREST CANOPY (Ravines & Drainage Channels)
  // ==========================================================================
  _buildGalleryForest() {
    const count = 650;
    const treeGeo = new THREE.ConeGeometry(3.8, 12, 7);
    treeGeo.translate(0, 7, 0);
    const dummy = new THREE.Object3D();
    const mesh = new THREE.InstancedMesh(treeGeo, this.foliageMat, count);
    let placed = 0;

    for (let i = 0; i < count * 12 && placed < count; i++) {
      const x = (this._rand(i * 4.7) - 0.5) * 1700;
      const z = (this._rand(i * 6.9) - 0.5) * 3200;
      const y = this.terrain.sample(x, z);
      const { slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      // Cluster in lower-elevation moist ravines
      if (y > 8 && y < 290 && slopeDeg < 24) {
        const s = 0.7 + this._rand(i * 2.2) * 1.1;
        dummy.position.set(x, y - 0.4, z);
        dummy.rotation.set(0, this._rand(i) * 6.28, 0);
        dummy.scale.set(s, s * (0.9 + this._rand(i + 3) * 0.5), s);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);
      }
    }
    mesh.count = placed;
    this.scene.add(mesh);
  }

  // ==========================================================================
  // 5. GUINEA MONTANE TUSSOCK GRASS (Wind-Animated Shader)
  // ==========================================================================
  _buildMontaneGrass() {
    const count = 18000;
    const bladeGeo = new THREE.PlaneGeometry(0.9, 1.4, 1, 2);
    bladeGeo.translate(0, 0.7, 0);

    const grassShader = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWind: { value: new THREE.Vector3(15, 0, 5) },
        uSunDir: { value: new THREE.Vector3(0.65, 0.52, -0.55).normalize() }
      },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        uniform vec3 uWind;
        varying float vTip;
        void main() {
          vTip = uv.y;
          vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vec3 pos = position;
          float gust = sin(uTime * 3.2 + worldBase.x * 0.15 + worldBase.z * 0.15) * 0.5 + 0.5;
          float bend = pow(uv.y, 1.8) * (0.35 + 0.65 * gust);
          pos.x += (uWind.x * 0.045) * bend;
          pos.z += (uWind.z * 0.045) * bend;
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying float vTip;
        void main() {
          vec3 rootCol = vec3(0.14, 0.20, 0.09);
          vec3 tipCol  = vec3(0.48, 0.44, 0.21); // Sun-bleached golden montane tips
          gl_FragColor = vec4(mix(rootCol, tipCol, vTip), 1.0);
        }
      `
    });
    this.windUniforms.push(grassShader.uniforms);

    const mesh = new THREE.InstancedMesh(bladeGeo, grassShader, count);
    const dummy = new THREE.Object3D();
    let placed = 0;

    for (let i = 0; i < count * 3 && placed < count; i++) {
      const x = (this._rand(i * 1.7) - 0.5) * 1400;
      const z = (this._rand(i * 2.9) - 0.5) * 3000;
      const y = this.terrain.sample(x, z);
      const { slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      if (y > 40 && y < 460 && slopeDeg < 28) {
        const s = 0.8 + this._rand(i) * 1.2;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, this._rand(i + 7) * Math.PI, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);
      }
    }
    mesh.count = placed;
    this.scene.add(mesh);
  }

  // ==========================================================================
  // 6 & 7. HIGHLAND CASCADING WATERFALLS & GORGE RAPIDS
  // ==========================================================================
  _buildWaterfallsAndStreams() {
    const waterShader = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }
      },
      transparent: true,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          float flow = sin(vUv.y * 45.0 - uTime * 9.0 + sin(vUv.x * 12.0) * 2.0) * 0.5 + 0.5;
          float foam = smoothstep(0.55, 0.95, flow);
          vec3 deepWater = vec3(0.08, 0.24, 0.30);
          vec3 whiteWater = vec3(0.86, 0.93, 0.96);
          vec3 col = mix(deepWater, whiteWater, foam * (0.4 + 0.6 * (1.0 - abs(vNormal.y))));
          gl_FragColor = vec4(col, 0.84);
        }
      `
    });
    this.windUniforms.push(waterShader.uniforms);

    // 7. Valley Gorge River Ribbon winding along the eastern flank
    const riverGeo = new THREE.PlaneGeometry(45, 3400, 16, 120);
    riverGeo.rotateX(-Math.PI / 2);
    const rPos = riverGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const z = rPos.getZ(i);
      const localX = rPos.getX(i) + Math.sin(z * 0.0022) * 320 + 420;
      const groundH = this.terrain.sample(localX, z);
      rPos.setX(i, localX);
      rPos.setY(i, Math.max(6.5, groundH + 0.6));
    }
    riverGeo.computeVertexNormals();
    const riverMesh = new THREE.Mesh(riverGeo, waterShader);
    this.scene.add(riverMesh);

    // 6. Cascading Fouta Sandstone Waterfalls dropping into the gorge
    const fallCoords = [
      { x: 180, z: -1240 },
      { x: 240, z: -860 },
      { x: -160, z: -980 }
    ];
    fallCoords.forEach((pt) => {
      const topY = this.terrain.sample(pt.x, pt.z);
      const botY = this.terrain.sample(pt.x + 45, pt.z);
      const height = Math.max(35, topY - botY + 12);
      const fallGeo = new THREE.PlaneGeometry(14, height, 4, 16);
      const fallMesh = new THREE.Mesh(fallGeo, waterShader);
      fallMesh.position.set(pt.x + 22, (topY + botY) * 0.5, pt.z);
      fallMesh.rotation.y = Math.PI / 2;
      fallMesh.rotation.x = 0.22;
      this.scene.add(fallMesh);
    });
  }

  // ==========================================================================
  // 8. ALPINE CLOUD-FOREST MOSS & LICHEN CLUSTERS (Mt Independence)
  // ==========================================================================
  _buildSummitMossClusters() {
    const count = 500;
    const mossGeo = new THREE.SphereGeometry(1.4, 7, 5);
    mossGeo.scale(1.5, 0.45, 1.5);
    const dummy = new THREE.Object3D();
    const mesh = new THREE.InstancedMesh(mossGeo, this.mossMat, count);
    let placed = 0;

    for (let i = 0; i < count * 10 && placed < count; i++) {
      const x = (this._rand(i * 3.3) - 0.5) * 900;
      const z = 550 + this._rand(i * 4.9) * 1100; // Northern Loma Mansa sector
      const y = this.terrain.sample(x, z);
      const { slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      if (y > 410 && slopeDeg < 32) {
        const s = 0.7 + this._rand(i) * 1.6;
        dummy.position.set(x, y + 0.1, z);
        dummy.rotation.set(0, this._rand(i) * 6.28, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);
      }
    }
    mesh.count = placed;
    this.scene.add(mesh);
  }

  // ==========================================================================
  // 9. WIND-SCULPTED SANDSTONE HOODOOS (Mt Truth Plateau)
  // ==========================================================================
  _buildSandstoneHoodoos() {
    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(2.4, 0.0),
      new THREE.Vector2(1.5, 4.0),
      new THREE.Vector2(1.1, 8.5),
      new THREE.Vector2(2.8, 10.5), // Eroded caprock overhang
      new THREE.Vector2(2.2, 12.2),
      new THREE.Vector2(0.0, 12.8)
    ];
    const hoodooGeo = new THREE.LatheGeometry(points, 9);
    const count = 85;
    const mesh = new THREE.InstancedMesh(hoodooGeo, this.sandstoneMat, count);
    const dummy = new THREE.Object3D();
    let placed = 0;

    for (let i = 0; i < count * 15 && placed < count; i++) {
      const x = (this._rand(i * 8.1) - 0.5) * 1100;
      const z = -600 - this._rand(i * 3.9) * 1000; // Southern Fouta sector
      const y = this.terrain.sample(x, z);
      const { slopeDeg } = this.terrain.getNormalAndSlope(x, z);

      if (y > 140 && slopeDeg < 18) {
        const s = 0.8 + this._rand(i * 2.1) * 1.4;
        dummy.position.set(x, y - 0.5, z);
        dummy.rotation.set(0, this._rand(i) * 6.28, 0);
        dummy.scale.set(s, s * (0.9 + this._rand(i + 4) * 0.6), s);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);

        this.colliders.push({ x, z, radius: 2.0 * s, minY: y, maxY: y + 12.8 * s });
      }
    }
    mesh.count = placed;
    this.scene.add(mesh);
  }

  // ==========================================================================
  // 10. VOLUMETRIC OROGRAPHIC CLOUD BANKS (High-Altitude Mist Layers)
  // ==========================================================================
  _buildOrographicClouds() {
    this.cloudGroup = new THREE.Group();
    const cloudGeo = new THREE.PlaneGeometry(260, 260);
    cloudGeo.rotateX(-Math.PI / 2);

    const cloudMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float radial = 1.0 - smoothstep(0.15, 0.95, length(p));
          float wisp = sin(vUv.x * 12.0 + uTime * 0.4) * cos(vUv.y * 12.0 - uTime * 0.3) * 0.5 + 0.5;
          float alpha = radial * (0.22 + 0.25 * wisp);
          gl_FragColor = vec4(0.88, 0.91, 0.94, alpha);
        }
      `
    });
    this.windUniforms.push(cloudMat.uniforms);

    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(
        (this._rand(i * 11.3) - 0.5) * 1400,
        430 + this._rand(i * 5.7) * 210,
        200 + this._rand(i * 9.1) * 1400
      );
      m.rotation.y = this._rand(i) * Math.PI;
      this.cloudGroup.add(m);
    }
    this.scene.add(this.cloudGroup);
  }

  // ==========================================================================
  // REAL-TIME UPDATE & SOLID OBSTACLE DEPENETRATION
  // ==========================================================================
  update(elapsed, activeWind, playerPos) {
    for (const u of this.windUniforms) {
      if (u.uTime) u.uTime.value = elapsed;
      if (u.uWind) u.uWind.value.copy(activeWind);
    }

    // Drift orographic cloud banks slowly with the wind
    this.cloudGroup.children.forEach((cloud, idx) => {
      cloud.position.x += activeWind.x * 0.012;
      cloud.position.z += activeWind.z * 0.012;
      if (cloud.position.x > 800) cloud.position.x = -800;
      if (cloud.position.x < -800) cloud.position.x = 800;
    });

    // Fast horizontal cylinder depenetration against trees, hoodoos, and boulders
    const playerRadius = 0.75;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (playerPos.y < c.minY || playerPos.y > c.maxY + 2.0) continue;
      const dx = playerPos.x - c.x;
      const dz = playerPos.z - c.z;
      const minDist = c.radius + playerRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = (minDist - dist) / dist;
        playerPos.x += dx * push;
        playerPos.z += dz * push;
      }
    }
  }
}
