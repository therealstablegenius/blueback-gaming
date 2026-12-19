// HarmonicBoardAcoustics — the board is an instrument.
// Every square has a note of the minor pentatonic (file = scale degree, rank = octave),
// so each move is an FM phrase from its origin to its destination. Everything runs
// through a cathedral convolver (a synthesized impulse, nothing downloaded).
// Captures crunch, checks ring, mate resolves. Howard's voice ducks the bus.
const PENTA = [0, 3, 5, 7, 10];
export function squareNote(square) {
  const f = 'abcdefgh'.indexOf(square[0]), r = +square[1] - 1;
  const step = f + r * 2;                         // diagonal neighbours share colour, ranks climb
  return 45 + 12 * Math.floor(step / 5) + PENTA[step % 5];   // MIDI, A2 upward
}
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class HarmonicBoardAcoustics {
  constructor() { this.ctx = null; this.on = false; this.duckK = 1; }
  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    const ctx = this.ctx = new AC();
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(ctx.destination);
    this.duck = ctx.createGain(); this.duck.connect(this.out);
    this.dry = ctx.createGain(); this.dry.gain.value = .7; this.dry.connect(this.duck);
    this.verb = ctx.createConvolver(); this.verb.buffer = this.cathedral(3.6); this.wet = ctx.createGain(); this.wet.gain.value = .45;
    this.verb.connect(this.wet); this.wet.connect(this.duck);
    this.bus = ctx.createGain(); this.bus.connect(this.dry); this.bus.connect(this.verb);
    return ctx;
  }
  /** Stereo impulse: early reflections, then a long darkening tail. */
  cathedral(sec) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate, env = Math.pow(1 - i / n, 2.6) * Math.exp(-t * 1.1);
        lp += (Math.random() * 2 - 1 - lp) * Math.max(.04, .7 - t * .18);      // the tail loses its highs
        d[i] = lp * env * (t < .08 ? 1.8 * (Math.random() > .985 ? 1 : .2) : 1);
      }
    }
    return buf;
  }
  setOn(on) { this.on = on; if (on) { const c = this.ensure(); c?.resume?.(); } if (this.ctx) this.out.gain.setTargetAtTime(on ? .55 : 0, this.ctx.currentTime, .1); }
  setDuck(down) { if (this.ctx) this.duck.gain.setTargetAtTime(down ? .35 : 1, this.ctx.currentTime, down ? .05 : .4); }
  fm(freq, t, dur, { ratio = 2, index = 1.5, peak = .12, glideTo = 0, type = 'sine' } = {}) {
    const c = this.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.type = type; car.frequency.setValueAtTime(freq, t); if (glideTo) car.frequency.exponentialRampToValueAtTime(glideTo, t + dur * .6);
    mod.frequency.setValueAtTime(freq * ratio, t); if (glideTo) mod.frequency.exponentialRampToValueAtTime(glideTo * ratio, t + dur * .6);
    mg.gain.setValueAtTime(freq * index, t); mg.gain.exponentialRampToValueAtTime(freq * .05 + 1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(this.bus);
    car.start(t); mod.start(t); car.stop(t + dur + .05); mod.stop(t + dur + .05);
  }
  noise(t, dur, peak, freq, q = 1) {
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = peak;
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(t);
  }
  ready() { return this.on && this.ensure(); }
  /** A move: origin note glides to destination; heavier pieces speak lower and longer. */
  move(from, to, piece = 'p', { capture = false, check = false, castle = false, premove = false } = {}) {
    if (!this.ready()) return; const t = this.ctx.currentTime + .01;
    const weight = { p: 0, n: -5, b: -5, r: -12, q: -12, k: -17 }[piece] ?? 0;
    const a = hz(squareNote(from) + 12 + weight), b = hz(squareNote(to) + 12 + weight);
    this.fm(a, t, .5, { glideTo: b, ratio: piece === 'n' ? 3.5 : 2, index: premove ? .6 : 1.4, peak: .1 });
    this.noise(t, .05, .25, 2400, 3);                                    // wood on stone
    if (castle) this.fm(b * 1.5, t + .12, .7, { ratio: 1, index: .4, peak: .07 });
    if (capture) this.capture(to, t);
    if (check) this.check(t + .08);
  }
  capture(square, t = this.ctx.currentTime) {
    const f = hz(squareNote(square) - 12);
    this.fm(f, t, 1.1, { ratio: 1.41, index: 6, peak: .2, glideTo: f * .5 });
    this.noise(t, .4, .5, 900, .6); this.noise(t + .02, .9, .2, 5200, 2);
  }
  check(t = this.ctx.currentTime) { [0, 5, 10, 15].forEach((k, i) => this.fm(hz(69 + k), t + i * .03, 1.4, { ratio: 3.01, index: 2.2, peak: .05 })); }
  mate(won = true) {
    if (!this.ready()) return; const t = this.ctx.currentTime;
    const chord = won ? [45, 52, 57, 60, 64, 69, 76] : [45, 48, 51, 55, 58, 63];
    chord.forEach((m, i) => this.fm(hz(m), t + i * .09, 4.5, { ratio: 2, index: .8, peak: .07 }));
    this.noise(t, 2.5, .15, 300, .3);
  }
  tick(urgent = false) { if (!this.ready()) return; this.fm(urgent ? 1760 : 1320, this.ctx.currentTime, .06, { ratio: 1, index: .2, peak: urgent ? .06 : .025 }); }
  rank() { if (!this.ready()) return; const t = this.ctx.currentTime; [57, 60, 64, 67, 72, 76, 79, 84].forEach((m, i) => this.fm(hz(m), t + i * .07, 1.2, { ratio: 2, index: 1, peak: .06 })); }
  flow(level) { /* the drone under overdrive */
    if (!this.ready()) return;
    if (!this.drone) { const c = this.ctx; this.drone = c.createOscillator(); this.droneG = c.createGain(); this.drone.type = 'sawtooth'; this.drone.frequency.value = 55; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; this.drone.connect(f); f.connect(this.droneG); this.droneG.connect(this.bus); this.droneG.gain.value = 0; this.drone.start(); }
    this.droneG.gain.setTargetAtTime(level * .05, this.ctx.currentTime, .3);
  }
}
