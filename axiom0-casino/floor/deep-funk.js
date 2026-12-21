/* DEEP FUNK — an original score made live in the browser (Web Audio), for She Devil.
 *  70s deep funk: a breakbeat with ghost-note snares, a syncopated bass with slides, wah clavinet stabs.
 *  Over it, Silver Apples-style oscillators: a bank of pulsing tone generators and a droning arpeggio through
 *  a tape-style echo. Nothing sampled, nothing licensed: every sound is synthesised here.
 *  intensity 0…1 adds layers and drive (She Devil ties it to her hex).
 */
export function createDeepFunk({ bpm = 98 } = {}) {
  let ctx = null, master = null, echo = null, timer = null, step = 0, nextT = 0, on = false, intensity = 0.3, noiseBuf = null;
  const spb = () => 60 / bpm / 4; // a sixteenth
  const E = 41.2; // E1
  const hz = (semi, base = E) => base * Math.pow(2, semi / 12);
  // 16-step patterns (1 = hit, 0.4 = ghost)
  const KICK = [1, 0, 0, 0.6, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0.6, 0, 0];
  const SNARE = [0, 0, 0, 0, 1, 0, 0, 0.35, 0, 0.35, 0, 0, 1, 0, 0.4, 0];
  const HAT = [1, 0.5, 1, 0.5, 1, 0.5, 1, 0.8, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.9];
  const BASS = [[0, 3], null, null, [12, 1], null, [10, 1], [7, 2], null, [0, 1], null, [3, 1], [5, 1], null, [7, 1], [10, 1], [12, 1]];
  const CLAV = [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1];
  const ARP = [0, 7, 12, 15, 19, 15, 12, 7];
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; master.connect(comp); comp.connect(ctx.destination);
    echo = ctx.createDelay(1.5); echo.delayTime.value = spb() * 3; const fb = ctx.createGain(); fb.gain.value = 0.42; const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2200; echo.connect(tone); tone.connect(fb); fb.connect(echo); const wet = ctx.createGain(); wet.gain.value = 0.5; tone.connect(wet); wet.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  function kick(t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); env(g, t, 0.003, 0.9 * v, 0.28); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35); }
  function noise(t, v, type, f, q, dec, dest = master) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const bf = ctx.createBiquadFilter(); bf.type = type; bf.frequency.value = f; bf.Q.value = q; const g = ctx.createGain(); env(g, t, 0.002, v, dec); s.connect(bf); bf.connect(g); g.connect(dest); s.start(t); s.stop(t + dec + 0.05); }
  function snare(t, v) { noise(t, 0.55 * v, 'bandpass', 1900, 0.9, 0.16); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 190; env(g, t, 0.002, 0.3 * v, 0.08); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12); }
  function hat(t, v) { noise(t, 0.16 * v, 'highpass', 7800, 0.7, v > 0.85 ? 0.12 : 0.035); }
  function bass(t, semi, len) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(semi + 12), t); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(260 + intensity * 500, t); f.frequency.exponentialRampToValueAtTime(110, t + spb() * len); env(g, t, 0.005, 0.5, spb() * len * 0.95); o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + spb() * len + 0.05); }
  function clav(t) { for (const semi of [12, 15, 19]) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = hz(semi, E * 4); f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.07); f.frequency.exponentialRampToValueAtTime(700, t + 0.16); env(g, t, 0.003, 0.06, 0.12); o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2); } }
  // Silver Apples: a bank of oscillators pulsing on the beat, and a droning arpeggio into the echo
  function osc(t, semi, dec, type = 'sine', v = 0.08) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(semi, E * 8); env(g, t, 0.01, v, dec); o.connect(g); g.connect(master); g.connect(echo); o.start(t); o.stop(t + dec + 0.05); }
  function schedule() {
    while (nextT < ctx.currentTime + 0.12) {
      const i = step % 16, bar = Math.floor(step / 16), t = nextT, swing = i % 2 ? spb() * 0.12 : 0, tt = t + swing;
      if (KICK[i]) kick(tt, KICK[i]); if (SNARE[i]) snare(tt, SNARE[i]); if (HAT[i]) hat(tt, HAT[i]);
      const b = BASS[i]; if (b) bass(tt, b[0] + (bar % 4 === 3 ? 5 : 0), b[1]);
      if (intensity > 0.25 && CLAV[i]) clav(tt);
      if (i % 2 === 0) osc(tt, ARP[(step / 2) % ARP.length] + (bar % 2 ? 0 : -5), spb() * 1.6, 'triangle', 0.05 + intensity * 0.05);
      if (intensity > 0.55 && i % 4 === 2) osc(tt, 24 + (bar % 3) * 2, spb() * 3, 'sine', 0.06);
      if (intensity > 0.75 && i === 0) osc(tt, -12, spb() * 14, 'sawtooth', 0.03);
      nextT += spb(); step++;
    }
  }
  return {
    start() { if (!ctx) init(); if (ctx.state === 'suspended') ctx.resume(); if (on) return; on = true; nextT = ctx.currentTime + 0.05; timer = setInterval(schedule, 25); },
    stop() { on = false; clearInterval(timer); },
    toggle() { if (on) this.stop(); else this.start(); return on; },
    setIntensity(x) { intensity = Math.max(0, Math.min(1, x)); if (master) master.gain.value = 0.45 + intensity * 0.2; },
    sting(kind = 'laugh') { if (!ctx) return; const t = ctx.currentTime; if (kind === 'laugh') { for (let k = 0; k < 5; k++) osc(t + k * 0.13, 19 - k * 2, 0.11, 'square', 0.05); } else { osc(t, 24, 0.4, 'sine', 0.09); osc(t + 0.08, 31, 0.5, 'sine', 0.07); } },
    get on() { return on; },
  };
}
