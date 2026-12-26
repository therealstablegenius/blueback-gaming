/**
 * BADLY BROKEN, side job 3: IN TOW. A job from before chapter one. RESERVE: not released, not on the site.
 * It has its own save. The RV survives, Ray and Cody are both still riding in it, and the six chapters and four endings are not touched.
 *
 * Place: Pershing Road, Kansas City, from West Pennway east past Union Station and Main Street, then round to Gillham Road. Corners and block
 *   lengths: maps/streets/kc-crossroads.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the road
 *   straight and flat. The real one bends south after McGee Street.
 *
 * History (true): Union Station opened on October 30, 1914. The clock in its Grand Hall has a face six feet across. In 1945, its busiest year,
 *   678,363 travelers came through.
 *   https://unionstation.org/100-years-of-kansas-city-history/ (the opening day, the record of 678,363)
 *   https://en.wikipedia.org/wiki/Kansas_City_Union_Station (the opening day, the six-foot clock, 678,363 in 1945)
 *   https://kcyesterday.com/articles/union-station (the same three)
 * Fiction: the hearse, the man in it, everybody who gets in with him, the cars that follow, the chapel and the yard. No real funeral, chapel,
 *   business or person is shown or named, and nothing here happened at the station.
 *
 * New rule: THE CHAIN. You're towing something heavy that has a driver but no engine. He can only see your brake lights, so he brakes a second
 *   after you do and stays on a second longer. Lean on the brake and he runs into you. Pull away while the chain is loose and it snatches.
 *   Three links are all you can lose. And at the crossings you have to be under ten miles an hour, or whoever's crossing gets in with him.
 *
 * Rules and words only, no drawing (the scenes are badly-scene-03.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], D = (t) => ['The man in the hearse', t], W = (t) => ['The woman with the book', t];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Pershing Road, looking east from West Pennway. Metres along the OpenStreetMap corners. */
export const PERSHING = Object.freeze({ way: 'Pershing Road', map: 'kc-crossroads', from: [-94.591568, 39.083404], marks: Object.freeze({ 'W PENNWAY': 0, 'KESSLER RD': 465, 'MAIN ST': 652.1, 'GRAND BLVD': 859.6, 'MCGEE ST': 962.2, 'GILLHAM RD': 1259.1 }) });
/** The bridge at the west end, and the front of the station, on the left between Kessler and Main. */
export const BRIDGE = Object.freeze({ from: 47, to: 379 }), STATION = Object.freeze({ from: 485, to: 605 });
/** The chain in metres; under ten miles an hour in metres a second; how hard is too hard. */
export const CHAIN = 5, WALK = 4.47, SNATCH = 1.7, BUMP = 1.1;
/** Where somebody's waiting to cross. */
export const CROSS = Object.freeze(['KESSLER RD', 'MAIN ST', 'GRAND BLVD', 'MCGEE ST']), SEE = 85;
/** The RV, and what's behind it. */
export class Tow {
  constructor() { Object.assign(this, { t: 0, v: 0, u: 0, gap: 4.7, links: 3, bumps: 0, snatches: 0, riders: 0, by: 0, n: 0, free: false, tight: false, touching: false, late: 0.8, lights: [], warned: false }); }
  /** How many metres of chain are lying on the road. */
  get loose() { return this.free ? 0 : Math.max(0, CHAIN - this.gap); }
  get next() { return this.n < CROSS.length ? { name: CROSS[this.n], s: PERSHING.marks[CROSS[this.n]] } : null; }
  /** Is he braking? He saw your lights a moment ago, and he's slow to let go. */
  get his() { return this.lights.some((q) => q <= this.t - this.late && q >= this.t - this.late - 0.5); }
  together() { const m = 2, h = 1 + this.riders * 0.12; this.v = this.u = (this.v * m + this.u * h) / (m + h); }
  lose() { if (this.free) return false; this.links--; if (this.links <= 0) { this.free = true; return true; } return false; }
  /** go: 1 gas, -1 brake. s: metres along the road. Returns 'snatch' | 'tight' | 'bump' | 'broke' | 'see' | 'by' | 'aboard' | ''. */
  step(dt, s, go) {
    this.t += dt; let e = ''; const brake = go < 0 && this.v > 0.05; if (brake) this.lights.push(this.t); while (this.lights.length && this.lights[0] < this.t - this.late - 0.6) this.lights.shift();
    this.v = clamp(this.v + (go > 0 ? 1.5 * (1 - this.v / 12) : go < 0 ? -2.6 : -0.3) * dt, 0, 12);
    if (this.free) { this.u = this.v; this.gap += (4.2 - this.gap) * Math.min(1, dt); }
    else {
      this.u = Math.max(0, this.u + (this.his ? -2.5 : -0.22) * dt); this.gap += (this.v - this.u) * dt;
      if (this.gap >= CHAIN && this.v >= this.u) { const j = this.v - this.u; this.gap = CHAIN; if (!this.tight) { this.tight = true; e = 'tight'; if (j > SNATCH) { this.snatches++; e = this.lose() ? 'broke' : 'snatch'; } } this.together(); } else if (this.gap < CHAIN - 0.12) this.tight = false;
      if (this.gap <= 0) { const j = this.u - this.v; this.gap = 0; if (j > 0) { if (!this.touching && j > BUMP) { this.bumps++; e = this.lose() ? 'broke' : 'bump'; } this.together(); } this.touching = true; } else if (this.gap > 0.4) this.touching = false;
    }
    const q = this.next; if (q) { if (s >= q.s) { this.n++; this.warned = false; if (this.v > WALK) { this.riders++; return e === 'broke' ? e : 'aboard'; } this.by++; return e || 'by'; } if (!this.warned && q.s - s < SEE) { this.warned = true; return e || 'see'; } } return e;
  }
}
export const WORDS = Object.freeze({
  open: [N('Kansas City. The west end of Pershing Road, ten minutes past three in the morning. There\u2019s a hearse behind the RV, on sixteen feet of chain. It doesn\u2019t run. It\u2019s very clean.'), C('Is there anybody in it?'), R('They said no.'), C('Then who\u2019s got the wheel?'), N('You look in the mirror. There\u2019s a man sitting up straight behind the windshield, in a black suit and white gloves. He lifts two fingers off the wheel, to say whenever you\u2019re ready.'), R('It goes to a chapel out by Gillham Road. We unhook it, we get paid, and we get rid of the RV.')],
  chain: [C('Okay. He\u2019s got brakes and no engine, and all he can see is our brake lights. So he\u2019s always going to be a second behind you. Don\u2019t lean on the pedal. Touch it, let him catch up, and touch it again. And when the chain\u2019s lying on the road, go easy till it comes up tight. It\u2019s a chain, Ray. It holds a grudge.')],
  see: 'Somebody\u2019s crossing. Slow down for her. Real slow.', by: 'She waited till we were past. She waved at him, not at us.',
  aboard: 'She didn\u2019t go around. She got in the back, with him.', two: 'There goes another one. He\u2019s holding the door for them, and we\u2019re still moving.', three: 'That\u2019s three back there. They\u2019re all sitting up.', four: 'That thing\u2019s getting heavy, Ray. How many does it seat?',
  snatch: 'That\u2019s a link gone. Take it up slow.', bump: 'He\u2019s in our bumper. That cost us a link.', last: 'One link left. It\u2019s down to one.', loose: 'Chain\u2019s on the road. Easy.',
  broke: [N('The chain lets go with a sound like somebody dropping a drawer of knives. You see the end of it skate off under a parked car.'), C('Okay. Well, that\u2019s the job. We lost it.'), N('You look in the mirror. It\u2019s right where it was, sixteen feet back. It hasn\u2019t slowed down at all.')],
  station: [N('Union Station goes by on the left, as long as a city block, with every window dark but one.'), C('You know there\u2019s a clock in there with a face six feet across? They opened the place in nineteen fourteen. In nineteen forty-five, they had better than six hundred and seventy-eight thousand people come through in one year.'), R('Where\u2019d they all go?'), C('Home, mostly. I think that was the idea.')],
  horn: [N('Behind you, the hearse taps its horn. It\u2019s one time, and it\u2019s polite. You stop, and he walks up to your window with his hat in his hands.'), D('I\u2019m sorry to be a bother. It\u2019s cold back there, and they\u2019ve started to talk. I wondered if I could ride up here with you boys.'), C('Who\u2019s started to talk?')],
  front: [N('He sits down on the edge of the bed with his hat on his knees.'), D('I\u2019ve made this drive for a good many people. I\u2019ve never once been in front.'), N('You pull out. The hearse pulls out after you, nice and straight.'), C('Ray. He\u2019s in here. So who\u2019s steering it?')],
  back: [D('No, that\u2019s all right. Somebody ought to stay with him.'), C('With who? They told us it was empty.'), D('Oh, it is. For now.')],
  cars: [C('There are cars behind it. They\u2019ve all got their lights on, and nobody\u2019s passing.'), R('How many?'), C('It\u2019s a procession, Ray. We\u2019re leading a procession.'), N('A man on the corner takes off his cap, and holds it over his heart, and watches you go by. He isn\u2019t looking at the hearse.')],
  chapel: [N('It\u2019s a little white chapel, with its doors open and all the lamps lit. A woman is standing at a book on a stand. There are white flowers behind her, and a ribbon across them, with nothing written on it.'), W('You made good time. Most people take the long way.'), N('Outside, the back of the hearse is open. There\u2019s nothing in it. It\u2019s been swept.')],
  pews: 'The ones who got in along the way are sitting in the front pew. They\u2019ve left two places, on the aisle.', bare: 'There\u2019s nobody in the pews. She doesn\u2019t seem worried about it. She looks at her watch, and then at the two of you.',
  book: [W('We only need the name, and then we can start.')],
  kin: [R('Yes, ma\u2019am. We\u2019re family.'), W('Then I\u2019m so sorry for your loss.'), N('She means it. She turns the book around. There\u2019s a line for who came, and a line for who it\u2019s for. She gives you the pen, and she waits to see which one you\u2019ll fill in first.')],
  tow: [R('No, ma\u2019am. We\u2019re only the tow.'), W('That\u2019s fine. That\u2019s what he said, too.'), N('She writes it down in a beautiful hand, only the tow. She writes the date beside it. Then she blots it, and closes the book on it, gently, the way you\u2019d close somebody\u2019s eyes.')],
  lot: [N('Half past four. A gravel yard by the railroad tracks, with nobody in it. Cody gets out, and walks around to the back, and stops.'), C('You said after this one we get rid of it.'), R('I did say that.'), C('Then come look at this first.')],
  taut: [N('There\u2019s a chain on the hitch. It goes back from the bumper about as high as your knee, straight out into the dark, and it\u2019s tight.'), C('We left that thing at the chapel.'), N('You put your hand on it. It\u2019s humming a little, the way a rail does. Then, a long way down the yard, two headlights come on. Then two more, behind those.')], again: 'We lost that chain. I watched it go.',
  pull: [N('The pin comes out as if it had been oiled. The chain doesn\u2019t drop. It goes away from you across the gravel, one link at a time, like somebody polite is taking it in. Down the yard, the headlights go off in pairs.'), C('Good. So now we get rid of the RV.'), N('You both turn around and look at it. Its headlights are on. Neither of you did that.')],
  leave: [R('We might need a chain on Saturday.'), C('You don\u2019t have anything on Saturday.'), R('One more. Then we get rid of it.'), N('When you pull out, you pull out slow. You give it time to come up tight. You\u2019re getting good at that.')],
});
export const ASKS = Object.freeze({
  ride: ['The man in the hearse', 'Would that be all right?', ['Let him ride up front', 'Tell him to stay with it']],
  book: ['The woman with the book', 'Are you family?', ['Say you\u2019re family', 'Say you\u2019re only the tow']],
  pin: ['Cody', 'Do I pull the pin?', ['Pull it', 'Leave it on']],
});
export const TITLES = Object.freeze(['Pershing Road', 'The chapel', 'The yard']);
export const GOALS = Object.freeze({ start: 'Tow it to Gillham Road, and don\u2019t break the chain', cross: 'Get under ten miles an hour before the crossing', chapel: 'Go in and see the woman with the book', lot: 'Look at the hitch' });
export const HINT = 'Tap S to brake, and let him catch up. Tap W until the chain comes tight, then hold it. A and D steer.', HINT_TOUCH = 'Tap \u25bc to brake, and let him catch up. Tap \u25b2 until the chain comes tight, then hold it. \u25c0 \u25b6 steer.';
export const ENDINGS = Object.freeze({
  kin: { title: 'Next of kin', text: 'The bill comes in a cream-colored envelope, made out to the family. It\u2019s all written down: the flowers, the lamps, the use of the car. At the bottom it says the rest has been paid. You ask Cody what he thinks the rest is. He\u2019s wearing his good shirt. He doesn\u2019t know why, he says. He woke up, and somebody had laid it out.' },
  gloves: { title: 'White gloves', text: 'He never did go back to the hearse. You find his gloves on the dash, folded, very clean. You throw them away at a truck stop, and in the morning they\u2019re on the dash. So you try them on, for a joke. They fit. They\u2019re warm. And when you put your hands on the wheel, every car behind you slows down, and turns on its lights.' },
  pew: { title: 'Front pew', text: 'They hold the service without you. You only know because people keep telling you how nice it was. A man at a gas pump takes off his hat. A waitress won\u2019t let you pay. She squeezes your hand, and says she\u2019s glad she got there early, because there wasn\u2019t a seat left. She says you both looked so peaceful.' },
  lights: { title: 'Lights on', text: 'Nobody passes you anymore. You can do thirty on the highway, and they\u2019ll stay back there in a line, in the middle of the day, with their lights on. Cody used to count them. He quit at forty. It isn\u2019t how many, he says. It\u2019s that every morning, wherever you\u2019ve parked, the first one has parked a little closer.' },
});
/** front: he rode with you. pick: 0 family, 1 only the tow. */
export const endingFor = (front, pick) => (front ? (pick === 0 ? 'kin' : 'gloves') : pick === 0 ? 'pew' : 'lights');
export const CAST = Object.freeze({ 'The man in the hearse': { voice: 'bm_fable', speed: 0.9, fire: 1.25 }, 'The woman with the book': { voice: 'bf_emma', speed: 0.9, fire: 1.25 } });
export const JOB = Object.freeze({ id: 3, name: 'In Tow', place: 'Pershing Road, Kansas City', darkness: 9, series: 'Badly Broken, the time before that', blurb: 'The time before all of those, it was a hearse. It didn\u2019t run, so they put it behind the RV on sixteen feet of chain and said to go slow. They said it was empty. Somebody was steering it.', titles: TITLES, endings: ENDINGS, asks: Object.values(ASKS) });
/** [who, words on the screen, words said if they differ] */
const TOLD = ['pews', 'bare'];
export const LINES = Object.freeze([
  ['', JOB.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[TOLD.includes(k) ? '' : 'Cody', v]] : v)), ...Object.values(GOALS).map((t) => ['', t]), ['', HINT], ['', HINT_TOUCH, 'Tap the down arrow to brake, and let him catch up. Tap the up arrow until the chain comes tight, then hold it. Left and right steer.'],
]);
