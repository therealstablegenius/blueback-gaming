// MandingoExpandedWatershedAndFauna.js
import * as THREE from './three.module.js';

export class MandingoExpandedWatershedAndFauna {
  constructor(scene, terrainField) {
    this.scene = scene;
    this.terrain = terrainField;

    this._initTributaryRivers();
    this._initHippoPod(10);
    this._initLeopards(6);
    this._initMandrillTroop(16);
    this._initBongoAntelopes(12);
    this._initCanopyBirds(32);
    this._initRiverTurtles(14);
  }

  _rand(seed) {
    const x = Math.sin(seed * 89.417) * 43758.5453;
    return x - Math.floor(x);
  }

  // Main gorge river X coordinate (matches MandingoRiverAndFaunaKit)
  getMainRiverX(z) {
    return Math.sin(z * 0.0022) * 320 + 420;
  }

  // Three mountain tributaries draining eastward from the peaks into the main river
  getTributaryDefs() {
    return [
      { id: 'FOUTA_CREEK', startX: -140, zBase: -1020, width: 16 },
      { id: 'NIMBA_TORRENT', startX: -110, zBase: 80, width: 14 },
      { id: 'LOMA_RUN', startX: -160, zBase: 1060, width: 18 }
    ];
  }

  // Returns water surface elevation if player is inside any tributary or plunge pool
  getTributaryWaterLevel(x, z) {
    const tribs = this.getTributaryDefs();
    for (const t of tribs) {
      const endX = this.getMainRiverX(t.zBase);
      if (x >= t.startX - 10 && x <= endX + 10) {
        const progress = THREE.MathUtils.clamp((x - t.startX) / (endX - t.startX), 0, 1);
        const streamZ = t.zBase + Math.sin(progress * Math.PI * 2.0) * 55.0;
        if (Math.abs(z - streamZ) < t.width * 0.65) {
          const bedY = this.terrain.sample(x, streamZ);
          return Math.max(8.5, bedY + 1.1);
        }
      }
    }
    return null;
  }

  // ==========================================================================
  // 1. THREE MOUNTAIN TRIBUTARIES & PLUNGE POOLS
  // ==========================================================================
  _initTributaryRivers() {
    this.tributaryMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.65, 0.52, -0.55).normalize() }
      },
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
          // Fast mountain whitewater rushing west-to-east (+X along vUv.x)
          float rush = sin(vUv.x * 95.0 - uTime * 11.0 + sin(vUv.y * 14.0) * 2.0) * 0.5 + 0.5;
          float bank = smoothstep(0.18, 0.02, min(vUv.y, 1.0 - vUv.y));
          vec3 creekBlue = vec3(0.08, 0.28, 0.32);
          vec3 whiteFoam = vec3(0.90, 0.96, 0.98);
          vec3 col = mix(creekBlue, whiteFoam, clamp(rush * 0.65 + bank * 0.55, 0.0, 1.0));
          gl_FragColor = vec4(col, 0.84);
        }
      `
    });

    const tribs = this.getTributaryDefs();
    tribs.forEach((t) => {
      const endX = this.getMainRiverX(t.zBase);
      const spanX = endX - t.startX;
      const geo = new THREE.PlaneGeometry(spanX, t.width, 64, 8);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const localX = pos.getX(i) + spanX * 0.5; // 0 to spanX
        const progress = localX / spanX;
        const worldX = t.startX + localX;
        const worldZ = pos.getZ(i) + t.zBase + Math.sin(progress * Math.PI * 2.0) * 55.0;
        const groundY = this.terrain.sample(worldX, worldZ);

        pos.setX(i, worldX);
        pos.setZ(i, worldZ);
        pos.setY(i, Math.max(8.5, groundY + 0.95));
      }
      geo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(geo, this.tributaryMat));
    });
  }

  // ==========================================================================
  // 2. RIVER HIPPOPOTAMUS POD (Semi-Submerged Gorge Pool Giants)
  // ==========================================================================
  _initHippoPod(count) {
    const bodyGeo = new THREE.BoxGeometry(1.55, 1.25, 2.75);
    bodyGeo.translate(0, 0.65, 0);
    const headGeo = new THREE.BoxGeometry(0.95, 0.78, 1.05);
    headGeo.translate(0, 0.95, 1.55);

    const hippoMat = new THREE.MeshStandardMaterial({ color: 0x4e464c, roughness: 0.65 });
    this.hippoBodyMesh = new THREE.InstancedMesh(bodyGeo, hippoMat, count);
    this.hippoHeadMesh = new THREE.InstancedMesh(headGeo, hippoMat, count);
    this.scene.add(this.hippoBodyMesh, this.hippoHeadMesh);

    this.hippos = [];
    for (let i = 0; i < count; i++) {
      const z = -1150 + i * 240;
      const x = this.getMainRiverX(z) + (this._rand(i) - 0.5) * 26;
      this.hippos.push({
        x,
        z,
        heading: this._rand(i * 2.1) * Math.PI * 2,
        phase: i * 1.6
      });
    }
  }

  // ==========================================================================
  // 3. WEST AFRICAN LEOPARDS (Stealthy Ridge & Forest Stalkers)
  // ==========================================================================
  _initLeopards(count) {
    const bodyGeo = new THREE.BoxGeometry(0.52, 0.58, 1.55);
    bodyGeo.translate(0, 0.52, 0);
    const tailGeo = new THREE.CylinderGeometry(0.05, 0.07, 1.15, 6);
    tailGeo.rotateX(1.15);
    tailGeo.translate(0, 0.62, -1.15);

    // Golden-ochre coat with dark rosette shader
    const leopardMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vec2 cell = fract(vUv * vec2(12.0, 18.0)) - 0.5;
          float d = length(cell);
          float rosette = smoothstep(0.36, 0.28, d) - smoothstep(0.18, 0.10, d);
          vec3 gold = vec3(0.76, 0.56, 0.24);
          vec3 spot = vec3(0.12, 0.09, 0.06);
          vec3 col = mix(gold, spot, clamp(rosette, 0.0, 1.0));
          float light = max(dot(normalize(vNormal), normalize(vec3(0.6, 0.7, -0.4))), 0.25);
          gl_FragColor = vec4(col * light, 1.0);
        }
      `
    });

    this.leopardBodyMesh = new THREE.InstancedMesh(bodyGeo, leopardMat, count);
    this.leopardTailMesh = new THREE.InstancedMesh(tailGeo, leopardMat, count);
    this.scene.add(this.leopardBodyMesh, this.leopardTailMesh);

    this.leopards = [];
    for (let i = 0; i < count; i++) {
      const z = -900 + i * 360;
      const x = -180 + (this._rand(i * 4.3) - 0.5) * 320;
      this.leopards.push({
        x,
        z,
        heading: this._rand(i) * 6.28,
        speed: 3.2,
        phase: i * 1.9
      });
    }
  }

  // ==========================================================================
  // 4. MANDRILL TROOPS (Gallery Forest Foragers)
  // ==========================================================================
  _initMandrillTroop(count) {
    const bodyGeo = new THREE.BoxGeometry(0.42, 0.52, 0.75);
    bodyGeo.translate(0, 0.42, 0);
    const muzzleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.35);
    muzzleGeo.translate(0, 0.62, 0.42);

    const coatMat = new THREE.MeshStandardMaterial({ color: 0x3b3829, roughness: 0.88 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xc93838, roughness: 0.6 }); // Vibrant crimson/blue facial ridge

    this.mandrillBodyMesh = new THREE.InstancedMesh(bodyGeo, coatMat, count);
    this.mandrillFaceMesh = new THREE.InstancedMesh(muzzleGeo, muzzleMat, count);
    this.scene.add(this.mandrillBodyMesh, this.mandrillFaceMesh);

    this.mandrills = [];
    for (let i = 0; i < count; i++) {
      const z = -1050 + (i % 4) * 45 + Math.floor(i / 4) * 420;
      const x = this.getMainRiverX(z) - 110 - (i % 5) * 18;
      this.mandrills.push({
        x,
        z,
        vx: 0,
        vz: 0,
        heading: this._rand(i) * 6.28,
        phase: i * 1.1
      });
    }
  }

  // ==========================================================================
  // 5. BONGO FOREST ANTELOPES (Spiraled-Horn Mountain Ungulates)
  // ==========================================================================
  _initBongoAntelopes(count) {
    const bodyGeo = new THREE.BoxGeometry(0.58, 0.88, 1.45);
    bodyGeo.translate(0, 0.85, 0);
    const hornGeo = new THREE.ConeGeometry(0.06, 0.75, 5);
    hornGeo.rotateX(-0.35);
    hornGeo.translate(0, 1.55, 0.55);

    const bongoMat = new THREE.MeshStandardMaterial({ color: 0x8f391b, roughness: 0.75 }); // Chestnut coat
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.5 });

    this.bongoBodyMesh = new THREE.InstancedMesh(bodyGeo, bongoMat, count);
    this.bongoHornMesh = new THREE.InstancedMesh(hornGeo, hornMat, count);
    this.scene.add(this.bongoBodyMesh, this.bongoHornMesh);

    this.bongos = [];
    for (let i = 0; i < count; i++) {
      const z = -800 + i * 190;
      const x = -80 + (this._rand(i * 3.7) - 0.5) * 420;
      this.bongos.push({
        x,
        z,
        vx: 0,
        vz: 0,
        heading: this._rand(i) * 6.28,
        phase: i * 1.5
      });
    }
  }

  // ==========================================================================
  // 6. GREAT BLUE TURACOS & HORNBILLS (Canopy Flocks)
  // ==========================================================================
  _initCanopyBirds(count) {
    const wingGeo = new THREE.PlaneGeometry(0.95, 0.32, 2, 1);
    wingGeo.rotateX(-Math.PI / 2);

    const birdMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        void main() {
          vec3 pos = position;
          pos.y += abs(pos.x) * sin(uTime * 11.0 + instanceMatrix[3][2] * 0.1) * 0.45;
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        void main() {
          gl_FragColor = vec4(0.11, 0.34, 0.68, 1.0); // Iridescent Great Blue Turaco plumage
        }
      `
    });
    this.birdMat = birdMat;
    this.birdMesh = new THREE.InstancedMesh(wingGeo, birdMat, count);
    this.scene.add(this.birdMesh);

    this.birds = [];
    for (let i = 0; i < count; i++) {
      const cluster = i % 4;
      this.birds.push({
        cx: 120 + cluster * 85,
        cz: -1000 + cluster * 620,
        radius: 28 + (i % 6) * 9,
        heightOffset: 16 + (i % 5) * 4,
        speed: 0.65 + (i % 3) * 0.15,
        phase: i * 0.85
      });
    }
  }

  // ==========================================================================
  // 7. GIANT AFRICAN SOFTSHELL TURTLES (Tributary Sandbars)
  // ==========================================================================
  _initRiverTurtles(count) {
    const shellGeo = new THREE.SphereGeometry(0.55, 8, 6);
    shellGeo.scale(1.1, 0.32, 1.35);
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x3b4228, roughness: 0.7 });
    this.turtleMesh = new THREE.InstancedMesh(shellGeo, shellMat, count);
    this.scene.add(this.turtleMesh);

    this.turtles = [];
    const tribs = this.getTributaryDefs();
    for (let i = 0; i < count; i++) {
      const t = tribs[i % tribs.length];
      const x = t.startX + 40 + (i * 27) % 280;
      const z = t.zBase + (i % 2 === 0 ? 7.5 : -7.5);
      this.turtles.push({
        x,
        z,
        baseZ: z,
        streamZ: t.zBase,
        submerged: false
      });
    }
  }

  // ==========================================================================
  // REAL-TIME UPDATE LOOP
  // ==========================================================================
  update(dt, elapsed, player, sunDir) {
    if (sunDir) this.tributaryMat.uniforms.uSunDir.value.copy(sunDir);
    this.tributaryMat.uniforms.uTime.value = elapsed;
    this.birdMat.uniforms.uTime.value = elapsed;

    // 1. Tributary Current & Plunge Pool Buoyancy
    const tribWaterY = this.getTributaryWaterLevel(player.pos.x, player.pos.z);
    if (tribWaterY !== null && player.pos.y < tribWaterY + 1.1) {
      const sub = THREE.MathUtils.clamp((tribWaterY + 1.1 - player.pos.y) / 1.5, 0, 1);
      player.vel.y += 32.0 * sub * dt;
      player.vel.y *= 0.88;
      player.vel.x += 5.5 * sub * dt; // Mountain stream pushes player eastward (+X) toward main river
      player.grounded = true;
    }

    const dummy = new THREE.Object3D();

    // 2. Update Hippopotamus Pod
    for (let i = 0; i < this.hippos.length; i++) {
      const h = this.hippos[i];
      const dx = player.pos.x - h.x;
      const dz = player.pos.z - h.z;
      const dist = Math.hypot(dx, dz);
      const riverX = this.getMainRiverX(h.z);
      const bedY = this.terrain.sample(riverX, h.z);
      const waterSurface = Math.max(8.5, bedY + 1.8);

      // Bob gently in river pool; face player & raise head in threat yawn if within 18m
      let headPitch = 0;
      if (dist < 18.0) {
        h.heading = Math.atan2(dx, dz);
        headPitch = -0.35 - Math.abs(Math.sin(elapsed * 3.0 + h.phase)) * 0.25;
        if (dist < 4.5) {
          player.vel.x -= (dx / dist) * 18.0 * dt;
          player.vel.z -= (dz / dist) * 18.0 * dt;
        }
      } else {
        h.heading += Math.sin(elapsed * 0.25 + h.phase) * 0.15 * dt;
      }

      const bob = Math.sin(elapsed * 1.6 + h.phase) * 0.12;
      dummy.position.set(h.x, waterSurface - 0.55 + bob, h.z);
      dummy.rotation.set(0, h.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.hippoBodyMesh.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(headPitch, h.heading, 0);
      dummy.updateMatrix();
      this.hippoHeadMesh.setMatrixAt(i, dummy.matrix);
    }
    this.hippoBodyMesh.instanceMatrix.needsUpdate = true;
    this.hippoHeadMesh.instanceMatrix.needsUpdate = true;

    // 3. Update West African Leopards
    for (let i = 0; i < this.leopards.length; i++) {
      const l = this.leopards[i];
      const dx = l.x - player.pos.x;
      const dz = l.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      const near = 30.0 * (l.nerve ?? 1), activeSpeed = dist < near ? 8.5 : 2.6;
      if (dist < near && dist > 0.1) {
        l.heading = Math.atan2(dx, dz); // Bound swiftly up rocky outcrops
      } else {
        l.heading += Math.sin(elapsed * 0.5 + l.phase) * 0.4 * dt;
      }
      l.x += Math.sin(l.heading) * activeSpeed * dt;
      l.z += Math.cos(l.heading) * activeSpeed * dt;
      const gY = this.terrain.sample(l.x, l.z);
      const strideY = Math.abs(Math.sin(elapsed * (activeSpeed * 2.2) + l.phase)) * 0.18;
      dummy.position.set(l.x, gY + strideY, l.z);
      dummy.rotation.set(0, l.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.leopardBodyMesh.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, l.heading + Math.sin(elapsed * 5.0 + l.phase) * 0.35, 0);
      dummy.updateMatrix();
      this.leopardTailMesh.setMatrixAt(i, dummy.matrix);
    }
    this.leopardBodyMesh.instanceMatrix.needsUpdate = true;
    this.leopardTailMesh.instanceMatrix.needsUpdate = true;

    // 4. Update Mandrill Troops
    for (let i = 0; i < this.mandrills.length; i++) {
      const m = this.mandrills[i];
      const dx = m.x - player.pos.x;
      const dz = m.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 24.0 * (m.nerve ?? 1) && dist > 0.1) {
        m.vx = (dx / dist) * 6.8;
        m.vz = (dz / dist) * 6.8;
        m.heading = Math.atan2(m.vx, m.vz);
      } else {
        m.vx *= 0.9;
        m.vz *= 0.9;
        m.heading += Math.sin(elapsed * 0.9 + m.phase) * 0.6 * dt;
        m.x += Math.sin(m.heading) * 1.1 * dt;
        m.z += Math.cos(m.heading) * 1.1 * dt;
      }
      m.x += m.vx * dt;
      m.z += m.vz * dt;
      const gY = this.terrain.sample(m.x, m.z);
      const hop = Math.abs(Math.sin(elapsed * 11.0 + m.phase)) * 0.16;
      dummy.position.set(m.x, gY + hop, m.z);
      dummy.rotation.set(0, m.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.mandrillBodyMesh.setMatrixAt(i, dummy.matrix);
      this.mandrillFaceMesh.setMatrixAt(i, dummy.matrix);
    }
    this.mandrillBodyMesh.instanceMatrix.needsUpdate = true;
    this.mandrillFaceMesh.instanceMatrix.needsUpdate = true;

    // 5. Update Bongo Forest Antelopes
    for (let i = 0; i < this.bongos.length; i++) {
      const b = this.bongos[i];
      const dx = b.x - player.pos.x;
      const dz = b.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 32.0 * (b.nerve ?? 1) && dist > 0.1) {
        b.vx = (dx / dist) * 9.2;
        b.vz = (dz / dist) * 9.2;
        b.heading = Math.atan2(b.vx, b.vz);
      } else {
        b.vx *= 0.92;
        b.vz *= 0.92;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const gY = this.terrain.sample(b.x, b.z);
      const leap = Math.hypot(b.vx, b.vz) > 1.0 ? Math.abs(Math.sin(elapsed * 13.0 + b.phase)) * 0.45 : 0;
      dummy.position.set(b.x, gY + leap, b.z);
      dummy.rotation.set(0, b.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.bongoBodyMesh.setMatrixAt(i, dummy.matrix);
      this.bongoHornMesh.setMatrixAt(i, dummy.matrix);
    }
    this.bongoBodyMesh.instanceMatrix.needsUpdate = true;
    this.bongoHornMesh.instanceMatrix.needsUpdate = true;

    // 6. Update Great Blue Turaco Canopy Flocks
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      const ang = elapsed * b.speed + b.phase;
      const bx = b.cx + Math.cos(ang) * b.radius;
      const bz = b.cz + Math.sin(ang) * b.radius;
      const by = this.terrain.sample(bx, bz) + b.heightOffset + Math.sin(elapsed * 2.0 + b.phase) * 2.0;
      dummy.position.set(bx, by, bz);
      dummy.rotation.set(0, -ang, 0.22);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.birdMesh.setMatrixAt(i, dummy.matrix);
    }
    this.birdMesh.instanceMatrix.needsUpdate = true;

    // 7. Update Softshell River Turtles
    for (let i = 0; i < this.turtles.length; i++) {
      const t = this.turtles[i];
      const dist = Math.hypot(player.pos.x - t.x, player.pos.z - t.z);
      const targetZ = dist < 14.0 ? t.streamZ : t.baseZ;
      t.z = THREE.MathUtils.lerp(t.z, targetZ, dt * 1.8);
      const gY = this.terrain.sample(t.x, t.z);
      dummy.position.set(t.x, gY + 0.14, t.z);
      dummy.rotation.set(0, dist < 14.0 ? Math.PI : 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.turtleMesh.setMatrixAt(i, dummy.matrix);
    }
    this.turtleMesh.instanceMatrix.needsUpdate = true;
  }
}
