/**
 * BLUEBACK MUSIC — what's playing depends on where you are.
 * Ezmerelda picks the artist for the place (Kansas City → Tech N9ne or Rich The Factor, St. Louis →
 * Nelly or Zeus Rebel Waters, Columbia / Jefferson City → Amy Winehouse) and, on a horseback chase,
 * the Devil's Rejects soundtrack. London and every overseas game play Howard's overseas mix, all artists together. Songs are official YouTube uploads played in a youtube-nocookie player.
 * Every id here was set by Howard or checked against an official source; nothing is guessed.
 */
const YT = 'https://www.youtube-nocookie.com';

/** Howard's upcoming artist spotlights. Names and suggested titles were supplied by Howard. References are not airplay sources. */
export const FEATURED_ARTIST_LINKS = Object.freeze([
  { key: "sole", name: "Solé", region: 'Kansas City, MO', suggestedTitles: Object.freeze(["4, 5, 6","Who Dat"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "shayLyriq", name: "Shay Lyriq", region: 'Kansas City, MO', suggestedTitles: Object.freeze(["Out South"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "sleazyWorldSkyy", name: "SleazyWorld Skyy", region: 'Kansas City, MO', suggestedTitles: Object.freeze(["Switch Princess (EP)"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "sundae", name: "Sundae", region: 'Kansas City, MO', trackStatus: 'awaiting-authorized-audio' },
  { key: "missKush", name: "Miss Kush", region: 'Kansas City, MO', url: 'https://youtu.be/w1e8d_0iUpU', suggestedTitles: Object.freeze(["Planet Rock"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "cashe", name: "Cashé", region: 'Kansas City, MO', suggestedTitles: Object.freeze(["If I Want To"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "oriDaBOLady", name: ".Ori da B.O. LADY", region: 'Kansas City, MO', trackStatus: 'awaiting-authorized-audio' },
  { key: "mzCertified", name: "Mz Certified", region: 'Kansas City, MO', trackStatus: 'awaiting-authorized-audio' },
  { key: "sleazyworldStormyy", name: "Sleazyworld Stormyy", region: 'Kansas City, MO', trackStatus: 'awaiting-authorized-audio' },
  { key: "yungChawn", name: "Yung Chawn", region: 'Kansas City, MO', trackStatus: 'awaiting-authorized-audio' },
  { key: "chingy", name: "Chingy", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Right Thurr","Holidae In","One Call Away"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "smino", name: "Smino", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["blkswn (album)"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "huey", name: "Huey", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Pop, Lock & Drop It","Notebook Paper (album)"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "murphyLee", name: "Murphy Lee", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Shake Ya Tailfeather","Wat Da Hook Gon Be"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "sylkSmoov", name: "Sylk Smoov", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Trick Wit a Good Rap"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "tiffanyFoxx", name: "Tiffany Foxx", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Welcome to tha Chuuch (compilation)","King Foxx (mixtape)"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "jKwon", name: "J-Kwon", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Tipsy"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "stLunatics", name: "St. Lunatics", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Free City (album)"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "jibbs", name: "Jibbs", region: 'St. Louis, MO', suggestedTitles: Object.freeze(["Chain Hang Low"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "jabee", name: "Jabee", region: "Oklahoma City, OK", trackStatus: 'awaiting-authorized-audio' },
  { key: "gang51eJune", name: "Gang51e June", region: "Tulsa, OK", trackStatus: 'awaiting-authorized-audio' },
  { key: "pwapN7", name: "PWAP & N7", region: "Oklahoma City, OK", suggestedTitles: Object.freeze(["Spazzin","Uber","Narcos"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "joshSallee", name: "Josh Sallee", region: "Oklahoma City, OK", trackStatus: 'awaiting-authorized-audio' },
  { key: "blakeFades", name: "Blake Fades", region: "Oklahoma City, OK", trackStatus: 'awaiting-authorized-audio' },
  { key: "juke21k", name: "Juke 21K", region: "Oklahoma", trackStatus: 'awaiting-authorized-audio' },
  { key: "bLou", name: "B. Lou", region: "Tulsa, OK", trackStatus: 'awaiting-authorized-audio' },
  { key: "bashTheRappa", name: "Bash The Rappa", region: "Oklahoma", trackStatus: 'awaiting-authorized-audio' },
  { key: "nayborhoodBarbie", name: "Nayborhood Barbie", region: "Oklahoma", trackStatus: 'awaiting-authorized-audio' },
  { key: "originalFlow", name: "Original Flow", region: "Oklahoma City, OK", trackStatus: 'awaiting-authorized-audio' },
  { key: "missyElliott", name: "Missy Elliott", feature: 'Swing Mob & Timbaland era', suggestedTitles: Object.freeze(["Take Away (feat. Ginuwine)","Work It","Get Ur Freak On","Lose Control (feat. Ciara & Fatman Scoop)","Hot Boyz"]), trackStatus: 'awaiting-authorized-audio' },
  { key: "ginuwine", name: "Ginuwine", feature: 'Swing Mob & Timbaland era', suggestedTitles: Object.freeze(["Get Involved (feat. Timbaland & Missy Elliott)","I'll Do Anything / I'm Sorry","Pony","When Doves Cry","Differences"]), trackStatus: 'awaiting-authorized-audio' },
  { key: 'robloDastar', name: 'Roblo Dastar', url: 'https://youtu.be/MBeSTAKVa0Q', trackStatus: 'awaiting-authorized-audio' },
].map(Object.freeze));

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
  kc: ['techN9ne', 'rich'], stl: ['nelly', 'zeus'], como: ['amy'], jc: ['amy'], sky: ['amy'], chase: ['devilsRejects'],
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
  box.append(label, off);
  const dock = document.getElementById('sx8-boombox');
  if(dock){box.classList.add('bbj-docked');dock.append(box);}
  else document.body.append(box);
  const jb = new Jukebox(box, { onState: (j) => { box.classList.toggle('on', !!j.artist); label.textContent = j.artist ? `♪ EZ PICK · ${j.label}` : ''; } });
  off.addEventListener('click', () => { jb.stop(); jb.off = true; });
  if(dock) addEventListener('blueback-radio-power',e=>{if(e.detail.on){if(!jb.ready)jb.queue=[];jb.cmd('mute');jb.cmd('pauseVideo');jb.playing=false;}});
  if(dock) addEventListener('blueback-music-panel', e => {
    if(e.detail.expanded){
      if(!jb.off&&!globalThis.BBStation?.on&&(jb.pending||jb.artist)){
        if(jb.frame&&!jb.pending){jb.cmd('unMute');jb.cmd('playVideo');}
        else jb.play(jb.pending||jb.artist,jb.lastVol);
      }
    }else{
      if(!jb.ready)jb.queue=[];
      jb.cmd('mute');jb.cmd('pauseVideo');jb.playing=false;
    }
  });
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
        const s = d.event === 'onStateChange' ? d.info : d.info.playerState; const was = this.playing; this.playing = s === 1; if (this.playing && this.host.classList.contains('bbj-docked') && !globalThis.BBStation?.expanded) { this.cmd('pauseVideo'); this.playing=false; } if (this.playing) this.blocked = false; if (was !== this.playing) this.onState?.(this);
      }
    };
    if (typeof window !== 'undefined') window.addEventListener('message', this.onMsg);
  }
  /** Make the player (call from a click / key press). */
  warmUp() {
    if (this.frame || !this.host || typeof document === 'undefined') return;
    if(this.host.classList.contains('bbj-docked') && (!globalThis.BBStation?.expanded || globalThis.BBStation?.on))return;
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
    if (globalThis.BBStation?.on) { this.artist = null; return a; } // Sexchun 8 Radio is on every station (sexchun8.js)
    this.lastVol=volume;
    if(this.host.classList.contains('bbj-docked')&&!globalThis.BBStation?.expanded){this.pending=key;this.artist=key;this.onState?.(this);return a;}
    this.pending=null;
    if (!this.frame) this.warmUp();
    if (this.artist === key && this.playing) return a;
    this.artist = key;
    this.cmd('loadPlaylist', [a.ids, Math.floor(Math.random() * a.ids.length)]); this.cmd('setLoop', [true]);
    this.cmd('unMute'); this.cmd('setVolume', [volume]); this.cmd('playVideo');
    this.onState?.(this);
    return a;
  }
  volume(v) { this.cmd('setVolume', [Math.max(0, Math.min(100, Math.round(v)))]); }
  stop() { this.pending=null; this.artist = null; this.cmd('pauseVideo'); this.playing = false; this.onState?.(this); }
  get label() { const a = this.artist && ARTISTS[this.artist]; return a ? (this.blocked ? `${a.name} — YouTube won't play here` : a.name) : ''; }
}
