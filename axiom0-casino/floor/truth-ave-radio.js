/**
 * Truth Ave Relay — car radio. A few cruising cars ride by bumping music from YouTube links:
 * one hidden youtube-nocookie player whose volume follows the nearest radio car
 * (loud as it rolls up, fading as it passes). Links come from DEFAULT_CAR_RADIO (set by
 * Howard) plus any the player pastes in the pause menu. No link, no music — nothing is guessed.
 */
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
 * One persistent YouTube player (official iframe postMessage protocol):
 *  - warmUp() is called from the START click, so the browser counts it as user-started playback
 *  - commands wait for the player's onReady handshake (they used to be dropped)
 *  - each radio car that rolls up loads the next source; volume follows distance
 *  - if the browser still blocks sound (iPhone / iPad), the player card stays visible with "TAP ▶"
 *    so one tap on the YouTube player turns the radio on for the rest of the session
 */
export class CarRadio {
  constructor(host) {
    this.host = host; this.frame = null; this.ready = false; this.queue = []; this.ids = []; this.lists = []; this.sources = [];
    this.turn = 0; this.vol = -1; this.on = true; this.near = false; this.ytState = -1; this.blocked = false; this.nearFor = 0;
    this.onMsg = (e) => {
      if (!this.frame || e.source !== this.frame.contentWindow || !/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (!d || !d.event) return;
      if (d.event === 'onReady' || (d.event === 'infoDelivery' && !this.ready)) { this.ready = true; clearInterval(this.hello); const q = this.queue; this.queue = []; q.forEach(([f, a]) => this.cmd(f, a)); }
      if (d.event === 'onStateChange') this.ytState = d.info;
      if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') this.ytState = d.info.playerState;
      if (this.ytState === 1) this.blocked = false;
    };
    if (typeof window !== 'undefined') window.addEventListener('message', this.onMsg);
  }
  setLinks(links) {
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
    if (this.frame || !this.sources.length || !this.host) return;
    const f = document.createElement('iframe');
    f.title = 'Car radio'; f.allow = 'autoplay; encrypted-media'; f.className = 'car-radio-frame';
    const first = this.sources[0].videos ? this.sources[0].videos[0] : null;
    const common = `autoplay=1&mute=1&playsinline=1&enablejsapi=1&controls=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    f.src = first ? `${YT}/embed/${first}?${common}&loop=1&playlist=${this.sources[0].videos.join(',')}` : `${YT}/embed/videoseries?list=${this.sources[0].list}&${common}`;
    f.addEventListener('load', () => {
      clearInterval(this.hello);
      const say = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'car-radio', channel: 'widget' }), YT);
      say(); this.hello = setInterval(() => { if (this.ready) clearInterval(this.hello); else say(); }, 250);
    });
    this.host.append(f); this.frame = f; this.vol = -1;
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
    const src = this.sources[this.turn++ % this.sources.length];
    if (src.list) this.cmd(play ? 'loadPlaylist' : 'cuePlaylist', [{ list: src.list, listType: 'playlist', index: 0 }]);
    else { const k = Math.floor(Math.random() * src.videos.length); this.cmd(play ? 'loadPlaylist' : 'cuePlaylist', [src.videos, k]); this.cmd('setLoop', [true]); }
  }
  stop() { if (this.frame) { this.cmd('pauseVideo'); } }
  /** distance to the nearest radio car (Infinity if none); muted = game sound off or paused */
  update(dt, dist, muted) {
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
  /** Card visible while music plays, or while a tap is needed. */
  get visible() { return !!this.frame && this.on && (this.near || this.blocked) && (this.vol > 4 || this.blocked); }
}
