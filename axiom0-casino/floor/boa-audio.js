'use strict';
/* THE THINGS WE KEEP — Stage 1 sound design: WebAudio-SYNTHESIZED impact layer.
   No audio files ship for the scene; every sound below is generated in code at
   play time (labeled honestly in ASSETS-USED.md): bone-crunch impacts (layered
   noise bursts through sweeping bandpass filters + a low body thump + crackle),
   a wet spurt (falling lowpass noise), scale rustle, a room tone (brown-noise
   loop + mains hum, very low), and a heartbeat that follows the Haunting.
   Sounds fire on the player's interactions, timed to the 3D events — the crunch
   lands when the replay boa strikes, not under music; there is no music.
   Narration audio is NOT in this layer (see report): it is the explicit next
   step on the KC3D narration pipeline. API: window.TWK_AUDIO. */
(function () {
  let ctx = null, master = null, toneNodes = null;
  function ac() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noiseBuffer(seconds, brown) {
    const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w; }
    return buf;
  }
  function burst(t0, dur, freqA, freqB, gain, type) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur + 0.05, false);
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(freqA, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, freqB), t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + dur + 0.1);
  }
  function thump(t0, gain, freq) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(freq || 68, t0); o.frequency.exponentialRampToValueAtTime(30, t0 + 0.28);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.36);
  }
  /* The crunch: skull-and-rib arithmetic, layered. intensity 0..1 scales the stack. */
  function crunch(intensity) {
    if (!ac()) return false; const k = Math.max(0.2, Math.min(1, intensity || 1)), t0 = ctx.currentTime + 0.01;
    thump(t0, 0.85 * k, 74);
    burst(t0, 0.16, 2600, 300, 0.75 * k);
    burst(t0 + 0.05, 0.22, 1500, 180, 0.8 * k);
    burst(t0 + 0.13, 0.3, 900, 120, 0.7 * k);
    for (let i = 0; i < 7; i++) burst(t0 + 0.03 + i * 0.045 + Math.random() * 0.02, 0.05, 2000 + Math.random() * 2500, 500, 0.3 * k);
    thump(t0 + 0.16, 0.5 * k, 52);
    return true;
  }
  function spurt() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.7, false);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(3200, t0); f.frequency.exponentialRampToValueAtTime(220, t0 + 0.55);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + 0.75);
    return true;
  }
  function rustle() {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    burst(t0, 0.5, 700, 2400, 0.16, 'bandpass'); burst(t0 + 0.2, 0.4, 500, 1800, 0.12, 'bandpass');
    return true;
  }
  function heartbeat(rate) {
    if (!ac()) return false; const t0 = ctx.currentTime + 0.01;
    thump(t0, 0.34, 58); thump(t0 + (rate || 0.32), 0.22, 50);
    return true;
  }
  function toneStart() {
    if (!ac() || toneNodes) return !!ctx;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(3, true); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 59;
    const hg = ctx.createGain(); hg.gain.value = 0.006;
    src.connect(f); f.connect(g); g.connect(master); hum.connect(hg); hg.connect(master);
    src.start(); hum.start(); toneNodes = { src, hum };
    return true;
  }
  function toneStop() { if (toneNodes) { try { toneNodes.src.stop(); toneNodes.hum.stop(); } catch (e) {} toneNodes = null; } }
  if (typeof window !== 'undefined') window.TWK_AUDIO = { crunch, spurt, rustle, heartbeat, toneStart, toneStop, unlock: () => !!ac(),
    describe: 'WebAudio-synthesized: crunch/spurt/rustle/heartbeat/room-tone generated in code at play time; no audio files, no narration audio in this layer.' };
  if (typeof module !== 'undefined') module.exports = { api: ['crunch', 'spurt', 'rustle', 'heartbeat', 'toneStart', 'toneStop'] };
})();
