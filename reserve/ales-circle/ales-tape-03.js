/**
 * ALES CIRCLE, tape 3: THE QUIET CAR. The third tape out of the box. RESERVE: not released, not on the site.
 * Like every tape it has its own save, one vehicle with one rule that ordinary vehicles don't have, and it doesn't find Marcus: chapter one still
 * starts with him missing, and the eight chapters and two endings are not touched.
 *
 * Place: Berlin, under Rosenthaler Straße, Weinmeisterstraße, Münzstraße and Memhardstraße, from Rosenthaler Platz to Alexanderplatz. That is the
 *   way the U8 underground line goes. Corners and block lengths of the streets on top: maps/streets/eu-berlin.json, (c) OpenStreetMap
 *   contributors (ODbL 1.0); the page shows that credit. The game runs the tunnel straight and flat under those corners. The real one bends, and
 *   how it lies under the streets, how long the platforms are and what they look like here are made up.
 *
 * History (true): Berlin was divided from August 13, 1961. The U8 began and ended in the west and ran under the east between, so its stations
 *   there were shut, and western trains went through them slowly, without stopping, past dimly lit platforms. People called them ghost
 *   stations. A loudspeaker announced the last stop in West Berlin. When people got back in, the signs and advertisements of 1961 were still on
 *   the walls. Rosenthaler Platz opened again on December 22, 1989, Weinmeisterstraße and Alexanderplatz (U8) on July 1, 1990.
 *   https://www.stiftung-berliner-mauer.de/en/node/1756 (slowly, without stopping; dimly lit; the loudspeaker)
 *   https://en.wikipedia.org/wiki/Ghost_station (which stations, the posters, the dates they opened again)
 *   https://atlasobscura.com/articles/inside-the-forgotten-ghost-stations-of-a-once-divided-berlin (the dim platforms, the posters)
 * Fiction: this train, everybody asleep on the platforms, the station that isn't on the map, the telephone, the train behind and the woman with
 *   the lamp. The game shows no guard, no border, no escape and no victim, and none of its sleepers stands for a real person.
 *
 * New rule: THE QUIET. In the tunnels, hurry: there's another train behind you, and it isn't slowing down. In the stations, go slowly enough not
 *   to wake anybody, and never slowly enough to be mistaken for stopping. Too loud and one of them wakes up in the car with you. Too slow and
 *   one of them gets on. If the train behind goes through you, it takes something with it.
 *
 * Rules and words only, no drawing (the scenes are ales-tape-scene-03.js).
 */
const E = (t) => ['Elena', t], M = (t) => ['Marcus', t], N = (t) => ['', t], T = (t) => ['The telephone', t], L = (t) => ['The woman with the lamp', t];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The streets on top, one after the other, from Rosenthaler Platz. Metres along the OpenStreetMap corners. */
export const STREETS = Object.freeze({ map: 'eu-berlin', from: [13.401541, 52.529618], ways: Object.freeze(['Rosenthaler Straße', 'Weinmeisterstraße', 'Münzstraße', 'Memhardstraße']), marks: Object.freeze({ 'ROSENTHALER PLATZ': 0, 'LINIENSTRASSE': 76.4, 'AUGUSTSTRASSE': 186.9, 'STEINSTRASSE': 267.2, 'WEINMEISTERSTRASSE': 418.9, 'ALTE SCHÖNHAUSER STRASSE': 640.3, 'MAX-BEER-STRASSE': 757.3, 'ROSA-LUXEMBURG-STRASSE': 887.4, 'ALEXANDERPLATZ': 1038.1 }) });
/** The platforms, in metres along. The one with no name is made up. */
export const STATIONS = Object.freeze([{ name: 'ROSENTHALER PLATZ', from: 0, to: 90 }, { name: 'WEINMEISTERSTRASSE', from: 374, to: 464 }, { name: '', from: 690, to: 780 }, { name: 'ALEXANDERPLATZ', from: 1010, to: 1100 }].map(Object.freeze));
/** Metres a second: where you come in, louder than this wakes them, slower than this is stopping, and the most it'll do. */
export const START = -190, QUIET = 4.6, SLOW = 1.8, TOP = 14, CHASE = 8.2, CREEP = 3.9;
export class Train {
  constructor() { Object.assign(this, { s: START, v: 7, t: 0, noise: 0, still: 0, behind: 120, riders: 0, woke: 0, boarded: 0, taken: 0, set: true, was: null, saw: -1 }); }
  /** The station you're in, or null. */
  get at() { return STATIONS.find((q) => this.s >= q.from && this.s <= q.to) || null; }
  get next() { return STATIONS.find((q) => this.s < q.from) || null; }
  /** go: 1 faster, -1 slower. Returns 'soon' | 'in' | 'out' | 'stir' | 'woke' | 'slow' | 'board' | 'near' | 'through' | ''. */
  step(dt, go) {
    if (this.set) return ''; this.t += dt; this.v = clamp(this.v + (go > 0 ? 1.2 * (1 - this.v / (TOP * 1.25)) : go < 0 ? -1.5 : -0.05) * dt, 0, TOP); this.s += this.v * dt; const st = this.at; let e = '';
    if (st !== this.was) { e = st ? 'in' : 'out'; this.was = st; this.noise = 0; this.still = 0; }
    const nx = this.next; if (!st && nx && nx.from - this.s < 58 && this.saw !== nx.from) { this.saw = nx.from; e = e || 'soon'; }
    if (st) {
      const n = this.noise; this.noise = clamp(n + (this.v > QUIET ? (this.v - QUIET) * 0.05 : -0.12) * dt, 0, 1); if (this.noise >= 1) { this.noise = 0; this.woke++; this.riders++; e = 'woke'; } else if (n < 0.45 && this.noise >= 0.45) e = 'stir';
      if (this.v < SLOW) { const q = this.still; this.still += dt; if (this.still >= 3) { this.still = 0; this.boarded++; this.riders++; e = 'board'; } else if (!q) e = e || 'slow'; } else this.still = Math.max(0, this.still - dt);
    }
    const b = this.behind; this.behind = Math.min(140, b + (this.v - (st ? CREEP : CHASE)) * dt); if (this.behind <= 0) { this.taken++; this.behind = 120; this.v = Math.max(this.v, 7); return 'through'; } if (b > 45 && this.behind <= 45) e = e || 'near'; return e;
  }
}
/** What's gone when the train behind has been through you. */
export const TAKEN = Object.freeze(['It goes through you like a cold drink. All its windows are lit. When it\u2019s gone, you can\u2019t think what your mother\u2019s voice was like.', 'Forty windows, one after another, and somebody at every one of them. The last one\u2019s you. You were waving.', 'It takes a long time to go by. Afterward your hands are on the lever, and you wait for them to do something, as if they were somebody else\u2019s.', 'You hardly feel it now. It\u2019s only a train. You were going to say something, a minute ago. You were going to say something out loud.']);
/** When you've been loud, and when you've been slow. */
export const WOKE = Object.freeze(['One of them opens her eyes. Then the place where she was standing is empty, and the seat behind you creaks.', 'Another one\u2019s awake. He isn\u2019t angry. He sits down in back, and he puts a finger to his lips.', 'They\u2019re filling up the car. They\u2019re all looking at the back of your head.', 'Somebody back there says shh. Then somebody else does.']);
export const BOARDED = Object.freeze(['You\u2019re going so slowly that one of them thinks you\u2019ve stopped. He steps on, with his eyes shut, and finds a strap.', 'Another one steps across. She\u2019s asleep on her feet. She leans on your door.', 'They just keep getting on. Nobody told them not to.']);
export const CALLS = Object.freeze({ soon: 'There\u2019s a station coming. Slow down, El. Walk her through.', stir: 'They\u2019re stirring. You\u2019re too loud.', slow: 'Don\u2019t stop. Whatever you do, don\u2019t stop here.', near: 'It\u2019s right behind us. Go!', out: 'That\u2019s the end of the platform. Now hurry.' });
export const RULE = 'Hurry in the tunnels. Go slowly past the platforms, about as fast as a bicycle, and don\u2019t ever stop.';
export const TAKE = 'take the third tape';
export const WORDS = Object.freeze({
  room: [N('It\u2019s night again, or it still is. You\u2019ve stopped looking at the clock, because it has started looking back. There\u2019s a third tape on the top of the box. You didn\u2019t put it there.'), E('Berlin. And one word. Hush.'), N('You say it out loud, and out in the hall, something that had been making a small noise stops making it.')],
  play: [N('The picture\u2019s black. Then you see it isn\u2019t. It\u2019s a tunnel, and there\u2019s a light at the front of it, and the light is moving.'), M('El. Keep your voice down on this one. I mean it. Don\u2019t even turn it up.'), N('You reach for the volume, and it\u2019s a brass handle, and it\u2019s warm.')],
  cab: [N('You\u2019re standing in the front of an underground train. There\u2019s a window, and a handle, and a telephone on the wall. Behind you there\u2019s one empty car with its lights on.'), M('This line started in the west and it ended in the west, and in the middle it ran under the east. So when they split the city, in nineteen sixty-one, they shut the stations in the middle. The trains still ran. They just went through them slowly, and they didn\u2019t stop. For twenty-eight years.'), E('What was in the stations?'), M('Not much light. The same posters on the walls. People called them ghost stations. There used to be a loudspeaker, before the first one. It told you this was the last stop in the west.'), E('And what\u2019s in them now?'), M('They\u2019re sleeping, El. That\u2019s all. They\u2019ve been waiting for a train so long they fell asleep. Don\u2019t wake them up. And don\u2019t look behind us, because that one isn\u2019t slowing down for anybody.')],
  rosenthaler: 'Look at the posters. That\u2019s soap. You can\u2019t buy that soap anymore.', tunnel: 'I counted the seats when I got on. Count them again.', weinmeister: 'Some of them have still got their tickets in their hands.',
  noname: [N('There\u2019s a light ahead, and it isn\u2019t like the others. It\u2019s warm. It\u2019s a station with no name on the wall. There\u2019s only the enamel plate, and it\u2019s blank.'), N('There\u2019s one person on the platform who isn\u2019t asleep. She\u2019s wearing your coat. She\u2019s waving both her arms, and her mouth is open, and there isn\u2019t any sound.'), N('The telephone rings.'), T('Hello? It\u2019s me. It\u2019s you. I\u2019m on the platform. Listen to me, don\u2019t hang up. You have to let me on, there\u2019s a train coming behind you, and it isn\u2019t going to stop.'), E('Who\u2019s driving this train, then, if you\u2019re out there?'), T('I don\u2019t know. I can see her. She\u2019s holding a telephone, and she\u2019s smiling at me.')],
  open: [N('You pull the other handle, and the doors sigh open, and she\u2019s in. She stands behind you, dripping, getting her breath.'), T('Thank you. Oh, thank you.'), N('She says it into your ear. She also says it in the telephone.')],
  shut: [N('You hang up. She runs alongside. She\u2019s fast. You know how fast she is. She gets one hand on the glass, right at the end of the platform, and then there isn\u2019t any more platform.'), M('I did that, too.'), N('There are five long clean marks on the window. They\u2019re on the inside.')],
  last: [N('Alexanderplatz. You keep it slow. You do everything right. The handle comes back by itself, very gently, as if somebody had put a hand over yours, and the train stops.'), N('You weren\u2019t ever supposed to stop. All the way down the platform, they breathe in.')],
  yard: [N('The doors are open. It\u2019s a long platform, with a low roof, and they\u2019re standing on it in rows, in yellow coats, with their eyes shut. They sway a little when they breathe. They all breathe together.'), L('Shh. Come down here, where I can see you. Mind their feet.'), L('You\u2019ve done so nicely. Most people shout.')],
  many: 'The ones in your car get down behind you, and shut their eyes, and find their places without bumping into anybody.', none: 'Nobody gets down but you. She holds the lamp up to the empty car, and she looks proud of you.',
  brother: [N('She lifts the lamp. He\u2019s in the second row. He\u2019s got the camera on his shoulder, and its little red light is on, and his eyes are shut. He looks about nine years old.'), E('Marcus.'), L('Not so loud. He was so tired. They\u2019re all only waiting till it\u2019s their train. It\u2019s a kindness, if you think about it.'), N('There\u2019s a space beside him. It\u2019s just as wide as you are.')],
});
export const ASKS = Object.freeze({ door: ['The telephone', 'Please, El. Are you going to open the doors?', ['Open the doors', 'Hang up']], yard: ['The woman with the lamp', 'So what will you do, dear? Quietly, now.', ['Say his name, out loud', 'Stand beside him', 'Stop the tape']] });
export const TITLES = Object.freeze(['The third tape', 'The ghost stations', 'Alexanderplatz']);
export const GOALS = Object.freeze({ room: 'Put the third tape in the machine', ride: 'Get to Alexanderplatz without waking anybody', yard: 'Go to the woman with the lamp' });
export const ENDINGS = Object.freeze({
  wake: { title: 'Good morning', text: 'You say it as loud as you can. It\u2019s the loudest thing that\u2019s happened down here in years. He opens his eyes, and they\u2019re his, and he says, El, what time is it? And then all down the platform, everybody else opens theirs. Nobody\u2019s angry. They\u2019ve only got somewhere to be. In the morning they\u2019re out on your street in their yellow coats, hundreds of them, going slowly from door to door, reading the names on the bells. You look for him until dark. He isn\u2019t with them.' },
  stand: { title: 'Standing room', text: 'It\u2019s easy. You shut your eyes, and somebody\u2019s shoulder is there, and you breathe when they breathe. You don\u2019t mind the waiting. After a while there\u2019s a train. It goes by very slowly, with all its lights on, and it doesn\u2019t stop. You open one eye, only a little. There\u2019s a woman in the front window, in a red coat, being so careful. You think, isn\u2019t that kind. She\u2019s trying not to wake us.' },
  hush: { title: 'Keep it down', text: 'You press the button softly. It\u2019s only afterward that you notice you pressed it softly. You go to bed on the sides of your feet. You let the telephone ring. It\u2019s four days before you say one word out loud, and it\u2019s only your own name, to find out whether it still works. It does. And in the next room, where there isn\u2019t anybody, somebody turns over in their sleep.' },
  sleepers: { title: 'All aboard', text: 'You press the button, and the picture goes, and the room is full. They\u2019re standing in rows between you and the door, with their eyes shut, swaying a little whenever a truck goes by. You can\u2019t get out without touching one. So you sit there. You breathe when they breathe. Along toward morning the phone rings, and before you know you\u2019re going to do it, you turn around to it and put a finger to your lips.' },
});
/** crowd: how many got on, her included. */
export const endingFor = (pick, crowd) => (pick === 0 ? 'wake' : pick === 1 ? 'stand' : crowd >= 3 ? 'sleepers' : 'hush');
export const TAPE = Object.freeze({ id: 3, name: 'The Quiet Car', place: 'Under Rosenthaler Straße, Berlin', darkness: 11, series: 'Ales Circle, a tape', blurb: 'The third tape out of the box. When Berlin was cut in two, there were stations the trains went through and never stopped at. You\u2019re driving one. There are people on the platforms, and they\u2019re asleep. Go slowly.', titles: TITLES, endings: ENDINGS });
/** Everything it says, and whose voice it is. The telephone is Elena's own voice; the woman with the lamp reads as WHISPER. */
const cast = { Elena: 'SIMONE', Marcus: 'MARCUS', 'The telephone': 'SIMONE', 'The woman with the lamp': 'WHISPER' }, HIS = ['rosenthaler', 'tunnel', 'weinmeister'], CALLED = ['soon', 'slow', 'near'];
export const LINES = Object.freeze([['', TAPE.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[HIS.includes(k) ? 'Marcus' : '', v]] : v)), ['', RULE], ...Object.entries(CALLS).map(([k, t]) => [CALLED.includes(k) ? 'Marcus' : '', t]), ...[...TAKEN, ...WOKE, ...BOARDED].map((t) => ['', t]), ...Object.values(ASKS).map(([w, t]) => [w, t]), ...Object.values(GOALS).map((t) => ['', t]), ...TITLES.map((t) => ['', t]), ...Object.values(ENDINGS).flatMap((e) => [['', e.title], ['', e.text]])].map(([w, t]) => [cast[w] ?? w, t]));
