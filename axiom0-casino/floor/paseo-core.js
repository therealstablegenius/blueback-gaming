/* DATE NIGHT ON THE PASEO — the rules (no DOM, no three.js; tested in test-truth-ave.mjs).
 *  Pick her up at the Paseo fountain, cruise The Paseo south to The Landing (63rd & Troost), ride over to
 *  the Country Club Plaza, then up Main St to the Power & Light District. Howard is out tonight in his
 *  Trans Am. When he pulls up beside you he leans out and works his lines on your date; let him stay there
 *  and she starts listening. Catch him at a stop, or let him talk her all the way over, and it's a fight
 *  in the street: win and she stays, lose and she leaves with Howard.
 *  Tech N9ne's "The P.A.S.E.O." plays on the cruise (official upload, Tech N9ne - Topic).
 *  AFK are Blueback test tokens.
 */

// Real streets, real stops. Waypoints are [lat, lon]; road geometry between them is drawn from these.
import { AERO } from './aero-models.js';
export const LEGS = Object.freeze([
  { id: 'paseo', name: 'Cruise The Paseo to The Landing', dest: 'THE LANDING', destNote: '63rd & Troost', pts: [
    { at: [39.1013, -94.5660], street: 'THE PASEO', note: 'The Paseo fountain · 9th & Paseo' },
    { at: [39.0968, -94.5660], street: 'THE PASEO', note: '12th St' },
    { at: [39.0905, -94.5660], street: 'THE PASEO', note: '18th St · 18th & Vine is a block east' },
    { at: [39.0845, -94.5660], street: 'THE PASEO', note: '23rd St' },
    { at: [39.0790, -94.5658], street: 'THE PASEO', note: '27th St' },
    { at: [39.0715, -94.5657], street: 'THE PASEO', note: '31st St' },
    { at: [39.0645, -94.5655], street: 'THE PASEO', note: '35th St' },
    { at: [39.0570, -94.5652], street: 'THE PASEO', note: '39th St' },
    { at: [39.0495, -94.5650], street: 'THE PASEO', note: '43rd St' },
    { at: [39.0410, -94.5650], street: 'THE PASEO', note: 'Emanuel Cleaver II Blvd' },
    { at: [39.0345, -94.5648], street: 'THE PASEO', note: '51st St' },
    { at: [39.0272, -94.5640], street: 'THE PASEO', note: '55th St' },
    { at: [39.0200, -94.5636], street: 'THE PASEO', note: '59th St' },
    { at: [39.0136, -94.5632], street: 'E 63RD ST', note: '63rd & Paseo · go right' },
    { at: [39.0134, -94.5675], street: 'E 63RD ST', note: 'Westbound on 63rd' },
    { at: [39.0130, -94.5705], street: 'THE LANDING', note: 'The Landing · 63rd & Troost' },
  ] },
  { id: 'plaza', name: 'Ride to the Country Club Plaza', dest: 'COUNTRY CLUB PLAZA', destNote: 'Nichols Rd & Central', pts: [
    { at: [39.0130, -94.5705], street: 'TROOST AVE', note: 'Out of The Landing · north on Troost' },
    { at: [39.0205, -94.5718], street: 'TROOST AVE', note: '59th St' },
    { at: [39.0275, -94.5720], street: 'TROOST AVE', note: '55th St' },
    { at: [39.0345, -94.5721], street: 'TROOST AVE', note: '51st St · UMKC' },
    { at: [39.0395, -94.5722], street: 'EMANUEL CLEAVER II BLVD', note: 'Left on Cleaver II' },
    { at: [39.0400, -94.5790], street: 'EMANUEL CLEAVER II BLVD', note: 'Rockhill Rd' },
    { at: [39.0410, -94.5845], street: 'EMANUEL CLEAVER II BLVD', note: 'Oak St' },
    { at: [39.0425, -94.5875], street: 'J.C. NICHOLS PKWY', note: 'The J.C. Nichols fountain' },
    { at: [39.0412, -94.5915], street: 'COUNTRY CLUB PLAZA', note: 'The Plaza' },
  ] },
  { id: 'pnl', name: 'Night out at Power & Light', dest: 'POWER & LIGHT DISTRICT', destNote: '13th & Grand', pts: [
    { at: [39.0412, -94.5915], street: 'COUNTRY CLUB PLAZA', note: 'Leaving the Plaza' },
    { at: [39.0425, -94.5875], street: 'MAIN ST', note: 'North on Main' },
    { at: [39.0490, -94.5872], street: 'MAIN ST', note: '43rd St' },
    { at: [39.0565, -94.5868], street: 'MAIN ST', note: '39th St' },
    { at: [39.0640, -94.5865], street: 'MAIN ST', note: '35th St' },
    { at: [39.0712, -94.5860], street: 'MAIN ST', note: '31st St' },
    { at: [39.0778, -94.5855], street: 'MAIN ST', note: '27th St' },
    { at: [39.0845, -94.5850], street: 'MAIN ST', note: 'Pershing Rd · Union Station & Crown Center' },
    { at: [39.0900, -94.5845], street: 'MAIN ST', note: '20th St · Crossroads' },
    { at: [39.0945, -94.5840], street: 'MAIN ST', note: '16th St' },
    { at: [39.0980, -94.5826], street: 'POWER & LIGHT', note: 'Power & Light District · KC Live!' },
  ] },
]);

// lat/lon → metres east (x) and south (z) of the Paseo fountain, then squeezed so the run takes minutes, not half an hour
export const ANCHOR = [39.1013, -94.5660];
export const SQUEEZE = 0.3;
export function toWorld(lat, lon) {
  const k = 111320, x = (lon - ANCHOR[1]) * k * Math.cos(ANCHOR[0] * Math.PI / 180), z = -(lat - ANCHOR[0]) * k;
  return { x: x * SQUEEZE, z: z * SQUEEZE };
}
export function toLatLon(x, z) {
  const k = 111320; return [ANCHOR[0] - z / SQUEEZE / k, ANCHOR[1] + x / SQUEEZE / (k * Math.cos(ANCHOR[0] * Math.PI / 180))];
}
export function legLength(leg) { let L = 0; for (let i = 1; i < leg.pts.length; i++) { const a = toWorld(...leg.pts[i - 1].at), b = toWorld(...leg.pts[i].at); L += Math.hypot(b.x - a.x, b.z - a.z); } return L; }

/* ---------------- Howard ---------------- */
// What he says leaning out of the Trans Am. Smooth, corny, clean.
export const HOWARD_LINES = Object.freeze([
  "Evening, beautiful. Is this four-wheel situation really the best Kansas City could do for you tonight?",
  "I've been cruising The Paseo since '83. I know every light on this street, and none of 'em shine like you.",
  "Girl, he's taking you to The Landing? I'd take you to the Plaza and buy the fountain a drink.",
  "Two turntables, one Trans Am, and a seat in it that's been waiting all night for you.",
  "He drives like he's late for the bus. I drive like I'm early for forever.",
  "Burnt ends at Gates, the lights on the Plaza, sunrise on my hood. Just think about it.",
  "I'm not saying leave him. I'm saying I've got leather seats and better taste in music.",
  "Was that thunder? No, that was my heart when you rolled down the window.",
  "Master Black Belt, baby. I eliminate waste, and sitting in that car is wasting you.",
  "Tell him to keep his eyes on the road. Mine are busy.",
  "DJ Section8 has a song for every lady. Yours is still being written. Pull over and help me finish it.",
  "Your man's got a nice car. I've got a nice car AND a nice smile. Do the math.",
  "Every queen deserves a throne. Mine is gold, black, and doing sixty right beside you.",
  "I don't chase. I just happen to be going exactly where you're going, all night long.",
  "Power & Light's got nothing on the glow I'd give you, sweetheart.",
  "Somebody call KCPD. You just stole my whole night.",
]);
// What she says back: from "keep driving" to "…okay, that was smooth".
export const DATE_REPLIES = Object.freeze({
  cold: ["Keep driving.", "Is he serious right now?", "Ignore him. Please.", "Eyes on the road, babe. Not on him."],
  warm: ["Okay… that one was kind of funny.", "He's persistent, I'll give him that.", "Is that a '81 Trans Am?", "Hmm."],
  gone: ["I mean… he does have leather seats.", "Maybe just one ride?", "You gonna let him talk to me like that?"],
});
export function dateReply(swoon, rnd = Math.random()) { const set = swoon < 35 ? DATE_REPLIES.cold : swoon < 70 ? DATE_REPLIES.warm : DATE_REPLIES.gone; return set[Math.min(set.length - 1, Math.floor(rnd * set.length))]; }

// While Howard rides alongside (within ALONGSIDE m) he drops a line every LINE_GAP s and her swoon climbs.
// Out of range it cools off. At 100 he cuts you off and it's a fight.
export const ALONGSIDE = 9, LINE_GAP = 3.6, LINE_SWOON = 16, COOL_RATE = 3;
export function swoonStep(st, dt, gap, rnd = Math.random) {
  st.swoon = st.swoon || 0; st.lineT = st.lineT ?? 1.2; let line = null;
  if (Math.abs(gap) < ALONGSIDE) {
    st.lineT -= dt;
    if (st.lineT <= 0) { st.lineT = LINE_GAP; st.lineN = ((st.lineN ?? -1) + 1) % HOWARD_LINES.length; line = HOWARD_LINES[st.lineN]; st.swoon = Math.min(100, st.swoon + LINE_SWOON + Math.floor(rnd() * 6)); }
  } else { st.lineT = Math.min(st.lineT + dt, 1.5); st.swoon = Math.max(0, st.swoon - COOL_RATE * dt); }
  return { line, fight: st.swoon >= 100 };
}
// Howard's Trans Am: he hangs back, then reels you in. He can't hold you past ~95 mph for long, traffic slows him like it slows you.
export function howardSpeed(gap, yourSpeed, fightsWon) {
  if (gap > -14 && gap < 10) return Math.max(0, yourSpeed + Math.max(-5, Math.min(5, -gap * 0.7))); // beside you: he matches you
  const want = gap > 0 ? 0 : 1;               // gap = Howard s − your s (negative: he's behind)
  const chase = Math.min(1 + fightsWon * 0.12, 1.35);
  if (want) return Math.min(44 * chase, Math.max(14, yourSpeed + Math.min(14, -gap * 0.09) * chase));
  return Math.max(6, yourSpeed - 4);          // alongside or ahead: he eases off to stay beside you
}

/* ---------------- the fight ---------------- */
export const MOVES = Object.freeze({
  jab: { dmg: 7, wind: 0.12, recover: 0.22, reach: 1.55 },
  hook: { dmg: 17, wind: 0.42, recover: 0.38, reach: 1.35 },
});
export const HOWARD_MOVES = Object.freeze({
  jab: { dmg: 8, wind: 0.42, recover: 0.4, reach: 1.6 },
  haymaker: { dmg: 20, wind: 0.85, recover: 0.7, reach: 1.45 },
});
export const FIGHT_TAUNTS = Object.freeze([
  "You sure you want to do this in front of her?",
  "I don't even have to win. I just have to look good losing.",
  "She's watching, playboy.",
  "Careful, this suit costs more than your car note.",
  "I was boxing at the Paseo YMCA before you had a learner's permit.",
  "Hands up. Oh, you didn't know?",
]);
// Fight n (0, 1, 2 …) gets harder. Armor from the Truth Ave armory adds to your health; medkits heal once each.
export function fightSpec(n, save = {}) {
  const A = save.armory || {};
  return { howardHp: 100 + n * 30, howardAggro: Math.min(0.85, 0.42 + n * 0.12), yourHp: 100 + Math.min(60, Number(A.armor) || 0), medkits: Math.min(3, Number(A.medkits) || 0) };
}
// A hit lands if it's in reach; a block soaks 80%; a hook thrown into Howard's wind-up staggers him (counter).
export function resolveHit(move, dist, blocking, targetWinding = false) {
  if (dist > move.reach) return { hit: false, dmg: 0 };
  let dmg = move.dmg; if (blocking) dmg = Math.round(dmg * 0.2); const counter = !blocking && targetWinding && move === MOVES.hook; if (counter) dmg = Math.round(dmg * 1.5);
  return { hit: true, dmg, counter, blocked: !!blocking };
}

/* ---------------- the pay ---------------- */
// Finish at Power & Light with her still in the car: 300 AFK, +150 per fight won, +100 if Howard never got her past 50.
export function datePay({ finished, fightsWon = 0, peakSwoon = 0 }) {
  if (!finished) return 0;
  return 300 + 150 * fightsWon + (peakSwoon <= 50 ? 100 : 0);
}
export const STOP_SPEED = 2.2, STOP_RADIUS = 14, STOP_HOLD = 2.5; // park in the ring under 5 mph for 2.5 s

/* ---------------- the rides ---------------- */
// Your own garage (Prospect) plus a bike and a rig. top = m/s, acc = m/s², grip = how fast it turns.
export const RIDES = Object.freeze([
  { id: '280zx', name: "1983 Datsun 280ZX (turbo + nitrous)", kind: 'fastback', color: 0xb91c1c, top: 62, acc: 10.5, grip: 1.25 },
  { id: 'transam', name: '1981 Pontiac Trans Am', kind: 'coupe', color: 0x0b0b0e, trim: 0xd4a54a, top: 60, acc: 9.5, grip: 1.1 },
  { id: 'escalade', name: '2007 Cadillac Escalade ESV', kind: 'suv', color: 0x111827, top: 52, acc: 7.5, grip: 0.95 },
  { id: 'bike', name: 'Motorcycle (she rides on the back)', kind: 'bike', color: 0x1e3a8a, top: 66, acc: 12, grip: 1.45 },
  { id: 'semi', name: 'Tractor-trailer (the whole rig)', kind: 'semi', color: 0xe5e7eb, top: 40, acc: 4.2, grip: 0.7 },
  ...Object.values(AERO).map((a) => ({ id: a.id, name: `${a.name} (${a.note.toLowerCase()})`, kind: a.id === 'orbiter' ? 'coupe' : a.family === 'bike' ? 'bike' : 'suv', model: a.id, color: a.color, trim: a.trim, ...a.city })),
]);
export function rideById(id) { return RIDES.find((r) => r.id === id) || RIDES[0]; }
// Traffic on the route: cars, bikes, tractor-trailers and city buses (share of the mix)
export const TRAFFIC_MIX = Object.freeze([['car', 0.68], ['bike', 0.1], ['semi', 0.12], ['bus', 0.1]]);
export function trafficKind(rnd) { let a = 0; for (const [k, p] of TRAFFIC_MIX) { a += p; if (rnd < a) return k; } return 'car'; }

/* ---------------- Howard's mansion: one-on-one on his half court ---------------- */
// Lose the street fight and Howard takes her home. Beat him to 7 on the half court to get her back.
// Every game you lose, Howard and her welcome another baby; the nursery keeps them.
export const HOOPS = Object.freeze({ toWin: 7, arc: 6.2, rimZ: 1.2, rimY: 3.05 });
export function shotPoints(distToRim) { return distToRim >= HOOPS.arc ? 2 : 1; }
/** Make chance. dist to the rim (m), contest = defender distance (m), timing 0…1 (your release; Howard is always on time), howard = super skills. */
export function shotChance({ dist, contest = 9, timing = 1, howard = false }) {
  let p = dist < 2.2 ? 0.8 : dist < HOOPS.arc ? 0.56 - (dist - 2.2) * 0.03 : 0.4 - (dist - HOOPS.arc) * 0.05;
  if (howard) p += 0.2; else p *= 0.35 + 0.65 * Math.max(0, Math.min(1, timing));
  p *= contest >= 2.5 ? 1 : 0.45 + 0.55 * (contest / 2.5);
  return Math.max(0.03, Math.min(0.95, p));
}
/** Your release: the meter runs 0→1 in 0.9 s; the sweet spot is 0.78–0.86. */
export function releaseQuality(m) { const d = Math.abs(m - 0.82); return d <= 0.04 ? 1 : Math.max(0, 1 - (d - 0.04) / 0.22); }
export const HOWARD_SKILLS = Object.freeze({ speed: 1.25, react: 0.16, block: 0.3, steal: 0.12, crossoverBite: 0.45 });
export const BABY_NAMES = Object.freeze(['Paseo', 'Troost', 'Prospect', 'Brush', 'Vine', 'Swope', 'Loose', 'Linwood', 'Gates', 'Nichols', 'Plaza', 'Westport', 'Crown', 'Union', 'Penn', 'Valley']);
export function babyName(n) { return `${BABY_NAMES[(n - 1) % BABY_NAMES.length]}${n > BABY_NAMES.length ? ` ${Math.ceil(n / BABY_NAMES.length)}` : ''} Rice`; }
export const PANCAKE_LINES = Object.freeze([
  "Blueberry or chocolate chip? Don't answer, I'm making both.",
  "Real butter. Real syrup. Real man.",
  "Every Sunday at the mansion is pancake Sunday, baby.",
]);
export const HOOPS_LINES = Object.freeze([
  "You came all the way out here to lose twice?",
  "Check ball. And check your girl, she's cheering for me.",
  "I put this court in so I'd never have to leave the house to win.",
  "Too small. Too slow. Too late.",
  "That's game point, playboy.",
  "Count it. And count the babies.",
]);
