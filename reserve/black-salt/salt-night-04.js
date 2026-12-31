/**
 * BLACK SALT, night 4: LONG SHADOW. A night of the drive, between parts one and two of the trilogy. RESERVE: not released, not on the site.
 * It has its own save. It ends no story: Ray still owes, Cody is still in the other seat, and the trilogy's debt and endings are not touched.
 *
 * Place: Delmar Boulevard, from Rosedale Avenue in St. Louis west to Kingsland Avenue in University City, and the eight-sided city hall just
 *   past it. Corners and block lengths: maps/streets/stl-delmar-loop.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that
 *   credit. The game draws the street straight, stands the tower at the end of it, and draws the tower and the lions its own way. The stores,
 *   the trees, the marquees and the parked trucks are made up.
 *
 * History (true): University City's city hall was built in 1903 as the headquarters of a magazine publisher. An eighty-inch searchlight was put
 *   in the roof, which opens in two halves so an elevator can lift the light through. It was first lit on April 30, 1904, the opening night of
 *   the World's Fair. The building was dedicated as city hall on November 1, 1930. Two lions stand over Delmar at Trinity Avenue. (Read 26 Dec
 *   2026. The sources disagree about what the light weighs, so nobody here says.)
 *   https://en.wikipedia.org/wiki/City_Hall_(University_City,_Missouri) (1903, eight sides, eighty inches, the opening night, 1930)
 *   https://www.stlmag.com/news/university-city-searchlight/ (1903, about eighty inches, the two halves of the roof, the elevator)
 *   https://www.waymarking.com/waymarks/wm2W53_Lions_at_the_Gate_University_City_Missouri (the lions, Delmar at Trinity)
 * Fiction: the light being on, what it keeps, the woman at the switch, and everybody on the curb. They stand for nobody who ever lived, worked or
 *   ran anything there. The thing in these games is invented. It isn't Vodou, or anybody's faith.
 *
 * New rule: THE LIGHT. It comes around about every twelve seconds, and whatever it lands on, it keeps the shadow: first the RV's, then Cody's,
 *   then Ray's. There's a stop and go button and a street with fifteen dark places on it. Get under one before the light does. It's the first
 *   night that is driven instead of answered.
 *
 * Rules and words only, no drawing (the scenes are salt-scene-04.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], P = (t) => ['The passenger', t], K = (t) => ['The woman at the switch', t];
/** Delmar Boulevard, looking west from Rosedale Avenue. Metres from corner to corner on OpenStreetMap. */
export const DELMAR = Object.freeze({ way: 'Delmar Boulevard', map: 'stl-delmar-loop', from: [-90.296036, 38.655091], marks: Object.freeze({ 'ROSEDALE AVE': 0, 'SKINKER BLVD': 321.7, 'EASTGATE AVE': 436.8, 'LIMIT AVE': 515.6, 'WESTGATE AVE': 751.9, 'MELVILLE AVE': 810.3, 'LELAND AVE': 875, 'KINGSLAND AVE': 1117.2 }) });
/** The dark places, metres from Rosedale: the middle of each one, and what makes it. */
export const LONG = 27, COVERS = Object.freeze([[60, 'tree'], [130, 'truck'], [205, 'tree'], [275, 'marquee'], [345, 'truck'], [410, 'tree'], [478, 'marquee'], [553, 'tree'], [625, 'truck'], [698, 'tree'], [781, 'marquee'], [843, 'truck'], [912, 'tree'], [982, 'marquee'], [1052, 'tree']].map(([s, kind]) => Object.freeze({ s, kind })));
export const covered = (s) => COVERS.some((c) => Math.abs(c.s - s) <= LONG / 2);
export const TOP = 15, LIT = 1.8, WARN = 3.2;
/** What it takes, in the order it takes it. */
export const KEPT = Object.freeze(['rv', 'cody', 'ray']);
/** The light on the roof. left: seconds until it gets here. */
export class Light {
  constructor(rng = Math.random) { this.rng = rng; this.wait = 13; this.left = this.wait; this.lit = 0; this.got = false; this.lost = 0; this.passes = 0; this.hid = 0; this.over = 0; this.warned = false; }
  has(who) { return KEPT.indexOf(who) >= this.lost; }
  /** Where it's pointing: 0 is straight at you, and it goes all the way around. */
  get angle() { return (this.lit > 0 ? (this.lit / LIT - 0.5) * 0.12 : 0.06 + (this.left / this.wait) * (Math.PI * 2 - 0.12)); }
  /** s: metres along the street. Returns 'warn' | 'lit' | 'caught' | 'bare' | 'hidden' | ''. */
  step(dt, s) {
    if (this.lit > 0) {
      let e = ''; if (!this.got && !covered(s)) { this.got = true; if (this.lost < KEPT.length) { this.lost++; e = 'caught'; } else { this.over++; e = 'bare'; } }
      this.lit -= dt; if (this.lit <= 0) { this.lit = 0; this.passes++; this.wait = this.left = 10.5 + this.rng() * 2.5; this.warned = false; if (!this.got) { this.hid++; return 'hidden'; } } return e;
    }
    this.left -= dt; if (this.left <= 0) { this.left = 0; this.lit = LIT; this.got = false; return 'lit'; } if (!this.warned && this.left < WARN) { this.warned = true; return 'warn'; } return '';
  }
}
export const RULE = 'The light comes around about every twelve seconds, and whatever it lands on, it keeps the shadow. Get under something before it gets here. A tree will do, or a marquee, or a tall truck. Stop there, let it go by, and go again.';
export const TOOK = Object.freeze(['It goes through the RV from front to back, and every spoon in the drawer lights up. Then it\u2019s gone. There\u2019s a shadow on the road behind you, long and square, with a ladder on it. You pull away. It doesn\u2019t.', 'It gets Cody. He puts his hand up, too late. When you can see again, there\u2019s somebody standing in the road behind you, very thin, with his hand up.', 'It gets you. It isn\u2019t hot. It\u2019s like having your picture taken by somebody who already has one. In the mirror, something gets up off the road. It has your shoulders.']);
export const BARE = 'It goes right over you, and it doesn\u2019t slow down. There\u2019s nothing left on you to keep.';
export const HID = Object.freeze(['It goes by, over the top of you. You both hold your breath. So does something else.', 'It stops right at the edge of the dark. It waits there, like a dog at a screen door. Then it goes on around.', 'It goes by. Somebody on the curb turns their head to watch it go, and that\u2019s all they do.', 'It goes by. For a second you can see every leaf over your head, and what\u2019s sitting up there looking down.']);
export const WORDS = Object.freeze({
  open: [N('Delmar Boulevard, on the west edge of St. Louis. It\u2019s ten minutes to four in the morning. All the streetlights are out. Every twelve seconds or so, you can see the whole street anyway.'), C('See that, up at the end, with the eight sides? That\u2019s a city hall. A magazine man built it, in nineteen oh three. He put a searchlight in the roof, eighty inches across. The first night he turned it on was the opening night of the World\u2019s Fair.'), R('And they still run it?'), C('It\u2019s four in the morning, Ray. Nobody\u2019s running it.'), N('It comes around. It goes over a man at a bus stop, and he doesn\u2019t blink. It goes on. His shadow stays where it was, flat on the wall, and he hasn\u2019t got another one.'), P('It only wants to know who\u2019s here. Stay out of it, Ray. I do.')],
  curb: [N('There are people all along the curb now. Every one of them has an arm up in front of their eyes. They\u2019ve been like that for some time. There are leaves on them.'), C('They\u2019re not hiding from it. They\u2019re waiting for it to come back. They want to ask it for something.')],
  shy: [P('Do you know why I like to ride at night?'), R('I never asked.'), P('It went over me once, a long time ago. I turned around to look, and there was nothing on the wall. There wasn\u2019t even a little.'), P('It was very embarrassing.')],
  late: [C('What happens to somebody who hasn\u2019t got one?'), R('Nothing, I guess.'), C('Yeah. That\u2019s what I was thinking. Nothing.')],
  after: [N('Kingsland Avenue. The tower\u2019s right in front of you, all eight sides of it. The roof has come open in two halves, and the light\u2019s standing up in it, turning its head. Past that there are two lions, one on each side of the street, up on stone posts.')],
  hall: [N('The lawn\u2019s covered with shadows. They\u2019re lying flat, with nobody attached to them, and all their feet point at the light. It\u2019s like walking on coats.'), K('Mind where you step, hon. Somebody might want that.'), R('Did you turn this thing on?'), K('I only opened the roof. It came up on its little elevator, the same as it always has. It\u2019s for finding people. That\u2019s all it\u2019s for. And nobody\u2019s ever told it that it could stop.'), R('Then tell it.'), K('I can send it down. But it\u2019s dark down there, and that\u2019s where it would keep them. No, there\u2019s three things a person can do here, and you can do one. Then you\u2019d better get along. The sun\u2019s coming, and that\u2019s when you find out what you\u2019ve got.')],
  switch: [N('It\u2019s a big brass switch with a wooden handle, and it takes both hands. The light goes orange, and then red, and then it isn\u2019t there. You hear the elevator taking it down. The two halves of the roof come together over it.'), N('It\u2019s as dark as a closet. All over the lawn, there\u2019s a sound like a lot of people turning over in bed.'), K('There. Now nobody\u2019s going to find anybody.')],
  stand: [N('You walk out where it\u2019s brightest, and you turn around, and you hold your arms out from your sides. It stops turning. It comes in close.'), N('Something thin gets up off the grass. It goes by you, and it gets in the RV on Cody\u2019s side. Then the light takes yours. You feel it come loose at the heels, the way a sock does.'), K('Well. That\u2019s a trade. I don\u2019t see many of those.')],
  salt: [N('You pour it across Delmar in a line, from one lion to the other. The light comes around, and it gets as far as the line, and it stops.'), N('Then they start getting up. It\u2019s all of them, all over the lawn. They go off down the street every which way, not in any hurry, looking in the windows for whoever they belong to.'), K('They\u2019ll be a while. Some of those people have moved.')],
  dry: 'The packet\u2019s empty. One of the lions looks at it, and then it looks at you.',
  seat: [N('You\u2019re headed west, and the sky\u2019s going gray in the mirror. When the sun comes up, it\u2019ll be behind you. Whatever you\u2019ve got left is going to be lying on the road out front, where anybody can see it.'), C('Is mine out there? Ray? I don\u2019t want to look.')],
  there: [N('There\u2019s something thin out there, just starting, on the right-hand side. It\u2019s scratching its nose. So is Cody.'), R('It\u2019s there.'), C('Okay. Okay, good. Tell it good morning.')],
  gone: [N('You look for it. You look long enough that he turns his hand over, and studies the back of it.'), C('You could\u2019ve just said yes, Ray.')],
  whole: [P('You\u2019ve still got yours. That\u2019s all right. I\u2019m not in any hurry.')], short: [P('You\u2019re one short, Ray. I could lie down there for you. I\u2019ve watched how you do it.')],
  square: [N('Behind you, a long way back, there\u2019s something square coming up the road by itself, with a ladder on it. It\u2019s doing its best.')],
  ask: 'The sun\u2019s coming up. Whose shadow is that going to be?',
});
export const CHOICES = Object.freeze(['Mine', 'Let it lie down there', 'Share Cody\u2019s']);
export const TITLES = Object.freeze(['Delmar Boulevard', 'The switch', 'Sunup']);
export const ENDINGS = Object.freeze({
  own: { title: 'Long shadows', text: 'The sun comes over the back of the RV, and they drop out onto the road in front of you, all at once, and there are two heads. You never saw anything so ordinary. Cody holds up two fingers behind yours, and makes it a rabbit. You follow them all morning. They stay a little way ahead, and they seem to know where they\u2019re going.' },
  lent: { title: 'A good likeness', text: 'It lies down on the road in front of you, and it\u2019s a good likeness. It has your elbow out the window. You lift a hand, and it lifts a hand. You scratch your ear, and it scratches its ear. It\u2019s nearly noon before you notice which one of you is going first.' },
  noon: { title: 'Always noon', text: 'The sun comes up, and there\u2019s nothing out there but road. At a gas station you stand on the bright side with your arms out, and you turn all the way around. The boy at the pump looks at the RV. He looks at where you are. He looks at the RV. You find you feel more like yourself after dark, and you know who else says that.' },
  shared: { title: 'One between you', text: 'There\u2019s one shadow on the road, and it has too many arms. You have to stay close to make it work. You sit on the same side of the table. You cross the street in step, and people smile at you. Every night, before he turns off the lamp, you both hold very still, because neither one of you knows who it goes home with.' },
});
/** Who has a shadow by sunup. */
export const has = (who, light, tower) => (tower === 'salt' ? true : tower === 'stand' ? who === 'cody' : light.has(who));
export const endingFor = (k, light, tower) => (k === 1 ? 'lent' : k === 0 ? (has('ray', light, tower) && has('cody', light, tower) ? 'own' : 'noon') : has('cody', light, tower) ? 'shared' : 'noon');
export const NIGHT = Object.freeze({ id: 4, name: 'Long Shadow', place: 'Delmar Boulevard, University City', darkness: 7, series: 'Black Salt, a night of the drive', blurb: 'There\u2019s an old searchlight in the roof of a city hall, on the west edge of St. Louis. It\u2019s on tonight, and nobody\u2019s running it. Whatever it lands on, it keeps the shadow. Even the thing in the back seat doesn\u2019t want to be seen.', skill: 'Stop in the dark places, and be in one when the light comes around', titles: TITLES, endings: ENDINGS });
const cast = { 'The passenger': 'IT', 'The woman at the switch': 'ODESSA' };
export const LINES = Object.freeze([['', NIGHT.blurb], ...Object.entries(WORDS).flatMap(([, v]) => (typeof v === 'string' ? [['', v]] : v)), ['', RULE], ...TOOK.map((t) => ['', t]), ['', BARE], ...HID.map((t) => ['', t]), ...Object.values(ENDINGS).map((e) => ['', e.text])].map(([who, t]) => [cast[who] ?? who, t]));
