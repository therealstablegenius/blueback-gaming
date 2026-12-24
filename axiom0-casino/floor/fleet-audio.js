/** GULF FLEET — the effects kit. Every sound is synthesized in WebAudio:
 *  oscillators and shaped noise, no audio files, nothing ripped or licensed.
 *  The kit wakes on the first tap (browser autoplay rules) and obeys the
 *  same Sound switch as the narration (fleet-narration.js). */
import { soundOn } from './fleet-narration.js';
let ctx = null, master = null, noiseBuf = null;
function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
addEventListener('pointerdown', () => { wake(); }, { capture: true });
const live = () => soundOn() && wake();
function tone({ f = 440, f2 = null, type = 'sine', t = 0.3, vol = 0.3, at = 0 }) {
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + t);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + t);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + t + 0.05);
}
function noise({ t = 0.4, vol = 0.3, at = 0, type = 'lowpass', f = 1200, f2 = null, q = 1 }) {
  const t0 = ctx.currentTime + at, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf; src.loop = true; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + t);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + t);
  src.connect(fl); fl.connect(g); g.connect(master); src.start(t0); src.stop(t0 + t + 0.05);
}
export const FleetAudio = {
  /** UI click. */
  click() { if (live()) tone({ f: 660, type: 'square', t: 0.06, vol: 0.12 }); },
  /** Sonar ping, with its echo. */
  ping() { if (!live()) return; tone({ f: 840, t: 0.9, vol: 0.16 }); tone({ f: 840, t: 0.9, vol: 0.07, at: 0.38 }); },
  /** The shot leaves the deck: launch thump and rush of air. */
  fire() { if (!live()) return; tone({ f: 200, f2: 55, type: 'triangle', t: 0.4, vol: 0.4 }); noise({ t: 0.45, vol: 0.22, f: 3200, f2: 300 }); },
  /** Where the shot lands: explosion on a hit, splash on a miss. */
  impact(hit) { if (!live()) return; if (hit) { noise({ t: 0.8, vol: 0.5, f: 700, f2: 120 }); tone({ f: 95, f2: 32, t: 0.85, vol: 0.5 }); noise({ t: 0.3, vol: 0.2, f: 3800, at: 0.02 }); } else { noise({ t: 0.55, vol: 0.34, type: 'bandpass', f: 950, f2: 260, q: 1.4 }); noise({ t: 0.3, vol: 0.12, type: 'bandpass', f: 1600, f2: 500, at: 0.08 }); } },
  /** A ship going down: falling groan, creaks, and the sea closing over. */
  sinking() { if (!live()) return; tone({ f: 170, f2: 38, type: 'sawtooth', t: 1.7, vol: 0.2 }); tone({ f: 320, f2: 90, type: 'triangle', t: 0.28, vol: 0.1, at: 0.35 }); tone({ f: 260, f2: 70, type: 'triangle', t: 0.3, vol: 0.1, at: 0.8 }); noise({ t: 1.6, vol: 0.16, f: 500, f2: 140, at: 0.25 }); },
  /** Ship's bell, two strikes — for setting sail. */
  bell() { if (!live()) return; for (const at of [0, 0.45]) { tone({ f: 1318, t: 1.1, vol: 0.16, at }); tone({ f: 1975, t: 0.7, vol: 0.06, at }); tone({ f: 2637, t: 0.4, vol: 0.03, at }); } },
  /** Victory: four notes climbing. */
  victory() { if (!live()) return; [329.6, 392, 523.3, 659.3].forEach((f, i) => tone({ f, type: 'sawtooth', t: 0.5, vol: 0.13, at: i * 0.16 })); },
  /** Defeat: three notes settling down. */
  defeat() { if (!live()) return; [261.6, 220, 174.6].forEach((f, i) => tone({ f, type: 'sawtooth', t: 0.6, vol: 0.12, at: i * 0.22 })); },
};
