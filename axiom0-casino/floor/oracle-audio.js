/**
 * ORACLE AUDIO — one Web Audio graph for the whole Oracle world.
 *
 * Every visual reads a single normalized SignalFrame, refreshed once per frame:
 *   subBass, midRange, highTransient (0..1), level, kick, bands[8], trackTime, isYouTube
 * Sources, loudest wins:
 *   1. Howard's synth (Oracle drops, jazz chords, the decks you spin) — real analysis.
 *   2. Stage Path A: MP4 / WebM / HLS video routed through an AnalyserNode — real analysis.
 *   3. Stage Path B: YouTube. Its audio is sealed inside the iframe, so a deterministic
 *      beat engine (track BPM + energy tag, locked to the player's currentTime) stands in.
 * Everything starts only after a tap or key press (browser autoplay rules).
 */
import * as THREE from './three.module.js';

const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);

export const SignalFrame = {
  subBass: 0, midRange: 0, highTransient: 0, level: 0, kick: 0,
  bands: new Array(8).fill(0), trackTime: 0, isYouTube: false,
  // aliases read by the world
  get mid() { return this.midRange; }, get high() { return this.highTransient; },
};

// Deck tracks: generated live, nothing downloaded.
export const DECK_TRACKS = [
  { id: 'vine', name: '18th & Vine Swing', bpm: 132, swing: .64, kind: 'swing',
    chords: [[48, 58, 63, 67, 74], [41, 51, 57, 62, 67], [46, 57, 62, 65, 72], [43, 53, 59, 63, 68]] },  // Cm9 F13 Bbmaj9 G7b13
  { id: 'paseo', name: 'Paseo Boom Bap', bpm: 90, swing: .57, kind: 'boombap',
    chords: [[41, 56, 60, 63, 67], [39, 55, 58, 62, 67], [37, 53, 56, 60, 65], [36, 52, 55, 58, 61]] },  // Fm9 Ebmaj9 Dbmaj9 C7b9
  { id: 'westport', name: 'Westport After Dark', bpm: 122, swing: .5, kind: 'house',
    chords: [[45, 55, 60, 64, 71], [45, 55, 60, 64, 71], [43, 53, 57, 62, 69], [41, 52, 57, 60, 67]] },
  { id: 'river', name: 'River Drift', bpm: 72, swing: .5, kind: 'ambient',
    chords: [[38, 57, 62, 64, 69], [43, 59, 62, 66, 71], [36, 55, 60, 64, 67], [41, 57, 60, 64, 69]] },
];

export class OracleAudio {
  constructor() {
    this.ctx = null; this.on = false; this.deck = null; this.step = 0; this.nextTime = 0; this.timer = null;
    this.tempo = 1; this.stage = null; this.beat = null; this.lastKickAt = 0;
    this.buf = new Uint8Array(128); this.buf2 = new Uint8Array(128);
    this.prevSub = 0;
  }

  // Must run inside a user gesture.
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; }
    const ctx = this.ctx = THREE.AudioContext.getContext();
    if (ctx.state === 'suspended') ctx.resume();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    // Synth bus: filter -> echo -> master, analysed before the master fader.
    this.synth = ctx.createGain(); this.synth.gain.value = .8;
    this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 18000; this.filter.Q.value = .8;
    this.delay = ctx.createDelay(1.5); this.delay.delayTime.value = .36;
    this.fb = ctx.createGain(); this.fb.gain.value = 0;
    this.wet = ctx.createGain(); this.wet.gain.value = 0;
    this.synth.connect(this.filter); this.filter.connect(this.master);
    this.filter.connect(this.delay); this.delay.connect(this.fb); this.fb.connect(this.delay); this.delay.connect(this.wet); this.wet.connect(this.master);
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 256; this.analyser.smoothingTimeConstant = .72;
    this.filter.connect(this.analyser);
    // Shared vinyl-crackle loop (quiet; louder while a disk spins).
    const len = ctx.sampleRate * 2, nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() < .0009 ? (Math.random() * 2 - 1) * .9 : (Math.random() * 2 - 1) * .012;
    this.crackle = ctx.createBufferSource(); this.crackle.buffer = nb; this.crackle.loop = true;
    this.crackleGain = ctx.createGain(); this.crackleGain.gain.value = 0;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    this.crackle.connect(hp); hp.connect(this.crackleGain); this.crackleGain.connect(this.synth); this.crackle.start();
    this.noise = (() => { const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; return b; })();
    return ctx;
  }

  setOn(on) {
    this.ensure(); this.on = on;
    this.master.gain.setTargetAtTime(on ? .9 : 0, this.ctx.currentTime, .08);
  }

  /* ----- instruments ----- */
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); }
  osc(type, f, t, dur, peak, a = .005, dest = this.synth) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = f;
    this.env(g, t, a, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + .05); return o;
  }
  noiseHit(t, dur, peak, type, freq, q = 1) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q; this.env(g, t, .002, peak, dur);
    s.connect(f); f.connect(g); g.connect(this.synth); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  kick(t, peak = .9) { const o = this.osc('sine', 150, t, .32, peak, .002); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .18); }
  snare(t, peak = .4) { this.noiseHit(t, .18, peak, 'bandpass', 1900, .8); this.osc('triangle', 190, t, .08, peak * .5); }
  brush(t, peak = .16) { this.noiseHit(t, .22, peak, 'bandpass', 3200, .5); }
  hat(t, peak = .1, open = false) { this.noiseHit(t, open ? .2 : .045, peak, 'highpass', 8000); }
  ride(t, peak = .07) { this.osc('square', 5200, t, .25, peak * .4, .001); this.noiseHit(t, .3, peak, 'highpass', 9000); }
  // Rhodes-ish electric piano: sine + soft 2nd partial, shared gentle tremolo feel.
  keys(notes, t, dur, peak = .07) {
    for (const m of notes) { const f = NOTE(m); this.osc('sine', f, t, dur, peak, .006); this.osc('triangle', f * 2, t, dur * .45, peak * .18, .004); this.osc('sine', f * 1.003, t, dur, peak * .5, .01); }
  }
  bass(m, t, dur, peak = .35) { const o = this.osc('sine', NOTE(m), t, dur, peak, .006); this.osc('triangle', NOTE(m), t, dur * .6, peak * .25); return o; }
  pad(notes, t, dur, peak = .04) { for (const m of notes) { const o = this.osc('sawtooth', NOTE(m), t, dur, peak, dur * .35); o.detune.value = (Math.random() - .5) * 14; } }

  /* ----- Oracle moments ----- */
  // Deep sub-bass vinyl drop: the disk lands on the platter.
  drop() {
    if (!this.ctx) return; const t = this.ctx.currentTime + .02;
    const o = this.osc('sine', 120, t, 2.6, 1.0, .01); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.4);
    this.noiseHit(t, .09, .5, 'bandpass', 2400, 2);           // needle touch
    this.noiseHit(t + .05, .5, .12, 'lowpass', 600);
    this.crackleGain.gain.setTargetAtTime(.55, t, .2);
    this.lastKickAt = performance.now();
  }
  // 1920s jazz-inflected chords under a reading: a Charleston figure, two bars.
  reading(bars = 3) {
    if (!this.ctx) return; const tr = DECK_TRACKS[0], beat = 60 / 112, t0 = this.ctx.currentTime + .45;
    for (let b = 0; b < bars; b++) {
      const ch = tr.chords[b % 4], bt = t0 + b * beat * 4;
      this.keys(ch.slice(1), bt, beat * 1.2, .06); this.keys(ch.slice(1), bt + beat * 1.5, beat * 2, .05);   // Charleston
      for (let q = 0; q < 4; q++) this.bass(ch[0] + [0, 7, 12, 10][q], bt + q * beat, beat * .9, .26);
      for (let q = 0; q < 4; q++) { this.ride(bt + q * beat); if (q % 2) this.brush(bt + q * beat); }
    }
  }
  scratch() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 6; const tt = t + i * .13;
      f.frequency.setValueAtTime(400, tt); f.frequency.exponentialRampToValueAtTime(i % 2 ? 300 : 3200, tt + .11);
      this.env(g, tt, .005, .5, .12); s.connect(f); f.connect(g); g.connect(this.synth); s.start(tt); s.stop(tt + .2);
    }
  }
  chime(up = true) { if (!this.ctx) return; const t = this.ctx.currentTime; [76, 79, 84, 88].forEach((m, i) => this.osc('sine', NOTE(up ? m : m - 12), t + i * .06, .5, .09)); }
  cascade(n) { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 6 + n * 2; i++) this.osc('triangle', NOTE(72 + ((i * 5) % 19)), t + i * .045, .4, .06); this.osc('sine', 55, t, 1.2, .6); }
  whoosh() { if (!this.ctx) return; const t = this.ctx.currentTime; const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(5000, t + .9);
    this.env(g, t, .3, .35, .8); s.connect(f); f.connect(g); g.connect(this.synth); s.start(t); s.stop(t + 1.3); }

  /* ----- the decks ----- */
  playDeck(id) {
    this.ensure(); this.deck = DECK_TRACKS.find((d) => d.id === id) || DECK_TRACKS[0];
    this.step = 0; this.nextTime = this.ctx.currentTime + .08;
    this.crackleGain.gain.setTargetAtTime(this.deck.kind === 'boombap' ? .5 : .2, this.ctx.currentTime, .3);
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 25);
  }
  stopDeck() { this.deck = null; clearInterval(this.timer); this.timer = null; if (this.ctx) this.crackleGain.gain.setTargetAtTime(.04, this.ctx.currentTime, .3); }
  setFilter(k) { if (this.ctx) this.filter.frequency.setTargetAtTime(220 * Math.pow(80, k), this.ctx.currentTime, .05); }
  setEcho(k) { if (this.ctx) { this.fb.gain.setTargetAtTime(k * .62, this.ctx.currentTime, .05); this.wet.gain.setTargetAtTime(k * .55, this.ctx.currentTime, .05); } }
  setTempo(k) { this.tempo = k; }
  schedule() {
    const d = this.deck; if (!d || !this.ctx) return;
    const sixteenth = 60 / (d.bpm * this.tempo) / 4;
    while (this.nextTime < this.ctx.currentTime + .12) {
      const s = this.step % 16, bar = Math.floor(this.step / 16) % 4, ch = d.chords[bar];
      let t = this.nextTime; if (s % 2) t += (d.swing - .5) * sixteenth * 2;
      const beat = s % 4 === 0;
      if (d.kind === 'swing') {
        if (s === 0 || s === 8) this.kick(t, .55);
        if (beat) { this.bass(ch[0] + [0, 7, 12, 10][s / 4], t, sixteenth * 3.6, .3); this.ride(t); }
        if (s === 4 || s === 12) this.brush(t, .2);
        if (s === 14 || s === 6) this.ride(t, .05);
        if (s === 0) this.keys(ch.slice(1), t, sixteenth * 4, .055);
        if (s === 6) this.keys(ch.slice(1), t, sixteenth * 6, .05);
      } else if (d.kind === 'boombap') {
        if (s === 0 || s === 10 || (s === 7 && bar % 2)) this.kick(t, .95);
        if (s === 4 || s === 12) this.snare(t, .45);
        if (s % 2 === 0) this.hat(t, s % 4 ? .05 : .08);
        if (s === 0) { this.keys(ch.slice(1), t, sixteenth * 10, .05); this.bass(ch[0], t, sixteenth * 6, .38); }
        if (s === 10) this.bass(ch[0] + 12, t, sixteenth * 3, .26);
      } else if (d.kind === 'house') {
        if (beat) this.kick(t, .85);
        if (s % 4 === 2) this.hat(t, .09, true);
        if (s === 4 || s === 12) this.noiseHit(t, .12, .2, 'bandpass', 1500);
        if (s === 2 || s === 7 || s === 10) this.keys(ch.slice(1), t, sixteenth * 1.5, .05);
        if (s % 4 === 2) this.bass(ch[0] + 12 * (s === 14 ? 1 : 0), t, sixteenth * 1.6, .34);
      } else {
        if (s === 0) { this.pad(ch, t, sixteenth * 16, .028); this.bass(ch[0] - 12, t, sixteenth * 15, .22); }
        if (s % 3 === 0) this.osc('sine', NOTE(ch[1 + (s % 4)] + 24), t, .9, .03);
      }
      if (beat && (d.kind !== 'ambient')) this.lastKickAt = performance.now() + (t - this.ctx.currentTime) * 1000;
      this.step++; this.nextTime += sixteenth;
    }
  }

  /* ----- the stage feed ----- */
  // Path A: a same-origin or CORS-enabled <video>. Returns the source node for spatial routing.
  attachStageMedia(video) {
    this.ensure();
    if (!this.stage || this.stage.video !== video) {
      let src = null;
      try { src = this.ctx.createMediaElementSource(video); } catch { src = null; }
      const an = this.ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .6;
      if (src) src.connect(an);
      this.stage = { video, src, an };
    }
    return this.stage.src;
  }
  detachStage() { this.stage = null; }
  // Path B: deterministic beat engine for YouTube.
  setBeat(meta) { this.beat = meta ? { bpm: +meta.bpm || 120, energy: meta.energy || 'groove', time: 0, playing: false } : null; }

  /* ----- per frame ----- */
  frame(dt) {
    const S = SignalFrame; let sub = 0, mid = 0, hi = 0, lvl = 0; const bands = [0, 0, 0, 0, 0, 0, 0, 0];
    const take = (an, buf, gain = 1) => {
      an.getByteFrequencyData(buf);
      const avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += buf[i]; return s / (b - a) / 255; };
      sub = Math.max(sub, avg(1, 4) * gain); mid = Math.max(mid, avg(6, 30) * gain); hi = Math.max(hi, avg(40, 100) * gain);
      for (let b = 0; b < 8; b++) bands[b] = Math.max(bands[b], avg(1 + b * 7, 8 + b * 7) * gain);
      lvl = Math.max(lvl, avg(1, 100) * gain);
    };
    if (this.ctx && this.on) {
      take(this.analyser, this.buf);
      if (this.stage && this.stage.src && !this.stage.video.paused) take(this.stage.an, this.buf2, 1.15);
    }
    S.isYouTube = !!(this.beat && this.beat.playing);
    if (S.isYouTube) {
      const b = this.beat, ph = b.time * b.bpm / 60, f = ph - Math.floor(ph), bar = Math.floor(ph / 4);
      const prof = { chaos: [1, .9, .8], thrash: [1, .9, .8], groove: [.9, .6, .45], heavy: [1, .7, .5], ambient: [.35, .4, .25], jazz: [.55, .55, .5] }[b.energy] || [.8, .6, .45];
      const rnd = (n) => { const x = Math.sin(n * 91.7 + bar * 13.1) * 43758.5; return x - Math.floor(x); };
      let k = Math.exp(-f * 7) * prof[0];
      if ((b.energy === 'chaos' || b.energy === 'thrash') && rnd(Math.floor(ph * 2)) > .55) k = Math.max(k, Math.exp(-((ph * 2) % 1) * 9) * .9);
      sub = Math.max(sub, k); mid = Math.max(mid, (.45 + .45 * Math.sin(ph * Math.PI)) * prof[1]);
      hi = Math.max(hi, (Math.floor(ph) % 2 ? Math.exp(-f * 10) : 0) * prof[2]);
      for (let i = 0; i < 8; i++) bands[i] = Math.max(bands[i], (i < 3 ? k : mid * (.6 + .4 * rnd(i + Math.floor(ph))))); lvl = Math.max(lvl, (k + mid) / 2);
      S.trackTime = b.time;
    } else if (this.stage && this.stage.video && !this.stage.video.paused) S.trackTime = this.stage.video.currentTime;
    // Kick: a rising edge in the sub band, or a scheduled synth kick.
    const edge = sub - this.prevSub > .12 && sub > .45; this.prevSub = sub;
    const synthKick = performance.now() - this.lastKickAt;
    const kickNow = edge || (synthKick >= 0 && synthKick < 90);
    S.kick = kickNow ? 1 : Math.max(0, S.kick - dt * 5);
    const ease = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
    S.subBass = ease(S.subBass, sub, 14); S.midRange = ease(S.midRange, mid, 10); S.highTransient = ease(S.highTransient, hi, 18);
    S.level = ease(S.level, lvl, 8);
    for (let i = 0; i < 8; i++) S.bands[i] = ease(S.bands[i], bands[i], 10);
    return S;
  }
}
