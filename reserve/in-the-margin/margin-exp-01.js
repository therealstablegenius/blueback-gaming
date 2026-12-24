/**
 * IN THE MARGIN, side expedition 1: THE LAMPLIGHTER'S ROUND. A page from the back of the Ledger. RESERVE: not released, not on the site.
 * It stamps no mountain, opens no gate and has its own save. The nine mountains, their order and the ninth page are not touched.
 *
 * Place: Prospect Avenue, Kansas City, from East 35th Street north to East 30th, laid over the west side of Mt Prospect. Corners and block
 *   lengths: maps/streets/kc-35th-and-prospect.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The real
 *   avenue is straight and nearly level. The mountain bends it and tips it up; only the length of each block is kept.
 *
 * History (true):
 *  - Kansas City had lamplighters. The Kansas City Journal told of two brothers, still boys, hired "to light and turn out the street lamps",
 *    whose father had come in 1866 to help put up the city's first gas plant. https://www.vintagekansascity.com/100yearsago/labels/Utilities
 *  - In the late 1950s and early 1960s Prospect Avenue was one of Kansas City's main commercial streets.
 *    https://kclibrary.org/events/when-prospect-avenue-was-main-street
 *  - There was a ballroom on the southeast corner of 31st and Prospect. https://www.pendergastkc.org/local-subjects/prospect-avenue?page=1
 * Fiction: these six lamps, the boy, the coat, the night he went home early and everything on the mountain. The brothers in the Journal are not
 *   him, and nobody who lived, worked or danced on Prospect Avenue is named or portrayed.
 *
 * New rule: THE FLAME. Carry it in an open lantern from lamp to lamp. The wind breathes in, then it blows: stand still and crouch, or it
 *   goes out. Running burns it down, and a rope, a wing or a jeep puts it out. The last lamp you lit will light it again. While it's out,
 *   the one behind you comes closer. If he reaches you, he puts a lamp out and walks you back to one that's burning. Nothing ends the climb.
 *
 * Rules and words only, no drawing (the scenes are margin-exp-scene-01.js).
 */
/** Prospect Avenue, south to north. at: the OpenStreetMap corner. x, z: where that corner stands on the mountain, in the range's metres. */
export const STREET = Object.freeze({ way: 'Prospect Avenue', map: 'kc-35th-and-prospect', credit: '\u00a9 OpenStreetMap contributors', corners: Object.freeze([
  { way: 'East 35th Street', sign: 'E 35TH ST', at: [-94.553203, 39.062636], x: -700, z: 450 },
  { way: 'East 34th Street', sign: 'E 34TH ST', at: [-94.553108, 39.064446], x: -829.2, z: 296 },
  { way: 'East 33rd Street', sign: 'E 33RD ST', at: [-94.553015, 39.06626], x: -829.2, z: 94.5 },
  { way: 'East Linwood Boulevard', sign: 'E LINWOOD BLVD', at: [-94.552932, 39.068053], x: -863.8, z: -101.6 },
  { way: 'East 31st Street', sign: 'E 31ST ST', at: [-94.552876, 39.069867], x: -794.9, z: -290.9 },
  { way: 'East 30th Street', sign: 'E 30TH ST', at: [-94.552758, 39.071685], x: -640.1, z: -420.7 },
].map(Object.freeze)) });

export const REACH = 6, WARN = 2.6, BLOW = 3;
/** The flame, the wind, the lamps, and how far back he is. step() returns what happened. No drawing and no clock of its own. */
export class Round {
  constructor(lamps = STREET.corners, rng = Math.random) { this.lamps = lamps; this.rng = rng; this.lit = lamps.map((_, i) => i === 0); this.flame = 1; this.wind = 'calm'; this.t = this.calm(); this.hold = 0; this.gap = 15; this.choice = null; this.outs = 0; this.touched = 0; this.done = false; this.told = {}; }
  calm() { return 11 + this.rng() * 6 - this.lit.filter(Boolean).length * 0.7; }
  get next() { return this.lit.indexOf(false); }
  /** The newest lamp still burning. The first one always is. */
  get last() { return this.lit.lastIndexOf(true); }
  /** How far back he walks while the flame is up: closer with every lamp. */
  get far() { return (this.choice === 'turn' ? 11 : 15) - this.last * 1.2; }
  choose(id) { this.choice = id; }
  near(i, p) { const l = this.lamps[i]; return !!l && Math.hypot(l.x - p.x, l.z - p.z) < REACH; }
  /** p: { x, z, still, low: crouched, run, foot: on his own two feet } */
  step(dt, p) {
    const e = []; if (this.done) return e; const beside = this.choice === 'hold', home = this.lit.some((on, i) => on && this.near(i, p));
    this.t -= dt; if (this.t <= 0) { if (this.wind === 'calm') { this.wind = 'warn'; this.t = WARN; e.push({ type: 'warn' }); } else if (this.wind === 'warn') { this.wind = 'blow'; this.t = beside ? 2 : BLOW; e.push({ type: 'blow' }); } else { this.wind = 'calm'; this.t = this.calm(); } }
    if (this.flame > 0) {
      let k = home ? 1.2 : beside ? -0.0045 : 0.03; if (!p.foot) k = -9; else if (!home) { if (this.wind === 'blow' && !(p.still && p.low)) k = p.still ? -0.24 : -0.5; else if (p.run) k = -0.09; }
      if (p.run && !home && !this.told.run) { this.told.run = 1; e.push({ type: 'run' }); } this.flame = Math.min(1, Math.max(0, this.flame + k * dt)); this.gap += (this.far - this.gap) * Math.min(1, dt * 0.5);
      if (this.flame === 0) { this.outs++; this.hold = 0; e.push({ type: 'out', foot: p.foot }); }
    } else {
      if (home && p.foot) { this.flame = 0.05; this.gap = Math.max(this.gap, 8); e.push({ type: 'again' }); }
      else { this.gap -= dt * (this.choice === 'turn' ? 0.5 : 0.36); if (this.gap <= 1) { const was = this.last; if (was > 0) this.lit[was] = false; this.touched++; this.flame = 1; this.gap = this.far; this.wind = 'calm'; this.t = this.calm(); this.hold = 0; e.push({ type: 'touch', dark: was > 0 ? was : null, back: this.last }); return e; } }
    }
    const n = this.next; if (n > 0 && this.flame > 0 && p.foot && p.still && this.near(n, p)) { this.hold += dt; if (this.hold >= 1.4) { this.hold = 0; this.lit[n] = true; this.flame = 1; const first = !this.told[n]; this.told[n] = 1; e.push({ type: 'lit', lamp: n, first }); if (this.next < 0) this.done = true; } } else this.hold = 0;
    return e;
  }
}
const N = (t) => ['', t], K = (t) => ['The Keeper', t], L = (t) => ['The lamplighter', t];
export const WORDS = Object.freeze({
  open: [N('There are pages at the back of the Ledger that nobody climbs for. The Keeper opens to one, and turns the book around so you can read it.'), K('Every mountain up here is named for a street back home. Some nights the street comes up to see it. That\u2019s Prospect Avenue on the west side of Mount Prospect, Thirty-fifth to Thirtieth. Six corners. Six lamps. Every block is as long as it is in Kansas City.'), K('There used to be boys who did this for pay. They lit the street lamps at dusk, and they came back and put them out. This round never got finished. Only the first lamp\u2019s still burning.'), N('There are two names in the margin. One of them has been scraped out with a knife.'), K('Don\u2019t run with it. When the wind comes, stand still and get low. And if you hear somebody walking behind you, let him walk. It was his job.')],
  first: 'Thirty-fifth and Prospect. One street lamp, lit, standing in the scree with no street under it. You open the lantern, and the flame walks in by itself, like it had been waiting on a ride.',
  lamps: [null,
    [N('Thirty-fourth. It takes. The light comes down on eight feet of curb, with nothing on either side of it. There\u2019s a ladder leaning on the post. It\u2019s a short ladder. It was made for a boy, and the bottom rung is wet.')],
    [N('Thirty-third. There are two sets of boot prints in the light behind you. One set is yours. The other one steps exactly where you stepped, and it\u2019s about half the size.')],
    [N('Linwood Boulevard. You light it, and the boots behind you stop. They don\u2019t stop when you stop. They stop a little after.'), L('You do it right. I never did it right. One night it was so cold I put them all out at two in the morning, and I went on home.'), L('There was somebody still out walking. I saw the coat. I told myself they were nearly there.'), L('Would you turn around? I\u2019d know the face.')],
    [N('Thirty-first. There was a ballroom on this corner once. You can hear the band. The ground is lit in long yellow squares, the way a street is lit from upstairs windows, and people are dancing in every square. There\u2019s no window. One of the shadows has stopped. It has a hand up over its eyes, and it\u2019s looking out at you.')],
    [N('Thirtieth. The last lamp takes on the first touch. Down the whole side of the mountain you can see them, six lights in a row. And coming up between them, not hurrying, there\u2019s a coat.'), L('That\u2019s them. They\u2019ve been walking since I put the lights out.'), N('The coat comes into the lamplight. There\u2019s nobody in it. It holds out one sleeve, and there\u2019s a strip of paper in the cuff. It\u2019s the margin of a page. It\u2019s the name that was scraped out. You run your thumb across it, and you can still feel the letters. You know them. You\u2019ve been signing them all your life.'), L('I can\u2019t put them out till somebody signs for it.')]],
  answer: { turn: 'You turn around. He holds his own lantern up to your face, the dead one, and he looks for a long time. He could be twelve years old. He could be a hundred and fifty. No, he says. And then, not as sure: no.', hold: 'You hold the lantern out behind you at arm\u2019s length. The flame leans over to look. Small cold fingers close on the handle next to yours. He doesn\u2019t weigh anything. The lantern is suddenly very heavy.', walk: 'You keep walking. After a while the boots start up again, farther back. He sounds like he\u2019s used to it.' },
  warn: ['The wind breathes in. Get low.', 'It\u2019s breathing in. Stop, and get down over it.', 'There. Hear that? Cover the flame.'],
  run: 'Walk. It burns down when you run.', out: 'The flame goes out. Behind you, the boots start to hurry. Get back to a lamp that\u2019s lit.', ride: 'A flame won\u2019t ride, and it won\u2019t fly. Go back to a lamp that\u2019s lit, on your own two feet.', again: 'It catches. The boots drop back.',
  touch: 'A small cold hand closes over yours on the lantern. When you can see again you\u2019re back down the mountain, next to a lamp that\u2019s still burning. He says he\u2019s sorry. He says he only knows the one job.',
});
export const RULE = 'Carry the flame from lamp to lamp, and stand still to light each one. When the wind breathes in, stop and crouch until it\u2019s blown past. Running burns the flame down.';
export const ASK = Object.freeze({ mid: { q: 'He\u2019s right behind you.', picks: [['turn', 'Turn around'], ['hold', 'Hold the lantern out behind you'], ['walk', 'Keep walking']] }, end: { q: 'Somebody has to sign.', picks: [['mine', 'Sign your name'], ['his', 'Write the boy\u2019s name'], ['dark', 'Put the lamps out yourself']] } });
export const ENDINGS = Object.freeze({
  mine: { title: 'Signed for', text: 'You sign. It fits the scraped place exactly, down to the tail on the last letter. The boy goes down the mountain with his ladder and puts them out, one at a time, and he doesn\u2019t come back up. In the Library, the Keeper turns to your page and frowns at it. One line there is older than the others. It says that you got home. It doesn\u2019t say who opened the door.' },
  his: { title: 'His round', text: 'You ask him his name, and he has to think. You write it small. The coat settles on the ground, as if somebody had finally sat down. The ladder is leaning on the post, and there\u2019s no boy. Since then your hands smell like lamp gas around dusk. You wake up every night at two in the morning, sure that somebody\u2019s still out there, and that you\u2019re the one who has to stay up.' },
  dark: { title: 'Lights out', text: 'You do it yourself, from the top down. Thirtieth. Thirty-first. Linwood. He asks you not to, at every one. When the last lamp goes, you stand there until your eyes get used to it, and that\u2019s the mistake. The whole side of the mountain is full of people in coats. They\u2019d only been waiting for something to stop shining in their eyes.' },
});
export const EXPEDITION = Object.freeze({ id: 1, name: 'The Lamplighter\u2019s Round', place: 'Prospect Avenue, on the west side of Mt Prospect', darkness: 4, sector: 2, blurb: 'Six street lamps on a mountain, one of them lit. Carry the flame up Prospect Avenue in the dark, and don\u2019t run. Somebody\u2019s walking behind you, and it used to be his job.',
  facts: ['Kansas City had lamplighters. Boys were hired to light the street lamps and to turn them out.', 'In the late 1950s and early 1960s, Prospect Avenue was one of the city\u2019s main commercial streets.', 'There was a ballroom at 31st and Prospect.'], invented: 'The lamps, the boy and the coat are made up.', rule: RULE, credit: STREET.credit, endings: ENDINGS });
/** Everything it says, and whose voice it is: '' for the narrator. */
const cast = { 'The Keeper': 'HOWARD', 'The lamplighter': 'LAMPLIGHTER' };
export const LINES = Object.freeze([['', EXPEDITION.blurb], ['', RULE], ...WORDS.open, N(WORDS.first), ...WORDS.lamps.filter(Boolean).flat(), ...Object.values(WORDS.answer).map(N), ...WORDS.warn.map(N), ...['run', 'out', 'ride', 'again', 'touch'].map((k) => N(WORDS[k])), ...Object.values(ENDINGS).map((e) => N(e.text))].map(([who, t]) => [cast[who] ?? who, t]));
