/**
 * BADLY BROKEN, side job 1: GREEN WAVE. A job from before chapter one. RESERVE: not released, not on the site.
 * In chapter one Cody says "That's what you said last time. And the time before that." The side jobs are those times. Each has its own
 * save. The RV always survives, Ray and Cody are always still riding in it, and the six chapters and four endings are not touched.
 *
 * Place: Westport Road, Kansas City, from Main Street southwest to Southwest Trafficway. Corners and block lengths:
 *   maps/streets/kc-westport.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the road straight.
 *
 * History (true): Westport was its own town, platted by John Calvin McCoy in the 1830s, and people bought what they needed there before going
 *   west. An estimated 10,000 emigrants bought their outfits in Westport in 1849 and 1850. Kansas City annexed it in 1897, and a court
 *   fight over that lasted until 1899.
 *   https://www.legendsofamerica.com/westport-missouri/ (the 10,000, and 1897)
 *   https://www.westporthistorical.com/westport-history (plat filed February 13, 1835; the trails; 1897 and the court case)
 * Fiction: which corners have a signal and how they are timed, the storefronts, the garage, the car behind, the man in the closet, and
 *   everybody who wants him. No real business is shown or named.
 *
 * New rule: THE WAVE. The signals are timed, and the speedometer lies. Hold the right speed and every light is green when you get to it.
 *   Too fast or too slow and it's red, and the camera over it has your plate. Stop, and the engine dies, and the car behind gets closer.
 *   Halfway along, the timing changes. And the one time you need to stop is the one thing the RV is bad at.
 *
 * Rules and words only, no drawing (the scenes are badly-scene-01.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], B = (t) => ['The man in the closet', t], G = (t) => ['The woman at the garage', t];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Westport Road, looking southwest from Main Street. Metres along the OpenStreetMap corners. */
export const WESTPORT = Object.freeze({ way: 'Westport Road', map: 'kc-westport', from: [-94.586193, 39.055261], marks: Object.freeze({ 'MAIN ST': 0, 'BALTIMORE AVE': 120.4, 'WYANDOTTE ST': 222.9, 'CENTRAL ST': 305.5, 'BROADWAY BLVD': 434.2, 'PENNSYLVANIA AVE': 528, 'MILL ST': 613.8, 'BRIDGER RD': 746, 'JEFFERSON ST': 823.3, 'CLARK AVE': 918.3, 'ROANOKE RD': 1037.5, 'SW TRAFFICWAY': 1101.4 }) });
export const LIGHTS = Object.freeze(['WYANDOTTE ST', 'BROADWAY BLVD', 'PENNSYLVANIA AVE', 'MILL ST', 'JEFFERSON ST', 'CLARK AVE', 'ROANOKE RD', 'SW TRAFFICWAY']);
/** Where he knocks: just past Broadway. */
export const KNOCK = 446;
/** A line of signals set for one speed. at: metres along the road. */
export class Wave {
  constructor({ speed = 11.2, period = 38, green = 0.2 } = {}) { Object.assign(this, { speed, period, green, s0: 0, t0: 0, gap: 90, photos: 0, stalls: 0, greens: 0, i: 0, dead: false, moving: false }); this.stops = LIGHTS.map((n) => ({ name: n, s: WESTPORT.marks[n] })); }
  /** Seconds between the middle of the green and now, at one corner. Below zero, the green is still coming. */
  off(s, t) { const p = this.period, x = (((t - this.t0) - (s - this.s0) / this.speed) % p + p) % p; return x > p / 2 ? x - p : x; }
  light(s, t) { const x = this.off(s, t), g = this.green * this.period; return Math.abs(x) > g ? 'red' : x > g - 2.4 ? 'amber' : 'green'; }
  /** The timing starts over from here: after a stall, and once when they change it. */
  set(s, t, speed = this.speed) { Object.assign(this, { s0: s, t0: t, speed }); }
  get next() { return this.stops[this.i] || null; }
  /** Call every frame. Returns 'photo' | 'green' as you go under one, 'stall' when the engine quits, or ''. */
  step(dt, s, t, v) {
    if (this.dead) { this.gap = Math.max(12, this.gap - 5 * dt); return ''; } if (v > 3) this.moving = true; this.gap = clamp(this.gap + (v - this.speed) * 0.55 * dt, 12, 140);
    if (this.moving && v < 1.1) { this.dead = true; this.moving = false; this.stalls++; return 'stall'; }
    if (this.next && s >= this.next.s) { const red = this.light(this.next.s, t) === 'red'; this.i++; if (red) { this.photos++; this.gap = Math.max(12, this.gap - 16); return 'photo'; } this.greens++; this.gap = Math.min(140, this.gap + 7); return 'green'; } return '';
  }
  /** It catches. The next light forgives you, because the timing is counted from here. */
  crank(s, t) { this.dead = false; this.moving = false; this.set(s, t + 4); }
  /** Is the car behind far enough back that nobody sees who gets out? */
  get clear() { return this.gap > 45; }
}
/** What Cody says about your speed. */
export const PACE = Object.freeze({ early: 'You\u2019re early. Ease off.', late: 'You\u2019re late. Give it some.', good: 'That\u2019s it. That\u2019s the pocket. Stay there.' });
export const pace = (off) => (off < -5 ? 'early' : off > 5 ? 'late' : 'good');
export const WORDS = Object.freeze({
  open: [N('Kansas City. Westport Road, twenty minutes to two in the morning. The bars are letting out the last of the brave. This is before the turnaround, before the levee, before any of it. This is the time before that.'), C('Speedometer\u2019s stuck on forty.'), R('It\u2019s always on forty.'), C('Then listen. These lights are timed. You find the speed, you get every one of them green. You miss it, there\u2019s a camera on each pole and we\u2019re in the scrapbook. And don\u2019t stop. It won\u2019t start again.'), R('What are we carrying?'), C('A closet. The man said drive the RV from here to a garage past the Trafficway. He said the closet\u2019s locked and it\u2019s none of ours.')],
  wagons: [C('You know this was its own town? People came here to get ready to go west. Wagons, mules, all of it. They figure ten thousand of them bought their outfits here in two years. Eighteen forty-nine and eighteen fifty.'), R('And?'), C('And I bet not one of them ever had to jump-start an ox.')],
  knock: [N('Something knocks. Three times, and polite. It\u2019s coming from inside.'), C('Ray. That\u2019s the closet.'), B('Fellas? I can hear you. I\u2019m not going to yell. I just want you to know there\u2019s a person in here.'), R('Who are you?'), B('I keep books. I kept them for some people, and I kept them right, and that turned out to be the trouble. You don\u2019t have to know any more than that. It\u2019s better if you don\u2019t.')],
  changed: 'It\u2019s two o\u2019clock. They change the timing at two. Slower now.',
  stopGoal: 'Stop anywhere. Then get it started again', stopSay: 'If the car behind us is close, they\u2019ll see him. Lose them first. Get back in the green.',
  out: [N('The engine dies. In the quiet you can hear him breathing through the slats. Cody gets the closet lock open with a butter knife.'), B('My legs are asleep. Give me a second. Give me one second.')],
  clear: [N('He\u2019s a small man in a good coat with one shoe. He stands in the road and looks both ways, like his mother taught him.'), B('I won\u2019t remember your faces. That\u2019s the nicest thing I know how to do for anybody.'), N('He goes up the alley. Nobody\u2019s lights are on him.')],
  seen: [N('He\u2019s a small man in a good coat with one shoe. He gets as far as the curb. Then the headlights behind you come up bright, and stay bright.'), B('Oh. Okay.'), N('A door opens back there, and doesn\u2019t slam. It clicks. Somebody was raised right.'), C('Start it, Ray. Start it. Don\u2019t look at it, start it.')],
  missed: [C('That was the Trafficway. You were going to stop.'), R('I was going to stop.'), B('That\u2019s all right. People mostly are.')],
  photo: 'It got the plate.', stall: 'It quit. Turn the key.', near: 'They\u2019re right behind us, Ray.',
  garage: [N('Past the Trafficway there\u2019s a garage with its door up and one light on. A woman is standing by a chair with a clipboard. There\u2019s a drain in the floor, and somebody\u2019s already hosed it.'), G('You\u2019re two minutes late. Is he upset?')],
  empty: [N('She opens the closet herself. She looks at the inside of the door for a good while.'), G('Huh. Now, I\u2019m going to ask one time, and I\u2019m going to write down whatever you say.')],
  told: [R('I let him out. That was me. He\u2019s got nothing to do with it.'), G('See, I appreciate that. Do you know how seldom I get to write down something true?'), N('She writes for longer than the sentence was.')],
  lied: [R('It was empty when we got it.'), G('All right.'), N('She writes that down. Then she reads it back to you, in your own voice, a little too well.'), C('Why\u2019d she look at me when you said it?')],
  full: [N('She doesn\u2019t come any closer. She nods at the closet, and at the chair under the light.'), G('Just as far as the chair. Then you\u2019re paid, and you were never here, and I was never here, and he\u2019s the only one who was.')],
  walk: [N('He walks fine. He holds on to your sleeve like you\u2019re helping him across a street.'), B('You have a nice night, son. I mean it. Somebody ought to.'), N('The door comes down behind you. It\u2019s a very quiet door.')],
  run: [N('You put it in gear with her still standing there. She doesn\u2019t run after you. She looks at her watch, and writes down the time.'), B('That was kind. That was really dumb, but it was kind.')],
  lot: [N('Half past four. A gravel lot down by the river. Cody\u2019s got the gas can out before you\u2019ve stopped rolling.'), C('You said it. After this one, we torch it.'), N('Two gallons, front to back. It runs out from under the door. All it needs is somebody to mean it.')],
  door: [N('You go in one last time, and you look at the closet door. The inside of it. There are marks at the bottom, low down, where a man would reach if he was sitting. Sets of five.'), N('You count a hundred and eleven. They aren\u2019t all the same hand.'), R('Cody. How long did we say we\u2019ve had this thing?')],
  strike: [N('It lights on the first try. You hold it until it gets to your fingers. The wind comes up off the river and takes it, gently, like somebody pinching out a candle.'), C('Again.'), R('That was the last one.'), C('There\u2019s a whole book there, Ray. I can see the book.')],
  wait: [R('We need it Thursday.'), C('For what?'), R('One more. Then we torch it.'), N('He screws the cap back on the can. He does it slowly, so you\u2019ll have time to say something.')],
});
export const ASKS = Object.freeze({
  knock: ['The man in the closet', 'So what do you think you\u2019ll do?', ['Stop and let him out', 'Keep driving']],
  empty: ['The woman at the garage', 'Who opened it?', ['Tell her you did', 'Say it was always empty']],
  full: ['The woman at the garage', 'Whenever you\u2019re ready.', ['Walk him to the chair', 'Drive off with him']],
  match: ['Cody', 'Well? You\u2019ve got the matches.', ['Strike one', 'Not tonight']],
});
export const TITLES = Object.freeze(['Westport Road', 'The garage', 'The gas can']);
export const GOALS = Object.freeze({ start: 'Find the speed of the lights', crank: 'Turn the key until it catches', garage: 'Go and see what she wants', lot: 'Look in the closet, then decide' });
export const HINT = 'Hold W to speed up. Let go to slow down. Never stop.', HINT_TOUCH = 'Hold \u25b2 to speed up. Let go to slow down. Never stop.';
export const ENDINGS = Object.freeze({
  free: { title: 'One shoe', text: 'You never hear what happened to him, and you decide that\u2019s good news. In the spring there\u2019s an envelope under the wiper, no stamp, and in it every mile you drove that night, added up in a very neat hand. It comes out right. There\u2019s a line at the bottom for what you owe, and he\u2019s left it blank.' },
  seen: { title: 'It clicks', text: 'You get paid anyway. All of it, in an envelope with a smiley face, because the job was to bring him where they could reach him, and you did. Cody can\u2019t hear a car door close now without saying what kind. He\u2019s always right. He says the quiet ones are the expensive ones.' },
  paid: { title: 'As far as the chair', text: 'It\u2019s the easiest money you ever made, and it spends like any other. But you notice you\u2019ve started walking old people across streets. They thank you. They hold on to your sleeve. Every one of them tells you to have a nice night, and you wait for the door.' },
  rode: { title: 'Room for one more', text: 'He won\u2019t get out. You try at a diner, and at a bus station, and at a church with its lights on. He\u2019s very polite about it. He says it\u2019s the only door he knows the inside of. On the third morning the closet\u2019s empty, and still locked, and there\u2019s one more mark.' },
});
/** left: 'clear' | 'seen' | '' if he's still in there. pick: what you did at the garage. */
export const endingFor = (left, pick) => (left === 'clear' ? 'free' : left === 'seen' ? 'seen' : pick === 0 ? 'paid' : 'rode');
export const CAST = Object.freeze({ 'The man in the closet': { voice: 'am_liam', speed: 0.94, fire: 1.35 }, 'The woman at the garage': { voice: 'af_river', speed: 0.92, fire: 1.3 } });
export const JOB = Object.freeze({ id: 1, name: 'Green Wave', place: 'Westport Road, Kansas City', darkness: 7, series: 'Badly Broken, the time before that', blurb: 'Before the turnaround there was another job, and Ray said the same thing after it. Every light on Westport Road is timed, the speedometer lies, and somebody is knocking from inside the closet.', titles: TITLES, endings: ENDINGS, asks: Object.values(ASKS) });
/** [who, words on the screen, words said if they differ] */
export const LINES = Object.freeze([
  ['', JOB.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[k === 'stopGoal' ? '' : 'Cody', v]] : v)), ...Object.values(PACE).map((t) => ['Cody', t]), ...Object.values(GOALS).map((t) => ['', t]), ['', HINT], ['', HINT_TOUCH, 'Hold the up arrow to speed up. Let go to slow down. Never stop.'],
]);
