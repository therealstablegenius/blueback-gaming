/**
 * IN THE MARGIN, side expedition 4: ONE MORE THAN THE LAMPS. A page from the back of the Ledger. RESERVE: not released, not on the site.
 * It stamps no mountain, opens no gate and has its own save. The nine mountains, their order and the ninth page are not touched.
 *
 * Place: Westport Road, Kansas City, from Main Street southwest to Mill Street, laid over the east side of Mt Prospect. Corners and block
 *   lengths: maps/streets/kc-westport.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The real road is nearly
 *   straight. The mountain bends it and tips it up; only the length of each block is kept.
 *
 * History (true):
 *  - John McCoy platted the town of Westport in 1835. Nobody is sure that the trail came down Westport Road; a local historian has suggested
 *    that it might have. https://flatlandkc.org/news-issues/westport-history-wagon-trails/
 *  - Westport took over from Independence as a place where traders, trappers and emigrants outfitted and set out on the Santa Fe and Oregon
 *    trails. https://en.wikipedia.org/wiki/Westport,_Kansas_City,_Missouri
 *  - The wagons wore the ground down, and their swales can still be seen at Minor Park in Kansas City.
 *    https://www.nps.gov/places/000/minor-park-red-bridge-crossing.htm
 * Fiction: the grass on these six blocks, the wagons that are coming back, whoever is in them, the woman by the road and the wagon with no lamp.
 *   No real settler, trader, driver or family is named or portrayed, and the page doesn't say that anybody was lost here.
 *
 * New rule: THE TRACK. Walk in the wheel track. Off it, the grass closes over your head, faster if you're moving. When you see lamps coming up
 *   the track, get out of it, stand still, and count. There's always one more wagon than there are lamps. Step back too soon and it has you;
 *   wait too long and the grass does. Either way you're back at the last post. Nothing ends the climb.
 *
 * Rules and words only, no drawing (the scenes are margin-exp-scene-04.js).
 */
/** Westport Road, northeast to southwest. at: the OpenStreetMap corner. x, z: where that corner stands on the mountain, in the range's metres. */
export const STREET = Object.freeze({ way: 'Westport Road', map: 'kc-westport', credit: '\u00a9 OpenStreetMap contributors', corners: Object.freeze([
  { way: 'Main Street', sign: 'MAIN ST', at: [-94.586193, 39.055261], x: 926.8, z: -308.2 },
  { way: 'Baltimore Avenue', sign: 'BALTIMORE AVE', at: [-94.587393, 39.054779], x: 907.2, z: -193.2 },
  { way: 'Wyandotte Street', sign: 'WYANDOTTE ST', at: [-94.58845, 39.054292], x: 889.2, z: -88.5 },
  { way: 'Central Street', sign: 'CENTRAL ST', at: [-94.589259, 39.053895], x: 877.9, z: -6.7 },
  { way: 'Broadway Boulevard', sign: 'BROADWAY', at: [-94.590268, 39.05342], x: 856.5, z: 93.1 },
  { way: 'Pennsylvania Avenue', sign: 'PENNSYLVANIA AVE', at: [-94.591461, 39.052857], x: 798.8, z: 198.9 },
  { way: 'Mill Street', sign: 'MILL ST', at: [-94.592301, 39.052446], x: 771.7, z: 280.3 },
].map(Object.freeze)) });

/** TRACK: this near the middle of it, you're in it. CLEAR: this far out, a wheel can't touch you. GAP: from one wagon to the next. */
export const TRACK = 2.4, CLEAR = 3.2, GAP = 9, ROLL = 4.2, REACH = 6, MID = 3;
/** The track, the grass and the wagons. step() returns what happened. No drawing, no clock of its own. */
export class Trail {
  constructor(posts = STREET.corners, rng = Math.random) {
    this.posts = posts; this.rng = rng; this.run = [0]; for (let i = 1; i < posts.length; i++) this.run.push(this.run[i - 1] + Math.hypot(posts[i].x - posts[i - 1].x, posts[i].z - posts[i - 1].z));
    this.at = 0; this.grass = 0; this.train = null; this.trains = 0; this.touched = 0; this.taken = 0; this.lost = 0; this.choice = null; this.done = false; this.told = {}; this.t = 9;
  }
  choose(id) { this.choice = id; }
  get next() { return this.at + 1; }
  /** What you tell the woman decides how far off you see them, how many there are, and how fast the grass closes. */
  get sight() { return this.choice === 'lamp' ? 40 : 56; }
  get close() { return this.choice === 'walk' ? 1.3 : 1; }
  wait() { return (this.choice === 'ride' ? 9 : 12) + this.rng() * 7; }
  left(p) { const n = this.posts[this.next]; return n ? Math.hypot(n.x - p.x, n.z - p.z) : 0; }
  /** How far along the whole track, and how far off to the side. */
  where(p) { let best = null; for (let i = 1; i < this.posts.length; i++) { const a = this.posts[i - 1], b = this.posts[i], L = this.run[i] - this.run[i - 1], ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, raw = (p.x - a.x) * ux + (p.z - a.z) * uz, s = Math.max(i === 1 ? -40 : 0, Math.min(i === this.posts.length - 1 ? L + 90 : L, raw)), off = Math.hypot(p.x - a.x - ux * s, p.z - a.z - uz * s); if (!best || off < best.off) best = { s: this.run[i - 1] + s, off }; } return best; }
  /** A place on the track, s metres from the first post. It runs on past both ends. turn: the way the road goes there. */
  on(s) { let i = 1; while (i < this.posts.length - 1 && s > this.run[i]) i++; const a = this.posts[i - 1], b = this.posts[i], L = this.run[i] - this.run[i - 1], k = s - this.run[i - 1], ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; return { x: a.x + ux * k, z: a.z + uz * k, ux, uz, turn: Math.atan2(ux, uz) }; }
  /** Where each wagon is. The last one has no lamp. */
  wagons() { const q = this.train; return q ? Array.from({ length: q.lamps + 1 }, (_, i) => ({ s: q.s + i * GAP, lamp: i < q.lamps })) : []; }
  /** How many lamps have gone by you, and whether the dark one has. */
  count(p) { const w = this.wagons(), s = this.where(p).s; return { lamps: w.filter((q) => q.lamp && q.s < s - 1).length, of: this.train?.lamps ?? 0, dark: w.length > 0 && w.at(-1).s < s - 3 }; }
  back(e) { this.touched++; this.train = null; this.grass = 0; this.t = this.wait() + 2; e.push({ type: e.pop().type, back: this.at }); return e; }
  /** p: { x, z, foot, still } */
  step(dt, p) {
    const e = []; if (this.done) return e; const w = this.where(p), inside = w.off < TRACK;
    if (this.train) {
      const q = this.train, was = this.count(p); q.s -= ROLL * dt; const now = this.count(p); if (now.lamps === q.lamps && was.lamps < q.lamps) e.push({ type: 'lastlamp' });
      if (p.foot && w.off < CLEAR && this.wagons().some((c) => Math.abs(c.s - w.s) < 3)) { this.taken++; return this.back([{ type: 'taken' }]); } if (now.dark && this.wagons().at(-1).s < w.s - 7) { this.train = null; this.t = this.wait(); e.push({ type: 'gone' }); }
    } else if (p.foot && !(this.t > 0 && (this.t -= dt) > 0) && this.left(p) > 26) { const lamps = 2 + Math.floor(this.rng() * 2) + (this.choice === 'ride' ? 1 : 0); this.train = { s: w.s + this.sight, lamps }; this.trains++; e.push({ type: 'wagons', lamps }); }
    const old = this.grass; this.grass = !p.foot || inside ? Math.max(0, old - 0.4 * dt) : Math.min(1, old + (p.still ? 0.036 : 0.09) * this.close * dt); if (old < 0.6 && this.grass >= 0.6) e.push({ type: 'closing' }); if (this.grass >= 1) { this.lost++; return this.back([{ type: 'lost' }]); }
    if (!this.train && p.foot && this.left(p) < REACH) { this.at++; const first = !this.told[this.at]; this.told[this.at] = 1; this.t = Math.max(this.t, 8); e.push({ type: 'post', post: this.at, first }); if (this.at === this.posts.length - 1) this.done = true; }
    return e;
  }
}
const N = (t) => ['', t], K = (t) => ['The Keeper', t], R = (t) => ['The woman by the road', t];
export const WORDS = Object.freeze({
  open: [N('The Keeper turns to a page that\u2019s been pressed. There\u2019s grass in it, dry, as long as your arm. Two brown lines run down the paper from top to bottom. They aren\u2019t drawn. They\u2019re worn in.'), K('Westport. John McCoy laid out the town in eighteen thirty-five. People came there to buy a wagon, and flour, and a gun, and go. The Santa Fe Trail. The Oregon Trail. You can still see where the wheels went, out at Minor Park. The ground never did fill back in.'), K('Did they come down Westport Road? Some folks think so. Nobody can prove it. I\u2019ve only got this page, and the page says yes.'), N('He puts his thumb on one of the lines, and takes it away, and there\u2019s dust on it.'), K('Everybody asks about the ones who went out. Nobody ever asks who came back. Stay in the track. When you see lamps, get out of it, and count. And there\u2019s always one more than there are lamps.')],
  first: 'Main Street and Westport Road. The grass is higher than your head. It\u2019s parted down the middle, where the wheels go, and it leans in over the track from both sides, like people looking down at something.',
  posts: [null,
    [N('Baltimore. There\u2019s a rocking chair standing in the grass. A little farther on there\u2019s a stove, and a clock, and a cradle with a quilt folded in it, very neat. It\u2019s what you leave when the wagon\u2019s too heavy. The clock\u2019s right.')],
    [N('Wyandotte. The things in the grass are smaller now. A hairbrush. Spectacles. A row of teeth marks in a strap. Somebody\u2019s name, on a board, and the board\u2019s been turned to face the other way.'), N('You\u2019ve been walking uphill for a while. You notice that all the wheel marks only go the one direction, and it isn\u2019t yours.')],
    [N('Central. There\u2019s a woman sitting on a trunk at the side of the track, with her hands in her lap. Her dress is wet to the knees. The grass has grown up through the hem of it, and in one sleeve, and out at the collar.'), R('Did you pass him? He went on ahead to see about the water. He said to wait right here, by the trunk.'), R('They keep going by. I call out. They\u2019ve all got a place on the seat, and nobody stops. Are you going up the road?')],
    [N('Broadway. It\u2019s nearly dark. The wagons have started to look familiar. That last one had your kitchen curtains sewn into the cover. There was a hand holding them shut from the inside, and it was wearing your watch.')],
    [N('Pennsylvania Avenue. You stop to listen, and the grass stops a second later. It\u2019s been keeping step with you. All along the edge it\u2019s been pressed flat, in a row of places, about as wide as somebody lying down to look.')],
    [N('Mill Street. The track ends. It doesn\u2019t fade out. It just quits, at two round holes, as if the wheels had stopped here one night and gone on turning. And the wagon\u2019s in them. It hasn\u2019t got any lamp.'), N('There isn\u2019t anything hitched to it, and there\u2019s nobody on the seat. The reins are lying in the dust, and they\u2019re warm. You lift the canvas. It\u2019s your things. It\u2019s all of it, packed the way you\u2019d pack it. There\u2019s a space left along one side, about as long as you are, with a blanket.')]],
  answer: { lamp: 'You give her your lamp. She holds it up in front of her face and looks at you for the first time. Oh, she says. You\u2019re so young. Now she\u2019ll be seen. And you\u2019ll have to watch the dark a good deal harder.', ride: 'You step out with your arm up, and the next one slows down for her. It never quite stops. A hand comes down, and she goes up it like smoke. She doesn\u2019t look back. There\u2019s one more of them now, and they know there\u2019s somebody on this road who waves.', walk: 'She gets up. It takes a while. There\u2019s a sound like a sheet tearing, down where the roots were. She falls in behind you, and she doesn\u2019t say anything else. But the grass has had her a long time, and it wants her back.' },
  wagons: ['Lamps, up ahead, low down. They\u2019re coming this way. Get out of the track.', 'Here they come again. Get out of the track, and count.', 'Wheels. No hooves, just wheels. Step out, and stand still.'],
  lastlamp: ['That\u2019s the last lamp. Wait. There\u2019s one more.', 'No more lamps. Don\u2019t move yet.', 'Now the dark one. Let it go by.'],
  gone: 'It\u2019s gone by. Get back in the track.', closing: 'The grass is closing. You can\u2019t see the track.',
  taken: 'You never do see it. A hand comes down out of the dark, and takes you under the arm, and lifts, the way you\u2019d lift a child. The seat\u2019s still warm. When you can see again you\u2019re standing at the last post, facing the wrong way, and there\u2019s a splinter in your palm.',
  lost: 'It closes. It\u2019s very quiet in there, and it isn\u2019t dark, it\u2019s green. Somebody next to you says, shh, they\u2019ll find us in the morning. You come out on your hands and knees at the last post, with seeds in your mouth.',
});
export const RULE = 'Stay in the wheel track. When you see lamps coming, get out of it, stand still in the grass, and count. Wait for the last wagon, the one with no lamp. Then get back in the track before the grass closes over you.';
export const ASK = Object.freeze({ mid: { q: 'She moves over a little, to make room on the trunk.', picks: [['lamp', 'Give her your lamp'], ['ride', 'Wave down a wagon for her'], ['walk', 'Tell her to walk with you']] }, end: { q: 'The canvas breathes in, and out.', picks: [['seat', 'Get up and take the reins'], ['light', 'Hang a lamp on it'], ['grass', 'Walk off into the grass']] } });
export const ENDINGS = Object.freeze({
  seat: { title: 'The one behind', text: 'You get up on the seat, only to see how it feels. It fits. You pick up the reins, and there\u2019s a pull on them, soft and steady, from something a long way down the road. You go by six posts. At every one there\u2019s somebody standing back in the grass, being so careful, with their lips moving. They\u2019re counting. You try to call out that there\u2019s one more. You haven\u2019t got a lamp. You haven\u2019t got a mouth, either.' },
  light: { title: 'One less', text: 'You hang the lamp on the front of it, and light it, and stand back. All down the mountain, one after another, the others stop. You can hear people getting down. You can hear somebody laugh. In the Library the Keeper counts the lamps on the page, and then he counts the wagons, and it comes out even, and he shuts the book. He\u2019s smiling. Then he asks you what you used for a lamp. And you go to tell him, and you see that he can see the shelf right through you.' },
  grass: { title: 'As long as your arm', text: 'You leave it standing there. You walk straight out into the grass, and it lets you. It opens up ahead, and it shuts behind. You walk till morning, and you come out in your own front yard, and you\u2019re so glad you sit right down on the lawn. That was in the spring. You\u2019ve been meaning to go in. People have started cutting around you. And there\u2019s a green thing, very small, that\u2019s come up through your sleeve.' },
});
export const EXPEDITION = Object.freeze({ id: 4, name: 'One More Than the Lamps', place: 'Westport Road, on the east side of Mt Prospect', darkness: 7, sector: 2, take: 'Step into the track', blurb: 'There\u2019s a road worn into this page by wheels, with grass on both sides of it higher than your head. Wagons went out on it by the thousand. Tonight they\u2019re coming back. Get out of their way, and count the lamps, and don\u2019t believe the number.',
  facts: ['John McCoy laid out the town of Westport in 1835.', 'Traders and emigrants outfitted there for the Santa Fe and Oregon trails.', 'The ground the wagons wore down can still be seen at Minor Park in Kansas City.', 'Nobody knows for certain whether the trail came down Westport Road.'], invented: 'The wagons on these blocks, the things in the grass and the woman by the road are made up.', rule: RULE, credit: STREET.credit, endings: ENDINGS });
/** Everything it says, and whose voice it is: '' for the narrator. */
const cast = { 'The Keeper': 'HOWARD', 'The woman by the road': 'WAYSIDE' };
export const LINES = Object.freeze([['', EXPEDITION.blurb], ['', RULE], ...WORDS.open, N(WORDS.first), ...WORDS.posts.filter(Boolean).flat(), ...Object.values(WORDS.answer).map(N), ...WORDS.wagons.map(N), ...WORDS.lastlamp.map(N), ...['gone', 'closing', 'taken', 'lost'].map((k) => N(WORDS[k])), ...Object.values(ENDINGS).map((e) => N(e.text))].map(([who, t]) => [cast[who] ?? who, t]));
