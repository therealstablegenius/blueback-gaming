// Blueback Gaming build 5d641cd52e96 | 2027-01-01T21:52:52.264Z | /build.json
'use strict';
/**
 * BLUEBACK TV — CASINO EDITION.
 *
 * A custom version of Howard's Blueback TV above the casino floor:
 * proprietary marquee, channel bug, lower-third, and full custom
 * controls (channel up/down, play/pause, seek, live edge, tap-for-
 * sound, mute, volume, guide, fullscreen). Ambience only — it never
 * touches settlement, the Oracle, or Ezmerelda.
 *
 * Sources are verified from the Blueback TV code
 * (howard-rice-media/blueback-world-news/blueback-tv.html), never
 * invented: Fountain City TV / KCMO Channel 2 live (YouTube channel
 * embed), Howard's movie picks, Kansas City Granicus committee clips.
 * Channels whose feed has not connected carry an empty URL and show
 * an honest "stream pending" slate — no fake signal, ever.
 * Channel 2 plays by default (muted autoplay, tap for sound), per
 * Howard's 2026-12-17 direction for Blueback TVs.
 */
(function () {
  const $ = (id) => document.getElementById(id);

  const CHANNELS = [
    { n: 1, name: 'Blueback Main — Rotation', desc: 'Movies + Granicus back-to-back · plays without stopping', kind: 'rotation' },
    { n: 2, name: 'Fountain City TV — KCMO Channel 2 LIVE', desc: 'City of Kansas City government channel · council, committees, city programming · live stream', kind: 'yt-live', channel: 'UCYYgwhGr1HSqRi_h5uPF2Kg', live: true },
    { n: 3, name: 'Civic Record TV', desc: 'Tuesday committees, Thursday council explained', kind: 'pending' },
    { n: 4, name: 'SomethingGood KC', desc: 'My Gifted Hands Catering on screen', kind: 'pending' },
    { n: 5, name: 'Blueback Gaming — 2027 Lineup', desc: 'Howard Rice Media · The Oracle Testifies', kind: 'yt', id: 'RHiXmzqfeEk' },
    { n: 6, name: 'Youth & Schools', desc: 'Asia Abernathy UMKC · Aila Abernathy Kauffman', kind: 'pending' },
    { n: 7, name: 'Finance, Governance & Public Safety Committee', desc: 'Kansas City Granicus meeting clip 14624', kind: 'granicus', url: 'https://kansascity.granicus.com/player/clip/14624' },
    { n: 8, name: 'Finance, Governance & Public Safety Committee', desc: 'Kansas City Granicus meeting clip 14617', kind: 'granicus', url: 'https://kansascity.granicus.com/player/clip/14617' },
    { n: 9, name: 'Budget Hearing — Mar 5, 2026', desc: 'Kansas City Granicus meeting clip 14613', kind: 'granicus', url: 'https://kansascity.granicus.com/player/clip/14613' },
    { n: 10, name: 'Budget Hearing — Feb 25, 2026', desc: 'Kansas City Granicus meeting clip 14611', kind: 'granicus', url: 'https://kansascity.granicus.com/player/clip/14611' },
    { n: 24, name: 'Kansas City Bomber', desc: "Howard's pick · Blueback Main rotation", kind: 'yt', id: 'D3kGIiRRE-s' },
    { n: 25, name: 'Kansas City Confidential (1952)', desc: "Howard's pick · Blueback Main rotation", kind: 'yt', id: '61nbSaU7ufc' },
    { n: 27, name: 'Fountain City TV — KCMO Channel 2 LIVE', desc: 'City of Kansas City government channel · council, committees, city programming · live stream', kind: 'yt-live', channel: 'UCYYgwhGr1HSqRi_h5uPF2Kg', live: true },
  ];
  // Blueback Main rotation, same playable set as Blueback TV proper.
  const ROTATION = [5, 24, 7, 25, 8, 9, 10];

  let current = null;       // channel object on screen
  // The guide keeps Main selected while the underlying player changes.
  let granicusUrl = null;
  let rotationIdx = 0;
  let rotationTimer = null;
  let playing = true;
  let soundOn = false;
  let ytReady = false;

  const frame = $('tvFrame');

  function ytCmd(func, args) {
    if (granicusUrl) return;
    try {
      frame.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
    } catch (e) { /* cross-origin player not ready yet */ }
  }
  function ytListen() {
    try {
      frame.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 'blueback-tv-casino' }), '*');
    } catch (e) { /* ignore */ }
  }
  const inLounge=()=>document.body.dataset.view==='room'&&document.body.dataset.room==='tv'&&!document.hidden;
  function applySound() {
    if(!inLounge()||!BBAudio.enabled)soundOn=false;
    // Granicus has no YouTube mute command. Unload it until sound is requested.
    if (granicusUrl) {
      if (!soundOn) frame.removeAttribute('src');
      else if (frame.getAttribute('src') !== granicusUrl) frame.src = granicusUrl;
    }
    if (soundOn) {
      ytCmd('unMute');
      ytCmd('setVolume', [parseInt($('tvVol').value, 10)]);
      $('tvSoundBtn').hidden = true;
      $('tvMuteBtn').textContent = 'Mute';
    } else {
      ytCmd('mute');
      $('tvSoundBtn').hidden = false;
      $('tvMuteBtn').textContent = 'Sound on';
    }
  }
  function enableSound() {
    // The tap itself is the user gesture iPhone requires for audio.
    if(!BBAudio.enabled)BBAudio.set(true);
    if(Number($('tvVol').value)===0)$('tvVol').value='60';
    soundOn = true;
    applySound();
    if (playing) ytCmd('playVideo');
  }

  function embedUrl(ch) {
    const origin = encodeURIComponent(window.location.origin);
    const base = 'autoplay=1&mute=' + (soundOn ? '0' : '1') +
      '&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=' + origin;
    if (ch.kind === 'yt-live') {
      return 'https://www.youtube-nocookie.com/embed/live_stream?channel=' + ch.channel + '&' + base;
    }
    if (ch.kind === 'yt') return 'https://www.youtube-nocookie.com/embed/' + ch.id + '?' + base;
    if (ch.kind === 'granicus') return ch.url;
    return '';
  }

  function renderGuide() {
    const wrap = $('tvChannels');
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    CHANNELS.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tv-chan' + (current && current.n === ch.n ? ' on' : '');
      const title = document.createElement('span');
      title.textContent = ch.n + ' · ' + ch.name +
        (ch.kind === 'pending' ? ' · stream pending' : ch.live ? ' · LIVE' : '');
      const desc = document.createElement('small');
      desc.textContent = ch.desc;
      b.appendChild(title);
      b.appendChild(desc);
      b.addEventListener('click', () => tune(ch.n));
      wrap.appendChild(b);
    });
  }

  function showSlate(ch) {
    frame.removeAttribute('src');
    frame.hidden = true;
    $('tvSlate').hidden = false;
    $('tvSlateText').textContent =
      ch.name + ' lights up when its feed connects — no fake signal, ever.';
    $('tvLiveBadge').hidden = true;
  }

  function playChannel(ch, labelPrefix) {
    current = ch;
    granicusUrl = ch.kind === 'granicus' ? embedUrl(ch) : null;
    $('tvSoundBtn').textContent = granicusUrl ? 'Load clip with sound' : 'Tap for sound';
    playing = true;
    $('tvPlayBtn').textContent = 'Pause';
    $('tvBug').textContent = 'CH ' + ch.n;
    $('tvNow').textContent = (labelPrefix || '') + ch.name;
    $('tvDesc').textContent = ch.desc;
    $('tvLiveBadge').hidden = !ch.live;
    if (ch.kind === 'pending') {
      showSlate(ch);
    } else if (granicusUrl) {
      $('tvSlate').hidden = true;
      frame.hidden = false;
      frame.onload = null;
      applySound();
    } else {
      $('tvSlate').hidden = true;
      frame.hidden = false;
      ytReady = false;
      frame.src = embedUrl(ch);
      frame.onload = () => {
        ytListen();
        ytReady = true;
        // Re-assert sound state once the player can hear commands.
        setTimeout(applySound, 800);
      };
    }
    renderGuide();
  }

  function rotationChannel(i) {
    const n = ROTATION[((i % ROTATION.length) + ROTATION.length) % ROTATION.length];
    return CHANNELS.find((c) => c.n === n);
  }
  function playRotation() {
    clearTimeout(rotationTimer);
    const ch = rotationChannel(rotationIdx);
    const main = CHANNELS.find((c) => c.n === 1);
    current = main;
    playChannel(ch, 'Blueback Main — ');
    current = main; // guide highlights Main; bug shows the item channel
    $('tvBug').textContent = 'CH 1';
    renderGuide();
    // Granicus gives no end event: rotate after a 15-minute segment,
    // same as Blueback TV proper. YouTube items advance on state 0.
    if (ch.kind === 'granicus') {
      rotationTimer = setTimeout(() => { rotationIdx++; playRotation(); }, 15 * 60 * 1000);
    }
  }

  function tune(n) {
    clearTimeout(rotationTimer);
    const ch = CHANNELS.find((c) => c.n === n);
    if (!ch) return;
    if (ch.kind === 'rotation') { rotationIdx = 0; playRotation(); return; }
    playChannel(ch);
  }
  function stepChannel(dir) {
    const idx = current ? CHANNELS.findIndex((c) => c.n === current.n) : 1;
    const next = CHANNELS[((idx + dir) % CHANNELS.length + CHANNELS.length) % CHANNELS.length];
    tune(next.n);
  }

  // YouTube player state: 0 = ended -> advance Main rotation.
  window.addEventListener('message', (ev) => {
    if (!/youtube-nocookie\.com$/.test(new URL(ev.origin).hostname)) return;
    let data;
    try { data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
    if (data && data.event === 'onStateChange' && data.info === 0 &&
        current && current.n === 1) {
      rotationIdx++;
      playRotation();
    }
    if (data && data.event === 'onStateChange') {
      playing = data.info === 1;
      $('tvPlayBtn').textContent = playing ? 'Pause' : 'Play';
    }
  });

  $('tvPlayBtn').addEventListener('click', () => {
    if (!current || current.kind === 'pending') return;
    if (playing) { ytCmd('pauseVideo'); playing = false; $('tvPlayBtn').textContent = 'Play'; }
    else { ytCmd('playVideo'); playing = true; $('tvPlayBtn').textContent = 'Pause'; }
  });
  $('tvChUp').addEventListener('click', () => stepChannel(1));
  $('tvChDown').addEventListener('click', () => stepChannel(-1));
  $('tvBackBtn').addEventListener('click', () => ytCmd('seekBy', [-10, true]));
  $('tvFwdBtn').addEventListener('click', () => ytCmd('seekBy', [10, true]));
  $('tvLiveBtn').addEventListener('click', () => {
    // Jump to the live edge; on non-live items this seeks to the end
    // of the buffered range, which the player clamps.
    ytCmd('seekTo', [Number.MAX_SAFE_INTEGER / 1000, true]);
    ytCmd('playVideo');
  });
  function syncRoom(){
    if (!inLounge() || !BBAudio.enabled) applySound();
  }
  window.addEventListener('blueback-room',syncRoom);
  window.addEventListener('blueback-sound',syncRoom);
  document.addEventListener('visibilitychange',syncRoom);
  $('tvSoundBtn').addEventListener('click', enableSound);
  $('tvMuteBtn').addEventListener('click', () => {
    if (soundOn) { soundOn = false; applySound(); }
    else enableSound();
  });
  $('tvVol').addEventListener('input', () => {
    const v = parseInt($('tvVol').value, 10);
    if(v===0){soundOn=false;applySound();return}
    if(!BBAudio.enabled)BBAudio.set(true);
    soundOn = true;
    applySound();
  });
  $('tvGuideBtn').addEventListener('click', () => {
    const guide = $('tvGuide');
    guide.hidden = !guide.hidden;
    $('tvGuideBtn').setAttribute('aria-expanded', String(!guide.hidden));
    if (!guide.hidden) renderGuide();
  });
  $('tvFullBtn').addEventListener('click', () => {
    const stage = $('tvStage');
    if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    else if (stage.webkitRequestFullscreen) stage.webkitRequestFullscreen();
    else if (frame.webkitEnterFullscreen) frame.webkitEnterFullscreen();
  });

  // Channel 2 by default, playing without stopping (muted until tap).
  tune(2);
})();
