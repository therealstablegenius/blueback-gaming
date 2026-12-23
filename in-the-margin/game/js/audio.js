// IN THE MARGIN — WebAudio synth engine. No audio files. Everything generated.
export class AudioEngine {
  constructor() {
    this.ctx = null; this.muted = false; this.nodes = {};
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    const master = this.master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.9;
    master.connect(ctx.destination);
    this._wind();
    this._drone();
    this._whisper();
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.linearRampToValueAtTime(m ? 0 : 0.9, this.ctx.currentTime + 0.2);
  }
  _noiseBuffer(seconds = 2) {
    const ctx = this.ctx, buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  _wind() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer(3); src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = "bandpass"; filt.frequency.value = 400; filt.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0.0;
    src.connect(filt).connect(g).connect(this.master); src.start();
    this.nodes.windGain = g; this.nodes.windFilter = filt;
  }
  _drone() { // library pad / mountain hum: two detuned low oscillators
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.value = 0.015; g.connect(this.master);
    [55, 55.7, 110.3].forEach(f => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
      o.connect(g); o.start();
    });
    this.nodes.droneGain = g;
  }
  _whisper() { // wordless paranormal whisper: band-passed noise with wandering formant
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this._noiseBuffer(4); src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = "bandpass"; filt.frequency.value = 1200; filt.Q.value = 9;
    const g = ctx.createGain(); g.gain.value = 0.0;
    src.connect(filt).connect(g).connect(this.master); src.start();
    this.nodes.whisperGain = g; this.nodes.whisperFilter = filt;
    const wander = () => {
      if (!this.ctx) return;
      const t = ctx.currentTime;
      filt.frequency.linearRampToValueAtTime(700 + Math.random() * 1400, t + 1.6);
      this._whisperTimer = setTimeout(wander, 1400 + Math.random() * 1200);
    };
    wander();
  }
  // level: 0..1 wind strength; whisper: 0..1 paranormal intensity
  setAtmosphere(wind, whisper) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.nodes.windGain.gain.linearRampToValueAtTime(wind * 0.22, t + 0.4);
    this.nodes.windFilter.frequency.linearRampToValueAtTime(300 + wind * 700, t + 0.4);
    this.nodes.whisperGain.gain.linearRampToValueAtTime(whisper * 0.05, t + 0.8);
  }
  blip(freq = 660, dur = 0.09, type = "sine", gain = 0.08) {
    if (!this.ctx) return;
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(this.master); o.start(); o.stop(ctx.currentTime + dur);
  }
  click() { this.blip(1800, 0.05, "square", 0.05); }          // carabiner / anchor
  arrest() { this.blip(90, 0.35, "sine", 0.3); this.blip(55, 0.5, "triangle", 0.25); } // rope catch
  stamp() { // pen scratch + warm chord: the transcription lands
    this.blip(220, 0.7, "sine", 0.1); this.blip(277, 0.7, "sine", 0.08); this.blip(330, 0.9, "sine", 0.08);
  }
  heartbeat(rate) { // rate: bpm; subtle thump scaled by exertion
    if (!this.ctx || this._hbTimer) return;
    const beat = () => {
      this.blip(58, 0.12, "sine", 0.12);
      this._hbTimer = setTimeout(beat, Math.max(380, 60000 / (rate || 70)));
    };
    beat();
  }
  stopHeartbeat() { clearTimeout(this._hbTimer); this._hbTimer = null; }
}
