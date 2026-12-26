/**
 * BLACK SALT, night 1: EMPTY POCKET. A night of the drive, between parts one and two of the trilogy. RESERVE: not released, not on the site.
 * It has its own save. It ends no story: Ray still owes, Cody is still in the other seat, and the trilogy's debt and endings are not touched.
 *
 * Place: South Broadway in Carondelet, St. Louis, from Fillmore Street south to Loughborough Avenue. Corners and block lengths:
 *   maps/streets/stl-carondelet.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the street
 *   straight. The houses, the stores and the lot at Loughborough are made up.
 *
 * History (true): Carondelet was founded as a village in 1767 and became part of St. Louis in 1870. Its old French nickname was Vide Poche,
 *   "empty pocket". Several explanations are told; one is that visitors from St. Louis went home with nothing left in theirs.
 *   https://www.stlouis-mo.gov/live-work/community/neighborhoods/carondelet/carondelet-overview.cfm (1767, 1870, Vide Poche)
 *   https://en.wikipedia.org/wiki/Carondelet,_St._Louis (the stories about the name)
 * Fiction: what stands at the corners, the table, the woman who keeps it, and every bargain. The thing in these games is invented. It isn't
 *   Vodou, or anybody's faith.
 *
 * New rule: POCKETS. Ray has five small things on him. At four corners the light goes red by itself and it asks for one, by describing it.
 *   Hand over the right thing and that is all it costs. The wrong thing, and it takes both. Or say your pockets are empty, which works only
 *   if it isn't in the RV with you, and the mirror tells the truth about that. Whatever goes takes a memory with it. Nothing here is money.
 *
 * Rules and words only, no drawing (the scenes are salt-scene-01.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], P = (t) => ['The passenger', t], K = (t) => ['The woman at the table', t];
/** South Broadway, looking south from Fillmore Street. Metres along the OpenStreetMap corners. */
export const BROADWAY = Object.freeze({ way: 'South Broadway', map: 'stl-carondelet', from: [-90.244696, 38.558889], marks: Object.freeze({ 'FILLMORE ST': 0, 'BOWEN ST': 202.4, 'IRON ST': 308.8, 'HOLLY HILLS AVE': 415.8, 'E SOPER ST': 522.3, 'MOTT ST': 629.7, 'HAVEN ST': 749.4, 'KRAUSS ST': 856.5, 'LOUGHBOROUGH AVE': 964.7 }) });
/** Where the light goes red. */
export const CORNERS = Object.freeze(['BOWEN ST', 'HOLLY HILLS AVE', 'MOTT ST', 'KRAUSS ST']);
export const ITEMS = Object.freeze([
  { id: 'lighter', name: 'The lighter', clue: 'The one that was warm a minute ago. I like how it keeps trying.', gone: 'Whose lighter was it? You can see the hands. You can\u2019t see who\u2019s on the other end of them.' },
  { id: 'quarter', name: 'Cody\u2019s lucky quarter', clue: 'The round one. Somebody gave you that so you\u2019d stop worrying.', gone: 'Cody\u2019s fingers quit tapping on the armrest. He used to do that with a coin.' },
  { id: 'note', name: 'Lena\u2019s note', clue: 'The one that talks. She pressed so hard it came through the other side.', gone: 'Lena wrote you something once. You remember that she pressed hard.' },
  { id: 'wishbone', name: 'The wishbone', clue: 'The one that used to be inside something. Two people pulled on it, and nobody won.', gone: 'There was a dinner. There were people at it. Every time you count the plates there\u2019s one less.' },
  { id: 'photo', name: 'The photograph', clue: 'The flat one. You\u2019re in it. You were happier, and you were thinner, and you were looking at somebody.', gone: 'You check the windshield for your own face. It\u2019s there. It\u2019s a little late.' },
]);
export const EMPTY = 'Say your pockets are empty';
/** What he has on him, and what he has said about it. */
export class Pockets {
  constructor(rng = Math.random) { const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; this.has = ITEMS.map((i) => i.id); this.order = mix(this.has); this.watching = mix([true, true, false, false]); this.at = -1; this.lost = []; this.lies = 0; this.caught = 0; }
  /** The next corner: what it wants, and whether it is in the RV with him. */
  corner() { this.at++; this.want = this.order.find((id) => this.has.includes(id)) || null; return { want: this.want, watching: this.watching[this.at], clue: ITEMS.find((i) => i.id === this.want)?.clue || BARE.ask }; }
  choices() { return [...ITEMS.filter((i) => this.has.includes(i.id)), { id: 'empty', name: EMPTY }]; }
  drop(ids) { for (const id of ids) if (this.has.includes(id)) { this.has = this.has.filter((q) => q !== id); this.lost.push(id); } }
  answer(id) {
    const n = this.lost.length, w = this.watching[this.at]; let how; if (!this.want) how = 'bare'; else if (id === this.want) { how = 'right'; this.drop([id]); } else if (id !== 'empty') { how = 'wrong'; this.drop([id, this.want]); } else if (w) { how = 'caught'; this.caught++; this.drop([this.want, this.order.find((q) => q !== this.want && this.has.includes(q))]); } else { how = 'lied'; this.lies++; } this.want = null; return { how, lost: this.lost.slice(n) };
  }
  /** Something comes back. */
  back(id = this.lost[0]) { if (!this.lost.includes(id)) return null; this.lost = this.lost.filter((q) => q !== id); this.has.push(id); return id; }
}
export const BARE = Object.freeze({ ask: 'Go on. Say it. I like it better when it\u2019s true.' });
export const SAID = Object.freeze({
  right: ['You hold it out the window. A hand takes it, carefully, the way you\u2019d take an egg.', 'It says thank you. It says it in the voice of somebody who used to have manners.'],
  wrong: ['It takes that. It\u2019s still holding out the other hand.'], lied: ['You tell it they\u2019re empty. It thinks about that. The light goes green.', 'You tell it no. Nobody\u2019s behind you to say different.'],
  caught: ['Something in the back of the RV laughs. It can count. It takes that one, and one for the lie.'], bare: ['It pats you down anyway. It isn\u2019t looking for anything. It just likes the pockets.'],
});
export const GLASS = Object.freeze({ yes: 'There\u2019s somebody standing in the back.', no: 'There\u2019s nobody in the glass but Cody.' });
export const RULE = 'It asks for what\u2019s in your pockets. You can say they\u2019re empty, but only when it isn\u2019t looking. The mirror knows.';
export const WORDS = Object.freeze({
  open: [N('South Broadway, in Carondelet, down at the south end of St. Louis. It\u2019s a quarter to four in the morning. Cody\u2019s in the other seat with his eyes open, and he hasn\u2019t blinked since Fillmore Street.'), C('This was its own town, you know that? Seventeen sixty-seven. The city didn\u2019t get it till eighteen seventy. The French had a name for it. Vide Poche.'), R('What\u2019s that mean?'), C('Empty pocket. They say folks came down here from St. Louis for the day, and went home without anything in theirs.'), R('Who told you that?'), P('Nobody told him.'), N('You\u2019ve got five things on you. A lighter. Cody\u2019s lucky quarter. Lena\u2019s note. A wishbone. A photograph. You don\u2019t know why you just counted them.')],
  stop: 'The light goes red. There\u2019s nobody on the cross street. There\u2019s somebody on the corner, with their hand out.', hint: 'Check the mirror. Then answer it.',
  after: [N('Loughborough Avenue. The light\u2019s green, and it stays green, like something that\u2019s had enough to eat.')],
  lot: [N('There\u2019s a lot on the corner with a long table in it, and a string of lights. It isn\u2019t here in the daytime.'), K('Come on in, baby. Don\u2019t mind him, he only carries for me. This is everything anybody ever lost on this street. He\u2019s real tidy about it.'), R('What do you want for it?'), K('Want? You can take one thing home. Everybody gets one. I\u2019ve been sitting here since there was a town, and I\u2019ve never once seen a man pick up his own.'), K('I\u2019ll tell you what I tell all of them. If it\u2019s warm, somebody\u2019s still holding on to the other end.')],
  own: [N('It\u2019s cold as a stone. You know it before you\u2019ve closed your hand. It\u2019s yours.'), K('Well, look at that. You looked.')], none: [N('You go down the whole table. There\u2019s nothing of yours on it. That ought to feel better than it does.'), K('Not yet, baby. I\u2019ll keep a place.')],
  warm: [N('A house key, on a loop of kitchen string. It\u2019s as warm as a mouth. When you close your hand, something at the other end pulls.'), P('Now you have a house. I\u2019ll show you which window.')],
  salt: [N('You pour it down the middle of the table, end to end. One at a time, every little thing on it goes cold.'), N('Up and down South Broadway, in the dark, people sit up in bed and say a name.'), K('You know he\u2019s only going to start again. He\u2019s got nothing but time. But that was kindly done.')],
  dry: 'The packet\u2019s empty. She pats your hand.',
  seat: [N('Back in the RV. The engine\u2019s running. You had the key in your hand the whole time you were at the table.'), C('Ray. Turn out your pockets.'), R('What for?'), C('I want to see what you\u2019ve got left. I want to see if any of it\u2019s me.')],
  photo: [N('You give him the photograph. There are two men in it, and one\u2019s you. He looks at it for a mile. Then he puts his thumb over the other one.'), P('There. That\u2019s a better likeness.')],
  bare: [N('You turn them out, both sides, till they hang off you like ears. There\u2019s a little salt, and it isn\u2019t yours. He watches it fall.'), C('That\u2019s okay. That\u2019s okay, Ray. I wouldn\u2019t have kept me either.')],
  some: [N('You turn them out on the dash. It\u2019s a small pile. He touches each thing with one finger, like he\u2019s checking a stove.'), C('I remember these. No. I remember you remembering them.')],
  key: [N('Then he finds the house key. He holds it up to his ear, and he smiles at somebody.')],
  trade: [P('Here\u2019s what I\u2019ll do. You can have back everything you lost tonight. I only want the one thing you never thought to count.'), R('What\u2019s that?'), P('What you were carrying it in.')], ask: 'Hold them out, Ray. Both of them. Palms up.',
});
export const CHOICES = Object.freeze(['Give it what you have left', 'Give it your hands', 'Keep them on the wheel']);
export const TITLES = Object.freeze(['South Broadway', 'The lost and found', 'Turn them out']);
export const ENDINGS = Object.freeze({
  give: { title: 'Empty pocket', text: 'It takes them one at a time, and it says thank you for each. By daylight you\u2019re the lightest man in Missouri. In a diner off the highway a girl asks what name to put on the order. You pat your coat, and you pat it again, and she waits.' },
  hands: { title: 'Ten and two', text: 'It\u2019s the smoothest drive you ever slept through. You wake up in the other seat with everything back in your pockets, right down to the wishbone. There\u2019s mud on the RV up to the door handles. There\u2019s a blister on your palm the shape of a shovel. You have a very good grip.' },
  keep: { title: 'What you kept', text: 'You drive until the sun\u2019s all the way up, and you don\u2019t let go once. Every light is green. You don\u2019t like how easy it is. When you finally look over, Cody\u2019s asleep, and he\u2019s breathing, and his hand is in your coat pocket. It\u2019s only holding on.' },
  bare: { title: 'Nothing to hold', text: 'You keep your hands on the wheel. It doesn\u2019t argue. It just starts asking you things, easy ones. What was your mother\u2019s name. What street was that. By the river you\u2019ve stopped guessing. By the state line it\u2019s telling you the answers, and they sound fine.' },
});
export const endingFor = (k, pockets) => (k === 0 ? 'give' : k === 1 ? 'hands' : pockets.has.length ? 'keep' : 'bare');
export const NIGHT = Object.freeze({ id: 1, name: 'Empty Pocket', place: 'South Broadway, Carondelet', darkness: 4, series: 'Black Salt, a night of the drive', blurb: 'The French called this end of St. Louis Vide Poche. Empty pocket. Ray has five small things on him, and eight blocks to go.', skill: 'Say your pockets are empty, but only when it isn\u2019t looking', titles: TITLES, endings: ENDINGS });
/** Everything it says, and whose voice it is: a speaker's name, '' for the narrator, IT for the thing in the other seat. */
const cast = { 'The passenger': 'IT', 'The woman at the table': 'GRANNY' };
export const LINES = Object.freeze([['', NIGHT.blurb], ...Object.values(WORDS).flatMap((v) => (typeof v === 'string' ? [['', v]] : v)), ['', RULE], ['', GLASS.yes], ['', GLASS.no], ['IT', BARE.ask], ...ITEMS.flatMap((i) => [['IT', i.clue], ['', i.gone]]), ...Object.values(SAID).flat().map((t) => ['', t]), ...Object.values(ENDINGS).map((e) => ['', e.text])].map(([who, t]) => [t === WORDS.ask ? 'IT' : cast[who] ?? who, t]));
