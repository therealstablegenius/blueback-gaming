/**
 * ALES CIRCLE, tape 2: THE CHAIR. The second tape out of the box. RESERVE: not released, not on the site.
 * Like every tape it has its own save, one vehicle with one rule that ordinary vehicles don't have, and it doesn't find Marcus: chapter one still
 * starts with him missing, and the eight chapters and two endings are not touched.
 *
 * Place: the High Street, Edinburgh, from St Giles' Street east to St Mary's Street. Corners and block lengths: maps/streets/eu-edinburgh.json,
 *   (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the street straight and flat. The real one bends a
 *   little and runs downhill. The tenements, the closes and the look of the gate are made up.
 *
 * History (true):
 *  - Edinburgh had sedan chairs for hire: six in 1687, and by 1779 a hundred and eighty, with fifty more in private hands. Their main stand was at
 *    the Tron Kirk, on the High Street at South Bridge. https://portal.historicenvironment.scot/designation/LB29059
 *  - The chairmen were usually Highlanders, and the chairs went out of use by the 1850s. https://parliamentsquareedinburgh.net/sedan-chairmen
 *  - The Netherbow Port, a gate in the town wall with a clock tower over the arch, stood where the High Street meets St Mary's Street. It was pulled
 *    down in 1764, and brass blocks in the road mark the place. https://en.wikipedia.org/wiki/Edinburgh_town_walls
 *    https://canmore.org.uk/site/52153 . People coming in paid a toll at it. https://www.capitalcollections.org.uk/view-item?i=1045
 * Fiction: this chair, who carries it, the people with lanterns, the empty chairs, and the gate standing there tonight. No real chairman, passenger
 *   or keeper is shown or named.
 *
 * New rule: THE BLIND. You don't drive it. You're carried, and all you have is a blind. Up, you can see the street, and the street can see you:
 *   somebody comes along with a lantern who wants to look in. Down, nobody can see in, and you can't see who's carrying you, and more of them
 *   take hold. Listen to the feet. When there are too many, they carry you back the way you came, and somebody gets in with you.
 *
 * Rules and words only, no drawing (the scenes are ales-tape-scene-02.js).
 */
const E = (t) => ['Elena', t], M = (t) => ['Marcus', t], N = (t) => ['', t], K = (t) => ['The gatekeeper', t];
/** The High Street, looking east from St Giles' Street. Metres along the OpenStreetMap corners. */
export const HIGH = Object.freeze({ way: 'High Street', map: 'eu-edinburgh', from: [-3.191943, 55.949544], marks: Object.freeze({ 'ST GILES\u2019 STREET': 0, 'COCKBURN STREET': 239.1, 'SOUTH BRIDGE': 282.5, 'NIDDRY STREET': 303.5, 'BLACKFRIARS STREET': 361.9, 'ST MARY\u2019S STREET': 499 }) });
/** Two men at a jog, in metres a second; a lantern coming the other way; how near it has to be to see in. */
export const JOG = 2.1, LANTERN = 1.5, LOOK = 3.4, AHEAD = 30, BACK = 14, FEET = 4, FULL = 12;
/** Where each lantern steps out of a close, in metres along the street. The last one is past the empty chairs. */
export const LANTERNS = Object.freeze([28, 82, 136, 190, 318, 372, 426]);
export class Chair {
  constructor() { Object.assign(this, { s: 0, v: 0, down: false, feet: FEET, hold: 0, light: null, n: 0, seen: 0, by: 0, turned: 0, set: true, t: 0 }); }
  /** Put the blind down, or let it up. */
  blind() { this.down = !this.down; this.hold = 0; return this.down ? 'down' : 'up'; }
  /** Metres from you to the lantern. Null when the street is empty. */
  get ahead() { return this.light === null ? null : this.light - this.s; }
  /** Returns what happened: 'light' | 'seen' | 'by' | 'more' | 'less' | 'turned' | ''. */
  step(dt) {
    this.t += dt; const want = this.set ? 0 : JOG * (1 + (this.feet - FEET) * 0.04); this.v += (want - this.v) * Math.min(1, dt * 1.5); this.s += this.v * dt; let out = '';
    if (this.down) { this.hold += dt; if (this.hold >= 3.4) { this.hold = 0; this.feet += 2; if (this.feet > FULL) { this.feet = FEET; this.down = false; this.turned++; this.s = Math.max(0, this.s - BACK); return 'turned'; } out = 'more'; } }
    else if (this.feet > FEET) { this.hold += dt; if (this.hold >= 1.1) { this.hold = 0; this.feet -= 2; out = 'less'; } }
    if (this.light === null && this.n < LANTERNS.length && this.s >= LANTERNS[this.n]) { this.light = this.s + AHEAD; this.n++; return 'light'; }
    if (this.light !== null) { const was = this.ahead; this.light -= LANTERN * dt; const now = this.ahead; if (Math.abs(now) < LOOK && !this.down && !this.looked) { this.looked = true; this.seen++; return 'seen'; } if (now <= -LOOK && was > -LOOK - 9) { const ok = !this.looked; this.light = null; this.looked = false; if (ok) { this.by++; return 'by'; } } }
    return out;
  }
}
/** What's gone when somebody has had a look at you. */
export const LOOKED = Object.freeze(['She holds the lantern right up to the glass. When she takes it away, you catch your reflection. It\u2019s a second late.', 'He looks in, and he nods, as if he\u2019s been asked to pick somebody out. You had a scar on your chin. You feel for it. It\u2019s smooth.', 'They look for a long time. Whoever they are, they walk away with your walk.', 'You see your own face go by on the other side of the glass, holding the light. She looks tired. She doesn\u2019t know you.', 'The lantern goes by, and there\u2019s no reflection in the window now. There\u2019s just the street.', 'Another one looks in. She says sorry, she thought there was somebody in here.', 'The last one doesn\u2019t bother to lift the light. There\u2019s nothing in the chair to see.']);
/** When there were too many hands on the poles. */
export const TURNED = Object.freeze(['They put you down, and pick you up facing the other way. It\u2019s heavier now. There\u2019s a knee against your knee, in the dark, and it\u2019s wet.', 'They turn you around again. You\u2019ve been past this door. Whoever\u2019s in here with you moves over, politely, to make room.', 'Down, and around, and up. You count the breathing in the box. You stop counting.', 'They carry you back up the hill. Nobody in here has said a word. Somebody\u2019s holding your hand.']);
export const CALLS = Object.freeze({ light: 'A lantern\u2019s coming up the street. It wants to see who\u2019s in the chair.', by: 'It\u2019s gone by. Let the blind up, and see who\u2019s carrying you.', six: 'Listen. That\u2019s six feet.', eight: 'Eight feet. There are only two men.', ten: 'Ten. Let the blind up, El.', twelve: 'Twelve. They\u2019re all around you. Let it up, now!', less: 'They let go when you look.' });
/** Six, eight, ten, twelve. */
export const COUNT = Object.freeze({ 6: 'six', 8: 'eight', 10: 'ten', 12: 'twelve' });
export const RULE = 'Blind down when a lantern comes, so it can\u2019t see you. Blind up as soon as it\u2019s gone, so you can see them. Count the feet. It ought to be four.';
export const TAKE = 'take the second tape';
export const WORDS = Object.freeze({
  room: [N('The same night, or the next one. You\u2019ve lost a little time since the first tape. The coffee\u2019s warm, and you don\u2019t remember making it.'), E('Edinburgh. And under that, Carry. Carry what, Marcus?'), N('You push your chair back from the machine this time, a good long way. When you sit down it\u2019s right where it was.')],
  play: [N('No fog on this one. Rain, on old black stone, and it\u2019s so sharp you can see it hit. You can hear feet. They\u2019re in step.'), M('El. If they ask you who you are, don\u2019t tell them. I told them.'), N('The picture tips, very gently, the way a floor does when it isn\u2019t a floor.')],
  chair: [N('The High Street, at St Giles\u2019. You\u2019re sitting in a box not much bigger than a coffin stood on end. There\u2019s a window in front and one on each side, and two poles, and a man\u2019s back.'), M('It\u2019s a sedan chair. They used to be the taxis here. By seventeen seventy-nine there were a hundred and eighty of them for hire. Highlanders carried them, mostly. By the eighteen fifties, they were gone.'), E('So who\u2019s carrying this one?'), M('Two men. One in front, one in back. That\u2019s four feet, El. You can\u2019t see the one in back, so you count. If it\u2019s four, you\u2019re all right.'), N('There\u2019s a blind over your head, with a cord on it. The cord\u2019s worn shiny. A lot of people have needed it in a hurry.')],
  giles: 'I never got a shot of his face. The one in front. Six hours, and he never turned around.', cockburn: 'The doors are too low. Look at them. Who was that street built for?', niddry: 'They\u2019re walking in step with your heart. Mine too. It\u2019s how they know.',
  tron: [N('South Bridge, and the Tron Kirk. This is where the chairs used to stand and wait for a fare. They\u2019re standing here now, twelve of them in a row, down on the wet stones. Every blind is drawn.'), N('Somebody knocks on your window. He has a camera on his shoulder, and rain running off his chin.'), M('El! It\u2019s me, let me in. I\u2019ve been behind you the whole way.'), E('You\u2019re behind me now. I can hear you breathing.'), N('The breathing stops.')],
  open: [N('You open the door. He folds himself in across from you, all knees, and he pulls the door shut, and the two men lift as if it weighed nothing.'), M('Thanks. You don\u2019t know how cold it gets, carrying that thing.'), N('He\u2019s looking at the camera when he says it. You think he\u2019s looking at the camera.')],
  shut: [N('You keep your hand on the door. He nods. He puts his palm flat on the glass, and the glass fogs around it, from your side.'), M('Good. That\u2019s good, El. That\u2019s what I should have done.'), N('They pick you up. When you look back, he\u2019s getting into the last chair in the row, and pulling down the blind.')],
  gate: [N('St Mary\u2019s Street. There\u2019s a gate across the road, with a round tower on either side and a clock over the arch. It was pulled down in seventeen sixty-four. There are brass blocks in the road, to show where it was.'), N('The brass is wet. The gate is standing on it. And the feet have stopped.')],
  yard: [N('They\u2019ve set you down. You can open the door now, and you do. The poles are lying on the stones, and nobody\u2019s holding them.'), N('There are chairs all the way up the street behind you, one behind the other, as far as the light goes. There\u2019s somebody in every one. Their hands are folded.'), K('End of the town, miss. There\u2019s a toll to go through. It\u2019s one of you.')],
  many: 'The door of your chair opens again, by itself, and the others climb out after you. You count four wet hems. You\u2019d thought there was only the one.', none: 'He holds his light up to the empty chair, and he looks sorry for you. By yourself, then, he says. It\u2019s a long way to come by yourself.',
  front: [N('The man in front turns around. He\u2019s had his back to you for five hundred metres. He has raw stripes on both his palms.'), M('Hi, El.'), E('You were carrying me.'), M('The whole way. I\u2019m good at it. I don\u2019t even have to think anymore. Don\u2019t look at who\u2019s on the back poles, all right? Please don\u2019t look.'), N('You look. She\u2019s wearing your coat. She\u2019s breathing hard, and she\u2019s in step with you.')],
});
export const ASKS = Object.freeze({ tron: ['Marcus', 'El. Are you going to let me in?', ['Open the door', 'Keep it shut']], gate: ['The gatekeeper', 'One of you, miss. Who\u2019s it to be?', ['Take the poles from him', 'Walk through the gate', 'Stop the tape']] });
export const TITLES = Object.freeze(['The second tape', 'The High Street', 'The Netherbow']);
export const GOALS = Object.freeze({ room: 'Put the second tape in the machine', ride: 'Be carried down the High Street to St Mary\u2019s Street', yard: 'Go up to the gate' });
export const ENDINGS = Object.freeze({
  poles: { title: 'Four feet', text: 'He doesn\u2019t want to let go. You have to open his fingers. The poles are warm, and they fit into your hands as if they\u2019d been cut for you, and he gets into the chair like a little kid getting into a car. You carry him all night. You don\u2019t look back, because you know how this goes. In the morning you set it down and open the door. It\u2019s raining in there. The seat\u2019s still warm. There are two stripes across your palms, and they don\u2019t wash off.' },
  gate: { title: 'The toll', text: 'You walk through. Nobody stops you. On the other side it\u2019s your street, and your stairs, and your door, and you\u2019ve got the key. You sleep like a stone. It\u2019s a week before anybody says it. The woman at the bank does, holding your card up next to your face, and then holding it up again. I\u2019m sorry, she says. She\u2019s very nice about it. It\u2019s just that somebody was already in today.' },
  stop: { title: 'Set down', text: 'You hit the button, and there\u2019s a jolt, a small one, like a box being put down on stone. That\u2019s all. It\u2019s your room. It\u2019s your chair. You sit there and listen to the rain, and it\u2019s ten minutes before you think to look at the floor. Four wet marks, one at each corner of the chair. And it isn\u2019t facing the way you left it.' },
  carried: { title: 'Room for one more', text: 'You hit the button. The screen goes dark, and nobody gets up. There\u2019s a knee against your knee, and one against the other. It\u2019s very close in here, and it smells like wet wool. Somebody reaches across you, politely, and pulls down the blind. Then the floor lifts, just an inch, and starts to sway. You listen. You can\u2019t help it. You get as far as thirty, and there are more of them coming.' },
});
/** crowd: how many are in the chair with you at the end, him included. */
export const endingFor = (pick, crowd) => (pick === 0 ? 'poles' : pick === 1 ? 'gate' : crowd >= 3 ? 'carried' : 'stop');
export const TAPE = Object.freeze({ id: 2, name: 'The Chair', place: 'The High Street, Edinburgh', darkness: 10, series: 'Ales Circle, a tape', blurb: 'The second tape out of the box. There\u2019s a street in Edinburgh, in the rain, and you\u2019re being carried down it in a wooden chair with a blind. There are two men carrying it. Count the feet.', titles: TITLES, endings: ENDINGS });
/** Everything it says, and whose voice it is. Elena reads as SIMONE, the gatekeeper as COUNT; the voices are in deploy/narrate-lines.mjs. */
const cast = { Elena: 'SIMONE', Marcus: 'MARCUS', 'The gatekeeper': 'COUNT' }, HIS = ['giles', 'cockburn', 'niddry'], CALLED = ['ten', 'twelve'];
export const LINES = Object.freeze([['', TAPE.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[HIS.includes(k) ? 'Marcus' : '', v]] : v)), ['', RULE], ...Object.entries(CALLS).map(([k, t]) => [CALLED.includes(k) ? 'Marcus' : '', t]), ...LOOKED.map((t) => ['', t]), ...TURNED.map((t) => ['', t]), ...Object.values(ASKS).map(([w, t]) => [w, t]), ...Object.values(GOALS).map((t) => ['', t]), ...TITLES.map((t) => ['', t]), ...Object.values(ENDINGS).flatMap((e) => [['', e.title], ['', e.text]])].map(([w, t]) => [cast[w] ?? w, t]));
