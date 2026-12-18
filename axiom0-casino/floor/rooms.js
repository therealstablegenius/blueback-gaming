'use strict';
/**
 * CONNECTED ROOMS — Casino Floor, TV Lounge, ELI Studio, Walkthrough.
 *
 * One animated space, navigable by room tabs (phone-first) and by the
 * first-person walkthrough (walk.js). Ezmerelda is the life of the
 * party: an animated host presence in every room. Her floor narration
 * still comes only from settled records (floor.js); her social lines
 * here are local, guardrail-checked, and never urge play. Howard the
 * dealer appears through the casino via a portrait slot — placeholder
 * silhouette until Howard confirms which portrait to use.
 *
 * Mystery and mystique are atmosphere only: fog, reveal light, the
 * Oriole in the rafters. Odds, RTP and records stay bright and readable.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const F = window.Axiom0Floor;
  const reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const HOST_LINES = {
    floor: [
      'Welcome in, welcome in. Three rooms, one record — mind the Oriole, she keeps the books.',
      'Howard deals, AXIOM0 proves, I host. Everybody has a job and nobody fudges theirs.',
      'The math is on the cabinet face, darling. Published, enumerated, no fine print.',
    ],
    tv: [
      'The lounge! Channel 2 by default, the way Howard likes it. Tap for sound, the picture is already talking.',
      'Council, committees, Kansas City pictures — ambience with a civic record. My favorite kind.',
    ],
    studio: [
      'ELI Studio, where the floor learns rhythm. Demo pads, real sound — the full instrument is Howard\'s masterpiece next door.',
      'Tap a pad, feel the room answer. Then go hear what ELI really does.',
    ],
    walk: [
      'Walk it like you own it — floor, lounge, studio, all connected. I will be everywhere, it is a gift.',
      'Look up in the rafters. Orange feathers, perfect memory. That is our witness.',
    ],
  };
  let hostTimer = null;
  let hostIdx = 0;
  let currentRoom = 'floor';

  function hostSpeak(room) {
    const lines = HOST_LINES[room] || HOST_LINES.floor;
    const line = lines[hostIdx % lines.length];
    hostIdx++;
    // Guardrail-filtered like every Ezmerelda line, social or settled.
    if (F && !F.isSafeLine(line)) return;
    $('hostLine').textContent = line;
    const avatar = $('ezAvatar');
    avatar.classList.remove('speaking');
    // Restart the speaking animation without layout thrash.
    void avatar.offsetWidth;
    if (!reducedMotion) avatar.classList.add('speaking');
  }

  function showRoom(room) {
    currentRoom = room;
    ['floor', 'tv', 'studio', 'walk'].forEach((r) => {
      $('room-' + r).hidden = r !== room;
    });
    document.querySelectorAll('.room-tab').forEach((tab) => {
      const on = tab.getAttribute('data-room') === room;
      tab.classList.toggle('selected', on);
      tab.setAttribute('aria-pressed', String(on));
    });
    document.body.setAttribute('data-room', room);
    hostSpeak(room);
    clearInterval(hostTimer);
    if (!reducedMotion) {
      hostTimer = setInterval(() => hostSpeak(currentRoom), 14000);
    }
    if (room === 'walk' && window.Axiom0Walk) window.Axiom0Walk.start();
  }

  document.querySelectorAll('.room-tab').forEach((tab) => {
    tab.addEventListener('click', () => showRoom(tab.getAttribute('data-room')));
  });

  // ---------- ELI Studio demo pads (WebAudio, tap-for-sound) ----------
  let audioCtx = null;
  let studioPlaying = false;
  let meterTimer = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    $('studioSoundBtn').hidden = true;
    return true;
  }
  function padSound(index) {
    if (!ensureAudio()) return;
    const t = audioCtx.currentTime;
    const row = Math.floor(index / 4);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.connect(audioCtx.destination);
    if (row === 3) {
      // Kick: sine pitch drop.
      const osc = audioCtx.createOscillator();
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain); osc.start(t); osc.stop(t + 0.24);
    } else if (row === 2) {
      // Snare/clap: filtered noise burst.
      const len = audioCtx.sampleRate * 0.12;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 1800;
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      src.connect(filter); filter.connect(gain); src.start(t);
    } else if (row === 1) {
      // Hat: short high noise.
      const len = audioCtx.sampleRate * 0.04;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'highpass'; filter.frequency.value = 7000;
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(filter); filter.connect(gain); src.start(t);
    } else {
      // Melodic top row: pentatonic plucks.
      const notes = [523.25, 587.33, 659.25, 783.99];
      const osc = audioCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = notes[index % 4];
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain); osc.start(t); osc.stop(t + 0.37);
    }
    pulseMeters();
  }
  function pulseMeters() {
    if (reducedMotion) return;
    const l = $('meterL'), r = $('meterR');
    l.style.width = (55 + Math.random() * 45) + '%';
    r.style.width = (55 + Math.random() * 45) + '%';
    setTimeout(() => { l.style.width = '12%'; r.style.width = '12%'; }, 160);
  }
  function buildPads() {
    const wrap = $('pads');
    const labels = ['C5', 'D5', 'E5', 'G5', 'Hat', 'Hat', 'Hat', 'Hat',
      'Snare', 'Snare', 'Clap', 'Snare', 'Kick', 'Kick', 'Kick', 'Kick'];
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pad pad-row-' + Math.floor(i / 4);
      b.textContent = labels[i];
      b.setAttribute('aria-label', 'Demo pad ' + labels[i]);
      b.addEventListener('click', () => {
        padSound(i);
        b.classList.add('hit');
        setTimeout(() => b.classList.remove('hit'), 140);
      });
      wrap.appendChild(b);
    }
  }
  $('studioSoundBtn').addEventListener('click', ensureAudio);
  $('studioPlayBtn').addEventListener('click', () => {
    ensureAudio();
    studioPlaying = true;
    clearInterval(meterTimer);
    if (!reducedMotion) meterTimer = setInterval(pulseMeters, 326); // ~92 BPM eighths
  });
  $('studioStopBtn').addEventListener('click', () => {
    studioPlaying = false;
    clearInterval(meterTimer);
    $('meterL').style.width = '4%';
    $('meterR').style.width = '4%';
  });

  buildPads();
  showRoom('floor');
})();
