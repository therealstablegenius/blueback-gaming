// Kansas City, street by street: one small JSON tile per ~440 m square, built from public federal data and cached,
// so every player shares one fetch instead of each browser querying the source.
//   streets    U.S. Census Bureau TIGERweb (public domain)
//   buildings  FEMA / Oak Ridge National Laboratory, USA Structures (CC BY 4.0): outline, measured height, use
//   addresses  U.S. DOT National Address Database (public domain): number, street, ZIP. No names, no owners, no parcels.
// Search uses the Census geocoder. Searches are never logged or stored here.
// Coordinates are whole millionths of a degree from the tile's south-west corner.
export const GRID = Object.freeze({lat0: 38.82, lon0: -94.784, dLat: 0.004, dLon: 0.005, rows: 145, cols: 88}); // same numbers as floor/kc-grid.js (tested)
// World extension (2026-12-27): keep all original KC tile keys, projection, and cache IDs.
// Extend east in the same lattice — the west leg joins the original grid; the east leg covers
// the I-70 corridor and STL metro. Must match floor/kc-grid.js onGrid reach exactly (tested).
const inMissouriExtension = (c: number, r: number) => c >= 88 && c <= 950 && r >= (c <= 400 ? 5 : -105) && r < 145;
// Chicago and Oklahoma extensions (2026-12-27): interstate bands + metro boxes, tile
// coordinates signed south/west of the KC origin. Must match floor/kc-grid.js exactly.
const segDist = (c: number, r: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((c - a[0]) * dx + (r - a[1]) * dy) / L2)); return Math.hypot(c - (a[0] + dx * t), r - (a[1] + dy * t)); };
const nearLine = (c: number, r: number, pts: number[][], w: number) => pts.some((p, i) => i > 0 && segDist(c, r, pts[i - 1], p) <= w);
const I55_LINE = [[916, -47], [973, -26], [1006, 37], [1028, 102], [1026, 240], [1074, 340], [1094, 341], [1159, 415], [1202, 460], [1222, 520], [1318, 623], [1317, 658], [1340, 676], [1408, 686], [1431, 723], [1430, 764]];
const I35_LINE = [[41, 69], [-11, 4], [-90, -52], [-157, -92], [-280, -104], [-433, -260], [-482, -286], [-511, -283], [-502, -633], [-529, -805], [-547, -839]];
const I44_LINE = [[-547, -839], [-530, -806], [-374, -769], [-264, -702], [-242, -667]];
const inChicagoExtension = (c: number, r: number) => (c >= 1350 && c <= 1475 && r >= 630 && r <= 905) || nearLine(c, r, I55_LINE, 22);
const inOklahomaExtension = (c: number, r: number) => (c >= -585 && c <= -435 && r >= -355 && r <= -210) || (c >= -645 && c <= -445 && r >= -910 && r <= -765) || (c >= -325 && c <= -155 && r >= -735 && r <= -595) || nearLine(c, r, I35_LINE, 22) || nearLine(c, r, I44_LINE, 22);
// Route 66 extension (2026-12-28): the Mother Road's band, its Kansas segment and
// the Kansas City joiner, with metro boxes at Springfield MO, Joplin, Amarillo,
// Albuquerque, Flagstaff and Santa Monica. Must match floor/kc-grid.js exactly.
const US66_LINE = [[1430, 764], [1431, 729], [1419, 699], [1388, 683], [1353, 673], [1325, 665], [1318, 632], [1302, 602], [1277, 575], [1253, 550], [1229, 525], [1216, 493], [1202, 461], [1176, 437], [1151, 420], [1138, 390], [1114, 363], [1087, 340], [1071, 317], [1050, 288], [1037, 257], [1027, 231], [1027, 195], [1027, 159], [1028, 123], [1020, 88], [1005, 56], [994, 25], [977, -7], [957, -32], [926, -46], [898, -51], [868, -70], [835, -79], [799, -83], [771, -102], [747, -126], [724, -151], [696, -173], [665, -192], [632, -205], [599, -217], [565, -221], [540, -243], [509, -256], [473, -264], [439, -269], [419, -299], [391, -323], [377, -356], [354, -380], [321, -392], [297, -403], [265, -407], [229, -409], [200, -429], [165, -437], [129, -436], [93, -435], [57, -435], [35, -455], [6, -475], [-18, -499], [-37, -528], [-68, -545], [-92, -571], [-119, -595], [-143, -620], [-172, -640], [-195, -665], [-230, -666], [-250, -682], [-274, -706], [-303, -727], [-331, -747], [-364, -761], [-398, -771], [-433, -779], [-467, -790], [-501, -799], [-533, -811], [-544, -840], [-577, -840], [-610, -830], [-645, -826], [-680, -823], [-714, -823], [-749, -823], [-783, -825], [-819, -826], [-852, -835], [-884, -847], [-918, -851], [-949, -861], [-970, -889], [-1003, -898], [-1039, -898], [-1074, -899], [-1109, -899], [-1145, -899], [-1179, -901], [-1212, -910], [-1247, -910], [-1280, -904], [-1315, -904], [-1350, -900], [-1383, -907], [-1416, -907], [-1451, -908], [-1486, -903], [-1520, -896], [-1554, -888], [-1589, -888], [-1623, -901], [-1656, -910], [-1689, -923], [-1723, -924], [-1755, -912], [-1789, -913], [-1817, -926], [-1851, -930], [-1885, -938], [-1920, -944], [-1952, -957], [-1984, -969], [-2018, -963], [-2053, -961], [-2088, -958], [-2123, -956], [-2158, -955], [-2193, -954], [-2229, -954], [-2263, -949], [-2295, -933], [-2325, -935], [-2357, -931], [-2381, -929], [-2413, -942], [-2447, -952], [-2481, -959], [-2511, -948], [-2545, -944], [-2577, -937], [-2607, -926], [-2630, -901], [-2646, -869], [-2679, -858], [-2712, -846], [-2744, -831], [-2778, -823], [-2810, -829], [-2838, -847], [-2861, -875], [-2893, -885], [-2921, -905], [-2952, -923], [-2985, -934], [-3016, -952], [-3050, -959], [-3078, -978], [-3109, -967], [-3144, -962], [-3177, -951], [-3209, -939], [-3243, -930], [-3278, -924], [-3310, -913], [-3344, -904], [-3375, -907], [-3406, -897], [-3440, -893], [-3474, -890], [-3506, -900], [-3540, -901], [-3575, -896], [-3607, -883], [-3640, -878], [-3673, -888], [-3704, -905], [-3737, -909], [-3770, -915], [-3805, -910], [-3839, -902], [-3863, -919], [-3867, -948], [-3871, -957], [-3873, -993], [-3892, -1020], [-3927, -1024], [-3957, -1017], [-3975, -987], [-4008, -987], [-4042, -995], [-4076, -1001], [-4111, -1005], [-4144, -1017], [-4177, -1025], [-4212, -1023], [-4246, -1026], [-4281, -1024], [-4314, -1015], [-4347, -1005], [-4382, -998], [-4417, -993], [-4448, -982], [-4467, -1007], [-4486, -1036], [-4502, -1067], [-4519, -1098], [-4540, -1123], [-4523, -1151], [-4503, -1178], [-4523, -1188], [-4558, -1189], [-4591, -1186], [-4625, -1187], [-4659, -1187], [-4692, -1191], [-4723, -1198], [-4743, -1203]];
const US66_KS_LINE = [[54, -434], [39, -434], [26, -437], [12, -438], [9, -451], [3, -463], [-7, -470], [-18, -474], [-19, -487]];
const US66_JOIN_LINE = [[41, 69], [47, 36], [52, 1], [69, -30], [86, -57], [88, -93], [87, -129], [86, -164], [82, -198], [88, -232], [94, -265], [98, -301], [96, -337], [98, -372], [91, -404], [65, -420], [54, -434]];
const inRoute66Extension = (c: number, r: number) => (c >= 280 && c <= 316 && r >= -422 && r <= -383) || (c >= 36 && c <= 72 && r >= -450 && r <= -418) || (c >= -1428 && c <= -1392 && r >= -922 && r <= -888) || (c >= -2015 && c <= -1950 && r >= -975 && r <= -905) || (c >= -2396 && c <= -2352 && r >= -955 && r <= -911) || (c >= -3392 && c <= -3356 && r >= -925 && r <= -891) || (c >= -4760 && c <= -4720 && r >= -1215 && r <= -1186) || nearLine(c, r, US66_LINE, 22) || nearLine(c, r, US66_KS_LINE, 22) || nearLine(c, r, US66_JOIN_LINE, 22);
export const onGrid = (c: number, r: number) => Number.isInteger(c) && Number.isInteger(r) && ((c >= 0 && r >= 0 && c < GRID.cols && r < GRID.rows) || inMissouriExtension(c, r) || inChicagoExtension(c, r) || inOklahomaExtension(c, r) || inRoute66Extension(c, r));
const TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer';
const FEMA = 'https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0/query';
const NAD = 'https://services.arcgis.com/xOi1kZaI0eWDREZv/ArcGIS/rest/services/Address_Points_from_National_Address_Database_view/FeatureServer/0/query';
const GEOCODER = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress';
const WEEK = 604800;
type Fetch = (url: string, init?: any) => Promise<Response>;
type Box = [number, number, number, number]; // west, south, east, north
export const tileBox = (c: number, r: number): Box => [GRID.lon0 + c * GRID.dLon, GRID.lat0 + r * GRID.dLat, GRID.lon0 + (c + 1) * GRID.dLon, GRID.lat0 + (r + 1) * GRID.dLat];

async function ask(f: Fetch, url: string, params: Record<string, string>, ms = 20000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await f(url + '?' + new URLSearchParams(params), {signal: ctl.signal, headers: {Accept: 'application/json'}});
    if (!res.ok) throw Error('source HTTP ' + res.status);
    const d: any = await res.json();
    if (d?.error) throw Error('source error ' + (d.error.code || ''));
    return d;
  } finally { clearTimeout(t); }
}
/** Every feature touching a box. No resultRecordCount: paging makes these nationwide layers sort and time out. */
export async function features(f: Fetch, url: string, box: Box, fields: string, depth = 0): Promise<any[]> {
  const d = await ask(f, url, {where: '1=1', geometry: box.map((n) => n.toFixed(6)).join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects', outSR: '4326', outFields: fields, geometryPrecision: '6', f: 'json'});
  if (!Array.isArray(d.features)) throw Error('source sent no features');
  if (!d.exceededTransferLimit) return d.features;
  if (depth >= 3) throw Error('too many features in one square');
  const [w, s, e, n] = box, x = (w + e) / 2, y = (s + n) / 2; // too dense for one answer: split in four
  return (await Promise.all(([[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]] as Box[]).map((b) => features(f, url, b, fields, depth + 1)))).flat();
}
const ROAD: Record<string, number> = {S1100: 1, S1200: 2, S1400: 3, S1630: 4, S1640: 5, S1730: 5, S1740: 5, S1780: 5}; // paths, stairs and bike trails are left out
const HYDRO = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Hydro/MapServer';
/** Areal water a boat can travel: rivers, lakes and ponds, reservoirs, bays, the sea. Swamp and
 *  marsh (H3040) are water on the map but not water a runabout travels, so they stay out. */
const WATER_AREA = new Set(['H3010', 'H3020', 'H3030', 'H3050', 'H5010']);
/** Linear water, with the width the client draws and floats it at (metres). A named river's
 *  centre line gets a stated width where Census has no areal outline for it; creeks run narrow.
 *  Widths are the map's convention, named as such — the areal outlines above are the true widths. */
const WATER_LINE: Record<string, number> = {H3010: 46, H3013: 14};
const SHORT: Record<string, string> = {North: 'N', South: 'S', East: 'E', West: 'W', Northeast: 'NE', Northwest: 'NW', Southeast: 'SE', Southwest: 'SW',
  Avenue: 'Ave', Street: 'St', Boulevard: 'Blvd', Road: 'Rd', Drive: 'Dr', Place: 'Pl', Court: 'Ct', Terrace: 'Ter', Lane: 'Ln', Parkway: 'Pkwy', Trafficway: 'Trfy', Circle: 'Cir', Highway: 'Hwy', Square: 'Sq', Trail: 'Trl'};
const title = (s: string) => s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

/** Clip a line to the box: a list of pieces, so neighbouring tiles meet at the edge and never draw a street twice. */
export function clipLine(line: number[][], [w, s, e, n]: Box): number[][][] {
  const out: number[][][] = []; let cur: number[][] = [];
  for (let i = 1; i < line.length; i++) {
    const [x1, y1] = line[i - 1], [x2, y2] = line[i], dx = x2 - x1, dy = y2 - y1; let a = 0, b = 1, ok = true;
    for (const [p, q] of [[-dx, x1 - w], [dx, e - x1], [-dy, y1 - s], [dy, n - y1]]) {
      if (p === 0) { if (q < 0) ok = false; } else { const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t); }
    }
    if (!ok || a >= b) { if (cur.length > 1) out.push(cur); cur = []; continue; }
    const A = [x1 + dx * a, y1 + dy * a], B = [x1 + dx * b, y1 + dy * b];
    if (!cur.length || a > 0) { if (cur.length > 1) out.push(cur); cur = [A]; }
    cur.push(B); if (b < 1) { out.push(cur); cur = []; }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}
const ringArea = (r: number[][]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };

/** Clip a polygon ring to the box (Sutherland–Hodgman), so neighbouring tiles meet at the
 *  edge and never draw the same water twice. Returns the open ring (no repeated last point). */
export function clipRing(ring: number[][], [w, s, e, n]: Box): number[][] {
  let poly = ring.slice(0, -1);
  const cut = (inside: (p: number[]) => boolean, cross: (a: number[], b: number[]) => number[]) => {
    const out: number[][] = [];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[j], b = poly[i];
      if (inside(b)) { if (!inside(a)) out.push(cross(a, b)); out.push(b); }
      else if (inside(a)) out.push(cross(a, b));
    }
    poly = out;
  };
  const across = (axis: number, v: number) => (a: number[], b: number[]) => { const t = (v - a[axis]) / (b[axis] - a[axis] || 1e-12); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  cut((p) => p[0] >= w, across(0, w)); cut((p) => p[0] <= e, across(0, e));
  cut((p) => p[1] >= s, across(1, s)); cut((p) => p[1] <= n, across(1, n));
  return poly;
}

export async function buildTile(c: number, r: number, f: Fetch) {
  const box = tileBox(c, r), [w, s, e, n] = box, inside = (x: number, y: number) => x >= w && x < e && y >= s && y < n;
  const q = (x: number, y: number) => [Math.round((x - w) * 1e6), Math.round((y - s) * 1e6)];
  const [roads, homes, points, hydro] = await Promise.allSettled([
    Promise.all([2, 6, 8].map((l) => features(f, `${TIGER}/${l}/query`, box, 'NAME,MTFCC,OID'))).then((a) => a.flat()),
    features(f, FEMA, box, 'OCC_CLS,PRIM_OCC,HEIGHT'),
    features(f, NAD, box, 'Add_Number,AddNum_Suf,St_PreDir,St_Name,St_PosTyp,Zip_Code'),
    Promise.all([features(f, `${HYDRO}/1/query`, box, 'NAME,MTFCC,OID'), features(f, `${HYDRO}/0/query`, box, 'NAME,MTFCC,OID')]),
  ]);
  const t: any = {v: 1, c, r, s: [], b: [], a: [], n: [], w: [], wl: [], missing: []};
  if (roads.status === 'fulfilled') {
    const seen = new Set();
    for (const {attributes: a, geometry: g} of roads.value) {
      const k = ROAD[a?.MTFCC]; if (!k || !g?.paths || seen.has(a.OID)) continue; seen.add(a.OID);
      for (const path of g.paths) for (const piece of clipLine(path, box)) t.s.push([String(a.NAME || '').replace(/^I- /, 'I-').slice(0, 60), k, piece.flatMap(([x, y]) => q(x, y))]);
    }
  } else t.missing.push('streets');
  if (homes.status === 'fulfilled') for (const {attributes: a, geometry: g} of homes.value) {
    if (!g?.rings?.length) continue; const sign = Math.sign(ringArea(g.rings[0]));
    for (const ring of g.rings) {
      if (ring.length < 4 || Math.sign(ringArea(ring)) !== sign) continue; // holes turn the other way
      const p = ring.slice(0, -1), mx = p.reduce((m: number, v: number[]) => m + v[0], 0) / p.length, my = p.reduce((m: number, v: number[]) => m + v[1], 0) / p.length;
      if (inside(mx, my)) t.b.push([a.HEIGHT > 0 ? Math.round(a.HEIGHT * 10) : 0, a.OCC_CLS === 'Residential' ? (/Multi/.test(a.PRIM_OCC) ? 2 : 1) : a.OCC_CLS === 'Industrial' ? 4 : a.OCC_CLS === 'Commercial' ? 3 : 5, p.flatMap(([x, y]: number[]) => q(x, y))]);
    }
  } else t.missing.push('buildings');
  if (points.status === 'fulfilled') {
    const names = new Map<string, number>(), seen = new Set();
    for (const {attributes: a, geometry: g} of points.value) {
      if (!g || !(a.Add_Number > 0) || !a.St_Name || !inside(g.x, g.y)) continue;
      const street = [SHORT[a.St_PreDir] || a.St_PreDir, title(String(a.St_Name)), SHORT[a.St_PosTyp] || a.St_PosTyp].filter(Boolean).join(' ').slice(0, 60);
      const num = a.Add_Number + (a.AddNum_Suf ? String(a.AddNum_Suf).trim().slice(0, 6) : ''), [x, y] = q(g.x, g.y), key = num + '|' + street + '|' + x + '|' + y;
      if (seen.has(key)) continue; seen.add(key);
      if (!names.has(street)) names.set(street, t.n.push(street) - 1);
      t.a.push([num, names.get(street), x, y, /^\d{5}/.test(a.Zip_Code || '') ? +a.Zip_Code.slice(0, 5) : 0]);
    }
  } else t.missing.push('addresses');
  if (hydro.status === 'fulfilled') {
    const [areal, linear] = hydro.value, seenW = new Set();
    for (const {attributes: a, geometry: g} of areal) {
      if (!WATER_AREA.has(a?.MTFCC) || !g?.rings?.length || seenW.has(a.OID)) continue; seenW.add(a.OID);
      const sign = Math.sign(ringArea(g.rings[0]));
      for (const ring of g.rings) {
        if (ring.length < 4 || Math.sign(ringArea(ring)) !== sign) continue; // holes (islands) turn the other way; they stay land
        const clipped = clipRing(ring, box); if (clipped.length >= 3) t.w.push([String(a.NAME || '').slice(0, 60), clipped.flatMap(([x, y]) => q(x, y))]);
      }
    }
    for (const {attributes: a, geometry: g} of linear) {
      const width = WATER_LINE[a?.MTFCC]; if (!width || !g?.paths || seenW.has(a.OID)) continue; seenW.add(a.OID);
      for (const path of g.paths) for (const piece of clipLine(path, box)) t.wl.push([String(a.NAME || '').slice(0, 60), width, piece.flatMap(([x, y]) => q(x, y))]);
    }
  } else t.missing.push('water');
  return t;
}

/** "2701 Prospect Ave" → the Census geocoder. "27th & Prospect" → a corner the two streets share. */
export async function findPlace(raw: string, f: Fetch) {
  const text = String(raw || '').replace(/[^\p{L}\p{N} .,&/'#-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
  const inKC = (x: number, y: number) => onGrid(Math.floor((x - GRID.lon0) / GRID.dLon + 1e-9), Math.floor((y - GRID.lat0) / GRID.dLat + 1e-9));
  // Named-city searches: each world city gets its own corner-search box and geocoder
  // suffix, the pattern St. Louis set. No city named: Kansas City, as before.
  const CITIES: {re: RegExp, strip: RegExp, box: number[], suffix: string}[] = [
    {re: /(?:,\s*|\b)(?:st\.?\s*louis|saint louis)\b/i, strip: /,\s*(?:st\.?\s*louis|saint louis).*$/i, box: [-90.75, 38.40, -90.10, 39.00], suffix: 'St. Louis, MO'},
    {re: /(?:,\s*|\b)chicago\b/i, strip: /,\s*chicago.*$/i, box: [-88.05, 41.45, -87.45, 42.05], suffix: 'Chicago, IL'},
    {re: /(?:,\s*|\b)oklahoma city\b/i, strip: /,\s*oklahoma city.*$/i, box: [-97.85, 35.30, -97.15, 35.65], suffix: 'Oklahoma City, OK'},
    {re: /(?:,\s*|\b)tulsa\b/i, strip: /,\s*tulsa.*$/i, box: [-96.35, 35.95, -95.65, 36.35], suffix: 'Tulsa, OK'},
    {re: /(?:,\s*|\b)wichita\b/i, strip: /,\s*wichita.*$/i, box: [-97.55, 37.55, -97.10, 37.85], suffix: 'Wichita, KS'},
    // Route 66 country (2026-12-28): the Mother Road's towns get their own boxes and
    // suffixes, the same pattern. Springfield and Miami are state-qualified — both
    // names live in two states on this map.
    {re: /(?:,\s*|\b)joplin\b/i, strip: /,\s*joplin.*$/i, box: [-94.65, 37.00, -94.38, 37.17], suffix: 'Joplin, MO'},
    {re: /(?:,\s*|\b)springfield\s*(?:,\s*|\s)(?:mo|missouri)\b/i, strip: /,\s*springfield.*$/i, box: [-93.42, 37.12, -93.17, 37.30], suffix: 'Springfield, MO'},
    {re: /(?:,\s*|\b)galena\b/i, strip: /,\s*galena.*$/i, box: [-94.68, 37.05, -94.60, 37.10], suffix: 'Galena, KS'},
    {re: /(?:,\s*|\b)baxter springs\b/i, strip: /,\s*baxter springs.*$/i, box: [-94.78, 36.99, -94.69, 37.05], suffix: 'Baxter Springs, KS'},
    {re: /(?:,\s*|\b)miami\s*(?:,\s*|\s)(?:ok|oklahoma)\b/i, strip: /,\s*miami.*$/i, box: [-94.92, 36.84, -94.83, 36.91], suffix: 'Miami, OK'},
    {re: /(?:,\s*|\b)amarillo\b/i, strip: /,\s*amarillo.*$/i, box: [-101.95, 35.12, -101.72, 35.28], suffix: 'Amarillo, TX'},
    {re: /(?:,\s*|\b)tucumcari\b/i, strip: /,\s*tucumcari.*$/i, box: [-103.77, 35.14, -103.69, 35.20], suffix: 'Tucumcari, NM'},
    {re: /(?:,\s*|\b)albuquerque\b/i, strip: /,\s*albuquerque.*$/i, box: [-106.78, 34.99, -106.52, 35.19], suffix: 'Albuquerque, NM'},
    {re: /(?:,\s*|\b)gallup\b/i, strip: /,\s*gallup.*$/i, box: [-108.78, 35.49, -108.70, 35.56], suffix: 'Gallup, NM'},
    {re: /(?:,\s*|\b)flagstaff\b/i, strip: /,\s*flagstaff.*$/i, box: [-111.76, 35.11, -111.54, 35.27], suffix: 'Flagstaff, AZ'},
    {re: /(?:,\s*|\b)kingman\b/i, strip: /,\s*kingman.*$/i, box: [-114.12, 34.98, -114.02, 35.06], suffix: 'Kingman, AZ'},
    {re: /(?:,\s*|\b)barstow\b/i, strip: /,\s*barstow.*$/i, box: [-117.08, 34.86, -116.96, 34.93], suffix: 'Barstow, CA'},
    {re: /(?:,\s*|\b)san bernardino\b/i, strip: /,\s*san bernardino.*$/i, box: [-117.36, 34.05, -117.22, 34.17], suffix: 'San Bernardino, CA'},
    {re: /(?:,\s*|\b)santa monica\b/i, strip: /,\s*santa monica.*$/i, box: [-118.60, 33.95, -118.36, 34.09], suffix: 'Santa Monica, CA'},
  ];
  const city = CITIES.find((c) => c.re.test(text));
  const corner = (city ? text.replace(city.strip, '') : text).split(/\s*(?:&|\/|\band\b|\bat\b)\s*/i).filter(Boolean);
  if (corner.length === 2 && !/^\d+\s+\D/.test(corner[0])) {
    const base = corner.map((s) => s.replace(/,.*$/, '').replace(/^(n|s|e|w|north|south|east|west|the)\.?\s+/i, '').replace(/\s+(st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|pl|place|ter|terrace|ct|court|ln|lane|pkwy|parkway|trfy|trafficway)\.?$/i, '').replace(/[^\p{L}\p{N} -]/gu, '').toUpperCase().trim());
    if (base.every(Boolean)) {
      const d = await ask(f, `${TIGER}/8/query`, {where: `UPPER(BASENAME) IN ('${base[0]}','${base[1]}')`, geometry: (city ? city.box : [GRID.lon0, GRID.lat0, GRID.lon0 + GRID.cols * GRID.dLon, GRID.lat0 + GRID.rows * GRID.dLat]).map((v) => v.toFixed(4)).join(','),
        geometryType: 'esriGeometryEnvelope', inSR: '4326', outSR: '4326', outFields: 'NAME,BASENAME', geometryPrecision: '6', f: 'json'});
      const first = new Map<string, string>(), hits: any[] = [], had = new Set();
      for (const x of d.features || []) if (x.attributes.BASENAME.toUpperCase() === base[0]) for (const p of x.geometry.paths) for (const v of p) first.set(v.join(), x.attributes.NAME);
      for (const x of d.features || []) if (x.attributes.BASENAME.toUpperCase() === base[1]) for (const p of x.geometry.paths) for (const v of p) {
        const a = first.get(v.join()), label = a + ' & ' + x.attributes.NAME; if (a && inKC(v[0], v[1]) && !had.has(label)) { had.add(label); hits.push({label, lon: v[0], lat: v[1], kind: 'corner'}); }
      }
      return hits.slice(0, 6);
    }
  }
  if (!/^\d/.test(text)) return [];
  const d = await ask(f, GEOCODER, {address: /,/.test(text) ? text : text + ', ' + (city ? city.suffix : 'Kansas City, MO'), benchmark: 'Public_AR_Current', format: 'json'}, 12000);
  return (d.result?.addressMatches || []).filter((m: any) => inKC(m.coordinates.x, m.coordinates.y)).slice(0, 6)
    .map((m: any) => ({label: title(m.matchedAddress).replace(/, Mo,/, ', MO'), lon: +m.coordinates.x.toFixed(6), lat: +m.coordinates.y.toFixed(6), kind: 'address'}));
}

const pending = new Map<string, Promise<any>>();
const hits = new Map<string, number[]>();
function busy(ip: string, now = Date.now()) { // searches only: 30 a minute each
  const a = (hits.get(ip) || []).filter((t) => now - t < 60000); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 30;
}
const json = (body: any, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff'}});

// Missouri's 2023-2024 six-inch aerial survey (MSDIS, for the Missouri Hazard Information Center): free to the public.
const SURVEY = 'https://stateimagery.msdis.missouri.edu/arcgis/rest/services/Missouri_6inch_Statewide_2023_2024_Dynamic/ImageServer/exportImage';
const MONTH = 2592000;
/** GET /api/kc/photo/:col/:row?w=1000|2000. One square's picture, asked of the state once a month at most and kept here. The size has the
 * square's own proportions (5 by 4), because the service widens the area it shows when they differ. */
async function roofPhoto(request: Request, url: URL, f: Fetch, opt: {cache?: any, waitUntil?: (p: Promise<any>) => void}): Promise<Response> {
  const m = /^\/api\/kc\/photo\/(\d{1,3})\/(-?\d{1,3})$/.exec(url.pathname), w = url.searchParams.get('w') === '2000' ? 2000 : 1000;
  if (!m || !onGrid(+m[1], +m[2])) return json({error: 'outside the Missouri map grid'}, 404);
  if (request.method !== 'GET') return json({error: 'method'}, 405);
  const key = `${url.origin}/api/kc/photo/${+m[1]}/${+m[2]}?w=${w}&v=1`, saved = await opt.cache?.match(key); if (saved) return saved;
  let job = pending.get(key);
  if (!job) {
    job = (async () => {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
      try {
        const res = await f(SURVEY + '?' + new URLSearchParams({bbox: tileBox(+m[1], +m[2]).map((n) => n.toFixed(6)).join(','), bboxSR: '4326', imageSR: '4326', size: `${w},${w * 4 / 5}`, format: 'jpg', compressionQuality: '80', interpolation: 'RSP_BilinearInterpolation', f: 'image'}), {signal: ctl.signal, headers: {Accept: 'image/jpeg'}});
        const bytes = new Uint8Array(await res.arrayBuffer()); if (!res.ok || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.length < 2000 || bytes.length > 8e6) throw Error('no picture'); return bytes; // errors come back as text with status 200
      } finally { clearTimeout(t); }
    })().finally(() => pending.delete(key)); pending.set(key, job);
  }
  try {
    const res = new Response(await job, {headers: {'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=' + MONTH, 'X-Content-Type-Options': 'nosniff'}});
    if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; } return res;
  } catch { return json({error: 'picture unavailable'}, 502); }
}

/** GET /api/kc/tile/:col/:row and POST /api/kc/find {q}. Returns null for any other path. */
export async function kcMap(request: Request, opt: {fetch?: Fetch, cache?: any, waitUntil?: (p: Promise<any>) => void, realKey?: string} = {}): Promise<Response | null> {
  const url = new URL(request.url), f: Fetch = opt.fetch || ((u, i) => fetch(u, i));
  if (!url.pathname.startsWith('/api/kc/')) return null;
  if (url.pathname === '/api/kc/find') {
    if (request.method !== 'POST') return json({error: 'method'}, 405);
    if (busy(request.headers.get('CF-Connecting-IP') || 'local')) return json({error: 'slow down'}, 429);
    const text = await request.text(); if (text.length > 400) return json({error: 'too long'}, 413);
    let q = ''; try { q = JSON.parse(text).q; } catch { return json({error: 'bad request'}, 400); }
    try { return json({places: await findPlace(q, f)}); } catch { return json({error: 'search source unavailable'}, 502); }
  }
  // The browser key for Google's photo tiles. Google's own design puts it in the page; it is locked to this site and capped per day in Google Cloud.
  if (url.pathname === '/api/kc/real') return request.method === 'GET' ? json({key: /^AIza[\w-]{35}$/.test(opt.realKey || '') ? opt.realKey : null}) : json({error: 'method'}, 405);
  if (url.pathname.startsWith('/api/kc/photo/')) return roofPhoto(request, url, f, opt);
  const m = /^\/api\/kc\/tile\/(-?\d{1,4})\/(-?\d{1,4})$/.exec(url.pathname);
  if (!m || !onGrid(+m[1], +m[2])) return json({error: 'outside the Missouri map grid'}, 404);
  if (request.method !== 'GET') return json({error: 'method'}, 405);
  const key = `${url.origin}/api/kc/tile/${+m[1]}/${+m[2]}?v=2`, saved = await opt.cache?.match(key);
  if (saved) return saved;
  let job = pending.get(key);
  if (!job) { job = buildTile(+m[1], +m[2], f).finally(() => pending.delete(key)); pending.set(key, job); }
  const tile = await job;
  if (tile.missing.length === 4) return json({error: 'map sources unavailable'}, 502);
  if (tile.missing.length) return json(tile, 200, 'public, max-age=60'); // a source was down: try again soon, never keep a half tile
  const res = json(tile, 200, 'public, max-age=' + WEEK);
  if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; }
  return res;
}
