// MandingoJungleSerpents.js
import * as THREE from './three.module.js';

export class MandingoJungleSerpents {
  constructor(scene, terrainField, audioEngine = null) {
    this.scene = scene;
    this.terrain = terrainField;
    this.audio = audioEngine;

    this.serpents = [];
    this.segmentsPerSnake = 42; // High-resolution articulated spine

    this._initMaterials();
    this._buildTaperedSegmentGeometry();
    this._spawnGiantGroundPythons(14); // 14 Giant 12m-16m Rock Pythons in the jungle ravines
    this._spawnCanopyBoas(10);          // 10 Giant Emerald Tree Boas coiled in high canopy
  }

  _rand(seed) {
    const x = Math.sin(seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  // ==========================================================================
  // 1. PROCEDURAL PYTHON & EMERALD SCALE SHADERS
  // ==========================================================================
  _initMaterials() {
    // African Rock Python Shader: Olive-ochre base with dark saddle blotches & iridescent sheen
    this.pythonMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0.65, 0.52, -0.55).normalize() }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vLocalPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vLocalPos = position;
          vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vNormal;
        varying vec3 vLocalPos;
        varying vec2 vUv;

        void main() {
          // Hexagonal diamond scale micro-grid
          vec2 grid = vec2(vUv.x * 18.0, vUv.y * 8.0);
          float scaleCell = sin(grid.x * 3.14159) * sin(grid.y * 3.14159);
          float scaleRim = smoothstep(0.0, 0.25, abs(scaleCell));

          // Dorsal saddle blotches along spine
          float blotch = sin(vUv.y * 6.2831 + sin(vUv.x * 6.2831) * 1.4);
          vec3 baseOchre = vec3(0.36, 0.31, 0.17);
          vec3 darkSaddle = vec3(0.11, 0.09, 0.06);
          vec3 bellyCream = vec3(0.64, 0.58, 0.42);

          // Blend dorsal pattern with pale underside
          float dorsalMask = smoothstep(-0.2, 0.35, vNormal.y);
          vec3 pattern = mix(baseOchre, darkSaddle, smoothstep(0.15, 0.45, blotch));
          vec3 albedo = mix(bellyCream, pattern, dorsalMask) * (0.82 + 0.18 * scaleRim);

          // Specular scale glint + directional sun lighting
          vec3 N = normalize(vNormal);
          float diff = max(dot(N, uSunDir), 0.18);
          float spec = pow(max(dot(reflect(-uSunDir, N), vec3(0.0, 0.7, 0.7)), 0.0), 16.0) * 0.28;

          gl_FragColor = vec4(albedo * diff + vec3(spec), 1.0);
        }
      `
    });

    // Emerald Canopy Boa Shader
    this.boaMat = new THREE.MeshStandardMaterial({
      color: 0x1e6b2b,
      roughness: 0.35,
      metalness: 0.15
    });

    // Crimson Forked Tongue Material
    this.tongueMat = new THREE.MeshBasicMaterial({ color: 0xd92b3a, side: THREE.DoubleSide });
  }

  // ==========================================================================
  // 2. ARTICULATED MUSCLE-SEGMENT & SCULPTED VIPER HEAD GEOMETRY
  // ==========================================================================
  _buildTaperedSegmentGeometry() {
    // Overlapping muscular cylinder segment for seamless spine articulation
    this.bodySegGeo = new THREE.CylinderGeometry(0.42, 0.44, 0.65, 12, 1);
    this.bodySegGeo.rotateX(Math.PI / 2);

    // Broad triangular python skull
    this.headGeo = new THREE.ConeGeometry(0.56, 1.35, 7);
    this.headGeo.rotateX(Math.PI / 2);
    this.headGeo.scale(1.15, 0.68, 1.0);

    // Forked tongue ribbon
    this.tongueGeo = new THREE.PlaneGeometry(0.14, 0.65);
    this.tongueGeo.rotateX(Math.PI / 2);
    this.tongueGeo.translate(0, -0.05, 0.85);
  }

  // ==========================================================================
  // 3. SPAWN GIANT GROUND ROCK PYTHONS (12m - 16m LONG)
  // ==========================================================================
  _spawnGiantGroundPythons(count) {
    const totalInstances = count * this.segmentsPerSnake;
    this.pythonBodyInstanced = new THREE.InstancedMesh(this.bodySegGeo, this.pythonMat, totalInstances);
    this.pythonHeadInstanced = new THREE.InstancedMesh(this.headGeo, this.pythonMat, count);
    this.pythonTongueInstanced = new THREE.InstancedMesh(this.tongueGeo, this.tongueMat, count);

    this.pythonBodyInstanced.frustumCulled = false;
    this.pythonHeadInstanced.frustumCulled = false;
    this.pythonTongueInstanced.frustumCulled = false;

    this.scene.add(this.pythonBodyInstanced, this.pythonHeadInstanced, this.pythonTongueInstanced);

    for (let i = 0; i < count; i++) {
      // Cluster in lush gallery forest ravines & southern/central jungle foothills
      let x = (this._rand(i * 11.7) - 0.5) * 1100;
      let z = -1350 + this._rand(i * 23.1) * 1900;
      let y = this.terrain.sample(x, z);

      // Pull down into lower jungle elevation if spawned too high on bare rock
      if (y > 240) {
        x *= 0.45;
        y = this.terrain.sample(x, z);
      }

      const lengthMeters = 11.5 + this._rand(i * 5.9) * 4.8; // 11.5m to 16.3m long!
      const girthRadius = 0.36 + (lengthMeters / 16.0) * 0.22;

      this.serpents.push({
        type: 'PYTHON',
        index: i,
        x,
        y,
        z,
        heading: this._rand(i * 3.3) * Math.PI * 2,
        speed: 3.4 + this._rand(i * 7.1) * 1.6,
        length: lengthMeters,
        girth: girthRadius,
        phase: i * 1.9,
        aggroTimer: 0
      });
    }
  }

  // ==========================================================================
  // 4. SPAWN GIANT EMERALD TREE BOAS IN JUNGLE CANOPY
  // ==========================================================================
  _spawnCanopyBoas(count) {
    const segs = 28;
    this.boaSegs = segs;
    this.boaBodyInstanced = new THREE.InstancedMesh(this.bodySegGeo, this.boaMat, count * segs);
    this.boaHeadInstanced = new THREE.InstancedMesh(this.headGeo, this.boaMat, count);
    this.boaBodyInstanced.frustumCulled = false;
    this.boaHeadInstanced.frustumCulled = false;

    this.scene.add(this.boaBodyInstanced, this.boaHeadInstanced);

    this.canopyBoas = [];
    for (let i = 0; i < count; i++) {
      const x = (this._rand(i * 41.2) - 0.5) * 950;
      const z = -1300 + this._rand(i * 17.8) * 1600;
      const groundY = this.terrain.sample(x, z);

      this.canopyBoas.push({
        index: i,
        x,
        y: groundY + 8.5 + this._rand(i * 9.4) * 5.0, // Draped 8.5m–13.5m up in the jungle trees
        z,
        coilRadius: 1.6 + this._rand(i * 2.7) * 1.2,
        phase: i * 2.4
      });
    }
  }

  // ==========================================================================
  // 5. REAL-TIME SINUSOIDAL SPINE KINEMATICS & PROXIMITY STRIKE AI
  // ==========================================================================
  update(dt, elapsed, player) {
    const dummy = new THREE.Object3D();
    const lookTarget = new THREE.Vector3();

    // A. Update Giant Ground Rock Pythons
    for (let sIdx = 0; sIdx < this.serpents.length; sIdx++) {
      const s = this.serpents[sIdx];
      const dx = player.pos.x - s.x;
      const dz = player.pos.z - s.z;
      const distToPlayer = Math.hypot(dx, dz);

      // Behavioral AI: Turn toward player & accelerate into a slither lunge if within 22m
      let activeSpeed = s.speed;
      if (distToPlayer < 24.0 && Math.abs(player.pos.y - s.y) < 12.0) {
        const targetHeading = Math.atan2(dx, dz);
        // Smooth angular turn toward player
        const diff = Math.atan2(Math.sin(targetHeading - s.heading), Math.cos(targetHeading - s.heading));
        s.heading += diff * dt * 2.2;
        activeSpeed = s.speed * 1.75;

        // Proximity knockback / constriction threat within 3.2m
        if (distToPlayer < 3.2) {
          player.vel.x += (dx / distToPlayer) * 14.0 * dt;
          player.vel.z += (dz / distToPlayer) * 14.0 * dt;
          player.stamina = Math.max(0, player.stamina - 18.0 * dt);
        }
      } else {
        // Gentle wandering patrol curve
        s.heading += Math.sin(elapsed * 0.45 + s.phase) * 0.35 * dt;
      }

      // Advance head position along heading
      const fwdX = Math.sin(s.heading);
      const fwdZ = Math.cos(s.heading);
      const rightX = Math.cos(s.heading);
      const rightZ = -Math.sin(s.heading);

      s.x += fwdX * activeSpeed * dt;
      s.z += fwdZ * activeSpeed * dt;
      s.y = this.terrain.sample(s.x, s.z);

      // Keep inside jungle valley bounds
      if (Math.abs(s.x) > 750 || s.z > 650 || s.z < -1550) {
        s.heading += Math.PI * 0.75;
      }

      const segSpacing = s.length / this.segmentsPerSnake;
      const waveFreq = 0.65;
      const waveAmp = 1.15;

      // Compute Head Transform (with lateral slither oscillation)
      const headWave = Math.sin(elapsed * 5.2 + s.phase) * waveAmp * 0.55;
      const headX = s.x + rightX * headWave;
      const headZ = s.z + rightZ * headWave;
      const headY = this.terrain.sample(headX, headZ) + s.girth * 0.85;

      // Next wave point for head orientation
      const nextWave = Math.sin(elapsed * 5.2 + s.phase - 0.25) * waveAmp * 0.55;
      lookTarget.set(
        s.x - fwdX * 0.8 + rightX * nextWave,
        headY,
        s.z - fwdZ * 0.8 + rightZ * nextWave
      );

      dummy.position.set(headX, headY, headZ);
      dummy.lookAt(lookTarget);
      dummy.rotateY(Math.PI); // Face forward
      dummy.scale.set(s.girth * 2.2, s.girth * 2.2, s.girth * 2.4);
      dummy.updateMatrix();
      this.pythonHeadInstanced.setMatrixAt(sIdx, dummy.matrix);

      // Flicking Forked Tongue
      const flick = Math.max(0, Math.sin(elapsed * 9.0 + s.phase * 3.0));
      dummy.scale.set(s.girth * 1.8, 1.0, flick * s.girth * 2.6);
      dummy.updateMatrix();
      this.pythonTongueInstanced.setMatrixAt(sIdx, dummy.matrix);

      // Propagate sinusoidal wave down all 42 trailing spinal segments
      let prevX = headX, prevY = headY, prevZ = headZ;
      for (let j = 0; j < this.segmentsPerSnake; j++) {
        const t = j / this.segmentsPerSnake; // 0 = neck, 1 = tail tip
        const distBack = (j + 1) * segSpacing;
        // Taper radius smoothly from thick mid-body to razor-thin tail tip
        const profile = Math.sin(Math.min(1.0, t * 1.15 + 0.15) * Math.PI);
        const segRadius = Math.max(0.05, s.girth * (0.25 + 0.85 * Math.pow(1.0 - t, 0.65) * (0.6 + 0.4 * profile)));
        // Traveling S-wave amplitude grows slightly toward rear third of body
        const amp = waveAmp * (0.55 + 0.65 * Math.sin(t * Math.PI));
        const lateralOffset = Math.sin(elapsed * 5.2 + s.phase - distBack * waveFreq) * amp;
        const segX = s.x - fwdX * distBack + rightX * lateralOffset;
        const segZ = s.z - fwdZ * distBack + rightZ * lateralOffset;
        const segY = this.terrain.sample(segX, segZ) + segRadius * 0.78;
        dummy.position.set(segX, segY, segZ);
        dummy.lookAt(prevX, prevY, prevZ);
        dummy.scale.set(segRadius * 2.2, segRadius * 2.0, segSpacing * 1.85);
        dummy.updateMatrix();
        this.pythonBodyInstanced.setMatrixAt(sIdx * this.segmentsPerSnake + j, dummy.matrix);
        prevX = segX; prevY = segY; prevZ = segZ;
      }
    }
    this.pythonBodyInstanced.instanceMatrix.needsUpdate = true;
    this.pythonHeadInstanced.instanceMatrix.needsUpdate = true;
    this.pythonTongueInstanced.instanceMatrix.needsUpdate = true;

    // B. Update Coiled Canopy Emerald Boas
    // Keep the authored coil, head location, taper and instance counts. Fit each
    // original cylinder between neighbouring half-step curve samples instead of
    // using the same short length for every part of a variable-radius helix.
    const coilStart = new THREE.Vector3(), coilEnd = new THREE.Vector3();
    const coilPoint = (b, t, out) => {
      const angle = t * Math.PI * 5.5 + elapsed * 0.65 + b.phase;
      const r = b.coilRadius * (0.45 + 0.55 * Math.sin(t * Math.PI));
      return out.set(b.x + Math.cos(angle) * r,
        b.y - t * 3.8 + Math.sin(elapsed * 1.8 + t * 6.0) * 0.25,
        b.z + Math.sin(angle) * r);
    };
    // The source geometry is 0.65 m along its local Z axis. An extra 40 mm
    // at each end seats both adjacent cylinders around their shared knot.
    const bodyLength = this.bodySegGeo.parameters.height;
    const overlap = 0.08;
    for (let bIdx = 0; bIdx < this.canopyBoas.length; bIdx++) {
      const b = this.canopyBoas[bIdx];
      coilPoint(b, 0, coilStart);
      for (let j = 0; j < this.boaSegs; j++) {
        const t = j / this.boaSegs;
        const endT = Math.min(j + 0.5, this.boaSegs - 1) / this.boaSegs;
        coilPoint(b, endT, coilEnd);
        const girth = 0.28 * (1.0 - t * 0.75);
        dummy.position.copy(coilStart).lerp(coilEnd, 0.5);
        dummy.lookAt(coilStart);
        dummy.scale.set(girth * 2.0, girth * 2.0,
          (coilStart.distanceTo(coilEnd) + overlap) / bodyLength);
        dummy.updateMatrix();
        this.boaBodyInstanced.setMatrixAt(bIdx * this.boaSegs + j, dummy.matrix);

        if (j === 0) {
          // Keep head placement and player-facing orientation unchanged.
          dummy.position.copy(coilStart);
          dummy.lookAt(player.pos.x, player.pos.y, player.pos.z);
          dummy.scale.set(0.65, 0.45, 0.85);
          dummy.updateMatrix();
          this.boaHeadInstanced.setMatrixAt(bIdx, dummy.matrix);
        }
        coilStart.copy(coilEnd);
      }
    }
    this.boaBodyInstanced.instanceMatrix.needsUpdate = true;
    this.boaHeadInstanced.instanceMatrix.needsUpdate = true;
  }
}
