/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Module: Battery-safe local voice + stereo stem bridge for staged KC cues.
 * Zero external network calls; safe in headless/Node and browser runtimes.
 */

export const VOICE_BRIDGE_META = Object.freeze({
  module: 'kc_voice_bridge.js',
  status: 'STAGED_SANDBOX_ONLY',
  externalNetwork: false,
  routeRegistered: false,
});

export function createVoiceBridge({
  stemResolver = null,
  voiceFilter = (v) => /en/i.test(v?.lang ?? ''),
  maxGain = 0.25,
  speechImpl = null,
  audioContextFactory = null,
  fetchImpl = null,
} = {}) {
  let audioCtx = null;
  let masterGain = null;
  let activeSource = null;
  let stopped = false;

  const win = typeof globalThis.window !== 'undefined' ? globalThis.window : null;
  const speech = speechImpl ?? win?.speechSynthesis ?? null;
  const fetchFn = fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);

  function resolveAudioContextCtor() {
    if (typeof audioContextFactory === 'function') return audioContextFactory;
    return win?.AudioContext || win?.webkitAudioContext || globalThis.AudioContext || null;
  }

  function ensureAudioBus() {
    if (audioCtx) return audioCtx;
    const CtorOrFactory = resolveAudioContextCtor();
    if (!CtorOrFactory) return null;

    audioCtx = CtorOrFactory.prototype ? new CtorOrFactory() : CtorOrFactory();
    if (!audioCtx || typeof audioCtx.createGain !== 'function') {
      audioCtx = null;
      return null;
    }

    masterGain = audioCtx.createGain();
    masterGain.gain.value = Math.min(0.9, Math.max(0.01, maxGain));
    if (audioCtx.destination && typeof masterGain.connect === 'function') {
      masterGain.connect(audioCtx.destination);
    }
    return audioCtx;
  }

  function pickVoice() {
    if (!speech || typeof speech.getVoices !== 'function') return null;
    const voices = speech.getVoices() || [];
    return voices.find(voiceFilter) || voices[0] || null;
  }

  async function playStem(url, pan = 0) {
    if (!fetchFn) return false;
    const ctx = ensureAudioBus();
    if (!ctx || !masterGain || typeof ctx.decodeAudioData !== 'function') return false;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      await ctx.resume();
    }

    const res = await fetchFn(url);
    if (!res || (typeof res.ok === 'boolean' && !res.ok)) return false;

    const bytes = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(bytes);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime ?? 0);
      src.connect(panner);
      panner.connect(masterGain);
    } else {
      src.connect(masterGain);
    }

    activeSource = src;
    await new Promise((resolve) => {
      src.onended = () => resolve();
      src.start();
    });
    activeSource = null;
    return true;
  }

  function speakUtterance(packet) {
    const UtteranceCtor = win?.SpeechSynthesisUtterance || globalThis.SpeechSynthesisUtterance;
    if (!speech || typeof speech.speak !== 'function' || !UtteranceCtor) {
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      const utter = new UtteranceCtor(packet.line ?? '');
      const voice = pickVoice();
      if (voice) utter.voice = voice;
      utter.rate = Math.max(0.5, Math.min(1.6, packet.rate ?? 1.0));
      utter.pitch = Math.max(0.4, Math.min(1.6, packet.pitch ?? 1.0));
      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);

      if (typeof speech.cancel === 'function') speech.cancel();
      speech.speak(utter);
    });
  }

  async function playCue(packet) {
    if (stopped) return { mode: 'stopped', cueId: packet?.cueId ?? null };
    const safePacket = packet ?? { cueId: 'UNKNOWN', line: '', pan: 0, rate: 1, pitch: 1, holdMs: 25 };

    const stemUrl = typeof stemResolver === 'function' ? stemResolver(safePacket) : null;
    if (stemUrl) {
      try {
        const ok = await playStem(stemUrl, safePacket.pan ?? 0);
        if (ok) return { mode: 'stem', cueId: safePacket.cueId };
      } catch {
        // Fall back to local speech or silent hold
      }
    }

    const spoke = await speakUtterance(safePacket);
    if (spoke) return { mode: 'speechSynthesis', cueId: safePacket.cueId };

    const hold = Math.min(Math.max(0, safePacket.holdMs ?? 25), 4000);
    await new Promise((r) => setTimeout(r, hold));
    return { mode: 'silent-hold', cueId: safePacket.cueId };
  }

  async function runQueue(
    scheduler,
    { count = 12, getMeltdownIndex = () => 0.5, registerFilter = null, onCue = null } = {}
  ) {
    stopped = false;
    const results = [];
    for (let i = 0; i < count && !stopped; i++) {
      const packet = scheduler.next({
        meltdownIndex: getMeltdownIndex(i),
        registerFilter,
      });
      if (typeof onCue === 'function') onCue(packet, i);
      const outcome = await playCue(packet);
      results.push({ ...packet, ...outcome });
    }
    return results;
  }

  function stop() {
    stopped = true;
    if (speech && typeof speech.cancel === 'function') speech.cancel();
    try {
      activeSource?.stop();
    } catch {
      // Ignore already-stopped source
    }
    activeSource = null;
  }

  function dispose() {
    stop();
    if (audioCtx && typeof audioCtx.close === 'function') {
      Promise.resolve(audioCtx.close()).catch(() => {});
    }
    audioCtx = null;
    masterGain = null;
  }

  function getStatus() {
    return {
      ...VOICE_BRIDGE_META,
      stopped,
      audioBusArmed: Boolean(audioCtx),
      hasSpeech: Boolean(speech),
      hasFetch: Boolean(fetchFn),
    };
  }

  return { playCue, runQueue, stop, dispose, getStatus };
}

export default createVoiceBridge;
