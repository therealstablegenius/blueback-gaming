// ============================================================================
// IN THE MARGIN — range-weather.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoWeatherCycle.js: full diurnal cycle — sun arc drives terrain uSunDir + Rayleigh/Mie-style sky dome, KeyT time-warp, Harmattan storm build-up, lightning near Loma Mansa with synthesized thunder, returns 24h clock string.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoWeatherCycle.js
import * as THREE from './three.module.js';

export class MandingoWeatherCycle {
  constructor(scene, terrainMat, audioEngine) {
    this.scene = scene;
    this.terrainMat = terrainMat;
    this.audio = audioEngine;

    this.timeOfDay = 8.5; // Start at 08:30 golden morning light
    this.timeScale = 0.08; // Hours per real second
    this.stormIntensity = 0.0;
    this.lightningFlash = 0.0;

    this._buildSkyDome();
    this._buildLightningBolt();

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyT') {
        this.timeScale = this.timeScale > 0.2 ? 0.08 : 1.2; // Toggle fast time-lapse
      }
    });
  }

  _buildSkyDome() {
    const skyGeo = new THREE.SphereGeometry(3800, 32, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0.5, 0.5, -0.5).normalize() },
        uZenithColor: { value: new THREE.Color(0x1f4e78) },
        uHorizonColor: { value: new THREE.Color(0xd9a773) },
        uFlash: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform float uFlash;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.55));
          // Mie solar disc & corona halo
          float sunAmt = max(dot(normalize(vWorldDir), uSunDir), 0.0);
          sky += vec3(1.0, 0.85, 0.6) * pow(sunAmt, 18.0) * 0.45;
          sky += vec3(1.4, 1.3, 1.1) * smoothstep(0.9985, 0.9998, sunAmt);
          // Lightning sheet illumination
          sky += vec3(0.75, 0.85, 1.0) * uFlash;
          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyMesh);
  }

  _buildLightningBolt() {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      pts.push(new THREE.Vector3(0, i * 65, 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xdbeeff });
    this.boltLine = new THREE.Line(geo, mat);
    this.boltLine.visible = false;
    this.scene.add(this.boltLine);
  }

  _triggerLightning(playerPos) {
    this.lightningFlash = 1.0;
    const strikeX = playerPos.x + (Math.random() - 0.5) * 900;
    const strikeZ = Math.max(350, playerPos.z + (Math.random() - 0.5) * 700); // Concentrated near Loma Mansa peak

    const pos = this.boltLine.geometry.attributes.position;
    for (let i = 0; i <= 12; i++) {
      const jitter = i === 0 ? 0 : (Math.random() - 0.5) * 38;
      pos.setXYZ(i, strikeX + jitter, 350 + i * 65, strikeZ + jitter);
    }
    pos.needsUpdate = true;
    this.boltLine.visible = true;

    // Synthesize low-frequency thunder rumble if audio initialized
    if (this.audio && this.audio.initialized) {
      const ctx = this.audio.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(68, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 1.8);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
      osc.connect(gain).connect(this.audio.masterGain);
      osc.start(now);
      osc.stop(now + 2.0);
    }
  }

  update(dt, elapsed, playerPos) {
    this.timeOfDay = (this.timeOfDay + dt * this.timeScale) % 24.0;

    // Solar elevation angle from 24-hour clock
    const sunTheta = ((this.timeOfDay - 6.0) / 24.0) * Math.PI * 2.0;
    const sunY = Math.sin(sunTheta);
    const sunX = Math.cos(sunTheta) * 0.75;
    const sunZ = -0.55;
    const sunDir = new THREE.Vector3(sunX, sunY, sunZ).normalize();

    this.terrainMat.uniforms.uSunDir.value.copy(sunDir);
    this.skyMat.uniforms.uSunDir.value.copy(sunDir);

    // Day / Golden Hour / Night Sky Palette Transitions
    const dayFactor = THREE.MathUtils.clamp(sunY * 2.5 + 0.35, 0.05, 1.0);
    const goldenFactor = Math.exp(-Math.pow(sunY * 4.5, 2));

    const zenithDay = new THREE.Color(0x1f4e78);
    const zenithNight = new THREE.Color(0x060913);
    this.skyMat.uniforms.uZenithColor.value.lerpColors(zenithNight, zenithDay, dayFactor);

    const horizonDay = new THREE.Color(0xc99c72);
    const horizonGolden = new THREE.Color(0xe87a3d);
    const horizonNight = new THREE.Color(0x121824);
    this.skyMat.uniforms.uHorizonColor.value
      .lerpColors(horizonNight, horizonDay, dayFactor)
      .lerp(horizonGolden, goldenFactor * 0.75);

    // Periodic Storm & Lightning near Northern Mt Independence
    this.stormIntensity = Math.sin(elapsed * 0.09) * 0.5 + 0.5;
    if (this.stormIntensity > 0.72 && Math.random() < dt * 0.45) {
      this._triggerLightning(playerPos);
    }

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
      this.skyMat.uniforms.uFlash.value = this.lightningFlash;
      if (this.lightningFlash < 0.35) this.boltLine.visible = false;
    }

    // Keep sky dome centered on player
    this.skyMesh.position.copy(playerPos);

    // Return formatted 24h clock string for HUD
    const hrs = Math.floor(this.timeOfDay);
    const mins = Math.floor((this.timeOfDay - hrs) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }
}
