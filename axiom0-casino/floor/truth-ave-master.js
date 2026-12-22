/**
 * Truth Ave master output: one shared chain every game sound goes through.
 * Honest label: this is a SOFTWARE EQ, compressor and brickwall limiter, and a request for a high sample rate. It is not a
 * hardware DAC. The browser or the operating system may resample, and the sound card makes the final conversion.
 *
 *   sources -> input(-3 dB staging) -> low-cut 30 Hz -> sub shelf 60 Hz (BASS) -> low-mid cut 250 Hz
 *           -> presence 3 kHz (CLEAR VOICE) -> air shelf 10 kHz -> gentle bus compressor -> limiter(-1 dBFS) -> destination
 * Growls take a parallel saturation + sub path into the same input, so they hit deep and are still peak-limited.
 * While a line is spoken the bass shelf is ducked about 4 dB so speech stays clear.
 */
export const STAGING_DB = -3, LIMIT_DB = -1, DUCK_DB = -4;
export const EQ_BANDS = Object.freeze({
  lowCut: { type: 'highpass', freq: 30, q: 0.707 },
  sub: { type: 'lowshelf', freq: 60, maxDb: 10 },        // BASS slider: 0..100 % -> 0..+10 dB, default 60 % = +6 dB
  lowMid: { type: 'peaking', freq: 250, q: 0.9, db: -2 },
  presence: { type: 'peaking', freq: 3000, q: 0.9, db: 3 },   // CLEAR VOICE on
  air: { type: 'highshelf', freq: 10000, db: 2 },
});
export const SAMPLE_RATES = Object.freeze([96000, 48000]);
export const DEFAULTS = Object.freeze({ bass: 60, clear: true });

export const dbToGain = (db) => Math.pow(10, db / 20);
export const gainToDb = (g) => 20 * Math.log10(Math.max(1e-9, g));
export const clampPct = (p) => Math.max(0, Math.min(100, Number.isFinite(+p) ? +p : DEFAULTS.bass));
export const bassDb = (pct) => EQ_BANDS.sub.maxDb * clampPct(pct) / 100;
/** The sub-shelf gain at time t: base, ducked by DUCK_DB between start and end with an attack and a release ramp (seconds). */
export function duckedBassDb(pct, t, start, end, attack = 0.08, release = 0.5, depth = DUCK_DB) {
  const base = bassDb(pct); if (t <= start) return base; if (t < start + attack) return base + depth * ((t - start) / attack);
  if (t <= end) return base + depth; if (t < end + release) return base + depth * (1 - (t - end) / release); return base;
}
/** Peak of a source after staging, in dBFS, for a source whose own peak is peakDb. */
export const stagedPeakDb = (peakDb) => peakDb + STAGING_DB;
/** Soft saturation curve for the growl path (tanh), k = drive. */
export function saturationCurve(k = 6, n = 1024) { const c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }

/** Make the context: low-latency, highest rate that works (silent fallback to the browser default). */
export function createContext(AC) {
  for (const sampleRate of SAMPLE_RATES) { try { return new AC({ latencyHint: 'interactive', sampleRate }); } catch { /* try the next rate */ } }
  try { return new AC({ latencyHint: 'interactive' }); } catch { return new AC(); }
}

export function createMasterChain(ctx) {
  const mk = (t, f, extra = {}) => { const n = ctx.createBiquadFilter(); n.type = t; n.frequency.value = f; Object.assign(n, {}); for (const [k, v] of Object.entries(extra)) { if (k === 'q') n.Q.value = v; else if (k === 'db') n.gain.value = v; } return n; };
  const input = ctx.createGain(); input.gain.value = dbToGain(STAGING_DB);
  const lowCut = mk('highpass', EQ_BANDS.lowCut.freq, { q: EQ_BANDS.lowCut.q });
  const sub = mk('lowshelf', EQ_BANDS.sub.freq, { db: bassDb(DEFAULTS.bass) });
  const lowMid = mk('peaking', EQ_BANDS.lowMid.freq, { q: EQ_BANDS.lowMid.q, db: EQ_BANDS.lowMid.db });
  const presence = mk('peaking', EQ_BANDS.presence.freq, { q: EQ_BANDS.presence.q, db: DEFAULTS.clear ? EQ_BANDS.presence.db : 0 });
  const air = mk('highshelf', EQ_BANDS.air.freq, { db: EQ_BANDS.air.db });
  const bus = ctx.createDynamicsCompressor(); bus.threshold.value = -18; bus.knee.value = 24; bus.ratio.value = 2.5; bus.attack.value = 0.012; bus.release.value = 0.25;
  const limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = LIMIT_DB; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.1;
  input.connect(lowCut); lowCut.connect(sub); sub.connect(lowMid); lowMid.connect(presence); presence.connect(air); air.connect(bus); bus.connect(limiter); limiter.connect(ctx.destination);

  // Growl enhancer: parallel saturation + low-passed sub body, peak-limited on its own before it joins the main input.
  const growlIn = ctx.createGain(), shaper = ctx.createWaveShaper(); shaper.curve = saturationCurve(6); shaper.oversample = '4x';
  const body = ctx.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 140; body.Q.value = 0.8;
  const growlAmt = ctx.createGain(); growlAmt.gain.value = 0;
  const gl = ctx.createDynamicsCompressor(); gl.threshold.value = -10; gl.knee.value = 0; gl.ratio.value = 12; gl.attack.value = 0.002; gl.release.value = 0.08;
  growlIn.connect(shaper); shaper.connect(body); body.connect(growlAmt); growlAmt.connect(gl); gl.connect(input);

  const st = { bass: DEFAULTS.bass, clear: DEFAULTS.clear, ducks: 0, who: new Set() };
  const applySub = () => { const db = bassDb(st.bass) + (st.ducks > 0 ? DUCK_DB : 0); sub.gain.setTargetAtTime(db, ctx.currentTime, st.ducks > 0 ? 0.04 : 0.25); };
  const chain = {
    ctx, input, growlIn, nodes: { lowCut, sub, lowMid, presence, air, bus, limiter, shaper, growlAmt }, state: st, sampleRate: ctx.sampleRate,
    setBass(pct) { st.bass = clampPct(pct); applySub(); },
    setClearVoice(on) { st.clear = !!on; presence.gain.setTargetAtTime(on ? EQ_BANDS.presence.db : 0, ctx.currentTime, 0.1); },
    /** Keyed per speaker (browser speech, synth line), so a cancelled line that never reports its end cannot leave the bass ducked. */
    duckBass(on, who = 'speech') { if (on) st.who.add(who); else st.who.delete(who); st.ducks = st.who.size; applySub(); },
    /** 0..1: how much of the saturated sub path joins while a growl plays. */
    setGrowl(amt) { growlAmt.gain.setTargetAtTime(Math.max(0, Math.min(1, amt)) * dbToGain(-4), ctx.currentTime, 0.02); },
    label() { return `Software EQ + limiter · ${Math.round(ctx.sampleRate / 1000)} kHz${ctx.sampleRate >= 96000 ? ' (requested; your browser or sound card may resample)' : ''}`; },
  };
  ctx.axiomMaster = chain;
  return chain;
}
