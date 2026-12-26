/**
 * Show Me the Dark, night 8: PAID IN FULL. The last night of season one. RESERVE: not released, not on the site.
 *
 * Place: Park Avenue, along the north side of Lafayette Park, from Mississippi Avenue past Benton Place, then the park itself.
 *   Block lengths and corners: maps/streets/stl-lafayette-square.json, © OpenStreetMap contributors (ODbL 1.0). The stl-nights menu
 *   already carries that credit. Which gate he uses, and where the wreckage lies, are made up.
 *
 * History (true): on May 27, 1896, just after five in the afternoon, a tornado crossed St. Louis. At least 255 people were killed and
 *   about a thousand hurt. It stripped Lafayette Park of its trees and twisted the iron fence around it.
 *   NOAA NCEI, "The Great St. Louis Tornado of 1896": https://www.ncei.noaa.gov/news/great-st-louis-tornado-1896
 *   The park, the trees and the main bandstand, pieces of it found more than four hundred yards off:
 *   https://www.distilledhistory.com/1896cyclone/
 *   A grand piano in the little lake in the park, as one woman remembered it in 1931: Lafayette Square Restoration Committee,
 *   https://lafayettesquare.org/wp-content/uploads/2026/06/1896-Tornado-Presentation-2026.06.03-compressed-1.pdf
 * Fiction: the wind coming back, the Groundskeeper, the Teller, the bill, and every bargain. Nobody who lived or died in the storm is
 *   named or portrayed.
 *
 * New rule: THE WIND. It warns, then it blows down the whole street at once. Out in the open it carries him off. Put something solid
 *   between him and it, or get down low behind something small. In the park the calm middle of the storm moves, and he has to move with
 *   it. How much room there is in it depends on his ledger: a season of mercy buys a wider eye, a season of debt a tighter one.
 *
 * Rules only, no drawing (the look is stl-look-08.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Night } from './stl-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], K = (t) => ['Groundskeeper', t], T = (t) => ['Teller', t];
const wall = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });

/** Park Avenue, looking west from Mississippi Avenue. The park is on the left the whole way. Metres along the OpenStreetMap corners. */
export const PARK = Object.freeze({ way: 'Park Avenue', map: 'stl-lafayette-square', from: [-90.213461, 38.617432], marks: Object.freeze({ 'MISSISSIPPI AVE': 0, 'BENTON PL': 185.8, 'MACKAY PL': 281.2 }) });
/** What there is to get behind: across the street, along it, what it is. */
export const COVER = Object.freeze([[-5.4, -14, 'car'], [3.4, -27, 'trunk'], [-2.8, -41, 'wagon'], [5.4, -54, 'car'], [0, -68, 'roof'], [-5.4, -82, 'car'], [3.2, -96, 'trunk'], [-2.6, -111, 'wagon'], [5.4, -125, 'car'], [0, -139, 'roof'], [-5.4, -152, 'car'], [3, -166, 'trunk'], [-1.6, -179, 'wagon'], [4.6, -192, 'car']]);
const SIZE = { car: [1.9, 1.4, 4.7], trunk: [7, 1.35, 1.3], wagon: [4.2, 1.9, 2], roof: [6.4, 1.7, 1.8] };
const street = () => {
  const s = [B(0, -3, -100, 70, 3, 244, 'nave'), wall(0, 0, 14.5, 70, 9, 1), wall(0, 0, -212, 70, 9, 1), wall(-21, 0, -99, 24, 9, 228, { park: true })];
  for (const [a, b] of [[13, -180.8], [-190.8, -212]]) s.push(wall(21, 0, (a + b) / 2, 24, 9, a - b, { row: true }));
  s.push(wall(24, 0, -185.8, 1, 5, 12)); for (const [x, z, k] of COVER) { const [w, h, d] = SIZE[k]; s.push(wall(x, 0, z, w, h, d, { [k]: true, cover: true })); } return s;
};
/** Lafayette Park with the storm standing on it. Stumps and trunks are made up. The lake and the bandstand's place are only roughly theirs. */
export const STUMPS = Object.freeze([[-4, -6], [9, -10], [3, -20], [-15, -26], [15, -28], [-3, -31], [13, -47], [-8, -43], [2, -51], [-14, -56], [11, -61]]);
const LOGS = [[4, -13, 6, 1], [-11, -34, 1, 6], [1, -41, 5, 1], [7, -53, 1, 5]];
const eye = () => [B(0, -1, -38, 92, 1, 116, 'nave'), wall(-45.5, 0, -38, 1, 9, 116), wall(45.5, 0, -38, 1, 9, 116), wall(0, 0, 19.5, 92, 9, 1), wall(0, 0, -95.5, 92, 9, 1),
  ...STUMPS.map(([x, z]) => B(x, 0, z, 1, 0.7, 1, 'nave', { stump: true })), ...LOGS.map(([x, z, w, d]) => B(x, 0, z, w, 0.9, d, 'nave', { log: true })), B(0, 0, -74, 10, 0.9, 9, 'nave', { stand: true }), wall(0, 0.9, -76.5, 4.6, 3.2, 0.9, { window: true }), wall(8.4, 0, -36.4, 2, 0.62, 2), wall(-10.8, 0, -20, 1.7, 1.1, 2.2)];

/** The wind. stage.wind: { every, blow, warn, push }. stage.eye: { r, speed, stops: [[x, z, the spot it waits for]] }. */
export class Gale extends Night {
  constructor(stage, game) {
    super(stage, game); this.gust = 0; this.lee = false; this.told8 = -1; const q = stage.eye;
    if (q) { const w = Math.max(-3, Math.min(4, game.ledger.weight)); this.eye8 = { x: q.stops[0][0], z: q.stops[0][1], at: 0, r: q.r + w * 0.5 }; }
  }
  /** How hard it is blowing, 0 to 1, and how long until it does. */
  blow(t = this.t) {
    const w = this.stage.wind; if (!w) return { k: 0, left: 99, n: 0 }; const u = t + (w.phase || 0), a = u % w.every, calm = w.every - w.blow, up = a - calm;
    return { k: up < 0 ? 0 : Math.min(1, up / 0.6, (w.blow - up) / 0.5), left: up < 0 ? -up : 0, n: Math.floor(u / w.every) };
  }
  /** Something solid just west of him, and tall enough. Low down, a smaller thing will do. */
  behind(q, low = false) {
    const need = low ? 0.6 : 1.3; return this.solids.some((b) => !b.gone && b.y1 - q.y >= need && b.y0 < q.y + 0.4 && q.x > b.x0 - 0.15 && q.x < b.x1 + 0.15 && q.z >= b.z1 - 0.2 && q.z - b.z1 < 3.2);
  }
  step(dt, i) { super.step(dt, i); if (this.over || this.game.asking || this.stop > 0) return; if (this.stage.wind) this.gale(dt); if (this.eye8) this.middle(dt); }
  gale(dt) {
    const w = this.stage.wind, p = this.p, b = this.blow(); this.gust = b.k; if (b.left > 0 && b.left < w.warn && this.told8 !== b.n) { this.told8 = b.n; this.game.emit('gust', { left: b.left }); }
    const was = this.lee; this.lee = this.behind(p, p.low); if (this.lee && !was && b.left > 0 && b.left < w.warn) this.game.emit('lee', {}); if (b.k < 0.35) return;
    if (!this.lee && !p.climb && !p.vault) this.carry(0, 1, w.push * b.k, dt);
    for (const f of this.foes) if (f.hp > 0 && f.awake && !this.behind(f)) this.damage(f, 26 * dt);
  }
  /** It has him: it moves him, and what it's carrying hits him. */
  carry(x, z, n, dt) { const p = this.p; if (p.roll > 0) return; p.vx += x * n * dt; p.vz += z * n * dt; const v = Math.hypot(p.vx, p.vz); if (v > 13) { p.vx *= 13 / v; p.vz *= 13 / v; } if ((this.bite8 = (this.bite8 || 0) - dt) <= 0) { this.bite8 = 0.75; const hp = this.game.hp; p.hurt = 0; this.hit(11, 'wind'); if (this.game.hp < hp) this.game.emit('carried', {}); } }
  /** The calm in the middle. It waits where there is something he has to see, and it only goes on with him in it. */
  middle(dt) {
    const e = this.eye8, q = this.stage.eye, p = this.p, stop = q.stops[e.at], to = q.stops[e.at + 1], d = Math.hypot(p.x - e.x, p.z - e.z); e.still = true;
    if (to && (!stop[2] || this.spots.find((s) => s.id === stop[2])?.done) && d < e.r) { const L = Math.hypot(to[0] - e.x, to[1] - e.z), v = q.speed * dt; e.still = false; if (!e.told) { e.told = true; this.game.emit('drift', {}); } if (L <= v) { e.x = to[0]; e.z = to[1]; e.at++; e.told = false; } else { e.x += (to[0] - e.x) / L * v; e.z += (to[1] - e.z) / L * v; } }
    this.gust = Math.max(0, Math.min(1, (d - e.r) / 1.5)); if (d <= e.r) return; const x = (p.x - e.x) / d, z = (p.z - e.z) / d;
    this.carry(-z * 0.8 - x * 0.5, x * 0.8 - z * 0.5, 40, dt); // round and round, and slowly back in: it wants him to come and look
  }
}

export const NIGHT = Object.freeze({ id: 8, Play: Gale, name: 'Paid in Full', place: 'Park Avenue, to Lafayette Park', blade: true, darkness: 8, blurb: 'In eighteen ninety-six the wind came down this street and took everything that wasn\u2019t paid for. Tonight it\u2019s back, and it has Howard\u2019s name on a bill.', scene: { at: [-1.4, 2.3, -30], to: [1.5, 4.6, -70] }, skill: 'Get something between you and the wind', outro: [E('That\u2019s the eighth night, Howard. The book is closed. I\u2019m the one who closed it.'), H('Then how come I can still hear somebody writing?')], stages: [
  { mode: 'foot', set: 'park8', streetReference: PARK, start: [0, 0, 9], floor: -9, solids: street(), wind: { every: 11.5, blow: 4, warn: 2.8, push: 112, phase: 0 }, intro: [H('Park Avenue, at Mississippi. That\u2019s Lafayette Park behind the fence. May twenty-seventh, eighteen ninety-six, a little after five in the afternoon, a tornado came right through here. That\u2019s real. That\u2019s in the books.'), E('It killed at least two hundred and fifty-five people in one evening. Tonight it\u2019s a hundred and thirty years late, Howard, and it\u2019s coming back up its own street.')], goalText: 'Get to the park gate', notes: [[6.6, 2.4, -35, 'Final notice. Your account has been carried by the wind.'], [-6.6, 2.4, -118, 'One roof. One street of trees. One hundred thirty years of interest.']],
    foes: [['knife', 2, 0, -46, { sight: 20 }], ['hound', -2, 0, -76, { sight: 16 }], ['gun', 3, 0, -118, { sight: 26 }], ['hound', 2, 0, -147, { sight: 16 }], ['knife', -2, 0, -172, { sight: 20 }]], wardens: [[0, 0, -90], [1, 0, -186]], heavy: [['hound', 4, 0, -104, { sight: 18 }]], exit: [-6, 0, -203, 2.6], spots: [
      { id: 'sky', x: 0, y: 1, z: 1, r: 4, auto: true, must: 'Look down the street', lines: [H('The sky\u2019s green. It\u2019s the middle of the night, and the sky\u2019s green. And way down there something\u2019s turning.'), E('When you hear it breathe in, get something solid between you and it. Then hold on.')] },
      { id: 'bill', x: -2.8, y: 1, z: -38.6, r: 2.6, label: 'Read what\u2019s nailed to the wagon', must: 'Something\u2019s nailed to that wagon', need: 'sky', lines: [H('It\u2019s a bill. Seven lines, one for every night I\u2019ve been out here. It\u2019s got what I did, and it\u2019s got what it cost. And there\u2019s an eighth line, and the ink\u2019s still wet.')] },
      { id: 'keeper', x: -2.6, y: 1, z: -108.6, r: 2.8, label: 'Get down beside him', must: 'Somebody\u2019s behind the other wagon', need: 'bill', lines: [K('Mind the little one! Mind the little one! It\u2019s the last I\u2019ve got.'), H('An old man in a park uniform, dirt up to his elbows. He\u2019s wrapped around a tree about as big as an umbrella. He\u2019s counted every one it took. He\u2019s still counting.')], ask: { who: 'Groundskeeper', text: 'I can\u2019t hold it through another one. Not by myself. What would you do?', options: [
        { label: 'Hold it with him', lines: [H('I get my arms around it, over his. The wind comes, and it goes on for about a year. When it quits, there\u2019s only my arms. And there\u2019s one new leaf.'), K('Forty years, son. Give it forty years. Then sit under it.')], ledger: ['mercy', 'Held a tree in the wind for a man who won\u2019t see it grown.'] },
        { label: 'Tell him to let go', lines: [H('He looks at me like nobody ever told him he could. He opens his hands. It goes up, and he goes up after it, and he\u2019s smiling, and I wish he wasn\u2019t.')], ledger: ['debt', 'Told a man to let go of the last thing he was holding.'] },
        { label: 'Ask him what the bill is for', lines: [K('It isn\u2019t for what you took. Everybody thinks that. It\u2019s for what you were given.')], ledger: ['seen', 'Found out what the bill was for.'] }] } }],
    path: [[0, 0, 1], [-1.4, 0, -20], [2, 0, -34], [-2.8, 0, -38.8, 'use'], [1.6, 0, -44], [1, 0, -58], [4.6, 0, -68], [-1, 0, -78], [-2.4, 0, -96], [-2.6, 0, -108.8, 'use'], [1.4, 0, -114], [1.4, 0, -130], [-4.8, 0, -139], [-1, 0, -148], [-2.6, 0, -166], [2.4, 0, -178], [0.6, 0, -190], [-2, 0, -198], [-6, 0, -203]] },
  { mode: 'foot', set: 'eye8', start: [0, 0, 9], floor: -8, solids: eye(), eye: { r: 8.5, speed: 2.5, stops: [[0, 9], [0, 2], [-9, -16, 'piano'], [6, -34, 'rings'], [0, -58], [0, -68, 'teller']] }, wardens: [[4, 0, -27], [-3, 0, -60]], foes: [], heavy: [['hound', 5, 0, -40, { sight: 14 }]], intro: [H('It\u2019s quiet. It\u2019s so quiet I can hear my own coat. The wind\u2019s going around us like a wall, and I\u2019m standing in the hole in the middle.'), E('That\u2019s the eye. It\u2019s walking, Howard. Stay inside it. If it leaves without you, I can\u2019t read you back.')], goalText: 'Stay in the eye', notes: [[-4.4, 2.2, -8, 'Trees, all. Fence, all. Music, returned to sender.'], [2.4, 2.4, -48, 'Nothing is ever taken. It is only collected.']], spots: [
    { id: 'piano', x: -10, y: 1, z: -17.6, r: 2.8, label: 'Lift the lid', must: 'Find what\u2019s playing', lines: [H('There\u2019s a grand piano in the lake. A lady wrote that down, years after. They found one right here, after the storm. This one\u2019s still going. The keys are moving, and there\u2019s nothing on the bench but water.'), H('It\u2019s that song my grandmother hummed when she thought nobody was home. I never told anybody about that. And it plays all the way up to the end, and it stops one note short.')] },
    { id: 'rings', x: 6.6, y: 0.8, z: -35.4, r: 2.8, label: 'Count the rings', must: 'Look at the big stump', need: 'piano', stump: true, lines: [H('A stump as wide as a kitchen table. I count the rings in from the bark. The war\u2019s in there. The fair\u2019s in there. I go all the way in to the middle, to the very first year.'), H('And somebody\u2019s carved it, where nobody could have ever got a knife. H. R.')] },
    { id: 'teller', x: 0, y: 1.7, z: -75, r: 3.4, label: 'Step up to the window', must: 'Go up on the bandstand', need: 'rings', lines: [T('Next, please.'), H('There\u2019s a bank teller\u2019s window, standing up on the bandstand with no bank around it. She\u2019s got sleeve garters, and a green shade, and no face at all under it. Just wind.'), T('Eight nights, Mr. Rice. You were let in, and you were let out again. Did you suppose that came free?')], ask: { who: 'Teller', text: 'The balance is one life\u2019s worth. How will you be settling tonight?', options: [
      { label: 'Pay it yourself', lines: [H('I turn out my pockets. The ticket stub, the key, the leaf. It isn\u2019t enough. So I tell her, put me down for the next eight nights. I\u2019ll work it off.'), T('Paid in full. You will be sent for.'), H('And the wind lays down. All of it, all at once, like a dog. And everywhere it lets go of something, somebody\u2019s porch light comes on.')], ledger: ['mercy', 'Paid for everybody, and signed for eight more nights.'] },
      { label: 'Charge it to the street', lines: [T('Certainly, sir. Which street?'), H('I don\u2019t say anything. I swear I don\u2019t say anything. She looks at my shoes, at the mud on them, and she writes down the one I grew up on.')], ledger: ['debt', 'Let his own street pay his bill.'] },
      { label: 'Ask to see the signature', lines: [H('She turns the book around. It\u2019s signed, down at the bottom, the way you sign for a package. It\u2019s dated May twenty-seventh, eighteen ninety-six. And it\u2019s my handwriting.'), T('You have always been very good about coming back.')], ledger: ['seen', 'Saw who signed for the storm.'] }] }, next: true }],
    path: [[0, 0, 2], [-8.6, 0, -16.4, 'use'], [5.4, 0, -34.2, 'use'], [0, 0, -58], [0, 0, -67.6], [0, 0.9, -72.4, 'jump'], [0, 0.9, -73.4, 'use']] }] });
export const CAST = Object.freeze({ Groundskeeper: { voice: 'am_puck', speed: 0.92, fire: 1.6 }, Teller: { voice: 'bf_emma', speed: 0.84, fire: 1.25 } });
export const SHOUTS = Object.freeze(['Get behind something!', 'It\u2019s got you! Get down low!', 'It\u2019s moving! Stay inside it!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  gust: { cue: 'Get behind something', bump: 0.1, sound: (s) => { s.hiss(3, 0.3, 200, 0.6); s.tone(38, 3, 0.42, 'sawtooth', 74); } },
  lee: { bump: 0.02, sound: (s) => s.tone(140, 0.18, 0.12, 'sine', 90) },
  carried: { cue: 'It\u2019s got you. Get down low', bump: 0.22, sting: 1, sound: (s) => { s.hiss(0.8, 0.45, 620, 0.6); s.tone(60, 0.6, 0.45, 'sine', 28); } },
  drift: { cue: 'It\u2019s moving. Stay inside it', bump: 0.05, sound: (s) => { s.hiss(1.8, 0.2, 320, 0.8); s.tone(52, 1.8, 0.22, 'sine', 66); } },
});
