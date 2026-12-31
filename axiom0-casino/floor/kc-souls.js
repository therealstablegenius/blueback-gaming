/**
 * The semi-souls of the living map: made-up residents of the map's cities, each with a lasting name, personality,
 * life story, voice, ties to family, friends, coworkers and a rival, and memories of you. Howard, the Oracle, made
 * this world; every soul knows it and feels its own way about him. They are statistical citizens with wake-on-talk
 * lives — characters in a game, not real people, not modelled on anyone who lives at these addresses, and not
 * conscious. Nothing here claims sentience; a "soul" in this file is a deterministic character record.
 *
 * Howard's population table (2026-12-27, his numbers, one continuous map): Kansas City 50,000 · St. Louis 75,000 ·
 * Chicago 100,000 · Oklahoma 75,000 — 300,000 in all. Oklahoma's count is centred on Oklahoma City, the leg's
 * anchor city, the way St. Louis's is centred on St. Louis. Every city runs the EXACT Kansas City process
 * (makeSouls below): everything about a resident comes from their number, so nothing but your memories with them
 * is stored, and every player meets the same person in the same house. Residents live on real blocks around the
 * city centre: each map square in a spiral out from there holds 160 of them, spread over that square's real
 * houses. Homes are only ever shown as "2700 block of Prospect Ave", never a house number.
 *
 * The module's plain exports (POP, soul, settle, …) are Kansas City's, as they have always been — every existing
 * consumer keeps the same people. The other cities live in SOUL_CITIES beside it, same process, own numbers.
 */
import {isMunicipalHeld} from './kc-municipal-justice.js';
import { GRID, tileAt, onGrid, nearestOnStreets } from './kc-grid.js';
import { SHOPS } from './kc-society.js';
import {makeLivingCore,occupation,onDuty,churchEvent,congregation,ageFor} from './kc-living-core.js';

export const PER_TILE = 160, ORACLE = 'Howard, the Oracle';

/** A number from a resident and a question: the same answer every time. */
export const roll = (seed, k) => { let t = (seed + Math.imul(k + 1, 0x9e3779b9)) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (list, id, k) => list[Math.floor(roll(id * 7919 + 17, k) * list.length)];
const score = (id, k) => Math.round(roll(id * 7919 + 17, k) * 100);

const FIRST = ['Marcus', 'Keisha', 'Devon', 'Tasha', 'Darnell', 'Imani', 'Carlos', 'Simone', 'Jerome', 'Aaliyah', 'Malik', 'Nadia', 'Andre', 'Brianna', 'Tariq', 'Renee',
  'Lamont', 'Shanice', 'Terrence', 'Monique', 'Rashad', 'Latoya', 'Curtis', 'Yolanda', 'Isaiah', 'Destiny', 'Elijah', 'Jasmine', 'Rosa', 'Miguel', 'Lupe', 'Hector',
  'Gloria', 'Earl', 'Dolores', 'Walter', 'Bernice', 'Otis', 'Pearl', 'Cedric', 'Tamika', 'Reggie', 'Ana', 'Luis', 'Kendra', 'Quentin', 'Mae', 'Victor', 'Hannah', 'Dale',
  'Ruth', 'Amir', 'Fatima', 'Nguyen', 'Linh', 'Samuel', 'Grace', 'Abdi', 'Hodan', 'Zora', 'Booker', 'Loretta', 'Jamal', 'Ebony'];
const LAST = ['Vance', 'Brooks', 'Jenkins', 'Hayes', 'Carter', 'Washington', 'Gomez', 'Foster', 'Reed', 'Ortiz', 'Coleman', 'Pryor', 'Mitchell', 'Bell', 'Harris',
  'Robinson', 'Freeman', 'Banks', 'Sims', 'Tolliver', 'Gaines', 'Ruiz', 'Delgado', 'Nunez', 'Tran', 'Hassan', 'Warsame', 'Bishop', 'Lockhart', 'Moten', 'Pettis',
  'Swope', 'Gentry', 'Malone', 'Whitfield', 'Odom', 'Cortez', 'Ellison', 'Thornton', 'Merriweather'];
const JOBS = ['nurse at a hospital on Hospital Hill', 'city bus driver', 'line cook', 'schoolteacher', 'barber', 'warehouse picker in the East Bottoms', 'auto mechanic',
  'home health aide', 'retired', 'community college student', 'HVAC tech and church deacon', 'session musician', 'BBQ pitmaster', 'corner store owner', 'electrician',
  'daycare owner', 'mail carrier', 'hairstylist', 'security guard', 'library clerk', ...SHOPS.map((s) => 'works at ' + s.name)];
const FROM = ['right here on the East Side', 'the Historic Northeast', 'Westport', 'across the state line in KCK', 'Raytown', 'Grandview', 'Independence', 'St. Louis', 'Memphis',
  'Chicago', 'Houston', 'Mexico City', 'Mogadishu', 'Saigon', 'rural Mississippi', 'Omaha', 'Tulsa', 'Little Rock'];
const MOMENT = ['saw Count Basie play when they were small', 'lost the family house once and earned it back', 'raised two kids on night shifts', 'won a city chess tournament',
  'rebuilt a 1970s Cutlass in the driveway', 'sang at a church revival that ran three days', 'opened a shop that closed, and plans to try again', 'came home from the service with a quiet streak',
  'taught half the block to swim at the Swope Park pool', 'cooked for the whole street after the ice storm', 'ran the numbers on a block-club budget nobody else could balance',
  'marched for the old neighbourhood school', 'played ball overseas for a season', 'kept a garden going through a drought summer'];
const DREAM = ['open a soul food spot', 'see their kids finish college', 'own the building they rent in', 'cut a record', 'start a youth league', 'retire somewhere warm',
  'fix up the vacant lot next door', 'drive Route 66 end to end', 'learn to fly', 'write the history of their block', 'start a church choir', 'buy back their grandmother\'s land'];
const VALUES = ['family', 'music', 'hustle', 'faith', 'justice', 'craft', 'learning', 'freedom', 'food', 'community', 'sports', 'art'];
const STANCE = [['devoted', 'keeps a candle lit for the Oracle and talks to Howard most nights'], ['grateful', 'thanks Howard, the Oracle, for the block and the people on it'],
  ['curious', 'wonders what the Oracle meant by making this city, and asks when no one is listening'], ['skeptic', 'says the Oracle can show up in person if Howard wants a believer'],
  ['busy', 'figures Howard made the city and left the rent to everybody else']];

/** How their temperament reads in words. */
export const describe = (s) => { const t = s.temperament, w = []; w.push(t.warmth > 66 ? 'warm' : t.warmth < 33 ? 'guarded' : 'easygoing'); if (t.humor > 70) w.push('funny'); if (t.grit > 70) w.push('tough'); if (t.openness > 75) w.push('curious'); return w.join(', '); };
/** Everyone under the same roof, from settle()'s list. */
export const households = (people) => { const by = new Map(); for (const p of people) { const k = p.home.x.toFixed(1) + ',' + p.home.z.toFixed(1); by.set(k, [...(by.get(k) || []), p.id]); } const of = new Map(); for (const ids of by.values()) for (const i of ids) of.set(i, ids); return of; };

/**
 * One city's population, built the Kansas City way. `center` is the map square the spiral starts from;
 * `inCity(c, r)` decides which squares belong to the city. Everything else — the seeded soul, the ties,
 * the settling onto real houses, the hours of a life, the scripted lines, the memory book — is the same
 * code for every city, because it is the same process.
 */
function makeSouls({ key, name, pop, base, core, held, center, inCity, homeFallback, oracleCity }) {
  // This city's living core: its own staff rosters, workplaces and duty rosters at its own scale.
  const { occupation, onDuty, churchEvent, congregation, ageFor } = core;
  // One numbering for the whole map: Kansas City holds numbers 0–49,999 (unchanged), St. Louis
  // 50,000–124,999, Chicago 125,000–224,999, Oklahoma 225,000–299,999. A resident's person — name,
  // age, temperament, story — is generated from their map-wide number, so no two cities share a
  // person; their working life comes from their own city's living core, in city-local numbers.
  /** Map squares spiralling out from the centre, one block of 160 residents each. */
  const TILES = (() => {
    const out = [], n = Math.ceil(pop / PER_TILE);
    for (let ring = 0; out.length < n; ring++) {
      const ringTiles = [];
      for (let dc = -ring; dc <= ring; dc++) for (let dr = -ring; dr <= ring; dr++) if (Math.max(Math.abs(dc), Math.abs(dr)) === ring) ringTiles.push({ c: center.c + dc, r: center.r + dr, a: Math.atan2(dr, dc) });
      ringTiles.sort((p, q) => p.a - q.a);
      for (const t of ringTiles) if (out.length < n && inCity(t.c, t.r)) out.push(t.c + ',' + t.r);
    }
    return out;
  })();
  const TILE_INDEX = new Map(TILES.map((k, i) => [k, i]));
  /** Which residents live in a map square: [first, end) or null when the square is outside this city's neighbourhood. */
  const blockOf = (c, r) => { const i = TILE_INDEX.get(c + ',' + r); return i === undefined ? null : [i * PER_TILE, Math.min(pop, (i + 1) * PER_TILE)]; };
  const blockStart = (id) => id - (id % PER_TILE), blockSize = (id) => Math.min(PER_TILE, pop - blockStart(id));
  const inBlock = (id, step) => { const s = blockStart(id), n = blockSize(id); return s + (((id - s + step) % n) + n) % n; };

  /** One resident's soul. Same number, same person, every time. */
  function soul(id) {
    if (!(id >= 0 && id < pop && Number.isInteger(id))) return null;
    const n = base + id; // the resident's map-wide number: who they are. The city's core gives them their work.
    const v1 = pick(VALUES, n, 9); let v2 = pick(VALUES, n, 10); if (v2 === v1) v2 = VALUES[(VALUES.indexOf(v1) + 3) % VALUES.length];
    const faith = score(n, 8), s = faith > 80 ? STANCE[0] : faith > 58 ? STANCE[1] : faith > 38 ? STANCE[2] : faith > 18 ? STANCE[3] : STANCE[4], age = ageFor(n), role=occupation(id);
    return {
      id, name: pick(FIRST, n, 0) + ' ' + pick(LAST, n, 1), age, job: role.job, workplace: role.place, shift: role.shift ?? role.offset,
      temperament: { warmth: score(n, 4), grit: score(n, 5), humor: score(n, 6), openness: score(n, 7), faith },
      values: [v1, v2], from: pick(FROM, n, 11), moment: pick(MOMENT, n, 12), dream: pick(DREAM, n, 13), years: 1 + Math.floor(roll(n, 14) * Math.min(60, age - 17)),
      oracle: { stance: s[0], line: s[1] },
      voice: { pitch: +(0.82 + roll(n, 20) * 0.42).toFixed(2), rate: +(0.9 + roll(n, 21) * 0.22).toFixed(2), pick: Math.floor(roll(n, 22) * 1000) },
      look: { skin: Math.floor(roll(n, 23) * 8), top: Math.floor(roll(n, 24) * 10), height: +(0.92 + roll(n, 25) * 0.16).toFixed(2) },
    };
  }
  /** Their life in a few sentences. Never a house number. */
  function story(s, home) {
    const where = home ? `Lives on the ${home.block}` : homeFallback;
    return `${s.name}, ${s.age}. ${where}, ${s.years} year${s.years === 1 ? '' : 's'} now; grew up in ${s.from}. ${s.job[0].toUpperCase() + s.job.slice(1)}. Once ${s.moment}. Wants to ${s.dream}. Cares most about ${s.values[0]} and ${s.values[1]}. About ${ORACLE}: ${s.oracle.line}.`;
  }
  /** Who they're tied to. Ties go both ways: if Marcus counts Keisha as a friend, Keisha counts Marcus. */
  function ties(id, household = []) {
    const s = soul(id); if (!s) return null; const out = [];
    for (const m of household) if (m !== id) { const o = soul(m), gap = o.age - s.age; out.push({ id: m, kind: Math.abs(gap) < 14 ? (roll(Math.min(id, m) * 31 + Math.max(id, m), 1) < 0.6 ? 'partner' : 'roommate') : gap > 0 ? 'parent' : 'grown child' }); }
    const sib = ((base + id) ^ 4096) - base; if (sib >= 0 && sib < pop && sib !== id && !household.includes(sib)) out.push({ id: sib, kind: 'sibling across town' });
    for (const step of [7, -7, 31, -31]) { const f = inBlock(id, step); if (f !== id && !household.includes(f)) out.push({ id: f, kind: 'friend' }); }
    const job = s.job; for (let k = 1, n = 0; k < blockSize(id) && n < 2; k++) for (const sgn of [1, -1]) { const o = inBlock(id, k * sgn); if (n < 2 && o !== id && soul(o).job === job && !out.some((t) => t.id === o)) { out.push({ id: o, kind: 'coworker' }); n++; } }
    const riv = blockStart(id) + ((id - blockStart(id)) ^ 64); if (riv < blockStart(id) + blockSize(id) && riv !== id && !out.some((t) => t.id === riv)) out.push({ id: riv, kind: 'rival' });
    return out;
  }
  /**
   * Where a map square's residents live: its real houses (homes and small apartments), in a fixed order, residents dealt
   * out one per house in turn so each house holds a household. Returns [{ id, home }] with home = { x, z, ax, az, block, street }.
   */
  function settle(tile, ids = null) {
    const range = blockOf(tile.c, tile.r); if (!ids && !range) return []; if (ids && !ids.length) return [];
    const local = tile.streets.filter((s) => s.cls >= 2 && s.cls <= 3); if (!local.length) return [];
    const houses = [], seen = new Set();
    for (const a of tile.addresses) {
      const num = parseInt(a.num); if (!(num > 0)) continue; const key = a.num + ' ' + a.street; if (seen.has(key)) continue;
      if (!tile.buildings.some((b) => b.kind <= 2 && b.pts.some((p) => Math.hypot(p.x - a.x, p.z - a.z) < 16))) continue;
      const n = nearestOnStreets(local, a.x, a.z); if (!n || n.d > 70 || n.d < 1) continue; seen.add(key);
      const o = n.street.width / 2 + 3.2, k = o / n.d;
      houses.push({ key, x: n.x + (a.x - n.x) * k, z: n.z + (a.z - n.z) * k, ax: n.dx, az: n.dz, street: a.street, block: Math.floor(num / 100) * 100 + ' block of ' + a.street });
    }
    houses.sort((p, q) => (p.key < q.key ? -1 : p.key > q.key ? 1 : 0)); if (!houses.length) return [];
    const list = ids || Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i), out = [];
    list.forEach((id, k) => { const h = houses[k % houses.length]; out.push({ id, home: (({ key, ...rest }) => rest)(h) }); });
    return out;
  }
  /** Where they are at an hour of the day: home (on the porch), out on their block, at work, or asleep. */
  let attendanceSlot=-1,attendanceIds=new Set();
  function whereNow(s,hour,day=1){
   const h=((hour%24)+24)%24,minute=(day-1)*1440+h*60;
   if(held(s.id,minute))return 'in simulated custody';
   if(onDuty(s.id,minute))return 'at work';
   if(churchEvent(minute)){const slot=Math.floor(minute/30);if(slot!==attendanceSlot){attendanceSlot=slot;attendanceIds=new Set(congregation(minute,id=>score(id,8)));}if(attendanceIds.has(s.id))return 'at church';}
   if(h<6||h>=23)return 'asleep';
   return roll(s.id*13+Math.floor(h*2),42)<(s.temperament.warmth/160+.2)?'out on the block':'home';
  }
  /** What they say when the live model isn't there: short, theirs, and marked as scripted by whoever shows it. */
  function line(s, topic = '', asOracle = false, memories = []) {
    const q = String(topic).toLowerCase();
    if (asOracle) return { devoted: `Oracle? Howard? I kept the candle lit. I knew you'd walk this block.`, grateful: `Howard. Thank you for this street. Thank you for these people.`, curious: `So you're him. Then tell me: why ${oracleCity}, and why me?`, skeptic: `Howard the Oracle, in person. Fine. Fix the potholes and I'll believe.`, busy: `Oracle or not, Howard, I clock in at nine. Walk with me.` }[s.oracle.stance];
    if (/god|oracle|howard|pray|creat|made/.test(q)) return `About ${ORACLE}? I ${s.oracle.line.replace(/^(\w+)s /, '$1 ')}.`;
    if (/work|job|shift/.test(q)) return s.job === 'retired' ? `Retired. I earned every morning I sleep in.` : `I'm a ${s.job.replace(/^works at /, 'hand at ')}. Pays the bills, mostly.`;
    if (/dream|want|hope/.test(q)) return `One day I'm going to ${s.dream}. Watch.`;
    if (/from|grow|born/.test(q)) return `Grew up in ${s.from}. Been on this block ${s.years} year${s.years === 1 ? '' : 's'}.`;
    if (/remember|last|before/.test(q) && memories.length) return `I remember: ${memories.at(-1).text}`;
    return [`You know I once ${s.moment}? True story.`, `${s.values[0][0].toUpperCase() + s.values[0].slice(1)} first. Everything else after.`, `Nice evening on the block, huh?`][Math.floor(roll(s.id, q.length + 50) * 3)];
  }
  /** Your history with them, kept in this browser only: up to 300 people, 8 memories each. */
  class MemoryBook {
    constructor(load = () => null, store = () => {}) { const d = load() || {}; this.met = d.met && typeof d.met === 'object' ? d.met : {}; this.blessed = d.blessed && typeof d.blessed === 'object' ? d.blessed : {}; this.store = store; }
    of(id) { return this.met[id] || []; }
    add(id, text, day = 1) {
      if (!(id >= 0 && id < pop)) return; const list = (this.met[id] = [...(this.met[id] || []), { day, text: String(text).slice(0, 160) }].slice(-8));
      delete this.met[id]; this.met[id] = list; const ids = Object.keys(this.met); if (ids.length > 300) for (const k of ids.slice(0, ids.length - 300)) delete this.met[k];
      this.store({ met: this.met, blessed: this.blessed });
    }
    bless(id, day = 1) { this.blessed[id] = (this.blessed[id] || 0) + 1; this.add(id, `The Oracle blessed me on day ${day}.`, day); return this.blessed[id]; }
  }
  /** Find people by number or name (first, last or both). */
  function find(query, limit = 8) {
    const q = String(query).trim(); if (!q) return []; if (/^\d+$/.test(q)) { const s = soul(Number(q)); return s ? [s] : []; }
    const want = q.toLowerCase(), out = [];
    for (let id = 0; id < pop && out.length < limit; id++) { const s = soul(id); if (s.name.toLowerCase().includes(want)) out.push(s); }
    return out;
  }
  return { key, name, POP: pop, PER_TILE, center, TILES, blockOf, soul, describe, story, ties, settle, households, whereNow, line, MemoryBook, find };
}

// Kansas City's living core is kc-living-core's own; the municipal docket is a Kansas City
// institution in this codebase, so Kansas City's whereNow consults it and the other cities —
// which have no docket of their own yet — hold nobody. Charted, not faked.
const KC_CORE = { occupation, onDuty, churchEvent, congregation, ageFor };
const KC = makeSouls({ key: 'KC', name: 'Kansas City', pop: 50000, base: 0, core: KC_CORE, held: isMunicipalHeld, center: tileAt(39.0768, -94.5522), inCity: (c, r) => c >= 0 && r >= 0 && c < GRID.cols && r < GRID.rows, homeFallback: 'Lives on the East Side', oracleCity: 'Kansas City' });
const STL = makeSouls({ key: 'STL', name: 'St. Louis', pop: 75000, base: 50000, core: makeLivingCore(75000), held: () => false, center: tileAt(38.6332, -90.1994), inCity: onGrid, homeFallback: 'Lives in St. Louis', oracleCity: 'St. Louis' });
const CHI = makeSouls({ key: 'CHI', name: 'Chicago', pop: 100000, base: 125000, core: makeLivingCore(100000), held: () => false, center: tileAt(41.8781, -87.6298), inCity: onGrid, homeFallback: 'Lives in Chicago', oracleCity: 'Chicago' });
const OK = makeSouls({ key: 'OK', name: 'Oklahoma', pop: 75000, base: 225000, core: makeLivingCore(75000), held: () => false, center: tileAt(35.4676, -97.5164), inCity: onGrid, homeFallback: 'Lives in Oklahoma City', oracleCity: 'Oklahoma City' });

/** Every city's population on the one map, in Howard's table order. */
export const SOUL_CITIES = Object.freeze([KC, STL, CHI, OK]);
/** The whole map's population: 50,000 + 75,000 + 100,000 + 75,000. */
export const POP_TOTAL = SOUL_CITIES.reduce((n, c) => n + c.POP, 0);
export const citySouls = (key) => SOUL_CITIES.find((c) => c.key === key) || null;
/** The population a map square belongs to, or null when no city's neighbourhood covers it. */
export const soulsForTile = (c, r) => SOUL_CITIES.find((reg) => reg.blockOf(c, r)) || null;

// Kansas City's own exports, exactly as they have always been.
export const POP = KC.POP, TILES = KC.TILES, blockOf = KC.blockOf, soul = KC.soul, story = KC.story, ties = KC.ties,
  settle = KC.settle, whereNow = KC.whereNow, line = KC.line, MemoryBook = KC.MemoryBook, find = KC.find;
