'use strict';
/**
 * EZMERALDA VOICE — audible host lines through the Web Speech API.
 *
 * Howard field report (2026-12-18): "Ezmerelda still doesn't speak."
 * Text lines alone do not satisfy the host spec. This module is the
 * single voice path for hallway greetings, settled-record floor
 * narration, and dominoes reactions.
 *
 * Invariants:
 * - Speech stays muted until Howard taps "Tap to hear Ezmerelda"
 *   (the user gesture iPhone requires); nothing autoplays silently.
 * - Every line passes the same guardrail filter as Ezmerelda text.
 * - Floor game facts still come only from settled records (floor.js
 *   only calls speak() with narrate() output for settled spins).
 * - If speechSynthesis is unavailable, the control says so honestly
 *   and the text lines remain.
 */
(function (global) {
  const FEMALE_VOICE_HINTS = [
    'samantha', 'karen', 'moira', 'tessa', 'fiona', 'serena',
    'allison', 'ava', 'susan', 'zira', 'aria', 'jenny', 'emma',
    'joanna', 'salli', 'kendra', 'kimberly', 'amy', 'nicole',
    'catherine', 'veena', 'lekha', 'female', 'woman',
  ];
  const MALE_VOICE_HINTS = [
    'daniel', 'alex', 'fred', 'david', 'mark', 'george', 'james',
    'thomas', 'oliver', 'arthur', 'brian', 'christopher', 'eric',
    'guy', 'male', 'man',
  ];

  function voiceScore(voice) {
    if (!voice) return -Infinity;
    const name = String(voice.name || '').toLowerCase();
    const lang = String(voice.lang || '').toLowerCase();
    let score = 0;
    if (lang === 'en-us') score += 40;
    else if (lang.indexOf('en') === 0) score += 25;
    if (FEMALE_VOICE_HINTS.some((hint) => name.indexOf(hint) !== -1)) score += 60;
    if (MALE_VOICE_HINTS.some((hint) => name.indexOf(hint) !== -1)) score -= 80;
    if (voice.localService) score += 5;
    if (voice.default) score += 2;
    return score;
  }

  function pickVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    return voices.slice().sort((a, b) => voiceScore(b) - voiceScore(a))[0] || null;
  }

  function createEzmereldaVoice(options) {
    const opts = options || {};
    const synth = Object.prototype.hasOwnProperty.call(opts, 'synth')
      ? opts.synth
      : (global && global.speechSynthesis);
    const Utterance = opts.Utterance ||
      (global && (global.SpeechSynthesisUtterance || global.webkitSpeechSynthesisUtterance));
    const isSafeLine = opts.isSafeLine || function () { return true; };
    const onState = typeof opts.onState === 'function' ? opts.onState : function () {};
    const available = !!(synth && Utterance &&
      typeof synth.speak === 'function' && typeof synth.getVoices === 'function');
    let enabled = false;
    let selectedVoice = null;

    function refreshVoice() {
      if (!available) return null;
      try {
        selectedVoice = pickVoice(synth.getVoices()) || selectedVoice;
      } catch (e) {
        selectedVoice = selectedVoice || null;
      }
      return selectedVoice;
    }

    function state() {
      return {
        available,
        enabled: available && enabled,
        muted: !available || !enabled,
        voiceName: selectedVoice ? selectedVoice.name : null,
      };
    }

    function emitState() {
      const current = state();
      onState(current);
      return current;
    }

    if (available) {
      refreshVoice();
      // iOS/Safari often populates voices asynchronously.
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', refreshVoice);
      } else if ('onvoiceschanged' in synth) {
        synth.onvoiceschanged = refreshVoice;
      }
    }

    function speak(line) {
      if (!available || !enabled) return false;
      if (typeof line !== 'string' || !line.trim()) return false;
      if (!isSafeLine(line)) return false;
      refreshVoice();
      const utterance = new Utterance(line.trim());
      utterance.lang = selectedVoice && selectedVoice.lang ? selectedVoice.lang : 'en-US';
      if (selectedVoice) utterance.voice = selectedVoice;
      // Beautiful, funny, a little naughty — warm and teasing, never shrill.
      utterance.rate = 0.96;
      utterance.pitch = 1.12;
      utterance.volume = 1;
      try {
        // Latest host line wins; do not let reactions queue up stale.
        if (typeof synth.cancel === 'function' &&
            (synth.speaking || synth.pending)) synth.cancel();
        synth.speak(utterance);
        return true;
      } catch (e) {
        return false;
      }
    }

    function enable(line) {
      if (!available) return emitState();
      enabled = true;
      refreshVoice();
      emitState();
      if (line) speak(line);
      return state();
    }

    function disable() {
      enabled = false;
      if (available && typeof synth.cancel === 'function') {
        try { synth.cancel(); } catch (e) { /* already quiet */ }
      }
      return emitState();
    }

    function toggle(line) {
      return enabled ? disable() : enable(line);
    }

    return {
      available,
      enable,
      disable,
      toggle,
      speak,
      state,
      refreshVoice,
      get enabled() { return available && enabled; },
      get voice() { return selectedVoice; },
    };
  }

  const api = { createEzmereldaVoice, pickVoice, voiceScore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!global || !global.document) return;

  const floorApi = global.Axiom0Floor;
  const voice = createEzmereldaVoice({
    synth: global.speechSynthesis,
    Utterance: global.SpeechSynthesisUtterance,
    isSafeLine: floorApi && floorApi.isSafeLine,
    onState: renderVoiceState,
  });
  global.EzmereldaVoice = voice;
  global.Axiom0EzmereldaVoice = api;

  function lineForButton(button) {
    const explicit = button.getAttribute('data-ez-voice-line');
    if (explicit) return explicit;
    const context = button.getAttribute('data-ez-voice-context');
    const byId = {
      floor: 'ezLine',
      dominoes: 'domEz',
      host: 'hostLine',
    };
    const el = byId[context] && global.document.getElementById(byId[context]);
    const current = el && el.textContent && el.textContent.trim();
    return current || 'Welcome in, darling. Howard deals, I host, and the Oriole keeps us honest.';
  }

  function renderVoiceState(current) {
    const stateNow = current || voice.state();
    global.document.querySelectorAll('[data-ez-voice]').forEach((button) => {
      button.disabled = !stateNow.available;
      button.setAttribute('aria-pressed', String(stateNow.enabled));
      button.classList.toggle('voice-on', stateNow.enabled);
      button.classList.toggle('voice-muted', !stateNow.enabled);
      button.textContent = !stateNow.available
        ? 'Ezmerelda voice unavailable'
        : stateNow.enabled
          ? 'Ezmerelda voice on — tap to mute'
          : 'Tap to hear Ezmerelda';
    });
    global.document.querySelectorAll('[data-ez-voice-status]').forEach((el) => {
      el.textContent = !stateNow.available
        ? 'Voice is not available in this browser; Ezmerelda\'s lines stay on screen.'
        : stateNow.enabled
          ? 'Ezmerelda voice on' + (stateNow.voiceName ? ' (' + stateNow.voiceName + ')' : '')
          : 'Ezmerelda voice muted';
    });
    try {
      global.document.dispatchEvent(new global.CustomEvent('ezmerelda-voice-state', {
        detail: stateNow,
      }));
    } catch (e) { /* older browser: buttons still show state */ }
  }

  function bindVoiceButtons() {
    global.document.querySelectorAll('[data-ez-voice]').forEach((button) => {
      if (button.getAttribute('data-ez-voice-bound') === 'true') return;
      button.setAttribute('data-ez-voice-bound', 'true');
      button.addEventListener('click', () => {
        if (!voice.available) {
          renderVoiceState();
          return;
        }
        if (voice.enabled) voice.disable();
        else voice.enable(lineForButton(button));
      });
    });
    renderVoiceState();
  }

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', bindVoiceButtons);
  } else {
    bindVoiceButtons();
  }
})(typeof window !== 'undefined' ? window : globalThis);
