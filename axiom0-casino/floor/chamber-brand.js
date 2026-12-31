// AFROSPHERE CHAMBER OF COMMERCE — simulator line branding.
// One brand block for every real sim in the line: house colours, the livery
// each machine wears, and the sponsor signage inventory each machine and
// venue carries. Sponsor slots are DRAFT INVENTORY ONLY: a slot exists and
// is listed, and no sponsor is sold or named without Howard. Slots follow
// the dump program's shape ({ id, surface, status, sponsor }) so the whole
// fleet reads one way.
export const CHAMBER = Object.freeze({
  name: 'Afrosphere Chamber of Commerce',
  short: 'ACC',
  operator: 'Blueback Gaming',
  colors: Object.freeze({ ink: '#101014', panel: '#17171d', gold: '#d9a227', goldSoft: '#f0cf7a', cream: '#f3ead2', red: '#c33d2a', green: '#3f9e58' }),
  sealLine: 'Afrosphere Chamber of Commerce · Blueback Simulator Line',
});

const slot = (id, surface) => Object.freeze({ id, surface, status: 'draft-inventory', sponsor: null });

/** Livery + signage per machine id (machine registry ids). */
export const LIVERIES = Object.freeze({
  'kenworth-triples': Object.freeze({
    name: 'Kenworth Triple Bottom', paint: 'Deep green cab, black frame, gold ACC stripe',
    scheme: Object.freeze({ primary: '#14532d', secondary: '#101014', accent: '#d9a227' }),
    titles: 'ACC LINEHAUL — TRIPLE BOTTOM',
    slots: Object.freeze([slot('cab-door-left', 'cab door, left'), slot('cab-door-right', 'cab door, right'), slot('trailer-1-left', 'trailer 1 side, left'), slot('trailer-1-right', 'trailer 1 side, right'), slot('trailer-2-left', 'trailer 2 side, left'), slot('trailer-3-left', 'trailer 3 side, left'), slot('rear-door', 'rear trailer doors')]),
  }),
  'dump-single': Object.freeze({
    name: 'City Works Dump Truck', paint: 'Works black with gold Chamber stripe',
    scheme: Object.freeze({ primary: '#1c1c22', secondary: '#101014', accent: '#d9a227' }),
    titles: 'ACC CITY WORKS',
    slots: Object.freeze([slot('door-left', 'cab door, left'), slot('door-right', 'cab door, right'), slot('bed-left', 'dump bed side, left'), slot('bed-right', 'dump bed side, right'), slot('tailgate', 'tailgate face')]),
  }),
  'afrosphere-one': Object.freeze({
    name: 'Afrosphere One', paint: 'Black and gold rotary livery, Chamber seal on the tail',
    scheme: Object.freeze({ primary: '#101014', secondary: '#23232b', accent: '#d9a227' }),
    titles: 'AFROSPHERE ONE · ACC AIR',
    slots: Object.freeze([slot('fuselage-left', 'fuselage, left'), slot('fuselage-right', 'fuselage, right'), slot('tail', 'tail fin'), slot('pad-board', 'KMKC helipad board')]),
  }),
  'chamber-flight': Object.freeze({
    name: 'Chamber Flight — KMKC', paint: 'House white with gold cheatline; Red Tail keeps its silver and red tail',
    scheme: Object.freeze({ primary: '#e8ecf0', secondary: '#23232b', accent: '#d9a227' }),
    titles: 'ACC FLIGHT · KMKC',
    slots: Object.freeze([slot('fuselage-left', 'fuselage, left'), slot('fuselage-right', 'fuselage, right'), slot('hangar-board', 'KMKC hangar board'), slot('fuel-board', 'fuel farm board')]),
  }),
  'sky-run': Object.freeze({
    name: 'Sky Run Paramotor', paint: 'Gold wing with black ACC band',
    scheme: Object.freeze({ primary: '#d9a227', secondary: '#101014', accent: '#f3ead2' }),
    titles: 'SKY RUN · ACC',
    slots: Object.freeze([slot('wing-top', 'wing top surface'), slot('field-board', 'launch field board')]),
  }),
  'apex-300': Object.freeze({
    name: 'Apex 300', paint: 'Slate with gold Chamber trim',
    scheme: Object.freeze({ primary: '#3b4454', secondary: '#101014', accent: '#d9a227' }),
    titles: 'APEX 300 · ACC',
    slots: Object.freeze([slot('hull-left', 'hull, left'), slot('hull-right', 'hull, right')]),
  }),
  'the-chair': Object.freeze({
    name: 'The Chair on Troost', paint: 'Shopfront gold on black; Chamber member seal in the window',
    scheme: Object.freeze({ primary: '#101014', secondary: '#23232b', accent: '#d9a227' }),
    titles: 'THE CHAIR ON TROOST · ACC MEMBER',
    slots: Object.freeze([slot('window', 'shop window'), slot('awning', 'awning band'), slot('wall-board', 'interior wall board')]),
  }),
});

/** Venue signage (places, not machines). */
export const VENUE_SLOTS = Object.freeze({
  'works-yard': Object.freeze([slot('yard-gate', 'City Works Yard gate'), slot('yard-board', 'yard notice board')]),
  'kmkc': Object.freeze([slot('terminal-board', 'KMKC terminal board'), slot('tower-board', 'tower cab board')]),
  'courthouse': Object.freeze([slot('court-board', 'courthouse steps board')]),
  'rec-deck': Object.freeze([slot('deck-board', 'Rec on Swope deck board')]),
  'troost-crossing': Object.freeze([slot('crossing-board', 'Troost crossing board')]),
});

export const liveryOf = (id) => LIVERIES[id] || null;
/** Every sponsor slot in the line, machine and venue, as one inventory list. */
export function sponsorInventory() {
  const out = [];
  for (const [owner, l] of Object.entries(LIVERIES)) for (const s of l.slots) out.push({ owner, kind: 'machine', ...s });
  for (const [owner, slots] of Object.entries(VENUE_SLOTS)) for (const s of slots) out.push({ owner, kind: 'venue', ...s });
  return out;
}
