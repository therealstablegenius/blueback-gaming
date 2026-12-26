/**
 * Show Me the Dark, night 10: SOFT GROUND. Season two, night two. RESERVE: not released, not on the site.
 *
 * Place: Macklind Avenue on the Hill, walking north from Wilson Avenue, past Daggett, to Shaw Avenue, then down a clay mine.
 *   Street line and corners: maps/streets/stl-the-hill.json, © OpenStreetMap contributors (ODbL 1.0). The houses, what is piled in the street
 *   and everybody on it are made up. So is the mine: nobody is saying there is a shaft on this corner.
 *
 * History (true, read 2026-12-25):
 *   After the fire of 1849 St. Louis ordered new buildings put up in things that don't burn, and it became a city of brick. By 1890 it had
 *   the largest brick maker in the world. Whole empty houses have been stolen here since, for the brick in them.
 *     https://99percentinvisible.org/episode/dollhouses-st-louis/transcript
 *   Companies mined the clay in Oak Hill, Cheltenham, the Hill and other neighborhoods.
 *     https://dynamic.stlouis-mo.gov/history/wabmoclay.cfm
 *   It was dug by hand. A miner rode down the shaft in a cart, with a pick and shovel he had to buy for himself. The clay sat in the yard for
 *   three to five years before it was made into anything.
 *     https://sites.google.com/umsystem.edu/whobuiltstlouis/the-laborers
 *   Over sixty clay mines worked in south St. Louis from the 1850s to the 1940s, and the shafts averaged about fifty feet.
 *     https://www.southamptonstl.org/resources/Documents/Clay%20Mines%2012-24-07.pdf
 *   Irish, Italian and Black men did the work. https://unseenstlouis.substack.com/p/unseen-stl-history-talks-st-louis-coal-clay-mining
 * Fiction: the brick with his name in it, the ground that wants it back, the Digger, the Mason and the wall. None of the men who really worked
 *   the clay is named or portrayed, no company is named, and the story says so out loud.
 *
 * New rule: SOFT GROUND. It's the other way around from night 9, where he had to stop. Here he can't. Stand still on clay and it takes his feet,
 *   and then the rest of him. Run and it lets go. Boards, stoops and brick hold him up. Every brick he's carrying makes him sink faster. Down in
 *   the mine the boards are rotten, so each one holds for a couple of seconds, and the tunnel closes up behind him.
 *
 * Rules only, no drawing (the look is stl-look-10.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Night } from './stl-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], D = (t) => ['Digger', t], M = (t) => ['Mason', t];
const wall = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });
const board = (x, z, w, d, more = {}) => B(x, 0, z, w, 0.14, d, 'nave', { board: true, ...more });

/** Macklind Avenue, looking north from Wilson Avenue. Metres along the OpenStreetMap corners. */
export const MACKLIND = Object.freeze({ way: 'Macklind Avenue', map: 'stl-the-hill', from: [-90.277283, 38.616179], marks: Object.freeze({ 'WILSON AVE': 0, 'DAGGETT AVE': 122.6, 'SHAW AVE': 248.5 }) });
/** Boards laid over the soft places: across, along. */
export const BOARDS = Object.freeze([[2.5, -20], [-2.5, -40], [-6.4, -60], [2.6, -80], [-1.5, -98], [4.6, -113], [-2, -138], [3, -156], [6.4, -178], [-3, -196], [1, -216]]);
export const PILES = Object.freeze([[-4.6, -30], [4.4, -50], [0.4, -69], [-5, -90], [4.8, -146], [-4.4, -166], [0.6, -187], [5, -206], [-4.6, -224]]);
/** Front steps, all stone: which side, along. */
export const STOOPS = Object.freeze([[-1, -12], [1, -34], [-1, -76], [1, -96], [-1, -148], [1, -166], [-1, -186], [1, -222]]);
const street = () => {
  const s = [B(0, -3, -118, 70, 3, 270, 'nave', { clay: true }), wall(0, 0, 15.5, 70, 9, 1), wall(0, 0, -252, 70, 9, 1)];
  for (const e of [-1, 1]) s.push(wall(e * 21, 0, -50.8, 24, 7, 131.6, { row: true }), wall(e * 21, 0, -190.3, 24, 7, 123.4, { row: true }), wall(e * 27, 0, -122.6, 1, 6, 12));
  s.push(board(0, 9, 5, 4)); for (const [x, z] of BOARDS) s.push(board(x, z, 2.6, 3.4)); for (const [x, z] of PILES) s.push(B(x, 0, z, 2.6, 1.1, 1.5, 'nave', { pile: true })); for (const [e, z] of STOOPS) s.push(B(e * 8.2, 0, z, 1.6, 0.3, 2.4, 'nave', { stoop: true })); s.push(board(0, -240, 6, 5)); return s;
};

/** The mine: one gallery, seventeen metres wide, pillars of clay left standing in it, two walls with a gap at one end. */
export const PILLARS = Object.freeze([[-4, -10], [3.6, -17], [-1, -36], [5, -43], [-5, -54], [2, -66], [-3.6, -74], [4.4, -80]]);
export const ROTTEN = Object.freeze([[0.5, -7], [-1, -20], [5, -27], [-4.6, -45], [1.4, -51], [-5, -61], [5.4, -71], [0, -83]]);
const mine = () => {
  const s = [B(0, -1, -50, 19, 1, 132, 'nave', { clay: true }), wall(0, 0, 14.5, 19, 3.3, 1), wall(-9, 0, -50, 1, 3.3, 130), wall(9, 0, -50, 1, 3.3, 130), wall(0, 3.3, -50, 19, 0.6, 130, { lid: true }), wall(-3, 0, -28, 11, 3.3, 1.6, { pillar: true }), wall(3, 0, -62, 11, 3.3, 1.6, { pillar: true }), wall(0, 0, -112, 19, 3.3, 1, { brick: true })];
  for (const [x, z] of PILLARS) s.push(wall(x, 0, z, 3, 3.3, 2.6, { pillar: true })); for (const [x, z] of ROTTEN) s.push(board(x, z, 2.4, 2.8, { crumble: 2.2 })); s.push(board(0, 8, 8, 7), board(0, -105, 10, 9, { brickfloor: true })); return s;
};

/** Ground that takes him if he stops. stage.soft: true. stage.close: { after, wait, rate, most } shuts the way behind him. */
export class Soft extends Night {
  constructor(stage, game) { super(stage, game); this.sunk = 0; this.grip10 = 0; this.face = 14; this.faceT = 0; }
  has(id) { return !!this.spots.find((q) => q.id === id)?.done; }
  /** How many bricks are on him. He brings them down the shaft with him, all but the one he may have left in the wall. */
  get load() { const left = this.game.ledger.lines.some((l) => l.ch === 10 && /^Put a brick back/.test(l.text)) ? 1 : 0; return this.stage.close ? 3 - left : Math.max(0, this.has('brick') + this.has('stoop') + this.has('window') - left); }
  /** How long he can stand on clay before it has him, in seconds. */
  get hold() { return Math.max(1.8, Math.min(4.6, 3.8 - this.load * 0.45 + Math.max(-3, Math.min(3, this.game.ledger.weight)) * 0.15)); }
  step(dt, i) { super.step(dt, i); if (this.over || this.game.asking || this.stop > 0 || !this.stage.soft) return; this.sinking(dt); if (this.stage.close) this.closing(dt); }
  sinking(dt) {
    const p = this.p, was = this.sunk, on = p.ground && !!p.on?.clay, still = Math.hypot(p.vx, p.vz) < 1.4; this.sunk = Math.max(0, Math.min(1, this.sunk + (on && still ? dt / this.hold : on ? -dt * 0.8 : -dt * 1.6)));
    if (was < 0.4 && this.sunk >= 0.4) this.game.emit('sink', { k: this.sunk }); if (was > 0.05 && this.sunk <= 0.05 && this.deep10) this.game.emit('pull', {}); this.deep10 = this.sunk > 0.4 || (this.deep10 && this.sunk > 0.05); this.grip10 -= dt;
    if (on && this.sunk > 0) { const slow = Math.exp(-18 * this.sunk * dt); p.vx *= slow; p.vz *= slow; } if (this.sunk < 1 || this.grip10 > 0) return; this.grip10 = 0.9; p.hurt = 0; p.roll = 0; this.hit(12, 'clay'); this.game.emit('held', {});
  }
  /** The tunnel, shutting behind him. It never passes something he still has to do. */
  closing(dt) {
    const c = this.stage.close, p = this.p; if (!this.has(c.after)) return; if (this.faceT === 0) this.game.emit('creep', {}); this.faceT += dt; if (this.faceT < c.wait) return;
    const next = this.spots.find((q) => q.must && !q.done && q.z > c.most), stop = Math.max(c.most, next ? next.z + 3.4 : c.most); if (this.face > stop) this.face = Math.max(stop, this.face - c.rate * dt);
    for (const f of this.foes) if (f.hp > 0 && f.z > this.face) this.damage(f, 400); for (const w of this.wardens) if (w.state !== 'DEAD' && w.z > this.face) this.wound(w, 400, true);
    if (p.z < this.face - 0.5) return; p.vz -= 40 * dt; if ((this.gulp = (this.gulp || 0) - dt) <= 0) { this.gulp = 0.8; p.hurt = 0; this.hit(15, 'clay'); this.game.emit('shut', {}); }
  }
}

export const NIGHT = Object.freeze({ id: 10, Play: Soft, name: 'Soft Ground', place: 'Macklind Avenue, on the Hill', blade: true, darkness: 10, blurb: 'Every brick in St. Louis came out of a hole. Tonight the hole wants them back, and one of them has Howard\u2019s name pressed in it.', scene: { at: [-1.4, 2.2, -88], to: [1.6, 3, -128] }, skill: 'Don\u2019t stand still', outro: [E('You\u2019ve still got red dust on your hands, Howard.'), H('I\u2019ve washed them four times. And this morning there\u2019s a brick gone out of my front wall. I put my eye up to the hole, to see how deep it went. And somebody on the other side was doing the same thing.')], stages: [
  { mode: 'foot', set: 'macklind10', streetReference: MACKLIND, start: [0, 0.14, 9], floor: -9, solids: street(), soft: true, intro: [H('Macklind Avenue, on the Hill. There was a brick on my kitchen table this morning. None of my windows were broken. I turned it over, and somebody had pressed my name in it with one finger, back when it was still wet.'), E('This city burned in eighteen forty-nine, and after that they made it the law to build out of things that don\u2019t. So they built it out of brick. And they dug the clay from under places like this one. Stay on that board a minute, Howard. Look at the street. It\u2019s breathing.')], goalText: 'Get to the shaft at Shaw', notes: [[8.6, 2.2, -44, 'This house is on loan.'], [-8.6, 2.2, -160, 'You took the hill out from under us, and then you called it the Hill.']],
    foes: [['knife', 2, 0, -46, { sight: 18 }], ['hound', -3, 0, -84, { sight: 16 }], ['knife', 0, 0, -150, { sight: 18 }], ['hound', 3, 0, -200, { sight: 16 }]], wardens: [[-1, 0, -103], [1, 0, -192]], heavy: [['hound', -3, 0, -170, { sight: 16 }]], exit: [0, 0, -240, 2.6], spots: [
      { id: 'brick', x: 0, y: 1, z: 2, r: 4, auto: true, must: 'Carry the brick up the street', lines: [H('It\u2019s pulling. It\u2019s pulling straight down, like a dog that knows where home is.'), E('Then don\u2019t you stop. That ground is soft, and it\u2019s hungry, and it only gets hold of what stands still. Boards will hold you. Steps will hold you. The street won\u2019t.')] },
      { id: 'stoop', x: -7.4, y: 1.4, z: -60, r: 2.8, label: 'Take the loose brick', must: 'Find the loose brick', need: 'brick', lines: [H('One brick\u2019s sticking out of this wall like a tongue. I take hold of it, and it slides right out, and it\u2019s warm. There\u2019s a name in this one, too. I\u2019m not going to say whose. She\u2019s still alive.'), E('Folks have stolen whole houses in this town, for the brick. That part\u2019s true. They come in the night and take down the walls, and leave the lot. But that\u2019s people, Howard. This is the ground doing it.')] },
      { id: 'digger', x: 5.4, y: 1.4, z: -113, r: 2.8, label: 'Talk to the man in the street', must: 'Somebody\u2019s standing in the street', need: 'stoop', lines: [H('He\u2019s in it up to the waist, and he isn\u2019t worried. He\u2019s got a pick over his shoulder. The clay\u2019s dried on his face, and when he smiles, it cracks.'), D('You\u2019re the new man. It\u2019s fifty feet down, and it\u2019s all by hand. You ride down in the cart. And you buy your own pick. That\u2019s how it was, and that\u2019s how it is.')], ask: { who: 'Digger', text: 'I\u2019ve been trying to climb out of this street a long time. You going to stand there, or what?', options: [
        { label: 'Pull him out', lines: [H('I get both his hands and I lean back. It takes a while. He comes up as far as his knees, and I see there isn\u2019t anything below that. There never was. It\u2019s just more street, in the shape of him.'), D('Nobody ever pulled. That\u2019s all right. That\u2019s farther than I ever got.')], ledger: ['mercy', 'Pulled a man out of the street, as far as he went.'] },
        { label: 'Take his pick', lines: [H('I need a pick, and he\u2019s got one. He doesn\u2019t fight me. He just goes down, an inch at a time, looking at his empty hand. The last thing under is his hat. And the pick crumbles to dust before I\u2019ve gone ten steps.')], ledger: ['debt', 'Took the pick out of his hands, and watched him go under.'] },
        { label: 'Ask how long he\u2019s been here', lines: [D('They used to leave the clay out in the yard to cure. Three years. Five, for the good stuff. Then they\u2019d make something out of it. So I\u2019ve been waiting to find out what I am.'), H('He\u2019s got no fingerprints. He holds up his hands and shows me. Not one line on them.')], ledger: ['seen', 'Met a man who was still curing.'] }] } },
      { id: 'window', x: 7.4, y: 1.4, z: -178, r: 2.8, label: 'Look at the last brick', must: 'Get the last brick', need: 'digger', lines: [H('This one\u2019s only a front. Four walls\u2019 worth of house, and three of them are gone. But there\u2019s a light on in the window, and people moving around, setting a table. And the whole thing\u2019s standing on one brick. It\u2019s got my name in it. Same finger.')], spawn: [['hound', 3, 0, -200, { sight: 40, awake: true }]], ask: { who: 'Digger', text: 'That one\u2019s yours, too. Go on and take it. What do you care what it\u2019s holding up?', options: [
        { label: 'Put a brick back in', lines: [H('I don\u2019t pull it. I take one off my own load, and I set it in next to it, and I lean on it till it holds. Inside, somebody laughs. I\u2019m walking lighter. I didn\u2019t know how heavy that was until I put it down.')], ledger: ['mercy', 'Put a brick back, and left the light on.'] },
        { label: 'Pull it out', lines: [H('It comes out easy. For a second nothing happens. Then the front of that house lies down in the street, very slowly, like an old man getting into bed. The light\u2019s still on, under there. I can hear forks.')], ledger: ['debt', 'Pulled the brick, and brought the house down on their supper.'] },
        { label: 'Look in the window', lines: [H('There\u2019s five chairs and four people. They\u2019ve all got dirt in their hair. And they\u2019ve set a place at the end, with a card on it, the kind you fold. I don\u2019t have to read it. I take the brick, and they all pick up their forks at the same time.')], ledger: ['seen', 'Saw the place they\u2019d set for him.'] }] } }],
    path: [[0, 0, 2], [2.5, 0, -20], [0, 0, -38], [-2.5, 0, -52], [-6.2, 0, -60, 'use'], [-3, 0, -68], [2.6, 0, -80], [-1.5, 0, -98], [4.4, 0, -112.4, 'use'], [0, 0, -124], [-2, 0, -138], [3, 0, -156], [6.2, 0, -178, 'use'], [3.4, 0, -184], [-3, 0, -196], [1, 0, -216], [0, 0, -232], [0, 0, -240]] },
  { mode: 'foot', set: 'mine10', start: [0, 0.14, 9.5], floor: -8, solids: mine(), soft: true, close: { after: 'crew', wait: 7, rate: 1.7, most: -94 }, intro: [H('Fifty feet down. The cart\u2019s gone back up without me. It\u2019s a long, low room, and it\u2019s all clay. The walls, the roof, the floor. There\u2019s pick marks everywhere, thousands of them, and every one of them is fresh.'), E('Men really did this, Howard. Italian men, and Irish, and Black men, by hand, in the dark, so the city could have its walls. None of them is down there tonight, and I won\u2019t hear anybody say so. That\u2019s only the hole they left. It\u2019s been empty a long time, and it doesn\u2019t like it.')], goalText: 'Give the bricks back', notes: [[8, 2, -34, 'A house is a hole, turned inside out.'], [-8, 2, -70, 'You have been walking on us all your life. Come and see what it\u2019s like.']], foes: [['hound', -3, 0, -22, { sight: 16 }]], wardens: [[4, 0, -34], [0, 0, -89]], heavy: [['hound', 3, 0, -56, { sight: 16 }]], spots: [
      { id: 'crew', x: -3.4, y: 1.4, z: 6, r: 3, label: 'Put your hand on the wall', must: 'Look at the shapes in the wall', lines: [H('There\u2019s shapes pushed out of this wall. Shoulders. Knees. Faces with nothing on them yet. It\u2019s been practicing. It\u2019s been trying to make somebody, so it wouldn\u2019t have to be a hole.'), M('It wants its brick back. It\u2019s going to want what\u2019s carrying them, too.')], ask: { who: 'Mason', text: 'You hear that? It heard you breathing. It\u2019s going to close, now. What do you say to it?', options: [
        { label: 'Say you\u2019re sorry', lines: [H('I say, I\u2019m sorry. I lived in it my whole life, and I never once asked where it came from. And the wall goes soft under my hand, and warm. It holds on to my fingers for a second, before it lets go.'), M('It\u2019ll still close. But it\u2019ll be sorry, too.')], ledger: ['mercy', 'Told the hole he was sorry.'] },
        { label: 'Say you never dug it', lines: [H('I say, it wasn\u2019t me. I never dug a thing. And every face in that wall gets a mouth, all at once. They don\u2019t say a word. They just show me what they\u2019ve got it for.')], ledger: ['debt', 'Told the hole it wasn\u2019t his doing.'] },
        { label: 'Find your own shape', lines: [H('I go down the row, and I find it. Fourth from the end. My height. My coat. It\u2019s even got the mole, on the right side. It\u2019s the best one here. It\u2019s so good that when I lean in close, it leans in, too.')], ledger: ['seen', 'Found himself, fourth from the end.'] }] } },
      { id: 'roots', x: 0, y: 1.4, z: -51, r: 3.6, auto: true, must: 'Run. It\u2019s closing behind you', need: 'crew', lines: [H('I can hear the street up there. Somebody\u2019s walking a dog. I yell, and the dog stops. The dog hears me. And then somebody says, come on, boy, there\u2019s nothing there.')] },
      { id: 'gap', x: 0, y: 1.4, z: -108.6, r: 3.2, label: 'Give the bricks back', must: 'Find the end of the tunnel', need: 'roots', lines: [H('It ends in a wall. The only brick wall down here, and every brick in it has a name. It goes up out of the light. And right in the middle there\u2019s a gap. It isn\u2019t the size of a brick. It\u2019s the size of a man.'), M('I\u2019ve been laying this wall since eighteen forty-nine, and it\u2019s always been one short. Not one brick, Howard. One you.')], ask: { who: 'Mason', text: 'I\u2019ve got the mortar wet. How do you want to finish this?', options: [
        { label: 'Leave one brick out', lines: [H('I fill it in myself. I lay every one of them, and I leave one out, right at the top, for air. Before I\u2019ve got my hand back, fingers come through from the other side. Cold ones. They don\u2019t pull. They just hold on. So I stand there, and I hold on, too.'), M('Nobody ever left it a window.')], ledger: ['mercy', 'Walled it up, and left one brick out so it could breathe.'] },
        { label: 'Brick it up tight', lines: [H('I don\u2019t leave a crack. I scrape it smooth, and I wipe my hands. And that\u2019s when it starts to knock, on the other side, and call my name. It\u2019s got my voice. It\u2019s got it exactly right. And I can\u2019t remember, now, which side I started on.')], ledger: ['debt', 'Bricked it up tight, and heard it call in his own voice.'] },
        { label: 'Stand in the gap', lines: [H('I turn around, and I back into it. And it fits. Shoulders, head, heels. It\u2019s been measured. I can feel the whole street sitting on me, every house, everybody asleep. And God help me, it feels like being useful.'), M('There. That\u2019s holding. Don\u2019t you move, now.')], ledger: ['seen', 'Stood in the gap, and it fit.'] }] }, next: true }],
    path: [[-2.4, 0, 6.4, 'use'], [0.5, 0, -7], [-1, 0, -20], [5.6, 0, -28], [1.6, 0, -37], [0.6, 0, -51], [-5.6, 0, -62], [0.4, 0, -72], [0, 0, -84], [0, 0, -100], [0, 0, -107, 'use']] }] });
export const CAST = Object.freeze({ Digger: { voice: 'am_fenrir', speed: 0.88, fire: 1.4 }, Mason: { voice: 'bm_george+am_fenrir:0.5', speed: 0.84, fire: 1.35 } });
export const SHOUTS = Object.freeze(['It\u2019s got your feet! Run!', 'It\u2019s pulling you under! Get to a board!', 'It\u2019s closing behind you! Go!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  sink: { cue: 'It\u2019s got your feet. Run', bump: 0.05, sound: (s) => { s.hiss(0.6, 0.3, 300, 0.8); s.tone(64, 0.6, 0.28, 'sine', 42); } },
  held: { cue: 'It\u2019s pulling you under. Get to a board', bump: 0.18, sting: 1, sound: (s) => { s.hiss(0.5, 0.4, 220, 0.7); s.tone(46, 0.7, 0.4, 'sawtooth', 28); } },
  pull: { bump: 0.03, sound: (s) => { s.hiss(0.22, 0.34, 900, 1.4); s.tone(120, 0.18, 0.2, 'sine', 210); } },
  creep: { cue: 'It\u2019s closing behind you. Go', bump: 0.3, sound: (s) => { s.hiss(3.6, 0.4, 170, 0.6); s.tone(31, 3.8, 0.44, 'sawtooth', 44); } },
  shut: { bump: 0.2, sting: 1, sound: (s) => { s.hiss(0.6, 0.45, 260, 0.7); s.tone(40, 0.6, 0.4, 'sine', 25); } },
});
