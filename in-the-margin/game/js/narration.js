// IN THE MARGIN — narration. At Howard's direction (2026-12-23), Ziggy speaks
// the game's written parts aloud with storytelling delivery: the Library
// opening, the Guru's gate lines (the clip matches the line on screen), the
// Ledger page opening, and the sealing of a soul. Clips are pre-rendered
// speech (assets/narration/*.mp3) in Ziggy's own voice — spoken, not cloned.
// The game's mute setting silences narration with everything else. If the
// browser blocks sound before the first touch, the clip waits for that touch.
import { loadSave } from "./save.js";

const CLIPS = {
  "intro": "assets/narration/intro.mp3",
  "guru-uncharted": "assets/narration/guru-uncharted.mp3",
  "guru-0": "assets/narration/guru-0.mp3",
  "guru-1": "assets/narration/guru-1.mp3",
  "guru-2": "assets/narration/guru-2.mp3",
  "finale-intro": "assets/narration/finale-intro.mp3",
  "finale-saved": "assets/narration/finale-saved.mp3",
};

let el = null;
let queued = null;
let armed = false;

function ensureEl() {
  if (!el) { el = new Audio(); el.preload = "auto"; }
  return el;
}

function armGesture() {
  if (armed) return;
  armed = true;
  const go = () => {
    window.removeEventListener("pointerdown", go);
    armed = false;
    if (queued) { const k = queued; queued = null; narrate(k); }
  };
  window.addEventListener("pointerdown", go);
}

export function narrate(key) {
  if (loadSave().muted) return;
  const src = CLIPS[key];
  if (!src) return;
  const a = ensureEl();
  a.src = src;
  const p = a.play();
  if (p && p.catch) p.catch(() => { queued = key; armGesture(); });
}

export function stopNarration() {
  if (el) el.pause();
  queued = null;
}

window.__narrate = narrate;
window.__stopNarrate = stopNarration;
