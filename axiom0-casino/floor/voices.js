/* VOICES — the characters speak their lines out loud (the browser's own text-to-speech, nothing sent anywhere).
 *  Each character gets a voice, a pitch and a pace: Howard low and smooth, the exes each their own, Delilah sweet,
 *  the narrator slow. Lines queue so nobody talks over anybody; an urgent line cuts in. V toggles voices (remembered).
 *  If the browser has no speech, captions still show and nothing pretends to talk.
 */
const KEY = 'bb-voices-off';
// pitch 0–2, rate 0.1–10; gender picks a matching system voice when one exists
export const CAST = Object.freeze({
  HOWARD: { gender: 'm', pitch: 0.62, rate: 0.92, prefer: ['Daniel', 'Google UK English Male', 'Alex', 'David', 'Fred', 'Male'] },
  SIMONE: { gender: 'f', pitch: 1.15, rate: 1.0, prefer: ['Samantha', 'Google US English', 'Zira', 'Female'] },
  DELILAH: { gender: 'f', pitch: 1.35, rate: 0.88, prefer: ['Victoria', 'Karen', 'Samantha', 'Zira', 'Female'] },
  'YOUR WIFE': { gender: 'f', pitch: 1.05, rate: 1.08, prefer: ['Moira', 'Tessa', 'Samantha', 'Female'] },
  CORNELL: { gender: 'm', pitch: 0.55, rate: 1.05, prefer: ['Fred', 'David', 'Daniel', 'Male'] },
  LONNIE: { gender: 'm', pitch: 0.8, rate: 1.15, prefer: ['Alex', 'Mark', 'Daniel', 'Male'] },
  KCPD: { gender: 'm', pitch: 0.9, rate: 1.05, prefer: ['Google UK English Male', 'David', 'Male'] },
  'THE VINE': { gender: 'm', pitch: 0.45, rate: 0.8, prefer: ['Daniel', 'Google UK English Male', 'Male'] },
  CLIENT: { gender: 'm', pitch: 0.1, rate: 0.62, prefer: ['Fred', 'Daniel', 'Male'] },
  EX: { gender: 'f', pitch: 1.2, rate: 1.1, prefer: ['Samantha', 'Karen', 'Tessa', 'Moira', 'Zira', 'Google US English', 'Female'] },
  EZ: { gender: 'f', pitch: 1.05, rate: 1.02, prefer: ['Samantha', 'Google US English', 'Female'] },
  YOU: { gender: 'm', pitch: 1.0, rate: 1.05, prefer: ['Alex', 'David', 'Male'] },
  TONE: { gender: 'm', pitch: 0.82, rate: 1.18, prefer: ['Alex', 'Google US English Male', 'Mark', 'Male'] },
  'OG ON THE': { gender: 'm', pitch: 0.5, rate: 0.85, prefer: ['Fred', 'Daniel', 'Male'] },
  'THE BARBER': { gender: 'm', pitch: 0.9, rate: 1.1, prefer: ['David', 'Mark', 'Male'] },
  'AUNTIE': { gender: 'f', pitch: 0.95, rate: 0.95, prefer: ['Moira', 'Karen', 'Samantha', 'Female'] },
  'CORNER STORE': { gender: 'm', pitch: 1.05, rate: 1.15, prefer: ['Rishi', 'David', 'Male'] },
  'RIVER RAT': { gender: 'm', pitch: 0.7, rate: 0.9, prefer: ['Fred', 'Male'] },
  TOWER: { gender: 'm', pitch: 0.95, rate: 1.2, prefer: ['Google UK English Male', 'Daniel', 'Male'] },
});
// every ex sounds different: a pitch and pace per name
const EX_TUNE = { TASHA: [1.25, 1.12], KEISHA: [1.05, 1.2], MONIQUE: [1.4, 0.95], BRANDI: [1.5, 1.15], CRYSTAL: [1.15, 1.25] };
/** Who is speaking, from a caption label like "TASHA (EX #1)". */
export function castFor(who) {
  const w = String(who || '').toUpperCase();
  if (/\(EX|EX #/.test(w)) { const name = w.split(' ')[0], t = EX_TUNE[name] || [1.2, 1.1]; return { ...CAST.EX, pitch: t[0], rate: t[1], key: `EX:${name}` }; }
  for (const k of Object.keys(CAST)) if (w === k || w.startsWith(k)) return { ...CAST[k], key: k };
  return null;
}
export function createVoices() {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let off = false; try { off = localStorage.getItem(KEY) === '1'; } catch { /* */ }
  let voices = [], picked = {}, unlocked = false;
  const load = () => { voices = synth ? synth.getVoices().filter((v) => /^en/i.test(v.lang)) : []; picked = {}; };
  if (synth) { load(); synth.onvoiceschanged = load; }
  function voiceFor(c) {
    if (picked[c.key] !== undefined) return picked[c.key];
    let v = null; for (const p of c.prefer) { v = voices.find((x) => x.name.includes(p)); if (v) break; }
    if (!v && voices.length) { const f = voices.filter((x) => /female|samantha|zira|karen|victoria|tessa|moira|susan|fiona/i.test(x.name)), m = voices.filter((x) => /male|daniel|alex|david|fred|mark|george|rishi/i.test(x.name) && !/female/i.test(x.name)); const pool = c.gender === 'f' ? f : m; v = pool.length ? pool[(c.key || '').length % pool.length] : voices[0]; }
    return (picked[c.key] = v);
  }
  return {
    get on() { return !off && !!synth; },
    toggle() { off = !off; try { localStorage.setItem(KEY, off ? '1' : '0'); } catch { /* */ } if (off) synth?.cancel(); globalThis.BBNarrator?.set(!off); return !off; },
    /** Say a line as a character. urgent cuts in front of whatever is playing. */
    /** Call inside a tap or click: phones only allow speech that starts from one. */
    unlock() { if (!synth || off || unlocked) return; unlocked = true; try { synth.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* */ } }, // once: later taps never cut anybody off
    say(who, text, { urgent = false, pitch = null, rate = null } = {}) {
      if (off || !synth || !text) return false; const c = castFor(who); if (!c) return false; if (pitch !== null) c.pitch = pitch; if (rate !== null) c.rate = rate;
      if (synth.paused) synth.resume();
      if (urgent) synth.cancel(); else if (synth.pending) return false; // never pile up more than one waiting line
      const u = new SpeechSynthesisUtterance(String(text).replace(/[()]/g, '').replace(/…/g, ', ')); const v = voiceFor(c); if (v) u.voice = v; u.pitch = c.pitch; u.rate = c.rate; u.volume = 1;
      synth.speak(u); return true;
    },
    stop() { synth?.cancel(); },
  };
}
