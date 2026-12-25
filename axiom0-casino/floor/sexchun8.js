/**
 * MANDINGO WAVE RADIO · DJ SEXCHUN8 — one station on every game, day and night.
 * There is no stream and no server: the clock is the station. Every four minutes is a slot, and the slot number decides the song, the
 * order and what Sexchun 8 says, so everybody everywhere hears the same thing at the same moment. Songs are the official uploads in
 * bb-music.js, in YouTube's own player, in view. When a song ends early or its owner won't allow it here, an original beat made in the
 * browser (the wave) plays to the end of the slot. On or off is remembered on every game. Backslash switches it too.
 */
import { ARTISTS, FEATURED_ARTIST_LINKS } from './bb-music.js';
import { clips } from './sexchun8-lines.js';
export const SLOT = 240, INTRO = 13; // seconds
const KEY = 'bb-sexchun8-v1', YT = 'https://www.youtube-nocookie.com', HERE = new URL('./', import.meta.url).href;
const KC = ['techN9ne', 'rich', 'fatTone', 'popper', 'paseo', 'ronRon', 'janelle', 'krizz', 'cesCru', 'joeyCool', 'macLethal', 'kcYoungBoss'], ELSE = ['nelly', 'zeus', 'e40', 'boosie', 'ugk', 'tooShort', 'amy'];
/** The station roster is derived from the existing rotation, not a second playlist. */
export const STATION_ARTIST_NAMES = Object.freeze([...new Set([...KC, ...ELSE].map(k => ARTISTS[k === 'paseo' ? 'techN9ne' : k]?.name).filter(Boolean))]);
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffled = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const songs = (keys) => keys.flatMap((k) => (ARTISTS[k]?.ids || []).map((id) => ({ id, artist: k })));
const TOTAL = songs([...KC, ...ELSE]).length;
/** One trip through every song: home first, guests spread between, no artist twice running where it can be helped. */
export function rotation(n) {
  const r = rng(n * 7919 + 88), home = shuffled(songs(KC), r), away = shuffled(songs(ELSE), r), pool = [], step = home.length / Math.max(1, away.length); let h = 0;
  away.forEach((s, i) => { while (h < Math.round((i + 1) * step) && h < home.length) pool.push(home[h++]); pool.push(s); }); while (h < home.length) pool.push(home[h++]);
  const who = (s) => (s.artist === 'paseo' ? 'techN9ne' : s.artist), out = []; while (pool.length) { const last = out.at(-1), i = pool.findIndex((s) => !last || who(s) !== who(last)); out.push(pool.splice(Math.max(0, i), 1)[0]); } return out;
}
const HOUR = (t) => +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(t) % 24;
/** What's on at a moment. today: the /api/kc-today reading, or null. at: seconds into the slot. */
export function onAir(now = Date.now(), today = null) {
  const s = now / 1000, n = Math.floor(s / SLOT), at = s - n * SLOT, song = rotation(Math.floor(n / TOTAL))[n % TOTAL], h = HOUR(n * SLOT * 1000), r = rng(n * 104729 + 8), all = clips(), pick = (k) => { const a = Object.keys(all).filter((c) => c.startsWith(k + '-')); return a[Math.floor(r() * a.length)]; };
  const w = today?.weather, g = w?.ground?.kind, sky = !w?.ok ? null : g === 'ice' ? 'ice' : g === 'snow' || g === 'slush' ? 'snow' : w.kind === 'rain' || w.kind === 'storm' ? 'rain' : w.feels >= 95 ? 'hot' : w.feels <= 15 ? 'cold' : null;
  const first = n % 5 === 0 ? 'id' : n % 5 === 2 && sky ? sky : n % 5 === 3 ? (h < 5 || h >= 22 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : 'evening') : 'talk';
  return { n, at, song, name: ARTISTS[song.artist].name, say: [pick(first), `next-${song.artist}`].filter((c) => all[c]), left: SLOT - at, songAt: Math.max(0, at - INTRO) };
}

/* ---------- The wave: Sexchun 8's own beat, played from the same clock ---------- */
class Wave {
  constructor() { this.ctx = null; this.on = false; this.vol = 0.5; }
  start() { if (this.on) return; const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; if (!this.ctx) { const c = this.ctx = new A(), lim = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(lim); lim.connect(c.destination); const b = this.noise = c.createBuffer(1, c.sampleRate / 2, c.sampleRate), d = b.getChannelData(0), r = rng(8); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; } this.ctx.resume?.(); this.on = true; this.next = null; this.level(this.vol); this.timer = setInterval(() => this.fill(), 90); this.fill(); }
  stop(immediate = false) {
    if (immediate && this.out) {
      const now = this.ctx.currentTime;
      this.out.gain.cancelScheduledValues(now);
      this.out.gain.setValueAtTime(0, now);
    }
    if (!this.on) return;
    this.on = false;
    clearInterval(this.timer);
    if (!immediate) this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
  }
  level(v) { this.vol = v; if (this.on) this.out.gain.setTargetAtTime(v * 0.5, this.ctx.currentTime, 0.1); }
  fill() { // 86 beats a minute, sixteenths; the step number comes from the clock, so everyone is on the same one
    const c = this.ctx, dt = 60 / 86 / 4, off = Date.now() / 1000 - c.currentTime; let k = Math.max(this.next ?? 0, Math.ceil((c.currentTime + off + 0.04) / dt));
    for (; k * dt - off < c.currentTime + 0.35; k++) { const t = k * dt - off + (k % 2 ? dt * 0.16 : 0), s = k % 16, bar = Math.floor(k / 16) % 8, root = [43.65, 43.65, 51.91, 38.89, 43.65, 43.65, 58.27, 51.91][bar];
      if (s === 0 || s === 7 || s === 10 || (bar % 4 === 3 && s === 13)) this.tone(t, 118, 42, 0.26, 0.9); if (s === 4 || s === 12) { this.hiss(t, 0.16, 1500, 0.5); this.tone(t, 210, 150, 0.09, 0.3, 'triangle'); } if (s % 2 === 0) this.hiss(t, s % 8 === 6 ? 0.11 : 0.035, 7800, 0.13);
      if (s === 0 || s === 6 || s === 10) this.tone(t, root * 2, root * 2, 0.34, 0.42, 'sine'); if (s === 2 && bar % 2 === 0) for (const m of [1, 1.189, 1.498, 1.782]) this.tone(t, root * 8 * m, root * 8 * m, 1.1, 0.05, 'triangle'); }
    this.next = k;
  }
  tone(t, a, b, len, g, type = 'sine') { const c = this.ctx, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len * 0.5); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(e); e.connect(this.out); o.start(t); o.stop(t + len + 0.02); }
  hiss(t, len, hz, g) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = hz; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(e); e.connect(this.out); s.start(t); s.stop(t + len + 0.02); }
}

const DEFAULTS = { on: true, vol: 40 }, CORNERS = ['bl', 'tl', 'tr', 'br', 'mr'];
export class Station {
  constructor({ youtube = true, corner = 0 } = {}) {
    this.master = globalThis.BBAudio;
    this.youtube = youtube; this.allowArtistLinks = youtube; this.today = null; this.dead = new Set(); this.wave = new Wave(); this.voice = null; this.live = false; this.n = -1; this.yt = -1; this.held = 0; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* private window */ }
    this.set = { ...DEFAULTS, corners: {}, ...s }; this.page = location.pathname; this.corner = this.set.corners[this.page] ?? corner; this.set.on = this.set.on !== false; this.set.vol = Math.max(0, Math.min(100, +this.set.vol || 0)); this.build();
    addEventListener('message', (e) => this.heard(e)); addEventListener('keydown', (e) => { if (e.code === 'Backslash' && !e.repeat && !/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) this.power(!this.set.on); });
    const go = () => { if (this.allowed && !this.live) this.begin(); };
    if (this.master) {
      // Let the actual control click run before starting radio on the same gesture.
      for (const k of ['click', 'keyup']) addEventListener(k, go);
      addEventListener('blueback-sound', () => {
        if (this.master.enabled) return;
        this.live = false;
        this.rest(true);
        this.draw();
      });
    } else {
      // Sound starts inside the touch (browsers only allow it there), but the box waits for that touch's click to land, so
      // the radio never opens over the button the player just pressed.
      for (const k of ['pointerup', 'keyup', 'touchend']) addEventListener(k, (e) => { if (this.allowed && !this.live && e.type !== 'keyup') this.settle(); go(); }, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => { if (!this.live) return; if (document.hidden) this.rest(); else { this.n = -1; this.tick(); } }); setInterval(() => this.tick(), 500); this.duck(); this.draw();
    // Keep the box off the game's buttons (and, where it can, its read-outs and messages) as they come and go: see place().
    let queued = 0; const soon = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; this.place(); }); };
    // Explicit game dialogs can open/close without resizing or scrolling the document.
    const priorityDialogs = document.querySelectorAll('[data-radio-priority]');
    if (priorityDialogs.length && typeof MutationObserver === 'function') {
      const observer = new MutationObserver(soon);
      for (const dialog of priorityDialogs) observer.observe(dialog, { attributes: true, attributeFilter: ['class', 'hidden'] });
    }
    addEventListener('resize', soon); addEventListener('scroll', soon, { capture: true, passive: true }); setInterval(() => this.place(), 1500); if (typeof ResizeObserver === 'function' && this.box) new ResizeObserver(soon).observe(this.box); // it grew (the player arrived, a longer song title): find room straight away
  }
  /** Hold the box's look as it is until the click from the current touch has been delivered (or 800 ms, if none comes). */
  settle() {
    if (this.settling) return; this.settling = true; const end = () => { if (!this.settling) return; this.settling = false; this.draw(); };
    addEventListener('click', () => setTimeout(end, 0), { once: true }); setTimeout(end, 800);
  }
  get on() { return this.set.on; }
  get allowed() { return this.set.on && (!this.master || this.master.enabled); }
  /** What a car's dial should say. */
  get label() { const a = this.air; return a ? (this.talking ? 'SEXCHUN 8 ON THE MIC' : this.gap ? 'THE WAVE' : a.name.toUpperCase()) : 'STARTING'; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.set)); } catch { /* not saved */ } }
  power(on) { this.set.on = on; this.keep(); if (on) this.begin(); else { this.live = false; this.rest(); } this.draw(); }
  begin() { if (!this.allowed || this.live) return; this.live = true; this.n = -1; this.wave.start(); this.tick(); fetch('/api/kc-today').then((r) => (r.ok ? r.json() : null)).then((d) => { this.today = d; }).catch(() => {}); this.draw(); }
  rest(immediate = false) {
    this.wave.stop(immediate);
    if (immediate && this.frame) {
      // Discard delayed playback commands before an external player becomes ready.
      if (!this.ready) this.queue = [];
      this.cmd('mute');
    }
    this.cmd('pauseVideo');
    this.voice?.pause();
    this.voice = null;
    this.talking = false;
  }
  /** Another player with sound started on the page: step aside until it stops. */
  hold(on) { this.held = on ? 1 : 0; if (on) this.rest(); else this.n = -1; this.draw(); }
  tick() {
    if (!this.live || !this.allowed || this.held || document.hidden) return; const a = this.air = onAir(Date.now(), this.today);
    if (a.n !== this.n) { this.n = a.n; this.gap = false; this.begun = false; this.yt = -1; if (a.at < 3) this.speak(a.say); else if (a.at < INTRO) this.wave.start(); this.draw(); }
    if (!this.begun && a.at >= INTRO) { this.begun = true; this.asked = Date.now(); if (!this.youtube || this.dead.has(a.song.id)) this.fillGap(); else { this.frameUp(); this.cmd('loadVideoById', [{ videoId: a.song.id, startSeconds: Math.floor(a.songAt) }]); this.cmd('unMute'); this.cmd('playVideo'); } }
    if (this.begun && !this.gap && this.yt === 1) { this.wave.stop(); if (a.left < 3) this.level(a.left / 3); } if (this.begun && !this.gap && this.yt !== 1 && this.yt !== 3 && Date.now() - this.asked > 7000 && !this.stuck) { this.stuck = true; this.draw(); }
    if (this.gap || !this.begun) this.wave.start(); this.level(a.left < 3 && !this.gap ? a.left / 3 : 1);
  }
  fillGap(talk = false) { if (!this.live || !this.allowed || this.held) return; this.gap = true; this.stuck = false; this.cmd('stopVideo'); this.wave.start(); if (talk && this.air.left > 25) this.speak([`gap-${this.n % 2}`]); this.draw(); }
  level(k = 1) { const v = Math.round(this.set.vol * k * (this.talking ? 0.3 : 1) * (this.ducked ? 0.25 : 1)); if (v === this.was) return; this.was = v; this.cmd('setVolume', [v]); this.wave.level(v / 100); if (this.voice) this.voice.volume = Math.min(1, this.set.vol / 100 * 1.5); }
  speak(list) { const go = (i) => { if (i >= list.length || !this.live || !this.allowed || this.held) { this.talking = false; this.voice = null; this.level(); this.draw(); return; } const v = this.voice = new Audio(`${HERE}sexchun8-voice/${list[i]}.mp3`); v.dataset.station = '1'; v.volume = Math.min(1, this.set.vol / 100 * 1.5); this.talking = true; this.level(); this.words = clips()[list[i]]; this.draw(); v.onended = () => go(i + 1); v.onerror = () => go(i + 1); v.play().catch(() => go(list.length)); }; this.wave.start(); go(0); }
  /** The game's own recorded voices come first: turn down while one is talking. */
  duck() { const p = HTMLMediaElement.prototype, was = p.play, me = this; if (p.bbDuck) return; p.bbDuck = true; const busy = new Set(); p.play = function () { if (!this.dataset.station && !this.muted && !this.loop && /-voice\/|\/voice\//.test(this.currentSrc || this.src)) { busy.add(this); me.ducked = true; me.level(); const end = () => { busy.delete(this); if (!busy.size) { me.ducked = false; me.level(); } }; for (const k of ['ended', 'pause', 'error']) this.addEventListener(k, end, { once: true }); } return was.apply(this, arguments); }; }
  frameUp() {
    if (this.frame) return; const f = this.frame = document.createElement('iframe'); f.title = 'YouTube player: Mandingo Wave Radio'; f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.width = 200; f.height = 200; this.queue = []; this.ready = false;
    f.src = `${YT}/embed/${this.air.song.id}?autoplay=0&playsinline=1&enablejsapi=1&controls=1&rel=0&origin=${encodeURIComponent(location.origin)}`; const hi = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'sexchun8', channel: 'widget' }), YT);
    f.addEventListener('load', () => { clearInterval(this.hello); hi(); this.hello = setInterval(() => (this.ready ? clearInterval(this.hello) : hi()), 250); }); this.screen.append(f); setTimeout(() => { if (!this.ready) { this.youtube = false; if (this.live) this.fillGap(); } }, 12000);
  }
  cmd(func, args = []) { if (!this.frame) return; if (!this.ready) { if (func === 'loadVideoById') this.queue = []; this.queue.push([func, args]); return; } this.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 'sexchun8', channel: 'widget' }), YT); }
  heard(e) {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return; let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; } if (!d) return; const i = d.info, state = d.event === 'onStateChange' ? i : i?.playerState;
    if (e.source !== this.frame?.contentWindow) { if (i?.muted !== undefined) this.other = !i.muted && (i.volume ?? 100) > 0; if (state === 1 && this.other && !this.held && this.live) { this.holder = e.source; this.hold(true); } else if (this.held && e.source === this.holder && (state === 0 || state === 2 || i?.muted === true)) this.hold(false); return; }
    if (!this.ready && (d.event === 'onReady' || d.event === 'initialDelivery')) { this.ready = true; for (const [f, a] of this.queue.splice(0)) this.cmd(f, a); this.was = -1; this.level(); }
    if (d.event === 'onError') { if (i === 152 || i === 153) this.youtube = false; else if (this.air) this.dead.add(this.air.song.id); if (this.live && !this.gap) this.fillGap(); return; }
    if (typeof state === 'number' && state !== this.yt) { this.yt = state; if (state === 1) { this.stuck = false; if (!this.live || !this.allowed || this.held) this.cmd('pauseVideo'); else this.wave.stop(); } if (state === 0 && this.begun && !this.gap && this.live) this.fillGap(true); this.draw(); }
  }
  /**
   * Where the box sits. It keeps its corner (the page's, or the one the player picked with Move) and slides along that
   * corner's edges to the nearest spot over none of the game's buttons and as little of its read-outs and messages as it
   * can. Only the position changes: the video is never moved in the page, so a song keeps playing.
   */
  place() {
    const b = this.box; if (!b || document.hidden) return;
    // An opt-in game dialog owns its layout; release any radio-imposed inline styles.
    // This only changes placement, never station power, volume, media or the audio clock.
    if (document.querySelector('[data-radio-priority]:not(.hidden):not([hidden])')) { this.undock(); return; }
    if (this.settling || this.artistDialog?.open) return; const W = innerWidth, H = innerHeight, d = document.documentElement, scrolls = d.scrollHeight > H + 4;
    this.nodock ??= new WeakMap(); if (this.docked && this.redock(W, H, scrolls)) return;
    const x0 = b.offsetLeft, y0 = b.offsetTop, w = b.offsetWidth, h = b.offsetHeight, c = CORNERS[this.corner % 5], seen = this.scan(W, H, scrolls);
    const cost = (x, y) => this.cost(seen, x, y, w, h);
    const fit = (x, y) => x >= 4 && y >= 4 && x + w <= W - 4 && y + h <= H - 4, top = c === 'tl' || c === 'tr', left = c === 'tl' || c === 'bl', spots = [[x0, y0]];
    for (let i = 8; i < Math.max(W, H); i += 8) spots.push(...(c === 'mr' ? [[x0, y0 - i], [x0, y0 + i]] : [[x0, top ? y0 + i : y0 - i], [left ? x0 + i : x0 - i, y0]])); // nearest first: along the side, then along the top or bottom
    const hx = x0 + (this.dx || 0), hy = y0 + (this.dy || 0), here = fit(hx, hy) ? cost(hx, hy) : Infinity; if (!here) return; // clear where it is: stay put
    let best = null, bestV = Infinity; for (const [x, y] of spots) { if (x !== x0 || y !== y0) { if (!fit(x, y)) continue; } const v = cost(x, y); if (v < bestV) { best = [x, y]; bestV = v; if (!v) break; } }
    if (bestV >= 1000) for (let y = 4; y + h <= H - 4; y += 8) for (let x = 4; x + w <= W - 4; x += 8) { // no edge spot clear of every button: try anywhere, nearest the corner on a tie
      const v = cost(x, y) + Math.hypot(x - x0, y - y0) * 1e-3; if (v < bestV) { best = [x, y]; bestV = v; } }
    if (bestV >= 2 && b.classList.contains('tv') && W <= 500 && H > W) { const at = best || [hx, hy], P = this.panels([at[0], at[1], at[0] + w, at[1] + h]); const Q = P, now = performance.now(); if (P.some((p) => !(now - this.nodock.get(p) < 3000))) { // a panel that just failed is retried after 3 s (it may still have been opening) // dock only if the band, at its own edge or else the other one, covers less than the best spot does
      const own = /^t|mr/.test(c) ? 't' : 'b'; for (const side of [own, own === 't' ? 'b' : 't']) { this.dock(Q, side); const v = this.cost(this.scan(W, H, scrolls), b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight); if (v < bestV) return; this.undock(); }
      for (const p of Q) this.nodock.set(p, now); } }
    if (best && bestV < here) this.shift(best[0] - x0, best[1] - y0);
  }
  /** What the box should keep off, as [left, top, right, bottom, weight]: buttons 1000, read-outs 40, pictures 4, text 2. */
  scan(W, H, scrolls) {
    const b = this.box, m = 6, seen = [], clips = new Map();
    // What a scrolling or clipping ancestor hides is not on screen: [l, t, r, b] of what is left visible of e's content.
    const clip = (e) => { if (!e || e === document.body || e === document.documentElement) return [0, 0, W, H]; if (clips.has(e)) return clips.get(e);
      const c = clip(e.parentElement), st = getComputedStyle(e); let v = c;
      if (st.position === 'fixed') v = [0, 0, W, H]; // a fixed element escapes its ancestors' scroll
      if (st.overflowX !== 'visible' || st.overflowY !== 'visible') { const q = e.getBoundingClientRect(); v = [Math.max(v[0], q.left), Math.max(v[1], q.top), Math.min(v[2], q.right), Math.min(v[3], q.bottom)]; }
      clips.set(e, v); return v; };
    for (const e of document.body.getElementsByTagName('*')) {
      if (b.contains(e) || e.contains(b) || /^(SCRIPT|STYLE|LINK|META|SOURCE|TEMPLATE|NOSCRIPT|BR)$/.test(e.tagName)) continue;
      const q = e.getBoundingClientRect(), big = q.width * q.height > W * H * 0.3; if (q.width < 2 || q.height < 2 || q.right <= 0 || q.bottom <= 0 || q.left >= W || q.top >= H) continue;
      const t = e.tagName, k = e.disabled ? 2 : /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t) || /button|slider|switch|tab/.test(e.getAttribute('role') || '') || /(^|[\s_-])(stick|joy|joystick|dpad|pad|btn|touch-btn)([\s_-]|$)/i.test(typeof e.className === 'string' ? e.className : '') ? 1000 : scrolls ? 0 : /gauge|meter|fuel|depth|budget|speed|dial|compass|ammo|health|energy|oxygen|timer|clock|score|readout|rr-inst|computer/i.test(e.id + ' ' + (typeof e.className === 'string' ? e.className : '')) ? 40 : /^(CANVAS|SVG|PROGRESS|METER|VIDEO|IFRAME)$/i.test(t) ? 4 : [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ? 2 : 0;
      if (!k || (big && k === 1000) || (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue;
      const own = k !== 1000 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (big && !own) continue;
      if (own && (big || k === 2)) { // text counts where its lines are: a big story block counts, its empty margins and containers don't
        const r = document.createRange();
        for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { r.selectNodeContents(n); const c = clip(e); for (const l of r.getClientRects()) { const L = Math.max(l.left, c[0]), T = Math.max(l.top, c[1]), R = Math.min(l.right, c[2]), B = Math.min(l.bottom, c[3]); if (R - L >= 1 && B - T >= 1) seen.push([L - m, T - m, R + m, B + m, k]); } }
        continue;
      }
      if (k === 1000) { const p = document.elementsFromPoint(Math.min(W - 1, Math.max(0, (q.left + q.right) / 2)), Math.min(H - 1, Math.max(0, (q.top + q.bottom) / 2))).find((n) => !b.contains(n)); if (p && !e.contains(p) && !p.contains(e)) continue; } // a button under another panel can't be pressed anyway
      const c = getComputedStyle(e).position === 'fixed' ? [0, 0, W, H] : clip(e.parentElement), L = Math.max(q.left, c[0]), T = Math.max(q.top, c[1]), R = Math.min(q.right, c[2]), B = Math.min(q.bottom, c[3]);
      if (R - L >= 1 && B - T >= 1) seen.push([L - m, T - m, R + m, B + m, k]);
    }
    return seen;
  }
  cost(seen, x, y, w, h) { let v = 0; for (const [a, t, z, u, k] of seen) { const ix = Math.min(z, x + w) - Math.max(a, x), iy = Math.min(u, y + h) - Math.max(t, y); if (ix > 0 && iy > 0) v += ix * iy * k; } return v; }
  /**
   * A phone held upright with a song playing, and a big panel of the game's (a story card, a settings sheet) leaves the
   * box no clear spot: the box docks as a band along its own edge, top or bottom, the 200×200 player on the left and its
   * controls beside it, and the panel is moved (and if need be shortened, with its own scroll) into the rest of the
   * screen. Only the panel's position and height change; it is put back as soon as it closes or the box no longer needs
   * the room. The game's full-screen scenes (anything with a canvas or video) are never moved.
   */
  panels([x, y, z, u]) {
    const W = innerWidth, H = innerHeight, out = [];
    for (const e of document.body.getElementsByTagName('*')) {
      if (this.box.contains(e) || e.contains(this.box) || out.some((o) => o.contains(e))) continue; const q = e.getBoundingClientRect();
      if (q.width * q.height < W * H * 0.3 || q.right <= x || q.left >= z || q.bottom <= y || q.top >= u) continue;
      const st = getComputedStyle(e); if (st.position !== 'fixed' || st.pointerEvents === 'none' || +st.zIndex >= 41 || /^(CANVAS|VIDEO|IFRAME)$/.test(e.tagName) || e.querySelector('canvas, video, iframe') || (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue;
      out.push(e);
    }
    return out;
  }
  dock(P, side = this.side) {
    if (!this.docked) { this.docked = new Map(); this.side = side; this.dockedAt = performance.now(); this.shift(0, 0); this.box.classList.add('band', 'band-' + this.side); }
    for (const p of P) if (!this.docked.has(p)) this.docked.set(p, [p.style.maxHeight, p.style.translate, p.style.overflowY, p.style.alignItems, p.style.justifyContent]);
    const bh = this.box.offsetHeight, H = innerHeight, a0 = this.side === 't' ? bh + 4 : 4, a1 = this.side === 't' ? H - 4 : H - bh - 4;
    for (const [p, was] of this.docked) {
      this.put(p, was); let r = p.getBoundingClientRect();
      if (r.height > a1 - a0) { // shortened: it scrolls, and a centred card inside starts at the top so none of it is out of reach
        Object.assign(p.style, { maxHeight: a1 - a0 + 'px', overflowY: 'auto' }); const st = getComputedStyle(p);
        if (/flex|grid/.test(st.display)) { if (/column/.test(st.flexDirection) && /center/.test(st.justifyContent)) p.style.justifyContent = 'flex-start'; else if (/center/.test(st.alignItems)) p.style.alignItems = 'flex-start'; }
        r = p.getBoundingClientRect(); }
      const dy = r.top < a0 ? a0 - r.top : r.bottom > a1 ? a1 - r.bottom : 0; if (dy) p.style.translate = `0 ${Math.round(dy)}px`;
    }
  }
  /** While docked: let go of panels that closed; stay docked (true) while one is still open and a song is on. */
  redock(W, H, scrolls) {
    for (const [p, was] of this.docked) if (!p.isConnected || getComputedStyle(p).position !== 'fixed' || /^(CANVAS|VIDEO|IFRAME)$/.test(p.tagName) || p.querySelector('canvas, video, iframe') || (p.checkVisibility && !p.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) { this.put(p, was); this.docked.delete(p); }
    if (this.docked.size && this.box.classList.contains('on') && W <= 500 && H > W && performance.now() - this.dockedAt < 1500) return true; // a card still sliding in: judge the band once it has settled
    if (this.docked.size && this.box.classList.contains('on') && W <= 500 && H > W) { const b = this.box; this.dock(this.panels([b.offsetLeft, b.offsetTop, b.offsetLeft + b.offsetWidth, b.offsetTop + b.offsetHeight])); if (!this.cost(this.scan(W, H, scrolls).filter((o) => o[4] >= 1000), b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight)) return true; /* the band stays unless it covers a control */ for (const p of this.docked.keys()) this.nodock.set(p, performance.now()); } // the band now covers a button: back to a spot
    this.undock(); return false;
  }
  put(p, [maxHeight, translate, overflowY, alignItems, justifyContent]) { Object.assign(p.style, { maxHeight, translate, overflowY, alignItems, justifyContent }); } // the panel's own inline values back
  undock() { if (!this.docked) return; for (const [p, was] of this.docked) this.put(p, was); this.docked = null; this.box.classList.remove('band', 'band-t', 'band-b'); }
  shift(dx, dy) { if (this.docked) dx = dy = 0; if (dx === (this.dx || 0) && dy === (this.dy || 0)) return; this.dx = dx; this.dy = dy; this.box.style.transform = dx || dy ? `translate(${Math.round(dx)}px, ${Math.round(dy)}px)` : ''; }
  /** Open an artist directory without adding any track to the rotation or requesting media. */
  openArtists() {
    if (!this.artistDialog) {
      const el = (tag, text) => { const n = document.createElement(tag); if (text) n.textContent = text; return n; };
      const dialog = this.artistDialog = el('dialog');
      dialog.className = 'sx8-artists-dialog';
      dialog.setAttribute('aria-label', 'Mandingo Wave Radio artist directory');
      const close = el('button', 'Close'); close.type = 'button'; close.autofocus = true;
      close.addEventListener('click', () => dialog.close());
      const heading = el('h2', 'MANDINGO WAVE RADIO');
      const tagline = el('p', 'DJ SEXCHUN8 · Every world. One frequency.');
      const spotHeading = el('h3', 'Upcoming artist spotlights (' + FEATURED_ARTIST_LINKS.length + ')');
      const features = el('ul'); features.className = 'sx8-spotlights';
      for (const a of FEATURED_ARTIST_LINKS) {
        const item = el('li');
        item.append(el('strong', a.name), el('small', 'Airplay pending authorized audio.'));
        if (a.region) item.append(el('small', a.region));
        if (a.feature) item.append(el('small', a.feature));
        if (a.suggestedTitles?.length) item.append(el('small', 'Suggested titles (not on air): ' + a.suggestedTitles.join(' · ')));
        if (this.allowArtistLinks && a.url) {
          const link = el('a', 'View supplied artist video');
          link.href = a.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
          link.setAttribute('aria-label', 'View ' + a.name + ' video on YouTube (opens new tab)');
          item.append(link);
        }
        features.append(item);
      }
      const rosterHeading = el('h3', 'On the playlist (' + STATION_ARTIST_NAMES.length + ')');
      const roster = el('ul'); roster.className = 'sx8-roster';
      for (const name of STATION_ARTIST_NAMES) roster.append(el('li', name));
      for (const event of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'keydown', 'keyup', 'touchstart', 'touchend']) dialog.addEventListener(event, e => e.stopPropagation());
      dialog.addEventListener('close', () => { this.name.focus(); requestAnimationFrame(() => this.place()); });
      const booth = el('a', 'Open radio booth · requests & shout-outs'); booth.href = '/mandingo-wave-radio';
      dialog.append(close, heading, tagline, booth, spotHeading, features, rosterHeading, roster);
      document.body.append(dialog);
    }
    if (!this.artistDialog.open) this.artistDialog.showModal();
  }
  build() {
    const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; }, btn = (x, l, f) => { const b = el('button', '', x); b.type = 'button'; b.setAttribute('aria-label', l); b.title = l; b.addEventListener('click', (e) => { e.stopPropagation(); f(); b.blur(); }); return b; };
    const box = this.box = el('section', 'sx8'); box.setAttribute('aria-label', 'Mandingo Wave Radio'); box.dataset.real = ''; for (const k of ['pointerdown', 'mousedown', 'touchstart']) box.addEventListener(k, (e) => e.stopPropagation());
    this.name = el('button', 'sx8-artists-title', 'Mandingo Wave Radio'); this.name.type = 'button'; this.name.setAttribute('aria-haspopup', 'dialog'); this.name.setAttribute('aria-label', 'Mandingo Wave Radio artist directory'); this.name.title = 'Open artist directory'; this.name.addEventListener('click', e => { e.stopPropagation(); this.openArtists(); }); this.now = el('span', 'sx8-now'); const head = el('div', 'sx8-h'), txt = el('div', 'sx8-t'); txt.append(this.name, this.now); this.sw = btn('', 'Radio', () => this.power(!this.set.on)); this.sw.className = 'sx8-sw'; this.sw.setAttribute('role', 'switch'); head.append(txt, this.sw);
    this.screen = el('div', 'sx8-v'); const row = this.row = el('div', 'sx8-c'), vol = el('input'); Object.assign(vol, { type: 'range', min: 0, max: 100, value: this.set.vol }); vol.setAttribute('aria-label', 'Radio volume'); vol.addEventListener('input', () => { this.set.vol = +vol.value; this.keep(); this.was = -1; this.level(); });
    row.append(vol, btn('Move', 'Move the radio to another corner', () => { this.corner = this.set.corners[this.page] = (this.corner + 1) % 5; this.keep(); this.undock(); this.shift(0, 0); this.draw(); })); box.append(head, this.screen, row); document.body.append(box);
  }
  draw() {
    if (!this.box || this.settling) return; const on = this.set.on; this.box.className = `sx8 sx8-${CORNERS[this.corner % 5]}${on && this.live ? ' on' : ''}${this.frame && on && this.live && !this.gap ? ' tv' : ''}${this.docked ? ' band band-' + this.side : ''}`; this.sw.textContent = on ? 'On' : 'Off'; this.sw.setAttribute('aria-checked', String(on)); requestAnimationFrame(() => this.place());
    this.now.textContent = !on ? 'Mandingo Wave' : !this.allowed ? 'Master sound muted' : !this.live ? 'Starts when you do' : this.held ? 'Paused for the other player' : this.talking ? this.words : this.stuck ? 'Tap the player to start the music' : this.gap ? 'The wave. Next song soon.' : this.air ? this.air.name : 'Mandingo Wave';
  }
}
if (typeof document !== 'undefined' && !document.querySelector('meta[name="bb-store"], meta[name="sx8-directory-only"]')) { const tag = document.querySelector('script[data-sexchun8]'); globalThis.BBStation = new Station({ youtube: tag?.dataset.youtube !== 'no', corner: +(tag?.dataset.corner || 0) }); }
