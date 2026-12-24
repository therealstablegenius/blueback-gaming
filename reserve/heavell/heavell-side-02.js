/**
 * HEAVELL, side chapter 2: ROW NINE. A Soul Ledger trial, played any time after chapter 1. RESERVE: not released, not on the site.
 * It changes nothing in the 36 chapters: no wish is made or taken, and nobody from the saga is hurt or explained. What he does goes in the ledger.
 *
 * Place: Gillham Road in Kansas City, from East 25th Street south to the corner where East Gillham Road meets it, then Union Cemetery.
 *   Block length and corners: maps/streets/kc-crossroads.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit.
 *   The real cemetery gate is a few blocks further on, at 227 East 28th Terrace. The game moves it to that corner, and lays the grounds
 *   out its own way.
 *
 * History (true): Union Cemetery was founded in 1857 for two towns, Westport and the town of Kansas, and named for it. It was 49 acres and is
 *   27 now. In August 1889 the sexton's cottage burned with the burial records in it, 32 years of them. Wooden markers weathered away.
 *   About 55,000 people are thought to be buried there. A society has worked since 1984 to put the names back. (Read 24 Dec 2026.)
 *   https://en.wikipedia.org/wiki/Union_Cemetery_(Kansas_City,_Missouri) (1857, 49 acres, August 1889, 55,000 estimated, the unmarked graves)
 *   https://kcparks.org/?p=29805 (one cemetery for both towns, the fire, the wooden and limestone markers, 27 acres)
 *   https://theclio.com/entry/176059 (the first 32 years of records lost, the society's appeal to families in 1984)
 * Fiction: everybody Howard meets, the clerk, the book, the row and the soft places in the street. The clerk says himself he is not the sexton.
 *   Nobody who is buried there, worked there or has family there is named or portrayed.
 *
 * New rule: THE UNMARKED. Some ground has somebody in it and nothing to say who. Cross it, jump it, but stand still on it and they take hold.
 *   Then there are three ways out. Pull (jump, four times) costs blood. Cut is quick, but it's written down, and what he cut gets up. Ask them
 *   who they are (use), and wait while everything else closes in, and that ground lies quiet for good (the wide rows only for a few
 *   seconds: there are too many to ask). They'll take hold of a Warden or a
 *   hound just the same, and they don't let those go. A man who owes gets less time before they notice him.
 *
 * Rules only, no drawing (the look is heavell-side-look-02.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Veil } from './heavell-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], U = (t) => ['Underneath', t], C = (t) => ['Clerk', t];
const box = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });

/** Gillham Road, looking south. Metres along the OpenStreetMap corners from East 25th Street. */
export const GILLHAM = Object.freeze({ way: 'Gillham Road', map: 'kc-crossroads', from: [-94.578526, 39.081637], marks: Object.freeze({ 'E 25TH ST': 0, 'E GILLHAM RD': 100.7 }) });
/** soon: seconds he can stand there. pulls: jumps to get loose. ask: seconds to hear a name. sink: seconds before they have somebody else. */
export const GRIP = Object.freeze({ soon: 0.55, pulls: 4, ask: 1.7, every: 0.9, hurt: 8, sink: 1.2 });
/** The two things he can do that go in the ledger, once each. */
export const HELD = Object.freeze({ ask: { label: 'Ask them who they are', lines: [H('I quit pulling. I ask who it is. It takes them a while. It\u2019s been a while since anybody asked. Then the hands let go, one finger at a time.')], ledger: ['mercy', 'Asked somebody in the ground for their name, and waited for it.'] }, cut: { label: 'Cut the hands', lines: [E('Those were hands, Howard. They only had hold of you because you were warm.')], ledger: ['debt', 'Cut the hands that were holding on to him.'] } });

/** A soft place: centre, width and length. */
const soft = (x, z, w = 1.4, d = 2.4, more = {}) => ({ x, z, w, d, ...more });
const road = () => { const s = [box(0, -3, -47, 40, 3, 124), box(0, 0, 13.5, 40, 12, 1), box(0, 0, -101.6, 40, 5, 1.4, { gate: true })]; for (const e of [-1, 1]) for (let i = 0; i < 6; i++) s.push(box(e * 14, 0, 3 - i * 19, 12, 7 + (i * 5 + (e > 0 ? 3 : 0)) % 4 * 1.8, 19, { shop: i })); for (const [x, z] of [[-6.2, -20], [6, -52], [-6, -78]]) s.push(box(x, 0, z, 2, 1.25, 4.3, { car: true })); return s; };
export const STREET = Object.freeze([soft(0, -12), soft(-2.6, -26), soft(2.4, -31), soft(0, -44, 11, 3.2, { row: true }), soft(-3, -58), soft(1, -62), soft(3.4, -67), soft(0, -84, 11, 3.6, { row: true })]);

/** The grounds. Fences at two places, with a gap on one side and then the other, so there is no walking straight up the middle. */
export const FENCES = Object.freeze([[-46, 10], [-78, -10]]), ROWS = Object.freeze([-30, -62, -94]);
export const GRAVES = Object.freeze((() => { const out = ROWS.map((z) => soft(0, z, 43, 3.8, { row: true })); let n = 0; for (let z = -8; z > -104; z -= 5.4) { n++; if (ROWS.some((r) => Math.abs(r - z) < 4.4) || FENCES.some(([f]) => Math.abs(f - z) < 3)) continue; for (let k = -5; k < 6; k++) { const x = k * 4; if (!k) continue; const marked = (n * 7 + (k + 5) * 3) % 4 === 0; out.push(soft(x, z, 1.3, 2.3, marked ? { named: true, stone: true } : {})); } } return out; })());
const grounds = () => { const s = [box(0, -3, -52, 46, 3, 136), box(0, 0, 13, 46, 5, 1), box(0, 0, -117.5, 46, 6, 1), box(-23, 0, -52, 1, 5, 132), box(23, 0, -52, 1, 5, 132), box(0, 0, -112, 9, 5, 6, { cottage: true })]; for (const [z, gap] of FENCES) { const a = gap - 2.6, b = gap + 2.6; s.push(box((-22.5 + a) / 2, 0, z, a + 22.5, 2.6, 0.3, { fence: true }), box((22.5 + b) / 2, 0, z, 22.5 - b, 2.6, 0.3, { fence: true })); } for (const g of GRAVES) if (g.stone) s.push(box(g.x, 0, g.z - 1.35, 1, 1.15, 0.28, { stone: true })); return s; };
const room = () => [box(0, -1, 0, 10, 1, 11), box(0, 3, 0, 10, 0.3, 11), box(-4.7, 0, 0, 0.8, 3, 11), box(4.7, 0, 0, 0.8, 3, 11), box(0, 0, 5.2, 10, 3, 0.8), box(0, 0, -5.2, 10, 3, 0.8), box(0, 0, -2.6, 3.2, 0.95, 1.3, { desk: true })];

export class Ground extends Veil {
  constructor(stage, game) { super(stage, game); this.graves = (stage.graves || []).map((g) => ({ ...g })); this.grip = 0; this.loose = 0; this.held = null; this.on = null; this.soon = GRIP.soon + Math.max(-3, Math.min(4, game.ledger.weight)) * 0.05; }
  /** The unmarked ground under somebody, if there is any. */
  under(o) { return o.y < 0.25 ? this.graves.find((g) => !g.named && Math.abs(o.x - g.x) < g.w / 2 && Math.abs(o.z - g.z) < g.d / 2) || null : null; }
  goal() { return this.held ? { text: this.held.ask > 0 ? 'Wait for the answer' : 'Pull loose, or ask who it is', at: null } : super.goal(); }
  /** Once each, in the ledger and out loud. */
  write(what) { const { lines, ledger: [kind, text] } = HELD[what], L = this.game.ledger; if (L.lines.some((l) => l.ch === this.game.level.id && l.text === text)) return; L.add(kind, text, this.game.level.id); this.game.emit('lines', { lines }); }
  free() { this.held = null; this.grip = 0; this.loose = 1.5; }
  /** While they have him: what he pressed is about the hands, and nothing else. */
  hold(dt, i) {
    const h = this.held, p = this.p, g = this.game; p.vx = p.vz = 0; p.step = 0; p.roll = 0; const quiet = { ...i, f: 0, s: 0, jump: false, roll: false, use: false, fire: false };
    if (i.fire && p.cool <= 0) { const q = h.grave; this.free(); this.write('cut'); g.emit('cutloose', {}); if (!q.risen) { q.risen = true; this.wardens.push({ warden: true, x: q.x, y: 0, z: q.row ? p.z - 2.6 : q.z, vx: 0, vz: 0, yaw: 0, hp: 90, max: 90, state: 'REST', t: 0, v: 0, awake: true, risen: true }); g.emit('risen', {}); } return { ...quiet, fire: true }; }
    if (h.ask > 0) { if (g.hp < h.hp) { h.ask = 0; h.hp = g.hp; } else if ((h.ask -= dt) <= 0) { if (!h.grave.row) h.grave.named = true; this.free(); if (h.grave.row) this.loose = 5; this.write('ask'); g.emit('settled', {}); return quiet; } return quiet; }
    if (i.use) { h.ask = GRIP.ask; h.hp = g.hp; g.emit('asking', {}); return quiet; }
    if (i.jump) { g.emit('tug', {}); if (++h.pull >= GRIP.pulls) { this.free(); p.vy = 4.6; p.ground = false; g.emit('pulled', {}); return quiet; } }
    if ((h.bite -= dt) <= 0) { h.bite = GRIP.every; p.hurt = 0; this.hit(GRIP.hurt, 'ground'); } return quiet;
  }
  step(dt, i) {
    const g = this.game, p = this.p; if (!this.graves.length || g.asking || this.over || this.stop > 0) return super.step(dt, i); if (this.held) { i = this.hold(dt, i); if (g.play !== this) return; }
    super.step(dt, i); if (this.over || g.asking || g.play !== this) return; this.loose -= dt;
    if (!this.held) { const q = p.ground && p.roll <= 0 && !p.climb && !p.vault ? this.under(p) : null; if (q && !this.on) g.emit('soft', {}); this.on = q; if (q && this.loose <= 0) { this.grip += dt; if (this.grip > this.soon) { this.held = { grave: q, pull: 0, bite: GRIP.every, ask: 0, hp: g.hp }; p.vx = p.vz = 0; g.emit('taken', {}); } } else this.grip = Math.max(0, this.grip - dt * 2); }
    const take = (o, dead, end) => { if (dead || !o.awake || (o.risen && o.t < 2 && o.sink === undefined)) return; if (!this.under(o)) { o.sink = 0; return; } if ((o.sink = (o.sink || 0) + dt) > GRIP.sink) { end(); g.emit('sunk', o); } };
    for (const w of this.wardens) take(w, w.state === 'DEAD', () => this.wound(w, 999, true)); for (const f of this.foes) take(f, f.hp <= 0, () => this.damage(f, 999));
  }
}

export const CHAPTER = Object.freeze({ id: 's2', side: 2, Play: Ground, blade: true, darkness: 5, name: 'Row Nine', place: 'Union Cemetery', blurb: 'In eighteen eighty-nine, the book that said who was buried here burned up. Tonight somebody\u2019s filling it in again. He\u2019s got Howard\u2019s first name already.', outro: [H('I\u2019m on the grass at the top of the hill, and it\u2019s only a park. A little house. A sign with the hours on it.'), E('Some of them got their names back, you know. People still come out here on weekends and look for the rest.'), H('There was a card in my pocket when I got home. The kind they hand you at a funeral. It\u2019s got my first name on it. And then a space.')], stages: [
  { mode: 'foot', set: 'gillham2', streetReference: GILLHAM, start: [0, 0, 8], floor: -9, seed: 31, solids: road(), graves: STREET, goalText: 'Go up to the gate', intro: [H('Gillham Road, going south off Twenty-Fifth. My phone says there\u2019s a graveyard a few blocks on. My phone\u2019s wrong. I can see the gate from here.'), E('Two towns buried their dead in there, Howard. Westport, and the town of Kansas. Eighteen fifty-seven. One graveyard for both, so they called it Union.')],
    notes: [[-6, 2.4, -24, 'Visitors are asked for their names at the gate. Visitors are asked again on the way out.'], [6, 2.4, -72, 'The ground closes at dusk. Please be on top of it.']], foes: [['hound', 3, 0, -39, { sight: 17 }], ['knife', -4, 0, -70, { sight: 20 }], ['hound', -2, 0, -90, { sight: 15 }]], wardens: [[0, 0, -54], [0, 0, -91]], heavy: [['hound', 4, 0, -76, { sight: 16 }]], spots: [
      { id: 'soft', x: 0, y: 0.5, z: -3, r: 3.4, auto: true, must: 'Walk up the road', lines: [H('The street\u2019s soft. There\u2019s a patch up here about as long as I am, and it gives when I lean on it.'), E('This was forty-nine acres once. It\u2019s twenty-seven now. Nobody told the ones underneath where the new fence is. Walk over them if you have to. Don\u2019t stand still.'), H('What happens if I stand still?'), E('They think you came to visit. If they take hold, jump until you\u2019re loose. Or ask them who they are, and wait. You can cut them. But then they get up.')] },
      { id: 'gate', x: 0, y: 1.4, z: -99.8, r: 3, label: 'Open the gate', must: 'Get to the gate', need: 'soft', lines: [H('There\u2019s a list wired to the gate. Typed up neat, like for a party. Every line\u2019s been scratched out but one, and the ink on that one\u2019s still wet.'), H('It says Howard. That\u2019s all it says. Howard.'), E('Then he hasn\u2019t got all of it yet. Don\u2019t tell anybody in there your last name.')], next: true },
      /* never walked up to: this is where the words for the hands are kept, so the page and the voices know them */
      { id: 'held', x: 0, y: -60, z: 400, r: 0, need: 'never', must: 'Wait for the answer', lines: [], ask: { text: 'Pull loose, or ask who it is', options: [HELD.ask, HELD.cut] } }],
    path: [[0, 0, -3], [0, 0, -9.6], [0, 0, -15, 'jump'], [0, 0, -41], [0, 0, -47, 'jump'], [-1, 0, -60], [0, 0, -81], [0, 0, -87, 'jump'], [0, 0, -98.4, 'use']] },
  { mode: 'foot', set: 'union2', start: [0, 0, 9], floor: -9, seed: 37, solids: grounds(), graves: GRAVES, goalText: 'Get to the cottage', intro: [H('Fifty-five thousand people in here. That\u2019s what they figure. Nobody can say for sure, and I think I\u2019m about to find out why.'), E('August of eighteen eighty-nine. The sexton\u2019s cottage caught fire with the books inside it. Thirty-two years of names. A lot of these folks only ever had a board to mark them, and boards rot.')],
    notes: [[-2.4, 2.2, -20, 'If you can read this stone, it is not yours.'], [10, 3.2, -46.4, 'Here lies. Here lies. Here lies.'], [-2, 2.2, -86, 'Room has been made.']], foes: [['hound', 6, 0, -37, { sight: 15 }], ['gun', 2, 0, -56, { still: true, sight: 22 }], ['knife', 6, 0, -69.6, { sight: 18 }], ['hound', -6, 0, -87, { sight: 15 }], ['hound', 2, 0, -100, { sight: 14 }]], wardens: [[0, 0, -24], [2, 0, -42.8], [10, 0, -48.4], [-6, 0, -70], [-2, 0, -86.6], [2, 0, -103]], heavy: [['hound', -10, 0, -70, { sight: 16 }]], spots: [
      { id: 'stone', x: -2.4, y: 0.8, z: -14.6, r: 2.2, label: 'Kneel down and listen', must: 'Somebody\u2019s talking', lines: [U('Could you read me mine? I can\u2019t get around to the front of it.'), H('It\u2019s coming from under the grass. There\u2019s a stone, and the rain\u2019s had it more than a hundred years. I can feel there were letters. I can\u2019t make them be anything.')], ask: { who: 'Underneath', text: 'It wouldn\u2019t be long. What does it say?', options: [
        { label: 'Tell her it\u2019s worn away', lines: [H('I tell her. She\u2019s quiet a good long time. Then she says that\u2019s all right, and are there flowers. And I say there\u2019s clover. There is. There\u2019s clover all over it.')], ledger: ['mercy', 'Told her the stone was blank, and that there was clover.'] },
        { label: 'Make up a name', lines: [U('Oh. That\u2019s pretty.'), H('She says it over and over, getting used to it. And every time she does, off to my left, somebody else starts crying.')], ledger: ['debt', 'Gave her a name that belonged to somebody else.'] },
        { label: 'Ask what she remembers', lines: [U('A blue cup. I left it on the step. I was going to go back out and get it.')], ledger: ['seen', 'Found out what\u2019s left when the name goes.'] }] } },
      { id: 'row', x: 0, y: 0.5, z: -26, r: 3.4, auto: true, need: 'stone', must: 'Go on up the hill', lines: [H('There\u2019s no stones in this stretch at all. Just grass, going up and down a little, like somebody asleep.'), E('That\u2019s where they put the ones nobody paid for. Jump it, Howard. Don\u2019t walk on it. There\u2019s too many to ask.')] },
      { id: 'cottage', x: 0, y: 1.2, z: -108.4, r: 2.6, label: 'Go inside', must: 'Get to the cottage', need: 'row', lines: [H('A little house with every window lit up orange. It\u2019s on fire. It\u2019s been on fire so long there\u2019s a path worn to the door.'), H('There\u2019s no smoke, though. And over the fire, I can hear a pen.')], next: true }],
    path: [[0, 0, -8], [-1.4, 0, -14, 'use'], [0, 0, -26.6], [0, 0, -33.4, 'jump'], [0, 0, -42.6], [10, 0, -43.4], [10, 0, -48.6], [0, 0, -48.6], [0, 0, -58.8], [0, 0, -65.4, 'jump'], [0, 0, -74.6], [-10, 0, -75.4], [-10, 0, -80.8], [0, 0, -80.8], [0, 0, -90.8], [0, 0, -97.4, 'jump'], [0, 0, -107.4, 'use']] },
  { mode: 'foot', set: 'cottage2', start: [0, 0, 3.6], floor: -8, solids: room(), goalText: 'Get out of the book', foes: [], intro: [H('It\u2019s all burning in here, and it isn\u2019t hot. It\u2019s only bright. Like the fire just wants to see what he\u2019s writing.'), E('Don\u2019t give him a whole name, Howard. Not yours, not mine, not anybody\u2019s.')], notes: [[3.4, 2.1, -4.6, 'Nobody is missing. They are only out of order.']], spots: [
      { id: 'clerk', x: 0, y: 1, z: -1.4, r: 2.4, label: 'Talk to the man at the desk', must: 'There\u2019s a man at the desk', lines: [C('Shut the door, would you? The pages blow.'), H('He\u2019s an old man with his cuffs burned off to the elbow. He\u2019s got a book as wide as a door, and he\u2019s writing in the one side as fast as the fire takes it off the other.'), C('I\u2019m not the sexton, sir. I\u2019m from row nine. I only came up to see if they had mine down right.')], ask: { who: 'Clerk', text: 'I\u2019ve written every name I ever heard, and not one of them turns around. Do you know me?', options: [
        { label: 'Sit down and read with him', lines: [H('I sit. We go down the page together, him reading and me turning. He doesn\u2019t find it. But about the third page, he quits looking up at the door.')], ledger: ['mercy', 'Sat down in the fire and read with him.'] },
        { label: 'Tell him you know him', lines: [C('You do?'), H('He puts the pen down. He folds his hands, and he waits. And I\u2019ve got nothing, and I have to watch him work that out.')], ledger: ['debt', 'Told a lost man he knew him, and had nothing after that.'] },
        { label: 'Ask where he gets the names', lines: [C('They give them to me, sir. On the telephone, mostly. People will tell you a name, if you sound tired.')], ledger: ['seen', 'Found out how he gets the names.'] }] } },
      { id: 'book', x: 0, y: 1, z: -1.4, r: 2.4, label: 'Look at the book', must: 'Look at the last page', need: 'clerk', lines: [H('It\u2019s the last page. Both columns, full, clear to the bottom. There\u2019s one line empty. And outside, everybody under that grass has gone quiet, to hear who it is.'), C('It has to be somebody, sir. It won\u2019t close with a blank in it.')], ask: { who: 'Clerk', text: 'Whose name goes on the last line?', options: [
        { label: 'Write down everything but a name', lines: [H('I write, somebody. Somebody who couldn\u2019t get around to the front of the stone. Somebody from row nine. I write till the line won\u2019t hold any more, and then I go up the side of the page.'), C('Well. That\u2019s me, then.'), H('And the fire goes out. Just like that. Like it finally got to the end.')], ledger: ['mercy', 'Wrote down everything but the name, and it was enough.'] },
        { label: 'Read him one off your phone', lines: [H('I scroll till I hit somebody I never call. I read it out, first and last. He thanks me, and he blots it.'), H('When I look down again there\u2019s no name on that number. There\u2019s just the number. And it\u2019s ringing.')], ledger: ['debt', 'Read him a stranger\u2019s whole name off his phone.'] },
        { label: 'Turn the book around', lines: [H('I turn it so I can see it right way up. It\u2019s all of them. It\u2019s fifty-five thousand names. And every one is in my handwriting.'), E('Put it down, Howard.')], ledger: ['seen', 'Saw whose handwriting it was.'] }] }, next: true }],
    path: [[0, 0, -0.6, 'use'], [0, 0, -0.6, 'use']] }] });
export const CAST = Object.freeze({ Underneath: { voice: 'bf_emma', speed: 0.84, fire: 1.35, kbps: 64 }, Clerk: { voice: 'bm_fable', speed: 0.88, fire: 1.4, kbps: 64 } });
export const SHOUTS = Object.freeze(['They have hold of you! Pull, or ask!', 'It\u2019s getting up!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  soft: { bump: 0.02, sound: (s) => s.tone(72, 0.35, 0.22, 'sine', 48) },
  taken: { cue: 'They have hold of you. Pull, or ask', bump: 0.18, sting: 0.7, sound: (s) => { s.tone(88, 0.8, 0.45, 'sine', 36); s.hiss(0.5, 0.35, 420); } },
  tug: { bump: 0.06, sound: (s) => s.hiss(0.18, 0.3, 600) },
  pulled: { bump: 0.1, sound: (s) => s.hiss(0.35, 0.35, 900) },
  asking: { sound: (s) => { s.tone(196, 1.6, 0.1, 'sine', 196); s.tone(294, 1.6, 0.05, 'sine', 294); } },
  settled: { sound: (s) => { s.tone(262, 1.4, 0.14, 'sine', 262); s.tone(392, 1.8, 0.1, 'sine', 392); } },
  cutloose: { bump: 0.12, sting: 0.4, sound: (s) => s.hiss(0.25, 0.4, 2600, 0.9, 'bandpass') },
  risen: { cue: 'It\u2019s getting up', bump: 0.16, sound: (s) => s.tone(52, 1.8, 0.4, 'sawtooth', 78) },
  sunk: { bump: 0.05, sound: (s) => { s.tone(120, 0.9, 0.3, 'sine', 30); s.hiss(0.7, 0.25, 300); } },
});
