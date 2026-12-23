/**
 * Ezmerelda on the tour: recorded lines, played one after another, with captions. The recordings are 48 kHz, one level
 * throughout, and play straight through the browser's audio output, so whatever DAC the listener uses gets the full file.
 * If a recording can't load, the browser's own voice reads the line; with sound off, captions carry on by themselves.
 */
import { clip } from './kc-tour-lines.js';
import { Speaker, readTime } from './bb-speech.js';
const hush = () => { const b = new Uint8Array(2044 + 44), d = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + 2044, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 48000, true); d.setUint32(28, 96000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, 2044, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }; // a moment of silence
export class Narrator {
  /** caption(text) shows a line; quiet(on) turns the music and bass down while she talks. */
  constructor({ caption = () => {}, quiet = () => {}, from = 'tour-voice/', who = 'Ezmerelda' } = {}) {
    Object.assign(this, { caption, quiet, from, who }); this.queue = []; this.busy = false; this.sound = true; this.gen = 0; this.el = new Audio(); this.el.preload = 'auto'; this.ready = false; this.spare = new Speaker(); this.played = 0; this.failed = 0;
    const wake = () => { if (this.ready) return; this.ready = true; if (this.busy && this.waiting && this.sound) { this.queue.unshift(this.line); this.next(); } else if (!this.busy) { this.el.onended = this.el.onerror = null; this.el.src = hush(); this.el.play().catch(() => { this.ready = false; }); } }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true }); // phones only let a tapped player speak
  }
  setSound(on) { this.sound = on; this.spare.setSound(on); if (!on) { this.el.pause(); if (this.busy) this.hold(this.line); } }
  say(text) { this.queue.push(text); if (!this.busy) this.next(); }
  stop() { this.gen++; this.queue = []; this.busy = false; clearTimeout(this.timer); this.el.pause(); this.spare.stop(); this.quiet(false); }
  /** Nothing to hear: leave the caption up for as long as it takes to read. */
  hold(text) { const my = ++this.gen; this.waiting = true; clearTimeout(this.timer); this.timer = setTimeout(() => { if (my === this.gen) this.next(); }, Math.max(3000, readTime(text))); }
  next() {
    const text = this.queue.shift(); this.waiting = false; clearTimeout(this.timer); if (!text) { this.busy = false; this.quiet(false); this.caption(''); return; } this.busy = true; this.line = text; this.caption(text); if (!this.sound) return this.hold(text);
    const my = ++this.gen, on = () => { if (my === this.gen) this.next(); }, a = this.el, fail = (e) => { if (my !== this.gen) return; this.failed++; if (e?.name === 'NotAllowedError') return this.hold(text); this.spare.setSound(true); const list = this.spare.synth?.getVoices?.().filter((v) => /^en/.test(v.lang)) || []; this.spare.say({ who: this.who, text, voice: { pitch: 1.05, rate: 0.95, pick: Math.max(0, list.findIndex((v) => /samantha|aria|jenny|zira|allison|ava|female/i.test(v.name))) } }, on); };
    this.quiet(true); a.onended = on; a.onerror = () => fail(); a.src = this.from + clip(text) + '.mp3'; a.play().then(() => { this.played++; }).catch((e) => { if (e?.name !== 'AbortError') { a.onerror = null; fail(e); } });
  }
}
