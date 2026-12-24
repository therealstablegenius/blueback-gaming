import { createContext, createMasterChain } from './truth-ave-master.js';
/**
 * Truth Ave Relay — Web Audio engine and scene narration.
 * Sub-bass proximity hum locked to the fixed-point clock (louder 20 m → 8 m → 0 m),
 * relativistic Doppler pitch, task tones, collapse rumble, and spoken narration
 * (SpeechSynthesis + on-screen captions) for the opening, broadcasts and all three endings.
 */

// Scene copy — verbatim from Howard's spec.
export const SCENE_SCRIPTS = {
  intro: "Welcome to Kansas City, Runner. I am Howard—architect of every brick on Independence Avenue, every fountain on The Paseo, and the Q32.32 core holding your pulse to the pavement. Complete eight tasks to open Truth Ave, and a ninth inside the fold to sever your soul-ledger. Run fast—if I catch you, your soul stays in my city forever.",
  broadcast: "Welcome to my world, Runner. I built every brick on Independence, every fountain on The Paseo, and every line of code holding your feet to the pavement. Go ahead—run for the pods. Let's see if you make it back Home before I add your soul to my ledger.",
  truthOpen: "Manifest verified! Truth Ave is open. Cross the portal now to escape—or stop at Node Nine inside the fold to sever your soul from Howard's ledger!",
  soulSevered: "Core Inversion complete! Your soul-tether is severed. Step through the Truth Ave threshold to escape free!",
  winWithSoul: "Core Inversion verified. Your SHA-256 soul-tether shattered in blinding ultraviolet light as you slammed the Safe House door shut. Howard's ledger reads zero—you escaped Kansas City with your soul intact and your AfroKoin banked.",
  winWithoutSoul: "You crossed Truth Ave alive, Runner, but skipped Task Nine. Your body made it Home, yet your soul-receipt remains locked in Howard's ledger. When the city clock strikes the hour, you belong to Howard forever.",
  captured: "Howard's grip closed around your collar in a surge of eleven-thousand-five-hundred Kelvin light. 'You ran well,' Howard whispers as your SHA-256 signature locks into his vault. You belong to Howard now—and in this city, nobody ever leaves.",
  capturedLine: "You ran well, Runner. Now you belong to me—and in my city, nobody ever leaves.",
  huntIntro: "You are Howard now. Every brick on Independence, every fountain on The Paseo answers to you. Fifteen minutes. Walls fold when you walk through them. Find the runners, and add their souls to your ledger.",
  huntEnd: "The hunt is over. The city clock resets, and every soul you took stays on the ledger until someone buys it back.",
};

// Howard's taunts across the corridors (from the spec's offered voice-over draft).
export const TAUNTS = {
  'INDEPENDENCE AVE': [
    "I laid every brick on Independence. I know which ones you'll trip on.",
    "That handshake key? I felt it in my core the second you turned it.",
  ],
  'CLIFF DRIVE BLUFFS': [
    "Climb, Runner. The higher you go, the farther you fall.",
    "Point your little dish at the sky. The sky is mine too.",
  ],
  'THE PASEO FOUNTAIN': [
    "Cool your core all you want. I run at eleven thousand five hundred Kelvin.",
    "The Paseo was built for parades. Tonight it's built for me.",
  ],
  '18TH & VINE DISTRICT': [
    "Find the frequency, Runner. Every station in this city plays my song.",
    "My sentinels love jazz. They'll keep time while you run.",
  ],
  'PROSPECT AVENUE': [
    "Brick walls don't stop me. They just slow you down.",
    "That bodega's been closed for years. I've been waiting inside.",
  ],
  'PROSPECT & TRUMAN': [
    "Fifteen seconds, Runner. I only need eight meters.",
    "Light it up. I can see you from every rooftop in Kansas City.",
  ],
  'TRUTH AVE PORTAL': [
    "Forty-three checks. One mistake and the door stays shut.",
  ],
  'INSIDE TRUTH AVE': [
    "Run, Runner. My shockwave is right behind you.",
    "Stop at the node and I take your heels. Skip it and I take your soul.",
  ],
};

export class AxiomAudioSystem {
  constructor() {
    this.ctx = null; this.muted = false; this.voiceOn = true;
    this.captionEl = null; this.captionTimer = 0; this.voice = null;
  }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = createContext(AC); this.chain = createMasterChain(this.ctx); // software EQ + limiter, see truth-ave-master.js
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.chain.input); queueMicrotask(() => { try { window.dispatchEvent(new Event('ta-audio-ready')); } catch { /* */ } });
      this._startAmbientPulse(); this._startCollapse();
      this._pickVoice();
      if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => this._pickVoice();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  _pickVoice() {
    const vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    const en = vs.filter((v) => /^en[-_]/i.test(v.lang));
    // smoothest first: neural / natural / premium voices, deep male timbres, then any US English
    const score = (v) => (/natural|neural|online|premium|enhanced|google us english/i.test(v.name) ? 4 : 0) + (/(guy|davis|tony|jason|christopher|eric|andrew|brian|roger|steffan|male|david|daniel|alex|aaron|matthew|fred)/i.test(v.name) ? 2 : 0) + (/en[-_]US/i.test(v.lang) ? 1 : 0);
    this.voice = en.sort((a, b) => score(b) - score(a))[0] || vs[0] || null;
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); if (m && window.speechSynthesis) window.speechSynthesis.cancel(); }

  _startAmbientPulse() {
    const c = this.ctx;
    this.droneOsc = c.createOscillator(); this.droneOsc.type = 'sawtooth'; this.droneOsc.frequency.value = 44;
    this.droneSub = c.createOscillator(); this.droneSub.type = 'sine'; this.droneSub.frequency.value = 33;
    this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 110;
    this.droneGain = c.createGain(); this.droneGain.gain.value = 0.035;
    // Rhythmic pulse synced to the 240 Hz core (4 Hz beat = 60 sub-ticks)
    this.pulseLfo = c.createOscillator(); this.pulseLfo.frequency.value = 2;
    this.pulseDepth = c.createGain(); this.pulseDepth.gain.value = 0.0;
    this.pulseLfo.connect(this.pulseDepth); this.pulseDepth.connect(this.droneGain.gain);
    this.droneOsc.connect(this.filter); this.droneSub.connect(this.filter); this.filter.connect(this.droneGain); this.droneGain.connect(this.master);
    this.droneOsc.start(); this.droneSub.start(); this.pulseLfo.start();
  }
  _startCollapse() {
    const c = this.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = c.createBufferSource(); this.noise.buffer = buf; this.noise.loop = true;
    this.noiseFilter = c.createBiquadFilter(); this.noiseFilter.type = 'lowpass'; this.noiseFilter.frequency.value = 180;
    this.noiseGain = c.createGain(); this.noiseGain.gain.value = 0;
    this.noise.connect(this.noiseFilter); this.noiseFilter.connect(this.noiseGain); this.noiseGain.connect(this.master); this.noise.start();
  }
  /** dist in metres (Infinity when Howard is dormant), doppler -1..1, hearRange metres */
  updateHowardProximity(dist, doppler = 0, hearRange = 65) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, prox = Number.isFinite(dist) ? Math.max(0, Math.min(1, 1 - dist / hearRange)) : 0;
    const close = Number.isFinite(dist) ? Math.max(0, Math.min(1, 1 - dist / 20)) : 0; // 20 m → 0 m
    const pitch = 1 + doppler * 0.12;
    this.droneOsc.frequency.setTargetAtTime((44 + prox * 52) * pitch, t, 0.1);
    this.droneSub.frequency.setTargetAtTime((33 + prox * 22) * pitch, t, 0.1);
    this.filter.frequency.setTargetAtTime(110 + close * 420, t, 0.1);
    this.droneGain.gain.setTargetAtTime(0.03 + prox * 0.1 + close * 0.12, t, 0.1);
    this.pulseLfo.frequency.setTargetAtTime(2 + close * 6, t, 0.2);
    this.pulseDepth.gain.setTargetAtTime(prox * 0.06 + close * 0.08, t, 0.1);
  }
  /** Freight train horn: two long tones, then a short one. */
  horn() {
    if (!this.ctx) return;
    [[0, 1.4], [1.7, 1.4], [3.4, 0.6]].forEach(([at, dur]) => { this.playTone(311, dur, 'sawtooth', 0.06, at); this.playTone(370, dur, 'sawtooth', 0.05, at); this.playTone(466, dur, 'sawtooth', 0.04, at); });
  }
  /** Distant jet engine roar, 0..1. */
  engineHum(level) {
    if (!this.ctx) return;
    if (!this.jet) {
      const c = this.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      this.jet = c.createGain(); this.jet.gain.value = 0; src.connect(f); f.connect(this.jet); this.jet.connect(this.master); src.start();
    }
    this.jet.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.22, this.ctx.currentTime, 0.4);
  }
  collapse(level) { if (this.ctx) this.noiseGain.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.35, this.ctx.currentTime, 0.1); }

  playTone(freq = 520, duration = 0.25, type = 'triangle', vol = 0.15, delay = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay, osc = c.createOscillator(), g = c.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + duration + 0.02);
  }
  chord(base = 440) { [1, 1.25, 1.5, 2].forEach((m, i) => this.playTone(base * m, 0.5, 'triangle', 0.09, i * 0.06)); }
  shatter() { for (let i = 0; i < 8; i++) this.playTone(1400 + Math.random() * 1800, 0.18, 'square', 0.04, i * 0.025); }
  thud() { this.playTone(70, 0.35, 'sine', 0.3); }
  /** Frag / thermobaric blast: low rumble (procedural, no files). */
  explosion() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, len = Math.floor(c.sampleRate * 0.65), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(55, t + 0.6);
    g.gain.setValueAtTime(0.75, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  }
  /* ---------- Gunfire: layered, per-weapon, spatial (procedural — no sound files) ----------
   * crack (supersonic transient) + body (band-passed blast) + sub thump + urban slap-back echo.
   * Distance: quieter, darker and slightly late; bearing → stereo pan. */
  _noise() {
    if (!this._nbuf) { const c = this.ctx, n = c.sampleRate * 1.2; this._nbuf = c.createBuffer(1, n, c.sampleRate); const d = this._nbuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    return this._nbuf;
  }
  _gunBus() {
    if (this._bus) return this._bus;
    const c = this.ctx, bus = c.createGain(), comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12;
    // slap-back off KC brick: two taps, low-passed, short feedback
    const d1 = c.createDelay(1), d2 = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain();
    d1.delayTime.value = 0.085; d2.delayTime.value = 0.23; fb.gain.value = 0.28; lp.type = 'lowpass'; lp.frequency.value = 1800; wet.gain.value = 0.32;
    bus.connect(comp); comp.connect(this.master);
    bus.connect(lp); lp.connect(d1); lp.connect(d2); d2.connect(fb); fb.connect(d2); d1.connect(wet); d2.connect(wet); wet.connect(comp);
    return (this._bus = bus);
  }
  static GUN = {
    pistol:   { crack: 0.5, body: 0.45, bodyHz: 1400, q: 0.9, len: 0.16, sub: 0.35, subHz: 170, tail: 0.9 },
    rifle:    { crack: 0.7, body: 0.6, bodyHz: 1050, q: 0.8, len: 0.22, sub: 0.5, subHz: 140, tail: 1.0 },
    smg:      { crack: 0.45, body: 0.4, bodyHz: 1600, q: 1.1, len: 0.11, sub: 0.25, subHz: 190, tail: 0.6 },
    shotgun:  { crack: 0.55, body: 0.85, bodyHz: 650, q: 0.6, len: 0.34, sub: 0.8, subHz: 110, tail: 1.3 },
    sniper:   { crack: 1.0, body: 0.8, bodyHz: 900, q: 0.7, len: 0.42, sub: 0.75, subHz: 95, tail: 1.6 },
    rail:     { crack: 0.9, body: 0.5, bodyHz: 2400, q: 2.5, len: 0.3, sub: 0.6, subHz: 80, tail: 1.2, zap: true },
    launcher: { crack: 0.1, body: 0.55, bodyHz: 420, q: 0.7, len: 0.38, sub: 0.9, subHz: 70, tail: 0.8 },
  };
  /** dist (m), kind (pistol|rifle|smg|shotgun|sniper|rail|launcher), pan (-1..1), silent (suppressor) */
  gunshot(dist = 20, kind = 'rifle', pan = 0, silent = false) {
    if (!this.ctx) return;
    const c = this.ctx, P = AxiomAudioSystem.GUN[kind] || AxiomAudioSystem.GUN.rifle, nb = this._noise();
    const t = c.currentTime + Math.min(0.25, dist / 343); // sound travels
    const near = 1 / (1 + dist / 14), dark = Math.max(500, 9000 / (1 + dist / 25)); // far shots are quieter and darker
    const out = c.createGain(); out.gain.value = Math.max(0.025, near) * (silent ? 0.35 : 1) * (0.92 + Math.random() * 0.16);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = silent ? Math.min(dark, 1100) : dark;
    let tail = out;
    if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = Math.max(-1, Math.min(1, pan)); out.connect(sp); tail = sp; }
    lp.connect(out); tail.connect(this._gunBus());
    const off = Math.random() * 0.8;
    if (!silent && P.crack) { // supersonic crack: 4 ms high-passed transient
      const s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
      s.buffer = nb; hp.type = 'highpass'; hp.frequency.value = 2500; g.gain.setValueAtTime(P.crack, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
      s.connect(hp); hp.connect(g); g.connect(lp); s.start(t, off, 0.02);
    }
    { // body of the blast
      const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), len = P.len * (silent ? 0.45 : 1);
      s.buffer = nb; bp.type = 'bandpass'; bp.frequency.setValueAtTime(P.bodyHz * (silent ? 0.6 : 1), t); bp.frequency.exponentialRampToValueAtTime(P.bodyHz * 0.45, t + len); bp.Q.value = P.q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(P.body, t + 0.003); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      s.connect(bp); bp.connect(g); g.connect(lp); s.start(t, off + 0.05, len + 0.05);
    }
    { // sub thump (felt more than heard; fades fast with distance)
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(P.subHz * 1.8, t); o.frequency.exponentialRampToValueAtTime(P.subHz * 0.35, t + 0.14);
      g.gain.setValueAtTime(P.sub * (silent ? 0.5 : 1) * Math.min(1, 12 / (dist + 6)), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.18);
    }
    if (P.zap) { // coil lance: capacitor whine
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(3200, t); o.frequency.exponentialRampToValueAtTime(400, t + 0.2);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.24);
    }
  }
  /** A round passing close by: short band-passed zip that sweeps down. */
  whiz(pan = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this._noise(); bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(5200, t); bp.frequency.exponentialRampToValueAtTime(1400, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    let n = g; if (c.createStereoPanner) { const sp = c.createStereoPanner(); sp.pan.value = pan; g.connect(sp); n = sp; }
    s.connect(bp); bp.connect(g); n.connect(this.master); s.start(t, Math.random() * 0.8, 0.12);
  }
  /** Brass hitting the pavement. */
  tink() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + 0.25 + Math.random() * 0.2;
    for (const f of [5200, 7400]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * (0.95 + Math.random() * 0.1); g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.1); }
  }

  /** A passer-by talking in the street: a quiet local voice (en-GB, or the closest match), never talking over Howard or another caption. */
  /** A speaker stops mid-sentence (the runner talked over them). */
  interrupt() { try { window.speechSynthesis.cancel(); } catch { /* */ } this.chatBusy = false; clearTimeout(this._busyT); const cap = this.captionEl || document.getElementById('voice-caption'); if (cap) cap.hidden = true; }
  /** @param {boolean} force  speak now even if something is playing (a reply to the runner) */
  chatter(e, force = false) {
    if (this.muted || !this.voiceOn || !('speechSynthesis' in window)) return false;
    const synth = window.speechSynthesis, cap = this.captionEl || (this.captionEl = document.getElementById('voice-caption'));
    if (force) synth.cancel(); else if (synth.speaking || (cap && !cap.hidden)) return false;
    const vs = synth.getVoices();
    const FEM = /(hazel|susan|libby|sonia|maisie|serena|kate|fiona|emma|amy|female|zira|samantha|karen|moira|tessa|abeo|ezinne|jenny|aria)/i, MAL = /(george|ryan|thomas|daniel|oliver|arthur|male|hamed|abeo|james|alfie|guy|david|mark)/i;
    const say = (x) => {
      const want = (x.lang || 'en-GB').toLowerCase(), pool = (lang) => vs.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
      let c = pool(want); if (!c.length) c = pool('en-gb'); if (!c.length) c = pool('en');
      const g = x.g === 'f' ? FEM : MAL, v = c.find((y) => g.test(y.name)) || c[0] || null;
      this.caption(x.who + ': \u201c' + x.say + '\u201d', Math.max(5000, x.say.length * 75));
      const u = new SpeechSynthesisUtterance(x.say);
      u.pitch = x.pitch || 1; u.rate = 1.02; u.volume = 0.8; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.onboundary = (ev) => { if (ev.name === 'word' || ev.name === undefined) { this.beatSeq = (this.beatSeq || 0) + 1; this.beatLen = ev.charLength || 4; } }; // each spoken word drives a hand beat
      if (x === e && e.reply) u.onend = () => setTimeout(() => { if (!this.muted && this.voiceOn && this.chatLevel !== 0) say(e.reply); else this.chatBusy = false; }, 450);
      else u.onend = u.onerror = () => { this.chatBusy = false; };
      synth.speak(u);
    };
    this.chatBusy = true; clearTimeout(this._busyT); this._busyT = setTimeout(() => { this.chatBusy = false; }, 40000); say(e); return true;
  }

  caption(text, ms = 9000) {
    const el = this.captionEl || (this.captionEl = document.getElementById('voice-caption'));
    if (!el) return;
    el.textContent = text; el.hidden = false;
    clearTimeout(this.captionTimer);
    this.captionTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  /**
   * Howard's voice, smoothed: waits for the system voices to load (no first-word voice switch), speaks sentence
   * by sentence (Chrome cuts long utterances off mid-word), slower and lower, and ducks the game audio under it.
   */
  speak(text, pitch = 0.8, rate = 0.9) {
    this.caption(text, Math.max(5000, text.length * 75));
    if (!this.voiceOn || this.muted || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis, token = (this._speakToken = (this._speakToken || 0) + 1);
    synth.cancel();
    const duck = (on) => { this.chain?.duckBass(on, 'speech'); if (this.master && this.ctx && !this.muted) this.master.gain.setTargetAtTime(on ? 0.38 : 0.9, this.ctx.currentTime, on ? 0.12 : 0.6); };
    const go = () => {
      if (token !== this._speakToken) return;
      if (!this.voice) this._pickVoice();
      const parts = (text.match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g) || [text]).map((p) => p.trim()).filter(Boolean);
      duck(true);
      parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p);
        u.pitch = pitch; u.rate = rate; u.volume = 1; if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; }
        if (i === parts.length - 1) u.onend = u.onerror = () => { if (token === this._speakToken) duck(false); };
        synth.speak(u);
      });
    };
    if (synth.getVoices().length) setTimeout(go, 80);
    else { let done = false; const once = () => { if (done) return; done = true; this._pickVoice(); go(); }; synth.addEventListener?.('voiceschanged', once, { once: true }); setTimeout(once, 900); }
  }

}
