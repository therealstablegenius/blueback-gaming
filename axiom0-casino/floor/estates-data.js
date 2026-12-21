/**
 * Blueback Estates — one lavish estate outside every Truth Ave city, each with its own private
 * airstrip and a ring of private airspace. Deeds are held in the same Truth Ave save as your
 * AfroKoin (play credits, this device): your first deed is free, every other one costs AFK.
 *
 * Flight geography: TRUE SCALE. Real longitude/latitude on a local tangent plane centred in mid-Missouri,
 * so the jet, every estate, the rivers, I-70 and the cities sit where the real places are (KC → STL is
 * the real ~380 km; sim rate speeds the trip up). geo() and toLonLat() are the GPS: every vehicle's
 * position converts both ways. Ground elevation is held at a typical Missouri field height (MSL0).
 * No DOM, no Three.js: the estate page, the jet and the tests all read this.
 */
export const MAP_SCALE = 1;
export const LON0 = -92.4, LAT0 = 38.8;
const M_LAT = 111132.95 - 559.82 * Math.cos(2 * LAT0 * Math.PI / 180);           // metres per degree of latitude
const mLon = (lat) => 111412.84 * Math.cos(lat * Math.PI / 180) - 93.5 * Math.cos(3 * lat * Math.PI / 180); // per degree of longitude at lat
/** GPS → flight-world metres (x east, z south). Longitude scale taken at the point's own latitude. */
export function geo(lon, lat) { return { x: (lon - LON0) * mLon(lat) * MAP_SCALE, z: -(lat - LAT0) * M_LAT * MAP_SCALE }; }
/** Flight-world metres → GPS. */
export function toLonLat(x, z) { const lat = LAT0 - z / (M_LAT * MAP_SCALE); return { lon: LON0 + x / (mLon(lat) * MAP_SCALE), lat }; }
/** Typical Missouri field elevation: altitudes shown and flown are MSL = height above our flat ground + MSL0. */
export const MSL0 = 244; // m (≈ 800 ft)
export function fmtGPS(lon, lat) { return `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(5)}°${lon >= 0 ? 'E' : 'W'}`; }
/** Real landmarks (GPS) shown from the air. */
export const LANDMARKS = [
  { id: 'arch', name: 'GATEWAY ARCH', lon: -90.18496, lat: 38.62464 },
  { id: 'capitol', name: 'MISSOURI STATE CAPITOL', lon: -92.17302, lat: 38.57911 },
  { id: 'columns', name: 'THE COLUMNS · MU', lon: -92.32876, lat: 38.94612 },
  { id: 'kcmo', name: 'KANSAS CITY CITY HALL', lon: -94.57828, lat: 39.10046 },
  { id: 'mci', name: 'MCI · KANSAS CITY INTL', lon: -94.71391, lat: 39.29761 },
  { id: 'stlairport', name: 'STL · LAMBERT', lon: -90.37003, lat: 38.74869 },
  { id: 'cou', name: 'COU · COLUMBIA REGIONAL', lon: -92.21962, lat: 38.81809 },
];

export const DEED_PRICE = 1000;           // AFK for every deed after your first
export const AIRSPACE_NM = 3;             // private airspace radius around each strip
export const CALLSIGN = 'N70HR';          // November Seven Zero Hotel Romeo

// rwy: landing heading in degrees (27 = 270° = west). Runways are 1,200 m × 30 m.
export const ESTATES = [
  { id: 'kc', city: 'Kansas City', estate: 'BLUFF HOUSE', lon: -94.36, lat: 39.02, rwy: 270, accent: '#f5b942', stone: 'limestone', trim: 0xd4a54a,
    approach: 'Kansas City Approach', center: 'Kansas City Center',
    chapter: { title: 'THE DEED ON THE BLUFF', text: 'Howard wrote this land into his ledger the year the bluff was surveyed, and every owner after paid him in names. You hold the deed now. The page is yours — the house, the horses, the long strip of runway out back. From up there the ledger is only ink on a map. The sky is the one place he never learned to write.' } },
  { id: 'como', city: 'Columbia', estate: 'ASH HILL', lon: -92.46, lat: 38.90, rwy: 270, accent: '#facc15', stone: 'brick_red', trim: 0xe5c07b,
    approach: 'Columbia Approach', center: 'Kansas City Center',
    chapter: { title: 'THE ASH DEED', text: 'Six columns survived the fire of 1892. So did this deed, folded inside Howard\'s book with the edges burned. Ash Hill is yours: the sheep on the south pasture, the coop by the gate, the strip that points you to either river. Columbia sits in the middle of everything. So do you, now.' } },
  { id: 'jc', city: 'Jefferson City', estate: 'CAPITOL BLUFF', lon: -92.05, lat: 38.53, rwy: 270, accent: '#cbd5e1', stone: 'limestone', trim: 0xe2e8f0,
    approach: 'Columbia Approach', center: 'Kansas City Center',
    chapter: { title: 'THE WALLS DEED', text: 'From the bluff you can see the Capitol dome and the long grey line of the Walls. Men inside those walls built half of this town, and Howard kept their names. The men of the 62nd and 65th built something else — Lincoln University — and nobody ever got that deed back from them. Now you have one of your own.' } },
  { id: 'stl', city: 'St. Louis', estate: 'RIVER HOUSE', lon: -90.62, lat: 38.70, rwy: 270, accent: '#38bdf8', stone: 'brick_red', trim: 0xc9a227,
    approach: 'St. Louis Approach', center: 'Kansas City Center',
    chapter: { title: 'THE RIVER DEED', text: 'Howard kept his first ledger on the Mississippi, and this land was on the first page. River House is yours — the stables, the long lawn, the strip that faces home. When you fly in over the Arch at dusk you can see the whole river at once. It cannot hold your name anymore.' } },
];
export const ESTATE = Object.fromEntries(ESTATES.map((e) => [e.id, e]));
for (const e of ESTATES) Object.assign(e, geo(e.lon, e.lat));

/** Runway in flight-world coords: centre, landing heading (radians, clockwise from north), length. */
export function runwayOf(e) { return { x: e.x, z: e.z - 320, heading: e.rwy * Math.PI / 180, length: 1200, width: 30, ident: String(Math.round(e.rwy / 10)).padStart(2, '0'), recip: String(Math.round(((e.rwy + 180) % 360) / 10)).padStart(2, '0') }; }

/** Cities, rivers and the interstate for the flight map (lon/lat). */
export const CITIES = [
  { id: 'kc', name: 'KANSAS CITY', lon: -94.5833, lat: 39.0997, size: 1 },
  { id: 'como', name: 'COLUMBIA', lon: -92.3289, lat: 38.9517, size: 0.35 },
  { id: 'jc', name: 'JEFFERSON CITY', lon: -92.1735, lat: 38.5767, size: 0.3 },
  { id: 'stl', name: 'ST. LOUIS', lon: -90.1915, lat: 38.6270, size: 1 },
];
export const MISSOURI_RIVER = [[-94.62, 39.12], [-94.2, 39.2], [-93.88, 39.19], [-93.3, 39.22], [-92.84, 39.23], [-92.74, 38.98], [-92.56, 38.97], [-92.33, 38.8], [-92.17, 38.58], [-91.8, 38.6], [-91.44, 38.71], [-91.01, 38.56], [-90.7, 38.68], [-90.48, 38.78], [-90.12, 38.81]];
export const MISSISSIPPI = [[-90.6, 39.4], [-90.35, 39.05], [-90.12, 38.81], [-90.18, 38.63], [-90.26, 38.45], [-90.37, 38.2]];
export const I70 = [[-94.6, 39.06], [-94.2, 39.0], [-93.5, 38.98], [-92.9, 38.96], [-92.33, 38.96], [-91.8, 38.95], [-91.2, 38.82], [-90.75, 38.8], [-90.48, 38.78], [-90.2, 38.63]];

/* ---------------- deeds (in the Truth Ave save, beside your AFK) ---------------- */
const SAVE_KEY = 'bb-truth-ave-v1';
function load() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } }
function store(v) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); return true; } catch { return false; } }
export function deeds() { const v = load(); return { owned: Array.isArray(v.estates) ? v.estates.filter((id) => ESTATE[id]) : [], afk: Number(v.afk ?? 250) }; }
export function priceOf(id) { const d = deeds(); return d.owned.includes(id) ? 0 : d.owned.length === 0 ? 0 : DEED_PRICE; }
/** Claim or buy a deed. Returns { ok, reason, afk, owned }. */
export function buyDeed(id) {
  if (!ESTATE[id]) return { ok: false, reason: 'unknown' };
  const v = load(); v.estates = Array.isArray(v.estates) ? v.estates : []; if (v.afk === undefined) v.afk = 250;
  if (v.estates.includes(id)) return { ok: true, reason: 'owned', afk: v.afk, owned: v.estates };
  const cost = v.estates.length === 0 ? 0 : DEED_PRICE;
  if (v.afk < cost) return { ok: false, reason: 'afk', need: cost - v.afk, afk: v.afk, owned: v.estates };
  v.afk -= cost; v.estates.push(id); store(v);
  return { ok: true, reason: cost ? 'bought' : 'free', cost, afk: v.afk, owned: v.estates };
}
