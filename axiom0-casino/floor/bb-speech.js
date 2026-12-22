/**
 * Autonomous speech for Blueback scenes: characters speak their lines one after another by themselves, each in a voice of
 * their own (same name, same voice), with captions. Sound needs one tap (browsers block audio until you interact); until
 * then, and wherever there is no speech engine, captions run on a reading-time clock so the scene still moves on.
 * Lines are game dialogue. The voices are the browser's own, chosen by name, not anyone real.
 */
export const readTime = (text) => Math.min(9000, Math.max(2200, String(text).length * 55));
/** A voice of their own: pitch and rate from the name, and which of the browser's voices. */
export function voiceFor(name) {
  let h = 2166136261; for (const c of String(name)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  return { pitch: +(0.8 + (h % 41) / 100).toFixed(2), rate: +(0.92 + ((h >>> 8) % 17) / 100).toFixed(2), pick: (h >>> 16) % 1000 };
}

export class Speaker {
  /** caption({ who, text }) shows a line. synth: speechSynthesis or null. */
  constructor({ caption = () => {}, synth = globalThis.speechSynthesis || null, Utterance = globalThis.SpeechSynthesisUtterance, clock = { set: (f, ms) => setTimeout(f, ms), clear: (t) => clearTimeout(t) } } = {}) {
    Object.assign(this, { caption, synth, Utterance, clock }); this.queue = []; this.busy = false; this.sound = false; this.timer = null; this.current = null; this.gen = 0;
  }
  /** Turn sound on or off (call from a tap or click the first time). */
  setSound(on) { this.sound = !!on && !!this.synth; if (!this.sound) this.synth?.cancel?.(); return this.sound; }
  /** Add lines: [{ who, text, voice? }]. done() runs after the last one. */
  say(lines, done = null) { for (const l of [].concat(lines)) this.queue.push({ ...l }); if (done) this.queue.push({ done }); if (!this.busy) this.next(); }
  /** Drop everything waiting, stop the current line. */
  stop() { this.gen++; this.queue = []; this.busy = false; this.current = null; this.clock.clear(this.timer); this.synth?.cancel?.(); }
  next() {
    const l = this.queue.shift(); if (!l) { this.busy = false; this.current = null; return; } if (l.done) { const my = this.gen; l.done(); if (my === this.gen) this.next(); return; } // done() may have restarted the queue
    this.busy = true; this.current = l; this.caption(l); const my = ++this.gen, after = () => { if (my === this.gen) this.next(); };
    if (this.sound && this.Utterance) {
      const u = new this.Utterance(l.text), v = l.voice || voiceFor(l.who), list = this.synth.getVoices?.().filter((x) => /^en/.test(x.lang)) || [];
      if (list.length) u.voice = list[v.pick % list.length]; u.pitch = v.pitch; u.rate = v.rate; u.onend = after; u.onerror = after;
      this.clock.clear(this.timer); this.timer = this.clock.set(after, readTime(l.text) * 2.5); // never stuck if the engine goes quiet
      try { this.synth.speak(u); } catch { this.clock.clear(this.timer); this.timer = this.clock.set(after, readTime(l.text)); }
    } else { this.clock.clear(this.timer); this.timer = this.clock.set(after, readTime(l.text)); }
  }
}
