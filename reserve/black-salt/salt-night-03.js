/**
 * BLACK SALT, night 3: NO WIND. A night of the drive, between parts one and two of the trilogy. RESERVE: not released, not on the site.
 * It has its own save. It ends no story: Ray still owes, Cody is still in the other seat, and the trilogy's debt and endings are not touched.
 *
 * Place: Gravois Avenue, St. Louis, from Meramec Street southwest to Morganford Road, and the windmill that stands at that corner. Corners and
 *   block lengths: maps/streets/stl-bevo.json, (c) OpenStreetMap contributors (ODbL 1.0); the page shows that credit. The game draws the
 *   street straight, stands the mill at the end of it, and draws the mill its own way. The houses and stores are made up.
 *
 * History (true): Bevo Mill, a Dutch-style windmill at Gravois and Morganford, opened in 1917. The brewing family that built it saw the
 *   crossroads as the halfway point between their brewery in Soulard and their estate. It is a City Landmark. (Read 25 Dec 2026.)
 *   https://www.stlouis-mo.gov/live-work/community/neighborhoods/bevo-mill/bevo-mill-overview.cfm (the crossroads, the halfway point)
 *   https://www.stlouis-mo.gov/government/departments/planning/cultural-resources/city-landmarks/Bevo-Mill.cfm (4749 Gravois, landmark 1971)
 *   https://en.wikipedia.org/wiki/Bevo_Mill,_St._Louis (1917)
 * Fiction: what turns the sails, the miller, everybody in the lot, and both voices. They stand for nobody who ever lived or worked there. The
 *   thing in these games is invented. It isn't Vodou, or anybody's faith.
 *
 * New rule: THE BREATH. At four corners two voices speak at once, one from the other seat and one from behind, and both are Cody's. It is
 *   bitter cold, and only somebody alive fogs a window. Check his window, check the mirror, and answer the one with breath. Once a night, at
 *   least, neither has any, and the only right answer is to say nothing. Answer wrong and it learns him a little better, and the sails speed up.
 *
 * Rules and words only, no drawing (the scenes are salt-scene-03.js).
 */
const R = (t) => ['Ray', t], C = (t) => ['Cody', t], N = (t) => ['', t], P = (t) => ['The passenger', t], K = (t) => ['The miller', t];
/** Gravois Avenue, looking southwest from Meramec Street. Metres from corner to corner on OpenStreetMap. */
export const GRAVOIS = Object.freeze({ way: 'Gravois Avenue', map: 'stl-bevo', from: [-90.25837, 38.588267], marks: Object.freeze({ 'MERAMEC ST': 0, 'BINGHAM AVE': 178.4, 'OSCEOLA ST': 290, 'BEETHOVEN AVE': 384.3, 'TAFT AVE': 485.4, 'ELLENWOOD AVE': 593.7, 'NEOSHO ST': 692.6, 'ITASKA ST': 884.5, 'DELOR ST': 1055.6, 'MORGANFORD RD': 1106.9 }) });
/** Where they speak. */
export const CORNERS = Object.freeze(['BINGHAM AVE', 'BEETHOVEN AVE', 'ELLENWOOD AVE', 'ITASKA ST']);
export const ANSWERS = Object.freeze(['The one in the seat', 'The one behind you', 'Don\u2019t say a word']), WHERE = Object.freeze(['seat', 'back', 'none']);
/** Which one is breathing. kept: how often he got it right. taken: how often it learned something. */
export class Breath {
  constructor(rng = Math.random) { const a = ['seat', 'back', 'none', rng() < 0.5 ? 'seat' : 'back']; for (let i = 3; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } this.order = a; this.at = -1; this.kept = 0; this.taken = 0; this.alone = 0; }
  /** The next corner: whose breath is on the glass. */
  corner() { this.at++; return (this.where = this.order[this.at]); }
  answer(k) { const w = this.where; if (k === w) { this.kept++; return k === 'none' ? 'still' : 'heard'; } if (k === 'none') { this.alone++; return 'left'; } this.taken++; return 'fed'; }
}
/** At the end: is it still him in the seat? He is if Ray kept track of him, or gave up breath of his own for him. */
export const cody = (b, tower) => (tower === 'breathe' || (b.kept >= 3 && tower !== 'sail') ? 'seat' : 'back');
export const GLASS = Object.freeze({ seat: ['The window by the other seat is clear. You can see right through it.', 'There\u2019s fog on the window by the other seat. It comes, and it goes.'], back: ['In the mirror, the back window\u2019s clear.', 'In the mirror, the back window\u2019s fogging over. It clears, and it fogs over again.'] });
/** What they say, at each corner: from the seat, and from behind. */
export const PAIRS = Object.freeze([
  ['Ray? It\u2019s cold in here. You want my coat?', 'Ray. Don\u2019t turn around. I\u2019m back here. I\u2019ve been back here since the light.'],
  ['You remember that dog that used to come around the RV? What did we call him?', 'You remember that dog? You told me he ran off. You told me so nice.'],
  ['I\u2019m so tired. Talk to me, Ray, so I don\u2019t go to sleep.', 'I\u2019m not tired anymore. Ask me how come I\u2019m not tired.'],
  ['Say my name. Just so I know it\u2019s still me you\u2019re talking to.', 'Say my name, Ray. I\u2019ve nearly got it. I only need to hear it once more.'],
]);
export const SAID = Object.freeze({
  heard: ['He lets go of a long breath, and you can see it. You\u2019ve never been so glad to see anything.', 'Yeah, he says. Okay. Good. And the glass fogs over, and clears, and fogs over.'],
  still: ['You don\u2019t say a word. They both wait. Then they both laugh, at exactly the same time, and they both quit.'],
  fed: ['You answer it. It says it back to you, just the way you said it, only a little better. The sails pick up.', 'Wrong one. You hear him breathe in. You don\u2019t hear him breathe out. The sails pick up.'],
  left: ['You keep quiet. But one of them was him. He says your name one more time, smaller, and then he quits asking.'],
});
export const RULE = 'Two of them are talking, and they both sound like Cody. It\u2019s bitter cold, and only somebody alive can fog a window. Check the glass by his seat. Check the mirror. Answer the one with breath. If neither one has any, don\u2019t say a word.';
export const WORDS = Object.freeze({
  open: [N('Gravois Avenue, on the south side of St. Louis. It\u2019s twenty to five in the morning, and so cold the streetlights have rings on them. You can see your breath.'), C('There\u2019s a windmill up here. A real one, Dutch, right in the middle of the city. Some brewery people put it up in nineteen seventeen.'), R('What for?'), C('They had the brewery at one end of the road, and the big house at the other. They figured this corner was halfway.'), N('You can see it already, all the way down at the end. The sails are turning. You put your hand out the window. There isn\u2019t any wind.'), R('So what\u2019s turning it?'), P('Breathe out, Ray.')],
  stop: 'The RV slows down by itself. Somebody says something to you, and somebody else says something right on top of it. It\u2019s the same voice.', hint: 'Check his window. Check the mirror. Then answer', which: 'Which one do you answer?',
  after: [N('Gravois and Morganford. The mill\u2019s on the corner with every window lit. The sails come around, and they come around, and they don\u2019t make a sound.')],
  mill: [N('The lot\u2019s full of people. They\u2019re standing with their heads tipped back and their mouths open, like kids catching snow. It\u2019s cold enough to hurt. There\u2019s nothing coming out of any of them.'), K('Evening! Kitchen\u2019s closed. The mill\u2019s open, though. The mill\u2019s always open.'), R('There\u2019s no wind.'), K('No, sir, there isn\u2019t. We quit waiting on wind. Everybody\u2019s got a little in them. They come up here, and they let it out, and around she goes.'), R('And then what?'), K('And then they\u2019re done! You never saw people so quiet.'), K('Your friend\u2019s been leaving his all down the road. He\u2019s been real generous. You can do one thing here, mister. Then you two drive safe.')],
  sail: [N('It comes down slowly, and you catch the end of it in both hands. It lifts you right up on your toes. Then it stops. All over the lot, every one of them shuts their mouth.'), N('Then somebody up inside the mill speaks to you, very politely, in Cody\u2019s voice. It says, let go, Ray, I\u2019m in the middle of something. And your hands open. You didn\u2019t decide to.')],
  breathe: [N('There\u2019s a little iron door in the stone, about as big as a mailbox. You put your mouth to it, and you give it everything you\u2019ve got, clear down to the bottom. It\u2019s warm in there. It\u2019s damp.'), N('Something on the other side breathes in. When you can stand up straight again, Cody\u2019s got his hand flat on his window, across the lot, and there\u2019s fog all the way around it.'), K('Well, now, that\u2019s handsome. That\u2019ll hold her for a month.')],
  salt: [N('There\u2019s a millstone lying by the door. You pour the salt down the hole in the middle of it. The sails slow down. They stop, with one of them pointing straight up.'), N('And everybody in the lot breathes out, all at once. It goes up white past the lights, and it keeps on going up.'), K('Now, who\u2019s going to start that again?'), N('He\u2019s still smiling. But he\u2019s looking at his own hand, held up in front of his mouth, and he\u2019s waiting.')],
  dry: 'The packet\u2019s empty. He holds out his hand for the paper anyway.',
  seat: [N('Back in the RV. The heater\u2019s on. You\u2019ve got the road, and the white line, and somebody humming.'), C('You did good, Ray. You can quit listening so hard.'), N('He says it from the seat. He says it from behind you, too. That one\u2019s only half a second late.')],
  flour: [N('There\u2019s flour on the dash, very fine, and somebody\u2019s written half your name in it.')], shallow: [N('You can\u2019t seem to get to the bottom of a breath. It goes down so far, and then there\u2019s a little door.')], window: [N('You look back once. The sails are still. There\u2019s a light in the top window, and somebody up there is blowing on the glass, to see if it works.')],
  sure: [P('You\u2019ve got good ears. I\u2019ll have to be quieter.')], fixed: [P('I\u2019ve nearly got him right. It\u2019s only the laugh I can\u2019t do. You don\u2019t give him much to laugh at.')],
  last: 'Check the glass one more time. Then answer', ask: 'They both say good night. Which one do you say it back to?',
});
export const CHOICES = Object.freeze(['Say it to the seat', 'Say it over your shoulder', 'Hold your breath']);
export const TITLES = Object.freeze(['Gravois Avenue', 'The mill', 'Good night']);
export const ENDINGS = Object.freeze({
  fog: { title: 'A house, with smoke', text: 'You say it to the seat. His window fogs up, and he puts one finger in it and draws a house, with the smoke coming out. It\u2019s still there when the sun gets to it. You drive two states without the defroster on.' },
  shoulder: { title: 'Over your shoulder', text: 'You say it over your shoulder, and somebody back there lets go of a breath like he\u2019s been holding it for miles. You talk all night, the two of you. You never once look at who\u2019s in the other seat. It\u2019s very good about it. It only leans over, now and then, to hear better.' },
  halfway: { title: 'Halfway', text: 'You say it to the wrong one. It\u2019s so pleased. It says good night, and good morning, and drive safe, all the things it\u2019s been saving up. By daylight it can do the laugh. You keep listening for the other one. You keep thinking he\u2019ll say something.' },
  held: { title: 'Hold it', text: 'You hold it. You\u2019re good at it. You hold it past the city limits, and over the river, and past the place where it ought to have started to hurt. When the sun comes up it\u2019s four below, and you lean over and blow on the windshield, just to see. Nothing. You can see right through it.' },
});
export const endingFor = (k, b, tower) => (k === 2 ? 'held' : ['seat', 'back'][k] !== cody(b, tower) ? 'halfway' : k === 0 ? 'fog' : 'shoulder');
export const NIGHT = Object.freeze({ id: 3, name: 'No Wind', place: 'Gravois Avenue, Bevo Mill', darkness: 6, series: 'Black Salt, a night of the drive', blurb: 'There\u2019s a Dutch windmill on the south side of St. Louis. It\u2019s the coldest night of the year, there isn\u2019t any wind, and the sails are turning. And there are two people in the RV with Cody\u2019s voice.', skill: 'Both of them sound like Cody, so answer the one who fogs the glass', titles: TITLES, endings: ENDINGS });
const cast = { 'The passenger': 'IT', 'The miller': 'LONNIE' };
export const LINES = Object.freeze([['', NIGHT.blurb], ...Object.values(WORDS).flatMap((v) => (typeof v === 'string' ? [['', v]] : v)), ['', RULE], ...Object.values(GLASS).flat().map((t) => ['', t]), ...PAIRS.flat().map((t) => ['Cody', t]), ...Object.values(SAID).flat().map((t) => ['', t]), ...Object.values(ENDINGS).map((e) => ['', e.text])].map(([who, t]) => [cast[who] ?? who, t]));
