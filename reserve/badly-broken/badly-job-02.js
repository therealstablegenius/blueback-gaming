/**
 * BADLY BROKEN, side job 2: DEAD WEIGHT. A job from before chapter one. RESERVE: not released, not on the site.
 * It has its own save. The RV survives, Ray and Cody are both still riding in it, and the six chapters and four endings are not touched.
 *
 * Place: West 12th Street, Kansas City, from Jefferson Street on the bluff, down the Twelfth Street Viaduct to Liberty Street, and on through
 *   the West Bottoms to Genessee Street. Corners and block lengths: maps/streets/kc-west-bottoms.json, (c) OpenStreetMap contributors
 *   (ODbL 1.0); the page shows that credit. The game draws the road straight.
 *
 * History (true): the Twelfth Street Trafficway Viaduct opened on March 18, 1915, designed by Waddell and Harrington. It has two decks: cars,
 *   streetcars and people on foot went on top, at a 5.5 percent grade, and teams pulling heavy loads had the easier road underneath.
 *   https://www.ahr-kc.com/reports/12th_street_trafficway_viaduct (the date, the engineers, both decks, the grade)
 *   https://theclio.com/entry/203092 (the lower deck for heavy trucks and horse-drawn traffic)
 * Fiction: the ice house, the man on the dock, the freezer, the stalled trucks, and everybody who wants anything. No real business is shown
 *   or named.
 *
 * New rule: THE HILL. The RV is too heavy and the road goes down. Brakes get hot, and hot brakes don't work until they cool. Tap them. Low
 *   gear holds for a few seconds, if you're slow enough to get it in. Three straps hold the load, and every hit and every runaway costs one.
 *   Then you have to stop exactly once, at the bottom.
 *
 * Rules and words only, no drawing (the scenes are badly-scene-02.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], T = (t) => ['The man with the tape', t];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** West 12th Street, looking west from Jefferson Street. Metres along the OpenStreetMap corners. Between the first two it's a bridge. */
export const TWELFTH = Object.freeze({ way: 'West 12th Street', map: 'kc-west-bottoms', from: [-94.592307, 39.100267], marks: Object.freeze({ 'JEFFERSON ST': 0, 'LIBERTY ST': 871, 'WYOMING ST': 1001.9, 'GENESSEE ST': 1088.8, 'S JAMES ST': 1181.4 }) });
/** Where the road tips over and where it levels out, and how steep it is between. */
export const HILL = Object.freeze({ from: 100, to: 750, grade: 0.055 });
export const TOP = (HILL.to - HILL.from) * HILL.grade;
export const height = (s) => (HILL.to - clamp(s, HILL.from, HILL.to)) * HILL.grade;
/** Trucks that quit on the way up. side: which lane they're sitting in. */
export const STALLED = Object.freeze([{ s: 235, side: 1 }, { s: 395, side: -1 }, { s: 560, side: 1 }, { s: 680, side: -1 }]);
export const DOCK = Object.freeze({ from: TWELFTH.marks['WYOMING ST'] + 8, to: TWELFTH.marks['GENESSEE ST'] - 6 }), LID = 455;
/** An RV going down a hill. go: 1 gas, -1 brake. */
export class Descent {
  constructor() { Object.assign(this, { v: 8, heat: 0, hot: false, low: 0, wait: 0, straps: 3, away: 0, hits: 0, hit: new Set(), top: 0 }); }
  /** Returns 'hot' | 'cool' | 'slip' | 'strap' | 'hit', or ''. x: metres right of the middle. */
  step(dt, s, x, go) {
    let e = '', a = (s > HILL.from && s < HILL.to ? 9.81 * HILL.grade : 0) - 0.0007 * this.v ** 2 - 0.1; if (go > 0) a += 2.2 * Math.max(0, 1 - this.v / 17);
    if (go < 0 && this.v > 0) { a -= this.hot ? 0.45 : 3.4 * (1 - this.heat * 0.5); this.heat = Math.min(1, this.heat + this.v * 0.014 * dt); if (this.heat >= 1 && !this.hot) { this.hot = true; e = 'hot'; } } else { this.heat = Math.max(0, this.heat - 0.085 * dt); if (this.hot && this.heat < 0.45) { this.hot = false; e = 'cool'; } }
    if (this.low > 0) { a -= Math.max(0, this.v - 7) * 0.4; this.low -= dt; if (this.low <= 0) { this.wait = 9; e = 'slip'; } } else this.wait = Math.max(0, this.wait - dt); this.v = clamp(this.v + a * dt, 0, 30); this.top = Math.max(this.top, this.v);
    if (this.v > 18) { this.away += dt; if (this.away > 3.5) { this.away = 0; if (this.strap()) e = 'strap'; } } else this.away = Math.max(0, this.away - dt);
    for (const t of STALLED) if (!this.hit.has(t.s) && Math.abs(s - t.s) < 4.5 && Math.abs(x - t.side * 1.9) < 2) { this.hit.add(t.s); this.hits++; this.v *= 0.45; this.strap(); e = 'hit'; } return e;
  }
  strap() { if (!this.straps) return false; this.straps--; return true; }
  /** Low gear only goes in if you're slow, and not right after it jumped out. */
  shift() { if (this.low > 0) return 'in'; if (this.v > 12.5 || this.wait > 0) return 'no'; this.low = 8; return 'yes'; }
}
export const inside = (s, v) => v < 0.7 && s >= DOCK.from && s <= DOCK.to;
const found = [C('It\u2019s empty.'), R('Empty how?'), C('Empty like a hotel room. There\u2019s a pillow in it, Ray. There\u2019s a tag on the handle. It says one each, five foot ten, with jacket.'), R('Who\u2019s five foot ten?'), N('He doesn\u2019t say anything. He\u2019s zipping up his jacket.')];
export const WORDS = Object.freeze({
  open: [N('Kansas City. Twelfth Street, up on the bluff, a quarter past three in the morning. There\u2019s a chest freezer in the back of the RV with three straps on it. It\u2019s running off your battery, and it hums like it knows the song.'), C('Did they say what\u2019s in it?'), R('They said don\u2019t open it.'), C('That isn\u2019t what I asked.'), R('It goes down the hill to an ice house, just past Wyoming Street. There\u2019s a man on the dock. He signs, we leave, we get rid of the RV.'), C('Down the hill. In this. Ray, the brakes on this thing are mostly a feeling.')],
  bridge: [C('This bridge has got two floors. You know that? They opened it in nineteen fifteen. The streetcars got the top. The bottom was for the teams pulling heavy loads, so they\u2019d have an easier hill.'), R('Which one are we on?'), C('The top.'), R('And what are we?'), C('We\u2019re a team pulling a heavy load, Ray.')],
  lid: [N('Something bumps in the back. The light inside the freezer has come on. You can see it in the mirror, a thin white line, all the way around the lid.'), C('It\u2019s not latched. I can shut it. Or I can look, and then shut it.')],
  look: [N('He\u2019s back there about as long as it takes to read something twice.'), ...found], spilled: [N('The last strap lets go. The freezer slides the whole length of the RV, hits the back door, and opens up like a mouth. Cody goes back to look.'), ...found],
  shut: [C('It\u2019s shut. I didn\u2019t look.'), R('Good.'), C('It\u2019s light, though. When it slid, I stopped it with my foot. What did they put in there that you can stop with your foot?')],
  hot: 'Brakes are smoking. Get off them. Let them cool.', cool: 'They\u2019re back. Little taps, Ray. Little taps.', low: 'That\u2019s low. It\u2019ll hold. It won\u2019t hold long.', slip: 'It jumped out of low.', no: 'It won\u2019t go in. We\u2019re too fast, or it\u2019s too soon.', hit: 'That was a truck, Ray.', away: 'We\u2019re running away.', truck: 'Truck. No lights. Go around him.', slow: 'That\u2019s the dock coming up. This is the part where we stop.',
  straps: 'That\u2019s one strap gone.', two: 'That\u2019s two. It\u2019s walking around back there.',
  missed: [N('You go by the dock with both feet on the pedal. The man standing on it turns his head to watch, the way you\u2019d watch a bus. It takes you another block to stop, and then you have to back up. He waits. He looks like he\u2019s good at it.')],
  dock: [N('The ice house has been shut a long time. The light over the dock is on. There\u2019s a man under it in a clean white apron, with a cloth tape measure around his neck.'), T('You\u2019re on time. Everybody says they\u2019ll be on time.'), N('He measures the freezer. Length, and width, and depth. Then he looks past you, at Cody, and closes one eye.'), T('And that\u2019s him. Good. Stand up straight for me, son.')],
  knew: [C('Tell him, Ray.'), R('We know what it\u2019s for.'), T('Well, that saves me the speech. I never cared for the speech.')],
  shown: [N('He lifts the lid to check it. It\u2019s empty. There\u2019s a pillow in it. There\u2019s a tag on the handle that says one each, five foot ten, with jacket.'), C('Ray. That\u2019s my jacket.')],
  clip: [T('It takes two signatures. One for the box, and one for what goes in it. I don\u2019t mind which you do first.')],
  box: [N('You sign the top line. You leave the pen lying across the second one, as if it ran out.'), T('There\u2019s a line left.'), R('I see it.'), N('You walk Cody back to the RV with your hand flat between his shoulders. The man doesn\u2019t follow. He makes a little mark on his tape, in pencil, at five foot ten.')],
  both: [N('You sign them both. It\u2019s only a name. You\u2019ve signed worse, in worse light.'), T('Thank you. We won\u2019t need him tonight. We like to let it get good and cold first.'), N('He folds the yellow copy, and puts it in Cody\u2019s jacket pocket, and pats the pocket twice.')],
  lot: [N('Half past four. You\u2019re on the bottom floor of the bridge, where the teams used to go. Cody pulls the blocks out from under the wheels. Then he steps away from the front of the RV, which he\u2019s never bothered to do before.'), C('River\u2019s that way, and it\u2019s downhill from here. You said after this one we get rid of it.'), R('I did say that.')],
  floor: [N('There are four dents in the floor where the freezer stood. Cody lies down between them, to see. He doesn\u2019t have to bend his knees.'), C('I thought it\u2019d be colder.'), N('There are four more dents, under the rug. They\u2019re the same distance apart. They\u2019re rusted. They were rusted when you bought this thing.')],
  letgo: [N('You let off the brake and step back. It rolls eleven feet. Then it stops, on a hill, by itself, as gently as a man setting down a cup.'), C('Oh, now they work.'), R('They must have needed to cool.'), N('Neither of you gets in to try it again.')],
  keep: [R('We need it Monday.'), C('You don\u2019t have anything for Monday.'), R('One more. Then we let it roll.'), N('He puts the blocks back under the wheels. He kicks them in tight, the way you would if you thought it might follow you.')],
});
export const ASKS = Object.freeze({
  lid: ['Cody', 'So do you want me to look?', ['Look inside', 'Shut it, and don\u2019t look']],
  dock: ['The man with the tape', 'Press hard. There are three copies.', ['Sign for the box, and get Cody out', 'Sign both lines']],
  roll: ['Cody', 'The brake\u2019s right there, Ray. All you do is let it go.', ['Let it go', 'Leave it on']],
});
export const TITLES = Object.freeze(['Twelfth Street', 'The ice house', 'The bottom floor']);
export const GOALS = Object.freeze({ start: 'Get it down the hill in one piece', stop: 'Stop at the dock, past Wyoming Street', dock: 'Get his signature', lot: 'Look at the floor where it stood' });
export const HINT = 'Tap S to brake. Hold it down and the brakes cook. A and D steer, W is gas, G is low gear.', HINT_TOUCH = 'Tap \u25bc to brake. Hold it down and the brakes cook. \u25c0 \u25b6 steer, \u25b2 is gas.';
export const ENDINGS = Object.freeze({
  short: { title: 'One line short', text: 'Nobody ever calls about the second line. You start to think there was only the one. But Cody gets measured a lot now. A man at a bus stop, holding up his thumb. A woman at a shoe store, who never brings out any shoes. He\u2019s started to slouch. He says it\u2019s more comfortable.' },
  order: { title: 'Back-ordered', text: 'You got him out, and for a while you\u2019re proud of it. Then it\u2019s Thursday, and there\u2019s a freezer on the curb where you\u2019re parked, brand new, with a pillow in it. There\u2019s one the next Thursday, two towns over. Nobody\u2019s angry about it. The tag says back-ordered, and somebody\u2019s filled in his shoe size.' },
  lines: { title: 'Both lines', text: 'You knew what it was for, and your hand did it anyway, in your good handwriting. Cody never brings it up. He keeps the yellow copy in his wallet, where a person would keep a picture. Sometimes at a red light he takes it out, and checks the date, and puts it back, and looks at the road.' },
  yellow: { title: 'The yellow copy', text: 'It\u2019s three weeks before either of you reads the yellow copy all the way to the bottom. It doesn\u2019t say Cody anywhere. In the space for what goes in the box, it says whoever signs. You tell him you\u2019re five eleven, it wouldn\u2019t even work. He thinks about that for a mile. He says you could bend your knees.' },
});
/** looked: you knew what the freezer was for before you got there. pick: 0 one line, 1 both. */
export const endingFor = (looked, pick) => (pick === 0 ? (looked ? 'short' : 'order') : looked ? 'lines' : 'yellow');
export const CAST = Object.freeze({ 'The man with the tape': { voice: 'bm_daniel', speed: 0.9, fire: 1.25 } });
export const JOB = Object.freeze({ id: 2, name: 'Dead Weight', place: 'West 12th Street and the viaduct, Kansas City', darkness: 8, series: 'Badly Broken, the time before that', blurb: 'The time before the time before that, it was a freezer. It had to go down the Twelfth Street Viaduct in an RV with no brakes to speak of, and nobody would say what was in it. It was lighter than it should have been.', titles: TITLES, endings: ENDINGS, asks: Object.values(ASKS) });
/** [who, words on the screen, words said if they differ] */
export const LINES = Object.freeze([
  ['', JOB.blurb], ...Object.values(WORDS).flatMap((v) => (typeof v === 'string' ? [['Cody', v]] : v)), ...Object.values(GOALS).map((t) => ['', t]), ['', HINT], ['', HINT_TOUCH, 'Tap the down arrow to brake. Hold it down and the brakes cook. Left and right steer. The up arrow is gas.'],
]);
