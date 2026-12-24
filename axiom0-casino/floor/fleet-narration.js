/** GULF FLEET — narration. Ziggy speaks the game's written parts, with fervor.
 *  Clips live in ./fleet-narration/. One voice at a time; a new line stops the
 *  last. Nothing plays before the first tap (browser autoplay rules) — a line
 *  called early waits for that tap. The Sound button in the header rules both
 *  this voice and the effects kit (fleet-audio.js reads the same switch). */
const HERE = new URL('./fleet-narration/', import.meta.url).href, KEY = 'gulf-fleet-sound';
export const CLIPS = Object.freeze({
  intro: 'intro.mp3', sail: 'sail.mp3', noroom: 'noroom.mp3',
  hit0: 'hit0.mp3', hit1: 'hit1.mp3', hit2: 'hit2.mp3',
  miss0: 'miss0.mp3', miss1: 'miss1.mp3', miss2: 'miss2.mp3',
  mine0: 'mine0.mp3', mine1: 'mine1.mp3',
  'sunk-empress': 'sunk-empress.mp3', 'sunk-paseo': 'sunk-paseo.mp3', 'sunk-buffet': 'sunk-buffet.mp3', 'sunk-seating': 'sunk-seating.mp3', 'sunk-lido': 'sunk-lido.mp3',
  victory: 'victory.mp3', defeat: 'defeat.mp3', pwin1: 'pwin1.mp3', pwin2: 'pwin2.mp3',
  p2setup: 'p2setup.mp3', p1fires: 'p1fires.mp3',
});
let voice = null, unlocked = false, pending = null;
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export function setSound(on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } if (!on) stopNarration(); }
export function stopNarration() { if (voice) { voice.pause(); voice = null; } pending = null; }
function play(key) {
  const file = CLIPS[key]; if (!file || !soundOn()) return;
  stopNarration();
  const v = voice = new Audio(HERE + file); v.dataset.fleetVoice = '1';
  v.onended = () => { if (voice === v) voice = null; };
  v.onerror = () => { if (voice === v) voice = null; };
  v.play().catch(() => { if (voice === v) voice = null; });
}
/** Speak a line now, or — before the first tap — hold it for that tap. `delay` ms lets a sinking finish speaking first. */
export function narrate(key, delay = 0) {
  if (!soundOn() || !CLIPS[key]) return;
  if (!unlocked) { pending = key; return; }
  if (delay) setTimeout(() => play(key), delay); else play(key);
}
addEventListener('pointerdown', () => { if (unlocked) return; unlocked = true; if (pending) { const k = pending; pending = null; play(k); } }, { capture: true });
