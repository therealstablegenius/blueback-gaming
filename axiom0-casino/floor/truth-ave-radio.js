/**
 * Truth Ave Relay — car radio. A few cruising cars ride by bumping music from YouTube links:
 * one hidden youtube-nocookie player whose volume follows the nearest radio car
 * (loud as it rolls up, fading as it passes). Links come from DEFAULT_CAR_RADIO (set by
 * Howard) plus any the player pastes in the pause menu. No link, no music — nothing is guessed.
 */
export const DEFAULT_CAR_RADIO = []; // e.g. 'https://www.youtube.com/watch?v=XXXXXXXXXXX' (Rich The Factor, Fat Tone…)
const ID = /^[A-Za-z0-9_-]{11}$/;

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
    if (ids.join() === this.ids.join()) return this.ids.length;
    this.ids = ids; this.stop(); return ids.length;
  }
  ensure() {
    if (this.frame || !this.ids.length) return;
    const f = document.createElement('iframe');
    f.title = 'Car radio'; f.allow = 'autoplay; encrypted-media'; f.className = 'car-radio-frame'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    const [first, ...rest] = this.ids;
    f.src = `https://www.youtube-nocookie.com/embed/${first}?autoplay=1&mute=0&playsinline=1&enablejsapi=1&controls=0&loop=1&playlist=${[first, ...rest].join(',')}&origin=${encodeURIComponent(location.origin)}`;
    f.addEventListener('load', () => { this.ready = true; this.cmd('setVolume', [0]); });
    this.host.append(f); this.frame = f; this.playing = true; this.vol = -1;
  }
  cmd(func, args = []) { if (this.frame && this.ready) this.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com'); }
  stop() { if (this.frame) { this.frame.remove(); this.frame = null; this.ready = false; this.playing = false; } }
  /** distance to the nearest radio car (Infinity if none); muted = game sound off or paused */
  update(dt, dist, muted) {
    if (!this.on || !this.ids.length) { this.stop(); return; }
    const audible = Number.isFinite(dist) && dist < 95 && !muted;
    if (audible) { this.idle = 0; this.ensure(); }
    else { this.idle += dt; if (this.idle > 20) this.stop(); }
    const v = audible ? Math.round(100 * Math.pow(1 - dist / 95, 1.6)) : 0;
    if (this.frame && Math.abs(v - this.vol) >= 3) { this.vol = v; this.cmd('setVolume', [v]); if (v > 0 && !this.playing) { this.cmd('playVideo'); this.playing = true; } }
    if (this.frame && v === 0 && this.playing && this.idle > 1) { this.cmd('pauseVideo'); this.playing = false; }
  }
}
