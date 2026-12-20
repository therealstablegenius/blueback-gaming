/**
 * Truth Ave Relay — PROCEDURAL V8 SUPERCHARGER & EXHAUST (Howard's ProceduralV8Audio spec).
 * Zero samples: detuned cylinder-bank saws through an asymmetric header waveshaper and a
 * throttle-opened exhaust filter, a Roots-blower whine, exhaust turbulence/backfire pops and
 * tire screech — all driven by the AerospaceVehicleCore state. Runs on the game's AudioContext
 * (unlocked by the START click); starts when you get in a car, fades out when you get out.
 */
export class ProceduralV8Audio {
  constructor(audio) {
    this.audio = audio; this.on = false; this.rpm = 850; this.idleRpm = 850; this.redlineRpm = 7200; this.gear = 1;
    this.gearRatios = [0, 3.15, 2.18, 1.62, 1.28, 1.0, 0.82]; this.finalDrive = 3.73; this.wheelRadius = 0.35; this._prevThr = 0; this.n = null;
  }
  get ctx() { return this.audio && this.audio.ctx; }
  _build() {
    const c = this.ctx; if (!c || this.n) return;
    const n = {};
    n.master = c.createGain(); n.master.gain.value = 0;
    n.comp = c.createDynamicsCompressor(); n.comp.threshold.value = -12; n.comp.knee.value = 18; n.comp.ratio.value = 6; n.comp.attack.value = 0.005; n.comp.release.value = 0.12;
    n.master.connect(n.comp); n.comp.connect(this.audio.master || c.destination);
    // V8 banks + crank sub through the header waveshaper and the exhaust resonator
    n.a = c.createOscillator(); n.b = c.createOscillator(); n.sub = c.createOscillator();
    n.a.type = n.b.type = 'sawtooth'; n.sub.type = 'triangle'; n.a.detune.value = -14; n.b.detune.value = 16;
    n.clip = c.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i * 2 / 1024 - 1; curve[i] = Math.tanh(x * 2.8 + 0.18 * x * x); } n.clip.curve = curve; n.clip.oversample = '4x';
    n.exF = c.createBiquadFilter(); n.exF.type = 'lowpass'; n.exF.frequency.value = 240; n.exF.Q.value = 3.2;
    n.eng = c.createGain(); n.eng.gain.value = 0.45;
    n.a.connect(n.clip); n.b.connect(n.clip); n.sub.connect(n.exF); n.clip.connect(n.exF); n.exF.connect(n.eng); n.eng.connect(n.master);
    // Roots-blower supercharger whine
    n.sc1 = c.createOscillator(); n.sc2 = c.createOscillator(); n.sc1.type = 'sine'; n.sc2.type = 'triangle';
    n.scBP = c.createBiquadFilter(); n.scBP.type = 'bandpass'; n.scBP.frequency.value = 2800; n.scBP.Q.value = 4.5;
    n.scG = c.createGain(); n.scG.gain.value = 0; n.sc1.connect(n.scBP); n.sc2.connect(n.scBP); n.scBP.connect(n.scG); n.scG.connect(n.master);
    // exhaust turbulence / backfire + tire screech
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.exN = c.createBufferSource(); n.exN.buffer = buf; n.exN.loop = true; n.exNF = c.createBiquadFilter(); n.exNF.type = 'bandpass'; n.exNF.frequency.value = 160; n.exNF.Q.value = 1.4;
    n.exNG = c.createGain(); n.exNG.gain.value = 0.15; n.exN.connect(n.exNF); n.exNF.connect(n.exNG); n.exNG.connect(n.master);
    n.tN = c.createBufferSource(); n.tN.buffer = buf; n.tN.loop = true; n.tF = c.createBiquadFilter(); n.tF.type = 'bandpass'; n.tF.frequency.value = 1350; n.tF.Q.value = 7.5;
    n.tG = c.createGain(); n.tG.gain.value = 0; n.tN.connect(n.tF); n.tF.connect(n.tG); n.tG.connect(n.master);
    for (const o of [n.a, n.b, n.sub, n.sc1, n.sc2, n.exN, n.tN]) o.start();
    this.n = n;
  }
  start() { if (!this.ctx) return; this._build(); this.on = true; this.rpm = 850; this.gear = 1; this.n.master.gain.setTargetAtTime(0.38, this.ctx.currentTime, 0.2); }
  stop() { this.on = false; if (this.n) this.n.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25); }
  backfire() {
    if (!this.n) return; const t = this.ctx.currentTime, n = this.n;
    n.exNF.frequency.setValueAtTime(520, t); n.exNF.frequency.exponentialRampToValueAtTime(140, t + 0.14);
    n.exNG.gain.cancelScheduledValues(t); n.exNG.gain.setValueAtTime(0.85, t); n.exNG.gain.exponentialRampToValueAtTime(0.15, t + 0.16);
  }
  /** physics: AerospaceVehicleCore; stalled: Howard killed the engine. Returns { rpm, gear, mph }. */
  update(dt, t, physics, stalled = false, muted = false) {
    if (!this.on || !this.n || !physics) return null;
    const n = this.n, now = this.ctx.currentTime, s = physics.state, thr = stalled ? 0 : Math.max(0, physics.controls.throttle);
    n.master.gain.setTargetAtTime(muted ? 0 : stalled ? 0.05 : 0.38, now, 0.1);
    const speed = Math.hypot(s[3], s[5]), wheelRpm = speed / (2 * Math.PI * this.wheelRadius) * 60;
    let target = Math.max(this.idleRpm, wheelRpm * this.gearRatios[this.gear] * this.finalDrive);
    if (target > 6650 && this.gear < 6) { this.gear++; this.backfire(); } else if (target < 2600 && this.gear > 1) this.gear--;
    if (thr > 0.1 && speed < 8) target = Math.max(target, this.idleRpm + thr * 4600); // burnout free-rev
    if (stalled) target = 0;
    this.rpm += (Math.min(this.redlineRpm, target) - this.rpm) * Math.min(1, dt * 14);
    const rpm = Math.max(0, this.rpm + (this.rpm < 1300 && !stalled ? Math.sin(t * 28) * 55 : 0)), fire = rpm / 60 * 4;
    n.a.frequency.setTargetAtTime(Math.max(1, fire * 0.5), now, 0.015); n.b.frequency.setTargetAtTime(Math.max(1, fire * 0.504), now, 0.015); n.sub.frequency.setTargetAtTime(Math.max(1, fire * 0.25), now, 0.015);
    n.exF.frequency.setTargetAtTime(180 + rpm / this.redlineRpm * 550 + thr * 680, now, 0.02);
    n.eng.gain.setTargetAtTime(stalled ? 0 : 0.36 + thr * 0.28, now, 0.02);
    const sc = 950 + rpm / this.redlineRpm * 4600;
    n.sc1.frequency.setTargetAtTime(sc, now, 0.015); n.sc2.frequency.setTargetAtTime(sc * 1.5, now, 0.015); n.scBP.frequency.setTargetAtTime(sc * 1.1, now, 0.02);
    n.scG.gain.setTargetAtTime(Math.pow(thr, 1.4) * (rpm / this.redlineRpm) * 0.22, now, 0.025);
    if (this._prevThr - thr > 0.45 && this.rpm > 3400) this.backfire();
    this._prevThr = thr;
    const y = physics.yaw, lat = Math.abs(s[3] * Math.cos(y) - s[5] * Math.sin(y)), slip = Math.min(1, Math.max(0, (lat - 2.8) / 6)) + (physics.controls.handbrake > 0 && speed > 6 ? 0.5 : 0);
    n.tG.gain.setTargetAtTime(Math.min(1, slip) * 0.28, now, 0.03); n.tF.frequency.setTargetAtTime(1150 + Math.min(1, slip) * 480, now, 0.03);
    return { rpm: Math.round(rpm), gear: this.gear, mph: Math.round(speed * 2.237) };
  }
}
