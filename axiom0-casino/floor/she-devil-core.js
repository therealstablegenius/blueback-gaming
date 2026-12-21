/* SHE DEVIL — game #18, for 18th & Vine. The rules (no DOM, no three.js; tested in test-truth-ave.mjs).
 *  Delilah was the sweetest girl in Kansas City. Then she pulled the Kansas City shuffle: while you looked left,
 *  she went right with your car, your motorcycle, your truck, your boat and your TV. She's a paralegal, and a
 *  crooked one, so if her hex runs its course before you get everything back, she files the papers and your
 *  mansion is hers. You're married, and your wife can't know any of this. Your exes are out tonight. Your wife's
 *  two brothers want to kick your ass. KCPD wants a word. Run, drive, ride, boat and fly all over KCMO to break it.
 *  The haunting is a comedy curse (hex dolls, ghost lights, spirit fog), not anyone's real religion.
 *  AFK are Blueback test tokens.
 */
export const SHE = Object.freeze({ name: 'Delilah', title: 'SHE DEVIL', job: 'paralegal (crooked)' });
export const INLAWS = Object.freeze([{ id: 'cornell', name: 'Cornell', hp: 70 }, { id: 'lonnie', name: 'Lonnie', hp: 85 }]);

// Six missions, real places. mode: foot | car | bike | truck | boat | plane. squeeze shortens the real distance.
export const MISSIONS = Object.freeze([
  { id: 'keys', mode: 'foot', name: 'The Shuffle', item: 'CAR KEYS + THE CAR', squeeze: 0.9, brief: 'You wake up on a bench at 18th & Vine. Keys gone, car gone, phone at 4%. Delilah left a hex doll and a trail of ghost lights. Find the keys; the car is parked around the corner.',
    pts: [[39.0914, -94.5617, '18TH & VINE', 'The American Jazz Museum'], [39.0914, -94.5598, 'E 18TH ST', 'The Gem Theater'], [39.0908, -94.5580, 'E 18TH ST', 'Highland Ave'], [39.0896, -94.5585, 'HIGHLAND AVE', 'Down the alley'], [39.0890, -94.5605, 'E 19TH ST', '19th St'], [39.0892, -94.5620, 'VINE ST', 'Your car, 19th & Vine']],
    threats: [{ kind: 'ex', at: 0.3, name: 'Tasha (ex #1)' }, { kind: 'ex', at: 0.62, name: 'Monique (ex #3)' }, { kind: 'doll', at: 0.5 }] },
  { id: 'car', mode: 'car', name: 'Westport or Bust', item: 'THE MOTORCYCLE', squeeze: 0.35, brief: 'Car\u2019s back. Delilah parked your motorcycle in Westport and told everybody it\u2019s hers. Your wife is shopping at Crown Center, so duck when you pass her. Her brothers just heard.',
    pts: [[39.0892, -94.5620, 'VINE ST', '19th & Vine'], [39.0912, -94.5700, 'E 18TH ST', '18th & Troost'], [39.0906, -94.5790, 'E 18TH ST', '18th & Grand'], [39.0845, -94.5850, 'MAIN ST', 'Pershing · Crown Center'], [39.0712, -94.5860, 'MAIN ST', '31st & Main'], [39.0612, -94.5878, 'MAIN ST', '39th & Main'], [39.0533, -94.5925, 'WESTPORT RD', 'Westport']],
    threats: [{ kind: 'wife', at: 0.45 }, { kind: 'inlaws', at: 0.15 }, { kind: 'police', at: 0.7 }, { kind: 'ex', at: 0.88, name: 'Keisha (ex #2)' }, { kind: 'doll', at: 0.6 }] },
  { id: 'bike', mode: 'bike', name: 'Down to the Bottoms', item: 'THE TRUCK', squeeze: 0.35, brief: 'Bike\u2019s back. Your truck is in the West Bottoms with a FOR SALE sign on it in Delilah\u2019s handwriting. KCPD has your plate.',
    pts: [[39.0533, -94.5925, 'WESTPORT RD', 'Westport'], [39.0640, -94.5915, 'BROADWAY', 'Broadway north'], [39.0800, -94.5918, 'BROADWAY', 'Penn Valley Park'], [39.0905, -94.5925, 'BROADWAY', 'Crossroads'], [39.0985, -94.5990, 'W 12TH ST', 'The 12th St viaduct'], [39.0970, -94.6062, 'GENESSEE ST', 'The West Bottoms · Livestock Exchange']],
    threats: [{ kind: 'police', at: 0.25 }, { kind: 'police', at: 0.7 }, { kind: 'ex', at: 0.05, name: 'Brandi (ex #4)' }, { kind: 'doll', at: 0.55 }] },
  { id: 'truck', mode: 'truck', name: 'Riverfront', item: 'THE BOAT', squeeze: 0.35, brief: 'Truck\u2019s back, and the brothers found you. Your boat is at the Berkley Riverfront. Keep it between the lines.',
    pts: [[39.0970, -94.6062, 'GENESSEE ST', 'The West Bottoms'], [39.1040, -94.6030, 'GENESSEE ST', 'North through the Bottoms'], [39.1100, -94.5960, 'RIVERFRONT', 'Under the bridges'], [39.1125, -94.5860, 'RIVERFRONT RD', 'River Market'], [39.1168, -94.5770, 'BERKLEY RIVERFRONT', 'Berkley Riverfront Park']],
    threats: [{ kind: 'inlaws', at: 0.05 }, { kind: 'police', at: 0.55 }, { kind: 'doll', at: 0.4 }] },
  { id: 'boat', mode: 'boat', name: 'The Big Muddy', item: 'THE TV', squeeze: 0.4, brief: 'Boat\u2019s back. Your 85-inch TV is on her cousin\u2019s houseboat at Kaw Point, where the Kansas meets the Missouri. The river patrol is out.',
    pts: [[39.1172, -94.5770, 'MISSOURI RIVER', 'Berkley Riverfront'], [39.1186, -94.5880, 'MISSOURI RIVER', 'The Heart of America Bridge'], [39.1172, -94.5970, 'MISSOURI RIVER', 'The Broadway Bridge'], [39.1150, -94.6060, 'MISSOURI RIVER', 'The Kaw meets the Missouri'], [39.1166, -94.6104, 'KAW POINT', 'Kaw Point · the houseboat']],
    threats: [{ kind: 'police', at: 0.5 }, { kind: 'doll', at: 0.3 }, { kind: 'ex', at: 0.75, name: 'Crystal (ex #5, on a jet ski)' }] },
  { id: 'plane', mode: 'plane', name: 'Wheels Up', item: 'THE DEED', squeeze: 0.3, brief: 'You have everything but the house. She\u2019s at your mansion with the papers. Take off from the Downtown Airport, fly through the gold rings, land on the lawn before her hex hits 100.',
    pts: [[39.1240, -94.5925, 'DOWNTOWN AIRPORT', 'Charles B. Wheeler Downtown Airport'], [39.1100, -94.5850, 'OVER THE RIVER', 'The Missouri River'], [39.0990, -94.5830, 'OVER DOWNTOWN', 'Downtown · Power & Light'], [39.0820, -94.5860, 'OVER CROWN CENTER', 'Union Station'], [39.0600, -94.5900, 'OVER WESTPORT', 'Westport'], [39.0420, -94.5930, 'OVER THE PLAZA', 'The Plaza lights'], [39.0330, -94.6010, 'YOUR MANSION', 'Ward Parkway · your mansion']],
    threats: [{ kind: 'doll', at: 0.5 }] },
]);
export const MODE_SPEC = Object.freeze({
  foot: { top: 7.5, acc: 10, grip: 2.4, half: 6, label: 'ON FOOT' },
  car: { top: 56, acc: 10, grip: 1.15, half: 8.2, label: 'YOUR CAR' },
  bike: { top: 64, acc: 12, grip: 1.45, half: 8.2, label: 'YOUR MOTORCYCLE' },
  truck: { top: 46, acc: 7, grip: 0.9, half: 8.2, label: 'YOUR TRUCK' },
  boat: { top: 34, acc: 6, grip: 0.8, half: 42, label: 'YOUR BOAT' },
  plane: { top: 60, acc: 8, grip: 0.9, half: 60, label: 'YOUR PLANE' },
});

/* ---------------- her hex ---------------- */
// It climbs by itself, faster on later missions; every penalty adds to it; every item back breaks a piece of it.
export const HEX = Object.freeze({ base: 0.32, perMission: 0.06, itemBack: -28, wifeSeesYou: 22, exScene: 8, busted: 15, lostFight: 25, doll: 6 });
export function hexStep(hex, dt, mission) { return Math.min(100, hex + (HEX.base + HEX.perMission * mission) * dt); }
export function hexAdd(hex, what) { return Math.max(0, Math.min(100, hex + (HEX[what] || 0))); }
// Past 60 the curse starts messing with you: ghost lights, fog, and now and then the controls flip for a moment.
export function curseEffects(hex) { return { fog: hex > 30 ? (hex - 30) / 70 : 0, flip: hex > 60, wisps: hex > 15, laugh: hex > 80 }; }

/* ---------------- your wife, your exes, her brothers, KCPD ---------------- */
// Your wife sees you if you pass within WIFE_SEE m and aren't ducking (hold C) — or ducking above DUCK_SPEED.
export const WIFE_SEE = 26, DUCK_SPEED = 9;
export function wifeSees(dist, ducking, speed) { return dist < WIFE_SEE && (!ducking || speed > DUCK_SPEED); }
export const EX_SEE = 18;
export const EX_LINES = Object.freeze([
  "Oh, so you DO still have a car. Funny, you couldn't drive me to the airport.",
  "Is that the same cologne? Boy, I'd know that cologne in a hurricane.",
  "Tell your wife I said hi. Oh wait, you can't, can you?",
  "Look who's running from a woman again. Some things never change.",
  "You still owe me forty dollars and a Cheesecake Factory.",
  "Delilah? Girl got you too? Welcome to the club, we meet Thursdays.",
]);
export const WIFE_LINES = Object.freeze([
  "Baby? Is that you? Why are you on Main Street at one in the morning?",
  "I KNOW that's your car. Turn around RIGHT now.",
  "You said you were at Bible study.",
]);
export const INLAW_LINES = Object.freeze([
  "Cornell: There he go! Lonnie, get the truck!",
  "Lonnie: My sister cried for three days, man!",
  "Cornell: You can run, but you married into this family.",
  "Lonnie: We just want to talk. With our hands.",
]);
// What she says when things happen (she always has something to say)
export const DELILAH_SAYS = Object.freeze({
  start: [
    "Rise and shine, sugar. Your keys are somewhere on 18th Street. Probably.",
    "Westport, baby. Your little motorcycle misses you. I told everybody it's mine.",
    "The Bottoms. Grandma's shop is open tonight. That should worry you.",
    "Run along to the river. My cousins Cornell and Lonnie… oh wait, those are YOUR in-laws.",
    "The water's high tonight, sweetheart. Don't touch the grey.",
    "Last one. I'm on your porch with a pen. Hurry, or don't.",
  ],
  itemBack: ["Fine. Keep it. I've got the house in mind.", "Aww, you found it. Want a sticker?", "That's one. The house is worth more than all of it.", "You're cute when you're determined.", "Okay, okay. You're better at this than I wrote down."],
  doll: ["Ooh, that one had your face on it.", "Left is right now, baby.", "Every doll you hit, I get a little closer to your kitchen.", "Careful. She bites."],
  gem: ["Pretty, aren't they? Those were mine.", "Keep reading, sugar. You won't like the ending.", "The Vine remembers who picks up its gems."],
  wife: ["Ooh. She saw you. I didn't even have to do anything.", "Tell her I said hey, baby."],
  fight: ["Get him, Cornell! …I mean, go team.", "This is the best date I've been on all year."],
  hex: { 25: "A quarter of the way there, baby. I can smell the fresh paint.", 50: "Halfway. I'm picking out curtains.", 75: "Seventy-five. The notary's warming up the stamp.", 90: "Ninety. Say goodbye to the house, sugar." },
});
/** Her voice drops from sweet to something else as the hex climbs: pitch 1.35 at 0 → 0.35 at 100. */
export function delilahPitch(hex) { return Math.max(0.35, 1.35 - (hex / 100) * 1.0); }
export const DELILAH_LINES = Object.freeze([
  "Aww, look at you, running all over Kansas City for little old me.",
  "Sweetheart, I notarized it. It's legal now. Mostly.",
  "Left hand, right hand. You never did watch the right hand.",
  "I already picked out curtains for YOUR living room.",
  "Every doll you find, baby, I've got two more.",
  "Tick tock. The clerk's office opens at eight.",
]);
// The brothers chase in their pickup: they gain when you're slow, fall back when you're flying.
export function inlawSpeed(gap, yourSpeed) { return Math.max(10, Math.min(52, yourSpeed + (gap < -12 ? Math.min(12, -gap * 0.06) : -3))); }
// KCPD: over the limit near a patrol and you pick up stars; stars fade if you behave.
export const LIMIT = { foot: 99, car: 22.4, bike: 22.4, truck: 22.4, boat: 15.6, plane: 999 }; // 50 mph street, 35 mph no-wake
export function heatStep(stars, dt, speed, mode, nearPatrol) { if (nearPatrol && speed > LIMIT[mode] * 1.25) return Math.min(3, stars + dt * 0.9); return Math.max(0, stars - dt * 0.12); }

/* ---------------- the end ---------------- */
export function finalPay({ won, hex, fightsWon = 0, wifeCaught = 0 }) { if (!won) return 0; return 400 + Math.round((100 - hex) * 4) + fightsWon * 100 - wifeCaught * 50; }
export const ENDINGS = Object.freeze({
  win: 'You land on the lawn with everything back. The hex breaks, the dolls burn, and Delilah goes up in a puff of purple smoke still holding her notary stamp.',
  lose: 'The hex hits 100. By sunrise she\u2019s filed it, notarized it, and changed the locks. SHE DEVIL gets the mansion.',
});

/* ---------------- 18 gems on the Vine ---------------- */
// For the 18th game and 18th & Vine (and the Gem Theater): three gems on every mission, eighteen in all.
// Each one: +25 AFK and a little off her hex. All eighteen: +500 AFK.
export const GEMS_PER_MISSION = 3;
export const GEM_SPOTS = Object.freeze([0.22, 0.5, 0.8]);
export function gemPlaces(missionIndex) { return GEM_SPOTS.map((f, k) => ({ id: `${MISSIONS[missionIndex].id}-${k}`, at: f, side: ((missionIndex + k) % 3) - 1 })); }
export const GEM = Object.freeze({ afk: 25, hex: -4, allBonus: 500 });
export const TOTAL_GEMS = MISSIONS.length * GEMS_PER_MISSION;
