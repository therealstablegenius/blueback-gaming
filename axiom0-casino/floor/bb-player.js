/**
 * The music player: Howard's playlist with real controls (play, back, next, shuffle, volume, pick a song).
 * Songs and playlists come from bb-music.js, set by Howard. They play in YouTube's own player, which stays in view while
 * music is on. Nothing loads from YouTube until you press play. A song its owner won't let play here is skipped and marked.
 */
import { ARTISTS } from './bb-music.js';

const YT = 'https://www.youtube-nocookie.com', KEY = 'bb-player-v1';
const BY = { gY9wKHUYWgU: 'Rich The Factor' }; // listed with Fat Tone in the radio, but YouTube says it is Rich The Factor's
// Titles as YouTube lists them. Any song not named here shows its title once YouTube tells us.
const TITLES = { WAyQE1unp7E: 'What I Do?', '79Gqv7FQVaE': 'This I Know', gY9wKHUYWgU: 'Late Night', '2VCStoUxBQQ': 'Stack a Dollar OG', qSOZeONkTw0: 'Og Stack a Dolla', EfGOJcLFbyk: 'I\u2019m K.C. (The Anthem)', Y5qKNlcUwKs: 'Country Grammar', GeZZr_p6vB8: 'Hot In Herre', RtSDWq6HsJE: 'Ride Wit Me', mNaMR8AyeWc: 'E.I.', BfzsMQGqrt0: 'Air Force Ones', HNGaa5Opfmc: 'Batter Up', '70o_F6Yo7ck': 'Pimp Juice', WG3qnNkmqvU: 'Int\u2019l Players Anthem ft. Outkast', CBJtzEKetBM: 'Blow The Whistle', UL0kGnOzd_4: '5816 Forest (full album)', '9leLs9ZzsrA': 'We Mfr ft. Boy Big', xIGX62qrXFk: 'W', lVdqOmo5jPg: 'It\u2019s Grapes To Apes (full album)', Hh89lPLugOk: 'OG Stacka Dolla', U24Nqbh86jo: 'I\u2019m KC', NxNiGfPbCeg: 'LUV', d9r788ZZ678: 'Baby', '2GZbaXdK8Js': 'Tell Me When To Go', mPtXW7L0dfQ: 'Choices (Yup)', '7UR3FCSFAN8': 'Set It Off', '2rKpDn-r6aQ': 'Wipe Me Down', I9FjIHSRvMs: 'The P.A.S.E.O.', TJAfLE39ZZ8: 'Back To Black', KUmZp8pR1uc: 'Rehab', MQNRKX8GwPo: 'Free Bird' };
const ORDER = ['techN9ne', 'paseo', 'rich', 'fatTone', 'popper', 'zeus', 'nelly', 'e40', 'boosie', 'ugk', 'tooShort', 'amy', 'devilsRejects'];

/** The whole playlist, Kansas City first: { id, artist, title, n } for songs, { list, artist } for a full YouTube playlist. */
export function tracks() {
  const out = [];
  for (const key of ORDER) { const a = ARTISTS[key]; if (!a) continue; const artist = key === 'paseo' ? 'Tech N9ne' : key === 'devilsRejects' ? 'Lynyrd Skynyrd' : a.name; a.ids.forEach((id, i) => out.push({ id, artist: BY[id] || artist, title: TITLES[id] || '', n: i + 1 })); if (a.list) out.push({ list: a.list, artist, title: 'Full playlist' }); }
  return out;
}
/** The next song: in order or shuffled, passing over the ones that wouldn't play. -1 when none are left. */
export function nextTrack(at, step, list, dead, shuffle, rnd = Math.random) {
  const ok = list.map((_, i) => i).filter((i) => !dead.has(i)); if (!ok.length) return -1;
  if (shuffle && step > 0) { const other = ok.filter((i) => i !== at); return other.length ? other[Math.floor(rnd() * other.length)] : ok[0]; }
  for (let i = 1; i <= list.length; i++) { const j = (((at + step * i) % list.length) + list.length) % list.length; if (!dead.has(j)) return j; }
  return -1;
}

export class Player {
  constructor(host) {
    this.host = host; this.list = tracks(); this.dead = new Set(); this.at = 0; this.on = false; this.ready = false; this.queue = []; this.shuffle = false; this.volume = 55;
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s.at >= 0 && s.at < this.list.length) this.at = s.at | 0; this.shuffle = !!s.shuffle; if (s.volume >= 0 && s.volume <= 100) this.volume = s.volume; } catch { /* a fresh player */ }
    this.build(); addEventListener('message', (e) => this.heard(e));
  }
  keep() { try { localStorage.setItem(KEY, JSON.stringify({ at: this.at, shuffle: this.shuffle, volume: this.volume })); } catch { /* not saved */ } }
  build() {
    const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; }, btn = (x, l, f, c) => { const b = el('button', c, x); b.type = 'button'; b.setAttribute('aria-label', l); b.title = l; b.addEventListener('click', f); return b; };
    this.host.classList.add('bbp'); const head = el('div', 'bbp-h'); this.now = el('div', 'bbp-now'); this.name = el('b', '', ''); this.who = el('span', '', ''); this.now.append(this.name, this.who); this.now.setAttribute('role', 'status');
    head.append(this.now, btn('\u00d7', 'Close the music player', () => this.show(false), 'bbp-x')); this.box = el('div', 'bbp-v'); this.box.hidden = true;
    const row = el('div', 'bbp-c'); this.playB = btn('Play', 'Play', () => this.toggle(), 'bbp-play'); this.shufB = btn('Shuffle', 'Shuffle', () => { this.shuffle = !this.shuffle; this.keep(); this.draw(); });
    row.append(btn('\u23ee', 'Previous song', () => this.skip(-1)), this.playB, btn('\u23ed', 'Next song', () => this.skip(1)), this.shufB);
    const vol = el('label', 'bbp-l', 'Volume'); this.vol = el('input'); Object.assign(this.vol, { type: 'range', min: 0, max: 100, value: this.volume }); this.vol.addEventListener('input', () => { this.volume = +this.vol.value; this.cmd('setVolume', [this.volume]); this.keep(); }); vol.append(this.vol);
    this.ol = el('ol', 'bbp-t'); this.rows = this.list.map((t, i) => { const li = el('li'), b = btn('', '', () => this.play(i)); b.append(el('span', 'bbp-s'), el('small', '', t.artist)); li.append(b); this.ol.append(li); return b; });
    this.host.append(head, this.box, row, vol, this.ol); this.draw();
  }
  title(i) { const t = this.list[i]; return t.title || 'Song ' + t.n; }
  show(on = this.host.hidden) { this.host.hidden = !on; if (on) this.rows[this.at]?.scrollIntoView({ block: 'nearest' }); this.onShow?.(on); }
  draw() {
    const t = this.list[this.at]; this.name.textContent = (t.list && this.live) || this.title(this.at); this.who.textContent = this.note || t.artist; this.playB.textContent = this.on ? 'Pause' : 'Play'; this.playB.setAttribute('aria-label', this.on ? 'Pause' : 'Play'); this.shufB.setAttribute('aria-pressed', this.shuffle);
    this.rows.forEach((b, i) => { b.firstChild.textContent = this.title(i); b.setAttribute('aria-label', `${this.title(i)}, ${this.list[i].artist}${this.dead.has(i) ? ', not playable here' : ''}`); b.classList.toggle('on', i === this.at); b.classList.toggle('dead', this.dead.has(i)); b.title = this.dead.has(i) ? 'YouTube won\u2019t play this one here' : ''; }); this.onState?.(this);
  }
  frameUp() {
    if (this.frame) return; const f = document.createElement('iframe'); f.title = 'YouTube player'; f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `${YT}/embed/${this.list.find((t) => t.id).id}?autoplay=0&playsinline=1&enablejsapi=1&controls=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    f.addEventListener('load', () => { clearInterval(this.hello); const hi = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'bb-player', channel: 'widget' }), YT); hi(); this.hello = setInterval(() => (this.ready ? clearInterval(this.hello) : hi()), 250); });
    this.box.hidden = false; this.box.append(f); this.frame = f; setTimeout(() => { if (!this.ready) { this.on = false; this.note = 'YouTube didn\u2019t answer. Check your connection.'; this.draw(); } }, 12000);
  }
  cmd(func, args = []) { if (!this.frame) return; if (!this.ready) { this.queue.push([func, args]); return; } this.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 'bb-player', channel: 'widget' }), YT); }
  play(i = this.at) {
    globalThis.BBStation?.power(false); // you picked your own song
    this.frameUp(); this.at = i; this.dead.delete(i); this.live = ''; this.note = ''; this.on = true; this.queue = []; const t = this.list[i];
    if (t.list) this.cmd('loadPlaylist', [{ list: t.list, listType: 'playlist', index: 0 }]); else this.cmd('loadVideoById', [t.id]);
    this.cmd('unMute'); this.cmd('setVolume', [this.volume]); this.cmd('playVideo'); this.keep(); this.draw();
  }
  toggle() { if (!this.frame) return this.play(); this.on = !this.on; this.cmd(this.on ? 'playVideo' : 'pauseVideo'); this.draw(); }
  skip(step) { if (this.list[this.at].list && this.on && this.live) return this.cmd(step > 0 ? 'nextVideo' : 'previousVideo'); const n = nextTrack(this.at, step, this.list, this.dead, this.shuffle); if (n < 0) { this.on = false; this.note = 'None of the songs will play here right now.'; return this.draw(); } this.play(n); }
  heard(e) {
    if (e.origin !== YT || !this.frame || e.source !== this.frame.contentWindow) return; let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; } if (!d) return;
    if ((d.event === 'onReady' || d.event === 'initialDelivery') && !this.ready) { this.ready = true; for (const [f, a] of this.queue.splice(0)) this.cmd(f, a); }
    if (d.event === 'onError') { this.dead.add(this.at); this.live = ''; const n = nextTrack(this.at, 1, this.list, this.dead, this.shuffle); if (n >= 0) this.play(n); else { this.on = false; this.note = 'None of the songs will play here right now.'; this.draw(); } return; }
    const info = d.event === 'infoDelivery' ? d.info : null, state = d.event === 'onStateChange' ? d.info : info?.playerState, t = this.list[this.at], v = info?.videoData;
    if (v?.title) { if (t.list) { if (this.live !== v.title) { this.live = v.title; this.draw(); } } else if (v.video_id === t.id && !t.title) { t.title = v.title.slice(0, 90); this.draw(); } }
    if (typeof state === 'number' && state !== this.state) { this.state = state; if (state === 1 || state === 2) { this.on = state === 1; this.draw(); } if (state === 0 && !t.list) this.skip(1); }
  }
}
