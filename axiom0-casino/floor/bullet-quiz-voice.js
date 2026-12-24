/** Local-device trivia narration. Reads only what riders see, never the answer key or facts. */
export function formatQuizSpeech(question) {
  if (!question || typeof question.text !== 'string' || !Array.isArray(question.choices) || question.choices.length !== 4) return '';
  const labels = ['One', 'Two', 'Three', 'Four'];
  return `${question.text.trim()} ${question.choices.map((choice, i) => `${labels[i]}. ${String(choice).trim()}.`).join(' ')}`;
}

/** The active utterance belongs to this quiz; stale events cannot change the next prompt. */
export function createQuizVoice({ synth, Utterance, voice = () => null, allowed = () => true, onState = () => {}, startTimeoutMs = 3000 } = {}) {
  const available = !!(synth && typeof synth.speak === 'function' && typeof synth.cancel === 'function' && typeof Utterance === 'function');
  let current = null, startTimer = null, status = available ? 'ready' : 'unavailable';
  function clearStartTimer() { clearTimeout(startTimer); startTimer = null; }
  function emit(next) { status = next; onState({ available, active: !!current, status }); }
  function stop(next = 'ready') {
    const wasActive = !!current;
    clearStartTimer(); current = null; // invalidate callbacks before cancel(), including synchronous cancellation events
    if (wasActive) try { synth.cancel(); } catch { /* unsupported state */ }
    emit(available ? next : 'unavailable');
  }
  function read(question) {
    const text = formatQuizSpeech(question);
    if (!available || !text || !allowed()) { stop(available ? 'muted' : 'unavailable'); return false; }
    stop();
    let utterance;
    try {
      // Prioritize the new visible question over a queued nonessential announcement.
      synth.cancel();
      utterance = new Utterance(text);
      const selected = voice();
      if (selected) utterance.voice = selected;
      utterance.lang = selected?.lang || 'en-US';
      // A moderately brisk reading of the choices fits more of the existing 15-second window.
      // Speech engine timing varies; the actual quiz timer is never changed by narration.
      utterance.rate = Math.min(1.24, Math.max(1.08, text.split(/\s+/).length / 32));
      utterance.pitch = 1.08; utterance.volume = 1;
      current = utterance;
      utterance.onstart = () => { if (current === utterance) { clearStartTimer(); emit('reading'); } };
      utterance.onend = () => { if (current === utterance) { clearStartTimer(); current = null; emit('ready'); } };
      utterance.onerror = () => { if (current === utterance) { clearStartTimer(); current = null; emit('error'); } };
      emit('requested');
      // Some browsers accept speak() but never start audio (for example an autoplay block).
      // Release the music duck and offer an explicit user-gesture replay instead of staying silent.
      startTimer = setTimeout(() => { if (current === utterance && status === 'requested') stop('error'); }, startTimeoutMs);
      synth.speak(utterance);
      return true;
    } catch { clearStartTimer(); current = null; emit('error'); return false; }
  }
  return { available, read, stop, get active() { return !!current; }, get status() { return status; } };
}
