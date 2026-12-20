/**
 * Truth Ave Relay — car radio. A few cruising cars ride by bumping music from YouTube links:
 * one hidden youtube-nocookie player whose volume follows the nearest radio car
 * (loud as it rolls up, fading as it passes). Links come from DEFAULT_CAR_RADIO (set by
 * Howard) plus any the player pastes in the pause menu. No link, no music — nothing is guessed.
 */
// Set by Howard (Dec 2026): a track plus two YouTube Mixes for the cruising cars (Rich The Factor, Fat Tone).
export const DEFAULT_CAR_RADIO = [
  'https://youtu.be/gY9wKHUYWgU',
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

export class CarRadio {
  constructor(host) {
    this.host = host; this.frame = null; this.ready = false; this.ids = []; this.vol = -1; this.playing = false; this.on = true; this.idle = 0;
  }
  setLinks(links) {
    const ids = [...new Set(links.map(youtubeId).filter(Boolean))];
    const lists = [...new Set(links.filter((l) => !youtubeId(l)).map(youtubeList).filter(Boolean))];
    if (ids.join() === this.ids.join() && lists.join() === (this.lists || []).join()) return ids.length + lists.length;
    this.ids = ids; this.lists = lists; this.turn = 0; this.stop();
    // sources the radio rotates through, one per car that rolls up: the single tracks (looped together), then each Mix/playlist
    this.sources = (ids.length ? [{ videos: ids }] : []).concat(lists.map((list) => ({ list })));
    return ids.length + lists.length;
  }
  ensure() {
    if (this.frame || !this.sources?.length) return;
    const f = document.createElement('iframe');
    f.title = 'Car radio'; f.allow = 'autoplay; encrypted-media'; f.className = 'car-radio-frame'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    const src = this.sources[this.turn++ % this.sources.length];
    const common = `autoplay=1&mute=0&playsinline=1&enablejsapi=1&controls=0&origin=${encodeURIComponent(location.origin)}`;
    f.src = src.list
      ? `https://www.youtube-nocookie.com/embed/videoseries?list=${src.list}&${common}`
      : `https://www.youtube-nocookie.com/embed/${src.videos[0]}?${common}&loop=1&playlist=${src.videos.join(',')}`;
    this.source = src;
    f.addEventListener('load', () => { this.ready = true; this.cmd('setVolume', [0]); });
    this.host.append(f); this.frame = f; this.playing = true; this.vol = -1;
  }
  cmd(func, args = []) { if (this.frame && this.ready) this.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com'); }
  stop() { if (this.frame) { this.frame.remove(); this.frame = null; this.ready = false; this.playing = false; } }
  /** distance to the nearest radio car (Infinity if none); muted = game sound off or paused */
  update(dt, dist, muted) {
    if (!this.on || !this.sources?.length) { this.stop(); return; }
    const audible = Number.isFinite(dist) && dist < 95 && !muted;
    if (audible) { this.idle = 0; this.ensure(); }
    else { this.idle += dt; if (this.idle > 20) this.stop(); }
    const v = audible ? Math.round(100 * Math.pow(1 - dist / 95, 1.6)) : 0;
    if (this.frame && Math.abs(v - this.vol) >= 3) { this.vol = v; this.cmd('setVolume', [v]); if (v > 0 && !this.playing) { this.cmd('playVideo'); this.playing = true; } }
    if (this.frame && v === 0 && this.playing && this.idle > 1) { this.cmd('pauseVideo'); this.playing = false; }
  }
}
