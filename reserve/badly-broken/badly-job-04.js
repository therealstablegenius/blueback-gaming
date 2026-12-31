/**
 * BADLY BROKEN, side job 4: BOTH SIDES. A job from before chapter one. RESERVE: not released, not on the site.
 * It has its own save. The RV survives, Ray and Cody are both still riding in it, and the six chapters and four endings are not touched.
 *
 * Place: the Missouri and Kansas state line in the West Bottoms, Kansas City, from West 9th Street south along State Line Road. Corners and block
 *   lengths: maps/streets/kc-west-bottoms.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The real road breaks off
 *   south of St. Louis Avenue, for tracks and viaducts, and takes up again farther down on the same line. The game follows the line straight
 *   through. The buildings, the pens, the barricades and the lot at the end are made up.
 *
 * History (true): Missouri became a state in 1821, with its western border a line due south from the middle of the mouth of the Kansas River. In
 *   1823 surveyors marked it, with a mound of dirt and rock at every mile. When the stockyards filled the West Bottoms, the state line ran
 *   through some of the livestock pens. (Read 26 Dec 2026.)
 *   https://kclibrary.org/node/25787 (1821, the mouth of the river, 1823)
 *   https://home.nps.gov/safe/learn/historyculture/upload/SAFE-Nine-Mile-Point-two-waysides.pdf (1823, a mound of dirt and rock at each mile)
 *   https://www.kcur.org/community/2014-09-26/things-you-may-not-have-known-about-the-kansas-missouri-state-line (the pens)
 * Fiction: the crate, anybody digging up a mound, the other RV, the hole, and the man with the shovels. No real mound, business or person is shown
 *   or named, and nothing here says one was ever moved.
 *
 * New rule: THE OTHER ONE. Across the state line there's another RV with another Ray and Cody. It does what you do, three seconds late, on the
 *   opposite side. The road keeps closing on one side or the other, so you have to change sides, and it's in the way. Speed up or brake to open
 *   some room, cross, and stay clear until it has crossed too. Touch it and you trade a Cody. One of them calls the RV "the bus".
 *
 * Rules and words only, no drawing (the scenes are badly-scene-04.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], O = (t) => ['Cody, across the line', t], S = (t) => ['The man with the shovels', t];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The state line, looking south from West 9th Street. Metres on OpenStreetMap: where State Line Road stops and starts, and what crosses the line. */
export const LINE = Object.freeze({ way: 'State Line Road', map: 'kc-west-bottoms', from: [-94.607085, 39.104444], marks: Object.freeze({ 'W 9TH ST': 0, 'ST LOUIS AVE': 331.3, 'W 14TH ST': 661.5, 'GENESSEE ST': 914.8 }), end: 1256.4, quits: 331.3, again: 914.8, over: Object.freeze({ 'S JAMES ST': 500.1, freeway: 614.4 }) });
/** Heading south: Kansas is on your right, Missouri is on your left. */
export const KANSAS = 1, MISSOURI = -1, LANE = 2.1;
/** Where the road is shut, and on which side. */
export const SHUT = Object.freeze([[165, KANSAS], [300, MISSOURI], [430, KANSAS], [555, MISSOURI], [735, KANSAS], [870, MISSOURI], [1010, KANSAS], [1150, MISSOURI]].map(([s, side]) => Object.freeze({ s, side })));
export const LATE = 3, LONG = 8, TOP = 15, SEE = 75;
/** The other RV. gap: metres you are ahead of it. x: where it is across the road. */
export class Other {
  constructor() { Object.assign(this, { t: 0, gap: 0, x: -LANE, past: [], hits: 0, hit: false, n: 0, spills: 0, clean: 0, seen: false }); }
  get beside() { return Math.abs(this.gap) < LONG; }
  /** Whether you've ended up with the other Cody. */
  get traded() { return this.hits % 2 === 1; }
  get next() { return SHUT[this.n] || null; }
  /** s: metres south. x: across the road, Kansas above zero. v: metres a second. Returns 'touch' | 'see' | 'shut' | 'past' | ''. */
  step(dt, s, x, v) {
    this.t += dt; this.past.push([this.t, x, v]); while (this.past.length > 1 && this.past[1][0] <= this.t - LATE) this.past.shift();
    const old = this.t < LATE ? [0, LANE, v] : this.past[0]; this.x += clamp(-old[1] - this.x, -4 * dt, 4 * dt); this.gap = clamp(this.gap + (v - old[2]) * dt - this.gap * 0.16 * dt, -30, 30);
    let e = ''; const close = this.beside && Math.abs(this.x - x) < 1.9; if (close && !this.hit) { this.hit = true; this.hits++; e = 'touch'; } else if (!close && (Math.abs(this.x - x) > 2.4 || !this.beside)) this.hit = false;
    const q = this.next; if (q) { if (s >= q.s - 5 && s <= q.s + 3 && x * q.side > -0.4) { this.n++; this.seen = false; this.spills++; return e || 'shut'; } if (s > q.s + 3) { this.n++; this.seen = false; this.clean++; return e || 'past'; } if (!this.seen && q.s - s < SEE) { this.seen = true; return e || 'see'; } } return e;
  }
}
export const WORDS = Object.freeze({
  open: [N('Kansas City. West 9th Street and State Line Road, a quarter to three in the morning. There\u2019s a wooden crate on the floor of the RV, about as big as a cooler, with a rope around it. It\u2019s full of dirt.'), C('We\u2019re hauling dirt.'), R('They said it\u2019s old dirt.'), C('So listen to this. When they made Missouri a state, they said it stops at a line. It starts at the mouth of the Kansas River, and it goes due south. Then in eighteen twenty-three they sent some surveyors out to go and find it. There wasn\u2019t anything here. So at every mile, they piled up a mound of dirt and rock, so a person could tell.'), R('Tell what?'), C('Which side he was on.'), N('You both look at the crate.'), C('Ray. Who goes and digs one of those up?'), R('It goes back tonight. We put it in the hole, we get paid, and we get rid of the RV.')],
  other: [N('The yellow line down the middle of the street is the state line. Missouri\u2019s on the left, and Kansas is on the right. You pull out on the Kansas side. Over on the Missouri side, an RV pulls out too.'), C('That\u2019s our dent. It\u2019s on the wrong side, but that\u2019s our dent. Ray, that\u2019s my jacket.')],
  rule: [C('Okay. It\u2019s us. It\u2019s us if we\u2019d started out on the other side. It does what we do, only three seconds late, and always across the line. So when the road\u2019s shut, don\u2019t just swing over. It\u2019s in the way. Gun it, or stand on the brake, and get some room. Then cross, and stay clear till it\u2019s crossed too. I don\u2019t think we ought to touch it.')],
  kansas: 'It\u2019s shut on the Kansas side. Get some room, and go left.', missouri: 'It\u2019s shut on the Missouri side. Get some room, and go right.',
  past: ['It didn\u2019t go around that. It went right through. There isn\u2019t one there, on its side.', 'We\u2019re okay. I saw me look over. I looked worried.', 'That was close. I could\u2019ve reached out and shaken my own hand.'],
  shut: 'You take it on the bumper. In the back, the crate slides, and some of the dirt goes out under the door.',
  touch: 'You touch, all the way down one side, and it doesn\u2019t make a sound. It\u2019s like swimming through a cold spot in a lake.', bus: 'Whoa. Did you feel that? You want me to drive the bus for a while?', rv: 'Whoa. I just lost about ten seconds, Ray. Is the RV all right?',
  quits: [N('State Line Road quits here. There are tracks in front of you, and gravel, and viaducts going over. The yellow line doesn\u2019t quit. It goes on across the gravel, as straight as a string. So do you.'), C('This was all stockyards. They say the state line ran right through some of the pens. You could have a cow that was in two states.'), R('How\u2019d they tell whose it was?'), C('I guess it depends which end you asked.')],
  window: [N('It comes up even with you, and the window slides down. It\u2019s Cody, across the line, with the wind in his hair. He has to holler.'), O('Hey, Ray! Ours got out! He quit! He\u2019s got a house and everything!')],
  still: { bus: 'I\u2019ve still got the bus, though!', rv: 'I\u2019ve still got the RV, though!' },
  who: [R('Then who\u2019s driving?'), N('He looks over at the other seat. He looks for a good long while. Then he rolls up his window.')],
  up: [N('You roll it up. You can see him through the glass, still telling you about it. He\u2019s so happy for you. He\u2019s showing you how big the yard is.')],
  again: [N('The pavement starts up again at Genessee Street, and there are warehouses on both sides. The other one\u2019s got its dome light on.'), C('I\u2019ve been watching me.'), R('What are you doing?'), C('The same as this. I\u2019m looking over here. Only I\u2019m not talking.'), N('You look. He\u2019s right. Over there, nobody\u2019s saying a word. They look like two people who\u2019ve just been told something.'), R('Don\u2019t wave at it.'), C('I didn\u2019t. He did.')],
  hole: [N('It\u2019s a weed lot, where the pavement ends. There\u2019s a hole in the ground, right on the line, with nice square sides. A man\u2019s standing over it with one boot in each state. He\u2019s got two shovels.'), S('You\u2019re late, on this side. On that side, you\u2019re early.'), C('Are you the one who\u2019s paying us?'), S('One of me is.')],
  full: 'It\u2019s all here. That\u2019s unusual. Most people lose some.', less: 'You spilled some. Well. Then there\u2019s a few feet of road back there that isn\u2019t anyplace, now.',
  back: [N('It goes in like it had never left. He tamps it down with the flat of the shovel, three times on one side, and three times on the other. All up and down the street, the dogs quit barking.'), S('There. Now everybody\u2019s where they are.')],
  over: [R('What if we set it a foot over?'), S('Which way?'), R('Whichever way has the house.'), N('He looks at you like you\u2019ve finally said something. He digs, and you pour, and he pats it down. It\u2019s only a foot. You feel it go by under your shoes, like somebody pulling a rug.'), S('They won\u2019t notice it on a map. They\u2019ll notice it at supper.')],
  pair: [N('Twenty minutes to four. The RV\u2019s sitting there with its door open and its dome light on. So is the other one, across the line. Cody\u2019s standing by the door of yours. Cody\u2019s standing by the door of his.')],
  home: 'Come on, Ray. Let\u2019s go home. I\u2019m about sick of this RV.', warm: 'Come on, Ray. Let\u2019s go home. I kept the bus warm for you.', both: 'They say it at exactly the same time. They look at each other, and then they look at you.',
  right: [N('He gets in, and he puts his feet up on the dash, and he says the heater stinks. You never were so glad to hear anybody complain.'), C('So now we get rid of it. Right?'), R('One more. Then we get rid of it.')],
  wrong: [N('He gets in. He does up his seat belt. He\u2019s never done that.'), O('Where to, Ray?'), N('Across the line, the dome light goes out in the other one. Somebody in there has started knocking on the glass.')],
});
export const ASKS = Object.freeze({
  window: ['', 'He\u2019s waiting for you to say something.', ['Ask him who\u2019s driving', 'Roll up the window']],
  hole: ['The man with the shovels', 'Where do you want it?', ['Put it back where it was', 'Set it a foot over']],
  pick: ['', 'Which one do you go home with?', ['The one who rode here with you', 'The one across the line']],
});
export const TITLES = Object.freeze(['State Line Road', 'The hole', 'Which one']);
export const GOALS = Object.freeze({ start: 'Take the crate south, down the state line', cross: 'Get some room, then change sides', hole: 'Take the crate to the man with the shovels', pick: 'Listen to the two of them' });
export const HINT = 'W for gas, S to brake, A and D to steer. It copies you three seconds late. Don\u2019t cross the line while it\u2019s beside you.', HINT_TOUCH = '\u25b2 for gas, \u25bc to brake, \u25c0 \u25b6 to steer. It copies you three seconds late. Don\u2019t cross the line while it\u2019s beside you.';
export const ENDINGS = Object.freeze({
  mile: { title: 'Where everybody is', text: 'You take the long way back, and Cody sleeps. There\u2019s nothing behind you, and there\u2019s nothing next to you. Every so often you move over, just to see, and the other lane is only a lane. It\u2019s the one job you ever did right. You keep looking over there anyway. You\u2019d gotten used to seeing how he was doing.' },
  bus: { title: 'Three seconds late', text: 'He\u2019s good company. He knows all the stories, and he laughs in the right places. One night there\u2019s an RV stopped next to you at a red light, with its dent on the wrong side. There\u2019s a man in the window with his hand flat on the glass, and he\u2019s saying something. Your light goes green. You pull away. He pulls away. You count, and it\u2019s three.' },
  foot: { title: 'A foot over', text: 'It was only a foot. But the front door sticks at your mother\u2019s house, and she says it always has. There\u2019s one more verse in a song you know. Cody\u2019s keeping a list, and it\u2019s up to four pages. It\u2019s all still here, he says. It\u2019s just that somebody picked everything up to look under it, and then put it back by eye.' },
  both: { title: 'Both sides', text: 'There\u2019s a house. It has a yard, and you know where all the light switches are. The man who lives there has your face, and he\u2019s done with all that. He\u2019s kind about it. He gives you both some coffee. Then he stands at the window, and he watches you walk back out to the bus. That\u2019s what you call it, now. You couldn\u2019t say when that started.' },
});
/** over: he set it a foot over. right: he went home with the one he came with. */
export const endingFor = (over, right) => (over ? (right ? 'foot' : 'both') : right ? 'mile' : 'bus');
/** pick: 0 the one by your door, 1 the one across the line. After an odd number of touches, yours is across the line. */
export const isRight = (pick, traded) => (pick === 0) !== traded;
const PUCK = { voice: 'am_puck', speed: 1.0, fire: 1.6 };
export const CAST = Object.freeze({ 'Cody, across the line': PUCK, 'By your door': PUCK, 'The man with the shovels': { voice: 'bm_george', speed: 0.92, fire: 1.35 } });
export const JOB = Object.freeze({ id: 4, name: 'Both Sides', place: 'State Line Road, West Bottoms, Kansas City', darkness: 10, series: 'Badly Broken, the time before that', blurb: 'The time before the hearse, it was a crate of dirt. Somebody had dug up a piece of the state line, and they wanted it put back by morning. So you drove it down the middle of the street, with Missouri on one side and Kansas on the other. And across the line, there was another RV, keeping up.', titles: TITLES, endings: ENDINGS, asks: Object.values(ASKS) });
const TOLD = ['shut', 'touch', 'both'], SHOVELS = ['full', 'less'];
/** [who, words on the screen, words said if they differ] */
export const LINES = Object.freeze([
  ['', JOB.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[TOLD.includes(k) ? '' : SHOVELS.includes(k) ? 'The man with the shovels' : 'Cody', v]] : k === 'past' ? v.map((t) => ['Cody', t]) : k === 'still' ? Object.values(v).map((t) => ['Cody, across the line', t]) : v)), ...Object.values(GOALS).map((t) => ['', t]), ['', HINT], ['', HINT_TOUCH, 'Up arrow for gas, down arrow to brake, left and right to steer. It copies you three seconds late. Don\u2019t cross the line while it\u2019s beside you.'],
]);
