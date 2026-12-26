/**
 * IN THE MARGIN, side expedition 2: THE STAIR AT NINTH STREET. A page from the back of the Ledger. RESERVE: not released, not on the site.
 * It stamps no mountain, opens no gate and has its own save. The nine mountains, their order and the ninth page are not touched.
 *
 * Place: West 9th Street, Kansas City, from Genessee Street in the West Bottoms east to Jefferson Street on top of the bluff, laid over the
 *   west side of Mt Independence. Corners and block lengths: maps/streets/kc-west-bottoms.json, (c) OpenStreetMap contributors (ODbL 1.0);
 *   the page shows that credit. Between Mulberry and Jefferson the map has no straight street, only the distance: 659 metres, up the bluff.
 *   The mountain is steeper and wilder than the bluff; the length of each block is kept, and so is the climb at the end.
 *
 * History (true):
 *  - The first cable car went up the Ninth Street Incline, on a trestle from Union Depot in the West Bottoms to the top of the bluff, on June 15,
 *    1885. The grade was 18.5 percent. https://kclibrary.org/node/26717 (another account says June 17: https://theclio.com/tour/2558/26)
 *  - A public staircase was built beside it, from Quality Hill to the foot of the bluff, useful to anyone "reluctant to part with a fare".
 *    https://kclibrary.org/node/26717
 *  - The last cable cars ran on it on April 6, 1904, and it was torn down the next year. https://kclibrary.org/node/26717
 * Fiction: the posts, the bells, the landings, the collector, the people on the stair and the car at the top. Nobody who rode, worked or was
 *   hurt on the incline is named or portrayed.
 *
 * New rule: THE BELL. You can't see the next post. Ring, and it rings back and shows its light for a few seconds. But every ring is heard, and
 *   when enough of them have been, another bell rings that you didn't ask for. That one is his. Don't ring, don't stand still and don't go to
 *   it: put your back to it and keep walking till it quits. If he gets to you he walks you back one post. Nothing ends the climb.
 *
 * Rules and words only, no drawing (the scenes are margin-exp-scene-02.js).
 */
/** West 9th Street, west to east. at: the OpenStreetMap corner. x, z: where that corner stands on the mountain, in the range's metres. */
export const STREET = Object.freeze({ way: 'West 9th Street', map: 'kc-west-bottoms', credit: '\u00a9 OpenStreetMap contributors', corners: Object.freeze([
  { way: 'Genessee Street', sign: 'GENESSEE ST', at: [-94.605995, 39.104413], x: -990, z: 606.7 },
  { way: 'Wyoming Street', sign: 'WYOMING ST', at: [-94.60443, 39.10437], x: -990, z: 742 },
  { way: 'Liberty Street', sign: 'LIBERTY ST', at: [-94.602922, 39.104316], x: -990, z: 872.4 },
  { way: 'Hickory Street', sign: 'HICKORY ST', at: [-94.601278, 39.104286], x: -990, z: 1014.4 },
  { way: 'Mulberry Street', sign: 'MULBERRY ST', at: [-94.59971, 39.104235], x: -990, z: 1150 },
  { way: 'Jefferson Street', sign: 'JEFFERSON ST', at: [-94.592093, 39.103891], x: -660.5, z: 1720.8 },
].map(Object.freeze)) });
/** The posts with bells on them: the six corners, and three landings on the stair, made up, a quarter of the climb apart. */
export const POSTS = Object.freeze((() => { const c = STREET.corners, a = c[4], b = c[5], up = (k, sign) => Object.freeze({ sign, landing: true, x: +(a.x + (b.x - a.x) * k).toFixed(1), z: +(a.z + (b.z - a.z) * k).toFixed(1) }); return [...c.slice(0, 5), up(0.25, 'FIRST LANDING'), up(0.5, 'SECOND LANDING'), up(0.75, 'THIRD LANDING'), b]; })());
export const FOOT = 4, TOP = 8;

export const REACH = 6, GRAB = 3.2, LOST = 46, STAY = 15, ANSWER = 8;
/** The bell, the posts, and who else hears it. step() and ring() return what happened. No drawing and no clock of its own. */
export class Line {
  constructor(posts = POSTS, rng = Math.random) { this.posts = posts; this.rng = rng; this.at = 0; this.heard = 0; this.loud = 0; this.him = null; this.choice = null; this.rings = 0; this.visits = 0; this.touched = 0; this.done = false; this.told = {}; }
  choose(id) { this.choice = id; }
  get next() { return this.at + 1; }
  /** How much of a ring he hears, how long the post stays lit, and how fast he walks: what you gave him decides. */
  get carry() { return this.choice === 'them' ? 0.2 : 0.28; }
  get lasts() { return this.choice === 'name' ? ANSWER - 2.5 : ANSWER; }
  get pace() { return this.choice === 'name' ? 1.7 : this.choice === 'them' ? 3 : 2.4; }
  ring(p) {
    if (this.done || !p.foot) return []; this.rings++;
    if (this.him) { const h = this.him, d = Math.hypot(h.x - p.x, h.z - p.z) || 1, k = Math.max(0, d - 9) / d; h.x = p.x + (h.x - p.x) * k; h.z = p.z + (h.z - p.z) * k; return [{ type: 'worse' }]; }
    if (this.heard > 0) return []; this.heard = this.lasts; this.loud += this.carry; return [{ type: 'answer', post: this.next }];
  }
  /** p: { x, z, foot: on their own two feet } */
  step(dt, p) {
    const e = []; if (this.done) return e; const n = this.posts[this.next]; this.heard = Math.max(0, this.heard - dt);
    if (this.him) {
      const h = this.him, d = Math.hypot(h.x - p.x, h.z - p.z); h.t -= dt; if (d > 0.01) { const s = Math.min(d, this.pace * dt); h.x += (p.x - h.x) / d * s; h.z += (p.z - h.z) / d * s; }
      if (d < GRAB && p.foot) { this.him = null; this.touched++; this.loud = 0; this.heard = 0; this.at = Math.max(0, this.at - 1); e.push({ type: 'touch', back: this.at }); return e; }
      if (h.t <= 0 || d > LOST) { this.him = null; e.push({ type: 'gone' }); }
    } else {
      if (this.rings) this.loud += dt * 0.012; if (this.loud >= 1 && Math.hypot(n.x - p.x, n.z - p.z) > 22) { const a = Math.atan2(n.x - p.x, n.z - p.z) + (this.rng() < 0.5 ? -1 : 1) * (1.2 + this.rng() * 0.6); this.him = { x: p.x + Math.sin(a) * 24, z: p.z + Math.cos(a) * 24, t: STAY }; this.loud = 0; this.heard = 0; this.visits++; e.push({ type: 'wrong' }); }
    }
    if (p.foot && Math.hypot(n.x - p.x, n.z - p.z) < REACH) { this.at++; this.him = null; this.heard = 0; this.loud = Math.min(this.loud, 0.4); const first = !this.told[this.at]; this.told[this.at] = 1; e.push({ type: 'post', post: this.at, first }); if (this.at === this.posts.length - 1) this.done = true; }
    return e;
  }
}
const N = (t) => ['', t], K = (t) => ['The Keeper', t], F = (t) => ['The collector', t];
export const WORDS = Object.freeze({
  open: [N('The Keeper opens the back of the Ledger. This page has a small round hole in it, the kind a conductor makes.'), K('That\u2019s West Ninth Street, down in the Bottoms. From eighteen eighty-five there was a cable car that went from there straight up the bluff, on a trestle. It was steep enough to scare you. And there was a staircase right alongside, for anybody who didn\u2019t care to pay the fare.'), K('They ran the last car in April of nineteen oh four, and the next year they tore it all down. Nobody went back to check the stairs.'), N('He takes a hand bell out of the drawer and sets it on the page. He\u2019s careful not to let it ring.'), K('You won\u2019t see the next post. You ring, and it\u2019ll ring back. But count what you ring. Something else is counting. And if you ever hear a bell you didn\u2019t ask for, don\u2019t you go to it.')],
  first: 'Genessee and West Ninth. One post in the white, with a lamp on it, and a nail where a bell used to hang. The one in your hand is lighter than it ought to be.',
  posts: [null,
    [N('Wyoming Street. The lamp comes up warm when you touch the post. There\u2019s a name cut in the wood. Whoever cut it didn\u2019t have a knife.')],
    [N('Liberty Street. There\u2019s a suitcase standing by the post, and the handle\u2019s still warm. You say hello. Nobody says anything. But when you lift your foot to go, you hear somebody pick it up.')],
    [N('Hickory Street. There are people all along this block, standing just past where the light gives out. They\u2019ve left a space down the middle, as wide as you are. They\u2019re holding out their hands to you, palms up. They\u2019re not asking. They\u2019re showing you that they\u2019re empty.')],
    [N('Mulberry Street. This is where the street stops. On the map it\u2019s just gone, and then it\u2019s there again, up on top of the bluff. In between there\u2019s a stair. There\u2019s a man on the bottom step in a cap and a good dark coat, and there\u2019s nothing at all between the cap and the collar.'), F('Fare, please.'), F('Oh, it isn\u2019t money. It never was. You hand me something, and you ride. The ones who wouldn\u2019t are still on the stairs.')],
    [N('The first landing. The steps are worn down in the middle, like spoons. There\u2019s a pair of shoes on every one, side by side, with the toes pointing up.')],
    [N('The second landing. A woman is sitting here with a bell in her lap, and her hand wrapped tight around the clapper. She looks at your bell, and then she looks at you, and you can see she\u2019s sorry. She doesn\u2019t let go of it to point. She points with her chin. Up.')],
    [N('The third landing. You can see the car now, way up at the edge, with every lamp lit. It\u2019s full, and they\u2019re all facing this way. It takes you a minute. Every one of them is wearing something of yours. Your gloves. Your mother\u2019s ring. The coat you lost when you were nine.')],
    [N('Jefferson Street. The last car is standing at the top of the bluff with its front wheels over the edge. There\u2019s one seat left. You go to hang your bell on the post, and you turn it over.'), N('There\u2019s no clapper in it. There never was. It hasn\u2019t made a sound all night. They weren\u2019t answering a bell. They were answering you.'), F('Last car. All that\u2019s owing, please.')]],
  answer: { name: 'You give him the sound of your name. He folds it once and puts it in his pocket, and he\u2019s in no hurry now. For a second you can\u2019t think what people call you. The posts are going to have a harder time hearing you, too.', stair: 'You tell him you\u2019ll walk. He tips his cap to you. There\u2019s only dark in it. That\u2019s all right, he says. Everybody says that, the first time.', them: 'You say you\u2019ll pay for the ones behind you. He opens a little book, and he counts, and he doesn\u2019t stop counting. All around you in the white, people start to whisper. They\u2019re covering for you. He is going to be very angry when he gets to the end.' },
  wrong: ['That wasn\u2019t your bell. Put your back to it, and walk.', 'Somebody else is ringing. Walk away from it.', 'You didn\u2019t ring that. Don\u2019t answer it.'],
  gone: 'It quits. You can hear him close his book.', worse: 'You rang, and he heard you. He\u2019s closer.', ride: 'The bell won\u2019t ring up here. The posts only listen for feet. Get down and walk.',
  touch: 'A gloved hand takes you by the elbow, very politely, and turns you around. When it lets go, you\u2019re back at the last post. There was something you were going to tell somebody when you got home. There\u2019s a small round hole where it was.',
});
export const RULE = 'Ring your bell, and the next post rings back and shows its light for a few seconds. If you hear a bell you didn\u2019t ring, don\u2019t ring, and don\u2019t stand there. Put your back to it, and keep walking till it quits.';
export const ASK = Object.freeze({ mid: { q: 'He\u2019s holding out his glove.', picks: [['name', 'Give him the sound of your name'], ['stair', 'Tell him you\u2019ll take the stairs'], ['them', 'Pay for the ones behind you']] }, end: { q: 'The last car is waiting on you.', picks: [['ride', 'Take the seat'], ['down', 'Go back down for the others'], ['bell', 'Hand him the bell']] } });
export const ENDINGS = Object.freeze({
  ride: { title: 'Paid in full', text: 'It\u2019s a soft seat. The car goes over the edge so gently that you don\u2019t feel it start. In the Library, the Keeper finds a new hole in the Ledger, small and round and very neat, right where your name was. He puts his finger through it, and it\u2019s cold on the other side. Now every night around closing time a bell rings, down in the stacks. He sits very still, and he doesn\u2019t answer it.' },
  down: { title: 'The long way', text: 'You go back down, landing by landing. You don\u2019t need the bell. You say it\u2019s all right, and they get up, one after another, and pick up their shoes. It takes you all night to bring them to the top. When you count them, there\u2019s one more than you went down for. He isn\u2019t wearing the cap. He asks you, very politely, if you\u2019d mind not looking at him until it\u2019s light.' },
  bell: { title: 'No change', text: 'He takes it, and he gives it a shake. Nothing. He shakes it harder, and every post from Genessee to the top of the stair answers him at once. He puts both gloves up to where his ears would be. You leave him there. It\u2019s a fine trick, and there\u2019s only one thing wrong with it. That bell stays quiet as long as somebody\u2019s holding on to it. It\u2019s quiet right now. Look at your hand.' },
});
export const EXPEDITION = Object.freeze({ id: 2, name: 'The Stair at Ninth Street', place: 'West 9th Street, on the west side of Mt Independence', darkness: 5, sector: 3, blurb: 'There\u2019s a street in the whiteout, and you can\u2019t see any of it. Ring your bell, and the next post rings back. Climb the stair they built for people who couldn\u2019t pay the fare. And don\u2019t walk toward a bell you didn\u2019t ring.',
  facts: ['The first cable car climbed the Ninth Street Incline, from the West Bottoms to the top of the bluff, in June of 1885. The grade was 18.5 percent.', 'A public staircase ran beside it.', 'The last cars ran on April 6, 1904, and it was torn down the next year.'], invented: 'The posts, the bells, the landings, the collector and the people on the stair are made up.', rule: RULE, credit: STREET.credit, endings: ENDINGS });
/** Everything it says, and whose voice it is: '' for the narrator. */
const cast = { 'The Keeper': 'HOWARD', 'The collector': 'COLLECTOR' };
export const LINES = Object.freeze([['', EXPEDITION.blurb], ['', RULE], ...WORDS.open, N(WORDS.first), ...WORDS.posts.filter(Boolean).flat(), ...Object.values(WORDS.answer).map(N), ...WORDS.wrong.map(N), ...['gone', 'worse', 'ride', 'touch'].map((k) => N(WORDS[k])), ...Object.values(ENDINGS).map((e) => N(e.text))].map(([who, t]) => [cast[who] ?? who, t]));
