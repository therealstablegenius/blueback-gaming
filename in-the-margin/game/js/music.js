// IN THE MARGIN — the music player from Troost (Truth Ave), at Howard's
// direction (2026-12-23). The player and the playlist are Howard's own
// bb-music.js from the Truth Ave fork, carried over byte-identical: Ezmerelda
// picks the artist (Kansas City → Tech N9ne or Rich The Factor to open), the
// songs stream from official YouTube uploads in a small visible card, and if
// YouTube refuses to play, the card says so — it never pretends.
// Tap ♪ MUSIC to start; tap again while it plays to move to the next artist;
// the card's ✕ stops it. The rotation opens with Howard's Kansas City Top 10
// (2026-12-23), in his order: Tech N9ne, Fat Tone, Rich The Factor, Ron Ron,
// Janelle Monáe, Krizz Kaliko, CES Cru, Joey Cool, Mac Lethal, KC Young Boss —
// then the rest of the Troost bench: The Popper, The P.A.S.E.O., Nelly, Zeus
// Rebel Waters, E-40, Lil Boosie, UGK, Too $hort, Amy Winehouse, and the
// Devil's Rejects soundtrack — and finally Howard's System of a Down kin
// bench (2026-12-23): Maximum the Hormone, VIZA, Manapart, Scars on Broadway,
// Mr. Bungle, Dog Fashion Disco, Fair to Midland, The Apex Theory, Rage
// Against the Machine, and SiM.
import { createJukebox, ARTISTS, pickFor } from "./bb-music.js";

const ORDER = ["techN9ne", "fatTone", "rich", "ronRon", "janelle", "krizz", "cesCru", "joeyCool", "macLethal", "kcYoungBoss", "popper", "paseo", "nelly", "zeus", "e40", "boosie", "ugk", "tooShort", "amy", "devilsRejects", "maxHormone", "viza", "manapart", "scars", "mrBungle", "dogFashion", "fairMidland", "apexTheory", "ratm", "sim"]
  .filter((k) => ARTISTS[k]);

let jb = null;
let idx = -1;

function onMusicTap() {
  if (!jb) {
    jb = createJukebox(); // created inside the tap, so the browser allows sound
    idx = Math.max(0, ORDER.indexOf(pickFor("kc")));
    jb.play(ORDER[idx]);
    return;
  }
  if (!jb.artist) { idx = Math.max(0, ORDER.indexOf(pickFor("kc"))); jb.play(ORDER[idx]); return; }
  if (!jb.playing) { jb.play(ORDER[idx]); return; }
  idx = (idx + 1) % ORDER.length;
  jb.play(ORDER[idx]);
}

export function initMusic() {
  for (const id of ["btn-music", "btn-music-hud"]) {
    const b = document.getElementById(id);
    if (b) b.addEventListener("click", onMusicTap);
  }
}
