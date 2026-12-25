'use strict';
/* THE THINGS WE KEEP — Stage 2 sound design: the colony's voice, WebAudio-SYNTHESIZED.
   No audio files ship for this scene either; every sound below is generated in
   code at play time (labeled honestly in ASSETS-USED.md). The colony does not
   roar — it STRUMS (a plucked strand: the sound of a touch arriving through
   silk), it DRUMS (taps on silk in pattern: the colony answering in rhythm —
   his pulse returned at colony time), it SKITTERS (a hundred small bodies
   moving as one weather), and under the cerebral layer it is WET (digestion:
   slow lowpassed swells with a bubbling LFO — the sound of a man being
   finished from the inside, heard from inside Chestnut's head, not the room).
   The Stage 1 crunch standard (boa-audio.js / TWK_AUDIO) still fires where
   this scene calls for impact. There is no music. Narration audio is NOT in
   this layer — it remains the explicit later step (see DESIGN.md).
   API: window.TWK_AUDIO2. */
(function () {
  let ctx = null, master = null;
  function ac() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noiseBuffer(seconds, brown) {
    const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w; }
    return buf;
  }
  function tap(t0, gain, freq) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.09, false);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 900; f.Q.value = 6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + 0.12);
  }
  /* A plucked strand: a bright triangle pluck with a falling pitch and two
     silk harmonics — the sound of news traveling through the web. */
  function strum(pitch) {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01, base = (pitch || 1) * 620;
    for (const [mult, gain, dur] of [[1, 0.32, 0.5], [2.02, 0.14, 0.32], [2.98, 0.07, 0.2]]) {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(base * mult, t0); o.frequency.exponentialRampToValueAtTime(base * mult * 0.82, t0 + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
    }
    tap(t0, 0.1, 2400);
    return true;
  }
  /* The colony drums back: his pulse, returned at colony time.
     Pattern: tap — tap-tap — pause — tap. Slow, deliberate, plural at the edges. */
  function drum() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.02;
    const beats = [0, 0.42, 0.62, 1.25];
    for (const b of beats) { tap(t0 + b, 0.4, 740); tap(t0 + b + 0.015, 0.18, 1180); tap(t0 + b - 0.012, 0.12, 560); }
    return true;
  }
  function drumSoft() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.02;
    tap(t0, 0.14, 700); tap(t0 + 0.5, 0.1, 980);
    return true;
  }
  /* A hundred small bodies, one weather: scattered high ticks in a pour. */
  function skitter(intensity) {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01, n = Math.floor(18 + 26 * Math.max(0.2, Math.min(1, intensity || 0.7)));
    for (let i = 0; i < n; i++) tap(t0 + Math.pow(Math.random(), 1.4) * 0.85, 0.05 + Math.random() * 0.09, 1800 + Math.random() * 2600);
    return true;
  }
  /* Wet digestion (cerebral layer only): a slow brown-noise swell through a
     lowpass whose cutoff breathes on a bubbling LFO — liquefaction, heard
     from inside his head. Deliberately not loud. The quiet is the obscenity. */
  function wet() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2.4, true); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(240, t0);
    f.frequency.linearRampToValueAtTime(520, t0 + 1.1); f.frequency.linearRampToValueAtTime(180, t0 + 2.3);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5;
    const lg = ctx.createGain(); lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.5);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.3);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); lfo.start(t0); src.stop(t0 + 2.4); lfo.stop(t0 + 2.4);
    return true;
  }
  if (typeof window !== 'undefined') window.TWK_AUDIO2 = { strum, drum, drumSoft, skitter, wet, unlock: () => !!ac(),
    describe: 'WebAudio-synthesized: strum/drum/skitter/wet generated in code at play time; no audio files, no narration audio in this layer.' };
  if (typeof module !== 'undefined') module.exports = { api: ['strum', 'drum', 'drumSoft', 'skitter', 'wet'] };
})();
