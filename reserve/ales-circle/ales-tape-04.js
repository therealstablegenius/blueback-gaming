/**
 * ALES CIRCLE, tape 4: THE BALLOON POST. The fourth tape out of the box. RESERVE: not released, not on the site.
 * Like every tape it has its own save, one vehicle with one rule that ordinary vehicles don't have, and it doesn't find Marcus: chapter one still
 * starts with him missing, and the eight chapters and two endings are not touched.
 *
 * Place: over Montmartre, Paris, from Place Saint-Pierre along Rue Tardieu, Rue Yvonne Le Tac and Rue des Abbesses, then up Rue Tholozé to Rue
 *   Lepic. Corners and block lengths: maps/streets/eu-paris.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The
 *   game flies the line straight over flat ground. The real streets turn, and they climb a hill. The houses are made up.
 *
 * History (true): In the siege of 1870 and 1871 the mail left Paris by balloon. The first mail balloon went up from Place Saint-Pierre, at the
 *   foot of Montmartre, on September 23, 1870. More than sixty went (the counts run from 65 to 67), with two and a half to three million letters.
 *   Most flew at night. Nobody could steer one. Several people tried to fly one back in, and nobody managed it. Throwing out ballast is how you
 *   went up in a hurry.
 *   https://www.sortiraparis.com/en/what-to-visit-in-paris/history-heritage/articles/261018-on-september-23-in-paris-the-first-french-aeropostale-flight-during-the-siege-of-paris
 *     (Place Saint-Pierre, the date, the number of letters)
 *   https://engines.egr.uh.edu/episode/1132 (66 balloons, most at night, no control, nobody got back in)
 *   https://www.smithsonianmag.com/air-space-magazine/youve-got-balloon-mail-145532947/ (67 balloons, three million letters, 128 days)
 *   https://postalmuseum.si.edu/exhibition/fad-to-fundamental-airmail-in-america-airmail-object-showcase-stamps-and-covers/balloon (ballast)
 * Fiction: this balloon, its line over the streets, everybody on the roofs, the balloons that are still up there, the sack, the mill as it looks
 *   here, the field and the postmistress. No real balloon, pilot or passenger is shown, and none of the people in it stands for one.
 *
 * New rule: THE BALLAST. Nobody can steer it. The wind has it, and it's always sinking. Throw something out and you go up; pull the cord and you
 *   come down. Too low, and somebody on the roofs gets a hand on the basket, and climbs in, and then it's heavier. Too high, and you fall
 *   asleep, and something's gone when you wake up. The sand runs out first. Then it's the letters. After that, it's you.
 *
 * Rules and words only, no drawing (the scenes are ales-tape-scene-04.js).
 */
const E = (t) => ['Elena', t], M = (t) => ['Marcus', t], N = (t) => ['', t], P = (t) => ['The postmistress', t];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The streets underneath, one after the other, from Place Saint-Pierre. Metres along the OpenStreetMap corners. */
export const STREETS = Object.freeze({ map: 'eu-paris', from: [2.344829, 48.884449], marks: Object.freeze({ 'PLACE SAINT-PIERRE': 0, 'RUE DE STEINKERQUE': 111.6, 'RUE DES TROIS FRÈRES': 253.9, 'RUE DES MARTYRS': 380.2, 'PLACE DES ABBESSES': 456.2, 'RUE RAVIGNAN': 599.3, 'RUE BURQ': 735.6, 'RUE THOLOZÉ': 803.4, 'RUE DURANTIN': 905.2, 'RUE LEPIC': 989.3 }) });
/** How high you can be, from each place on: under lo they can reach you, over hi you fall asleep. In metres over the street. */
export const BANDS = Object.freeze([{ at: 0, lo: 0, hi: 54 }, { at: 70, lo: 16, hi: 54 }, { at: 290, lo: 28, hi: 60, why: 'chimneys' }, { at: 440, lo: 16, hi: 54 }, { at: 560, lo: 14, hi: 36, why: 'cloud' }, { at: 730, lo: 16, hi: 54 }, { at: 868, lo: 34, hi: 64, why: 'mill' }].map(Object.freeze));
/** Metres a second along; how fast it sinks, and how much faster for everybody who got on; what one bag and one pull are worth, in metres. */
export const WIND = 4.2, LEAK = 0.46, EXTRA = 0.08, BAG = 12, CORD = 9, SAND = 12, SACKS = 5, WARN = 46;
export class Balloon {
  constructor() { Object.assign(this, { s: 0, h: 0, to: 30, t: 0, sand: SAND, sacks: SACKS, self: 0, hold: 0, cold: 0, riders: 0, climbed: 0, slept: 0, thrown: 0, set: true, was: 'ok', saw: 0 }); }
  get band() { let b = BANDS[0]; for (const q of BANDS) if (this.s >= q.at) b = q; return b; }
  get next() { return BANDS.find((q) => q.at > this.s) || null; }
  /** Throw something out: 'sand', then 'sack', and when there's nothing else, 'self'. */
  throw() { if (this.set) return ''; this.thrown++; this.to = Math.min(92, this.to + BAG); if (this.sand > 0) { this.sand--; return 'sand'; } if (this.sacks > 0) { this.sacks--; return 'sack'; } this.self++; return 'self'; }
  cord() { if (this.set) return ''; this.to = Math.max(2, this.to - CORD); return 'cord'; }
  /** Returns 'soon' | 'low' | 'high' | 'climb' | 'sleep' | ''. */
  step(dt) {
    if (this.set) return ''; this.t += dt; this.s += WIND * dt; this.to = clamp(this.to - (LEAK + this.riders * EXTRA) * dt, 2, 92); this.h += (this.to - this.h) * Math.min(1, dt * 0.42); const { lo, hi } = this.band; let e = '';
    const n = this.next; if (n?.why && n.at - this.s < WARN && this.saw !== n.at) { this.saw = n.at; e = 'soon'; }
    const now = this.h < lo ? 'low' : this.h > hi ? 'high' : 'ok'; if (now !== this.was) { this.was = now; if (now !== 'ok') e = now; }
    this.hold = clamp(this.hold + (now === 'low' ? 0.13 + (lo - this.h) * 0.008 : -0.3) * dt, 0, 1); this.cold = clamp(this.cold + (now === 'high' ? 0.12 + (this.h - hi) * 0.006 : -0.3) * dt, 0, 1);
    if (this.hold >= 1) { this.hold = 0; this.climbed++; this.riders++; this.to = Math.max(this.to, lo + 9); return 'climb'; } if (this.cold >= 1) { this.cold = 0; this.slept++; this.to = Math.min(this.to, (lo + hi) / 2); return 'sleep'; } return e;
  }
}
/** When somebody's got a hand on the basket, and then a leg. */
export const CLIMBED = Object.freeze(['There\u2019s a hand on the edge of the basket. Then there\u2019s an elbow. He climbs in, and he wipes his feet, and he stands behind you.', 'Another one\u2019s in. She\u2019s soaking wet. She looks over the side, and she says, oh, isn\u2019t it small.', 'You feel the floor tip. You don\u2019t turn around. There\u2019s breathing on both sides of your neck now.', 'They don\u2019t even have to reach anymore. The ones in here are holding their hands down to help the others up.']);
/** What's gone when you wake up. */
export const SLEPT = Object.freeze(['You\u2019re not cold anymore. That\u2019s nice. Then you open your eyes, and your left glove is gone, and somebody has folded your hand shut around a stamp.', 'You wake up standing. There\u2019s frost on your lashes. You had a middle name.', 'It\u2019s so quiet, you can hear the others up here, talking low, basket to basket. They stop when you open your eyes.', 'You wake up, and you\u2019re leaning out over the side with your arms open. You can\u2019t think how long you\u2019ve been doing that.']);
/** The letters, going over the side. */
export const SACKED = Object.freeze(['That was the last of the sand. You drag a mail sack to the edge and push. It opens on the way down, and all the letters turn over, white, like something waking up.', 'One of them blows back and sticks to your sleeve. Dear El, it says. It\u2019s your mother\u2019s writing. Then it\u2019s gone.', 'Down in the street they\u2019re picking them up. They\u2019re reading them out loud. They\u2019re all from people you know.', 'That one was heavy. That one had somebody\u2019s shoes in it.', 'That\u2019s the last sack. There\u2019s nothing left in the basket but you.']);
/** And then there's only you. */
export const SELF = Object.freeze(['You\u2019ve got nothing left to throw. So you think of the kitchen in the old house, the yellow curtains, and you let go of it. The basket goes up.', 'You let go of the summer you were nine. It must have weighed a lot.', 'You let go of the way he laughs. You hear it land.', 'You let go of something. You had it right here. It\u2019s surprising how high that takes you.', 'There\u2019s a woman in the basket. She\u2019s throwing things out. You wish her well.']);
export const CALLS = Object.freeze({ chimneys: 'Tall chimneys coming, El. Get up over them. Throw something out!', cloud: 'There\u2019s a yellow cloud up ahead, hanging low. Don\u2019t go in it. Pull the cord, and get down under it.', mill: 'That\u2019s the windmill. It\u2019s turning. Get up as high as the sails!', low: 'You\u2019re too low. They can reach the basket.', high: 'You\u2019re too high. Don\u2019t go to sleep. El, don\u2019t go to sleep.' });
export const RULE = 'It\u2019s always sinking. Throw out a bag to go up. Pull the cord to come down. Stay over the roofs, and stay under the cold. And don\u2019t throw out more than you have to.';
export const TAKE = 'take the fourth tape';
export const WORDS = Object.freeze({
  room: [N('There\u2019s a fourth tape, and it\u2019s light. It hardly weighs anything. You have to look down to be sure you\u2019re holding it.'), E('Paris. And it says, Don\u2019t let go of anything. He\u2019s underlined anything.'), N('The papers on the desk lift up at the corners, all together, and lie down again. The window\u2019s shut.')],
  play: [N('It\u2019s wind. That\u2019s all, for a long time. Then something creaks, like a chair with somebody in it, and you see roofs. You\u2019re looking down at them.'), M('El. I did this one wrong. I kept throwing things out. You always think it\u2019s only one more.'), N('The floor of the editing room tips, and it\u2019s made of wicker.')],
  basket: [N('You\u2019re in a basket. It comes up to your ribs. There are twelve bags of sand hung around the outside, and five sacks of mail on the floor, and over your head there\u2019s something enormous, breathing.'), M('In eighteen seventy this city was shut up tight, with an army all the way around it. Nothing got in and nothing got out. So they sent the mail by balloon. The first one went up from right down there, Place Saint-Pierre. There were more than sixty, by the end, and a couple of million letters. They mostly went at night.'), E('Who steered?'), M('Nobody. You can\u2019t. The wind takes you, and all you get to say is up or down. A few of them tried to fly back in to Paris. Nobody ever did.'), E('Marcus, there are people on the roofs.'), M('Yeah. They\u2019ve been waiting on the mail a long time, El. They don\u2019t want the letters. They want to go where the letters go.')],
  steinkerque: 'Everybody down there\u2019s looking up. Look how they\u2019ve all got their arms out.', freres: 'See those lights way up over us? Those are balloons. Those are the ones that never came down.', ravignan: 'I counted the bags twice. I still came up one short. Then I remembered what I\u2019d thrown.',
  sack: [N('Place des Abbesses goes by underneath, with one lamp lit. The wind drops. In the quiet, something in the mail turns over.'), N('It\u2019s the sack by your foot. It isn\u2019t like the rest. The tag on it has only got one name, and it\u2019s Elena, and the ink\u2019s still wet. Something in there is folded up very small, and it\u2019s trying to sit up.'), M('That\u2019s addressed to you. It\u2019s heavy, El. That one\u2019s really heavy.')],
  opened: [N('You pull the string. It\u2019s only paper, sheet after sheet, and every sheet says the same thing. Wait for me. Then there\u2019s a sheet that\u2019s got fingers.'), N('She climbs out, and she smooths herself flat with both hands. She\u2019s your size. She\u2019s been creased down the middle of the face. She takes the corner of the basket behind you, and she waits.')],
  dropped: [N('You put your shoulder to it, and it goes over. It doesn\u2019t make a sound for a very long time.'), N('Then somebody down in the square starts to read it out. She reads nicely. She\u2019s got your voice, and she does the part where you say you\u2019re sorry.')],
  mill: [N('The windmill comes up out of the dark with its arms going around. There isn\u2019t any wind now. There\u2019s only the mill, pulling, the way you\u2019d pull a thread.'), N('One long wooden arm comes up under the basket, very gently, and lifts you off the sky, and puts you down on the other side.')],
  field: [N('It\u2019s a field. It\u2019s white all over. You think it\u2019s snow, and then it breathes, and you see that it\u2019s balloons, dozens of them, lying down on their sides with nobody in them.'), N('There\u2019s a table with a lantern on it, and a woman in a yellow coat behind it, putting letters into pigeonholes. She doesn\u2019t look up. There\u2019s a rope tied to the table leg. It goes straight up into the dark, and it\u2019s tight.'), P('One moment, dear. Is it going, or is it staying?')],
  many: 'She counts the ones who got down behind you. She writes a number on each of them, in pencil, and she sends them to stand by the scale.', none: 'She looks behind you, and there isn\u2019t anybody there. You came in light, she says. Good for you.',
  brother: [N('She tips the lantern back. A long way up, at the other end of the rope, there\u2019s a basket. There\u2019s a little red light in it, and somebody leaning over, looking down through a camera.'), E('Marcus! Down here!'), P('He can\u2019t hear you. He threw that out over the river. He threw out his keys, and his birthday, and the name of the street. He was so afraid of the ones on the roofs. Now there\u2019s nothing left in him to come down with.'), P('That knot\u2019s been slipping since Tuesday. I don\u2019t like to touch it. I only do the mail.')],
});
export const ASKS = Object.freeze({ sack: ['Marcus', 'It\u2019s got your name on it, El. What are you going to do?', ['Open it', 'Push it over the side']], rope: ['The postmistress', 'So, dear. Is it going, or is it staying?', ['Pull him down', 'Untie the rope', 'Stop the tape']] });
export const TITLES = Object.freeze(['The fourth tape', 'The night flight', 'The field']);
export const GOALS = Object.freeze({ room: 'Put the fourth tape in the machine', fly: 'Get to the windmill, not too low and not too high', field: 'Go to the woman at the table' });
export const ENDINGS = Object.freeze({
  hauled: { title: 'Never let go', text: 'You pull. It takes all night. It comes down a foot at a time, and you never once let go. At daybreak the basket bumps the grass. The camera\u2019s in it, tied to the rail, still running, and pointed at the sky. There\u2019s nobody holding it. There\u2019s a letter, and you know the handwriting. El, it says, don\u2019t pull. It\u2019s a counterweight. You read it twice. Then you look down to see where you dropped the rope, and the grass is a long way off.' },
  untied: { title: 'No return address', text: 'The knot comes apart as if it had only been waiting to be asked. The little red light goes up, and up, and then it\u2019s one of the stars, and then you\u2019re not sure which one. You go home. Every morning now there\u2019s a letter on the mat, and it\u2019s wet, and it\u2019s cold as a window. It only ever says one thing. I can see your house from here. And every morning the writing\u2019s a little bigger.' },
  posted: { title: 'Heavy things', text: 'You press the button. That\u2019s all. But you go around the house afterward, and you put things in your pockets. The iron. The good scissors. You sleep with the dictionary on your chest. You\u2019re fine as long as you don\u2019t forget. Then one night you wake up warm, with your nose against something flat and white, and it takes you a minute. It\u2019s the ceiling. Down there, in the bed, the covers are still tucked in around somebody.' },
  overweight: { title: 'Too many aboard', text: 'You press the button, and the picture goes, and the floor\u2019s still tipping. They\u2019re all in the room with you. They came up with you, and they\u2019re holding on to the desk, and the shelves, and your sleeves. Nobody\u2019s rude about it. But the house is sinking. You can see it in the window, the street coming up past the glass a brick at a time. One of them clears his throat. He says something has to go. And then they all look at you, very kindly, to see if you\u2019ll offer.' },
});
/** crowd: how many got on, the one from the sack included. */
export const endingFor = (pick, crowd) => (pick === 0 ? 'hauled' : pick === 1 ? 'untied' : crowd >= 3 ? 'overweight' : 'posted');
export const TAPE = Object.freeze({ id: 4, name: 'The Balloon Post', place: 'Over the Rue des Abbesses, Paris', darkness: 12, series: 'Ales Circle, a tape', blurb: 'The fourth tape out of the box. When Paris was under siege, the mail went out by balloon, at night, and nobody could steer. You\u2019re in the basket. There are people on the roofs with their arms up. You can stay out of their reach, as long as you\u2019ve still got something to throw away.', titles: TITLES, endings: ENDINGS });
/** Everything it says, and whose voice it is. */
const cast = { Elena: 'SIMONE', Marcus: 'MARCUS', 'The postmistress': 'GRANNY' }, HIS = ['steinkerque', 'freres', 'ravignan'];
export const LINES = Object.freeze([['', TAPE.blurb], ...Object.entries(WORDS).flatMap(([k, v]) => (typeof v === 'string' ? [[HIS.includes(k) ? 'Marcus' : '', v]] : v)), ['', RULE], ...Object.values(CALLS).map((t) => ['Marcus', t]), ...[...CLIMBED, ...SLEPT, ...SACKED, ...SELF].map((t) => ['', t]), ...Object.values(ASKS).map(([w, t]) => [w, t]), ...Object.values(GOALS).map((t) => ['', t]), ...TITLES.map((t) => ['', t]), ...Object.values(ENDINGS).flatMap((e) => [['', e.title], ['', e.text]])].map(([w, t]) => [cast[w] ?? w, t]));
