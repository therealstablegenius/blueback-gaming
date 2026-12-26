/**
 * ALES CIRCLE, tape 1: THE ROPE. A tape from before chapter one. RESERVE: not released, not on the site.
 * Marcus mailed Elena a box of tapes the week before the voice memo, one city on each, no letter. The side chapters are those tapes. Each has its
 * own save and one vehicle with one rule that ordinary vehicles don't have. No tape finds Marcus: chapter one still starts with him missing,
 * and the eight chapters and two endings are not touched.
 *
 * Place: California Street, San Francisco, from Fillmore Street east to Franklin Street. Corners and block lengths:
 *   maps/streets/na-san-francisco.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the street
 *   straight and flat. The real one isn't flat. The houses are made up.
 *
 * History (true): The California Street cable line opened on April 10, 1878, from Kearny Street to Fillmore Street. In May 1879 it was
 *   extended west to Central Avenue, now Presidio Avenue. In the 1950s it was cut back to Van Ness Avenue, one block past Franklin, where
 *   it still ends. So there have been no cable cars on these seven corners since. The cars have no engine: a grip takes hold of a cable
 *   that runs under the street at a constant 9.5 miles an hour, and lets go of it to stop.
 *   https://cable-car-guy.com/html/ccsfcsc.html (1878, 1879, the cut back to Van Ness: May 16, 1954)
 *   https://cablecarmuseum.org/co-california-st.html (April 10, 1878; May 1879)
 *   https://www.streetcar.org/wheels-motion/cable-cars-work/ (no engine, the grip, 9.5 miles an hour)
 * Fiction: the car that is still running there, whoever is on the corners, what is on the rope, and the room at the end of it. No real
 *   operator is shown or named.
 *
 * New rule: THE ROPE. The car has no engine. You take the rope or you let go. Something is coming up the rope behind you, hand over hand,
 *   faster than you are. If you're holding when it goes under, it holds you. If you let go too long, the car stops, and when it stops,
 *   somebody gets on.
 *
 * Rules and words only, no drawing (the scenes are ales-tape-scene-01.js).
 */
const E = (t) => ['Elena', t], M = (t) => ['Marcus', t], N = (t) => ['', t], K = (t) => ['The conductor', t];
/** California Street, looking east from Fillmore Street. Metres along the OpenStreetMap corners. */
export const CALIFORNIA = Object.freeze({ way: 'California Street', map: 'na-san-francisco', from: [-122.433857, 37.788909], marks: Object.freeze({ FILLMORE: 0, WEBSTER: 146.7, BUCHANAN: 293.2, LAGUNA: 439.7, OCTAVIA: 586, GOUGH: 732.5, FRANKLIN: 879.1 }) });
/** 9.5 miles an hour, in metres a second. */
export const ROPE = 4.247, CLIMB = 7.2, REACH = 2.6;
/** Where each pair of hands starts up the rope behind you, in metres along the street, and how far back it is then. */
export const HANDS = Object.freeze([70, 215, 360, 520, 665, 800].map((at) => Object.freeze({ at, back: 38 })));
export class Car {
  constructor() { Object.assign(this, { s: 0, v: 0, held: false, riders: 0, hands: null, n: 0, passed: 0, taken: 0, grabbed: 0, still: true, t: 0 }); }
  /** Take the rope, or let go of it. While something has hold of you, letting go is a pull that takes more than one try. */
  grip() { if (this.grabbed > 0) { this.grabbed--; if (!this.grabbed) { this.held = false; this.hands = null; return 'loose'; } return 'pull'; } this.held = !this.held; if (this.held) this.still = false; return this.held ? 'take' : 'drop'; }
  /** Metres from the hands to you. Null when the rope is empty. */
  get behind() { return this.hands === null ? null : this.s - this.hands; }
  /** Returns what happened: 'hands' | 'under' | 'past' | 'caught' | 'board' | ''. */
  step(dt) {
    this.t += dt; const want = this.grabbed ? CLIMB : ROPE; if (this.held) this.v += (want - this.v) * Math.min(1, dt * 1.6); else this.v = Math.max(0, this.v - (0.34 + this.riders * 0.05) * dt); this.s += this.v * dt; let out = '';
    if (this.hands === null && this.n < HANDS.length && this.s >= HANDS[this.n].at) { this.hands = this.s - HANDS[this.n].back; this.n++; out = 'hands'; }
    if (this.hands !== null && !this.grabbed) { const was = this.behind; this.hands += CLIMB * dt; const now = this.behind; if (Math.abs(now) < REACH) { if (this.held) { this.grabbed = 3; this.taken++; out = 'caught'; } else if (was >= REACH) out = 'under'; } else if (now <= -REACH) { this.hands = null; this.passed++; out = 'past'; } } else if (this.grabbed) this.hands = this.s;
    if (this.v === 0 && !this.held && !this.still) { this.still = true; this.riders++; out = 'board'; } return out;
  }
}
/** What it takes, one at a time, when it has hold of you. */
export const TAKEN = Object.freeze(['You had his phone number by heart. You reach for it, and it\u2019s a dial tone.', 'There was a song he used to sing while he drove. You know there was. You can hear the windshield wipers keeping time to it.', 'What color was his jacket? You\u2019re looking right at him. What color is it?', 'You try to remember him small. There\u2019s a boy on a bicycle. He turns around, and it\u2019s nobody.', 'You know you have a brother. You read it on the box.', 'You look at the man in the back with the camera, and you wonder who let him on.']);
/** Who gets on when it stops. */
export const BOARDS = Object.freeze(['The car stops. Somebody in yellow gets on, and sits down, and folds their hands.', 'It stops again. The step dips. They sit next to the first one, close, like family.', 'Another one. They never look at each other. None of them has paid, and you find you were about to ask.', 'They\u2019re standing now. One of them has a hand on the strap over your head.']);
export const CALLS = Object.freeze({ hands: 'Something\u2019s on the rope. Hand over hand.', under: 'It\u2019s going by, right under your shoes. Don\u2019t take hold yet.', past: 'It\u2019s past. Take the rope.', caught: 'It has the rope, and it has you. Pull loose!', loose: 'It lets go. It wasn\u2019t finished. It got what it came for.' });
export const RULE = 'The rope never stops. You take it, or you let go. When the hands come by, let go.';
export const WORDS = Object.freeze({
  room: [N('The week before the memo. A box came in the mail with Marcus\u2019s writing on it. It\u2019s packed to the lid with tapes, and there\u2019s no letter. There\u2019s a city on every one, in marker, and under the city there\u2019s one word.'), E('San Francisco. Rope. That\u2019s all it says. He never could label a tape.'), N('Your editing room, two in the morning. The coffee has a skin on it. The machine is already on.')],
  play: [N('It isn\u2019t snow on the screen. It\u2019s fog. The tape hums a note, and you feel it in your feet.'), E('Marcus? What did you get yourself into out there?'), M('Okay. It\u2019s rolling. El, if you\u2019re watching this, don\u2019t sit so close.'), N('You weren\u2019t sitting that close.')],
  car: [N('California Street at Fillmore. There\u2019s a cable car standing in the fog with its lamps lit. There\u2019s track under it. There hasn\u2019t been track here in your lifetime.'), M('So here\u2019s the thing. The line opened in eighteen seventy-eight, and it ran right to this corner. They cut it back in the fifties. Nothing\u2019s come past Van Ness since. So what am I looking at?'), E('Who\u2019s driving it?'), M('That\u2019s the other thing. A cable car hasn\u2019t got an engine. There\u2019s a rope under the street, and it never stops moving, and all you do is hold on to it. Nine and a half miles an hour. Somebody took this street\u2019s rope out before we were born, El. Put your hand on the lever.'), N('You put your hand on the lever, in your editing room, and it\u2019s cold, and it\u2019s pulling.')],
  webster: 'They\u2019re on the corners. They\u2019ve been waiting so nicely.', buchanan: 'I counted the posts. I\u2019ve got the same block twice.', laguna: 'You can\u2019t see it, but the slot in the street is breathing.',
  octavia: [N('Octavia Street. There\u2019s somebody on the corner with a camera on his shoulder and one hand up.'), E('Marcus, that\u2019s you. You\u2019re on the corner.'), M('No, I\u2019m back here. I\u2019m right behind you, El. I\u2019m holding the camera.'), N('They have the same voice. They both sound cold.')],
  stop: [N('You let go. The car rolls up to him as gently as a boat. He gets on. He smells like rain, and he sits down behind you, next to himself.'), M('Thanks, El. I thought you were going to go right by me.'), N('You don\u2019t turn around. You\u2019re almost sure which one said it.')],
  pass: [N('You hold on. He walks alongside for a while, and then he jogs, and then he isn\u2019t trying anymore.'), M('That\u2019s okay. That\u2019s what I would have done.'), N('It\u2019s only when he\u2019s gone that the seat behind you creaks, the way a seat does when somebody gets up.')],
  franklin: [N('Franklin Street. One more block and there\u2019s real track, and real people, and morning. The car doesn\u2019t go that way. The street goes down, and it takes you with it.'), K('End of the line, please. Everybody holds on at the end of the line.')],
  wheels: [N('A room under the street. There are wheels in it taller than houses, turning, and the rope goes around them and away into the dark. It doesn\u2019t come from a motor. You can follow it with your eyes. It comes from people.'), N('They\u2019re standing in a row in their yellow coats, as far back as the light goes. They pass it along, hand over hand.'), K('It has to be kept moving, miss. If it stops, everything that\u2019s holding on to it finds out.')],
  full: 'The ones you brought get down off the car, and take their places without being told.', none: 'You didn\u2019t bring anybody. He looks past you at the empty seats, and he makes a mark on a card.',
  marcus: [M('I filmed this room for six hours, El. Do you know what\u2019s on the tape? You. Sitting too close.'), M('There\u2019s a place in the row. I think that\u2019s mine. I think I was only keeping the camera steady until you got here.')],
});
export const ASKS = Object.freeze({ octavia: ['Marcus', 'El. Are you going to stop for me?', ['Let go, and stop for him', 'Hold on, and don\u2019t look']], rope: ['The conductor', 'It\u2019s going by, miss. What will you do with it?', ['Cut the rope', 'Take hold', 'Stop the tape']] });
export const TITLES = Object.freeze(['The box', 'California Street', 'The end of the line']);
export const GOALS = Object.freeze({ room: 'Put the tape in the machine', ride: 'Ride the rope to Franklin Street', wheels: 'Go down to the rope' });
export const ENDINGS = Object.freeze({
  cut: { title: 'Slack', text: 'It parts with a sound like a word. All down the row the hands come up empty, and every one of them looks at you, and not one of them is angry. In your editing room the tape has run off the reel and is lying across the floor. It goes under the door. You pull on it, a little. Something pulls back, a little, to be polite.' },
  hold: { title: 'Hand over hand', text: 'It\u2019s warm. Nobody told you it would be warm. You pass it to the left, and somebody passes it to you, and it isn\u2019t hard at all. In the morning a man comes about the rent. He finds the machine on, and a tape in it, and he watches the whole thing standing up. It\u2019s very well shot. There\u2019s a place at the end of the row.' },
  stop: { title: 'Stop', text: 'The screen goes black, and there you are in it, in your own chair, in your own room. You sit and get your breath. Then you see that you can count them, in the glass, behind you. They\u2019ve folded their hands. They\u2019re waiting so nicely. There\u2019s the rest of the box to get through, and you know now why he didn\u2019t write a letter.' },
  full: { title: 'Full car', text: 'You press the button, and the picture stops, and the humming doesn\u2019t. There isn\u2019t room to stand up. There are coats on both sides of you, wet through, and somebody has a hand on the strap over your head. The chair rocks a little. Then it finds the rope. Nine and a half miles an hour, all night, past the same seven corners.' },
});
/** riders: how many got on, him included. */
export const endingFor = (pick, riders) => (pick === 0 ? 'cut' : pick === 1 ? 'hold' : riders >= 3 ? 'full' : 'stop');
export const TAPE = Object.freeze({ id: 1, name: 'The Rope', place: 'California Street, San Francisco', darkness: 9, series: 'Ales Circle, a tape', blurb: 'The week before the memo, Marcus mailed his sister a box of tapes. On this one there\u2019s a cable car, on a street that hasn\u2019t had one since the fifties, and it\u2019s holding on to something.', titles: TITLES, endings: ENDINGS });
/** Everything it says, and whose voice it is. Elena reads as SIMONE, the conductor as IT; the voices are in deploy/narrate-lines.mjs. */
const cast = { Elena: 'SIMONE', Marcus: 'MARCUS', 'The conductor': 'IT' }, HIS = ['webster', 'buchanan', 'laguna'];
export const LINES = Object.freeze([['', TAPE.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[HIS.includes(k) ? 'Marcus' : '', v]] : v)), ['', RULE], ...Object.values(CALLS).map((t) => ['', t]), ...TAKEN.map((t) => ['', t]), ...BOARDS.map((t) => ['', t]), ...Object.values(ASKS).map(([w, t]) => [w, t]), ...Object.values(GOALS).map((t) => ['', t]), ...TITLES.map((t) => ['', t]), ...Object.values(ENDINGS).flatMap((e) => [['', e.title], ['', e.text]])].map(([w, t]) => [cast[w] ?? w, t]));
