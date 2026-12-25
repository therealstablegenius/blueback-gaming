/**
 * THE THINGS WE KEEP: the thirteen houses, laid out room by room from Howard's tales (keep-book.js).
 * Every room, danger and person here comes from what his tale says happens in that house; the words the narrator reads
 * along the way are his sentences, in order. Each house is worse than the one before it ("And worse.").
 * Rooms run left to right. Pixels: 540-high view, 40 px to the metre.
 */
import { TALES, FINALE } from './keep-book.js';

/** His sentences, in order, for the narrator to read as Chestnut walks the house. */
export const sentences = (n) => {
  const text = (n === 13 ? [FINALE.body] : TALES[n - 1].body).join(' '), out = [];
  // a full stop after "St.", an initial ("C."), or inside "a.m." is not the end of his sentence
  for (const m of text.matchAll(/[^.!?]+[.!?]+['"’”]?/g)) {
    const prev = out[out.length - 1], piece = m[0].trim(); if (!piece) continue;
    if (prev && (/(?:^|\s)(?:St|Mr|Mrs|Dr|[A-Za-z])\.$/.test(prev.text) || /^[a-z]/.test(piece))) { prev.text = text.slice(prev.at, m.index + m[0].length).trim(); } else out.push({ at: m.index, text: piece });
  }
  return out.map((o) => o.text);
};
/** Where each of his sentences happens: the room it describes, and what the house does when it's read.
 *  s = the thing stirs (it hears you; Attention jumps), c = a chill (what he sees costs Nerve), f = the lights fail a moment. */
export const STORY = {
  1: '0 0 1 2s 2c 2s 3', 2: '0 1 2c 3s 3 3s', 3: '0 0 1 2s 3 3c 3s', 4: '0 1 1f 1s 2 2 2c 3s 3c', 5: '0 1 2 2c 2 2 3s',
  6: '0 0 1 2f 2 2c 2 3 3s 3c', 7: '0 0 1 1c 2 2s 2 3f 3c', 8: '0 1 1 2 2 2 2c 2 3 3c 3 3s', 9: '0 1 1s 2c 2 2c 3 3 3s',
  10: '0 1 1 2s 2 2 3 3c 3', 11: '0 0 1 1 1 2s 2 2c 3 3s', 12: '0 1 1 1 1c 2 2 3 3c 3s', 13: '0 0f 1 1 1 2 2s 3c',
};

/* A room: name, width, wall and floor looks, and what is in it.
   stains: [label, seconds of work, in the thing's reach?, nerve it costs to start]. truth: what he documents here.
   sight: [what he sees, nerve]. plats: [fraction along, height, width, look]. gap: [fraction, width] rotted floor.
   foes: [kind, count, speed]. drops: how many things fall. hot: nerve per second standing here. props: what the 3D set puts here. people: who moves here. */
const HOUSES = {
  1: { thing: { kind: 'serpent', rooms: [2, 2], v: 70, dash: 430, bite: 18, sense: 420 }, base: 6, loud: 6, light: 150, rooms: [
    { name: 'Front room', w: 520, wall: 'paper_rose', floor: 'boards', props: ['sofa', 'lamp', 'door'], people: [['crew', 'animalcontrol', 'carry-out']], stains: [['Mop the tracked floor, bucket by bucket', 5, 0, 0]] },
    { name: 'The kitchen', w: 640, wall: 'tile_cream', floor: 'linoleum', props: ['stove', 'fridge', 'table', 'pots'], plats: [[0.55, 58, 120, 'counter']], truth: "Big Mama fed half the block from this kitchen", stains: [['Wipe the spatter off the back wall', 6, 0, 3], ['Bag what the boa left of the rats — respectfully', 5, 0, 5]] },
    { name: 'The back room', w: 760, wall: 'paper_dark', floor: 'boards', props: ['closet', 'heatlamp', 'chair', 'skin-curtain'], people: [['ghost', 'bigmama', 'fight-door']], truth: 'The heat lamp still burning in the converted closet', sight: ['The replay: Big Mama fights for the door', 12], stains: [['Scrub the blood pool under her chair', 7, 1, 6], ['Clean her chair — under the coil', 5, 1, 8]] },
    { name: 'The closet door', w: 420, wall: 'paper_dark', floor: 'boards', props: ['skin-curtain', 'door'], truth: 'The shed skin hanging on the door like a curtain', climax: true },
  ] },
  2: { thing: { kind: 'spider', rooms: [2, 3], v: 90, dash: 470, bite: 18, sense: 420 }, base: 8, loud: 6.5, light: 145, rooms: [
    { name: 'The duplex, condemned', w: 520, wall: 'paper_water', floor: 'boards_wet', props: ['tape', 'pipes', 'door'], people: [['crew', 'neighbor', 'listen-wall']], stains: [['Pump the water from the burst pipes', 5, 0, 0]] },
    { name: 'Two hundred enclosures', w: 780, wall: 'paneling', floor: 'boards_wet', props: ['enclosures'], plats: [[0.3, 56, 110, 'shelf'], [0.68, 56, 110, 'shelf']], foes: [['spider', 2, 70]], truth: 'Lids chewed or lifted from inside', stains: [['Clear the chewed lids and empty enclosures', 6, 0, 4]] },
    { name: 'Scratching in the walls', w: 640, wall: 'paneling', floor: 'boards', props: ['walls-scratch'], foes: [['spider', 2, 80]], drops: 2, sight: ['The walls scratch, all of them, in rhythm', 12], truth: 'The neighbors swore they heard scratching in the walls at night', stains: [['Scrape the webbing off the walls', 6, 1, 6]] },
    { name: 'The ceiling joists', w: 560, wall: 'joists', floor: 'joists', props: ['eggsacs', 'notebook'], plats: [[0.35, 60, 140, 'joist']], drops: 2, truth: 'The breeding record: the neighbors\u2019 schedules, their sleeping hours', stains: [['Bag the egg sacs like gray fruit', 6, 1, 8]], climax: true },
  ] },
  3: { thing: { kind: 'gator', rooms: [1, 3], v: 95, dash: 500, bite: 20, sense: 440 }, base: 10, loud: 7, light: 140, rooms: [
    { name: 'The house off 39th', w: 520, wall: 'paper_green', floor: 'boards', props: ['door', 'tv'], stains: [['Air out the house off 39th', 5, 0, 0]] },
    { name: 'The living room', w: 640, wall: 'paper_green', floor: 'boards_rot', props: ['recliner', 'tv', 'slippers'], sight: ['Peaceful in his recliner, television on', 14], truth: 'Slippers set neat by the tub — both slippers', stains: [['Clean around the recliner', 6, 1, 6]] },
    { name: 'The rotted floor', w: 720, wall: 'paper_green', floor: 'boards_rot', gap: [0.45, 100], props: ['grate', 'drainglow'], people: [['crew', 'neighbor', 'peer-grate']], truth: 'Bellowing under the grates', stains: [['Shore up the rotted floor', 7, 1, 8]] },
    { name: 'The bathroom', w: 520, wall: 'tile_white', floor: 'tile', props: ['tub', 'claws'], truth: 'Claw marks climbing out. And going back down.', stains: [['Scrub the drained tub', 6, 1, 8]], climax: true },
  ] },
  4: { thing: { kind: 'beetle', rooms: [1, 3], v: 100, dash: 500, bite: 20, sense: 440 }, base: 11, loud: 7, light: 135, rooms: [
    { name: 'The brick building on Vine', w: 540, wall: 'brick', floor: 'boards', props: ['door', 'posters'], stains: [['Sweep the stairwell that once heard better music', 5, 0, 0]] },
    { name: 'Ten thousand insects', w: 760, wall: 'brick', floor: 'boards', props: ['cases'], plats: [[0.4, 58, 130, 'case']], foes: [['roach', 3, 90]], sight: ['Roaches in regimental rows', 12], truth: 'Pinned, labeled, loved', stains: [['Bag the cases of pinned beetles', 6, 0, 5]] },
    { name: 'The logbooks', w: 640, wall: 'brick', floor: 'boards', props: ['desk', 'logbooks'], foes: [['roach', 2, 100]], truth: 'Things said in kitchens at 2 a.m. that nobody repeated', stains: [['Scrub the desk where he wrote it down', 6, 1, 7]] },
    { name: 'The last entry', w: 520, wall: 'brick', floor: 'boards', props: ['jar', 'logbooks'], truth: "'Morris, C. Cleanup. Arrives Thursday.'", stains: [['Clear the floor around the jar', 6, 1, 9]], climax: true },
  ] },
  5: { thing: { kind: 'rats', rooms: [2, 3], v: 105, dash: 520, bite: 20, sense: 460 }, water: { base: 0, amp: 36, per: 11 }, base: 12, loud: 7.5, light: 135, rooms: [
    { name: 'The River Market low ground', w: 520, wall: 'concrete_wet', floor: 'concrete', props: ['pump', 'door'], people: [['crew', 'crew', 'pump']], plats: [[0.6, 64, 120, 'crate']], stains: [['Pump out the first basement', 5, 0, 0, 64]] },
    { name: 'A row of basements', w: 760, wall: 'concrete_wet', floor: 'concrete', props: ['pump', 'stairs'], people: [['crew', 'crew', 'pump']], plats: [[0.25, 64, 120, 'crate'], [0.7, 64, 120, 'crate']], foes: [['rat', 1, 90]], truth: 'The Missouri kept the basements a while longer', stains: [['Shovel the silt the river gave back', 6, 0, 4, 64]] },
    { name: 'The last basement', w: 720, wall: 'concrete_line', floor: 'concrete', props: ['bones', 'caps'], plats: [[0.3, 64, 130, 'crate'], [0.72, 64, 130, 'crate']], foes: [['rat', 2, 85]], sight: ['Bones sorted by size', 14], truth: 'The waterline on the wall was a border', stains: [['Clear the bottle caps in a spiral', 6, 1, 7, 64]] },
    { name: 'The dry shelf', w: 520, wall: 'concrete_line', floor: 'concrete', props: ['shelf-dry', 'redshoe'], plats: [[0.25, 64, 140, 'crate']], truth: 'Carried to safety, the way you\u2019d carry a baby or a Bible', stains: [['Bag what was arranged below the line', 6, 1, 9, 64]], climax: true },
  ] },
  6: { thing: { kind: 'kitchen', rooms: [1, 3], v: 100, dash: 520, bite: 20, sense: 460 }, base: 13, loud: 7.5, light: 130, rooms: [
    { name: 'The house on Truth Ave', w: 540, wall: 'paper_gold', floor: 'boards', props: ['door', 'plates-porch'], people: [['family', 'family', 'wait-door'], ['family', 'family2', 'wait-door']], stains: [['Clear the plates left on the porch', 5, 0, 0]] },
    { name: 'The dining room', w: 640, wall: 'paper_gold', floor: 'boards', props: ['table-full', 'lids'], plats: [[0.5, 58, 150, 'table']], truth: "'Eat, baby' on every lid", stains: [['Scrape the dishes for people whose names nobody knew', 6, 0, 5]] },
    { name: 'The kitchen', w: 720, wall: 'tile_cream', floor: 'linoleum', props: ['stove-hot', 'pots-full', 'spoons'], hot: [0.35, 0.65, 5], plats: [[0.5, 64, 130, 'counter']], sight: ['The stove was still warm. The funeral was in March.', 14], truth: 'Every pot was full', stains: [['Scour the stove that will not cool', 7, 1, 8]] },
    { name: 'The last dish', w: 520, wall: 'tile_cream', floor: 'linoleum', props: ['dish-steam'], truth: 'The cooking had not stopped. It had just lost its cook.', stains: [['Wipe down the counter by the covered dish', 6, 1, 9]], climax: true },
  ] },
  7: { thing: { kind: 'parrot', rooms: [1, 3], v: 120, dash: 540, bite: 20, sense: 480 }, base: 14, loud: 8, light: 125, rooms: [
    { name: 'The house off the Paseo', w: 540, wall: 'paper_blue', floor: 'boards', props: ['door', 'mail'], people: [['crew', 'priest', 'wait-door'], ['crew', 'neighbor', 'wait-door']], stains: [['Clear the eleven days of mail', 5, 0, 0]] },
    { name: 'The parlor', w: 700, wall: 'paper_blue', floor: 'carpet', props: ['perch', 'feathers'], plats: [[0.6, 58, 120, 'sofa']], foes: [['feather', 2, 120]], sight: ['It did her laugh. It did her praying.', 14], truth: 'It did the argument from the last night, both sides', stains: [['Vacuum the feathers and seed', 6, 1, 6]] },
    { name: 'The cage room', w: 640, wall: 'paper_blue', floor: 'carpet', props: ['cage-covered'], people: [['crew', 'animalcontrol', 'carry-cage']], truth: 'Animal control took a silent bird in a covered cage', stains: [['Scrub under the cage', 6, 1, 8]] },
    { name: 'The answering machine', w: 520, wall: 'paper_blue', floor: 'carpet', props: ['answering-machine'], truth: 'One message the family begged Chestnut to erase', stains: [['Wipe down the telephone table', 6, 1, 10]], climax: true },
  ] },
  8: { thing: { kind: 'upright', rooms: [2, 3], v: 125, dash: 560, bite: 22, sense: 500 }, base: 15, loud: 8, light: 120, rooms: [
    { name: 'The rental row off 12th', w: 560, wall: 'brick', floor: 'concrete', props: ['nopets', 'door'], people: [['crew', 'crew', 'open-doors'], ['crew', 'crew2', 'open-doors']], stains: [['Sweep the walk past NO PETS ALLOWED', 5, 0, 0]] },
    { name: 'Eleven empty units', w: 760, wall: 'paint_bare', floor: 'concrete', props: ['units-empty'], truth: 'Emptied fast, and by other people', stains: [['Clear what was left in the eleven units', 6, 0, 4]] },
    { name: 'The twelfth unit', w: 720, wall: 'paint_bare', floor: 'carpet', props: ['bowls', 'beds-closet', 'receipts'], plats: [[0.5, 58, 120, 'bed']], foes: [['bowl', 2, 0]], sight: ['Bowls in every room. Water dishes, fresh.', 14], truth: 'Twelve years of receipts, and not one animal, ever', stains: [['Empty the bowls in every room', 7, 1, 9]] },
    { name: 'The made bed', w: 520, wall: 'paint_bare', floor: 'carpet', props: ['bed-made', 'lease'], truth: "The tenant's name was the landlord's name, spelled backwards", stains: [['Strip the beds made in closets', 6, 1, 10]], climax: true },
  ] },
  9: { thing: { kind: 'fishman', rooms: [1, 3], v: 115, dash: 560, bite: 22, sense: 500 }, base: 16, loud: 8.5, light: 115, rooms: [
    { name: 'A brick two-flat off Cherokee', w: 560, wall: 'brick_stl', floor: 'boards', props: ['door', 'truck'], stains: [['Unload the truck that smelled of bleach and old coffee', 5, 0, 0]] },
    { name: 'Forty tanks', w: 760, wall: 'tank_green', floor: 'boards_wet', props: ['tanks'], plats: [[0.35, 60, 120, 'tankstand'], [0.72, 60, 120, 'tankstand']], foes: [['splash', 2, 0]], truth: 'Catfish from the Mississippi, blind and bearded', stains: [['Scrub the green off forty tanks', 7, 1, 7]] },
    { name: 'One chair', w: 640, wall: 'tank_green', floor: 'boards_wet', props: ['chair-altar', 'bigtank'], sight: ['He\u2019d dried out — that\u2019s the coroner\u2019s word', 15], truth: 'The way you\u2019d face a television or an altar', stains: [['Clean the chair facing the biggest tank', 7, 1, 10]] },
    { name: 'The big tank', w: 520, wall: 'tank_green', floor: 'boards_wet', props: ['bigtank'], truth: 'The fish were fed on schedule the whole month since', stains: [['Wipe the glass of the big tank', 6, 1, 11]], climax: true },
  ] },
  10: { thing: { kind: 'child', rooms: [1, 3], v: 130, dash: 580, bite: 22, sense: 520 }, base: 17, loud: 9, light: 110, rooms: [
    { name: 'The house on St. Louis Avenue', w: 560, wall: 'paper_stl', floor: 'boards', props: ['door', 'suitcases'], people: [['family', 'family', 'leave-house'], ['family', 'family2', 'leave-house'], ['family', 'family3', 'leave-house'], ['family', 'family4', 'leave-house']], stains: [['Sweep the hall the family left on the same day', 5, 0, 0]] },
    { name: 'The dining room', w: 680, wall: 'paper_stl', floor: 'boards', props: ['table-six', 'stocking'], plats: [[0.5, 58, 150, 'table']], truth: 'A plate at the table. A stocking at Christmas.', stains: [['Clear the place-settings', 6, 1, 7]] },
    { name: 'The garden door', w: 640, wall: 'paper_stl', floor: 'boards', props: ['prints'], foes: [['prints', 2, 110]], sight: ['Small prints tracked in from the garden in January', 15], truth: "Don't ever, ever set a place for six", stains: [['Mop the small prints', 7, 1, 10]] },
    { name: 'The parlor corner', w: 520, wall: 'paper_stl', floor: 'boards', props: ['corner', 'handprint'], truth: "Don't photograph the corner of the parlor", stains: [['Wash the wall by the corner', 6, 1, 12]], climax: true },
  ] },
  11: { thing: { kind: 'house', rooms: [1, 3], v: 135, dash: 600, bite: 24, sense: 540 }, base: 18, loud: 9, light: 105, rooms: [
    { name: 'A house on Delmar', w: 560, wall: 'paint_fresh', floor: 'boards', props: ['door', 'forsale'], people: [['crew', 'agent', 'flee-scream']], stains: [['Wipe the paint still fresh', 5, 0, 0]] },
    { name: 'Eleven living rooms', w: 820, wall: 'layers', floor: 'carpet', props: ['tvs', 'chairs-eleven'], plats: [[0.3, 58, 110, 'chair', 30], [0.7, 58, 110, 'chair', 30]], sight: ['Eleven televisions facing eleven chairs', 15], truth: 'Layered like sediment', stains: [['Dust the eleven tables set for eleven dinners', 7, 1, 8]] },
    { name: 'Recently rearranged', w: 680, wall: 'layers', floor: 'carpet', props: ['furniture-moving'], plats: [[0.5, 60, 120, 'table', 40]], foes: [['chair', 2, 90]], truth: 'Recently rearranged', stains: [['Put the furniture back where it was', 7, 1, 11]] },
    { name: 'The twelfth room', w: 520, wall: 'your_room', floor: 'carpet', props: ['your-chair', 'newspaper', 'photo'], truth: 'It adopted them, one room at a time', stains: [['Clean the twelfth living room', 6, 1, 13]], climax: true },
  ] },
  12: { thing: { kind: 'tags', rooms: [1, 3], v: 135, dash: 600, bite: 24, sense: 540 }, base: 19, loud: 9.5, light: 100, rooms: [
    { name: 'A Soulard storefront', w: 560, wall: 'shop_warm', floor: 'boards', props: ['door', 'counter'], people: [['family', 'claimant', 'claim'], ['family', 'claimant2', 'claim'], ['family', 'claimant3', 'claim']], stains: [['Dust the counter in that kind light', 5, 0, 0]] },
    { name: 'Ten thousand items', w: 800, wall: 'shop_warm', floor: 'boards', props: ['shelves-tagged', 'umbrellas'], plats: [[0.35, 60, 120, 'shelf'], [0.72, 60, 120, 'shelf']], foes: [['tag', 2, 120]], truth: "A column she called 'still looking'", stains: [['Tag and box the unclaimed', 7, 1, 8]] },
    { name: 'Already found them', w: 680, wall: 'shop_warm', floor: 'boards', props: ['glass-eye', 'rings'], sight: ["The dead were the second column", 16], truth: "A column she called 'already found them'", stains: [['Clear the shelf of wedding rings and one glass eye', 7, 1, 12]] },
    { name: 'Under the counter', w: 520, wall: 'shop_warm', floor: 'boards', props: ['box-counter'], truth: 'She had been expecting him a while', stains: [['Sweep under the counter', 6, 1, 14]], climax: true },
  ] },
  13: { thing: { kind: 'fire', rooms: [2, 3], v: 140, dash: 620, bite: 26, sense: 560 }, base: 20, loud: 10, light: 95, rooms: [
    { name: "Chestnut's own house", w: 560, wall: 'paper_home', floor: 'boards', props: ['door', 'phone'], stains: [['Set down the bucket, gloves on', 5, 0, 0]] },
    { name: 'The hall', w: 700, wall: 'paper_home', floor: 'boards', props: ['kept-shelf'], foes: [['ember', 1, 90]], drops: 1, hot: [0.4, 0.6, 5], truth: 'Furnace fire. One occupant. Cleanup authorized.', stains: [['Scrub the soot off the hall', 7, 1, 9]] },
    { name: 'The kitchen', w: 720, wall: 'tile_home', floor: 'linoleum', props: ['stove-roast', 'pan'], hot: [0.12, 0.38, 6], plats: [[0.5, 64, 130, 'counter']], sight: ['The house is warm. Something is roasting.', 16], truth: 'Sweet, and nutty, and wrong in a way that lives under the tongue', stains: [['Scour the stove where something is roasting', 8, 1, 12]] },
    { name: 'The furnace', w: 600, wall: 'concrete_home', floor: 'concrete', props: ['furnace'], drops: 2, hot: [0.5, 0.7, 6], truth: 'The way he\u2019s gone into thirteen hundred houses', stains: [['Put out what is left of the furnace fire', 7, 1, 14]], climax: true },
  ] },
};

const rng = (n) => () => ((n = (n * 48271) % 2147483647) / 2147483647);

/** House n, laid out. kept: what is in the Bag, which makes the last house worse. */
export function level(n, { kept = 0 } = {}) {
  const H = HOUSES[n], R = rng(7919 + n * 613), e = (n - 1) / 12;
  const L = { n, rooms: [], floors: [], plats: [], stains: [], truths: [], sights: [], foes: [], drops: [], hot: [], beats: [], people: [], props: [], water: H.water || null, need: 3, base: H.base, loud: H.loud, light: H.light, thingHeat: 0.6 + 1.2 * e };
  let x = 0, a = 0;
  H.rooms.forEach((rm, k) => {
    const x0 = x, w = rm.w, at = (f) => Math.round(x0 + f * w); L.rooms.push({ name: rm.name, x0, x1: x0 + w, wall: rm.wall, floor: rm.floor, climax: !!rm.climax });
    for (const p of rm.props || []) L.props.push({ kind: p, x: x0, w, room: k });
    for (const [who, look, act] of rm.people || []) L.people.push({ who, look, act, x0, x1: x0 + w, room: k });
    if (rm.gap) { const g0 = at(rm.gap[0]); L.floors.push([a, g0]); a = g0 + rm.gap[1]; L.props.push({ kind: 'hole', x: g0, w: rm.gap[1], room: k }); }
    const plats = (rm.plats || []).map(([f, y, pw, look, ax]) => { const q = { x: at(f) - pw / 2, y, w: pw, look, ...(ax ? { ax, per: 6 - 2 * e, ph: R() } : {}) }; L.plats.push(q); return q; });
    // stains spread across the room; ones marked with a height go up on the furniture (Rat Season: above the waterline)
    const st = rm.stains || [], spots = st.map((_, i) => (i + 1) / (st.length + 1));
    st.forEach(([label, work, danger, nerve, y = 0], i) => { let sx = at(0.12 + 0.76 * spots[i]); let sy = 0; if (y && plats.length) { const q = plats[i % plats.length]; sx = Math.round(q.x + q.w / 2); sy = q.y; } if (rm.gap) { const g0 = at(rm.gap[0]); if (sx > g0 - 40 && sx < g0 + rm.gap[1] + 40) sx = g0 - 60; } L.stains.push({ label, work: work + Math.round(2 * e), danger: !!danger, nerve: nerve + (n === 13 ? Math.round(kept / 3) : 0), x: sx, y: sy }); });
    if (rm.truth) { let tx = at(rm.climax ? 0.3 : 0.5), ty = 0; if (rm.gap) { const g0 = at(rm.gap[0]); if (tx > g0 - 40 && tx < g0 + rm.gap[1] + 40) tx = g0 + rm.gap[1] + 70; } if (L.stains.some((s) => Math.abs(s.x - tx) < 70 && s.y === 0)) tx += 80; L.truths.push({ label: rm.truth, x: tx, y: ty }); }
    const clear = (o) => { if (o.y) return; for (let t = 0; t < 6; t++) { const q = plats.find((q) => o.x > q.x - (q.ax || 0) - 34 && o.x < q.x + q.w + (q.ax || 0) + 34); if (!q) break; o.x = Math.round(q.x + q.w + (q.ax || 0) + 60); } o.x = Math.min(o.x, x0 + w - 50); };
    for (const o of L.stains.slice(-st.length || L.stains.length)) if (st.length) clear(o); if (rm.truth) clear(L.truths[L.truths.length - 1]);
    if (rm.sight) L.sights.push({ label: rm.sight[0], nerve: rm.sight[1], x: at(0.2) });
    for (const [kind, count, v] of rm.foes || []) for (let j = 0; j < count; j++) { const f0 = at(0.15 + (0.7 * j) / count), f1 = f0 + Math.round((0.7 * w) / count) - 30; L.foes.push({ kind, x0: f0, x1: Math.max(f0 + 1, f1), v: v ? v + 40 * e : 0, ph: R(), w: kind === 'bowl' || kind === 'splash' ? 14 : 12, h: 16, nerve: 4 + Math.round(4 * e) }); }
    for (let j = 0; j < (rm.drops || 0); j++) L.drops.push({ x: at(0.3 + 0.4 * j) });
    if (rm.hot) L.hot.push({ x0: at(rm.hot[0]), x1: at(rm.hot[1]), rate: 0.25 * rm.hot[2] + 0.8 * e });
    x += w;
  });
  L.floors.push([a, x]); L.len = x; L.climax = x - 120;
  // the thing lives in its rooms and comes out of them when it has his attention
  const T = H.thing, r0 = L.rooms[T.rooms[0]], r1 = L.rooms[Math.min(T.rooms[1], L.rooms.length - 1)];
  L.thing = { kind: T.kind, home: Math.round((r0.x0 + r1.x1) / 2), den: [r0.x0 + 30, r1.x1 - 150], v: T.v, dash: T.dash, bite: T.bite + (n === 13 ? Math.min(6, Math.round(kept / 2)) : 0), sense: T.sense, reach: 46 };
  // the tale, sentence by sentence, as he walks
  const lines = sentences(n), plan = (STORY[n] || '').split(' ').filter(Boolean), stop = L.climax - 70;
  if (plan.length === lines.length) {
    const by = new Map(); plan.forEach((c, i) => { const room = +c[0]; if (!by.has(room)) by.set(room, []); by.get(room).push(i); });
    for (const [room, ids] of by) { const R = L.rooms[Math.min(room, L.rooms.length - 1)], a = R.x0 + 30, z = Math.min(R.x1 - 30, stop); ids.forEach((i, k) => L.beats.push({ x: Math.round(a + ((z - a) * k) / Math.max(1, ids.length)), line: lines[i], room, cue: plan[i].slice(1) })); }
    L.beats.sort((u, v) => u.x - v.x);
  } else { const span = L.climax - 260; lines.forEach((line, i) => L.beats.push({ x: Math.round(40 + (span * i) / Math.max(1, lines.length)), line, cue: '' })); }
  return L;
}
export const HOUSE_COUNT = 13;
