/**
 * HEAVELL, side chapter 4: FIFTY CENTS A DAY. A Soul Ledger trial, played any time after chapter 1. RESERVE: not released, not on the site.
 * It changes nothing in the 36 chapters: no wish is made or taken, and nobody from the saga is hurt or explained. What he does goes in the ledger.
 *
 * Place: Vine Street in Kansas City, from East 21st Street north toward the old bridge, then the yard and the cells of the city workhouse.
 *   Block length and corners: maps/streets/kc-18th-and-vine.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The
 *   real building, at 2001 Vine, stands beside that block. The game puts it across the end of the street, and makes up its yard and its inside.
 *
 * History (true): the castle on Vine Street opened in December 1897 as the city workhouse. Prisoners quarried the yellow limestone for it on the
 *   spot. It held people for petty offenses: vagrants, drunks, people with debts and fines. In the jail across the street that it replaced, men
 *   broke rocks to work off their fines at fifty cents a day. It had a steel-lined dungeon with the light shut out, and it is written that
 *   anybody caught stealing bread was chained there standing up. It closed by 1924. Afterward the city used it for storage, Marines trained
 *   there, and for a time stray dogs were put down there. It has been empty since 1972 and the roof is gone. (Read 25 Dec 2026.)
 *   https://en.wikipedia.org/wiki/City_workhouse_castle (December 20 1897, fifty cents a day by 1896, the dungeon, the bread, the later uses)
 *   https://kclibrary.org/blog/castle-or-prison-stone-ruins-line-vine-street-kansas-city-kcq-answers-why (the stone quarried by prisoners, petty
 *   offenses, the steel-lined dungeon, 1924)
 *   https://theclio.com/entry/24302 (petty offenders, vagrants and debtors; closed 1924; empty from 1972)
 * Fiction: the man on the chain, the turnkey, the book, the charges in it, the dog, and the leg irons. Nobody who was held there, worked there or
 *   owns it is named or portrayed, and the man's two dollars are made up.
 *
 * New rule: THE CHAIN. He's chained at the ankle to a man who can't hurry. If he runs out of chain, it stops him. But the chain is good for
 *   something: pulled tight, it takes the legs out from under whatever runs into it. A Warden goes down where one cut finishes it, and a dog or a
 *   man with a knife doesn't get up. He can tell the man to wait (use, with nothing else in reach), and then back off till the man is between him and it.
 *   A man who owes gets less of it.
 *
 * Rules only, no drawing (the look is heavell-side-look-04.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Veil } from './heavell-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], M = (t) => ['Man on the chain', t], T = (t) => ['Turnkey', t];
const box = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });

/** Vine Street, looking north. Metres along the OpenStreetMap corners from East 21st Street. The last one is where the bridge starts. */
export const VINE = Object.freeze({ way: 'Vine Street', map: 'kc-18th-and-vine', from: [-94.563536, 39.087139], marks: Object.freeze({ 'E 21ST ST': 0 }), end: 121.7 });
/** long: metres of chain. tight: how much of it has to be out before it trips anybody. walk, trot: how fast the man goes. keep: how near he comes. */
export const CHAIN = Object.freeze({ long: 6.6, link: 0.28, tight: 0.6, walk: 3.6, trot: 5.4, keep: 2.4, reach: 0.75, again: 2.4 });

const road = () => { const s = [box(0, -3, -56, 40, 3, 140), box(0, 0, 13.5, 40, 12, 1), box(0, 0, -123.2, 40, 11, 3, { castle: true })]; for (const e of [-1, 1]) for (let i = 0; i < 7; i++) s.push(box(e * 14.2, 0, 4 - i * 19.4, 12, 3.4 + (i * 5 + (e > 0 ? 2 : 0)) % 4 * 1.5, 19.4, { lot: i })); for (const [x, z] of [[-5.4, -22], [5.6, -46], [-5.6, -78], [5.4, -100]]) s.push(box(x, 0, z, 2.2, 1.2, 2.6, { block: true })); return s; };
const yard = () => { const s = [box(0, -3, -44, 46, 3, 124), box(0, 0, 14, 46, 7, 1), box(0, 0, -97.5, 46, 13, 3, { keep: true }), box(-23, 0, -44, 1, 7, 124), box(23, 0, -44, 1, 7, 124)]; for (const [x, z, k] of [[-10.5, -20, 1], [10.5, -42, 2], [-10, -62, 3]]) s.push(box(x, 0, z, 3, 1.3, 3, { rock: k })); for (const [x, z] of [[8, -14], [-3, -36], [6, -58]]) s.push(box(x, 0, z, 3.2, 1.25, 1.6, { cart: true })); for (let i = 0; i < 6; i++) s.push(box(20.6, 0, -66 - i * 3.6, 4, 2.2, 0.16, { pen: i })); return s; };
const cells = () => [box(0, -1, 0, 13, 1, 24), box(0, 8, 0, 13, 0.3, 24), box(-6.2, 0, 0, 0.8, 8, 24), box(6.2, 0, 0, 0.8, 8, 24), box(0, 0, 11.6, 13, 8, 0.8), box(0, 0, -11.6, 13, 8, 0.8), box(0, 0, -7.4, 2.6, 1, 1.1, { desk: true })];

/** stage.mate: he's already on the other end when the stage starts. */
export class Shackle extends Veil {
  constructor(stage, game) { super(stage, game); this.long = CHAIN.long + Math.max(-3, Math.min(4, game.ledger.weight)) * CHAIN.link; this.mate = null; this.pulled = 0; if (stage.mate) this.clasp(stage.start[0] + 1.6, stage.start[2] + 1); }
  clasp(x, z) { this.mate = { x, y: 0, z, yaw: Math.PI, v: 0, stay: false, stuck: 0 }; }
  get out() { return this.mate ? Math.hypot(this.mate.x - this.p.x, this.mate.z - this.p.z) : 0; }
  get tight() { return !!this.mate && this.out > this.long * CHAIN.tight; }
  touch(q) { super.touch(q); if (q.cuff) { this.clasp(q.cuff[0], q.cuff[1]); this.game.emit('clasp', {}); } }
  /** With nothing else in reach, use tells the man to wait, or to come along. */
  use(i) { if (!this.mate || this.near()) return super.use(i); this.mate.stay = !this.mate.stay; this.game.emit(this.mate.stay ? 'stay' : 'along', {}); }
  goal() { const m = this.mate; return m?.stay && this.pulled > 0.7 ? { text: 'That\u2019s all the chain. Call him along.', at: m } : super.goal(); }
  /** Room for somebody to stand here? */
  free(x, z) { return !this.solids.some((b) => !b.gone && x + 0.36 > b.x0 && x - 0.36 < b.x1 && z + 0.36 > b.z0 && z - 0.36 < b.z1 && b.y1 > 0.5 && b.y0 < 1.6); }
  step(dt, i) {
    const g = this.game; if (!this.mate || g.asking || this.over || this.stop > 0) return super.step(dt, i); super.step(dt, i); if (this.over || g.asking || g.play !== this) return; this.walk(this.slow > 0 ? dt * 0.4 : dt);
  }
  walk(dt) {
    const m = this.mate, p = this.p, dx = p.x - m.x, dz = p.z - m.z, d = this.out || 1; m.v = 0;
    if (d > 0.6) m.yaw = Math.atan2(dx, dz); if (!m.stay && d > CHAIN.keep) { const v = d > this.long * 0.8 ? CHAIN.trot : CHAIN.walk, x = dx / d * v * dt, z = dz / d * v * dt, go = (a, b) => { if (!this.free(m.x + a, m.z + b) && m.stuck < 0.8) return false; m.x += a; m.z += b; return true; }; /* there isn't much left of him: held up long enough, he comes through */
      if (go(x, z)) { m.v = v; m.stuck = Math.max(0, m.stuck - dt); } else { m.stuck += dt; if (go(Math.sign(x || 1) * v * dt, 0) || go(0, Math.sign(z || 1) * v * dt)) m.v = v; } }
    const now = this.out; if (now > this.long) { const k = this.long / now, x = m.x + (p.x - m.x) * k, z = m.z + (p.z - m.z) * k; if (this.free(x, z) || p.y > 0.4) { p.x = x; p.z = z; } else { m.x += (p.x - m.x) * (1 - k); m.z += (p.z - m.z) * (1 - k); } if (this.pulled <= 0) this.game.emit('yank', {}); this.pulled = Math.min(1, this.pulled + dt * 1.6); } else this.pulled = Math.max(0, this.pulled - dt * 2);
    this.sweep(dt);
  }
  /** Whatever runs into a tight chain goes over it. */
  sweep(dt) {
    const m = this.mate, p = this.p, on = this.tight && p.y < 0.6, dx = p.x - m.x, dz = p.z - m.z, L = dx * dx + dz * dz || 1, hit = (o) => { o.trip = (o.trip || 0) - dt; if (!on || !o.awake || o.trip > 0 || Math.abs(o.y) > 0.6) return false; const u = ((o.x - m.x) * dx + (o.z - m.z) * dz) / L; if (u < 0.1 || u > 0.9 || Math.hypot(o.x - m.x - dx * u, o.z - m.z - dz * u) > CHAIN.reach) return false; o.trip = CHAIN.again; this.game.emit('tripped', o); return true; };
    for (const w of this.wardens) if (!['DEAD', 'KNIT', 'STAGGERED'].includes(w.state) && hit(w)) { w.state = 'STAGGERED'; w.t = 0; w.done = false; } for (const f of this.foes) if (f.hp > 0 && hit(f)) this.damage(f, 60);
  }
}

export const CHAPTER = Object.freeze({ id: 's4', side: 4, Play: Shackle, blade: true, darkness: 7, name: 'Fifty Cents a Day', place: 'The castle on Vine Street', blurb: 'There\u2019s a castle on Vine Street, and nobody royal ever slept in it. The city locked people up there for being broke. Tonight one of them\u2019s still working it off, and Howard\u2019s on the other end of the chain.', outro: [H('The sun\u2019s coming up on Vine Street, and it\u2019s only walls. There\u2019s no roof on it. There\u2019s trees growing where the floor was.'), E('They locked it up in nineteen twenty-four, Howard. It\u2019s been empty since seventy-two. And every stone in it is still sitting right where one of those men set it down.'), H('I got home, and I took my boots off. There\u2019s a mark around my ankle. It goes all the way around, like a ring. And there\u2019s four more, just under it, that I don\u2019t remember getting.')], stages: [
  { mode: 'foot', set: 'vine4', streetReference: VINE, start: [0, 0, 8], floor: -9, seed: 47, solids: road(), goalText: 'Go up to the castle', intro: [H('Vine Street, going north off Twenty-First. And there\u2019s a castle at the end of it. I\u2019m not being funny. It\u2019s got a tower, and teeth all along the top.'), E('That\u2019s the city workhouse. Eighteen ninety-seven. It was for drunks, and drifters, and anybody who owed and couldn\u2019t pay. They dug the stone for it out of the ground right here. The prisoners did.'), H('They built their own jail?'), E('And then somebody shut the door.')],
    notes: [[-7.4, 2.2, -32, 'Every man is paid what he is worth, less expenses.'], [7.4, 2.2, -88, 'Do not count out loud. It upsets the others.']], foes: [['hound', 2, 0, -50, { sight: 17 }], ['knife', -3, 0, -84, { sight: 19 }], ['hound', 3, 0, -107, { sight: 15 }]], wardens: [[0, 0, -36], [2, 0, -72], [-2, 0, -98]], heavy: [['hound', -3, 0, -92, { sight: 16 }]], spots: [
      { id: 'iron', x: 0, y: 0.4, z: -8, r: 3.2, auto: true, cuff: [2.4, -13], must: 'Walk up the road', lines: [H('There\u2019s a leg iron lying in the road, wide open. The chain on it goes off up the street, into the dark.'), E('Go around that, Howard.'), H('It shut. I never even touched it.'), M('I\u2019m sorry, sir. I\u2019m sorry. It does that. I\u2019ll try and keep up.'), E('He\u2019s going as fast as he can. But that\u2019s good iron. Get him between you and whatever\u2019s coming, and pull it tight. See what goes over it.'), H('Can I ask him to wait?'), E('You can ask him. He\u2019s used to that.')] },
      { id: 'curb', x: -4.6, y: 0.8, z: -59, r: 2.4, label: 'Sit down with him', must: 'He needs to sit down', need: 'iron', lines: [H('He sits down on the curb. So I\u2019m sitting down.'), M('It was two dollars, sir. That\u2019s all it was. And they give you fifty cents a day against it. I was never any good at figures.')], ask: { who: 'Man on the chain', text: 'How many days is that, mister?', options: [
        { label: 'Count it out with him', lines: [H('We do it on his fingers. It\u2019s four. So we do it again, and it\u2019s four. He keeps those four fingers up a long time after that. He looks at them like they belong to somebody.')], ledger: ['mercy', 'Counted it out with him, twice, till it came to four.'] },
        { label: 'Tell him just a few more', lines: [M('A few more. Yes, sir. That\u2019s what he says, too.'), H('He gets up. And the chain\u2019s one link shorter than it was. I watched it go.')], ledger: ['debt', 'Told him it was just a few more days.'] },
        { label: 'Ask him what he did', lines: [M('I was standing on a corner, sir.'), H('What else?'), M('It wasn\u2019t my corner.')], ledger: ['seen', 'Found out what the two dollars were for.'] }] } },
      { id: 'gate', x: 0, y: 1.4, z: -119.8, r: 3, label: 'Go in at the gate', must: 'Get to the gate', need: 'curb', lines: [H('The gate\u2019s open. It\u2019s wide open, and there\u2019s nobody on it. I ask him why he doesn\u2019t just walk out.'), M('I did, sir. I\u2019ve walked out of it every night. This is as far as it goes.')], next: true }],
    path: [[0, 0, 1], [0, 0, -12], [0, 0, -52], [-3.2, 0, -59, 'use'], [0, 0, -68], [0, 0, -100], [0, 0, -118.6, 'use']] },
  { mode: 'foot', set: 'yard4', mate: true, start: [0, 0, 9], floor: -9, seed: 53, solids: yard(), goalText: 'Work it off', intro: [H('It\u2019s a yard, and there\u2019s a wall around it, and it goes back a lot farther than it ought to. It\u2019s all rock. Big rock at this end. Little rock at the other.'), M('We\u2019ve got to break some before he\u2019ll open the door, sir. He has to hear it.')],
    notes: [[-22.3, 2.6, -28, 'Dogs will be collected.'], [22.3, 2.6, -52, 'Tomorrow is not a visiting day.']], foes: [['hound', 4, 0, -50, { sight: 15 }]], wardens: [[2, 0, -30], [-3, 0, -53], [3, 0, -74], [-2, 0, -86]], heavy: [['knife', -5, 0, -78, { sight: 18 }]], spots: [
      { id: 'rock1', x: -8.4, y: 0.8, z: -20, r: 2.3, label: 'Break the rock', must: 'Break some rock', lines: [H('There\u2019s two hammers. He picks up his, and then he looks at me till I pick up mine.'), M('That\u2019s fifty cents, sir.')], spawn: [['hound', 9, 0, -30, { awake: true }]] },
      { id: 'rock2', x: 8.4, y: 0.8, z: -42, r: 2.3, label: 'Break the rock', must: 'Break some more', need: 'rock1', lines: [M('That\u2019s a dollar. Don\u2019t say it out loud, though.'), H('Why not?'), M('He hears it. And then it turns out you had soup.')], spawn: [['hound', -9, 0, -52, { awake: true }], ['knife', -12, 0, -44, { awake: true }]] },
      { id: 'rock3', x: -7.9, y: 0.8, z: -62, r: 2.3, label: 'Break the rock', must: 'Break some more', need: 'rock2', lines: [M('And a half.'), H('What happens when you get to two?'), M('I couldn\u2019t tell you, sir. I\u2019ve never been let get there.')], spawn: [['hound', 10, 0, -70, { awake: true }], ['hound', 6, 0, -50, { awake: true }]] },
      { id: 'dog', x: 17.4, y: 0.8, z: -74.8, r: 2.4, label: 'Look in the pen', must: 'There\u2019s something in the pens', need: 'rock3', lines: [H('There\u2019s pens along this wall, and the doors are all open but one. There\u2019s a dog in it. She doesn\u2019t bark. She gets up, and she comes to the front, and she sits. Like somebody taught her once that sitting helps.'), E('After the prisoners it was storage. Then Marines. And then they brought the strays here. Not many of them went home, Howard.')], ask: { text: 'She puts one paw up on the wire.', options: [
        { label: 'Open it, and sit down with her', lines: [H('I open it, and she doesn\u2019t come out. So we go in. There\u2019s room for three, if nobody minds. After a while she puts her head down on his foot. The one with the iron on it. And he won\u2019t move that foot for anything.')], ledger: ['mercy', 'Sat down in the pen with a dog nobody came for.'] },
        { label: 'Tell her somebody\u2019s coming', lines: [H('I say it in a nice voice. And she sits up straighter. When we go, she\u2019s still sitting up straight.')], ledger: ['debt', 'Told her somebody was coming.'] },
        { label: 'Read the card on the door', lines: [H('There\u2019s a line on it for who\u2019s going to come and get her. Somebody\u2019s written, tomorrow. It\u2019s been there so long the wire\u2019s rusted right into the card.')], ledger: ['seen', 'Read the day somebody was supposed to come.'] }] } },
      { id: 'door', x: 0, y: 1.2, z: -94.4, r: 2.8, label: 'Knock', must: 'Get to the door', need: 'dog', lines: [H('There\u2019s no handle on this side of the door. He knocks for us. Three, and then one. He\u2019s done it a lot.')], next: true }],
    path: [[0, 0, 0], [-7.2, 0, -19, 'use'], [0, 0, -30], [7.2, 0, -41, 'use'], [0, 0, -50], [-6.8, 0, -61, 'use'], [0, 0, -72], [16.4, 0, -74.8, 'use'], [0, 0, -86], [0, 0, -93.2, 'use']] },
  { mode: 'foot', set: 'cells4', mate: true, start: [0.6, 0, 9], floor: -8, solids: cells(), goalText: 'Find the man with the book', foes: [], intro: [H('It\u2019s cells. Both sides, three high, all the way up. And there\u2019s a man in every one of them, standing with his back to me. There must be a hundred. And not one of them\u2019s making a sound.'), E('Don\u2019t count them, Howard. That\u2019s what he does.')], notes: [[-5.7, 2.4, -3, 'You may leave when it comes out even.']], spots: [
      { id: 'ring', x: -4.6, y: 1.2, z: 2.6, r: 2.3, label: 'Look at the wall', must: 'He\u2019s stopped at the wall', lines: [H('There\u2019s a piece of the wall that\u2019s all sheet steel, and there\u2019s rings in it, up high. Under every ring there\u2019s two worn places in the floor, about the size of a man\u2019s feet.'), E('That\u2019s the dark room. It had no light in it at all. They say if you took bread, that\u2019s where they put you. Standing up.'), M('That one\u2019s me, sir. Third from the end. It was only the heel of it.')] },
      { id: 'turnkey', x: 0, y: 1, z: -5.6, r: 2.3, label: 'Talk to the man with the book', must: 'There\u2019s a man with a book', need: 'ring', lines: [T('Name?'), H('He doesn\u2019t look up. There\u2019s a ring of keys on the desk by his hand. There must be fifty keys on it, and they\u2019re all the same key.'), T('Never mind, I have it here. Two dollars, in eighteen ninety-seven. Less fifty cents a day. Plus his soup. Plus his candle. Plus the iron, which he\u2019s had the use of.')], ask: { who: 'Turnkey', text: 'It comes to a little more than he started with. It always does. Now, which of you is paying?', options: [
        { label: 'Tear the page out', lines: [H('I tear it out. You can\u2019t do that quietly. And all the way up, on both sides, every one of them turns around.'), T('But then I won\u2019t know what he owes.'), H('And the irons fall open. His, and mine. He doesn\u2019t run. He gets down on one knee and he picks up that chain, and he coils it, real neat, so nobody\u2019ll trip on it.')], ledger: ['mercy', 'Tore the page out of the book.'] },
        { label: 'Say it isn\u2019t your debt', lines: [T('Quite right, sir. It isn\u2019t.'), H('He unlocks mine. Only mine. The man holds the iron still for him, to be a help. And then he shakes my hand. He says it was good of me to walk with him. And he means it.')], ledger: ['debt', 'Said it wasn\u2019t his debt, and walked out without him.'] },
        { label: 'Ask to see your own page', lines: [T('You don\u2019t have a page, sir. You have a shelf.'), H('He points with the pen. It goes back a long way, that shelf. There\u2019s a lamp on, down at the far end. And there\u2019s somebody sitting under it, writing.'), E('That isn\u2019t me, Howard. I need you to know that isn\u2019t me.')], ledger: ['seen', 'Found out he has a shelf.'] }] }, next: true }],
    path: [[-3.4, 0, 2.8, 'use'], [0, 0, -1], [0, 0, -4.8, 'use']] }] });
export const CAST = Object.freeze({ 'Man on the chain': { voice: 'am_michael', speed: 0.88, fire: 1.3, kbps: 64 }, Turnkey: { voice: 'am_onyx', speed: 0.94, fire: 1.35, kbps: 64 } });
export const SHOUTS = Object.freeze(['You\u2019re chained to him!', 'He\u2019ll wait there!', 'Here he comes!', 'It\u2019s down! Cut it!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  clasp: { cue: 'You\u2019re chained to him', bump: 0.14, sting: 0.4, sound: (s) => { s.tone(1500, 0.12, 0.2, 'square', 700); s.tone(180, 0.7, 0.4, 'triangle', 70); s.hiss(0.5, 0.3, 3000, 1, 'bandpass'); } },
  yank: { bump: 0.07, sound: (s) => { s.hiss(0.22, 0.3, 2800, 1.4, 'bandpass'); s.tone(240, 0.16, 0.18, 'triangle', 90); } },
  tripped: { cue: 'It\u2019s down. Cut it', bump: 0.1, sound: (s) => { s.hiss(0.4, 0.4, 3400, 1.2, 'bandpass'); s.tone(90, 0.5, 0.45, 'sine', 34); } },
  stay: { cue: 'He\u2019ll wait there', sound: (s) => s.hiss(0.18, 0.14, 2200, 1.2, 'bandpass') },
  along: { cue: 'Here he comes', sound: (s) => s.hiss(0.3, 0.16, 2600, 1.2, 'bandpass') },
});
