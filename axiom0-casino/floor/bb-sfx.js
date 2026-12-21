/**
 * Blueback SOUND — synthesized in the browser (Web Audio), no audio files.
 *  Animals: hoofbeats (soft on grass, sharp on pavement, by gait), whinny and snort, chicken clucks,
 *           sheep baa, songbirds out in the country.
 *  Aircraft: turbine whine and roar (jets), blade-pass drone with harmonics (props), wind over the
 *            airframe by airspeed, runway rumble, tyre chirp on touchdown; muffled in the cockpit.
 *  Chase:   the Mounted Patrol's gallop closing in, police whistles.
 * Every sound has a position: volume falls with distance and it pans left/right of where you face.
 */
export class SFX {
  constructor() { this.ac = null; this.master = null; this.noise = null; this.loops = new Map(); this.muted = false; }
  unlock() {
    if (!this.ac) {
      try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
      this.master = this.ac.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ac.destination);
      const len = this.ac.sampleRate * 2, b = this.ac.createBuffer(1, len, this.ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
    } else if (this.ac.state === 'suspended') this.ac.resume();
    return true;
  }
  get ready() { return !!this.ac && this.ac.state === 'running' && !this.muted; }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.9; }
  /** Output chain for a one-shot: gain → pan → master. */
  out(vol = 1, pan = 0) {
    const g = this.ac.createGain(), p = this.ac.createStereoPanner ? this.ac.createStereoPanner() : null;
    g.gain.value = vol; if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(this.master); } else g.connect(this.master);
    return g;
  }
  noiseSrc() { const s = this.ac.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopStart = Math.random(); return s; }
  /** Where a sound is: volume by distance (m), pan by bearing relative to where the listener faces. */
  static place(lx, lz, lyaw, sx, sz, range = 60) {
    const dx = sx - lx, dz = sz - lz, d = Math.hypot(dx, dz), rel = Math.atan2(dx, dz) - lyaw;
    return { vol: Math.max(0, 1 - d / range) ** 1.6, pan: -Math.sin(rel) * 0.85, d };
  }

  /* ---------------- animals ---------------- */
  hoof(surface = 'grass', vol = 1, pan = 0) {
    if (!this.ready || vol < 0.01) return; const t = this.ac.currentTime, o = this.out(vol * (surface === 'hard' ? 0.55 : 0.8), pan);
    const n = this.noiseSrc(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    f.type = surface === 'hard' ? 'bandpass' : 'lowpass'; f.frequency.value = surface === 'hard' ? 1900 + Math.random() * 400 : 380 + Math.random() * 120; f.Q.value = surface === 'hard' ? 4 : 0.7;
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + (surface === 'hard' ? 0.07 : 0.12));
    n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(t + 0.15);
    const k = this.ac.createOscillator(), kg = this.ac.createGain(); k.frequency.setValueAtTime(surface === 'hard' ? 320 : 95, t); k.frequency.exponentialRampToValueAtTime(50, t + 0.08);
    kg.gain.setValueAtTime(surface === 'hard' ? 0.25 : 0.6, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.1); k.connect(kg); kg.connect(o); k.start(t); k.stop(t + 0.12);
  }
  whinny(vol = 1, pan = 0, pitch = 1) {
    if (!this.ready || vol < 0.01) return; const t = this.ac.currentTime, o = this.out(vol * 0.35, pan), dur = 1.3;
    const s = this.ac.createOscillator(), vib = this.ac.createOscillator(), vg = this.ac.createGain(), f1 = this.ac.createBiquadFilter(), f2 = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.type = 'sawtooth'; const f0 = 520 * pitch;
    s.frequency.setValueAtTime(f0 * 0.8, t); s.frequency.linearRampToValueAtTime(f0 * 1.6, t + 0.18); s.frequency.linearRampToValueAtTime(f0 * 1.2, t + 0.6); s.frequency.linearRampToValueAtTime(f0 * 0.6, t + dur);
    vib.frequency.value = 11; vg.gain.value = f0 * 0.08; vib.connect(vg); vg.connect(s.frequency);
    f1.type = 'bandpass'; f1.frequency.value = 1100 * pitch; f1.Q.value = 3; f2.type = 'bandpass'; f2.frequency.value = 2400 * pitch; f2.Q.value = 5;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1, t + 0.08); g.gain.setValueAtTime(0.9, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f1); s.connect(f2); f1.connect(g); f2.connect(g); g.connect(o); s.start(t); vib.start(t); s.stop(t + dur); vib.stop(t + dur);
  }
  snort(vol = 1, pan = 0) {
    if (!this.ready || vol < 0.01) return; const t = this.ac.currentTime, o = this.out(vol * 0.5, pan), n = this.noiseSrc(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(300, t + 0.35); f.Q.value = 1.2;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(t + 0.45);
  }
  cluck(vol = 1, pan = 0) {
    if (!this.ready || vol < 0.01) return; const n = 2 + Math.floor(Math.random() * 3), o = this.out(vol * 0.3, pan);
    for (let i = 0; i < n; i++) {
      const t = this.ac.currentTime + i * (0.11 + Math.random() * 0.05), s = this.ac.createOscillator(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
      s.type = 'square'; s.frequency.setValueAtTime(700 + Math.random() * 120, t); s.frequency.exponentialRampToValueAtTime(420, t + 0.07);
      f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 2; g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      s.connect(f); f.connect(g); g.connect(o); s.start(t); s.stop(t + 0.09);
    }
  }
  baa(vol = 1, pan = 0) {
    if (!this.ready || vol < 0.01) return; const t = this.ac.currentTime, o = this.out(vol * 0.32, pan), dur = 0.75 + Math.random() * 0.3, f0 = 190 + Math.random() * 60;
    const s = this.ac.createOscillator(), vib = this.ac.createOscillator(), vg = this.ac.createGain(), f1 = this.ac.createBiquadFilter(), f2 = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.type = 'sawtooth'; s.frequency.setValueAtTime(f0, t); s.frequency.linearRampToValueAtTime(f0 * 1.1, t + 0.2); s.frequency.linearRampToValueAtTime(f0 * 0.92, t + dur);
    vib.frequency.value = 7; vg.gain.value = 9; vib.connect(vg); vg.connect(s.frequency);
    f1.type = 'bandpass'; f1.frequency.value = 650; f1.Q.value = 4; f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 6;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1, t + 0.06); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f1); s.connect(f2); f1.connect(g); f2.connect(g); g.connect(o); s.start(t); vib.start(t); s.stop(t + dur); vib.stop(t + dur);
  }
  bird(vol = 1, pan = 0) {
    if (!this.ready || vol < 0.01) return; const o = this.out(vol * 0.12, pan), n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 1600;
    for (let i = 0; i < n; i++) {
      const t = this.ac.currentTime + i * 0.09, s = this.ac.createOscillator(), g = this.ac.createGain();
      s.frequency.setValueAtTime(base, t); s.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.4), t + 0.06);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      s.connect(g); g.connect(o); s.start(t); s.stop(t + 0.08);
    }
  }
  whistle(vol = 1, pan = 0) {
    if (!this.ready || vol < 0.01) return; const t = this.ac.currentTime, o = this.out(vol * 0.18, pan), dur = 0.9;
    for (const f of [2850, 3120]) {
      const s = this.ac.createOscillator(), trill = this.ac.createOscillator(), tg = this.ac.createGain(), g = this.ac.createGain();
      s.frequency.value = f; trill.frequency.value = 28; tg.gain.value = 0.5; trill.connect(tg); tg.connect(g.gain);
      g.gain.setValueAtTime(0.5, t); g.gain.setValueAtTime(0.5, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(g); g.connect(o); s.start(t); trill.start(t); s.stop(t + dur); trill.stop(t + dur);
    }
  }
  chirp(vol = 1) { // tyres touching the runway
    if (!this.ready) return; const t = this.ac.currentTime, o = this.out(vol * 0.5, 0), n = this.noiseSrc(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    f.type = 'bandpass'; f.frequency.setValueAtTime(1600, t); f.frequency.linearRampToValueAtTime(900, t + 0.25); f.Q.value = 6;
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(t + 0.32);
  }

  /* ---------------- continuous sounds ---------------- */
  /** An aircraft engine. kind: 'jet' | 'prop'; blades, rpm for props. update({ n1, ias, inside }). */
  engine(kind = 'jet', opts = {}) {
    if (!this.ac) return null; const ac = this.ac, out = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; out.gain.value = 0; out.connect(lp); lp.connect(this.master);
    const parts = [];
    const rumble = this.noiseSrc(), rf = ac.createBiquadFilter(), rg = ac.createGain(); rf.type = 'lowpass'; rf.frequency.value = 180; rumble.connect(rf); rf.connect(rg); rg.connect(out); rumble.start(); parts.push(rumble);
    let whine, wg, roar, rog, buzz, bg, harm, hg;
    if (kind === 'jet') {
      whine = ac.createOscillator(); wg = ac.createGain(); whine.type = 'sine'; whine.connect(wg); wg.connect(out); whine.start(); parts.push(whine);
      roar = this.noiseSrc(); const bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.Q.value = 0.6; roar.connect(bf); rog = ac.createGain(); bf.connect(rog); rog.connect(out); roar.start(); parts.push(roar); roar.bf = bf;
    } else {
      buzz = ac.createOscillator(); bg = ac.createGain(); buzz.type = 'sawtooth'; const bfl = ac.createBiquadFilter(); bfl.type = 'lowpass'; bfl.frequency.value = 900; buzz.connect(bfl); bfl.connect(bg); bg.connect(out); buzz.start(); parts.push(buzz);
      harm = ac.createOscillator(); hg = ac.createGain(); harm.type = 'square'; harm.connect(hg); hg.connect(out); harm.start(); parts.push(harm);
      if (opts.turbine) { whine = ac.createOscillator(); wg = ac.createGain(); whine.connect(wg); wg.connect(out); whine.start(); parts.push(whine); }
    }
    const wind = this.noiseSrc(), wf = ac.createBiquadFilter(), windG = ac.createGain(); wf.type = 'bandpass'; wf.frequency.value = 600; wf.Q.value = 0.4; wind.connect(wf); wf.connect(windG); windG.connect(lp); wind.start(); parts.push(wind);
    const roll = this.noiseSrc(), rlf = ac.createBiquadFilter(), rollG = ac.createGain(); rlf.type = 'lowpass'; rlf.frequency.value = 120; roll.connect(rlf); rlf.connect(rollG); rollG.connect(lp); roll.start(); parts.push(roll);
    const sm = (p, v) => p.setTargetAtTime(v, ac.currentTime, 0.08);
    const api = {
      update({ n1 = 0.22, ias = 0, gs = 0, onGround = false, inside = false, vol = 1 }) {
        sm(out.gain, vol); sm(lp.frequency, inside ? 1400 : 16000);
        sm(rg.gain, 0.05 + n1 * 0.12);
        if (kind === 'jet') { sm(whine.frequency, 1800 + n1 * 5200); sm(wg.gain, 0.012 + n1 * 0.03); sm(roar.bf.frequency, 300 + n1 * 900); sm(rog.gain, 0.04 + n1 * n1 * 0.28); }
        else {
          const rpm = (opts.rpm || 2600) * (0.35 + 0.65 * n1), bp = rpm * (opts.blades || 2) / 60;
          sm(buzz.frequency, bp); sm(bg.gain, 0.05 + n1 * 0.16); sm(harm.frequency, rpm / 60 * 2); sm(hg.gain, 0.01 + n1 * 0.03);
          if (whine) { sm(whine.frequency, 2400 + n1 * 2400); sm(wg.gain, 0.008 + n1 * 0.015); }
        }
        sm(windG.gain, Math.min(0.35, (ias / 120) ** 2 * 0.3) * (inside ? 0.6 : 1)); sm(wf.frequency, 300 + ias * 6);
        sm(rollG.gain, onGround ? Math.min(0.4, gs / 40) : 0);
      },
      stop() { try { out.gain.setTargetAtTime(0, ac.currentTime, 0.2); setTimeout(() => parts.forEach((p) => { try { p.stop(); } catch { /* */ } }), 600); } catch { /* */ } },
    };
    return api;
  }
  /** Countryside air: wind that rises with your speed. update({ speed, vol }) */
  ambience() {
    if (!this.ac) return null; const ac = this.ac, n = this.noiseSrc(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(this.master); n.start();
    return { update({ speed = 0, vol = 1 }) { g.gain.setTargetAtTime((0.025 + Math.min(0.2, speed / 90)) * vol, ac.currentTime, 0.3); f.frequency.setTargetAtTime(400 + speed * 30, ac.currentTime, 0.3); }, stop() { try { n.stop(); } catch { /* */ } } };
  }
}

/** Gait rhythm: seconds between hoofbeats for a horse moving at `speed` m/s (walk 4-beat, trot 2, canter/gallop 3-beat). */
export function hoofInterval(speed) {
  if (speed < 0.3) return Infinity;
  if (speed < 2.5) return 0.32;           // walk
  if (speed < 6) return 0.24;             // trot
  if (speed < 11) return 0.15;            // canter
  return 0.1;                             // gallop
}
