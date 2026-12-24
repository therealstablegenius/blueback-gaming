/**
 * BLUEBACK MUSIC — what's playing depends on where you are.
 * Ezmerelda picks the artist for the place (Kansas City → Tech N9ne or Rich The Factor, St. Louis →
 * Nelly or Zeus Rebel Waters, Columbia / Jefferson City → Amy Winehouse) and, on a horseback chase,
 * the Devil's Rejects soundtrack. London and every overseas game play Howard's overseas mix, all artists together. Songs are official YouTube uploads played in a youtube-nocookie player.
 * Every id here was set by Howard or checked against an official source; nothing is guessed.
 */
const YT = 'https://www.youtube-nocookie.com';

export const ARTISTS = Object.freeze({
  techN9ne: { name: 'Tech N9ne', ids: ['UL0kGnOzd_4', 'WAyQE1unp7E', '79Gqv7FQVaE'], list: 'PLeKoILF7azzDxEoY_P33Q9MkdFUZtq1XZ' },
  rich: { name: 'Rich The Factor', ids: ['9leLs9ZzsrA', 'xIGX62qrXFk', 'lVdqOmo5jPg'], list: 'PLuJocgg9WiJHRsqlQtB3xNmL6bc-ZopFg' },
  fatTone: { name: 'Fat Tone', ids: ['gY9wKHUYWgU', '2VCStoUxBQQ', 'Hh89lPLugOk', 'qSOZeONkTw0'] },
  popper: { name: 'The Popper', ids: ['U24Nqbh86jo', 'EfGOJcLFbyk'] },
  nelly: { name: 'Nelly', ids: ['Y5qKNlcUwKs', 'GeZZr_p6vB8', 'RtSDWq6HsJE', 'mNaMR8AyeWc', 'BfzsMQGqrt0', 'HNGaa5Opfmc', '70o_F6Yo7ck'] },
  zeus: { name: 'Zeus Rebel Waters', ids: ['NxNiGfPbCeg', 'd9r788ZZ678'] },
  // Overseas mix (Howard, Dec 2026). E-40: Tell Me When To Go (Warner), Choices (Yup) (E40TV). Boosie: Set It Off, Wipe Me Down (his channel / Trill). UGK & Too $hort: official channels.
  e40: { name: 'E-40', ids: ['2GZbaXdK8Js', 'mPtXW7L0dfQ'] },
  boosie: { name: 'Lil Boosie', ids: ['7UR3FCSFAN8', '2rKpDn-r6aQ'] },
  ugk: { name: 'UGK', ids: ['WG3qnNkmqvU'] },
  tooShort: { name: 'Too $hort', ids: ['CBJtzEKetBM'] },
  // Tech N9ne — The P.A.S.E.O. (The Poem Aaron Saw Extra Ordinary), official upload (Tech N9ne - Topic). Plays on Date Night on the Paseo.
  paseo: { name: 'Tech N9ne — The P.A.S.E.O.', ids: ['I9FjIHSRvMs'] },
  // Amy Winehouse — Back To Black, Rehab (official videos)
  amy: { name: 'Amy Winehouse', ids: ['TJAfLE39ZZ8', 'KUmZp8pR1uc'] },
  // The Devil's Rejects (2005) soundtrack — Lynyrd Skynyrd, Free Bird (official video). Plays on horseback chases.
  devilsRejects: { name: 'The Devil\u2019s Rejects soundtrack', ids: ['MQNRKX8GwPo'] },
  // KC TOP 10 UPDATE (Howard's lineup, 2026-12-23). Every id below was checked against an official
  // source on 2026-12-23 (Strange Music's own uploads, the artist's channel, or label/press embeds) —
  // the module's rule stands: nothing guessed.
  // Ron Ron — "Hey Honey" / "Throwbacc" (2009), his own video, the one The Pitch wrote up.
  ronRon: { name: 'Ron Ron', ids: ['YH0DzQABHIc'] },
  // Janelle Monáe — Tightrope (feat. Big Boi), official music video (WMG).
  janelle: { name: 'Janelle Monáe', ids: ['pwnefUaKCbc'] },
  // Krizz Kaliko — Way Out, Stay Alive (Strange Music official videos).
  krizz: { name: 'Krizz Kaliko', ids: ['KYQG-q6_ra8', 'WMvewdbYIVI'] },
  // CES Cru — When Worlds Collide, Juice (feat. Tech N9ne) (Strange Music official videos).
  cesCru: { name: 'CES Cru', ids: ['4lzF4KKrbPQ', 'XUYVxtW-77g'] },
  // Joey Cool — Kingdom (feat. Tech N9ne), Great Time (Strange Music official videos).
  joeyCool: { name: 'Joey Cool', ids: ['0uKD5ekQbiI', 'PDTGXJ2YvP4'] },
  // Mac Lethal — Fire Breather (official video).
  macLethal: { name: 'Mac Lethal', ids: ['hiV-EQ9u_mg'] },
  // KC Young Boss — Like Mike, Kc 2 Step (his channel's official videos).
  kcYoungBoss: { name: 'KC Young Boss', ids: ['w21hr4yiyoM', 'b7MLOFTYhz4'] },
  // SOAD KIN UPDATE (Howard's System of a Down family tree, 2026-12-23). Same rule: every id
  // checked against an official source on 2026-12-23 — label/VEVO uploads, the bands' own
  // channels, or label-provided audio. Where only one of Howard's two starters verified, the
  // artist rides with the one; nothing guessed.
  // Maximum the Hormone — What's Up, People?! and Zetsubou Billy (VAP official audio).
  maxHormone: { name: 'Maximum the Hormone', ids: ['muoWDA6zmsY', '60XZkQJxsp8'] },
  // VIZA — Viktor (feat. Serj Tankian), label-provided (CDBaby). "Bake Me in Clouds" not verified on YouTube.
  viza: { name: 'VIZA', ids: ['XqR227jwSNU'] },
  // Manapart — Suspiria (official lyric video). "Vostan" not verified.
  manapart: { name: 'Manapart', ids: ['zZ6iU_ZxMCU'] },
  // Scars on Broadway — They Say (official video; YouTube blocks it in some countries — the card will say so).
  scars: { name: 'Scars on Broadway', ids: ['aOY_UV9GhIM'] },
  // Mr. Bungle — Quote Unquote (the 1991 video, dir. Kevin Kerslake). "My Ass Is on Fire" not verified.
  mrBungle: { name: 'Mr. Bungle', ids: ['utlSZNPsgIA'] },
  // Dog Fashion Disco — the label's official "Anarchists of Good Taste" album stream:
  // Leper Friend opens it (00:00), Mushroom Cult (feat. Serj Tankian) at 09:07.
  dogFashion: { name: 'Dog Fashion Disco', ids: ['aNZNvYz_Mxc'] },
  // Fair to Midland — Dance of the Manatee (FairToMidlandVEVO). "Musical Chairs" not verified.
  fairMidland: { name: 'Fair to Midland', ids: ['wjW-j2PAv-I'] },
  // The Apex Theory — Shhh... (Hope Diggy) (VEVO). "Apossibly" not verified.
  apexTheory: { name: 'The Apex Theory', ids: ['ckdokzpHIfQ'] },
  // Rage Against the Machine — Bulls on Parade (RATMVEVO official HD video). "Guerrilla Radio" not verified.
  ratm: { name: 'Rage Against the Machine', ids: ['3L4YrGaR8E4'] },
  // SiM — The Rumbling (official video, Pony Canyon). "KiLLiNG ME" not verified.
  sim: { name: 'SiM', ids: ['OBqw818mQ1E'] },
});

/** London and everywhere overseas (Dubai, the World Tour): Howard's list plus artists in the same vein. */
export const OVERSEAS = Object.freeze(['rich', 'techN9ne', 'popper', 'nelly', 'zeus', 'e40', 'boosie', 'fatTone', 'ugk', 'tooShort']);
/** The mix as links, one song per artist in turn, so no artist runs back to back. */
export function overseasLinks() {
  const out = [], most = Math.max(...OVERSEAS.map((k) => ARTISTS[k].ids.length));
  for (let i = 0; i < most; i++) for (const k of OVERSEAS) if (ARTISTS[k].ids[i]) out.push('https://www.youtube.com/watch?v=' + ARTISTS[k].ids[i]);
  return out;
}

/** Who Ezmerelda puts on, by place. */
export const PLACE_PICKS = Object.freeze({
  kc: ['techN9ne', 'fatTone', 'rich', 'ronRon', 'janelle', 'krizz', 'cesCru', 'joeyCool', 'macLethal', 'kcYoungBoss'], stl: ['nelly', 'zeus'], como: ['amy'], jc: ['amy'], sky: ['amy'], chase: ['devilsRejects'],
  ldn: OVERSEAS, dxb: OVERSEAS, tour: OVERSEAS, overseas: OVERSEAS,
});

/** I-70 by mile marker: the KC side, the middle of the state, the St. Louis side. */
export function placeForMile(mile) { return mile < 60 ? 'kc' : mile > 200 ? 'stl' : 'como'; }

/** Pick an artist key for a place (rnd in [0,1) for tests). */
export function pickFor(place, rnd = Math.random()) {
  const a = PLACE_PICKS[place] || PLACE_PICKS.kc;
  return a[Math.min(a.length - 1, Math.floor(rnd * a.length))];
}

/**
 * A small player for pages without the car radio (Estates, I-70). Create it inside a click, so the
 * browser lets it make sound later. If YouTube refuses to play, it says so — it never pretends.
 */
/** A Jukebox with its own little card (label + player + ✕). Needs ez-copilot.css on the page. */
export function createJukebox() {
  const box = document.createElement('div'); box.className = 'bb-jukebox'; box.dataset.real = '';
  const label = document.createElement('span'); label.className = 'bbj-label';
  const off = document.createElement('button'); off.type = 'button'; off.className = 'bbj-off'; off.title = 'Stop the music'; off.textContent = '✕';
  box.append(label, off); document.body.append(box);
  const jb = new Jukebox(box, { onState: (j) => { box.classList.toggle('on', !!j.artist); label.textContent = j.artist ? `♪ EZ PICK · ${j.label}` : ''; } });
  off.addEventListener('click', () => { jb.stop(); jb.off = true; });
  return jb;
}

export class Jukebox {
  constructor(host, { onState } = {}) {
    this.host = host; this.frame = null; this.ready = false; this.queue = []; this.artist = null; this.playing = false; this.blocked = false; this.onState = onState;
    this.onMsg = (e) => {
      if (e.origin !== YT || !this.frame || e.source !== this.frame.contentWindow) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (d.event === 'onReady' || d.event === 'initialDelivery') { this.ready = true; for (const [f, a] of this.queue.splice(0)) this.cmd(f, a); }
      if (d.event === 'onError') { this.blocked = true; this.playing = false; this.onState?.(this); }
      if (d.event === 'onStateChange' || (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number')) {
        const s = d.event === 'onStateChange' ? d.info : d.info.playerState; const was = this.playing; this.playing = s === 1; if (this.playing) this.blocked = false; if (was !== this.playing) this.onState?.(this);
      }
    };
    if (typeof window !== 'undefined') window.addEventListener('message', this.onMsg);
  }
  /** Make the player (call from a click / key press). */
  warmUp() {
    if (this.frame || !this.host || typeof document === 'undefined') return;
    const f = document.createElement('iframe'); f.title = 'Music'; f.allow = 'autoplay; encrypted-media'; f.className = 'bb-jukebox-frame';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `${YT}/embed/${ARTISTS.amy.ids[0]}?autoplay=0&mute=1&playsinline=1&enablejsapi=1&controls=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    f.addEventListener('load', () => {
      clearInterval(this.hello);
      const hi = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'bb-jukebox', channel: 'widget' }), YT);
      hi(); this.hello = setInterval(() => { if (this.ready) clearInterval(this.hello); else hi(); }, 250);
    });
    this.host.append(f); this.frame = f;
  }
  cmd(func, args = []) {
    if (!this.frame) return;
    if (!this.ready) { this.queue.push([func, args]); return; }
    this.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 'bb-jukebox', channel: 'widget' }), YT);
  }
  /** Play an artist (key of ARTISTS). Returns the artist, or null. */
  play(key, volume = 55) {
    const a = ARTISTS[key]; if (!a) return null;
    if (!this.frame) this.warmUp();
    if (this.artist === key && this.playing) return a;
    this.artist = key;
    this.cmd('loadPlaylist', [a.ids, Math.floor(Math.random() * a.ids.length)]); this.cmd('setLoop', [true]);
    this.cmd('unMute'); this.cmd('setVolume', [volume]); this.cmd('playVideo');
    this.onState?.(this);
    return a;
  }
  volume(v) { this.cmd('setVolume', [Math.max(0, Math.min(100, Math.round(v)))]); }
  stop() { this.artist = null; this.cmd('pauseVideo'); this.playing = false; this.onState?.(this); }
  get label() { const a = this.artist && ARTISTS[this.artist]; return a ? (this.blocked ? `${a.name} — YouTube won't play here` : a.name) : ''; }
}
