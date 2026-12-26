// Fictional flight radio. Each event has a wing leader and a solo control-tower reading.
const lines = {
  launch: [
    'I’ve got the lead. Stay on my wing through the first gate.',
    'Course is live. Take the lead and line up on the first gate.'
  ],
  air: [
    'We’re airborne. Hold your altitude and follow me through the gates.',
    'You’re airborne. Hold altitude and keep the gates centered.'
  ],
  sub: [
    'Going under. Match my depth and follow the lights.',
    'Underwater link is clear. Match your depth to the next gate.'
  ],
  ground: [
    'Wheels down. Hug the corners and keep the throttle steady.',
    'Wheels down. Hold a steady throttle through the turns.'
  ],
  cave: [
    'Tight cave ahead. Lights on and watch those walls.',
    'Entering the cave. Keep your lights on and steer clear of the walls.'
  ],
  highPace: [
    'Now we’re moving. Keep those turns smooth.',
    'High speed. Make small corrections through the gates.'
  ],
  lowReserve: [
    'Watch the System Reserve! Ease off or we’ll need the rescue beacon.',
    'System Reserve low. Ease off the power.'
  ],
  complete: [
    'Last gate clear. Nice flying, partner.',
    'Course complete. Welcome back, pilot.'
  ],
  miss: [
    'Wide of the gate. Let’s line up for another pass.',
    'Gate missed. Line up and retry that ring.'
  ],
  rescue: [
    'Beacon locked. You’re back on course with backup power.',
    'Rescue complete. Reserve boosted. Next gate ahead.'
  ],
  wing: [
    'I’m back on point. Form up on my wing.',
    'Formation channel open. Follow the lead ship.'
  ],
  solo: [
    'You have the lead. I’m peeling off.',
    'Solo clearance granted. The course is yours.'
  ]
};
const warnings = new Set(['miss','lowReserve','rescue']);

export class CommsManager {
  constructor() {
    this.enabled = true;
    this.unlocked = false;
    this.panel = document.getElementById('cockpit-comms');
    this.sender = document.getElementById('comms-sender');
    this.caption = document.getElementById('comms-text');
    this.lastCall = new Map();
  }

  // Call directly from the user's start / sound gesture, before any awaited work.
  unlock() {
    this.unlocked = true;
    if (!this.enabled) return;
    try {
      this.synth = globalThis.speechSynthesis;
      this.synth?.getVoices();
    } catch { this.synth = null; }
    try {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      this.context ??= new Context();
      if (this.context.state !== 'running') this.context.resume()?.catch(() => {});
    } catch { /* Speech and captions still work without Web Audio. */ }
  }

  setVoice(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.stopAudio();
    else if (this.unlocked) this.unlock();
  }

  stopAudio() {
    if (this.whenReady) {
      this.synth?.removeEventListener?.('voiceschanged', this.whenReady);
      this.whenReady = null;
    }
    if (this.utterance) {
      this.utterance = null;
      try { this.synth.cancel(); } catch { /* Voice support may be restricted. */ }
    }
    if (this.burst) {
      try { this.burst.stop(); } catch { /* Already ended. */ }
      this.burst = null;
    }
  }

  reset() {
    this.stopAudio();
    clearTimeout(this.timer);
    this.lastCall.clear();
    if (this.panel) {
      this.panel.hidden = true;
      this.panel.classList.remove('warning');
    }
  }

  trigger(key, flyWithDon = true) {
    if (!Object.hasOwn(lines,key)) return;
    const now = performance.now();
    if (key === 'wing') this.lastCall.delete('solo');
    if (key === 'solo') this.lastCall.delete('wing');
    if (now - (this.lastCall.get(key) ?? -Infinity) < 4500) return;
    this.lastCall.set(key,now);
    this.stopAudio();
    clearTimeout(this.timer);

    const text = lines[key][flyWithDon ? 0 : 1];
    if (this.sender) this.sender.textContent = flyWithDon ? 'THE DON' : 'FLIGHT CONTROL';
    if (this.caption) this.caption.textContent = text;
    if (this.panel) {
      this.panel.classList.toggle('warning', warnings.has(key));
      this.panel.hidden = false;
    }
    this.timer = setTimeout(() => {
      if (this.panel) this.panel.hidden = true;
      this.stopAudio();
    }, Math.max(3900, 1250 + 400 * text.split(/\s+/).length));

    if (!this.enabled || !this.unlocked) return;
    this.squelch();
    if (!this.synth || !globalThis.SpeechSynthesisUtterance) return;

    // Some browsers populate the voice list asynchronously. Never fall back to a remote voice.
    const speak = () => {
      try {
        const voices = this.synth.getVoices();
        const voice = voices.find(v => v.localService && /^en(?:[-_]|$)/i.test(v.lang));
        if (!voice || !this.enabled || performance.now() - now > 900) return;
        this.synth.removeEventListener?.('voiceschanged',speak);
        this.whenReady = null;
        const message = new SpeechSynthesisUtterance(text);
        message.voice = voice;
        message.lang = voice.lang;
        message.rate = 1.04;
        message.volume = .85;
        message.onend = message.onerror = () => {
          if (this.utterance === message) this.utterance = null;
        };
        this.utterance = message;
        this.synth.speak(message);
      } catch { this.utterance = null; }
    };
    this.whenReady = speak;
    this.synth.addEventListener?.('voiceschanged',speak);
    speak();
  }

  // An 85 ms band-limited static burst marks the radio opening. No oscillators or music.
  squelch() {
    const ctx = this.context;
    if (ctx?.state !== 'running') return;
    try {
      if (!this.staticBuffer) {
        this.staticBuffer = ctx.createBuffer(1,Math.floor(ctx.sampleRate * .085),ctx.sampleRate);
        const data = this.staticBuffer.getChannelData(0);
        for (let i=0; i<data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), envelope = ctx.createGain();
      source.buffer = this.staticBuffer;
      band.type = 'bandpass';
      band.frequency.value = 1870;
      band.Q.value = .85;
      const now = ctx.currentTime;
      envelope.gain.setValueAtTime(0,now);
      envelope.gain.linearRampToValueAtTime(.105,now+.005);
      envelope.gain.exponentialRampToValueAtTime(.0001,now+.082);
      source.connect(band).connect(envelope).connect(ctx.destination);
      source.onended = () => {
        source.disconnect();
        band.disconnect();
        envelope.disconnect();
        if (this.burst === source) this.burst = null;
      };
      this.burst = source;
      source.start();
    } catch { /* Captions and speech are independent of the radio effect. */ }
  }
}
