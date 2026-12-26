/**
 * HEAVELL, side chapter 3: EVERYBODY GOT OFF. A Soul Ledger trial, played any time after chapter 1. RESERVE: not released, not on the site.
 * It changes nothing in the 36 chapters: no wish is made or taken, and nobody from the saga is hurt or explained. What he does goes in the ledger.
 *
 * Place: Woodswether Road in Kansas City's West Bottoms, from Santa Fe Street west to Mulberry Street, then the field where the steamboat
 *   Arabia was found. Block length and corners: maps/streets/kc-west-bottoms.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows
 *   that credit. The real field is some miles up the river, on the Kansas side at Quindaro Bend. The game moves it to that corner.
 *
 * History (true): the steamboat Arabia hit a sunken tree near Parkville on September 5, 1856, and went down in minutes. About 130 people were
 *   aboard and every one of them got off. The only one lost was a mule, tied up on a lower deck. The river moved half a mile. The boat was
 *   dug out of a cornfield, 45 feet down, in the winter of 1988 and 1989, with 200 tons of freight in it, while about twenty pumps held the
 *   water back. The mule's bones are on display with the rest. (Read 25 Dec 2026.)
 *   https://en.wikipedia.org/wiki/Arabia_(steamboat) (the date, the mule tied up below and overlooked, 45 feet, half a mile, twenty pumps)
 *   https://www.americanheritage.com/treasure-ship ("two minutes", from a newspaper of 1856; 200 tons; the pumps)
 *   https://historynet.com/arabia-steamboat-museum-captures-life-missouri-1856/ (130 passengers and crew, the skeleton on display)
 * Fiction: the whistle, the river in the street, the woman in the corn, the purser, the tag, the count, and any knocking. Nobody who was
 *   aboard, who worked the boat or who dug it up is named or portrayed.
 *
 * New rule: THE RIVER. A whistle blows, and then the river comes down the street, chest deep, and goes away again. Get up on something and it
 *   goes by underneath. Get caught and it carries him, and it hurts. On the road it carries him back. In the field it carries him on, down
 *   toward the boat, for the same price, so there he can choose. Ash can't stand in it: any Warden that followed him goes to mud, for good,
 *   and the hounds go with it. A man who owes hears the whistle more often.
 *
 * Rules only, no drawing (the look is heavell-side-look-03.js). The imports are the ones it has once it sits in axiom0-casino/floor/ (wire.mjs).
 */
import { B } from './queen-core.js';
import { Veil } from './heavell-core.js';
const H = (t) => ['Howard', t], E = (t) => ['Ezmerelda', t], W = (t) => ['Woman in the corn', t], P = (t) => ['Purser', t];
const box = (x, y, z, w, h, d, more = {}) => B(x, y, z, w, h, d, 'nave', { slick: true, ...more });
/** Something to stand on: freight, a truck bed, a heap. Not slick, so he can climb it, and too tall to vault. */
const high = (x, z, w, d, more) => B(x, 0, z, w, TOP, d, 'nave', { perch: true, ...more });

/** Woodswether Road, looking west. Metres along the OpenStreetMap corners from Santa Fe Street. */
export const WOODSWETHER = Object.freeze({ way: 'Woodswether Road', map: 'kc-west-bottoms', from: [-94.597702, 39.108088], marks: Object.freeze({ 'SANTA FE ST': 0, 'MULBERRY ST': 159.1 }) });
/** deep: where the water stands at its height. low: where it waits. rise, stay, fall: seconds. carry: metres a second. */
export const FLOOD = Object.freeze({ deep: 1.15, low: -0.5, rise: 0.9, stay: 3.6, fall: 1.2, carry: 8, hurt: 7, every: 0.8, melt: 0.5 }), TOP = 1.45;

const road = () => { const s = [box(0, -3, -74, 40, 3, 176), box(0, 0, 13.5, 40, 12, 1), box(0, 0, -162, 40, 5, 1.4, { levee: true })]; for (const e of [-1, 1]) for (let i = 0; i < 9; i++) s.push(box(e * 14.2, 0, 4 - i * 19.4, 12, 6.5 + (i * 5 + (e > 0 ? 2 : 0)) % 4 * 1.7, 19.4, { shed: i }));
  [[-3.4, -8], [3.2, -28], [-2.6, -44], [4.4, -59, 1], [-3.8, -75], [2.8, -91], [-4.6, -107, 1], [3, -122], [-2.8, -137], [3.4, -150]].forEach(([x, z, truck], i) => s.push(high(x, z, truck ? 2.4 : 2.8, truck ? 5.4 : 2.8, truck ? { truck: true } : { freight: i }))); return s; };
const field = () => { const s = [box(0, -3, -50, 46, 3, 132), box(0, 0, 14, 46, 5, 1), box(0, 0, -115.5, 46, 6, 1), box(-23, 0, -50, 1, 5, 132), box(23, 0, -50, 1, 5, 132)]; [[3.6, -10, 'heap'], [-4.4, -25, 'pump'], [4.8, -40, 'heap'], [-1.6, -55, 'snag'], [5, -69, 'pump'], [-4.6, -82, 'heap'], [3.4, -95, 'pump']].forEach(([x, z, k], i) => s.push(high(x, z, k === 'snag' ? 6.4 : 3, k === 'snag' ? 1.9 : 3, { [k]: i + 1 }))); return s; };
const deck = () => [box(0, -1, 0, 11, 1, 18), box(0, 3.1, 0, 11, 0.3, 18), box(-5.2, 0, 0, 0.8, 3.1, 18), box(5.2, 0, 0, 0.8, 3.1, 18), box(0, 0, 8.6, 11, 3.1, 0.8), box(0, 0, -8.6, 11, 3.1, 0.8), box(-1.6, 0, 1.6, 1.6, 1, 0.9, { desk: true }), box(1.9, 0, -6.6, 2.2, 1.1, 1.2, { iron: true }), ...[[-4, 5, 0], [4, 4.4, 1], [-4, -2.4, 2], [4, -0.6, 3], [-3.9, -5.8, 4]].map(([x, z, i]) => box(x, 0, z, 1.5, 1.3 + i % 2 * 0.5, 2, { cargo: i + 1 }))];

/** stage.river: { every, first, warn, way: 1 carries him back, -1 carries him on }. y is where the water stands now. */
export class River extends Veil {
  constructor(stage, game) { super(stage, game); const q = stage.river; this.y = FLOOD.low; if (q) { this.every = q.every + Math.max(-3, Math.min(4, game.ledger.weight)) * 0.8; this.wait = q.first; this.up = -1; this.bite = 0; } }
  /** Is the water round this one? */
  wet(o) { return this.y > o.y + 0.3; }
  get swept() { return !!this.stage.river && !this.p.climb && !this.p.vault && this.wet(this.p); }
  goal() { return this.swept ? { text: 'Get up out of it', at: null } : super.goal(); }
  step(dt, i) {
    const g = this.game, p = this.p, q = this.stage.river; if (!q || g.asking || this.over || this.stop > 0) return super.step(dt, i);
    /* he can still climb out, but he can't fight in it */ if (this.swept) { i = { ...i, fire: false, guard: false, roll: false, edge: false }; p.vz += q.way * (p.ground ? 13 : 4.5) * FLOOD.carry * (this.slow > 0 ? dt * 0.4 : dt); }
    super.step(dt, i); if (this.over || g.asking || g.play !== this) return; this.run(this.slow > 0 ? dt * 0.4 : dt);
  }
  run(dt) {
    const q = this.stage.river, g = this.game, p = this.p, F = FLOOD, was = this.wait; if (this.up < 0) { this.wait -= dt; if (this.wait <= q.warn && was > q.warn) g.emit('whistle', {}); if (this.wait <= 0) { this.up = 0; this.caught = false; g.emit('flood', {}); } }
    else { const t = (this.up += dt); this.y = F.low + (F.deep - F.low) * Math.max(0, Math.min(1, t / F.rise, (F.rise + F.stay + F.fall - t) / F.fall)); if (t >= F.rise + F.stay + F.fall) { this.up = -1; this.y = F.low; this.wait = this.every; g.emit('ebb', {}); } }
    const melt = (o, end) => { if (!o.awake || !this.wet(o) || Math.hypot(o.x - p.x, o.z - p.z) > 18) { o.soak = 0; return; } if ((o.soak = (o.soak || 0) + dt) > F.melt) { end(); g.emit('dissolve', o); } };
    for (const w of this.wardens) if (w.state !== 'DEAD') melt(w, () => this.wound(w, 999, true)); for (const f of this.foes) if (f.hp > 0) melt(f, () => this.damage(f, 999));
    if (!this.swept) { this.bite = 0.25; return; } if (!this.caught) { this.caught = true; g.emit('swept', {}); } if ((this.bite -= dt) <= 0) { this.bite = F.every; p.hurt = 0; this.hit(F.hurt, 'river'); }
  }
}

export const CHAPTER = Object.freeze({ id: 's3', side: 3, Play: River, blade: true, darkness: 6, name: 'Everybody Got Off', place: 'Woodswether Road, and a cornfield', blurb: 'In eighteen fifty-six a steamboat went down in the Missouri in about two minutes. Everybody got off. That\u2019s how they\u2019ve always told it. Tonight something\u2019s still knocking.', outro: [H('I\u2019m on my back in somebody\u2019s corn, soaked to the neck. The sky\u2019s only the sky.'), E('They did bring her up, you know. The winter they dug. People go and see her. I think she\u2019d like that part.'), H('There\u2019s a wet rope in my hand. It\u2019s about a yard long, and it goes down into the dirt. I give it a pull. And a long way down, not hard, something pulls back.')], stages: [
  { mode: 'foot', set: 'levee3', streetReference: WOODSWETHER, start: [0, 0, 8], floor: -9, seed: 41, solids: road(), river: { every: 11, first: 9, warn: 3.4, way: 1 }, goalText: 'Get to the end of the road', intro: [H('Woodswether Road, down in the Bottoms, up against the river. It hasn\u2019t rained in three weeks. And there\u2019s a line of mud on every wall, about as high as my chest, and it\u2019s wet.'), E('The river\u2019s been getting up at night, Howard. In eighteen fifty-six it took a steamboat, a few miles up from here. She hit a sunken tree. Two minutes, the newspaper said. And everybody got off.'), H('Everybody?'), E('There was a mule.')],
    notes: [[-6.8, 2.4, -36, 'All persons are accounted for. Kindly stop asking.'], [6.8, 2.4, -114, 'High water. The mark is a little higher every time somebody looks at it.']], foes: [['hound', 2, 0, -36, { sight: 17 }], ['knife', -3, 0, -66, { sight: 20 }], ['hound', 3, 0, -98, { sight: 16 }], ['gun', -4, 0, -128, { sight: 22 }]], wardens: [[0, 0, -52], [1, 0, -99], [-1, 0, -143]], heavy: [['hound', -3, 0, -84, { sight: 16 }]], spots: [
      { id: 'whistle', x: 0, y: 0.5, z: 2, r: 3.6, auto: true, must: 'Walk up the road', lines: [H('I can hear a whistle. It\u2019s a long way off, and it\u2019s low, like somebody blowing across a jug.'), E('That\u2019s her. When she blows, the river gets up and comes down the street to look for her. Get on top of something. Anything they left out. Ash can\u2019t stand in that water, Howard. But neither can you.'), H('What if I\u2019m late?'), E('It\u2019ll carry you back where you came from. And it\u2019ll keep a little.')] },
      { id: 'plank', x: 0, y: 1.2, z: -159.4, r: 3, label: 'Step onto the plank', must: 'Get to the end of the road', need: 'whistle', lines: [H('There\u2019s a plank here, going up over the levee. It\u2019s bouncing, the way they do when somebody\u2019s just walked off.'), H('And there\u2019s a rope, tied to the post. It\u2019s pulled tight as a wire. It goes over the top, and down the other side, and into the ground.'), E('Don\u2019t untie that yet. Find out who\u2019s on the other end.')], next: true }],
    path: [[0, 0, 1], [0, 0, -36], [0, 0, -84], [0, 0, -130], [0, 0, -158.4, 'use']] },
  { mode: 'foot', set: 'field3', start: [0, 0, 9], floor: -9, seed: 43, solids: field(), river: { every: 11, first: 11, warn: 3.4, way: -1 }, goalText: 'Follow the rope', intro: [H('It\u2019s a cornfield. I can see the river from here. It\u2019s half a mile off, minding its own business.'), E('It used to be right where you\u2019re standing. It moved, and it left her behind. Forty-five feet down, with two hundred tons of freight in her. Nobody got to her till the winter of nineteen eighty-eight.'), H('How\u2019d they keep the water out of the hole?'), E('They had about twenty pumps going. And when they were finished, they shut them off.')],
    notes: [[-7, 2.4, -34, 'Lost: nothing. Found: please describe it.'], [7, 2.4, -78, 'If you can hear this, you are standing on the roof.']], foes: [['hound', -3, 0, -33, { sight: 16 }], ['knife', 4, 0, -62, { sight: 19 }], ['hound', 0, 0, -76, { sight: 15 }], ['hound', -5, 0, -92, { sight: 15 }]], wardens: [[0, 0, -31], [3, 0, -63], [-3, 0, -74], [0, 0, -90]], heavy: [['knife', -5, 0, -88, { sight: 18 }]], spots: [
      { id: 'lean', x: 0, y: 0.5, z: 2, r: 4, auto: true, must: 'Follow the rope into the corn', lines: [H('The corn\u2019s all leaning the same way. It isn\u2019t leaning like wind. It\u2019s leaning like water going down a drain.'), E('Out here it pulls toward her. It\u2019ll take you right where you\u2019re going, if you let it. It isn\u2019t free.')] },
      { id: 'woman', x: 1.8, y: 1, z: -50, r: 2.4, label: 'Talk to the woman', must: 'There\u2019s a woman in the corn', need: 'lean', lines: [H('She\u2019s got one trunk, and she\u2019s holding it by both handles. Her hem\u2019s wet, up to the knee. It\u2019s dripping, and the dirt under her\u2019s dry.'), W('They\u2019ve been so kind. They counted us twice. I told the man I\u2019d heard something, down below, and he said, ma\u2019am, everybody\u2019s off.')], ask: { who: 'Woman in the corn', text: 'It was only knocking. You\u2019d have gone back, wouldn\u2019t you?', options: [
        { label: 'Tell her she was the one who said it', lines: [H('I tell her a whole boat heard that, and she\u2019s the only one who opened her mouth. She thinks it over. Then she sets the trunk down. I don\u2019t believe she\u2019s ever set it down before. There\u2019s grass growing up through the handles.')], ledger: ['mercy', 'Told her that saying it out loud was something.'] },
        { label: 'Tell her it was only a mule', lines: [W('Yes. That\u2019s what he said.'), H('She gets a better hold on the trunk. It\u2019s heavier than it was. I can see it is, from how she\u2019s standing.')], ledger: ['debt', 'Told her it was only a mule.'] },
        { label: 'Ask what it sounded like', lines: [W('Like somebody at the door, sir. Very polite. Two knocks, and then waiting. It went on a good deal longer than you\u2019d think.')], ledger: ['seen', 'Found out how long it knocked.'] }] } },
      { id: 'hole', x: 0, y: 1, z: -108.6, r: 2.8, label: 'Climb down', must: 'Find the other end of the rope', need: 'woman', lines: [H('Two smokestacks, standing up out of the corn. And between them there\u2019s a hole, square, with a ladder in it. The ladder\u2019s wet all the way down. So\u2019s the rope.'), H('Two knocks. Then nothing. Then two knocks.'), E('Go on, Howard. She\u2019s heard you.')], next: true }],
    path: [[0, 0, 1], [0, 0, -32], [1.6, 0, -47], [1.8, 0, -48.8, 'use'], [6.4, 0, -53], [2, 0, -60], [0, 0, -86], [0, 0, -107.4, 'use']] },
  { mode: 'foot', set: 'deck3', start: [0.6, 0, 6.8], floor: -8, solids: deck(), goalText: 'Go to her', foes: [], intro: [H('It\u2019s a deck. Forty-five feet down, and it\u2019s a deck. All the freight\u2019s here, and it\u2019s all brand new. Boots. Buttons. Blue dishes, with the straw still in them.'), E('The water\u2019s only stopped, Howard. It\u2019s standing up on both sides of you. I think it wants to see what you do.')], notes: [[-4.5, 2.4, -7.9, 'Passengers are reminded that nobody is left.']], spots: [
      { id: 'purser', x: -1.6, y: 1, z: 2.6, r: 2.2, label: 'Talk to the man with the list', must: 'There\u2019s a man with a list', lines: [P('A hundred and thirty. And, yes. A hundred and thirty.'), H('He ticks his way down a sheet of paper, and he gets to the bottom, and he turns it over and starts again. The pencil\u2019s about as long as a tooth. The paper\u2019s worn so thin I can read his hand through it.'), P('Everybody got off, sir. I should know. I\u2019m the one who counted.')], ask: { who: 'Purser', text: 'It comes out right every time. So who do you suppose is knocking?', options: [
        { label: 'Go down the list with him', lines: [H('We go down it together. A hundred and thirty. Then I put my finger under the last name, where there isn\u2019t anything, and I leave it there.'), P('Oh.'), H('He looks at that empty line for a long time. He puts the pencil down, very carefully, like it might wake somebody up.')], ledger: ['mercy', 'Showed him the line he\u2019d left empty.'] },
        { label: 'Tell him he counted right', lines: [P('Thank you, sir. I\u2019ve so wanted somebody to say it.'), H('He folds up the list. And the knocking stops. And I know, right then, it isn\u2019t because anybody came.')], ledger: ['debt', 'Told him nobody was missing.'] },
        { label: 'Ask who told him to stop looking', lines: [P('Why, nobody, sir. That\u2019s the thing of it. Nobody said stop. We all only looked at each other.')], ledger: ['seen', 'Found out how it got decided.'] }] } },
      { id: 'mule', x: 0.4, y: 1, z: -5.2, r: 2.3, label: 'Go to her', must: 'Something\u2019s tied up at the end of the deck', need: 'purser', lines: [H('She\u2019s tied up short, to a big piece of sawmill iron. She isn\u2019t bones. She\u2019s standing there with her ears up, and one front foot lifted, like she was just about to knock again.'), H('She\u2019s been looking at those stairs since eighteen fifty-six. And now she\u2019s looking at me.'), E('It\u2019s started down the walls, Howard.')], ask: { text: 'The knot\u2019s pulled so tight it\u2019s gone hard as a stone. The water\u2019s at your knees.', options: [
        { label: 'Stay, and work the knot', lines: [H('I put the sword down. It takes both hands, and it takes my teeth, and it takes a while. The water gets to my belt. It gets to my chin. I keep on saying, easy. I don\u2019t know which one of us I\u2019m saying it to.'), H('Then the rope goes slack. I figured she\u2019d run. She didn\u2019t. She waited for me.')], ledger: ['mercy', 'Stayed under with her till the knot came loose.'] },
        { label: 'Take the stairs', lines: [H('I\u2019m quick. I\u2019m up them before it\u2019s over my boots. And I hear her behind me, four feet on the boards, coming right along, like she thinks we\u2019re going together. And then I hear the rope.')], ledger: ['debt', 'Left her looking at the stairs.'] },
        { label: 'Read the tag on her halter', lines: [H('There\u2019s a paper tag on it, tied with string. It\u2019s a number. It\u2019s in the same pencil. A hundred and thirty-one.'), H('He did count her. He counted her, and he wrote it down, and he put it where nobody\u2019d ever see it but her.'), E('Come up now, Howard. Come up.')], ledger: ['seen', 'Found the number that never got read out.'] }] }, next: true }],
    path: [[-0.2, 0, 3.4], [-0.5, 0, 3.1, 'use'], [0.6, 0, 1], [0.4, 0, -4.2, 'use']] }] });
export const CAST = Object.freeze({ 'Woman in the corn': { voice: 'bf_isabella', speed: 0.88, fire: 1.35, kbps: 64 }, Purser: { voice: 'bm_lewis', speed: 0.96, fire: 1.35, kbps: 64 } });
export const SHOUTS = Object.freeze(['She\u2019s blowing! Get up on something!', 'The river has you!']);
/** What the page does when these happen: words on the screen (Ezmerelda shouts them), a shake, a sting, a sound. */
export const EVENTS = Object.freeze({
  whistle: { cue: 'She\u2019s blowing. Get up on something', bump: 0.03, sound: (s) => { for (const [f, v] of [[147, 0.2], [185, 0.13], [220, 0.12]]) s.tone(f, 2.6, v, 'triangle', f * 0.97); s.hiss(2.2, 0.12, 1500); } },
  flood: { bump: 0.1, sound: (s) => { s.hiss(5, 0.42, 320, 0.6); s.tone(41, 4.6, 0.36, 'sine', 33); } },
  swept: { cue: 'The river has you', bump: 0.2, sting: 0.6, sound: (s) => { s.hiss(1.2, 0.5, 700); s.tone(70, 0.9, 0.4, 'sine', 30); } },
  ebb: { sound: (s) => s.hiss(1.6, 0.16, 500) },
  dissolve: { bump: 0.03, sound: (s) => { s.hiss(0.9, 0.3, 1100); s.tone(96, 0.7, 0.22, 'sine', 34); } },
});
