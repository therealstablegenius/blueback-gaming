/**
 * THE SANKOFA AMPHITHEATER — the live stage across the plaza from the Sanctum.
 * Polished obsidian deck, sweeping brushed-brass arches and trusses, gold circuit
 * borders, three curved obsidian-framed LED screens on brass gimbals that swing
 * into a new formation on every track change, and vacuum-tube light pillars that
 * pulse with the low end.
 *
 * Stage player (dual path):
 *   A. Direct MP4 / WebM / HLS: a <video> drawn onto the curved screens with
 *      THREE.VideoTexture; its audio runs through Web Audio (analyser, spatial
 *      panner, low-pass near the Sanctum, fountain stem filters).
 *   B. YouTube: a youtube-nocookie iframe laid over the centre screen with
 *      CSS3DRenderer. The iframe's sound cannot be analysed, so the beat engine
 *      drives the world from the track's BPM and energy tag, locked to the
 *      player's currentTime; volume follows the visitor's distance.
 */
import * as THREE from './three.module.js';
import { decoLabel, AMPH } from './kc-world.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const GOLD = new THREE.Color(1.0, 0.7, 0.24), AMBER = new THREE.Color(1.0, 0.55, 0.18), CYAN = new THREE.Color(.08, .95, .78);
const glow = (c, k) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), toneMapped: false });
const brass = () => new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 1, roughness: .32 });
const obsidian = () => new THREE.MeshStandardMaterial({ color: 0x060509, metalness: .85, roughness: .14 });

export function youTubeId(url) {
  try {
    const u = new URL(url);
    if (/(^|\.)youtu\.be$/.test(u.hostname)) return u.pathname.slice(1).split('/')[0] || null;
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) {
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      const m = u.pathname.match(/\/(embed|shorts|live)\/([\w-]{6,})/); return m ? m[2] : null;
    }
  } catch { /* not a URL */ }
  return null;
}
// A YouTube channel's live stream: /channel/ID/live or /embed/live_stream?channel=ID.
export function youTubeLiveChannel(url) {
  try {
    const u = new URL(url);
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) return null;
    const m = u.pathname.match(/^\/channel\/(UC[\w-]{20,})\/live\/?$/); if (m) return m[1];
    if (/\/embed\/live_stream/.test(u.pathname) && /^UC[\w-]{20,}$/.test(u.searchParams.get('channel') || '')) return u.searchParams.get('channel');
  } catch { /* not a URL */ }
  return null;
}
// Kansas City's Granicus meeting player (already allowed for the TV Lounge).
export function granicusUrl(url) { try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'kansascity.granicus.com' ? u.toString() : null; } catch { return null; } }
export function mediaKind(url) {
  if (!url) return 'none';
  if (youTubeLiveChannel(url) || youTubeId(url)) return 'youtube';
  if (granicusUrl(url)) return 'embed';
  if (/^blob:/.test(url)) return 'file';
  if (/\.m3u8(\?|#|$)/i.test(url)) return 'hls';
  if (/\.(mp4|webm|m4v|mov|ogv)(\?|#|$)/i.test(url)) return 'video';
  return 'unknown';
}

// Curved screen: a slice of a cylinder, uv 0..1 across the arc.
function curvedScreen(w, h, radius) {
  const arc = w / radius;
  const g = new THREE.CylinderGeometry(radius, radius, h, 40, 1, true, Math.PI - arc / 2, arc);
  g.scale(-1, 1, 1);                              // face inward (toward the audience)
  g.translate(0, 0, radius);                      // pivot at the screen's centre
  return g;
}

export function buildAmphitheater(parent, audio, { LOW, cssLayer }) {
  const root = new THREE.Group(); root.position.set(AMPH.x, 0, AMPH.z); root.rotation.y = Math.PI; parent.add(root); // face north
  // Deck and tiers (audience steps toward the plaza).
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 1.6, 64, 1, false, -Math.PI / 2, Math.PI), obsidian()); deck.position.set(0, .8, -4); root.add(deck);
  const deckEdge = new THREE.Mesh(new THREE.TorusGeometry(16.02, .07, 6, 96, Math.PI), glow(GOLD, 2.2)); deckEdge.rotation.x = -Math.PI / 2; deckEdge.rotation.z = 0; deckEdge.position.set(0, 1.62, -4); root.add(deckEdge);
  for (let i = 0; i < 4; i++) { const r = 19 + i * 3.2; const step = new THREE.Mesh(new THREE.RingGeometry(r - 2.8, r, 64, 1, -Math.PI * .02 + Math.PI, Math.PI * 1.04), obsidian());
    step.rotation.x = -Math.PI / 2; step.position.set(0, .06 + i * .02, -4); root.add(step);
    const line = new THREE.Mesh(new THREE.RingGeometry(r - .06, r, 64, 1, Math.PI, Math.PI), glow(GOLD, 1.3)); line.rotation.x = -Math.PI / 2; line.position.set(0, .09 + i * .02, -4); root.add(line); }
  // Sweeping brass arches + trusses.
  const archMat = brass();
  for (let i = 0; i < 3; i++) {
    const r = 15 - i * 2.4;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(r, .32 - i * .06, 10, 80, Math.PI), archMat); arch.position.set(0, 1.6, -4 - i * 2.2); root.add(arch);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(r, .05, 6, 80, Math.PI), glow(GOLD, 1.8)); seam.position.set(0, 1.6, -4 - i * 2.2 + .33); root.add(seam);
  }
  for (const x of [-11, 11]) {
    const truss = new THREE.Group(); truss.position.set(x, 1.6, -6); root.add(truss);
    for (const dx of [-.4, .4]) for (const dz of [-.4, .4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 13, 6), archMat); p.position.set(dx, 6.5, dz); truss.add(p); }
    for (let y = .5; y < 13; y += 1.1) { const b = new THREE.Mesh(new THREE.BoxGeometry(.9, .05, .05), archMat); b.position.y = y; b.rotation.z = (y * 2 % 2 ? .7 : -.7); truss.add(b); }
  }
  const header = new THREE.Mesh(new THREE.BoxGeometry(23, .5, .9), archMat); header.position.set(0, 14.8, -6); root.add(header);
  const title = decoLabel('SANKOFA AMPHITHEATER', { size: 60, scale: .7, sub: 'GO BACK AND FETCH IT' }); title.position.set(0, 16.6, -6); root.add(title);

  // Vacuum-tube light pillars.
  const pillars = [];
  const N = LOW ? 8 : 12;
  for (let i = 0; i < N; i++) {
    const a = Math.PI + (i + .5) / N * Math.PI, r = 20.5;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 4); root.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.7, .85, .8, 16), archMat); base.position.y = .4; g.add(base);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 6.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x0f1c1c, transparent: true, opacity: .25, metalness: .3, roughness: .05, depthWrite: false })); glass.position.y = 4.05; g.add(glass);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f1c1c, transparent: true, opacity: .3, depthWrite: false })); dome.position.y = 7.3; g.add(dome);
    const filMat = glow(AMBER, 1.6);
    const fil = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 5.8, 6), filMat); fil.position.y = 4.1; g.add(fil);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 4.6, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: .9, roughness: .4, side: THREE.DoubleSide })); plate.position.y = 4.1; g.add(plate);
    pillars.push({ g, filMat, plate });
  }

  // Three curved screens on brass gimbals (yoke = yaw, cradle = pitch).
  const screenGroup = new THREE.Group(); screenGroup.position.set(0, 9.4, -5); root.add(screenGroup);
  const idleCanvas = document.createElement('canvas'); idleCanvas.width = 512; idleCanvas.height = 288;
  const idleTex = new THREE.CanvasTexture(idleCanvas); idleTex.colorSpace = THREE.SRGBColorSpace;
  const screenMats = [];
  const gimbals = [];
  const W = 8.2, Hh = 4.6;
  for (let i = -1; i <= 1; i++) {
    const yoke = new THREE.Group(); yoke.position.set(i * 8.6, 0, Math.abs(i) * 1.6); screenGroup.add(yoke);
    const fork = new THREE.Mesh(new THREE.TorusGeometry(3.2, .1, 8, 32, Math.PI), archMat); fork.rotation.z = Math.PI; fork.position.y = .2; yoke.add(fork);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .5, 16), archMat); hub.position.y = 3.3; yoke.add(hub);
    const cradle = new THREE.Group(); yoke.add(cradle);
    const geo = curvedScreen(W, Hh, 12);
    const mat = new THREE.MeshBasicMaterial({ map: idleTex, toneMapped: false, side: THREE.DoubleSide }); mat.color.setScalar(1.15);
    const scr = new THREE.Mesh(geo, mat); cradle.add(scr);
    const frame = new THREE.Mesh(curvedScreen(W + .5, Hh + .5, 12.05), new THREE.MeshStandardMaterial({ color: 0x050407, metalness: .8, roughness: .2, side: THREE.DoubleSide })); frame.position.z = -.06; cradle.add(frame);
    const border = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(W + .3, Hh + .3)), new THREE.LineBasicMaterial({ color: GOLD.clone().multiplyScalar(2.2), toneMapped: false })); border.position.z = .05; cradle.add(border);
    for (const s of [-1, 1]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .6, 12), archMat); pin.rotation.z = Math.PI / 2; pin.position.set(s * (W / 2 + .5), 0, 0); cradle.add(pin); }
    screenMats.push(mat);
    gimbals.push({ yoke, cradle, i, yaw: 0, pitch: 0, ty: 0, tp: 0, scr });
  }
  const FORMATIONS = [
    [[.32, .02], [0, -.05], [-.32, .02]],     // arc toward the audience
    [[0, 0], [0, 0], [0, 0]],                 // flat wall
    [[-.25, .12], [0, -.12], [.25, .12]],     // splayed
    [[.55, -.1], [Math.PI * 2, 0], [-.55, -.1]], // centre spins a full turn
  ];
  let formation = 0, castTex = null;
  function setBroadcast(tex) {
    castTex = tex || null;
    if (!castTex) { screenMats[0].map = screenMats[2].map = screenMats[1].map; screenMats[0].needsUpdate = screenMats[2].needsUpdate = true; }
  }
  function pulse(k = 1) { gimbals.forEach((gm) => { gm.scr.scale.setScalar(1 + .06 * k); }); stageLight.intensity += 400 * k; }
  function nextFormation() {
    formation = (formation + 1) % FORMATIONS.length;
    gimbals.forEach((gm, k) => { gm.ty = FORMATIONS[formation][k][0] + (formation === 3 && k === 1 ? gm.yaw - gm.yaw % (Math.PI * 2) : 0); gm.tp = FORMATIONS[formation][k][1]; });
  }

  // Amber spotlight sweeps for vocal and guitar peaks.
  const spots = [];
  for (const x of [-9, 9]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 22, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa240, transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.geometry.translate(0, -11, 0); const pivot = new THREE.Group(); pivot.position.set(x, 14.4, -6); pivot.add(cone); root.add(pivot);
    spots.push({ pivot, cone, phase: x });
  }
  const stageLight = new THREE.PointLight(0xffb060, 120, 40, 1.4); stageLight.position.set(0, 10, 4); root.add(stageLight);

  /* ---------------- the player ---------------- */
  const video = document.createElement('video');
  video.playsInline = true; video.preload = 'auto'; video.crossOrigin = 'anonymous'; video.muted = false;
  const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
  const prefetch = document.createElement('video'); prefetch.preload = 'metadata'; prefetch.muted = true; prefetch.crossOrigin = 'anonymous';
  let hls = null, current = null, yt = null, ytReady = false, ytTime = 0, ytLastMsg = 0, cssObj = null, positional = null, stageFilter = null, stemFilter = null, stemMode = 'full';
  const listeners = { ended: [] };
  video.addEventListener('ended', () => listeners.ended.forEach((f) => f()));

  function drawIdle(t, track, note) {
    const g = idleCanvas.getContext('2d'), w = 512, h = 288;
    g.fillStyle = '#040306'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(255,${180 + k * 6},90,${.12 + .05 * Math.sin(t * 2 + k)})`; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h / 2, 20 + k * 16 + Math.sin(t + k) * 3, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#ffcf6e'; g.textAlign = 'center'; g.font = '700 30px "Futura","Avenir Next","Century Gothic",system-ui,sans-serif';
    g.fillText(track ? (track.artist || '').toUpperCase() : 'SANKOFA STAGE', w / 2, h / 2 - 8);
    g.font = '500 20px system-ui,sans-serif'; g.fillStyle = '#9fe8d8';
    g.fillText(track ? (track.title || '') : 'The queue is quiet', w / 2, h / 2 + 24);
    if (note) { g.font = '500 15px system-ui,sans-serif'; g.fillStyle = 'rgba(255,220,170,.8)'; g.fillText(note, w / 2, h - 22); }
    idleTex.needsUpdate = true;
  }
  drawIdle(0, null);

  function wireAudio() {
    // Positional audio at the stage; a low-pass that closes near the Sanctum; fountain stem filters.
    const ctx = audio.ensure();
    if (!positional) {
      const listener = parent.userData.listener;
      if (!listener) return false;
      positional = new THREE.PositionalAudio(listener);
      positional.setRefDistance(14); positional.setRolloffFactor(1.1); positional.setDistanceModel('inverse'); positional.setMaxDistance(260);
      stageFilter = ctx.createBiquadFilter(); stageFilter.type = 'lowpass'; stageFilter.frequency.value = 20000;
      stemFilter = ctx.createBiquadFilter(); stemFilter.type = 'allpass';
      positional.setFilters([stemFilter, stageFilter]);
      const anchor = new THREE.Object3D(); anchor.position.set(0, 9, -2); root.add(anchor); anchor.add(positional);
    }
    const src = audio.attachStageMedia(video);
    if (src && !positional.__connected) { positional.setNodeSource(src); positional.__connected = true; }
    return !!src;
  }

  function stopAll() {
    video.pause(); video.removeAttribute('src'); try { video.load(); } catch { /* ignore */ }
    if (hls) { hls.destroy(); hls = null; }
    if (yt) { yt.remove(); yt = null; ytReady = false; } if (cssObj) { cssObj.parent && cssObj.parent.remove(cssObj); cssObj = null; }
    audio.setBeat(null);
    screenMats.forEach((m) => { m.map = idleTex; m.needsUpdate = true; });
  }

  let soundOn = false;
  async function play(track, { at = 0, rotate = true } = {}) {
    stopAll(); current = track || null;
    if (!track) { drawIdle(0, null); return; }
    if (rotate) nextFormation();
    const kind = mediaKind(track.url);
    drawIdle(0, track, kind === 'none' ? 'Link needed — paste one in the admin queue' : 'Loading…');
    if (kind === 'youtube') return playYouTube(track, at);
    if (kind === 'embed') { const r = playYouTube(track, at, 'embed'); audio.beat.start = performance.now() / 1000 - (at || 0); return r; }
    if (kind === 'none' || kind === 'unknown') { audio.setBeat({ bpm: track.bpm, energy: track.energy }); audio.beat.playing = true; audio.beat.start = performance.now() / 1000 - at; return; }
    const startVideo = () => {
      video.currentTime = at || 0;
      screenMats.forEach((m) => { m.map = vtex; m.needsUpdate = true; });
      const p = video.play(); if (p) p.catch(() => drawIdle(0, track, 'Tap “Sound” to start the stage'));
    };
    wireAudio();
    if (kind === 'hls' && !video.canPlayType('application/vnd.apple.mpegurl')) {
      try {
        const mod = await import('./hls.js');
        const Hls = mod.default || mod.Hls;
        if (Hls && Hls.isSupported()) { hls = new Hls({ maxBufferLength: 20, enableWorker: false }); hls.loadSource(track.url); hls.attachMedia(video); hls.on(Hls.Events.MANIFEST_PARSED, startVideo); return; }
      } catch { /* fall through */ }
      drawIdle(0, track, 'This browser cannot play HLS here'); return;
    }
    video.src = track.url;
    video.addEventListener('error', function onErr() {
      video.removeEventListener('error', onErr);
      // No CORS on that host: try again without analysis (sound still plays, world uses the beat engine).
      if (video.crossOrigin) { video.crossOrigin = null; video.src = track.url; audio.setBeat({ bpm: track.bpm, energy: track.energy }); audio.beat.playing = true; audio.beat.start = performance.now() / 1000 - (at || 0); startVideo(); }
      else drawIdle(0, track, 'That video link would not load');
    }, { once: true });
    video.crossOrigin = 'anonymous';
    startVideo();
  }

  function playYouTube(track, at, kindOverride) {
    const live = youTubeLiveChannel(track.url), id = live ? null : youTubeId(track.url);
    const iframe = document.createElement('iframe');
    if (kindOverride === 'embed') { iframe.src = granicusUrl(track.url); }
    else iframe.src = (live ? `https://www.youtube-nocookie.com/embed/live_stream?channel=${encodeURIComponent(live)}&` : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?`) + `autoplay=1&mute=${soundOn ? 0 : 1}&playsinline=1&enablejsapi=1&rel=0&modestbranding=1&start=${Math.floor(at || 0)}&origin=${encodeURIComponent(location.origin)}`;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture'; iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.title = `${track.artist || ''} — ${track.title || ''}`;
    iframe.width = '960'; iframe.height = '540'; iframe.style.border = '0'; iframe.style.background = '#000';
    iframe.addEventListener('load', () => { ytReady = true; iframe.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'bbstage' }), 'https://www.youtube-nocookie.com'); });
    yt = iframe;
    audio.setBeat({ bpm: track.bpm, energy: track.energy }); audio.beat.playing = true; audio.beat.time = at || 0; ytTime = at || 0; ytLastMsg = performance.now();
    if (cssLayer) {
      const wrap = document.createElement('div'); wrap.className = 'ow-yt'; wrap.appendChild(iframe);
      cssObj = new cssLayer.CSS3DObject(wrap);
      cssObj.scale.setScalar((W - .2) / 960);
      cssLayer.scene.add(cssObj);
    }
    screenMats.forEach((m, k) => { m.map = idleTex; m.needsUpdate = true; });
    drawIdle(0, track, kindOverride === 'embed' ? 'City meeting on the centre screen' : (live ? 'LIVE on the centre screen' : 'Playing on the centre screen'));
  }
  // YouTube posts its state back; keep the beat engine locked to its clock.
  window.addEventListener('message', (ev) => {
    if (!yt || ev.source !== yt.contentWindow) return;
    if (!/^https:\/\/www\.youtube-nocookie\.com$/.test(ev.origin)) return;
    let d; try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch { return; }
    const info = d && d.info; if (!info) return;
    if (typeof info.currentTime === 'number') { ytTime = info.currentTime; ytLastMsg = performance.now(); }
    if (typeof info.playerState === 'number' && audio.beat) { audio.beat.playing = info.playerState === 1; if (info.playerState === 0) listeners.ended.forEach((f) => f()); }
  });
  function ytCommand(func, args = []) { if (yt && ytReady) yt.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com'); }

  function setStem(mode) {
    stemMode = mode; if (!stemFilter) wireAudio(); if (!stemFilter) return;
    const ctx = audio.ctx, t = ctx.currentTime;
    if (mode === 'rhythm') { stemFilter.type = 'lowpass'; stemFilter.frequency.setTargetAtTime(180, t, .1); stemFilter.Q.value = .9; }
    else if (mode === 'voice') { stemFilter.type = 'bandpass'; stemFilter.frequency.setTargetAtTime(1550, t, .1); stemFilter.Q.value = .75; }
    else { stemFilter.type = 'allpass'; }
  }

  let lastScreenRefresh = 0;
  function update(t, dt, cam, sig, { nearSanctum, insideHall }) {
    // Gimbals ease into the current formation.
    for (const gm of gimbals) {
      gm.yaw += (gm.ty - gm.yaw) * Math.min(1, dt * (reducedMotion ? 10 : 1.4));
      gm.pitch += (gm.tp - gm.pitch) * Math.min(1, dt * 1.4);
      gm.yoke.rotation.y = gm.yaw; gm.cradle.rotation.x = gm.pitch;
      if (gm.scr.scale.x !== 1) gm.scr.scale.setScalar(Math.max(1, 1 + (gm.scr.scale.x - 1) * Math.exp(-dt * 6)));
    }
    for (const p of pillars) p.filMat.color.copy(AMBER).multiplyScalar(.9 + sig.subBass * 4.5 + sig.kick * 1.5);
    const peak = Math.max(sig.midRange, sig.highTransient);
    spots.forEach((s, k) => {
      s.cone.material.opacity = .02 + peak * .16;
      if (!reducedMotion) { s.pivot.rotation.z = Math.sin(t * (.6 + peak * 2) + s.phase) * (.35 + peak * .5); s.pivot.rotation.x = .3 + Math.cos(t * .8 + k) * .2; }
    });
    stageLight.intensity = 80 + sig.level * 260;
    // Idle screens animate at ~12 fps when nothing streams to them.
    // Chess broadcast: the two side screens carry the live board; the centre keeps the stage feed.
    if (castTex && screenMats[0].map !== castTex) { screenMats[0].map = screenMats[2].map = castTex; screenMats[0].needsUpdate = screenMats[2].needsUpdate = true; }
    if (screenMats[1].map === idleTex && t - lastScreenRefresh > .08) { lastScreenRefresh = t; drawIdle(t, current, current && ['youtube', 'embed'].includes(mediaKind(current.url)) ? 'On the centre screen' : (current && !current.url ? 'Link needed — paste one in the admin queue' : '')); }
    // Spatial mix for Path A: louder near the stage, warm low-pass by the Sanctum or inside the hall.
    if (stageFilter && audio.ctx) {
      const f = insideHall ? 520 : (nearSanctum < 40 ? 420 + Math.pow(Math.max(0, nearSanctum - 6) / 34, 2) * 19000 : 20000);
      stageFilter.frequency.setTargetAtTime(Math.max(300, f), audio.ctx.currentTime, .15);
    }
    // Path B: distance-based volume via the YouTube command channel; keep the beat clock running.
    if (yt && audio.beat) {
      const camLocal = root.worldToLocal(cam.position.clone());
      const d = Math.hypot(camLocal.x, camLocal.z + 2);
      const vol = Math.round(Math.max(6, Math.min(100, 100 * 16 / Math.max(16, d))) * (insideHall ? .35 : 1));
      if (Math.abs(vol - (yt.__vol || 0)) > 3) { yt.__vol = vol; ytCommand('setVolume', [vol]); }
      if (audio.beat.playing) { audio.beat.time = audio.beat.start != null ? performance.now() / 1000 - audio.beat.start : ytTime + (performance.now() - ytLastMsg) / 1000; }
      if (cssObj) { const cr = gimbals[1].cradle; cr.updateWorldMatrix(true, false); cssObj.position.copy(cr.localToWorld(new THREE.Vector3(0, 0, .14))); cr.getWorldQuaternion(cssObj.quaternion); }
      // Hide the iframe when the screen is behind the camera or far away.
      if (cssObj) { const wp = gimbals[1].scr.getWorldPosition(new THREE.Vector3()); const v = wp.clone().sub(cam.position); const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); cssObj.element.style.display = (v.length() < 170 && v.dot(fwd) > 0) ? '' : 'none'; }
    } else if (audio.beat && audio.beat.playing && audio.beat.start != null) audio.beat.time = performance.now() / 1000 - audio.beat.start;
  }

  function prefetchNext(track) { const k = track && mediaKind(track.url); if (k === 'video') { prefetch.src = track.url; } }
  function onEnded(fn) { listeners.ended.push(fn); }
  function time() { return yt ? ytTime : video.currentTime || 0; }

  function resume(on) {
    soundOn = on;
    if (yt) { ytCommand(on ? 'unMute' : 'mute'); if (on) ytCommand('playVideo'); }
    else if (on && video.src && video.paused) { wireAudio(); video.play().catch(() => {}); }
  }
  const footprint = { x: AMPH.x, z: AMPH.z + 4, r: 17 };
  return { root, setBroadcast, pulse, play, resume, stop: stopAll, setStem, update, prefetchNext, onEnded, time, nextFormation, current: () => current, footprint, get stemMode() { return stemMode; } };
}
