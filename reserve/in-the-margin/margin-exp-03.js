/**
 * IN THE MARGIN, side expedition 3: THE MAN ON THE CHAIN. A page from the back of the Ledger. RESERVE: not released, not on the site.
 * It stamps no mountain, opens no gate and has its own save. The nine mountains, their order and the ninth page are not touched.
 *
 * Place: Main Street, Kansas City, from Truman Road south to 20th Street, laid over the east side of Mt Truth. Corners and block lengths:
 *   maps/streets/kc-crossroads.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The real street is nearly
 *   straight. The mountain bends it and tips it up; only the length of each block is kept.
 *
 * History (true):
 *  - Farther north, by the river, Main Street was cut down through the bluffs. After the grade on Main was levelled a house was left perched
 *    well above the street in 1868, and other towns' name for the place was Gully Town.
 *    https://ca.news.yahoo.com/kansas-city-ugly-town-leveled-103000643.html (The Kansas City Star's "What's Your KC Q?")
 *  - Delaware, Walnut, Main and Market were the first rough streets cut, in 1858 and 1859. https://www.hmdb.org/m.asp?m=87455
 *  - Stairs had to be built down from the hilltops to the new streets. https://theclio.com/entry/190247
 *  - A surveyor's chain was 66 feet long, 100 links of 7.92 inches, with a person on either end.
 *    https://www.amphilsoc.org/blog/few-technical-items-questions-about-18th-century-surveying-instruments-answered-part-ii
 *  - A set of chaining pins is eleven: one marks the start, and the person in front carries ten.
 *    https://www.motherearthnews.com/diy/how-to-survey-land-part-1-zmaz75jazgoe/
 * Fiction: the banks and houses on these six blocks, the surveyor, the family, the plat, the man on the chain and everybody holding it. No real
 *   surveyor, landowner or resident is named or portrayed, and the page doesn't say that anybody was hurt when the streets were cut.
 *
 * New rule: THE CHAIN. You measure the street sixty-six feet at a time. Walk till the chain comes tight, drive a pin, walk again. The chain
 *   holds you: you can't get ahead of it. If it goes tight while you aren't pulling, somebody is climbing up it. He only comes while your back
 *   is turned, so turn around and look at him till it goes slack. If he gets to you, you're back at the last stake. Nothing ends the climb.
 *
 * Rules and words only, no drawing (the scenes are margin-exp-scene-03.js).
 */
/** Main Street, north to south. at: the OpenStreetMap corner. x, z: where that corner stands on the mountain, in the range's metres. */
export const STREET = Object.freeze({ way: 'Main Street', map: 'kc-crossroads', credit: '\u00a9 OpenStreetMap contributors', corners: Object.freeze([
  { way: 'Truman Road South Drive', sign: 'TRUMAN RD', at: [-94.583411, 39.09578], x: 800, z: -1045 },
  { way: 'East 16th Street', sign: '16TH ST', at: [-94.583468, 39.094528], x: 764, z: -1179.3 },
  { way: 'East 17th Street', sign: '17TH ST', at: [-94.583513, 39.093445], x: 705.7, z: -1284.5 },
  { way: 'East 18th Street', sign: '18TH ST', at: [-94.583603, 39.091795], x: 616.8, z: -1444.8 },
  { way: 'East 19th Street', sign: '19TH ST', at: [-94.583659, 39.090413], x: 577.1, z: -1593 },
  { way: 'East 20th Street', sign: '20TH ST', at: [-94.583741, 39.089119], x: 539.9, z: -1731.9 },
].map(Object.freeze)) });

/** CHAIN: 66 feet. TIGHT: how near the end of it counts. SIDE: half the width of the cut. */
export const CHAIN = 20.117, TIGHT = 1, SIDE = 7, REACH = 5, MID = 3, PINS = 10, FACE = 0.6;
/** The chain, the pins, the stakes, and who has hold of the other end. step() and plant() return what happened. No drawing, no clock of its own. */
export class Survey {
  constructor(stakes = STREET.corners, rng = Math.random) { this.stakes = stakes; this.rng = rng; this.at = 0; this.pin = { x: stakes[0].x, z: stakes[0].z }; this.pins = PINS; this.set = 0; this.tallies = 0; this.him = null; this.choice = null; this.t = this.wait(); this.visits = 0; this.touched = 0; this.done = false; this.told = {}; }
  choose(id) { this.choice = id; }
  get next() { return this.at + 1; }
  /** What you told the surveyor decides how often he climbs, how fast, and how long you have to look at him. */
  get every() { return this.choice === 'through' ? 11 : 16; }
  get pace() { return this.choice === 'knock' ? 4 : 2.9; }
  get look() { return this.choice === 'round' ? 3.6 : this.choice === 'knock' ? 1.7 : 2.5; }
  wait() { return this.every + this.rng() * 7; }
  out(p) { return Math.hypot(p.x - this.pin.x, p.z - this.pin.z); }
  left(p) { const n = this.stakes[this.next]; return n ? Math.hypot(n.x - p.x, n.z - p.z) : 0; }
  tight(p) { return this.out(p) >= CHAIN - TIGHT; }
  /** Where the chain and the banks let you stand. Off your feet (a rope, a wing, a jeep) nothing holds you. */
  hold(p) {
    let { x, z } = p; const n = this.stakes[this.next], a = this.stakes[this.at]; if (this.done || !p.foot || !n) return { x, z }; const d = this.out(p); if (d > CHAIN + 25) return { x, z };
    if (d > CHAIN) { const k = CHAIN / d; x = this.pin.x + (x - this.pin.x) * k; z = this.pin.z + (z - this.pin.z) * k; }
    const L = Math.hypot(n.x - a.x, n.z - a.z), ux = (n.x - a.x) / L, uz = (n.z - a.z) / L, s = (x - a.x) * ux + (z - a.z) * uz, off = (x - a.x) * uz - (z - a.z) * ux; if (Math.abs(off) > SIDE && s > SIDE && s < L - SIDE) { const o = off - Math.sign(off) * SIDE; x -= uz * o; z += ux * o; } return { x, z };
  }
  /** Drive a pin. p: { x, z, foot } */
  plant(p) {
    if (this.done) return []; if (!p.foot) return [{ type: 'ride' }]; if (this.him) { this.him.gap = Math.max(2, this.him.gap - 4); return [{ type: 'worse' }]; } const d = this.out(p); if (d > CHAIN + 3) return [{ type: 'lost' }]; if (d < CHAIN - TIGHT) return [{ type: 'short' }]; if (this.left(p) > this.left(this.pin) - CHAIN * 0.4) return [{ type: 'astray' }];
    this.pin = { x: p.x, z: p.z }; this.set++; this.pins--; const e = [{ type: 'pin' }]; if (this.pins === 0) { this.pins = PINS; e.push({ type: 'tally', n: this.tallies++ }); } return e;
  }
  /** p: { x, z, foot, face: how far, in radians, you're turned from looking straight back down the chain } */
  step(dt, p) {
    const e = []; if (this.done) return e;
    if (this.him) {
      const h = this.him; if (p.face < FACE) { h.seen += dt; if (h.seen >= this.look) { this.him = null; this.t = this.wait(); e.push({ type: 'slack' }); } } else { h.gap -= this.pace * dt; if (h.gap <= 1.2 && p.foot) { this.him = null; this.touched++; this.t = this.wait() + 4; const s = this.stakes[this.at]; this.pin = { x: s.x, z: s.z }; e.push({ type: 'touch', back: this.at }); return e; } }
    } else if (this.set >= 2 && p.foot) { this.t -= dt; if (this.t <= 0 && this.left(p) > 12 && this.out(p) > 6) { this.him = { gap: CHAIN, seen: 0 }; this.visits++; e.push({ type: 'climb' }); } }
    if (!this.him && p.foot && this.left(p) < REACH && this.out(p) < CHAIN + 3) { this.at++; const s = this.stakes[this.at]; this.pin = { x: s.x, z: s.z }; this.t = Math.max(this.t, 9); const first = !this.told[this.at]; this.told[this.at] = 1; e.push({ type: 'stake', stake: this.at, first }); if (this.at === this.stakes.length - 1) this.done = true; }
    return e;
  }
}
const N = (t) => ['', t], K = (t) => ['The Keeper', t], S = (t) => ['The surveyor', t], M = (t) => ['The man on the chain', t];
export const WORDS = Object.freeze({
  open: [N('The Keeper opens the back of the Ledger. This page has a street on it, and somebody has ruled a red line right down the middle. It goes through the houses.'), K('That\u2019s Main Street. Up by the river there was a bluff where the street wanted to go, so they cut the street down through the bluff. In eighteen sixty-eight you could stand on Main and look straight up at somebody\u2019s house. Other towns laughed at us. They called this place Gully Town.'), K('Before anybody digs, somebody has to measure. A surveyor\u2019s chain is sixty-six feet long, and it takes two people. You\u2019re the one in front. There are eleven pins to a set. One goes in the ground to start you off, and you carry ten.'), N('He puts one end of a chain in your hand. The rest of it goes across the desk, and over the edge, and out under the door.'), K('Don\u2019t ask him his name. And if that chain goes tight when you\u2019re not the one pulling, you turn around and you look at him. He won\u2019t come any closer while you\u2019re looking.')],
  first: 'Truman Road and Main. There\u2019s a stake in the rock with a red rag on it. Somebody behind you picks up the other end of the chain. He gives it one shake, and it runs all the way up to your hand.',
  stakes: [null,
    [N('Sixteenth Street. The stake\u2019s already in. The rag on it was cut from a shirt, and it still has the button. The ground\u2019s higher than it was, on both sides of you. You didn\u2019t go down any hill.')],
    [N('Seventeenth. It\u2019s way up over your head now, straight cut clay, with the shovel marks still wet. There are houses along the top, hanging out past the edge. The lamps are lit. Every one of them has a front door, and a front step, and then nothing.'), N('Up there one of the doors opens. A woman comes out to shake a rug. She doesn\u2019t look down. She takes the next step the way she\u2019s taken it every morning of her life.')],
    [N('Eighteenth. There\u2019s a man here bent down over a transit. He\u2019s been watching you come through it for some time. The red line runs right between his boots, and up the bank behind him, to a house with one candle in the window.'), S('You\u2019re on line. That\u2019s the trouble. So is the house.'), S('There\u2019s a family in it. I wrote them out a notice, and then I couldn\u2019t find any way up to the door. How do you want it drawn?')],
    [N('Nineteenth. You look back along the chain, and it isn\u2019t only him. There\u2019s a hand on it every few links. They\u2019ve come down off the banks in their nightclothes, and each of them has taken hold of a little piece. Nobody\u2019s pulling. They only want to be measured in.')],
    [N('Twentieth. There\u2019s a paper nailed to the last stake. It\u2019s the whole of Main Street in brown ink, lot by lot, and one lot has been colored in. You look for the size of it. It\u2019s ten links long and four links wide. You do it in your head. That\u2019s six and a half feet, by a little over two and a half.'), N('The man on the chain comes up out of the dust. He\u2019s winding it over his elbow as he comes, the way they do at the end of the day. There\u2019s an iron ring on his end, and it\u2019s shut around his wrist. You look down at your end.'), M('I carried the front, once. I counted right, too. Ten for the street. There\u2019s eleven to a set.')]],
  answer: { through: 'Straight through, you say. He writes it down. Up on the bank the candle goes out, and you hear a house sit down in the road, all at once, like something tired. After that there\u2019s more weight on the chain than one man.', round: 'You tell him to bend it. He shakes his head, but he draws it that way, with a crook in it that nobody\u2019s ever going to be able to explain. It\u2019ll be harder to see back around a crook like that. You\u2019ll have to look longer.', knock: 'You climb up there and you knock. They\u2019ve been expecting somebody. They get their coats, and they bring the candle, and they come down the bank behind you in a row. Now there\u2019s light to see him by. It\u2019s light for him to hurry by, too.' },
  climb: ['The chain\u2019s gone tight, and you\u2019re not the one pulling. Turn around.', 'That isn\u2019t measuring. Turn around and look.', 'Somebody\u2019s coming up the chain. Look back.'],
  slack: 'It goes slack. He stands there with his hands at his sides, as if he\u2019d never moved.', worse: 'Leave the pin. Look behind you.', short: 'It isn\u2019t tight yet. Walk it all the way out.', astray: 'That\u2019s off the line. The next stake\u2019s the other way.', ride: 'He can\u2019t hold a chain for you up there. Get down and walk it.', lost: 'You\u2019ve dropped the chain. Go back to your last pin.',
  tally: ['That\u2019s ten. He comes up and puts the pins back in your hand, and he counts them out loud. He gets as far as nine, and he starts again.', 'Ten more. The pins come back warm.', 'Ten. One of these isn\u2019t yours. There\u2019s a name scratched down the side of it, and it\u2019s been in the ground a long time.'],
  touch: 'A hand closes over yours on the last link. It\u2019s very gentle about it. When you can see again you\u2019re standing at the last stake, and the pins you set are gone, and there\u2019s clay packed under your fingernails.',
});
export const RULE = 'Walk till the chain comes tight, and drive a pin. Do it again, all the way to the next stake. If the chain goes tight by itself, somebody\u2019s climbing up it behind you. Turn around, and look at him till it goes slack.';
export const ASK = Object.freeze({ mid: { q: 'He\u2019s waiting, with his pencil on the paper.', picks: [['through', 'Straight through'], ['round', 'Bend the line around the house'], ['knock', 'Go up and knock']] }, end: { q: 'There\u2019s one pin left in your hand.', picks: [['lot', 'Drive it in'], ['pull', 'Go back and pull up every pin'], ['swap', 'Offer him the front']] } });
export const ENDINGS = Object.freeze({
  lot: { title: 'Eleven', text: 'You drive it in at the corner of the little lot, and the ring comes off your wrist like it was never shut. You walk home light. In the Library, the Keeper turns the plat around so you can see. The lot has your name on it now, and one date, and a dash. He says that\u2019s not so bad. He says everybody\u2019s got one, and most people just never get told where. Then he asks you why the dirt on it is fresh.' },
  pull: { title: 'No street', text: 'You go back down the line and pull them up, one at a time. Behind you the banks lean in, and they touch, and they close. By morning there\u2019s no street, and there never was. There\u2019s a green hill with houses on it, and everybody in them asleep. It\u2019s the best night\u2019s work you ever did. But the first pin was at the bottom of the cut, and so were you. Some nights the Keeper puts his ear down on the page. He says he can hear a chain.' },
  swap: { title: 'The other end', text: 'He thinks it over. Then he takes the pins and steps around you, and he goes off up the street without looking back once. He\u2019s so glad to be in front. You pick up the other end. You\u2019ll only go as far as the next stake. But after a while it\u2019s somebody new up there, walking fast, leaving a lot of slack. You take up a little of it. Then you take up a little more. You only want to see who it is. If they\u2019d just quit turning around.' },
});
export const EXPEDITION = Object.freeze({ id: 3, name: 'The Man on the Chain', place: 'Main Street, on the east side of Mt Truth', darkness: 6, sector: 1, take: 'Take the chain', blurb: 'Somebody\u2019s ruled a red line down the middle of Main Street, and you\u2019re the one who has to measure it, sixty-six feet at a time. It takes two people to hold a chain. Don\u2019t get so busy counting that you forget about the other one.',
  facts: ['Up by the river, Main Street was cut down through the bluffs, and in 1868 a house stood perched high above it.', 'People in other towns called the place Gully Town.', 'A surveyor\u2019s chain was 66 feet long and had 100 links, and it took two people to carry it.'], invented: 'The surveyor, the family, the houses on these blocks and the man on the chain are made up.', rule: RULE, credit: STREET.credit, endings: ENDINGS });
/** Everything it says, and whose voice it is: '' for the narrator. */
const cast = { 'The Keeper': 'HOWARD', 'The surveyor': 'SURVEYOR', 'The man on the chain': 'CHAINMAN' };
export const LINES = Object.freeze([['', EXPEDITION.blurb], ['', RULE], ...WORDS.open, N(WORDS.first), ...WORDS.stakes.filter(Boolean).flat(), ...Object.values(WORDS.answer).map(N), ...WORDS.climb.map(N), ...['slack', 'worse', 'short', 'astray', 'ride', 'lost', 'touch'].map((k) => N(WORDS[k])), ...WORDS.tally.map(N), ...Object.values(ENDINGS).map((e) => N(e.text))].map(([who, t]) => [cast[who] ?? who, t]));
