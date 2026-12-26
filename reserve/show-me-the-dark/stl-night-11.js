/**
 * Show Me the Dark, night 11: NOON. Season two, night three. RESERVE: not released, not on the site.
 *
 * Place: Olive Street in Midtown, walking east from North Compton Avenue, past North Cardinal, almost to North Garrison, then a boiler room.
 *   Street line and corners: maps/streets/stl-grand-center.json, © OpenStreetMap contributors (ODbL 1.0). The buildings, what is parked and
 *   piled there and everybody on it are made up. So is the boiler room: nobody is saying there is one behind that door.
 *
 * History (true, read 2026-12-25):
 *   Tuesday, November 28, 1939. Cold air sat on the city like a lid and held the coal smoke down in the streets. The streetlights stayed lit all
 *   day, and drivers needed their headlights. https://en.wikipedia.org/wiki/1939_St._Louis_smog
 *   It was called the day the sun didn't shine. A hospital reported soot gathering on the beds. The weather bureau had already counted eight
 *   smoke days that November. No deaths were reported.
 *     https://www.pbs.org/wgbh/americanexperience/features/most-dangerous-smog-history/
 *   That winter smoke blotted out the sun about one day in three. In April 1940 the aldermen passed a smoke law, 28 to 1. By the middle of
 *   January 1941 the sky over the city was clear and blue. https://environmentalhistory.org/2025/10/22/wyss/
 *   The coal was cheap soft coal, dug across the river in Illinois.
 *     https://www.urbanreviewstl.com/2013/11/november-28-1939-black-tuesday-in-st-louis/
 * Fiction: the noon that never got here, the Lamplighter, the Stoker, the shirts, the furnace and what is behind its door. Nobody who lived
 *   through that day is named or portrayed, no company or official is named or blamed, and the story says out loud that nobody was reported dead.
 *
 * New rule: LOW AIR. The smoke hangs at the height of a man's mouth. Standing up, running or fighting, he is breathing it, and the bar fills. Get
 *   down (C, or slide) and the air is clean, but he is slow. The iron grates in the street blow warm clean air, so he can stand up on those.
 *   Let it fill and he coughs: it hurts, and everything on the block hears him. Down in the boiler room the furnace breathes too. It draws
 *   in, it warns him, and it breathes out, and then the smoke comes down on whoever is standing.
 *
 * Rules only, no drawing (the look is stl-look-11.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Night } from './stl-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], L = (t) => ['Lamplighter', t], S = (t) => ['Stoker', t];
const wall = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });

/** Olive Street, looking east from North Compton Avenue. Metres along the OpenStreetMap corners. */
export const OLIVE = Object.freeze({ way: 'Olive Street', map: 'stl-grand-center', from: [-90.225563, 38.635732], marks: Object.freeze({ 'N COMPTON AVE': 0, 'N CARDINAL AVE': 168.4, 'N GARRISON AVE': 323.2 }) });
/** Iron grates that blow clean air: across, along. */
export const GRATES = Object.freeze([[0, -4], [-3.4, -34], [3, -62], [-3.2, -92], [3.6, -120], [0, -150], [-3.4, -184], [3.2, -210], [0, -236]]);
/** What's in the street: heaps of soft coal, coal trucks, ash cans. */
export const THINGS = Object.freeze([[4.6, -18, 'truck'], [-4.8, -48, 'coal'], [0.6, -76, 'coal'], [-5, -106, 'truck'], [-1.4, -134, 'coal'], [5, -138, 'truck'], [2.2, -196, 'coal'], [-5, -200, 'truck'], [4.8, -224, 'coal']]);
const SIZE = { truck: [2.1, 2.2, 5], coal: [2.8, 1, 2] };
const street = () => {
  const s = [B(0, -3, -120, 70, 3, 276, 'nave'), wall(0, 0, 15, 70, 11, 1), wall(0, 0, -254, 70, 11, 3, { door: 'boiler11' })];
  for (const e of [-1, 1]) s.push(wall(e * 21, 0, -73.7, 24, 11, 176.6, { row: true }), wall(e * 21, 0, -214.4, 24, 11, 78, { row: true }), wall(e * 27, 0, -168.7, 1, 8, 13.4));
  for (const [x, z, k] of THINGS) { const [w, h, d] = SIZE[k]; s.push(B(x, 0, z, w, h, d, 'nave', { [k]: true })); } return s;
};

/** The boiler room: one long low hall, coal bins to go round, and the furnace at the end of it. */
export const BINS = Object.freeze([[-4.4, -14], [3.6, -24], [-1.2, -36], [5, -46], [-5, -56], [1.6, -68], [-3.4, -80]]);
export const VENTS = Object.freeze([[0, 2], [3.6, -34], [-3, -66]]);
const cellar = () => {
  const s = [B(0, -1, -44, 19, 1, 124, 'nave'), wall(0, 0, 14.5, 19, 5, 1), wall(-9, 0, -44, 1, 5, 124), wall(9, 0, -44, 1, 5, 124), wall(0, 5, -44, 19, 0.6, 124, { lid: true }), wall(0, 0, -103, 19, 5, 3, { furnace: true })];
  for (const [x, z] of BINS) s.push(B(x, 0, z, 3.6, 1.2, 2.6, 'nave', { bin: true })); for (const z of [-10, -30, -50, -70, -88]) for (const e of [-1, 1]) s.push(wall(e * 7.4, 0, z, 0.8, 5, 0.8, { column: true })); return s;
};

/** Smoke at the height of his mouth. stage.low: { air: [[x, z]...], reach } and maybe breath: { every, warn, out, after }. */
export class LowAir extends Night {
  constructor(stage, game) { super(stage, game); this.seen = 0; this.coughs = 0; this.out11 = 0; this.clock11 = 0; this.phase11 = 'in'; }
  /** The bar on the screen is how full his chest is, on this night. Nothing here is looking for him. */
  hiding() { return false; }
  /** Seconds on his feet before he coughs. */
  get hold() { return 9 + Math.max(-3, Math.min(3, this.game.ledger.weight)) * 0.6; }
  get down() { const p = this.p; return !!p.low || p.slide > 0 || p.roll > 0; }
  /** On a grate, or beside one: the air comes up clean. */
  get clean() { const p = this.p, a = this.stage.low; return a.air.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < a.reach); }
  step(dt, i) { super.step(dt, i); if (this.over || this.game.asking || this.stop > 0 || !this.stage.low) return; if (this.stage.low.breath) this.furnace(dt); this.breathe(dt); }
  breathe(dt) {
    const was = this.seen, ok = this.clean || this.down; this.seen = Math.max(0, Math.min(100, was + (ok ? -34 : 100 / this.hold) * dt)); if (was < 60 && this.seen >= 60) this.game.emit('chest', {}); if (was > 8 && this.seen <= 8) this.game.emit('clear11', {}); if (this.seen < 100) return;
    this.seen = 45; this.coughs++; this.p.hurt = 0; this.p.roll = 0; this.hit(14, 'smoke'); this.game.emit('cough', {}); for (const f of this.foes) if (f.hp > 0 && Math.hypot(f.x - this.p.x, f.z - this.p.z) < 34) f.awake = true;
  }
  /** It draws in. It warns him. It breathes out, and a grate is no help then: only the floor is. */
  furnace(dt) {
    const b = this.stage.low.breath; if (!this.spots.find((q) => q.id === b.after)?.done) return; this.clock11 += dt; const k = this.clock11 % b.every, now = k < b.every - b.warn - b.out ? 'in' : k < b.every - b.out ? 'warn' : 'out';
    if (now !== this.phase11) { this.phase11 = now; if (now === 'warn') this.game.emit('draws', {}); if (now === 'out') { this.game.emit('exhale', {}); this.out11 = 0.35; } } if (now !== 'out' || (this.out11 -= dt) > 0) return;
    if (!this.down) { this.out11 = 1; this.seen = Math.min(92, this.seen + 24); this.p.hurt = 0; this.hit(17, 'smoke'); this.p.vz += 5; this.game.emit('scorch', {}); } else this.out11 = 0.1;
  }
}

export const NIGHT = Object.freeze({ id: 11, Play: LowAir, name: 'Noon', place: 'Olive Street, Midtown', blade: true, darkness: 11, blurb: 'One day in 1939 the sun came up over St. Louis and nobody saw it. The day went somewhere. Tonight somebody is burning it.', scene: { at: [-1.6, 2.1, -100], to: [1.4, 2.6, -140] }, skill: 'Keep your head down', outro: [E('It\u2019s noon, Howard. The sun\u2019s out. Why have you got every lamp in the house on?'), H('Because I\u2019m still breathing it out. It\u2019s only a little, now, when I talk. It doesn\u2019t blow away, though. It goes and stands over by the door. This morning there was enough of it to have a hat.')], stages: [
  { mode: 'foot', set: 'olive11', streetReference: OLIVE, start: [0, 0, 9], floor: -9, solids: street(), low: { air: GRATES, reach: 3.1 }, intro: [H('Olive Street, at Compton. My watch says noon. My phone says noon. And it\u2019s black out here. Not night. Night\u2019s got a color. The streetlights are on, and every one of them looks like it\u2019s a mile away.'), E('That\u2019s a real day, Howard. November twenty-eighth, nineteen thirty-nine. Coal smoke. It got so thick the streetlights burned all day long. They called it the day the sun didn\u2019t shine. The day went by, like they do. Only that one never got here.')], goalText: 'Get to the boiler room door', notes: [[8.6, 2, -40, 'Breathe in. Somebody has to keep it.'], [-8.6, 2, -146, 'It is always twelve o\u2019clock. You are always almost home.']],
    foes: [['knife', 1.6, 0, -58, { sight: 17 }], ['hound', -2, 0, -98, { sight: 16 }], ['knife', 0, 0, -146, { sight: 17 }], ['hound', 2, 0, -206, { sight: 16 }]], wardens: [[2.6, 0, -114], [-1, 0, -190]], heavy: [['hound', 0, 0, -176, { sight: 16 }]], exit: [0, 0, -249, 2.8], spots: [
      { id: 'noon', x: 0, y: 1, z: 3, r: 4, auto: true, must: 'Walk into the smoke', lines: [H('It stops at my chin. Look at that. It\u2019s got a bottom to it, flat, like the underside of a table. And it tastes like pennies.'), E('Then get your mouth under it. Down low, the air\u2019s still good. And where the street\u2019s got an iron grate in it, you can stand up, and get your wind. Don\u2019t you let it make you cough. There\u2019s things in there that are listening for lungs.')] },
      { id: 'shirts', x: -6.6, y: 1.4, z: -60, r: 2.8, label: 'Look at the washing', must: 'Somebody\u2019s left their washing out', need: 'noon', lines: [H('Shirts, on a line, right across the front of this building. They went up white. They\u2019re gray now, all but one spot on every one of them. Up by the collar. It\u2019s clean there, and it\u2019s round. It\u2019s the size of a mouth.'), E('It got on everything. A hospital said it was settling on the beds. I\u2019ll tell you what else is true. Nobody was reported dead that day. So whoever is wearing those shirts, Howard, it isn\u2019t anybody from here.')] },
      { id: 'lamps', x: 5.6, y: 1.4, z: -122, r: 2.8, label: 'Talk to the man with the pole', must: 'Somebody is lighting the lamps', need: 'shirts', lines: [H('There\u2019s a man going up the street, with a long pole, lighting the lamps. He lights one, and he takes ten steps, and it goes out behind him. He doesn\u2019t turn around. I think he knows.'), L('They told me, light them till it\u2019s morning. Well, it was morning. Then it was noon. I\u2019ve been doing noon ever since.')], ask: { who: 'Lamplighter', text: 'You\u2019ve got a watch on. Tell me the truth, mister. What time is it?', options: [
        { label: 'Tell him his shift is over', lines: [H('I say, it\u2019s five o\u2019clock. Go on home. He looks at me a long time, and he gives his face a wipe with his sleeve. And there isn\u2019t any face under the soot. There\u2019s only a clean place. But it\u2019s smiling.'), L('Five o\u2019clock. Well, how about that. I can smell supper.')], ledger: ['mercy', 'Told the lamplighter that he could go home.'] },
        { label: 'Take his fire', lines: [H('I need it more than he does. I take the pole right out of his hands. And all the way up Olive Street, one at a time, back to where I came in, I hear the lamps go out. He just stands there with his arms up. He\u2019s still reaching.')], ledger: ['debt', 'Took the fire off his pole, and left him reaching.'] },
        { label: 'Show him the watch', lines: [L('Twelve. That\u2019s what I thought. You see the little hand? Look close.'), H('I look close. It isn\u2019t stopped. It\u2019s shaking. It\u2019s pushing on the twelve as hard as it can, and there\u2019s something on the other side of the twelve, pushing back.')], ledger: ['seen', 'Saw what was holding noon shut.'] }] } },
      { id: 'glass', x: -7, y: 1.4, z: -212, r: 2.8, label: 'Look at the window', must: 'Somebody is wiping a window', need: 'lamps', lines: [H('There\u2019s a hand going round and round on the inside of this glass. It\u2019s wiping a hole in the soot, to see out. It\u2019s a little hand. It has to be up on something.'), L('There\u2019s one of those on every block. They only want to see if it\u2019s day yet. You going to let them?')], spawn: [['hound', 3, 0, -228, { sight: 40, awake: true }]], ask: { who: 'Lamplighter', text: 'It can\u2019t see you till you\u2019re right up on it. What are you going to do?', options: [
        { label: 'Wipe your side, too', lines: [H('I spit on my sleeve, and I go round and round, the same as it does. We get a hole about as big as a plate. And there\u2019s a room in there with the sun in it. Curtains. A cat. The hand stops. Then it puts one finger on the glass, right where mine is, and it\u2019s warm.')], ledger: ['mercy', 'Wiped his side of the glass.'] },
        { label: 'Breathe on the glass', lines: [H('I don\u2019t know why I do it. I lean in, and I breathe out, and it comes out of me black. It goes over that little hole like a lid. The hand stops. Then I hear a chair being dragged back, across a floor, a long way in.')], ledger: ['debt', 'Breathed on the glass, and shut the hole.'] },
        { label: 'Look through the hole', lines: [H('I put my eye up to it. It\u2019s Olive Street in there. It\u2019s this block, and it\u2019s black as pitch, and there\u2019s a man with his face up against a window, looking in. I know that coat. I don\u2019t turn around. I can feel somebody looking at the back of my neck.')], ledger: ['seen', 'Looked in, and saw himself looking in.'] }] } }],
    path: [[0, 0, 2.6], [-3.4, 0, -34, 'air'], [-6, 0, -59.4, 'use'], [3, 0, -62, 'air'], [-3.2, 0, -92, 'air'], [3.6, 0, -120, 'air'], [5, 0, -121.6, 'use'], [0, 0, -150, 'air'], [-3.4, 0, -184, 'air'], [-6.4, 0, -211.4, 'use'], [3.2, 0, -210, 'air'], [0, 0, -236, 'air'], [0, 0, -249]] },
  { mode: 'foot', set: 'boiler11', start: [0, 0, 9.5], floor: -8, solids: cellar(), low: { air: VENTS, reach: 2.8, breath: { every: 12, warn: 2.6, out: 2.4, after: 'gauge' } }, intro: [H('It\u2019s a boiler room. It\u2019s bigger than the block it\u2019s under. There\u2019s coal down both sides, and pipes going up, and way down at the end there\u2019s a furnace with its door shut. And it\u2019s breathing.'), E('In April of nineteen forty they passed a law against that smoke. Twenty-eight to one. And by the next January that sky was blue. People stood in the street and looked at it. But I\u2019ve always wondered, Howard. It didn\u2019t get burned, it was already burned. So where did they think it went?')], goalText: 'Get to the furnace', notes: [[8, 2, -28, 'Everybody who ever breathed it in breathed it out again. Once.'], [-8, 2, -62, 'This fire has never been let go out. Ask it what it was before it was hungry.']], foes: [['hound', 3, 0, -40, { sight: 15 }]], wardens: [[2, 0, -30], [0, 0, -75]], heavy: [['hound', -3, 0, -48, { sight: 15 }]], spots: [
      { id: 'gauge', x: 3.6, y: 1.4, z: 3, r: 3, label: 'Talk to the man with the shovel', must: 'Somebody is feeding the fire', lines: [H('He\u2019s got his back to me. He\u2019s big, and he\u2019s slow, and every time he swings that shovel, a little of him comes off and goes up the pipe. I look at what\u2019s on the shovel. It isn\u2019t coal. It\u2019s breath. It\u2019s last ones. You can hear them.'), S('Mind your head when she lets go. She takes it in, and then she takes it out on you.')], ask: { who: 'Stoker', text: 'Everybody that comes down here puts one on. What have you got for her?', options: [
        { label: 'Take a turn on the shovel', lines: [H('I say, sit down. I\u2019ll do it. And he does. He sits down on the coal, and he puts his hands on his knees, and I shovel. They don\u2019t weigh anything. It\u2019s like shoveling somebody saying your name.'), S('Nobody ever spelled me. I\u2019d forgot what my hands were for.')], ledger: ['mercy', 'Took the shovel, and let the stoker sit down.'] },
        { label: 'Give her somebody else\u2019s', lines: [H('There\u2019s one on the top of the heap that\u2019s still warm. I don\u2019t ask. I put it on. And the fire says something, in a woman\u2019s voice, very clear. It says, is somebody there? And then it\u2019s just fire.'), S('That one was still using it.')], ledger: ['debt', 'Fed the fire a breath that somebody was still using.'] },
        { label: 'Ask whose they are', lines: [S('They come with tags. This one\u2019s an uncle. This one sang. This one, I don\u2019t know, it only says Tuesday.'), H('He turns one over for me. It\u2019s my handwriting. It\u2019s got today\u2019s date on it. And there\u2019s a place for the time, and somebody\u2019s already put in the twelve.')], ledger: ['seen', 'Read the tag on his own last breath.'] }] } },
      { id: 'pipes', x: 0, y: 1.4, z: -47, r: 4, auto: true, must: 'When it breathes out, get down', need: 'gauge', lines: [H('There\u2019s voices in the pipes. They\u2019re not talking to me. They\u2019re all saying the same thing, over and over, very polite, from every house in this city, and it takes me a minute. It\u2019s excuse me. They\u2019re all saying, excuse me. The way you do, when you cough.')] },
      { id: 'door', x: 0, y: 1.4, z: -99, r: 3.4, label: 'Open the furnace door', must: 'Get to the furnace', need: 'pipes', lines: [H('I get hold of the handle, and it\u2019s cold. The whole room\u2019s burning up, and that door\u2019s cold. There\u2019s light coming in around the edge of it. It isn\u2019t red. It\u2019s yellow. I know what that is. I\u2019ve had it come in my kitchen window every day of my life.'), S('That\u2019s it. That\u2019s your noon. It came down the chimney on a Tuesday, looking for a way out, and I shut the door on it. It\u2019s what she burns. It\u2019s all she\u2019s ever burned.')], ask: { who: 'Stoker', text: 'If that goes out, she goes out. And everything she\u2019s been holding goes back up. So. What time do you want it to be?', options: [
        { label: 'Let the day out', lines: [H('I open it all the way, and I stand to one side, like you would for a lady. And it comes by me. It\u2019s just a day. It\u2019s a cold one. It smells like snow and somebody\u2019s coffee. It goes up those stairs, and I hear all of them, in all the pipes, breathe in.'), S('Would you look at that. I never did get to see it. It\u2019s only a Tuesday.')], ledger: ['mercy', 'Opened the furnace, and let Tuesday go home.'] },
        { label: 'Shut it, and hold it shut', lines: [H('If I let that out, everything up there comes down. That\u2019s what I tell myself. I put my back against the door. It doesn\u2019t push. It knocks. Three times, very soft. And then it slides something under. It\u2019s a little square of sunshine. It\u2019s got a hand mark on it. It\u2019s a small one.')], ledger: ['debt', 'Held the door shut on the only noon they had.'] },
        { label: 'Climb in, and look', lines: [H('I put my head in. It\u2019s Olive Street, and the sun\u2019s straight up, and everybody\u2019s out. Hats. Ladies with bags. They\u2019re all stopped. They\u2019ve all got their heads back and their mouths open, looking up. I look up, too. And there\u2019s a door in the sky, a little iron one. And there\u2019s a man with his head in it.'), S('He\u2019s always there. We figured he was the reason.')], ledger: ['seen', 'Put his head in the furnace, and found out what they saw instead of the sun.'] }] }, next: true }],
    path: [[3, 0, 3.6, 'use'], [0, 0, 2, 'air'], [0, 0, -14], [-1, 0, -26], [3.6, 0, -34, 'air'], [1.4, 0, -46], [0, 0, -56], [-3, 0, -66, 'air'], [0.4, 0, -80], [0, 0, -97.6, 'use']] }] });
export const CAST = Object.freeze({ Lamplighter: { voice: 'bm_lewis', speed: 0.86, fire: 1.35 }, Stoker: { voice: 'am_fenrir+bm_george:0.4', speed: 0.82, fire: 1.4 } });
export const SHOUTS = Object.freeze(['Your chest is filling up! Get low!', 'It heard you cough!', 'It\u2019s drawing in! Get down!', 'It came down on you! Stay low!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  chest: { cue: 'Your chest is filling up. Get low', bump: 0.03, sound: (s) => { s.hiss(0.9, 0.26, 420, 0.9); s.tone(58, 0.8, 0.22, 'sine', 50); } },
  clear11: { sound: (s) => { s.hiss(0.7, 0.16, 1500, 0.8); } },
  cough: { cue: 'It heard you cough', bump: 0.2, sting: 1, sound: (s) => { for (const [k, f] of [[0.09, 700], [0.12, 520], [0.2, 380]]) s.hiss(k, 0.5, f, 1.2); s.tone(92, 0.24, 0.34, 'sawtooth', 48); } },
  draws: { cue: 'It\u2019s drawing in. Get down', bump: 0.05, sound: (s) => { s.hiss(2.4, 0.3, 260, 0.6); s.tone(36, 2.5, 0.34, 'sine', 74); } },
  exhale: { bump: 0.16, sound: (s) => { s.hiss(2.4, 0.5, 190, 0.5); s.tone(66, 2.4, 0.42, 'sawtooth', 27); } },
  scorch: { cue: 'It came down on you. Stay low', bump: 0.2, sting: 1, sound: (s) => { s.hiss(0.6, 0.5, 520, 0.8); s.tone(48, 0.6, 0.4, 'sawtooth', 26); } },
});
