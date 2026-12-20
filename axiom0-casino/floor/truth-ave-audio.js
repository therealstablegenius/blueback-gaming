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
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
      this._startAmbientPulse(); this._startCollapse();
      this._pickVoice();
      if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => this._pickVoice();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  _pickVoice() {
    const vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    this.voice = vs.find((v) => /en[-_]US/i.test(v.lang) && /(male|david|guy|daniel|alex|fred|aaron|matthew)/i.test(v.name)) || vs.find((v) => /en[-_]US/i.test(v.lang)) || vs[0] || null;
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
  /** Street gunfire: a short noise crack, quieter with distance (metres). */
  gunshot(dist = 20) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, len = Math.floor(c.sampleRate * 0.12), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 2600 - Math.min(2000, dist * 25);
    g.gain.value = Math.max(0.03, 0.4 - dist * 0.005);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  }

  caption(text, ms = 9000) {
    const el = this.captionEl || (this.captionEl = document.getElementById('voice-caption'));
    if (!el) return;
    el.textContent = text; el.hidden = false;
    clearTimeout(this.captionTimer);
    this.captionTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  speak(text, pitch = 0.82, rate = 0.96) {
    this.caption(text, Math.max(5000, text.length * 70));
    if (!this.voiceOn || this.muted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.pitch = pitch; u.rate = rate; if (this.voice) u.voice = this.voice;
    window.speechSynthesis.speak(u);
  }
}
