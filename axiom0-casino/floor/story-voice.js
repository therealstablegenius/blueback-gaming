/**
 * Everything written, read out loud, for the story games: recorded lines, one at a time, through one player that a tap has
 * already woken (phones allow nothing else). Words with no recording, or one that can't load, just stay on the screen.
 */
import { clip } from './kc-tour-lines.js';
const HUSH = () => { const b = new Uint8Array(2044), d = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 2036, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 48000, true); d.setUint32(28, 96000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, 2000, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
export class StoryVoice {
  /** voiced: Map or Set of recorded words. quiet(on): turn the music down while somebody talks. */
  constructor({ from, voiced, quiet = () => {}, audio = () => new Audio(), now = () => performance.now() }) { Object.assign(this, { from, voiced, quiet, now }); this.on = true; this.el = audio(); this.el.preload = 'auto'; this.kind = ''; this.end = null; this.waiting = []; this.want = 0; this.played = 0; this.failed = 0; this.log = []; }
  /** Call inside a tap. */
  wake() { if (this.awake) return; this.awake = true; if (this.end) return; this.el.src = HUSH(); this.el.play().catch(() => { this.awake = false; }); }
  set(on) { if (on === this.on) return; this.on = on; if (!on) this.stop(); }
  stop() { this.want++; this.waiting = []; this.end?.(false); this.el.pause(); }
  play(text, kind) {
    this.end?.(false); if (!this.on || !this.voiced.has(text)) return Promise.resolve(false); this.kind = kind; this.quiet(true); this.log.push(text);
    return (this.busy = new Promise((ok) => { let slow = 0; const done = (v) => { if (this.end !== done) return; this.end = null; this.kind = ''; clearTimeout(slow); this.quiet(false); ok(v); if (!this.end) this.next(); }, no = () => { if (this.end === done) { this.failed++; done(false); } }; this.end = done; this.el.onended = () => done(true); this.el.onerror = no; this.el.src = this.from + clip(text) + '.mp3'; slow = setTimeout(no, 9000); this.el.play().then(() => { this.played++; clearTimeout(slow); }).catch(no); }));
  }
  next() { const n = this.waiting.shift(); if (!n) return; if (this.now() - n.at > 6000) return this.next(); this.play(n.text, 'aside'); }
  /** The words on a card. Waits for asides already under way. Resolves true when heard to the end. */
  async line(text) { const my = ++this.want; while (this.kind === 'aside') await this.busy; return my === this.want ? this.play(text, 'line') : false; }
  /** Chapter names, goals, warnings, mutters. They take turns, and never talk over a card. small: only if nobody is talking. */
  aside(text, small = false) { if (!this.on || !this.voiced.has(text) || this.kind === 'line' || (small && this.end)) return; if (!this.end) { this.play(text, 'aside'); return; } if (this.waiting.length < 3) this.waiting.push({ text, at: this.now() }); }
  /** The card is gone: cut its line, let an aside finish. */
  drop() { this.want++; if (this.kind === 'line') { this.end(false); this.el.pause(); } }
}
