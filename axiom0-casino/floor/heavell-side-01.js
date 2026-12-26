/**
 * HEAVELL, side chapter 1: TWO BELLS. A Soul Ledger trial, played any time after chapter 1. RESERVE: not released, not on the site.
 * It changes nothing in the 36 chapters: no wish is made or taken, and nobody from the saga is hurt or explained. What he does goes in the ledger.
 *
 * Place: West Eighth Street in Kansas City's West Bottoms, from Mulberry Street to the corner where West Ninth Street meets it, then the
 *   old Eighth Street tunnel through the bluff. Block length and corners: maps/streets/kc-west-bottoms.json, (c) OpenStreetMap contributors
 *   (ODbL 1.0); the page shows that credit. The tunnel's real west mouth is not at that corner. The game moves it there, and draws the
 *   tunnel narrower and straighter than it is.
 *
 * History (true): cable cars began running through the Eighth Street tunnel in 1888. It is 810 feet long. It was dug again at an easier
 *   grade in the first years of the 1900s, streetcars used it until 1956, and then it was sealed. Workers had places in the wall to duck into.
 *   https://theclio.com/entry/141833 (810 feet, 1888, 1956, the recesses in the wall, the west end plugged with cement)
 *   https://kcyesterday.com/articles/8th-street-tunnel (810 feet, 1956, the west mouth plugged with cement on the bluff)
 *   https://www.kcur.org/arts-life/2016-09-15/the-8th-street-tunnel-is-a-gateway-to-kansas-citys-history-but-you-probably-cant-get-in
 *   https://kclibrary.org/blog/could-8th-street-tunnel-ever-be-restored-your-kc-q-answered (old light bulbs still strung along it)
 * Fiction: the cable that never stopped, the bells, the car and everybody on it. Nobody who worked on or rode the line is named or portrayed.
 *
 * New rule: THE LINE. A slot runs down the middle of the way with a moving cable under it. Stand on it and it carries him forward, faster
 *   than he can run. Then two bells: the cable goes slack, runs backward, and the car comes down on it. In the street he only has to step
 *   aside. In the tunnel there is no aside, only the places cut in the wall. The car takes whatever else is on the line, Wardens too.
 *   A man who owes hears the bells more often.
 *
 * Rules only, no drawing (the look is heavell-side-look-01.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Veil } from './heavell-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], T = (t) => ['Trackwalker', t], R = (t) => ['Rider', t], C = (t) => ['Conductor', t];
const box = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });

/** West Eighth, looking east at the hill. Metres along the OpenStreetMap corners from Mulberry Street. */
export const EIGHTH = Object.freeze({ way: 'West 8th Street', map: 'kc-west-bottoms', from: [-94.599667, 39.105094], marks: Object.freeze({ 'MULBERRY ST': 0, 'W 9TH ST': 137.7 }) });
/** 810 feet. */
export const BORE = 246.9;
/** The places cut in the wall: which side, and how far in. */
export const HOLES = Object.freeze(Array.from({ length: 12 }, (_, i) => [i % 2 ? 1 : -1, -(16 + i * 19)])), HOLE = 1.1, WALKER = 5;
const street = () => { const s = [box(0, -3, -66, 40, 3, 160), box(0, 0, 13.5, 40, 14, 1), box(0, 0, -139.2, 40, 14, 3, { plug: true })]; for (const e of [-1, 1]) for (let i = 0; i < 7; i++) s.push(box(e * 14.2, 0, 2 - i * 20.6 + (i ? 0 : 1), 12, 12 + (i * 5 + (e > 0 ? 2 : 0)) % 4 * 2.4, 20.6, { mill: i })); for (const [x, z] of [[-5.6, -22], [5.4, -47], [-5.2, -80], [5.6, -108]]) s.push(box(x, 0, z, 2, 1.25, 3.2, { dray: true })); return s; };
const bore = () => {
  const s = [box(0, -1, -BORE / 2 + 3, 12, 1, BORE + 16), box(0, 5.5, -BORE / 2 + 3, 12, 0.5, BORE + 16), box(0, 0, 9, 12, 6, 1), box(0, 0, -BORE - 2.5, 12, 6, 1)];
  for (const e of [-1, 1]) { let z = 9; for (const [, h] of HOLES.filter((q) => q[0] === e)) { const a = z, b = h + HOLE; s.push(box(e * 3.1, 0, (a + b) / 2, 1.4, 5.5, a - b, { brick: true })); s.push(box(e * 3.1, 2.5, h, 1.4, 3, HOLE * 2, { brick: true })); s.push(box(e * 4.3, 0, h, 1, 2.6, HOLE * 2 + 1, { back: true })); z = h - HOLE; } s.push(box(e * 3.1, 0, (z - BORE - 2.5) / 2, 1.4, 5.5, z + BORE + 2.5, { brick: true })); } return s;
};
const car = () => [box(0, -1, 0, 4, 1, 16), box(0, 2.9, 0, 4, 0.3, 16), ...[-1, 1].flatMap((e) => [box(e * 1.75, 0, 0, 0.5, 2.9, 16), box(e * 1.25, 0, 0.4, 0.55, 0.5, 11, { bench: true })]), box(0, 0, 7.5, 4, 2.9, 0.6), box(0, 0, -7.5, 4, 2.9, 0.6)];

/** stage.line: { half, every, warn, pull, speed, car: half its width, long, end: where it starts from }. */
export class Line extends Veil {
  constructor(stage, game) { super(stage, game); const q = stage.line; if (q) { this.every = q.every + Math.max(-3, Math.min(4, game.ledger.weight)) * 1.1; this.wait = q.first ?? this.every; this.run = 1; this.car = null; } }
  /** Is he on the slot? */
  get riding() { return !!this.stage.line && this.p.ground && Math.abs(this.p.x) < this.stage.line.half; }
  step(dt, i) { super.step(dt, i); if (!this.stage.line || this.over || this.game.asking || this.game.play !== this || this.stop > 0) return; this.haul(this.slow > 0 ? dt * 0.4 : dt); }
  ring() { this.wait = this.stage.line.warn; this.run = 0; this.game.emit('bells', {}); }
  haul(dt) {
    const q = this.stage.line, p = this.p, was = this.wait; if (!this.car) { this.wait -= dt; if (this.run && this.wait <= q.warn && was > q.warn) this.ring(); if (this.wait <= 0) { this.run = -1; this.car = { z: Math.max(q.end, p.z - q.from), hit: false }; this.game.emit('car', {}); } }
    if (this.spots.some((s) => s.rings && s.done) && !this.rung) { this.rung = true; if (!this.car && this.run) this.ring(); }
    if (this.riding && this.run && !p.climb && !p.vault && p.roll <= 0) p.vz -= this.run * q.pull * dt;
    const c = this.car; if (!c) return; c.z += q.speed * dt; const on = (o, r) => Math.abs(o.x) < q.car + r && Math.abs(o.z - c.z) < q.long / 2;
    for (const f of this.foes) if (f.hp > 0 && on(f, 0.2)) this.damage(f, 999); for (const w of this.wardens) if (w.state !== 'DEAD' && on(w, 0.2)) this.wound(w, 999, true);
    if (!c.hit && on(p, 0.1) && p.y < 3) { c.hit = true; p.hurt = 0; p.roll = 0; p.climb = null; p.vault = null; this.game.emit('ranover', {}); this.hit(42, 'car'); if (this.game.play !== this) return; p.vz = 13; p.vy = 3.4; p.ground = false; }
    if (c.z > Math.min(q.stop, p.z + 45)) { this.car = null; this.run = 1; this.wait = this.every; this.game.emit('clear', {}); }
  }
}

export const CHAPTER = Object.freeze({ id: 's1', side: 1, Play: Line, blade: true, darkness: 4, name: 'Two Bells', place: 'The old Eighth Street tunnel', blurb: 'They shut the tunnel under the hill in nineteen fifty-six. Tonight the cable\u2019s moving, and there\u2019s a seat being held for him.', outro: [H('I\u2019m standing at the top of the hill with brick dust in my mouth. There\u2019s a wall behind me. There isn\u2019t a door in it.'), E('Eight hundred and ten feet, Howard. It took you four hours. And I can still hear the bells. I don\u2019t think they\u2019re ringing for you anymore.')], stages: [
  { mode: 'foot', set: 'bottoms1', streetReference: EIGHTH, start: [4.2, 0, 8], floor: -9, seed: 11, solids: street(), line: { half: 1, every: 15, first: 13, warn: 3.2, pull: 62, speed: 19, car: 1.5, long: 9, from: 62, end: -132, stop: 11 }, goalText: 'Follow the cable', intro: [H('West Eighth Street, down in the Bottoms. The hill\u2019s right there at the end of it. There\u2019s no streetcar here anymore, and something under the street is humming.'), E('That\u2019s the cable, Howard. They ran cable cars through that hill in eighteen eighty-eight. In nineteen fifty-six they shut the tunnel, and they plugged this end with cement. Nobody told the cable.')],
    notes: [[-6.2, 2.4, -30, 'Passengers will kindly remain on the line until called for.'], [6.2, 2.4, -92, 'No car has been late since we closed.']], foes: [['knife', 3, 0, -40, { sight: 20 }], ['hound', -2, 0, -66, { sight: 16 }], ['gun', 4, 0, -100, { sight: 24 }], ['hound', -3, 0, -112, { sight: 16 }]], wardens: [[0, 0, -90]], heavy: [['hound', 3, 0, -76, { sight: 16 }]], spots: [
      { id: 'slot', x: 0, y: 0.5, z: 1, r: 3.6, auto: true, must: 'Find what\u2019s humming', lines: [H('There\u2019s a slot down the middle of the street, about as wide as my thumb. I put one shoe on it, and it pulls.'), E('Ride it. It\u2019s going our way. But when you hear two bells, get off the line. That isn\u2019t a warning. That\u2019s the car.')] },
      { id: 'mouth', x: 0, y: 1.4, z: -136.8, r: 3, label: 'Put your hand on the cement', must: 'Get to the foot of the hill', need: 'slot', lines: [H('A whole wall of cement, where the tunnel used to be. I put my hand flat on it. It\u2019s warm.'), H('And on the other side, right where mine is, somebody puts a hand on it too.'), E('Don\u2019t knock.'), H('I didn\u2019t.')], next: true }],
    path: [[1.6, 0, 1], [0, 0, -10], [0, 0, -60], [0, 0, -118], [0, 0, -135.8, 'use']] },
  { mode: 'foot', set: 'bore1', start: [0, 0, 5], floor: -8, seed: 23, solids: bore(), line: { half: 0.8, every: 13, first: 10, warn: 3.6, pull: 56, speed: 17, car: 2.3, long: 9, from: 70, end: -BORE + 4, stop: 7 }, goalText: 'Get through the hill', intro: [H('Eight hundred and ten feet, uphill, in the dark. There\u2019s a string of old light bulbs burning, all the way up. I don\u2019t see where they\u2019re plugged in.'), E('The men who worked in here had places cut in the wall, to stand in when a car came. You\u2019ll want one, Howard. Know where it is before you need it.')],
    notes: [[-1.6, 2.3, -48, 'Find a place in the wall. If it is taken, ask politely.'], [1.6, 2.3, -170, 'The hill has been fed. The hill is not full.']], foes: [['hound', 0, 0, -88, { sight: 15 }], ['knife', 0.6, 0, -182, { sight: 15 }]], wardens: [[0, 0, -62], [0, 0, -158], [0.4, 0, -214]], heavy: [['hound', 0, 0, -200, { sight: 15 }]], exit: [0, 0, -BORE + 3, 2.4], spots: [
      { id: 'walker', rings: true, x: HOLES[WALKER][0] * 3, y: 1, z: HOLES[WALKER][1], r: 2, label: 'Step into the wall', must: 'Somebody\u2019s in the wall', lines: [T('Occupied.'), H('There\u2019s a man in this one already. Long coat, a lantern with nothing in it. He\u2019s stood there so long the brick\u2019s gone soft around him. It\u2019s got his shape.'), T('I get off at midnight, sir. It\u2019s been ten minutes to midnight for the longest time.')], ask: { who: 'Trackwalker', text: 'Two bells. It\u2019s only cut deep enough for one.', options: [
        { label: 'Hold him in, and stand outside him', lines: [H('I get in front of him and hold on to the brick. It goes by so close it takes the buttons off my coat, one at a time, like it\u2019s counting them. When I turn around there\u2019s only his shape in the wall. And it\u2019s let go of its shoulders.')], ledger: ['mercy', 'Put his own back between a stranger and the car.'] },
        { label: 'Take his place', lines: [H('I\u2019ve got him by the coat before I know I\u2019m going to do it. He doesn\u2019t fight me. He hands me the lantern first, so I won\u2019t be in the dark.'), T('Keep your elbows in, sir.')], ledger: ['debt', 'Pulled a man out of the wall, and stood where he stood.'] },
        { label: 'Ask him what he\u2019s hiding from', lines: [T('Not the car. The car\u2019s never done me any harm. It\u2019s that it stops, sir. It stops, and they all look at you, and there\u2019s always one seat.')], ledger: ['seen', 'Found out the car isn\u2019t the worst of it.'] }] } }],
    path: [[0, 0, -20], [0, 0, -108], [HOLES[WALKER][0] * 3, 0, HOLES[WALKER][1], 'use'], [0, 0, -120], [0, 0, -BORE + 3]] },
  { mode: 'foot', set: 'lastcar1', start: [0, 0, 5.6], floor: -8, solids: car(), goalText: 'Get off the car', foes: [], intro: [H('I\u2019m on it. I don\u2019t remember getting on. Every seat\u2019s taken but one, and there\u2019s no fog on the windows. Not from any of them.'), E('I can\u2019t see out of there, Howard. I can only see you. So don\u2019t sit down.')], notes: [[0, 2.2, -6.6, 'This car stops where you stop.']], spots: [
      { id: 'rider', x: -0.9, y: 1, z: 1.6, r: 1.9, label: 'Lean down and listen', must: 'Somebody\u2019s talking to you', lines: [R('Is this Eighth and Broadway? He said he\u2019d be on the platform.'), H('She\u2019s got a man\u2019s hat in her lap, and she\u2019s holding it like it might spill. I look out the glass. There\u2019s no platform. It\u2019s brick, and it\u2019s been going by the whole time she\u2019s been smiling at it.')], ask: { who: 'Rider', text: 'You can see better than I can. Is he there?', options: [
        { label: 'Tell her the truth', lines: [H('I tell her. She nods. She\u2019s known a good while. She sets the hat on the floor, and folds her hands, and the glass by her face goes a little bit gray. That\u2019s her breath.')], ledger: ['mercy', 'Told her nobody was on the platform.'] },
        { label: 'Tell her he\u2019s waving', lines: [H('She\u2019s up before I\u2019m done saying it. She fixes her hair in the window. She steps down off the car, smiling, into the brick. It doesn\u2019t even make a sound.')], ledger: ['debt', 'Told her he was waving.'] },
        { label: 'Ask his name', lines: [H('She opens her mouth to tell me. Then she looks in the hat. It was written in the band. She\u2019s worn it off with her thumb.')], ledger: ['seen', 'Asked a name that\u2019s been worn away.'] }] } },
      { id: 'fare', x: 0, y: 1, z: -5.4, r: 2.1, label: 'Talk to the conductor', must: 'The conductor\u2019s waiting', need: 'rider', lines: [C('Fares, please. Fares.'), H('Brass buttons, and a ticket punch, and the punch is wet. There\u2019s a hundred tickets on his belt, and they\u2019ve all got the same hole. It\u2019s the shape of somebody standing with their arms at their sides.'), C('We don\u2019t take money, sir. Never have. We take a stop.')], ask: { who: 'Conductor', text: 'One stop, and you may get down. Whose will it be?', options: [
        { label: 'Give him mine', lines: [H('I tell him my own corner. He punches it out of the air, and I feel it go. I still know the way home. I just can\u2019t see myself getting there.'), C('Much obliged. Everybody off.'), H('And all down the car, all at once, they breathe in.')], ledger: ['mercy', 'Gave up his own stop, so the rest of them could get off.'] },
        { label: 'Let the man behind me pay', lines: [C('Which man, sir?'), H('I don\u2019t turn around. I just point. There\u2019s one click. When I do look, the seat\u2019s empty, and it\u2019s still rocking, and there\u2019s a paper sack on it with his supper in it.')], ledger: ['debt', 'Paid with a stranger\u2019s stop, and didn\u2019t look at him.'] },
        { label: 'Ask who\u2019s driving', lines: [C('Why, nobody, sir. There\u2019s nobody up front. It only goes toward whoever\u2019s holding on.'), H('I look at my hand. It\u2019s on the pole. It\u2019s been on the pole the whole way. I let go.')], ledger: ['seen', 'Found out who was driving.'] }] }, next: true }],
    path: [[0, 0, 2.4, 'use'], [0, 0, -4.6, 'use']] }] });
export const CAST = Object.freeze({ Trackwalker: { voice: 'am_echo', speed: 0.9, fire: 1.4, kbps: 64 }, Rider: { voice: 'bf_alice', speed: 0.88, fire: 1.4, kbps: 64 }, Conductor: { voice: 'bm_daniel', speed: 0.9, fire: 1.5, kbps: 64 } });
export const SHOUTS = Object.freeze(['Two bells! Get off the line!', 'It had you!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  bells: { cue: 'Two bells. Get off the line', bump: 0.05, sound: (s) => { const t = s.ac?.currentTime; for (const k of [0, 0.42]) { s.tone(1180, 1.1, 0.2, 'triangle', 1160, t + k); s.tone(2790, 0.7, 0.08, 'sine', 2760, t + k); } s.tone(60, 1.6, 0.25, 'sawtooth', 30); } },
  car: { bump: 0.1, sound: (s) => { s.hiss(3.4, 0.36, 210, 0.7); s.tone(46, 3.4, 0.42, 'sawtooth', 62); } },
  ranover: { cue: 'It had you', bump: 0.3, sting: 1, sound: (s) => { s.tone(66, 0.9, 0.55, 'sine', 24); s.hiss(0.6, 0.45, 900); } },
  clear: { bump: 0.02, sound: (s) => s.tone(44, 1.6, 0.2, 'sine', 56) },
});
