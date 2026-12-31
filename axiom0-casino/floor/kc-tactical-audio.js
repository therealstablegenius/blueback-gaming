/**
 * KC-3D LAW ENFORCEMENT ENGINE — TACTICAL AUDIO ENGINE.
 * Howard's kit (2026-12-28: src/systems/tacticalAudioEngine.js, drop 4 + drop 6 patch),
 * woven into the floor verbatim except the module filename. ONE correction, flagged by
 * Howard himself in drop 6 and applied here: his paste read `exponentialRampToValueTime`
 * inside playJurisdictionLock — the Web Audio method is exponentialRampToValueAtTime.
 * Local-first Web Audio synthesis: radio squelch tails, HUD jurisdiction lock tones, a
 * distance-attenuated pursuit siren — hard gain caps, master 0.28. The engine's mute
 * FOLLOWS the game's master sound switch (wired in kc-police.js / kc-3d.js).
 */
export class TacticalAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.muted = false;
  }

  init() {
    if (this.ctx || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.28;
    this.masterGain.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.04);
    }
  }

  playJurisdictionLock(profile = {}) {
    this.init();
    if (!this.ctx || this.muted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(profile.hudToneHz || 660, now);
    osc.frequency.exponentialRampToValueAtTime((profile.hudToneHz || 660) * 1.25, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playRadioSquelch(tailMs = 140, bandpassHz = 1850) {
    this.init();
    if (!this.ctx || this.muted) return;

    const sampleCount = Math.max(1, Math.floor((this.ctx.sampleRate * tailMs) / 1000));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = 1 - i / sampleCount;
      data[i] = (Math.random() * 2 - 1) * env * 0.22;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = bandpassHz;
    filter.Q.value = 1.6;

    src.connect(filter);
    filter.connect(this.masterGain);
    src.start();
  }

  playOfficerCue(cuePacket, profile = {}) {
    if (!cuePacket) return;
    const tailMs = cuePacket.dsp?.squelchTailMs ?? profile.squelchTailMs ?? 140;
    const bandpassHz = cuePacket.dsp?.bandpassHz ?? 1450;
    this.playRadioSquelch(tailMs, bandpassHz);
  }

  setPursuitSiren(active, distanceMeters = 20, profile = {}) {
    this.init();
    if (!this.ctx) return;

    if (!active || this.muted) {
      if (this.sirenGain) {
        this.sirenGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const now = this.ctx.currentTime;
    if (!this.sirenOsc) {
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenGain = this.ctx.createGain();
      this.sirenOsc.type = 'sawtooth';
      this.sirenGain.gain.value = 0.0001;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.masterGain);
      this.sirenOsc.start(now);
    }

    const atten = Math.max(0.05, Math.min(1, 1 - distanceMeters / 110));
    const base = profile.chirpHz || 1100;
    const sweep = base + Math.sin(now * 6.5) * 240;

    this.sirenOsc.frequency.setTargetAtTime(sweep, now, 0.05);
    this.sirenGain.gain.setTargetAtTime(0.14 * atten, now, 0.08);
  }
}
