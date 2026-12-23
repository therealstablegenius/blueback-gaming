// ============================================================================
// IN THE MARGIN — range-audio.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoAudioEngine.js: fully synthesized WebAudio foley — pink-noise Harmattan wind bus, spatial waterfall roar, rope-friction bus, synthesized piton strike (impact + 2840 Hz ring), beacon chime, surface-dependent footsteps.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoAudioEngine.js
import * as THREE from './three.module.js';

export class MandingoAudioEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.stepTimer = 0;

    // Waterfall coordinates matching MandingoEcosystemAndFeatures.js
    this.waterfalls = [
      new THREE.Vector3(180, 140, -1240),
      new THREE.Vector3(240, 140, -860),
      new THREE.Vector3(-160, 140, -980)
    ];
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.65;
    this.masterGain.connect(this.ctx.destination);

    // 1. Continuous Pink Noise Buffer for Wind, Waterfall & Rope Friction
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }
    this.noiseBuffer = noiseBuffer;

    // 2. Harmattan Wind Bus (Bandpass filtered noise)
    this.windSrc = this.ctx.createBufferSource();
    this.windSrc.buffer = this.noiseBuffer;
    this.windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 1.8;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;
    this.windSrc.connect(this.windFilter).connect(this.windGain).connect(this.masterGain);
    this.windSrc.start();

    // 3. Waterfall Spatial Roar Bus (Lowpass noise)
    this.fallSrc = this.ctx.createBufferSource();
    this.fallSrc.buffer = this.noiseBuffer;
    this.fallSrc.loop = true;
    this.fallFilter = this.ctx.createBiquadFilter();
    this.fallFilter.type = 'lowpass';
    this.fallFilter.frequency.value = 480;
    this.fallGain = this.ctx.createGain();
    this.fallGain.gain.value = 0.0;
    this.fallSrc.connect(this.fallFilter).connect(this.fallGain).connect(this.masterGain);
    this.fallSrc.start();

    // 4. Rope Zip & Rappel Brake Friction Bus
    this.ropeSrc = this.ctx.createBufferSource();
    this.ropeSrc.buffer = this.noiseBuffer;
    this.ropeSrc.loop = true;
    this.ropeFilter = this.ctx.createBiquadFilter();
    this.ropeFilter.type = 'highpass';
    this.ropeFilter.frequency.value = 1400;
    this.ropeGain = this.ctx.createGain();
    this.ropeGain.gain.value = 0.0;
    this.ropeSrc.connect(this.ropeFilter).connect(this.ropeGain).connect(this.masterGain);
    this.ropeSrc.start();

    this.initialized = true;
  }

  // Synthesize metallic piton hammer strike & high-Q steel ring
  playPitonStrike() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    // Impact transient
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.09);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);

    // Metallic harmonic ping
    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2840, now);
    ringGain.gain.setValueAtTime(0.18, now);
    ringGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);
    ring.connect(ringGain).connect(this.masterGain);
    ring.start(now);
    ring.stop(now + 0.46);
  }

  // Synthesize beacon capture chord
  playBeaconChime() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      g.gain.setValueAtTime(0.15, now + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.8);
      osc.connect(g).connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.85);
    });
  }

  // Synthesize crunching laterite/scree footstep
  playFootstep(friction) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    // Loose scree has higher gravel frequency than packed soil
    filter.frequency.value = friction < 0.4 ? 1650 : 850;
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter).connect(g).connect(this.masterGain);
    src.start(now, Math.random() * 1.5, 0.1);
  }

  update(dt, player, activeWind, traversal, friction) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    // 1. Modulate Harmattan wind pitch & gain by wind speed and altitude
    const windSpeed = activeWind.length();
    const altBoost = THREE.MathUtils.clamp(player.pos.y / 650, 0.2, 1.5);
    this.windFilter.frequency.setTargetAtTime(220 + windSpeed * 14 * altBoost, now, 0.1);
    this.windGain.gain.setTargetAtTime(THREE.MathUtils.clamp((windSpeed / 45) * 0.45, 0.04, 0.55), now, 0.1);

    // 2. Spatial Waterfall Attenuation
    let minFallDist = 9999;
    for (const wf of this.waterfalls) {
      const d = player.pos.distanceTo(wf);
      if (d < minFallDist) minFallDist = d;
    }
    const fallVol = THREE.MathUtils.clamp(1.0 - minFallDist / 320, 0, 1);
    this.fallGain.gain.setTargetAtTime(fallVol * fallVol * 0.55, now, 0.1);

    // 3. Rope Tension / Rappel Friction Foley
    const ropeSpeed = (traversal.grappleState !== 'IDLE' || traversal.isRappelling)
      ? player.vel.length()
      : 0;
    this.ropeGain.gain.setTargetAtTime(THREE.MathUtils.clamp(ropeSpeed / 32, 0, 0.4), now, 0.05);
    this.ropeFilter.frequency.setTargetAtTime(1100 + ropeSpeed * 45, now, 0.05);

    // 4. Footstep Cadence
    const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
    if (player.grounded && horizSpeed > 2.2) {
      this.stepTimer += dt * horizSpeed * 0.28;
      if (this.stepTimer >= 1.0) {
        this.stepTimer = 0;
        this.playFootstep(friction);
      }
    }
  }
}
