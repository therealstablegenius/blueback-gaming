// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';


// =========================================================================
// 1. PROCEDURAL WEB AUDIO SOUNDSCAPE, ENGINE SYNTH & RADIO CHIRP
// =========================================================================
class AfricaAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.windGain = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.stepTimer = 0;
    this.callTimer = 4.0;
  }

  toggle() {
    if (!this.ctx) this._init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = !this.enabled;
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.35 : 0.0, this.ctx.currentTime, 0.08);
    return this.enabled;
  }

  _init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    noise.connect(windFilter).connect(this.windGain).connect(this.masterGain);
    noise.start();

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 42;

    this.engineSubOsc = this.ctx.createOscillator();
    this.engineSubOsc.type = 'triangle';
    this.engineSubOsc.frequency.value = 21;

    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 190;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc.connect(engineFilter);
    this.engineSubOsc.connect(engineFilter);
    engineFilter.connect(this.engineGain).connect(this.masterGain);

    this.engineOsc.start();
    this.engineSubOsc.start();
  }

  playRadioChirp(isPing = false) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isPing ? 1320 : 1850, now);
    osc.frequency.setValueAtTime(isPing ? 1760 : 1420, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playFootstep() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playWildlifeCall() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 680 + Math.random() * 520;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + 0.36);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  update(dt, { mode, speed, altitude, throttle }) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const targetWind = THREE.MathUtils.clamp(0.1 + speed * 0.004 + Math.max(0, altitude) * 0.0005, 0.1, 0.48);
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.1);
    if (mode === 'WALK') {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.1);
      if (speed > 0.6) {
        this.stepTimer -= dt * (speed * 0.45);
        if (this.stepTimer <= 0) {
          this.playFootstep();
          this.stepTimer = 1.0;
        }
      }
    } else if (mode === 'HELI') {
      // Low-frequency rotor blade thump
      const rotorFreq = 26 + throttle * 32;
      this.engineOsc.frequency.setTargetAtTime(rotorFreq, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(rotorFreq * 0.5, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.3, now, 0.1);
    } else if (mode === 'DRIVE' || mode === 'PASSENGER_JEEP') {
      const rpm = 38 + speed * 3.2;
      this.engineOsc.frequency.setTargetAtTime(rpm, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(rpm * 0.5, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.24, now, 0.1);
    } else {
      const propFreq = 52 + throttle * 95 + speed * 0.8;
      this.engineOsc.frequency.setTargetAtTime(propFreq, now, 0.08);
      this.engineSubOsc.frequency.setTargetAtTime(propFreq * 0.5, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.28, now, 0.1);
    }
    this.callTimer -= dt;
    if (this.callTimer <= 0) {
      this.playWildlifeCall();
      this.callTimer = 5 + Math.random() * 8;
    }
  }
}

export { AfricaAudioEngine };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: audio.js');
