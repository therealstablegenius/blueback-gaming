/** Train sounds, all synthesized: diesel, wheels, horn, bell, air, alarm. Starts only from the player's own press. */
export class RailSound {
  constructor() { this.muted = false; }
  start() {
    try {
      if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.out = c.createGain(); this.out.gain.value = 0; const press = c.createDynamicsCompressor(); this.out.connect(press); press.connect(c.destination);
        const b = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let x = 1234567; for (let i = 0; i < d.length; i++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; d[i] = x / 2147483648 - 1; }
        const voice = (type, freq, q, gain) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(this.out); s.start(); return { f, g }; };
        this.mute1 = c.createBiquadFilter(); this.mute1.type = 'lowpass'; this.mute1.frequency.value = 500; this.engineGain = c.createGain(); this.engineGain.gain.value = 0.16; this.mute1.connect(this.engineGain); this.engineGain.connect(this.out);
        this.osc = [1, 1.5, 2.02, 3.01].map((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = 26 * m; g.gain.value = [0.6, 0.35, 0.28, 0.12][i]; o.connect(g); g.connect(this.mute1); o.start(); return { o, m }; });
        this.fan = voice('bandpass', 420, 0.7, 0.02); this.roll = voice('lowpass', 260, 0.4, 0); this.hiss = voice('highpass', 3200, 0.5, 0); this.squeal = voice('bandpass', 2600, 14, 0);
        this.hornGain = c.createGain(); this.hornGain.gain.value = 0; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 2400; this.hornGain.connect(hf); hf.connect(this.out); for (const f of [311.1, 370, 415.3, 493.9, 622.3]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f * 0.998; g.gain.value = 0.16; o.connect(g); g.connect(this.hornGain); o.start(); } }
      this.ctx.resume?.(); this.on = true; this.level();
    } catch { this.ctx = null; }
  }
  level() { if (this.ctx) this.out.gain.setTargetAtTime(this.on && !this.muted ? 0.55 : 0, this.ctx.currentTime, 0.06); }
  mute(m) { this.muted = m; this.level(); } stop() { this.on = false; this.horn(false); this.ringing = false; this.alarmed = false; this.level(); }
  to(p, v, t = 0.12) { p.setTargetAtTime(v, this.ctx.currentTime, t); }
  update({ load, notch, v, cylinder, curve, slip, inside }) {
    if (!this.ctx || !this.on) return; const rpm = 0.32 + Math.max(0, notch) / 8 * 0.68, now = this.ctx.currentTime; this.rpm = (this.rpm ?? 0.32) + (rpm - (this.rpm ?? 0.32)) * 0.02; for (const { o, m } of this.osc) o.frequency.setTargetAtTime(25 * (0.6 + this.rpm * 1.3) * m, now, 0.15);
    this.to(this.engineGain.gain, 0.12 + load * 0.24); this.to(this.mute1.frequency, (inside ? 260 : 380) + load * 700); this.to(this.fan.g.gain, 0.012 + this.rpm * 0.03); this.to(this.roll.g.gain, Math.min(0.5, v * 0.016) * (inside ? 1.15 : 0.9)); this.to(this.roll.f.frequency, 120 + v * 16); this.to(this.squeal.g.gain, (curve > 4 && v > 4 ? 0.02 : 0) + (cylinder > 15 && v > 0.4 && v < 5 ? 0.03 : 0) + (slip ? 0.05 : 0));
    const step = 11.9 / Math.max(v, 0.01); this.gone = (this.gone || 0) + (now - (this.was ?? now)); this.was = now; if (v > 1 && this.gone > step) { this.gone = 0; this.knock(0.09, 150); this.knock(0.07, 140, 1.75 / v); }
    if (this.ringing && now > (this.nextBell || 0)) { this.nextBell = now + 0.52; this.strike(1180, 0.11, 0.5); this.strike(2760, 0.04, 0.3); } if (this.alarmed && now > (this.nextAlarm || 0)) { this.nextAlarm = now + 0.55; this.strike(920, 0.06, 0.18); }
  }
  strike(f, g, t, at = 0) { if (!this.ctx || !this.on) return; const c = this.ctx, o = c.createOscillator(), e = c.createGain(), s = c.currentTime + at; o.frequency.value = f; e.gain.setValueAtTime(g, s); e.gain.exponentialRampToValueAtTime(0.0005, s + t); o.connect(e); e.connect(this.out); o.start(s); o.stop(s + t + 0.02); }
  knock(g, f, at = 0) { this.strike(f, g, 0.07, at); } click() { this.strike(1500, 0.05, 0.04); } chime() { this.strike(784, 0.12, 0.7); this.strike(988, 0.12, 0.9, 0.22); }
  horn(on) { if (this.ctx) this.to(this.hornGain.gain, on && this.on ? 0.55 : 0, on ? 0.05 : 0.12); } bell(on) { this.ringing = on; } alarm(on) { this.alarmed = on; }
  air(k) { if (!this.ctx) return; const g = this.hiss.g.gain, n = this.ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(0.22 * k, n); g.setTargetAtTime(0, n + 0.3, 0.6); } crash() { this.air(1); this.strike(48, 0.9, 1.4); this.strike(83, 0.6, 1); }
}
