/**
 * THE HOWARD MALL — rules and words, no drawing. Four levels, four hundred stores, one employee.
 * Nine receipts, nine true lessons about how a mind can be led. Each receipt changes the building in the way it just
 * described. Every receipt is for $0.41. Add them up and you know which unit is empty.
 * Nothing here is for sale and there is no way to lose. The visit isn't saved. If the player turns on the camera and leaves
 * "Remember me here" ticked, short notes stay on their device (bb-sense-core.js).
 */
export const LEVELS = 4, PER_SIDE = 50, PITCH = 8, UNITS = LEVELS * PER_SIDE * 2, LENGTH = PER_SIDE * PITCH, HALF = 8, DEEP = 17, COUNTER = 13.6, LAST_UNIT = 369;
/** Unit number (0–399) ↔ level, side and place. Even numbers on the left as you walk in. */
export const unit = (n) => { const level = Math.floor(n / 100), k = n % 100, side = k % 2 ? 1 : -1; return { n, level, side, z: -((k >> 1) * PITCH + PITCH / 2), x: side * COUNTER, label: String(n).padStart(3, '0') }; };
export const unitsOn = (level) => Array.from({ length: PER_SIDE * 2 }, (_, k) => unit(level * 100 + k));

export const KINDS = Object.freeze([
  { id: 'maps', signs: ['WAY HOME MAPS', 'LEGEND & SCALE', 'THE FOLDED CITY'], color: 0x2f6f6a }, { id: 'shoes', signs: ['SECOND SHADOW SHOES', 'HEEL & ECHO', 'FOOTSTEPS'], color: 0x8a4b2d }, { id: 'glasses', signs: ['PLAIN SIGHT OPTICAL', 'THE BLIND SPOT', 'LOOK AGAIN'], color: 0x3d5a80 },
  { id: 'mirrors', signs: ['THE OTHER SIDE', 'GLASS HALF YOU', 'SILVERED'], color: 0x6b7280 }, { id: 'names', signs: ['NAMEPLATES', 'ENGRAVED WHILE YOU WAIT', 'MONOGRAM'], color: 0x7a5c1e }, { id: 'hats', signs: ['CROWD FAVORITE HATS', 'BRIM', 'HEADS TURN'], color: 0x7c2d3a },
  { id: 'photos', signs: ['ONE HOUR FACES', 'DARKROOM', 'SAY NOTHING PHOTO'], color: 0x4a3f6b }, { id: 'records', signs: ['SIDE C RECORDS', 'RUNOUT GROOVE', 'SAME SONG'], color: 0x5b2a6e }, { id: 'clocks', signs: ['UNFINISHED BUSINESS', 'A QUARTER TO', 'THE LONG HAND'], color: 0x355e3b },
]);
const mix = (n) => { let t = Math.imul(n + 77, 0x9e3779b9); t ^= t >>> 15; t = Math.imul(t, 0x85ebca6b); return (t ^ (t >>> 13)) >>> 0; };
/** What a unit sells. Every run of nine neighbours holds all nine kinds, so you never have to hunt far. */
export const kindOf = (n) => (n === LAST_UNIT ? null : KINDS[(n * 4 + Math.floor(n / 100)) % 9]);
/** The sign over the door. From receipt five on, the words start to go. */
export function signOf(n, stage) { if (n === LAST_UNIT) return stage >= 9 ? '' : 'COMING SOON'; const r = mix(n) % 100; if (stage >= 8 || (stage >= 5 && r < 55) || (stage >= 2 && r < 9)) return 'HOWARD'; const s = kindOf(n).signs; return s[mix(n) % s.length]; }

export const TOTAL = 41; // cents
export const RECEIPTS = Object.freeze([
  { kind: 'maps', title: 'The Gruen transfer', lesson: 'Stores are laid out so that you lose track of why you came in. The moment it works is called the Gruen transfer, after Victor Gruen, the architect who designed early American malls.', says: ['Welcome to the mall. I\u2019m Howard. You came in for something. It\u2019ll come back to you.', 'Everybody\u2019s looking for the way out until they get here. Then they\u2019re just looking.'], turn: 'You look back for the entrance. You remember it being bigger.' },
  { kind: 'names', title: 'The frequency illusion', lesson: 'Notice a thing once and you start to see it everywhere. There isn\u2019t more of it. Your attention has been tuned to it.', says: ['Howard. H, O, W, A, R, D. You\u2019ll notice it now.', 'I didn\u2019t put my name on more signs. You just know it now.'], turn: 'One of the signs behind you has your clerk\u2019s name on it. You are fairly sure it always did.' },
  { kind: 'glasses', title: 'Inattentional blindness', lesson: 'In a 1999 study by Simons and Chabris, people counted basketball passes in a video. About half of them did not see a person in a gorilla suit walk through the game.', says: ['Read me the bottom line. Good. Now, how many people work here?', 'You\u2019ve been to three counters. Did you see anybody else on shift?'], turn: 'You try to remember one other employee.' },
  { kind: 'mirrors', title: 'Change blindness', lesson: 'If a change happens while you blink or look away, you can miss even a big one. The mind doesn\u2019t keep a full copy of the room. It keeps a note that says: same room.', says: ['Turn around. Now turn back. What did I move?', 'I only move when you don\u2019t need me to stand still.'], turn: 'The clock over the concourse has started going the other way.' },
  { kind: 'records', title: 'Semantic satiation', lesson: 'Say a word over and over and for a little while it stops meaning anything. It turns into a sound with nobody in it.', says: ['It\u2019s the same song in every store. Say my name along with it. Howard. Howard. Howard.', 'There. Hear it come loose?'], turn: 'You read the signs. The word is on half of them. You can no longer say what kind of word it is.' },
  { kind: 'hats', title: 'Following a gaze', lesson: 'In 1969 Stanley Milgram and colleagues had people stop on a New York sidewalk and look up. The more of them who looked, the more strangers stopped to look too.', says: ['Try it on. Now don\u2019t look behind you.', 'They\u2019re not staring. They\u2019re checking what you\u2019re looking at.'], turn: 'Nobody on the concourse is walking.' },
  { kind: 'photos', title: 'Pareidolia', lesson: 'We are so quick to find faces that we find them in outlets, clouds and wood grain. Seeing one that isn\u2019t there costs less than missing one that is.', says: ['Ready in an hour. Every picture came out. You\u2019re in the back of all of them.', 'It isn\u2019t my face in the dark. It\u2019s just where a face would go.'], turn: 'The lights at the far end go out, one pair at a time.' },
  { kind: 'shoes', title: 'The mere-exposure effect', lesson: 'Robert Zajonc showed in 1968 that people come to like things simply from meeting them again. Familiar feels safe, whether or not it is.', says: ['Same size as last time. You\u2019re starting to like it here.', 'You smiled when you saw me. You didn\u2019t do that at the first store.'], turn: 'Everyone is wearing purple and gold. It looks right on them.' },
  { kind: 'clocks', title: 'The Zeigarnik effect', lesson: 'An unfinished task can stay on the mind longer than a finished one. Bluma Zeigarnik described it in 1927; later studies disagree about how strong it is.', says: ['Nine receipts. Forty-one cents each. You\u2019re going to add them up. You already started.', 'I\u2019m going on break. Somebody should watch the store.'], turn: 'Every counter you can see is empty.' },
]);
export const money = (c) => '$' + (c / 100).toFixed(2);

/** One visit. Everything it says about you is something you really did in it. */
export class Visit {
  constructor() { this.receipts = []; this.passed = new Set(); this.met = 0; this.turned = 0; this.time = 0; this.over = null; this.lastSaid = ''; }
  get stage() { return this.receipts.length; }
  get sum() { return this.receipts.length * TOTAL; }
  has(kind) { return this.receipts.includes(kind); }
  get empty() { return this.stage >= 9; }
  /** You are at a counter and he is standing behind it. */
  talk(n) {
    const kind = kindOf(n); if (this.over || this.empty || !kind) return null; this.met++;
    const r = RECEIPTS[this.stage]; // the lessons come in order, whichever new kind of store you choose
    if (this.has(kind.id)) return { line: this.aside(kind), receipt: null };
    this.receipts.push(kind.id); const line = r.says[0] + (this.lastSaid ? '' : ''); this.lastSaid = line;
    return { line, second: r.says[1], receipt: { no: this.stage, unit: unit(n).label, total: money(TOTAL), title: r.title, lesson: r.lesson }, turn: r.turn };
  }
  aside(kind) {
    const m = Math.max(1, Math.round(this.time / 60)), pool = [`You already have one from ${kind.id === 'hats' ? 'the hat store' : 'a store like this'}. That was me too.`, `You\u2019ve walked past ${this.passed.size} of my stores.`, `You\u2019ve looked behind you ${this.turned} time${this.turned === 1 ? '' : 's'}. I was there for all of them.`, `You\u2019ve been here ${m} minute${m === 1 ? '' : 's'}. I\u2019ve been here since we opened.`, 'I was just telling you, two stores back. You walked out in the middle of it.', `This is the ${this.met}${['th', 'st', 'nd', 'rd'][this.met % 10 > 3 || Math.floor(this.met % 100 / 10) === 1 ? 0 : this.met % 10]} time we\u2019ve met. First time today.`];
    let line = pool[this.met % pool.length]; if (line === this.lastSaid) line = pool[(this.met + 1) % pool.length]; return (this.lastSaid = line);
  }
  /** Unit 369, after nine receipts: a counter, a bell and a blank name tag. */
  finish(choice) { if (!this.empty || this.over) return null; this.over = choice === 'stay' ? 'stay' : 'leave'; return ENDINGS[this.over]; }
}
export const ENDINGS = Object.freeze({
  stay: { title: 'You put on the tag.', text: 'It already says HOWARD. It fits. Out on the concourse somebody new walks in, stops, and tries to remember what they came for. You know this one. You say, \u201cWelcome to the mall.\u201d', last: 'POSITION FILLED' },
  leave: { title: 'You leave the tag on the counter.', text: 'The door behind it opens on 18th Street, in ordinary daylight. Everything he told you about your own mind was true, and you can use it now: the next time a place makes you forget why you came, you\u2019ll know the word for it. In the window, a man in a dark suit turns the sign around. It says OPEN on both sides.', last: 'THANK YOU FOR SHOPPING' },
});

/** The people here live in his world. What they say changes with the building. */
const RESIDENTS = [
  ['Howard rang me up. Nice man.', 'Howard helped me upstairs. Then he helped me down here.', 'We come every Saturday. It\u2019s Saturday.', 'Are you looking for Howard? He\u2019s wherever you\u2019re going.'],
  ['He knew my size. I didn\u2019t tell him my size.', 'I asked for the manager. Howard went in back and Howard came out.', 'I\u2019ve lived in Howard\u2019s neighborhood my whole life. Which one? All of it.', 'There used to be a door there.'],
  ['We don\u2019t shop. We live here.', 'He lets us have the evenings.', 'You\u2019re the one who keeps turning around.', 'Don\u2019t ask how many of him there are. It\u2019s one. That\u2019s the part.'],
  ['Welcome to the mall.', 'It\u2019ll come back to you.', 'You\u2019re starting to like it here.', 'Howard says hello. Howard says you\u2019ll say it back.'],
];
export const residentLine = (seed, stage) => { const p = RESIDENTS[Math.min(3, Math.floor(stage / 2.4))]; return p[mix(seed) % p.length]; };
export const PAGES = Object.freeze(['Howard to the front, please. Howard to the front.', 'Howard, you have a customer in every department.', 'Attention shoppers. The mall is now closing. The mall is now open.', 'Will Howard please meet Howard at the information desk.', 'A child has been found. He says his name is Howard. He says he works here.', 'Attention. You have been in the mall for some time.', 'Howard. Howard. Howard. Howard.', 'We are not hiring. We were never hiring.', 'Would whoever is at the register please stay there.']);
/** What the concourse clock shows: true time, then backwards, then nine o\u2019clock and holding. */
export function clockAt(stage, now, turnedAt = now) { const ms = stage < 4 ? now : stage < 9 ? turnedAt - (now - turnedAt) * 9 : null; if (ms === null) return '9:00'; const d = new Date(ms); return ((d.getHours() + 11) % 12 + 1) + ':' + String(d.getMinutes()).padStart(2, '0'); }

/** Where you can stand: the concourse, and each store as far as its counter. */
export function step(x, z, nx, nz) {
  const R = 0.4, ok = (a, b) => {
    if (b > 5 - R || b < -LENGTH - 5 + R) return false; const ax = Math.abs(a); if (ax < HALF - R) return true;
    if (b > 0 || b < -LENGTH) return false; const off = Math.abs(((-b) % PITCH) - PITCH / 2); // from the middle of the store
    if (ax < HALF + 0.35 + R) return off < 1.9 - R; return ax < COUNTER - 1.05 - R * 0.5 && off < PITCH / 2 - 0.3 - R;
  };
  if (ok(nx, nz)) return { x: nx, z: nz }; if (ok(nx, z)) return { x: nx, z }; if (ok(x, nz)) return { x, z: nz }; return { x, z };
}
/** Which store you are standing in, or null. */
export const storeAt = (x, z, level) => { if (Math.abs(x) < HALF || z > 0 || z < -LENGTH) return null; return level * 100 + Math.min(PER_SIDE - 1, Math.floor(-z / PITCH)) * 2 + (x > 0 ? 1 : 0); };
