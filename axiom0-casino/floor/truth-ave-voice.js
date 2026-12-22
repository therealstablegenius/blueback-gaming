/**
 * truth-ave-voice.js — talk back to the street.
 *
 *  PlayerMic          hold-to-talk microphone: loudness + pitch (prosody) and, where the browser has it, speech-to-text.
 *                     The mic is open ONLY while the button/key is held, and its tracks are stopped on release.
 *  StreetConversation sends what you said to /api/street-talk (Workers AI) and has the nearest pedestrian answer in
 *                     character. If the AI is unavailable it says so on screen and uses a scripted line instead —
 *                     a scripted line is never presented as a live model.
 *
 * City-generic: it works in any world whose city profile has `chatter` (the pedestrians' personas come from it).
 */
import { EMOTION_VECTORS } from './truth-ave-neurokinetic.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x));

export class PlayerMic {
  constructor() { this.stream = null; this.ctx = null; this.an = null; this.timer = 0; this.rec = null; this.live = false; this.onVoice = null; this.level = 0; this.lang = 'en-GB'; this.onDevice = false; this._reset(); }
  static get supported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  static get hasSpeechToText() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  _reset() { this.text = ''; this.voiced = false; this.rmsSum = 0; this.n = 0; this.peak = 0; this.pitchSum = 0; this.pitchN = 0; }

  async start() {
    if (this.live) return;
    this._reset(); this.want = true;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (!this.want) { for (const t of stream.getTracks()) t.stop(); return; } // released before the mic finished opening
    this.stream = stream;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC(); if (this.ctx.resume) await this.ctx.resume();
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; this.src.connect(this.an); // analysed only, never played back
    this.buf = new Float32Array(this.an.fftSize);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        this.rec = new SR(); this.rec.lang = this.lang; if (this.onDevice) this.rec.processLocally = true; this.rec.interimResults = true; this.rec.continuous = true;
        this.rec.onresult = (e) => { let t = ''; for (const r of e.results) t += r[0].transcript; this.text = t.trim(); };
        this.rec.onerror = () => {}; this.rec.start();
      } catch { this.rec = null; }
    }
    this.live = true; this.timer = setInterval(() => this.sample(), 50);
  }

  sample() {
    if (!this.an) return;
    this.an.getFloatTimeDomainData(this.buf);
    const b = this.buf, n = b.length; let sum = 0; for (let i = 0; i < n; i++) sum += b[i] * b[i];
    const rms = Math.sqrt(sum / n); this.level = rms; this.peak = Math.max(this.peak, rms);
    if (rms > 0.035) {
      this.rmsSum += rms; this.n++;
      if (!this.voiced) { this.voiced = true; if (this.onVoice) this.onVoice(); } // you started talking
      const f = this.pitch(rms); if (f) { this.pitchSum += f; this.pitchN++; }
    }
  }
  /** Fundamental frequency by autocorrelation over 80–400 Hz (adult speech); 0 when unvoiced. */
  pitch(rms) {
    const b = this.buf, sr = this.ctx.sampleRate, lo = Math.floor(sr / 400), hi = Math.floor(sr / 80), w = 1024;
    let best = 0, e0 = 0; for (let i = 0; i < w; i++) e0 += b[i] * b[i]; if (e0 < 1e-6) return 0;
    const c = new Float32Array(hi + 2);
    for (let lag = lo; lag <= hi + 1; lag++) { let v = 0; for (let i = 0; i < w; i++) v += b[i] * b[i + lag]; c[lag] = v; if (lag <= hi && v > best) best = v; }
    if (best / e0 < 0.45) return 0;
    for (let lag = lo + 1; lag <= hi; lag++) if (c[lag] >= 0.9 * best && c[lag] >= c[lag - 1] && c[lag] >= c[lag + 1]) return sr / lag; // the shortest strong period, so 220 Hz is not read as 110
    return 0;
  }
  /** 0..1 loudness and 0..1 pitch height (100 Hz low .. 300 Hz high) over what was said. */
  prosody() {
    const rms = this.n ? this.rmsSum / this.n : 0, hz = this.pitchN ? this.pitchSum / this.pitchN : 0;
    return { loud: clamp01((rms - 0.03) / 0.22), high: hz ? clamp01((hz - 100) / 200) : 0.5, hz: Math.round(hz), voiced: this.voiced };
  }
  /** Close the mic and resolve with the transcript (if the browser could transcribe) and the prosody. */
  async stop() {
    this.want = false;
    if (!this.live) return { text: '', prosody: this.prosody() };
    this.live = false; clearInterval(this.timer);
    if (this.rec) { try { this.rec.stop(); } catch { /* */ } }
    await new Promise((r) => setTimeout(r, 450)); // let the last recognition result arrive
    const out = { text: this.text, prosody: this.prosody() };
    try { this.src.disconnect(); } catch { /* */ }
    if (this.stream) for (const t of this.stream.getTracks()) t.stop();
    if (this.ctx) this.ctx.close().catch(() => {});
    this.stream = this.ctx = this.an = this.rec = null;
    return out;
  }
}

const SCRIPTED = [
  "Can't hear a word over the engines, mate. Say that again?",
  "You what? The fog's eating half of it. Try me once more.",
  "Mm. Lovely. I've no idea what you said, but you sounded confident.",
  "Sorry, love, my ears have gone to the pub. Go on, again.",
  "Never mind me, I'm only a pedestrian. Keep running.",
];

export class StreetConversation {
  /** @param {{audio:object, traffic:object, city:object, toast:function, api?:string}} o */
  constructor(o) {
    Object.assign(this, { api: '/api/street-talk' }, o);
    this.mic = new PlayerMic(); this.holding = false; this.busy = false; this.n = 0; this.source = '';
    this.mic.onVoice = () => { if (this.audio.chatBusy) this.audio.interrupt(); }; // talk over a speaker and they stop to listen
  }
  get enabled() { return !!(this.city && this.city.chatter && this.city.chatter.length); }

  /** The pedestrian you are talking to: the last speaker if still in earshot, else the nearest one. */
  pick(px, pz) {
    const t = this.traffic, near = (p) => p && p.on && !p.down && Math.hypot(p.x - px, p.z - pz) < 9;
    if (near(t.talker)) return t.talker;
    let best = null, bd = 9; for (const p of t.people) if (p.on && !p.down && p.flee <= 0) { const d = Math.hypot(p.x - px, p.z - pz); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  persona(p) {
    if (!p.persona) { const e = this.city.chatter[Math.floor(Math.random() * this.city.chatter.length)]; p.persona = { who: e.who, g: e.g, lang: e.lang, pitch: e.pitch }; }
    return p.persona;
  }

  /** A quick tap, not a hold: close the mic without sending anything. */
  cancel() { this.holding = false; this.mic.stop().catch(() => {}); }

  async holdStart(setUi) {
    if (this.holding || this.busy || !this.enabled) return false;
    this.holding = true;
    try { await this.mic.start(); setUi && setUi('listening'); return true; }
    catch { this.holding = false; this.toast('Microphone unavailable — tap Tab to type to the street instead.'); return false; }
  }
  async holdEnd(px, pz, setUi) {
    if (!this.holding) return;
    this.holding = false; setUi && setUi('thinking');
    const { text, prosody } = await this.mic.stop();
    if (!text) { setUi && setUi('idle'); this.toast(PlayerMic.hasSpeechToText ? "Didn't catch that. Hold and try again, or tap Tab to type." : 'This browser cannot turn speech into text — tap Tab to type to the street.'); return; }
    await this.say(text, prosody, px, pz, setUi);
  }

  async say(text, prosody, px, pz, setUi) {
    text = String(text || '').trim().slice(0, 200); if (!text || this.busy) return;
    const p = this.pick(px, pz); if (!p) { setUi && setUi('idle'); this.toast('Nobody close enough to hear you. Walk up to someone.'); return; }
    this.busy = true; setUi && setUi('thinking');
    const who = this.persona(p); p.hist = p.hist || [];
    let reply = '', live = false;
    try {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 9000);
      const r = await fetch(this.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ac.signal,
        body: JSON.stringify({ city: this.city.id, persona: { who: who.who, lang: who.lang }, utterance: text, mood: { loud: +prosody.loud.toFixed(2), high: +prosody.high.toFixed(2) }, history: p.hist.slice(-4) }) });
      clearTimeout(to); const j = await r.json(); if (j && j.ok && j.text) { reply = j.text; live = true; }
    } catch { /* offline, blocked or timed out: fall back, honestly */ }
    if (!reply) reply = SCRIPTED[this.n++ % SCRIPTED.length];
    p.hist.push({ from: 'you', text }, { from: 'them', text: reply }); if (p.hist.length > 8) p.hist.splice(0, 2);
    if (live) this.aiLines = [...(this.aiLines || []), `Me: ${text}`, `${who.who} (AI): ${reply}`].slice(-6);
    this.source = live ? 'AI · LIVE' : 'SCRIPTED · AI OFFLINE';
    // the speaker's emotion answers the way you sounded: shouting startles, a soft voice draws sympathy
    this.traffic.talkMood = prosody.loud > 0.7 ? EMOTION_VECTORS.SURPRISED : (prosody.loud < 0.2 && prosody.voiced ? EMOTION_VECTORS.EMPATHETIC : EMOTION_VECTORS.ENGAGED);
    this.traffic.talker = p;
    const spoke = this.audio.chatter({ who: live ? who.who : who.who + ' (scripted)', g: who.g, lang: who.lang, pitch: who.pitch, say: reply }, true);
    if (!spoke) this.audio.caption((live ? who.who : who.who + ' (scripted)') + ': \u201c' + reply + '\u201d', 7000);
    this.busy = false; setUi && setUi('idle', this.source);
  }
}
