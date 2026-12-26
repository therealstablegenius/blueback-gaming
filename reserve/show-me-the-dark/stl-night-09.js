/**
 * Show Me the Dark, night 9: COME UP SLOW. Season two, night one. RESERVE: not released, not on the site.
 *
 * Place: North Second Street on Laclede's Landing, walking south from the Martin Luther King Bridge to the Eads Bridge, then the inside of a
 *   pier. Street line and corners: US Census TIGER/Line 2025, LINEARID 1102868912786, in axiom0-casino/floor/local-city-streets.js (stl).
 *   That file has two corners on this stretch, so only those two are marked. The buildings, the lamps and what is parked there are made up,
 *   and so is the door into the pier. There is no way in from Second Street.
 *
 * History (true, read 2026-12-24):
 *   The Eads Bridge opened July 4, 1874. Its river piers go down more than a hundred feet below the surface of the Mississippi. The men who
 *   dug for them worked in chambers of compressed air, about nine feet high, and coming back up made them sick. We call it the bends now.
 *   119 were taken ill and 14 died. Their hours were cut.
 *     https://www.pbs.org/wgbh/americanexperience/features/eads-building-bridge-pier/
 *     https://www.pbs.org/wgbh/americanexperience/features/eads-st-louis-bridge-opening-and-disasters/
 *   Another account says 15 died, so Howard gives both numbers. In June of 1874 an elephant was walked over the bridge, because people
 *   believed an elephant would never set foot on anything unsound. It crossed without trouble.
 *     https://www.press.uillinois.edu/wordpress/200-years-of-illinois-eads-and-elephants/
 *   Shifts came down to forty-five minutes, and visitors found they couldn't whistle in air that thick.
 *     https://engines.egr.uh.edu/episode/1093
 * Fiction: the river standing on the street, the elephant who won't go, the shift that never came up, and the Whistler. None of the men who
 *   worked or died there is named or portrayed, and the story says so out loud.
 *
 * New rule: THE BENDS. Going down costs nothing. Coming up does. The deeper he is, the more of it gets into his blood, and it only comes out
 *   slowly. Climb faster than that and it gets into his joints. Walk, or stop, or stand by a brass lamp, where it comes out four times as
 *   fast. On the way out of the pier the river is climbing behind him, so he can't just wait. A ledger with mercy in it gives him more room.
 *
 * Rules only, no drawing (the look is stl-look-09.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Night } from './stl-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], A = (t) => ['Handler', t], S = (t) => ['Boss', t], W = (t) => ['Whistler', t];
const wall = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });

/** North Second Street, looking south from the Martin Luther King Bridge. The river is on the left. Metres along the Census line. */
export const SECOND = Object.freeze({ way: 'N 2ND ST', source: '1102868912786', from: [-90.184286, 38.6315], to: [-90.184719, 38.629524], marks: Object.freeze({ 'DR MARTIN LUTHER KING BRG': 0, "CLEDE'S LNDG": 12.4, 'EADS BRG': 222.6 }) });
/** The brass lamps, where the air comes out of him fast: across, up, along. */
export const LAMPS = Object.freeze([[-6.1, 0, -92], [6.1, 0, -116], [-6.1, 0, -140], [6.1, 0, -164], [-6.1, 0, -188]]);
export const THINGS = Object.freeze([[-5.2, -28, 'dray'], [3, -42, 'crates'], [5.3, -60, 'dray'], [-2.4, -74, 'crates'], [-5.2, -106, 'dray'], [2, -129, 'crates'], [5.2, -148, 'dray'], [-1.6, -172, 'crates'], [5.2, -190, 'dray']]);
const SIZE = { dray: [2, 1.3, 4.6], crates: [2.6, 1.15, 1.6] };
const street = () => {
  const s = [B(0, -3, -105, 70, 3, 256, 'nave'), wall(0, 0, 14.5, 70, 9, 1), wall(0, 0, -219, 70, 12, 3, { arch: true })];
  for (const e of [-1, 1]) { s.push(wall(e * 21, 0, 3.8, 24, 9, 22.4), wall(e * 21, 0, -118.7, 24, 9, 202.6, { row: true }), wall(e * 27, 0, -12.4, 1, 6, 11)); }
  for (const [x, z, k] of THINGS) { const [w, h, d] = SIZE[k]; s.push(B(x, 0, z, w, h, d, 'nave', { [k]: true })); } s.push(wall(-1.8, 0, -202, 2.4, 3, 4.6, { she: true })); return s;
};

/** The pier. One stair around the inside of a square shaft: thirteen flights, eight steps of thirty centimetres each, a landing at every corner. */
export const TURN = [[3.4, 3.4], [3.4, -3.4], [-3.4, -3.4], [-3.4, 3.4]], RISE = 2.4, FLIGHTS = 13, TOP = RISE * FLIGHTS, FEET = 3.28;
export const landing = (k) => [TURN[k % 4][0], k * RISE, TURN[k % 4][1]];
/** Landings with a brass lamp on them. */
export const COCKS = Object.freeze([3, 6, 9, 12]);
const pier = () => {
  const s = [B(0, -1, 4, 18, 1, 22, 'nave', { bed: true }), wall(0, 0, 14.5, 18, 2.75, 1), wall(0, 0, -6.5, 18, 2.75, 1), wall(-8.5, 0, 4, 1, 2.75, 22), wall(8.5, 0, 4, 1, 2.75, 22)];
  s.push(wall(0, 2.75, 9.75, 18, 0.6, 10.5, { lid: true }), wall(0, 2.75, -5.75, 18, 0.6, 2.5, { lid: true }), wall(-6.75, 2.75, 0, 4.5, 0.6, 9, { lid: true }), wall(6.75, 2.75, 0, 4.5, 0.6, 9, { lid: true }));
  for (const [x, z, w, d] of [[0, 5, 11, 1], [0, -5, 11, 1], [-5, 0, 1, 9], [5, 0, 1, 9]]) s.push(wall(x, 3.35, z, w, TOP + 1.5, d, { shaft: true }));
  for (let k = 0; k < FLIGHTS; k++) { const [x, y, z] = landing(k), [X, , Z] = landing(k + 1), dx = Math.sign(X - x), dz = Math.sign(Z - z); if (k) s.push(B(x, y - 0.3, z, 2.2, 0.3, 2.2, 'nave', { landing: k }));
    for (let i = 0; i < 7; i++) { const u = 1.1 + (i + 0.5) * 4.6 / 7, h = y + (i + 1) * 0.3; s.push(B(x + dx * u, h - 0.3, z + dz * u, dx ? 0.7 : 2.2, 0.3, dz ? 0.7 : 2.2, 'nave', { step: true })); } }
  s.push(wall(0, TOP + 4.4, 0, 11, 0.6, 11, { lid: true }), B(3.4, TOP - 0.3, -3.4, 2.2, 0.3, 2.2, 'nave', { landing: FLIGHTS }), B(-1.1, TOP - 0.3, -3.4, 6.8, 0.3, 2.2, 'nave', { landing: 'lock' })); return s;
};

/** Coming up. stage.deep: { from, by } along the street in metres and feet a metre, or { top } in the pier. stage.river: { wait, rise }, after a spot. */
export class Deep extends Night {
  constructor(stage, game) { super(stage, game); this.air = Math.max(22, Math.min(40, 30 + game.ledger.weight * 2)); this.blood9 = this.feet(); this.river = -1.2; this.riverT = 0; this.bent = 0; this.near9 = null; }
  /** How deep he is, in feet of river. */
  feet(p = this.p) { const d = this.stage.deep; return !d ? 0 : d.top ? Math.max(0, (d.top - p.y) * FEET) : Math.max(0, Math.min(100, (-p.z - d.from) * d.by)); }
  /** How far ahead of his own blood he has climbed. Past this.air, it bites. */
  get over9() { return this.blood9 - this.feet(); }
  get lamps9() { return this.stage.lamps || []; }
  step(dt, i) { super.step(dt, i); if (this.over || this.game.asking || this.stop > 0 || !this.stage.deep) return; if (this.spots.find((q) => q.id === 'free')?.done) for (const b of this.solids) if (b.she) { b.gone = true; b.back = 1e9; } this.bends(dt); if (this.stage.river) this.rising(dt); }
  bends(dt) {
    const p = this.p, was = this.over9 / this.air, lamp = this.lamps9.find(([x, y, z]) => Math.hypot(x - p.x, z - p.z) < 2.6 && Math.abs(y - p.y) < 1.4) || null, feet = this.feet();
    if (feet >= this.blood9) this.blood9 += (feet - this.blood9) * Math.min(1, dt * 0.8); else this.blood9 = Math.max(feet, this.blood9 - (lamp ? 10 : 2.5) * dt);
    if (lamp && lamp !== this.near9 && this.over9 > 6) this.game.emit('lamp', {}); this.near9 = lamp; const k = this.over9 / this.air;
    if (k > 0.62 && was <= 0.62) this.game.emit('ears', { k }); this.bent -= dt; if (k < 1) return;
    if (p.ground) { const slow = Math.pow(0.02, dt); p.vx *= slow; p.vz *= slow; } if (this.bent <= 0) { this.bent = 0.9; p.hurt = 0; p.roll = 0; this.hit(13, 'bends'); this.game.emit('bends', { k }); }
  }
  /** The river, coming up the pier behind him. It never stops, and it is slower than a man who stops when he should. */
  rising(dt) {
    const r = this.stage.river, p = this.p; if (!this.spots.find((q) => q.id === r.after)?.done) return; if (this.riverT === 0) this.game.emit('river', {}); this.riverT += dt; if (this.riverT < r.wait) return; this.river = Math.min(r.most, this.river + r.rise * dt);
    if (p.y < this.river - 2.2 && this.safe.y > this.river - 0.6) { this.fall(); return; } if (p.y > this.river - 1.1) return; if ((this.gulp = (this.gulp || 0) - dt) <= 0) { this.gulp = 0.8; p.hurt = 0; this.hit(16, 'river'); this.game.emit('under', {}); }
  }
}

const L = landing, use = (k, dx = 0, dz = 0) => [L(k)[0] + dx, L(k)[1], L(k)[2] + dz, 'use'];
export const NIGHT = Object.freeze({ id: 9, Play: Deep, name: 'Come Up Slow', place: 'North Second Street, to the Eads Bridge', blade: true, darkness: 9, blurb: 'A work ticket came in the mail. Night shift, a hundred feet under the river. Howard never applied, and the shift he\u2019s relieving never came up.', scene: { at: [-1.6, 2.1, -150], to: [1.2, 5.2, -205] }, skill: 'Going down is free. Come up slow', outro: [E('Forty-five minutes, Howard. That\u2019s how long they let a man stay down, by the end. You were gone for nine hours.'), H('My knee aches when it rains now. And sometimes, when nobody\u2019s around, it hums.')], stages: [
  { mode: 'foot', set: 'landing9', streetReference: SECOND, start: [0, 0, 9], floor: -9, solids: street(), deep: { from: 86, by: 0.86 }, lamps: LAMPS, intro: [H('Laclede\u2019s Landing. North Second Street, right under the King Bridge. There was a work ticket in my mailbox. Night shift. Report to the Eads Bridge. It\u2019s got my name on it, and I never put in for it.'), E('That bridge opened on the Fourth of July, eighteen seventy-four. Look at the lamps down there, Howard. Look how they lean. The river is standing on this street tonight. It just hasn\u2019t gotten wet yet.')], goalText: 'Get to the door in the bridge', notes: [[6.6, 2.4, -50, 'Help wanted. Nights. Good pay for the depth. Bring your own lungs.'], [-6.6, 2.4, -150, 'The company is not responsible for what you bring up with you.']],
    foes: [['knife', 2, 0, -50, { sight: 20 }], ['hound', -3, 0, -84, { sight: 16 }], ['gun', 3, 0, -112, { sight: 24 }], ['knife', -2, 0, -156, { sight: 18 }]], wardens: [[1, 0, -100], [-1, 0, -180]], heavy: [['hound', 4, 0, -134, { sight: 16 }]], exit: [3.4, 0, -214, 2.6], spots: [
      { id: 'ticket', x: 0, y: 1, z: 1, r: 4, auto: true, must: 'Read the ticket', lines: [H('There\u2019s print on the back. Going down costs you nothing. Coming up is where you pay. Come up slow.')] },
      { id: 'board', x: -7.6, y: 1.4, z: -66, r: 2.8, label: 'Read the shift board', must: 'Find the shift board', need: 'ticket', lines: [H('It\u2019s a slate, with the night shift chalked on it. All of them went down. There\u2019s a column for coming back up, and it\u2019s empty. All the way to the bottom, it\u2019s empty.'), E('They dug the footings for that bridge from the inside, in rooms full of squeezed air. The air held the river out. And it got into their blood, and if they came up too fast it came out in bubbles. That part\u2019s true.')] },
      { id: 'elephant', x: -1.8, y: 1.4, z: -200, r: 4.4, label: 'Put a hand on her', must: 'Something big is standing at the bridge', need: 'board', lines: [H('That\u2019s an elephant. She\u2019s chained to the bridge, and she\u2019s leaning back on that chain with everything she has. And she isn\u2019t making a sound.'), A('She won\u2019t go. She went in seventy-four. Walked right across, with the whole town looking. Tonight she won\u2019t so much as put a foot on it. I hung the key back up the street, so I wouldn\u2019t be tempted. Mind how you go. It\u2019s all uphill.')] },
      { id: 'key', x: 7.4, y: 1.4, z: -122, r: 2.8, label: 'Take the key', must: 'Go back up for the key. Slowly', need: 'elephant', lines: [H('There\u2019s a key on a nail, and it\u2019s cold enough to burn. My ears are popping. I\u2019m on a flat street, and my ears are popping.')], spawn: [['hound', 2, 0, -146, { sight: 40, awake: true }]] },
      { id: 'free', x: -1.8, y: 1.4, z: -200, r: 4.4, label: 'Reach for the lock', must: 'Take the key to the elephant', need: 'key', lines: [H('June of eighteen seventy-four, they walked an elephant over this bridge to prove it would hold. Folks believed an elephant could feel a bad floor through her feet. She crossed it just fine. So what\u2019s she feeling now?')], ask: { who: 'Handler', text: 'You\u2019ve got the key, mister. She\u2019ll do what you say. What do you say?', options: [
        { label: 'Turn her loose', lines: [H('The chain drops. She turns around, slow, in the whole width of the street. She puts the end of her trunk on my face, on the right side, like somebody reading. Then she walks uphill, one foot, and rest. One foot, and rest.'), A('Look at that. Nobody ever had to tell her. She knows how to come up.')], ledger: ['mercy', 'Turned her loose, and learned how to walk from her.'] },
        { label: 'Lead her across', lines: [H('I take the chain and I say, come on, girl. And she trusts me. That\u2019s the worst part. She puts one foot on the stone, and the stone lets out a breath. Then there\u2019s just a chain in my hand, going straight down.')], ledger: ['debt', 'Talked her onto a floor she knew was bad.'] },
        { label: 'See what she\u2019s looking at', lines: [H('I get down beside her and I look where she\u2019s looking. She isn\u2019t looking at the bridge. She\u2019s looking at the bottom of it, where it goes into the ground. Something down there is whistling, and her ears move with the tune.')], ledger: ['seen', 'Heard what the elephant heard.'] }] } }],
    path: [[0, 0, 1], [-2, 0, -20], [0, 0, -38], [0, 0, -52], [-6.4, 0, -66, 'use'], [1.4, 0, -76], [1.4, 0, -100], [-2, 0, -120], [-2, 0, -140], [1.6, 0, -160], [2, 0, -180], [-0.6, 0, -197.2, 'use'], [2, 0, -186], [5.6, 0, -164, 'lamp'], [1, 0, -156], [-5.6, 0, -140, 'lamp'], [-1, 0, -128], [6, 0, -121, 'use'], [-2, 0, -130], [1.6, 0, -160], [2, 0, -180], [-0.6, 0, -197.2, 'use'], [2.6, 0, -206], [3.4, 0, -214]] },
  { mode: 'foot', set: 'pier9', start: [0, 0, 12], floor: -8, solids: pier(), deep: { top: TOP }, lamps: COCKS.map(landing), river: { after: 'crew', wait: 9, rise: 0.36, most: TOP - 2.6 }, intro: [H('A hundred feet down. It\u2019s a room, wide and low, with sand for a floor and lamps that burn too bright. My voice comes out thin. It sounds like somebody doing an impression of me.'), E('That\u2019s what is left of the air chamber. The air is packed in so tight that people who came down to look found out they couldn\u2019t whistle. That\u2019s in the books, Howard. So tell me who\u2019s whistling.')], goalText: 'Come up slow', notes: [[-4.4, 9.4, 4.4, 'Rest here. Everyone else did.'], [4.4, 21.4, -4.4, 'If you can hear the whistle, you are not alone in your blood.']], foes: [['hound', 5, 0, 6, { sight: 14 }]], wardens: [L(4), L(10)], heavy: [['hound', -5, 0, 4, { sight: 14 }]], spots: [
      { id: 'crew', x: -6.6, y: 1, z: 7.4, r: 3, label: 'Ask who\u2019s in charge', must: 'Find the night shift', lines: [H('There they are. A row of men against the wall, hats down, lunch pails between their boots. Now, I want to say this plain. These are not the men who died here. Those men had names, and I won\u2019t put words in their mouths. This is something else, wearing the hats.'), S('You\u2019re our relief? You\u2019re late. Nobody goes up till they\u2019re relieved. Rules.')], ask: { who: 'Boss', text: 'One stair, and the river\u2019s right behind the wall. Somebody has to go last. Who is it?', options: [
        { label: 'I\u2019ll go last', lines: [S('Huh. First one who ever said that.'), H('They go up past me, one at a time. One step, and rest. And every hat comes off as it goes by. Then the lamps go down, and I hear the wall start to give.')], ledger: ['mercy', 'Went last, so the night shift could go home.'] },
        { label: 'I\u2019ll go first', lines: [S('That\u2019s what I said, too.'), H('Nobody argues. They just move down the wall, all together, and there\u2019s room for one more at the end of it. It\u2019s warm. Then the wall starts to give.')], ledger: ['debt', 'Left the night shift standing in the dark.'] },
        { label: 'Count them', lines: [H('One book says fourteen men died of this. Another one says fifteen. So I count. Fourteen hats. Fifteen lunch pails. And the last pail\u2019s got my lunch in it.'), S('Told you. You\u2019re late.')], ledger: ['seen', 'Counted fourteen hats and fifteen lunch pails.'] }] } },
      { id: 'glass', x: L(7)[0], y: L(7)[1] + 1.4, z: L(7)[2], r: 2.6, label: 'Look through the glass', must: 'Climb. Stop at the brass lamps', need: 'crew', lines: [H('There\u2019s a window in the pier, thick as a Bible. Brown water on the other side. And there\u2019s a man out there in the river, in my coat, going up past me fast. He\u2019s smiling. He thinks he\u2019s going to make it.')] },
      { id: 'lock', x: -2.6, y: TOP + 1.4, z: -3.4, r: 2.8, label: 'Shut the door behind you', must: 'Get in the air lock', need: 'glass', lines: [H('The air lock. An iron room about as big as an elevator, with a door on each end. The whistling\u2019s in here with me. And I know that tune. It\u2019s the one the piano played in the park, the one that stopped a note short.'), W('Two hours, Howard. You sit in here two hours, and you let it out easy. Or you open that door, and take it with you. All of it. Me too.')], ask: { who: 'Whistler', text: 'I\u2019ve been in your blood since you came down the stairs. How do you want to do this?', options: [
        { label: 'Sit the two hours', lines: [H('So I sit. It sits across from me, and its knees touch mine. It whistles, and I don\u2019t look up. Somewhere in the second hour it gets quiet, and thin, and it asks me if I\u2019m still there. I say, I\u2019m still here. That\u2019s all it wanted.'), W('Nobody ever waited.')], ledger: ['mercy', 'Sat two hours in the dark with it, and let it go easy.'] },
        { label: 'Open the door now', lines: [H('I hit that door with my shoulder. The air goes out like a shout. And it\u2019s morning, and I\u2019m on my feet, and I feel fine. I feel just fine.'), W('Of course we do.')], ledger: ['debt', 'Opened the door too soon, and brought it home.'] },
        { label: 'Whistle back', lines: [H('Nobody can whistle in here. I put my lips together, and I try, and nothing comes out. Not a sound. But behind me, through the other door, down all those stairs, somebody finishes the tune. That last note. And it\u2019s me.')], ledger: ['seen', 'Finished the tune from the wrong side of the door.'] }] }, next: true }],
    path: [[-1, 0, 9], [-5.2, 0, 7.6, 'use'], [0, 0, 7], [3.4, 0, 3.4], ...Array.from({ length: 6 }, (_, i) => [...L(i + 1), ...(COCKS.includes(i + 1) ? ['lamp'] : [])]), use(7), ...Array.from({ length: 6 }, (_, i) => [...L(i + 8), ...(COCKS.includes(i + 8) ? ['lamp'] : [])]), [-1.4, TOP, -3.4, 'use']] }] });
export const CAST = Object.freeze({ Handler: { voice: 'am_puck', speed: 0.9, fire: 1.5 }, Boss: { voice: 'am_onyx', speed: 0.88, radio: true, fire: 1.35 }, Whistler: { voice: 'am_eric+af_nicole:0.5', speed: 0.84, fire: 1.2 } });
export const SHOUTS = Object.freeze(['Slow down! Let it out!', 'It\u2019s in your joints! Stand still!', 'The river\u2019s coming up! Climb, but slow!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  ears: { cue: 'Slow down. Let it out', bump: 0.04, sound: (s) => { s.tone(2900, 1.1, 0.05, 'sine', 3300); s.tone(74, 0.5, 0.25, 'sine', 60); } },
  bends: { cue: 'It\u2019s in your joints. Stand still', bump: 0.2, sting: 1, sound: (s) => { s.tone(3300, 0.7, 0.07, 'sine', 2500); s.hiss(0.25, 0.4, 1800, 2); s.tone(52, 0.5, 0.4, 'sine', 30); } },
  lamp: { bump: 0.02, sound: (s) => { s.hiss(1.6, 0.24, 3400, 0.8); s.tone(196, 0.5, 0.08, 'sine', 180); } },
  river: { cue: 'The river\u2019s coming up. Climb, but slow', bump: 0.3, sound: (s) => { s.hiss(4, 0.4, 240, 0.6); s.tone(36, 3.4, 0.42, 'sawtooth', 58); } },
  under: { bump: 0.16, sting: 1, sound: (s) => { s.hiss(0.7, 0.4, 420, 0.7); s.tone(90, 0.5, 0.3, 'sine', 44); } },
});
