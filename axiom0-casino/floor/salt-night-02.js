/**
 * BLACK SALT, night 2: HEAD COUNT. A night of the drive, between parts one and two of the trilogy. RESERVE: not released, not on the site.
 * It has its own save. It ends no story: Ray still owes, Cody is still in the other seat, and the trilogy's debt and endings are not touched.
 *
 * Place: North 20th Street, St. Louis, from Salisbury Street north to East Grand Avenue, and the old water tower there. Corners and block
 *   lengths: maps/streets/stl-hyde-park.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the
 *   street straight and stands the tower at the end of it. The houses are made up.
 *
 * History (true): the Grand Avenue Water Tower, "Old White", was finished in 1871 and designed by George I. Barnett as one Corinthian column,
 *   154 feet high, around a standpipe that steadied the water pressure. It went out of use in 1912, and the pipe and the stairs inside were
 *   taken out. It is a City Landmark.
 *   https://www.stlouis-mo.gov/government/departments/planning/cultural-resources/city-landmarks/Grand-Avenue-Water-Tower.cfm (1871,
 *     Barnett, 154 feet, not used since 1912)
 *   https://en.wikipedia.org/wiki/Grand_Avenue_Water_Tower (Grand and 20th, the standpipe, what was taken out in 1912)
 * Fiction: everybody with a bucket, the keeper, the little door, and anything that counts. They stand for nobody who ever lived. The thing in
 *   these games is invented. It isn't Vodou, or anybody's faith.
 *
 * New rule: THE COUNT. People get on and off by the back door, and at four corners it asks Ray how many are riding. Whatever he says, it makes
 *   true. Say too many and somebody gets on. Say too few and somebody gets off. The mirror shows them, and sometimes one more who isn't
 *   facing him, and that one doesn't count.
 *
 * Rules and words only, no drawing (the scenes are salt-scene-02.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], P = (t) => ['The passenger', t], K = (t) => ['The keeper', t];
/** North 20th Street, looking north from Salisbury Street. Metres along the OpenStreetMap corners. */
export const TWENTIETH = Object.freeze({ way: 'North 20th Street', map: 'stl-hyde-park', from: [-90.202645, 38.660168], marks: Object.freeze({ 'SALISBURY ST': 0, 'FARRAR ST': 126.9, 'BREMEN AVE': 257.8, 'NEWHOUSE AVE': 459.8, 'ANGELICA ST': 561.3, 'PENROSE ST': 661.9, 'FARRAGUT ST': 752.9, 'FERRY ST': 888.5, 'BISSELL ST': 1150.7, 'E GRAND AVE': 1237.9 }) });
/** Where it asks. */
export const CORNERS = Object.freeze(['FARRAR ST', 'NEWHOUSE AVE', 'PENROSE ST', 'BISSELL ST']);
export const NUMBERS = Object.freeze(['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven']);
/** Who is riding. back: how many are behind the seats. Ray and Cody make two more. The one who isn't facing you is never one of them. */
export class Count {
  constructor(rng = Math.random) { this.rng = rng; this.back = 2 + Math.floor(rng() * 2); this.at = -1; this.right = 0; this.made = 0; this.put = 0; this.turned = false; const a = [true, true, false, false]; for (let i = 3; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } this.turns = a; }
  get all() { return this.back + 2; }
  /** The back door, before the next corner. Returns how many got on, or off if it is below zero. */
  door() { this.at++; const can = [-2, -1, 1, 2].filter((d) => this.back + d >= 1 && this.back + d <= 6), d = can.length ? can[Math.floor(this.rng() * can.length)] : -2; this.back += d; this.turned = this.turns[this.at]; const lo = Math.max(2, this.all - Math.floor(this.rng() * 3)); this.picks = [lo, lo + 1, lo + 2]; return d; }
  /** What he says is how many there are. */
  say(n) { const d = n - this.all; this.back += d; this.turned = false; if (!d) this.right++; else if (d > 0) this.made += d; else this.put -= d; return !d ? 'right' : d > 0 ? 'more' : 'less'; }
}
export const DOOR = Object.freeze({ '-2': 'The back door opens and shuts, and opens and shuts. The RV comes up on its springs. Two got off.', '-1': 'The back door opens. The RV comes up a little on its springs. One got off.', 1: 'The back door opens. The RV sits down a little. One got on.', 2: 'The back door opens and shuts, and opens and shuts. The RV sits down hard. Two got on.' });
const FACES = Object.freeze(['Nobody\u2019s facing you in the glass.', 'One of them in the glass, facing you.', ...['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'].map((n) => `${n} of them in the glass, facing you.`)]);
export const glass = (n, turned) => FACES[n] + (turned ? ' And one who isn\u2019t.' : '');
export const ASKED = Object.freeze(['How many are we, Ray?', 'I lost track. How many now?', 'Say it out loud. It doesn\u2019t work if you only think it.', 'Last one. How many are you taking up there?']);
export const SAID = Object.freeze({
  right: ['It counts along with you, under its breath. It sounds a little let down.', 'That\u2019s right. In the back, somebody lets go of a breath, and there\u2019s no fog on the glass.'],
  more: ['There weren\u2019t that many. The back door opens anyway. Somebody gets on, to make you honest.'], less: ['There were more than that. The back door opens while you\u2019re still talking. Somebody gets off, to make you honest, and you never hear their feet.'],
});
export const RULE = 'It wants to know how many are riding. Whatever you say, it makes true. Count the ones who face you in the mirror, then you, then Cody. Don\u2019t count the one who isn\u2019t facing you.';
export const WORDS = Object.freeze({
  open: [N('North 20th Street, on the north side of St. Louis. It\u2019s ten past four in the morning. There are people standing along the curb, a few to a block, and every one of them has a bucket.'), C('See that, up at the end? That\u2019s the old water tower. Eighteen seventy-one. A hundred and fifty-four feet. It looks like somebody started a temple and only got the one column.'), R('There\u2019s water in it?'), C('Not since nineteen twelve. There was a pipe up the middle, and stairs going around it. They took it all out. It\u2019s just tall now. It\u2019s a hundred and fifty-four feet of nothing.'), P('It isn\u2019t nothing. It\u2019s a line.'), R('A line for what?'), P('They\u2019ve been so patient. Leave the back door on the latch, Ray. Be polite.')],
  stop: 'The RV stops by itself. A man on the corner looks in at you, and his lips are moving. He\u2019s counting.', hint: 'Check the mirror. Then answer it.',
  after: [N('East Grand Avenue. The column stands in the middle of the road, white as a tooth, and the road goes around it.')],
  tower: [N('They get off without being told. They line up around the bottom of the tower with their buckets. The line goes all the way around. You walk it twice, and you can\u2019t find the front.'), K('Evening. You brought some more. The pipe\u2019s been gone since nineteen twelve, and I never have had the heart to tell them.'), R('So what are they waiting for?'), K('Same thing you are. For somebody to say how many are ahead of them.'), K('There\u2019s no stairs in there now. But something goes up and down. You can hear it count the steps, if you put your ear on the stone. You can do one thing here, son. Then go on home, whoever\u2019s going.')],
  ear: [N('The stone is cold, and it hums. A long way up, somebody is counting slowly, the way you\u2019d count stairs in the dark. It\u2019s Cody\u2019s voice. It says one. It waits. It says one again.'), K('It always sticks there.')],
  door: [N('The iron door comes up to your chest, and it opens like it was oiled today. They go in stooping, one at a time, with their buckets. You don\u2019t hear anybody reach the bottom, or the top, or each other.'), N('When the last one\u2019s in, one comes out. It has dry shoes on. It walks ahead of you to the RV, and it holds the door.')],
  salt: [N('You pour it in the first bucket you come to. It hisses, and then it\u2019s only water, clear, right up to the brim. She drinks, and she hands it along. It goes all the way around the tower, and it doesn\u2019t get any lower.'), N('Then there\u2019s nobody on the curb. There are buckets, upside down, the way you leave them when you\u2019re done for the day.'), K('Well. Look at that. A hundred years, and all anybody had to do was go first.')],
  dry: 'The packet\u2019s empty. They all watch you fold it up.',
  seat: [N('Back in the RV. The tower\u2019s behind you. Somebody has turned the mirror up to face the ceiling, and it was probably you.'), C('Ray. I\u2019ve been trying to do it in my head. How many of us are there?'), R('What do you mean, how many?'), C('I count me. Then I count you. Then I get to three, and I\u2019m not finished.')],
  heard: [C('When you had your ear on that thing, I could hear you breathing. From in here. I was counting it.')],
  shoes: [N('The back door hasn\u2019t latched since the tower. Something\u2019s sitting on the step with its feet hanging out, like a kid on a dock.')],
  empty: [N('There\u2019s a bucket on the floor behind your seat, upside down. When you hit a bump it rings, and it rings empty.')],
  sure: [N('You had it right every time tonight. It hasn\u2019t said a word since. You\u2019d feel better if it had.')], fixed: [P('You were wrong tonight, and I fixed it. I want you to remember which one of us fixed it.')],
  ask: 'Just say the number, Ray. I\u2019ll believe whatever you say.',
});
export const CHOICES = Object.freeze(['One', 'Two', 'Three']);
export const TITLES = Object.freeze(['North 20th Street', 'Old White', 'How many']);
export const ENDINGS = Object.freeze({
  one: { title: 'One', text: 'You say it, and you hear a door. You\u2019re standing on the shoulder with your hands at ten and two, holding nothing. The RV goes on up the road with its dome light on. There are two heads in it. One of them turns around, to see if you\u2019re waving.' },
  two: { title: 'Two', text: 'You say two, and then you say both names, and you don\u2019t hurry either one. Nothing argues. It\u2019s a long way to daylight, and Cody makes you do it again at every county line. When you stop for breakfast, the waitress brings two menus. You could kiss her.' },
  which: { title: 'Which two', text: 'You say two, and by the time you\u2019ve said it, it\u2019s true. The back door closes. Nobody talks for sixty miles. Somewhere past the river you notice that the man in the other seat is humming, and so are you. It\u2019s the same song. He started it.' },
  three: { title: 'Party of three', text: 'Cody lets his breath out, like a man who\u2019s been told it isn\u2019t his fault. \u201cOkay,\u201d he says. \u201cThree.\u201d In the morning there\u2019s a place with its lights off and one table laid. Three plates, three forks. The third chair is already pulled out, and it\u2019s warm.' },
});
/** Two is only safe if he kept count, and didn't let anything out. */
export const endingFor = (k, count, tower) => (k === 0 ? 'one' : k === 2 ? 'three' : count.right >= 3 && tower !== 'door' ? 'two' : 'which');
export const NIGHT = Object.freeze({ id: 2, name: 'Head Count', place: 'North 20th Street, Hyde Park and College Hill', darkness: 5, series: 'Black Salt, a night of the drive', blurb: 'There\u2019s an old white water tower on the north side of St. Louis with nothing inside it. People are waiting along the curb with buckets, and something in the RV wants to know how many are riding.', skill: 'Whatever number you say, it makes true, so count the ones who face you', titles: TITLES, endings: ENDINGS });
const cast = { 'The passenger': 'IT', 'The keeper': 'COUNT' };
export const LINES = Object.freeze([['', NIGHT.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[k === 'ask' ? 'Cody' : '', v]] : v)), ['', RULE], ...Object.values(DOOR).map((t) => ['', t]), ...FACES.flatMap((_, n) => [['', glass(n, false)], ['', glass(n, true)]]), ...ASKED.map((t) => ['IT', t]), ...Object.values(SAID).flat().map((t) => ['', t]), ...Object.values(ENDINGS).map((e) => ['', e.text])].map(([who, t]) => [cast[who] ?? who, t]));
