/**
 * Truth Ave Relay — car radio. A few cruising cars ride by bumping music from YouTube links:
 * one hidden youtube-nocookie player whose volume follows the nearest radio car
 * (loud as it rolls up, fading as it passes). Links come from DEFAULT_CAR_RADIO (set by
 * Howard) plus any the player pastes in the pause menu. No link, no music — nothing is guessed.
 */
import * as THREE from './three.module.js';
import { STORE } from './bb-store.js';
// Set by Howard (Dec 2026): KC rap for the cruising cars — Fat Tone, Rich The Factor, Tech N9ne, The Popper.
export const DEFAULT_CAR_RADIO = [
  // Fat Tone
  'https://youtu.be/gY9wKHUYWgU', 'https://www.youtube.com/watch?v=2VCStoUxBQQ', 'https://www.youtube.com/watch?v=Hh89lPLugOk', 'https://www.youtube.com/watch?v=qSOZeONkTw0',
  // Tech N9ne
  'https://www.youtube.com/watch?v=UL0kGnOzd_4', 'https://www.youtube.com/watch?v=WAyQE1unp7E', 'https://www.youtube.com/watch?v=79Gqv7FQVaE',
  // The Popper
  'https://www.youtube.com/watch?v=U24Nqbh86jo', 'https://www.youtube.com/watch?v=EfGOJcLFbyk',
  // Rich The Factor
  'https://www.youtube.com/watch?v=9leLs9ZzsrA', 'https://www.youtube.com/watch?v=xIGX62qrXFk', 'https://www.youtube.com/watch?v=lVdqOmo5jPg',
  // Amy Winehouse (added by Howard, Dec 2026) — Back To Black, Rehab
  'https://www.youtube.com/watch?v=TJAfLE39ZZ8', 'https://www.youtube.com/watch?v=KUmZp8pR1uc',
  // Playlists / Mixes: Tech N9ne 5816 Forest, Rich The Factor, and the two artist Mixes
  'https://www.youtube.com/playlist?list=PLeKoILF7azzDxEoY_P33Q9MkdFUZtq1XZ',
  'https://m.youtube.com/playlist?list=PLuJocgg9WiJHRsqlQtB3xNmL6bc-ZopFg',
  'https://youtube.com/playlist?list=RDEMcmqCHy0z18MfDQPGnmOuaw',
  'https://youtube.com/playlist?list=RDEMskUiRx_t72QG6T-Xul_KWg',
];
const ID = /^[A-Za-z0-9_-]{11}$/;
const LIST = /^[A-Za-z0-9_-]{10,64}$/;

/** Playlist / Mix id from a YouTube link (…?list=…), or null. */
export function youtubeList(link) {
  try {
    const u = new URL(String(link).trim());
    if (!/(^|\.)youtube\.com$|(^|\.)youtube-nocookie\.com$|^youtu\.be$/.test(u.hostname)) return null;
    const l = u.searchParams.get('list');
    return l && LIST.test(l) ? l : null;
  } catch { return null; }
}

export function youtubeId(link) {
  try {
    const u = new URL(String(link).trim());
    if (!/(^|\.)youtube\.com$|(^|\.)youtube-nocookie\.com$|^youtu\.be$/.test(u.hostname)) return null;
    let id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v');
    if (!id) { const m = u.pathname.match(/\/(embed|shorts|live)\/([^/?#]+)/); id = m && m[2]; }
    return id && ID.test(id) ? id : null;
  } catch { return null; }
}

const YT = 'https://www.youtube-nocookie.com';

/**
 * Music that always plays (no YouTube involved): the runner's own MP3/WAV files, or a built-in
 * KC beat (procedural 808 + hats). Runs on the game's AudioContext, which the START click unlocks,
 * so it works on iPhone/iPad too. Volume follows the radio car's distance.
 */
export class LocalDeck {
  constructor(audio) { this.audio = audio; this.buffers = []; this.names = []; this.idx = 0; this.src = null; this.gain = null; this.beatTimer = 0; this.playing = false; }
  get ctx() { return this.audio && this.audio.ctx; }
  _gain() {
    if (!this.gain && this.ctx) { this.gain = this.ctx.createGain(); this.gain.gain.value = 0; this.gain.connect(this.audio.master || this.ctx.destination); }
    return this.gain;
  }
  /** Decode local files (never uploaded anywhere). Returns how many loaded. */
  async loadFiles(files) {
    if (!this.ctx) return 0;
    const out = [];
    for (const f of [...files].slice(0, 20)) {
      try { out.push({ buf: await this.ctx.decodeAudioData(await f.arrayBuffer()), name: f.name.replace(/\.[a-z0-9]+$/i, '') }); } catch { /* not audio */ }
    }
    if (out.length) { this.stop(); this.buffers = out.map((o) => o.buf); this.names = out.map((o) => o.name); this.idx = 0; }
    return out.length;
  }
  get hasFiles() { return this.buffers.length > 0; }
  start(beatOnly = false) {
    if (this.playing || !this.ctx) return; const g = this._gain(); this.playing = true;
    if (this.buffers.length && !beatOnly) {
      const play = () => {
        if (!this.playing) return;
        const s = this.ctx.createBufferSource(); s.buffer = this.buffers[this.idx % this.buffers.length]; this.nowPlaying = this.names[this.idx % this.names.length]; this.idx++;
        s.connect(g); s.onended = () => { if (this.src === s) play(); }; s.start(); this.src = s;
      };
      play();
    } else {
      // built-in KC beat: dark E1 808 progression + hats + snare, ~125 BPM half-time
      this.nowPlaying = 'KC beat'; let step = 0; const bass = [41.2, 41.2, 49.0, 41.2, 55.0, 51.9, 41.2, 36.7];
      this.beatTimer = setInterval(() => {
        const c = this.ctx, t = c.currentTime, o = c.createOscillator(), k = c.createGain(), f = bass[step % bass.length];
        o.type = 'triangle'; o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
        k.gain.setValueAtTime(0.5, t); k.gain.exponentialRampToValueAtTime(0.001, t + 0.34); o.connect(k); k.connect(g); o.start(t); o.stop(t + 0.35);
        if (step % 2) { const h = c.createOscillator(), hg = c.createGain(); h.type = 'square'; h.frequency.value = 6200; hg.gain.setValueAtTime(0.06, t); hg.gain.exponentialRampToValueAtTime(0.001, t + 0.04); h.connect(hg); hg.connect(g); h.start(t); h.stop(t + 0.045); }
        if (step % 8 === 4) { const n = c.createBufferSource(), b = c.createBuffer(1, Math.floor(c.sampleRate * 0.12), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); n.buffer = b; const sg = c.createGain(); sg.gain.value = 0.25; n.connect(sg); sg.connect(g); n.start(t); }
        step++;
      }, 240);
    }
  }
  stop() {
    this.playing = false; clearInterval(this.beatTimer); this.beatTimer = 0;
    if (this.src) { const s = this.src; this.src = null; try { s.stop(); } catch { /* ended */ } }
    if (this.gain) this.gain.gain.value = 0;
  }
  setVolume(v01) { const g = this._gain(); if (g) g.gain.setTargetAtTime(v01 * 0.9, this.ctx.currentTime, 0.08); }
}

/**
 * One persistent YouTube player (official iframe postMessage protocol):
 *  - warmUp() is called from the START click, so the browser counts it as user-started playback
 *  - commands wait for the player's onReady handshake (they used to be dropped)
 *  - each radio car that rolls up loads the next source; volume follows distance
 *  - if the browser still blocks sound (iPhone / iPad), the player card stays visible with "TAP ▶"
 *    so one tap on the YouTube player turns the radio on for the rest of the session
 */
export class CarRadio {
  /** source: 'auto' (YouTube, falling back to your files / the KC beat when YouTube can't play), 'files', 'beat' */
  constructor(host, audio = null) {
    this.deck = new LocalDeck(audio); this.source = 'auto'; this.failed = new Set(); this.fellBack = false;
    this.host = host; this.frame = null; this.ready = false; this.queue = []; this.ids = []; this.lists = []; this.sources = [];
    this.turn = 0; this.vol = -1; this.on = true; this.near = false; this.ytState = -1; this.blocked = false; this.nearFor = 0;
    this.onMsg = (e) => {
      if (!this.frame || e.source !== this.frame.contentWindow || !/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (!d || !d.event) return;
      if (d.event === 'onReady' || (d.event === 'infoDelivery' && !this.ready)) { this.ready = true; clearInterval(this.hello); const q = this.queue; this.queue = []; q.forEach(([f, a]) => this.cmd(f, a)); }
      if (d.event === 'onStateChange') this.ytState = d.info;
      if (d.event === 'onError') { // 100/101/150: removed or label-blocked; 152/153: embed configuration → skip it, then fall back
        this.failed.add(this.cur); this.ytErrors = (this.ytErrors || 0) + 1; this.lastError = d.info;
        if (d.info === 153 || d.info === 152) { for (const c of this.sources) this.failed.add(c.list || 'videos'); } // every video would fail the same way
        const keys = new Set(this.sources.map((c) => c.list || 'videos')).size;
        if (this.near && this.failed.size < keys) this.next(true);
        else if (this.failed.size >= keys) { this.fellBack = true; this.blocked = false; }
      }
      if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') this.ytState = d.info.playerState;
      if (d.event === 'infoDelivery' && d.info && d.info.videoData && typeof d.info.videoData.title === 'string' && d.info.videoData.title) this.title = d.info.videoData.title.slice(0, 80);
      if (this.ytState === 1) this.blocked = false;
    };
    if (typeof window !== 'undefined') window.addEventListener('message', this.onMsg);
  }
  setLinks(links) {
    if (STORE) { this.source = this.deck.hasFiles ? 'files' : 'beat'; return 0; } // store edition: your own files or the built-in beat
    const ids = [...new Set(links.map(youtubeId).filter(Boolean))];
    const lists = [...new Set(links.filter((l) => !youtubeId(l)).map(youtubeList).filter(Boolean))];
    if (ids.join() === this.ids.join() && lists.join() === this.lists.join()) return ids.length + lists.length;
    this.ids = ids; this.lists = lists; this.turn = 0;
    // sources rotate one per car: the single tracks (shuffled start), then each playlist/Mix
    this.sources = (ids.length ? [{ videos: ids }] : []).concat(lists.map((list) => ({ list })));
    if (this.frame) this.next(false);
    return ids.length + lists.length;
  }
  /** Create the player inside a user gesture (START), muted, so later unmuting is allowed. */
  warmUp() {
    if (this.station88) return;
    if (this.frame || !this.sources.length || !this.host) return;
    const f = document.createElement('iframe');
    f.title = 'Car radio'; f.allow = 'autoplay; encrypted-media'; f.className = 'car-radio-frame';
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube error 153 = the player got no referrer
    const first = this.sources[0].videos ? this.sources[0].videos[0] : null;
    const common = `autoplay=1&mute=1&playsinline=1&enablejsapi=1&controls=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    f.src = first ? `${YT}/embed/${first}?${common}&loop=1&playlist=${this.sources[0].videos.join(',')}` : `${YT}/embed/videoseries?list=${this.sources[0].list}&${common}`;
    f.addEventListener('load', () => {
      clearInterval(this.hello);
      const say = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'car-radio', channel: 'widget' }), YT);
      say(); this.hello = setInterval(() => { if (this.ready) clearInterval(this.hello); else say(); }, 250);
    });
    this.host.append(f); this.frame = f; this.vol = -1;
    // a player that never says hello (error 153 before onReady, blocked frame, offline) → built-in deck
    clearTimeout(this.readyTimer); this.readyTimer = setTimeout(() => { if (!this.ready) { this.fellBack = true; this.blocked = false; this.ytErrors = (this.ytErrors || 0) + 1; } }, 10000);
    this.cmd('setVolume', [0]);
  }
  cmd(func, args = []) {
    if (!this.frame) return;
    if (!this.ready) { this.queue.push([func, args]); return; }
    this.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 'car-radio', channel: 'widget' }), YT);
  }
  /** Load the next source for the car that just rolled up. */
  next(play = true) {
    if (!this.sources.length) return;
    let src = null;
    for (let k = 0; k < this.sources.length; k++) { const c = this.sources[this.turn++ % this.sources.length]; const key = c.list || 'videos'; if (!this.failed.has(key)) { src = c; this.cur = key; break; } }
    if (!src) { this.fellBack = true; return; }
    if (src.list) this.cmd(play ? 'loadPlaylist' : 'cuePlaylist', [{ list: src.list, listType: 'playlist', index: 0 }]);
    else { const k = Math.floor(Math.random() * src.videos.length); this.cmd(play ? 'loadPlaylist' : 'cuePlaylist', [src.videos, k]); this.cmd('setLoop', [true]); }
  }
  stop() { if (this.frame) { this.cmd('pauseVideo'); } }
  /** Sexchun 8 Radio, when it's on, is every car's station; this radio goes quiet so the two never play at once. */
  get station88() { return !!globalThis.BBStation?.on; }
  hush() { if (this.deck.playing) this.deck.stop(); if (this.frame && this.vol !== 0) { this.cmd('pauseVideo'); this.vol = 0; } this.near = false; this.blocked = false; }
  /** distance to the nearest radio car (Infinity if none); muted = game sound off or paused */
  /** Music without YouTube: your files, else the KC beat. */
  get local() { return this.source !== 'auto' || this.fellBack || !this.sources.length; }
  update(dt, dist, muted) {
    if (this.station88) return this.hush();
    const audible0 = this.on && Number.isFinite(dist) && dist < 95 && !muted;
    // Local deck plays when you chose files/beat, when YouTube refused every source, or while YouTube still isn't playing for a car that's right here
    const useDeck = audible0 && (this.local || (this.near && this.nearFor > 3 && this.ytState !== 1));
    if (useDeck) { this.deck.start(this.source === 'beat'); this.deck.setVolume(Math.pow(1 - dist / 95, 1.6)); }
    else if (this.deck.playing) this.deck.stop();
    if (this.local) { if (this.frame && this.vol !== 0) { this.cmd('pauseVideo'); this.vol = 0; } this.blocked = false; return; }
    if (!this.on || !this.sources.length) { if (this.frame && this.vol !== 0) { this.cmd('pauseVideo'); this.vol = 0; } this.near = false; return; }
    if (!this.frame) this.warmUp();
    const audible = Number.isFinite(dist) && dist < 95 && !muted;
    if (audible && !this.near) { this.near = true; this.nearFor = 0; this.next(true); this.cmd('unMute'); this.cmd('playVideo'); }
    if (!audible && this.near) { this.near = false; this.cmd('pauseVideo'); }
    const v = audible ? Math.max(8, Math.round(100 * Math.pow(1 - dist / 95, 1.6))) : 0;
    if (audible) {
      this.nearFor += dt;
      if (Math.abs(v - this.vol) >= 3) { this.vol = v; this.cmd('unMute'); this.cmd('setVolume', [v]); }
      // browser refused to start sound (iPhone/iPad or strict autoplay): ask for one tap on the player
      if (this.nearFor > 2.5 && this.ytState !== 1) this.blocked = true;
    } else this.vol = 0;
  }
  /* ---------- In-car radio (InCarYouTubeRadio spec): stations, tuning static, SSV, head-unit display ---------- */
  stations() {
    const yt = this.sources.map((src, i) => ({ kind: 'yt', i, freq: `${(98.7 + i * 2.4).toFixed(1)} FM`, name: src.list ? (src.list.startsWith('RD') ? 'KC ARTIST MIX' : src.list.startsWith('PLuJ') ? 'RICH THE FACTOR' : src.list.startsWith('PLeK') ? 'TECH N9NE · 5816 FOREST' : 'KC PLAYLIST') : 'KC STREET CLASSICS' }));
    return yt.concat([{ kind: 'files', freq: '89.9 AM', name: 'MY MP3s' }, { kind: 'beat', freq: '106.9 FM', name: 'KC BEAT (BUILT-IN)' }]);
  }
  _static() {
    const c = this.deck.ctx; if (!c) return;
    const len = Math.floor(c.sampleRate * 0.18), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 2.2; g.gain.value = 0.16;
    s.connect(f); f.connect(g); g.connect(this.deck.audio.master || c.destination); s.start();
  }
  /** Get in a car: the radio plays in the cabin; a head unit shows on the rear deck (chase cam). */
  enterCar(carRoot) {
    this.incar = true; this.power = this.on; this.station = this.station || 0; this.title = ''; this.nearFor = 0;
    if (typeof document === 'undefined' || !carRoot) return;
    if (!this.oled) {
      const c = document.createElement('canvas'); c.width = 768; c.height = 192; this.oledCtx = c.getContext('2d');
      this.oledTex = new THREE.CanvasTexture(c); this.oledTex.colorSpace = THREE.SRGBColorSpace; this.oledW = c.width; this.oledH = c.height;
      this.oled = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.28), new THREE.MeshBasicMaterial({ map: this.oledTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      this.oled.position.set(0, 1.02, -1.75); this.oled.rotation.set(-0.12, Math.PI, 0);
    }
    carRoot.add(this.oled); this.oledT = 0;
  }
  _drawOLED(t) {
    const x = this.oledCtx, w = this.oledW, h = this.oledH, hu = this.headUnit(); if (!x || !hu) return;
    x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(6,10,18,0.78)'; x.strokeStyle = 'rgba(0,216,255,0.55)'; x.lineWidth = 3;
    x.beginPath(); x.roundRect ? x.roundRect(6, 6, w - 12, h - 12, 16) : x.rect(6, 6, w - 12, h - 12); x.fill(); x.stroke();
    x.fillStyle = hu.on ? '#ff2a00' : '#445060'; x.fillRect(24, 24, 155, 44);
    x.fillStyle = '#fff'; x.font = 'bold 26px monospace'; x.textAlign = 'center'; x.fillText(hu.freq, 101, 54);
    x.textAlign = 'left'; x.fillStyle = '#00e5ff'; x.font = 'bold 24px monospace'; x.fillText(hu.name.slice(0, 30), 198, 54);
    x.fillStyle = '#fff'; x.font = 'bold 26px monospace'; x.fillText(hu.now.slice(0, 34), 24, 114);
    x.fillStyle = 'rgba(180,220,255,0.65)'; x.font = '18px monospace'; x.fillText('[R] POWER   [ / ] TUNE   [M] MUTE', 24, 160);
    for (let b = 0; b < 14; b++) { const a = hu.on ? 0.25 + 0.75 * Math.abs(Math.sin(t * (7 + b * 1.3) + b)) : 0.08; x.fillStyle = b > 10 ? '#ff2a00' : '#00d8ff'; x.fillRect(w - 220 + b * 14, 145 - 95 * a, 9, 95 * a); }
    this.oledTex.needsUpdate = true;
  }
  exitCar() { this.incar = false; this.artist = null; this.forcedLocal = null; if (this.oled && this.oled.parent) this.oled.parent.remove(this.oled); this.deck.stop(); if (this.frame) { this.cmd('pauseVideo'); this.vol = 0; } this.near = false; }
  /** Ezmerelda's pick: play one artist's songs in the cabin (her choice for where you are). */
  playArtist(name, ids) {
    if (this.station88) return false;
    if (!ids || !ids.length) return false;
    if (!this.frame) this.warmUp(); if (!this.frame) return false;
    this.power = true; this.artist = name; this.forcedLocal = null; this.fellBack = false; this.deck.stop(); this.title = '';
    this.cmd('loadPlaylist', [ids, Math.floor(Math.random() * ids.length)]); this.cmd('setLoop', [true]); this.cmd('unMute'); this.cmd('playVideo'); this.nearFor = 0;
    return true;
  }
  tune(delta) {
    if (this.station88) { this._static(); return; } // it's on every station
    this.artist = null;
    const list = this.stations(); if (!list.length) return;
    this.station = ((this.station || 0) + delta + list.length) % list.length; this.power = true; this.title = '';
    this._static(); this._apply();
  }
  togglePower() { if (this.station88) { globalThis.BBStation.power(false); this.power = false; return; } if (globalThis.BBStation && !this.power) { globalThis.BBStation.power(true); this.power = true; return; } this.power = !this.power; this.artist = null; if (this.power) { this._static(); this._apply(); } else { this.deck.stop(); this.cmd('pauseVideo'); } }
  _apply() {
    const st = this.stations()[this.station]; if (!st) return;
    this.deck.stop();
    if (st.kind === 'yt') { this.forcedLocal = null; if (!this.frame) this.warmUp(); this.turn = st.i; this.failed.delete(this.sources[st.i].list || 'videos'); this.fellBack = false; this.next(true); this.cmd('unMute'); this.cmd('playVideo'); this.nearFor = 0; }
    else { this.forcedLocal = st.kind; if (this.frame) this.cmd('pauseVideo'); }
  }
  /** Cabin audio while driving: speed-sensitive volume (+38% at 50 m/s), exterior chase-cam muffling. */
  updateInCar(dt, speed, muted) {
    this.oledT = (this.oledT || 0) - dt; this.oledClock = (this.oledClock || 0) + dt;
    if (this.oled && this.oledT <= 0) { this.oledT = 0.12; this._drawOLED(this.oledClock); }
    if (this.station88) return this.hush();
    const st = this.stations()[this.station || 0];
    if (!this.power || muted || !st) { this.deck.stop(); if (this.frame && this.vol !== 0) { this.cmd('setVolume', [0]); this.vol = 0; } return; }
    const v = Math.min(100, Math.round(62 * (1 + Math.min(1, speed / 50) * 0.38) * 0.85));
    const local = this.forcedLocal || (st.kind === 'yt' && (this.fellBack || (this.nearFor > 3 && this.ytState !== 1)));
    this.nearFor = (this.nearFor || 0) + dt;
    if (local) {
      this.deck.start(this.forcedLocal === 'beat' || (!this.deck.hasFiles && this.forcedLocal !== 'files')); this.deck.setVolume(v / 100);
      if (this.frame && this.vol !== 0 && this.forcedLocal) { this.cmd('pauseVideo'); this.vol = 0; }
    } else {
      this.deck.stop();
      if (Math.abs(v - this.vol) >= 3) { this.vol = v; this.cmd('unMute'); this.cmd('setVolume', [v]); }
    }
  }
  /** Head-unit text for the HUD: frequency, station, now playing. */
  headUnit() {
    if (this.station88) return { freq: '88.8 FM', name: 'SEXCHUN 8 · MANDINGO WAVE', now: globalThis.BBStation.label, on: true };
    const st = this.stations()[this.station || 0]; if (!st) return null;
    const local = this.forcedLocal || (st.kind === 'yt' && this.fellBack);
    const now = !this.power ? 'RADIO OFF — [R] POWER' : local ? (this.forcedLocal === 'files' && !this.deck.hasFiles ? 'NO FILES — LOAD MP3s IN THE PAUSE MENU' : (this.deck.nowPlaying || 'KC BEAT')) : (this.ytState === 1 ? (this.title || 'NOW PLAYING') : this.fellBack ? 'YOUTUBE BLOCKED — KC BEAT' : 'TUNING…');
    return { freq: st.freq, name: this.artist && !local ? `EZ PICK · ${this.artist}`.toUpperCase() : st.name, now: now.toUpperCase(), on: !!this.power };
  }
  /** Card visible while music plays, or while a tap is needed. */
  get visible() { return !!this.frame && !this.local && this.on && (this.near || this.blocked) && (this.vol > 4 || this.blocked); }
  get status() {
    if (!this.on) return 'off';
    if (this.source === 'files') return this.deck.hasFiles ? `your files (${this.deck.buffers.length})` : 'no files loaded yet';
    if (this.source === 'beat') return 'built-in KC beat';
    if (this.fellBack) return `YouTube won't play these links outside YouTube — playing ${this.deck.hasFiles ? 'your files' : 'the built-in KC beat'}`;
    return 'YouTube links';
  }
}
