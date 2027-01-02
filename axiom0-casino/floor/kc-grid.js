/**
 * Kansas City by the block — tile grid, real districts and the geometry of real buildings. No DOM, no Three.js.
 * Tiles come from /api/kc/tile (src/kc-tiles.ts): Census streets, FEMA/ORNL building outlines and heights, DOT addresses.
 * REAL: where every street runs, each building's outline, position, use and measured height, and the address points.
 * OURS: street widths, wall materials and colours, roof pitch, porches and chimneys, and a plain house at every address point
 *   that has no building outline (Howard, 2026-12-22: "put houses at every address"). Those are marked made: true; a vacant lot reads the same.
 */
export const GRID = Object.freeze({ lat0: 38.82, lon0: -94.784, dLat: 0.004, dLon: 0.005, rows: 145, cols: 88 });
/** Truth Ave's own hand-built mission map. It sits exactly on tile edges, so the live city starts where it stops. */
export const CORE = Object.freeze({ c0: 44, c1: 47, r0: 67, r1: 73 });
export const inCore = (c, r) => c >= CORE.c0 && c <= CORE.c1 && r >= CORE.r0 && r <= CORE.r1;
export const DISTRICTS = Object.freeze([
  ['18th-vine', '18th & Vine', 39.091232, -94.563359], ['27th-prospect', '27th & Prospect', 39.077094, -94.55248], ['35th-prospect', '35th & Prospect', 39.06262, -94.55324],
  ['ivanhoe', 'Ivanhoe', 39.0585, -94.559], ['oak-park', 'Oak Park', 39.055, -94.543], ['blue-hills', 'Blue Hills', 39.029, -94.556],
  ['northeast', 'Historic Northeast', 39.111, -94.54], ['city-hall', 'Downtown · City Hall', 39.0998, -94.5783], ['river-market', 'River Market', 39.109, -94.582],
  ['westport', 'Westport', 39.054, -94.594], ['plaza', 'Country Club Plaza', 39.042, -94.593], ['crossroads', 'Crossroads', 39.0912, -94.5815],
  ['west-bottoms', 'West Bottoms', 39.0965, -94.6025], ['hyde-park', 'Hyde Park', 39.0668, -94.5782], ['volker', 'Volker · W 39th', 39.0575, -94.5935],
  ['pendleton', 'Pendleton Heights', 39.1082, -94.552], ['brookside', 'Brookside', 39.0225, -94.588],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));

export function tileAt(lat, lon) { return { c: Math.floor((lon - GRID.lon0) / GRID.dLon + 1e-9), r: Math.floor((lat - GRID.lat0) / GRID.dLat + 1e-9) }; }
// World extension (Howard, 2026-12-27: "kc-3d should go to St. Louis then Chicago afterwards
// Oklahoma"): the KC lattice, its tile keys, projection and cache IDs never move — new country
// is admitted east in the same lattice. The west leg joins the original grid; the east leg
// covers the I-70 corridor and the St. Louis metro. Same pattern admits the next regions:
// add a band here and in src/kc-tiles.ts (the two onGrid copies are tested identical in reach).
const inMissouriExtension = (c, r) => c >= 88 && c <= 950 && r >= (c <= 400 ? 5 : -105) && r < 145;
// Chicago and Oklahoma (Howard, 2026-12-27, after St. Louis): the same lattice, admitted
// the same way — a band around each interstate's real line plus a metro box at each
// destination. The anchor points below are tiles on the roads' own routed centerlines
// (the named cities among them), close enough together that the band hugs the road:
// every centerline sample sits within 10 tiles of the line, and the band runs 22 wide.
// Tile coordinates run negative south and west of the KC origin; nothing already
// admitted changes.
const segDist = (c, r, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((c - a[0]) * dx + (r - a[1]) * dy) / L2)); return Math.hypot(c - (a[0] + dx * t), r - (a[1] + dy * t)); };
const nearLine = (c, r, pts, w) => pts.some((p, i) => i > 0 && segDist(c, r, pts[i - 1], p) <= w);
const I55_LINE = [[916, -47], [973, -26], [1006, 37], [1028, 102], [1026, 240], [1074, 340], [1094, 341], [1159, 415], [1202, 460], [1222, 520], [1318, 623], [1317, 658], [1340, 676], [1408, 686], [1431, 723], [1430, 764]]; // the I-55 centerline's own tiles: St. Louis, Springfield IL, Bloomington, Joliet, Chicago
const I35_LINE = [[41, 69], [-11, 4], [-90, -52], [-157, -92], [-280, -104], [-433, -260], [-482, -286], [-511, -283], [-502, -633], [-529, -805], [-547, -839]]; // the I-35 centerline's own tiles: Kansas City, Ottawa, Emporia, Wichita, Perry, Oklahoma City
const I44_LINE = [[-547, -839], [-530, -806], [-374, -769], [-264, -702], [-242, -667]]; // the I-44 centerline's own tiles: Oklahoma City, Stroud, Tulsa
const inChicagoExtension = (c, r) => (c >= 1350 && c <= 1475 && r >= 630 && r <= 905) || nearLine(c, r, I55_LINE, 22);
const inOklahomaExtension = (c, r) => (c >= -585 && c <= -435 && r >= -355 && r <= -210) || (c >= -645 && c <= -445 && r >= -910 && r <= -765) || (c >= -325 && c <= -155 && r >= -735 && r <= -595) || nearLine(c, r, I35_LINE, 22) || nearLine(c, r, I44_LINE, 22);
// Route 66 (Howard, 2026-12-28: "Create a Route 66 end to end driving experience"):
// the Mother Road admitted the same way — a band around its routed centerline
// (us66-route.js: Chicago to Santa Monica on the drivable modern shadow, I-55 /
// I-44 / I-40 / I-15 / I-10; worst route sample 11 tiles off the anchor line,
// band 22 wide) plus metro boxes at the stops the road makes cities of. Two
// more lines ride the same construction: the Kansas segment (the historic
// alignment itself — Joplin, Galena, Baxter Springs, Miami) and the Kansas City
// joiner (I-49 to Joplin; Kansas City is not a Route 66 town, it joins the road
// at Joplin). East of Oklahoma City the line runs through country the earlier
// extensions already admitted; nothing already admitted changes.
const US66_LINE = [[1430, 764], [1431, 729], [1419, 699], [1388, 683], [1353, 673], [1325, 665], [1318, 632], [1302, 602], [1277, 575], [1253, 550], [1229, 525], [1216, 493], [1202, 461], [1176, 437], [1151, 420], [1138, 390], [1114, 363], [1087, 340], [1071, 317], [1050, 288], [1037, 257], [1027, 231], [1027, 195], [1027, 159], [1028, 123], [1020, 88], [1005, 56], [994, 25], [977, -7], [957, -32], [926, -46], [898, -51], [868, -70], [835, -79], [799, -83], [771, -102], [747, -126], [724, -151], [696, -173], [665, -192], [632, -205], [599, -217], [565, -221], [540, -243], [509, -256], [473, -264], [439, -269], [419, -299], [391, -323], [377, -356], [354, -380], [321, -392], [297, -403], [265, -407], [229, -409], [200, -429], [165, -437], [129, -436], [93, -435], [57, -435], [35, -455], [6, -475], [-18, -499], [-37, -528], [-68, -545], [-92, -571], [-119, -595], [-143, -620], [-172, -640], [-195, -665], [-230, -666], [-250, -682], [-274, -706], [-303, -727], [-331, -747], [-364, -761], [-398, -771], [-433, -779], [-467, -790], [-501, -799], [-533, -811], [-544, -840], [-577, -840], [-610, -830], [-645, -826], [-680, -823], [-714, -823], [-749, -823], [-783, -825], [-819, -826], [-852, -835], [-884, -847], [-918, -851], [-949, -861], [-970, -889], [-1003, -898], [-1039, -898], [-1074, -899], [-1109, -899], [-1145, -899], [-1179, -901], [-1212, -910], [-1247, -910], [-1280, -904], [-1315, -904], [-1350, -900], [-1383, -907], [-1416, -907], [-1451, -908], [-1486, -903], [-1520, -896], [-1554, -888], [-1589, -888], [-1623, -901], [-1656, -910], [-1689, -923], [-1723, -924], [-1755, -912], [-1789, -913], [-1817, -926], [-1851, -930], [-1885, -938], [-1920, -944], [-1952, -957], [-1984, -969], [-2018, -963], [-2053, -961], [-2088, -958], [-2123, -956], [-2158, -955], [-2193, -954], [-2229, -954], [-2263, -949], [-2295, -933], [-2325, -935], [-2357, -931], [-2381, -929], [-2413, -942], [-2447, -952], [-2481, -959], [-2511, -948], [-2545, -944], [-2577, -937], [-2607, -926], [-2630, -901], [-2646, -869], [-2679, -858], [-2712, -846], [-2744, -831], [-2778, -823], [-2810, -829], [-2838, -847], [-2861, -875], [-2893, -885], [-2921, -905], [-2952, -923], [-2985, -934], [-3016, -952], [-3050, -959], [-3078, -978], [-3109, -967], [-3144, -962], [-3177, -951], [-3209, -939], [-3243, -930], [-3278, -924], [-3310, -913], [-3344, -904], [-3375, -907], [-3406, -897], [-3440, -893], [-3474, -890], [-3506, -900], [-3540, -901], [-3575, -896], [-3607, -883], [-3640, -878], [-3673, -888], [-3704, -905], [-3737, -909], [-3770, -915], [-3805, -910], [-3839, -902], [-3863, -919], [-3867, -948], [-3871, -957], [-3873, -993], [-3892, -1020], [-3927, -1024], [-3957, -1017], [-3975, -987], [-4008, -987], [-4042, -995], [-4076, -1001], [-4111, -1005], [-4144, -1017], [-4177, -1025], [-4212, -1023], [-4246, -1026], [-4281, -1024], [-4314, -1015], [-4347, -1005], [-4382, -998], [-4417, -993], [-4448, -982], [-4467, -1007], [-4486, -1036], [-4502, -1067], [-4519, -1098], [-4540, -1123], [-4523, -1151], [-4503, -1178], [-4523, -1188], [-4558, -1189], [-4591, -1186], [-4625, -1187], [-4659, -1187], [-4692, -1191], [-4723, -1198], [-4743, -1203]]; // the Route 66 centerline's own tiles: Chicago, Joliet, Springfield IL, St. Louis, Springfield MO, Joplin, Tulsa, Oklahoma City, Amarillo, Tucumcari, Albuquerque, Gallup, Flagstaff, Kingman, Barstow, San Bernardino, Santa Monica
const US66_KS_LINE = [[54, -434], [39, -434], [26, -437], [12, -438], [9, -451], [3, -463], [-7, -470], [-18, -474], [-19, -487]]; // the Kansas segment's own tiles: Joplin, Galena, Baxter Springs, Miami
const US66_JOIN_LINE = [[41, 69], [47, 36], [52, 1], [69, -30], [86, -57], [88, -93], [87, -129], [86, -164], [82, -198], [88, -232], [94, -265], [98, -301], [96, -337], [98, -372], [91, -404], [65, -420], [54, -434]]; // the I-49 joiner's own tiles: Kansas City to Joplin
const inRoute66Extension = (c, r) => (c >= 280 && c <= 316 && r >= -422 && r <= -383) || (c >= 36 && c <= 72 && r >= -450 && r <= -418) || (c >= -1428 && c <= -1392 && r >= -922 && r <= -888) || (c >= -2015 && c <= -1950 && r >= -975 && r <= -905) || (c >= -2396 && c <= -2352 && r >= -955 && r <= -911) || (c >= -3392 && c <= -3356 && r >= -925 && r <= -891) || (c >= -4760 && c <= -4720 && r >= -1215 && r <= -1186) || nearLine(c, r, US66_LINE, 22) || nearLine(c, r, US66_KS_LINE, 22) || nearLine(c, r, US66_JOIN_LINE, 22);
export const onGrid = (c, r) => Number.isInteger(c) && Number.isInteger(r) && ((c >= 0 && r >= 0 && c < GRID.cols && r < GRID.rows) || inMissouriExtension(c, r) || inChicagoExtension(c, r) || inOklahomaExtension(c, r) || inRoute66Extension(c, r));
export const cityAt = (lat, lon) => lat >= 41.3 && lon >= -88.1 ? 'CHI' : lat >= 35.85 && lat < 36.5 && lon >= -96.45 && lon < -95.5 ? 'TULSA' : lat < 35.85 && lat >= 34.9 && lon <= -96.95 ? 'OKC' : lat >= 37.3 && lat < 38.05 && lon <= -96.9 && lon >= -97.75 ? 'WICHITA' : lon >= -90.75 && lat < 40.0 ? 'STL' : lon <= -94.344 ? 'KC' : 'CORRIDOR';
export const STL_DISTRICTS = Object.freeze([
  ['stl-downtown', 'St. Louis · Downtown', 38.631, -90.196], ['stl-old-north', 'St. Louis · Old North', 38.653, -90.200], ['stl-central-west-end', 'St. Louis · Central West End', 38.644, -90.261], ['stl-grand-center', 'St. Louis · Grand Center', 38.640, -90.231], ['stl-soulard', 'St. Louis · Soulard', 38.610, -90.207], ['stl-tower-grove', 'St. Louis · Tower Grove', 38.606, -90.251], ['stl-the-hill', 'St. Louis · The Hill', 38.615, -90.274], ['stl-baden', 'St. Louis · Baden', 38.706, -90.234], ['stl-the-ville', 'St. Louis · The Ville', 38.662, -90.242], ['stl-carondelet', 'St. Louis · Carondelet', 38.561, -90.249],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
/** Towns on the I-70 drive east: real places on the corridor, in driving order from KC. */
export const CORRIDOR_TOWNS = Object.freeze([
  ['town-odessa', 'Odessa', 38.9925, -93.8309], ['town-higginsville', 'Higginsville', 39.0723, -93.7238], ['town-sweet-springs', 'Sweet Springs', 38.9637, -93.4143], ['town-marshall', 'Marshall', 39.1231, -93.1965], ['town-boonville', 'Boonville', 38.9734, -92.7476], ['town-columbia', 'Columbia', 38.9517, -92.3341], ['town-kingdom-city', 'Kingdom City', 38.9493, -91.9361], ['town-williamsburg', 'Williamsburg', 38.9193, -91.6997], ['town-warrenton', 'Warrenton', 38.8106, -91.1403], ['town-wright-city', 'Wright City', 38.8623, -91.0234], ['town-wentzville', 'Wentzville', 38.8114, -90.8520], ['town-ofallon', "O'Fallon", 38.8106, -90.6998], ['town-st-charles', 'St. Charles', 38.7881, -90.4974],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
export const CHI_DISTRICTS = Object.freeze([
  ['chi-loop', 'Chicago · The Loop', 41.8781, -87.6298], ['chi-river-north', 'Chicago · River North', 41.8925, -87.6341], ['chi-lincoln-park', 'Chicago · Lincoln Park', 41.9254, -87.6465], ['chi-wicker-park', 'Chicago · Wicker Park', 41.9088, -87.6776], ['chi-logan-square', 'Chicago · Logan Square', 41.9230, -87.7090], ['chi-pilsen', 'Chicago · Pilsen', 41.8562, -87.6573], ['chi-bronzeville', 'Chicago · Bronzeville', 41.8269, -87.6205], ['chi-hyde-park', 'Chicago · Hyde Park', 41.7943, -87.5907], ['chi-south-shore', 'Chicago · South Shore', 41.7629, -87.5732], ['chi-evanston', 'Evanston', 42.0411, -87.6901],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
/** Towns on the I-55 drive north: real places on the corridor, in driving order from St. Louis. */
export const I55_TOWNS = Object.freeze([
  ['town-springfield-il', 'Springfield, IL', 39.7817, -89.6501], ['town-lincoln-il', 'Lincoln, IL', 40.1483, -89.3647], ['town-bloomington', 'Bloomington, IL', 40.4842, -88.9937], ['town-pontiac', 'Pontiac, IL', 40.8808, -88.6298], ['town-joliet', 'Joliet, IL', 41.5249, -88.0817],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
export const OKC_DISTRICTS = Object.freeze([
  ['okc-downtown', 'Oklahoma City · Downtown', 35.4676, -97.5164], ['okc-bricktown', 'Oklahoma City · Bricktown', 35.4659, -97.5087], ['okc-midtown', 'Oklahoma City · Midtown', 35.4779, -97.5197], ['okc-plaza', 'Oklahoma City · Plaza District', 35.4789, -97.5415], ['okc-paseo', 'Oklahoma City · Paseo Arts', 35.4853, -97.5220], ['okc-stockyards', 'Oklahoma City · Stockyards City', 35.4527, -97.5537], ['okc-nichols-hills', 'Nichols Hills', 35.5463, -97.5430], ['okc-edmond', 'Edmond', 35.6528, -97.4781], ['okc-moore', 'Moore', 35.3395, -97.4867], ['okc-norman', 'Norman', 35.2226, -97.4395],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
export const WICHITA_DISTRICTS = Object.freeze([
  ['wichita-downtown', 'Wichita · Downtown', 37.6889, -97.3375], ['wichita-old-town', 'Wichita · Old Town', 37.6910, -97.3304], ['wichita-riverside', 'Wichita · Riverside', 37.6918, -97.3569], ['wichita-college-hill', 'Wichita · College Hill', 37.6867, -97.2908],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
export const TULSA_DISTRICTS = Object.freeze([
  ['tulsa-downtown', 'Tulsa · Downtown', 36.1540, -95.9923], ['tulsa-greenwood', 'Tulsa · Greenwood', 36.1600, -95.9865], ['tulsa-cherry-street', 'Tulsa · Cherry Street', 36.1397, -95.9580], ['tulsa-brookside', 'Tulsa · Brookside', 36.1328, -95.9755], ['tulsa-midtown', 'Tulsa · Midtown', 36.1318, -95.9220], ['tulsa-gathering-place', 'Tulsa · Gathering Place', 36.1240, -95.9860], ['tulsa-jenks', 'Jenks', 36.0225, -95.9770], ['tulsa-broken-arrow', 'Broken Arrow', 36.0609, -95.7975],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
/** Towns on the I-35 drive south: real places on the corridor, in driving order from Kansas City. */
export const I35_TOWNS = Object.freeze([
  ['town-ottawa-ks', 'Ottawa, KS', 38.6158, -95.2675], ['town-emporia', 'Emporia, KS', 38.4039, -96.1817], ['town-wellington', 'Wellington, KS', 37.2650, -97.3717], ['town-blackwell', 'Blackwell, OK', 36.8040, -97.2886], ['town-perry', 'Perry, OK', 36.2864, -97.2892], ['town-guthrie', 'Guthrie, OK', 35.8784, -97.4253],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
/** Towns on the I-44 drive east: real places on the corridor, in driving order from Oklahoma City. */
export const I44_TOWNS = Object.freeze([
  ['town-chandler', 'Chandler, OK', 35.7090, -96.8772], ['town-stroud', 'Stroud, OK', 35.7463, -96.6526], ['town-bristow', 'Bristow, OK', 35.8308, -96.3880], ['town-sapulpa', 'Sapulpa, OK', 35.9987, -96.1082],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
/** The stops of Route 66, westbound from Chicago (Howard, 2026-12-28). Mileages live in
 *  us66-route.js (US66_TOWNS); this is the Places list. The Kansas-segment towns ride the
 *  historic alignment itself; Kansas City is not among the stops — it joins at Joplin. */
export const US66_STOPS = Object.freeze([
  ['r66-chicago', 'Route 66 · Chicago, IL — the start', 41.8781, -87.6298], ['r66-joliet', 'Route 66 · Joliet, IL', 41.5249, -88.0817], ['r66-springfield-il', 'Route 66 · Springfield, IL', 39.7817, -89.6501], ['r66-st-louis', 'Route 66 · St. Louis, MO', 38.6332, -90.1994], ['r66-springfield-mo', 'Route 66 · Springfield, MO', 37.2090, -93.2923], ['r66-joplin', 'Route 66 · Joplin, MO', 37.0842, -94.5133], ['r66-galena', 'Route 66 · Galena, KS (the Kansas segment)', 37.0757, -94.6395], ['r66-baxter-springs', 'Route 66 · Baxter Springs, KS (the Kansas segment)', 37.0236, -94.7356], ['r66-miami', 'Route 66 · Miami, OK', 36.8745, -94.8773], ['r66-tulsa', 'Route 66 · Tulsa, OK', 36.1540, -95.9923], ['r66-oklahoma-city', 'Route 66 · Oklahoma City, OK', 35.4676, -97.5164], ['r66-amarillo', 'Route 66 · Amarillo, TX', 35.1989, -101.8313], ['r66-adrian', 'Route 66 · Adrian, TX — the midpoint', 35.2739, -102.6646], ['r66-tucumcari', 'Route 66 · Tucumcari, NM', 35.1717, -103.7278], ['r66-santa-rosa', 'Route 66 · Santa Rosa, NM', 35.1033, -104.6820], ['r66-albuquerque', 'Route 66 · Albuquerque, NM', 35.0844, -106.6504], ['r66-gallup', 'Route 66 · Gallup, NM', 35.5285, -108.7426], ['r66-holbrook', 'Route 66 · Holbrook, AZ', 34.9023, -110.1665], ['r66-winslow', 'Route 66 · Winslow, AZ', 35.0242, -110.6974], ['r66-flagstaff', 'Route 66 · Flagstaff, AZ', 35.1982, -111.6513], ['r66-seligman', 'Route 66 · Seligman, AZ', 35.3256, -112.8744], ['r66-kingman', 'Route 66 · Kingman, AZ', 35.0222, -114.0719], ['r66-needles', 'Route 66 · Needles, CA', 34.8483, -114.6144], ['r66-barstow', 'Route 66 · Barstow, CA', 34.8958, -117.0228], ['r66-san-bernardino', 'Route 66 · San Bernardino, CA', 34.1083, -117.2898], ['r66-santa-monica', 'Route 66 · Santa Monica, CA — the end of the trail', 34.0100, -118.4957],
].map(([id, name, lat, lon]) => Object.freeze({ id, name, lat, lon })));
export const ALL_DISTRICTS = Object.freeze([...DISTRICTS, ...STL_DISTRICTS, ...CHI_DISTRICTS, ...OKC_DISTRICTS, ...WICHITA_DISTRICTS, ...TULSA_DISTRICTS]);
export const tileSW = (c, r) => ({ lat: GRID.lat0 + r * GRID.dLat, lon: GRID.lon0 + c * GRID.dLon });
export function ringTiles(c, r, n) {
  const out = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (onGrid(c + i, r + j)) out.push({ c: c + i, r: r + j, d: i * i + j * j });
  return out.sort((a, b) => a.d - b.d);
}
const BIG = /\b(Blvd|Pkwy|Trfy)\b|^(The Paseo|Prospect Ave|Troost Ave|Main St|Broadway|Independence Ave|Woodland Ave|Grand|State Line Rd|Wornall Rd|Holmes|[EW] (12th|18th|27th|31st|39th|47th|63rd|75th|85th) St|[EW]? ?Truman Rd|Admiral)/;
/** Census gives centre lines, not widths, so these are typical widths by road class. */
export function roadWidth(name, cls) { return cls === 1 ? 20 : cls === 2 ? 16 : cls === 4 ? 7 : cls === 5 ? 5 : BIG.test(name) ? 14 : 9; }

/** Raw tile → metres, using the game's own projection. */
export function decodeTile(t, toMeters) {
  const sw = tileSW(t.c, t.r), at = (x, y) => toMeters(sw.lat + y / 1e6, sw.lon + x / 1e6);
  const line = (a) => { const p = []; for (let i = 0; i < a.length; i += 2) p.push(at(a[i], a[i + 1])); return p; };
  const streets = t.s.map(([name, cls, a]) => { const width = roadWidth(name, cls); return { name: name || (cls === 4 ? 'Ramp' : 'Service road'), cls, width, arterial: cls < 3 || width >= 14, pts: line(a) }; });
  // TIGER sometimes serves a numbered street twice, with and without its ordinal.
  // Resolve only complete coincident lines of the same class/width, never nearby or
  // partly overlapping roads. Keep raw names for address association and source audit.
  const ordinal = (name) => name.replace(/\b(\d+)(st|nd|rd|th)\b/gi, (m, digits, suffix) => {
    const n = Number(digits), expected = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
    return suffix.toLowerCase() === expected ? digits : m;
  });
  const explicit = new Map(), key = (name, cls, width, a) => {
    const reverse = []; for (let i = a.length - 2; i >= 0; i -= 2) reverse.push(a[i], a[i + 1]);
    const forward = a.join(','), backward = reverse.join(',');
    return [cls, width, ordinal(name).toLowerCase(), forward < backward ? forward : backward].join('|');
  };
  t.s.forEach(([name, cls, a], i) => {
    if (name && a.length >= 4 && ordinal(name) !== name) explicit.set(key(name, cls, streets[i].width, a), name);
  });
  t.s.forEach(([name, cls, a], i) => {
    if (!name || a.length < 4 || ordinal(name) !== name) return;
    const street = streets[i], verified = explicit.get(key(name, cls, street.width, a));
    if (verified) { street.sourceName = name; street.name = verified; }
  });
  // TIGER misspells two adjoining clips of Olathe's South Carriage Road.
  // OSM 36806866 / 237542795 corroborate the name on both sides of the tile seam.
  if (t.c === 7 && (t.r === 23 || t.r === 24)) for (const street of streets) {
    if (street.cls === 3 && street.name === 'S Carraige Rd') {
      street.sourceName = street.name;
      street.name = 'S Carriage Rd';
    }
  }
  return { c: t.c, r: t.r, missing: t.missing || [], origin: at(GRID.dLon * 5e5, GRID.dLat * 5e5), streets,
    buildings: t.b.map(([h, kind, a]) => ({ h: h / 10, kind, pts: line(a) })),
    addresses: t.a.map(([num, s, x, y, zip]) => ({ num: String(num), street: t.n[s], zip, ...at(x, y) })),
    // Water (Census TIGER hydrography): areal outlines are true widths; named streams carry
    // the map's stated width. `level` is filled in by the renderer from the terrain.
    water: (t.w || []).map(([name, a]) => ({ name, pts: line(a), level: null })),
    streams: (t.wl || []).map(([name, width, a]) => ({ name, width, pts: line(a), level: null })) };
}
const inPoly = (p, x, z) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].z > z) !== (p[j].z > z) && x < p[j].x + (z - p[j].z) / (p[i].z - p[j].z) * (p[i].x - p[j].x)) k = !k; return k; };
/** The water at a point of this tile, or null: areal outlines by containment, named
 *  streams by half their stated width from the centre line. Boats float on this. */
export function waterAt(tile, x, z) {
  for (const w of tile.water || []) if (w.pts.length > 2 && inPoly(w.pts, x, z)) return w;
  for (const s of tile.streams || []) if (s.pts.length > 1 && edgeDist(s.pts, x, z) <= s.width / 2) return s;
  return null;
}
const edgeDist = (p, x, z) => { let d = Infinity; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)); d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return d; };
const overlap = (P, Q) => { // two convex outlines, separating axis
  for (const R of [P, Q]) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], nx = b.z - a.z, nz = a.x - b.x; let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
    for (const v of P) { const d = v.x * nx + v.z * nz; p0 = Math.min(p0, d); p1 = Math.max(p1, d); } for (const v of Q) { const d = v.x * nx + v.z * nz; q0 = Math.min(q0, d); q1 = Math.max(q1, d); }
    if (p1 < q0 || q1 < p0) return false; }
  return true;
};
/**
 * A house at every address. Where the DOT has an address point and FEMA/ORNL has no outline within a few metres, stand a plain
 * house there, facing the street the address is on, set back past the sidewalk. Never on a street, never into another building.
 * Several numbers at one point become one small apartment house. Only when both sources loaded, so a gap is a real gap.
 */
export function fillAddresses(tile, { reach = 4, yard = 3.5 } = {}) {
  if (tile.missing.includes('buildings') || tile.missing.includes('addresses')) return 0;
  const cell = 32, cells = new Map(), key = (i, j) => i + ':' + j, bound = (p) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const v of p) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } return { x0, x1, z0, z1 }; };
  const put = (b) => { const o = bound(b.pts); b.bb = o; for (let i = Math.floor(o.x0 / cell); i <= Math.floor(o.x1 / cell); i++) for (let j = Math.floor(o.z0 / cell); j <= Math.floor(o.z1 / cell); j++) (cells.get(key(i, j)) || cells.set(key(i, j), []).get(key(i, j))).push(b); };
  const around = (x, z, r) => { const out = new Set(); for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) for (const b of cells.get(key(i, j)) || []) out.add(b); return out; };
  for (const b of tile.buildings) put(b);
  const roads = tile.streets.filter((s) => s.cls <= 5), local = tile.streets.filter((s) => s.cls >= 2 && s.cls <= 3), groups = new Map();
  for (const a of tile.addresses) { const k = a.x.toFixed(1) + ',' + a.z.toFixed(1), g = groups.get(k); if (g) g.n++; else groups.set(k, { x: a.x, z: a.z, street: a.street, n: 1 }); }
  const clear = (pts) => { // off every street and sidewalk, and clear of every building
    for (const v of [...pts, { x: (pts[0].x + pts[2].x) / 2, z: (pts[0].z + pts[2].z) / 2 }]) { const s = nearestOnStreets(roads, v.x, v.z); if (s && s.d < s.street.width / 2 + (s.street.cls === 3 ? 3.2 : 1.5)) return false; }
    const o = bound(pts); for (const b of around((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, 40)) if (!(b.bb.x1 < o.x0 - 0.6 || b.bb.x0 > o.x1 + 0.6 || b.bb.z1 < o.z0 - 0.6 || b.bb.z0 > o.z1 + 0.6) && (b.made ? overlap(pts, b.pts) : b.pts.some((v) => inPoly(pts, v.x, v.z)) || pts.some((v) => inPoly(b.pts, v.x, v.z) || edgeDist(b.pts, v.x, v.z) < 0.6))) return false;
    return true;
  };
  let added = 0;
  for (const g of groups.values()) {
    if ([...around(g.x, g.z, reach + 2)].some((b) => inPoly(b.pts, g.x, g.z) || edgeDist(b.pts, g.x, g.z) < reach)) continue; // its building is already there
    const own = local.filter((s) => (s.sourceName || s.name) === g.street), s = nearestOnStreets(own.length ? own : local, g.x, g.z); if (!s || s.d > 75) continue;
    let nx = (g.x - s.x) / (s.d || 1), nz = (g.z - s.z) / (s.d || 1); if (s.d < 0.5) { nx = -s.dz; nz = s.dx; }
    const ux = -nz, uz = nx, multi = g.n >= 3;
    for (const k of [1, 0.78, 0.6]) {
      const w = (multi ? 6.5 : 4.2) * k, d = (multi ? 8.5 : 5.6) * k, back = Math.max(s.d, s.street.width / 2 + 2.7 + yard + d);
      const cx = s.x + nx * back, cz = s.z + nz * back, pts = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => ({ x: cx + ux * a + nx * b, z: cz + uz * a + nz * b }));
      if (!clear(pts)) continue;
      const b = { h: 0, kind: multi ? 2 : 1, pts, made: true }; tile.buildings.push(b); put(b); added++; break;
    }
  }
  for (const b of tile.buildings) delete b.bb;
  return added;
}
export const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j].x * p[i].z - p[i].x * p[j].z; return a / 2; };
/** Smallest rectangle around an outline: centre, long axis u, short axis v, half sizes. */
export function orientedBox(p) {
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length], L = Math.hypot(q.x - p[i].x, q.z - p[i].z); if (L < 0.5) continue;
    const ux = (q.x - p[i].x) / L, uz = (q.z - p[i].z) / L; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const v of p) { const a = v.x * ux + v.z * uz, b = -v.x * uz + v.z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0);
    if (!best || A < best.A) { const a = (a0 + a1) / 2, b = (b0 + b1) / 2; best = { A, x: a * ux - b * uz, z: a * uz + b * ux, ux, uz, L: (a1 - a0) / 2, W: (b1 - b0) / 2 }; }
  }
  if (best && best.W > best.L) best = { ...best, ux: -best.uz, uz: best.ux, L: best.W, W: best.L };
  return best;
}
/** Upright boxes that fit the outline. Buildings at an angle become thin slices, so walls don't block the street beside them. */
export function solidBoxes(p, maxY) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const v of p) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
  if (Math.abs(area(p)) > (x1 - x0) * (z1 - z0) * 0.86) return [{ minX: x0, maxX: x1, minZ: z0, maxZ: z1, maxY }];
  const n = Math.max(1, Math.min(24, Math.ceil((z1 - z0) / 3))), step = (z1 - z0) / n, out = [];
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * step, cut = [];
    for (let k = 0, j = p.length - 1; k < p.length; j = k++) if ((p[k].z > z) !== (p[j].z > z)) cut.push(p[j].x + (z - p[j].z) / (p[k].z - p[j].z) * (p[k].x - p[j].x));
    cut.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cut.length; k += 2) if (cut[k + 1] - cut[k] > 0.4) out.push({ minX: cut[k], maxX: cut[k + 1], minZ: z - step / 2, maxZ: z + step / 2, maxY });
  }
  return out;
}
/**
 * Which real buildings can stand inside Truth Ave's mission map: clear of the roads as the game paves them, of the hand-made
 * places (`clear(minX, maxX, minZ, maxZ)`) and of walls already there. Returns { keep, boxes } with the walls to collide with.
 */
export function missionBuildings(tiles, roads, { clear = () => true, walls = [] } = {}) {
  const C = 40, cells = new Map(), key = (x, z) => Math.floor(x / C) + ':' + Math.floor(z / C); for (const r of roads) { const n = Math.max(1, Math.ceil(Math.hypot(r.x2 - r.x1, r.z2 - r.z1) / 20)); for (let i = 0; i <= n; i++) { const k = key(r.x1 + (r.x2 - r.x1) * i / n, r.z1 + (r.z2 - r.z1) * i / n), l = cells.get(k) || cells.set(k, new Set()).get(k); l.add(r); } }
  const onRoad = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const r of cells.get(key(x + i * C, z + j * C)) || []) { const dx = r.x2 - r.x1, dz = r.z2 - r.z1, t = Math.max(0, Math.min(1, ((x - r.x1) * dx + (z - r.z1) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - r.x1 - dx * t, z - r.z1 - dz * t) < r.width / 2 + (r.arterial ? 3.3 : 0.6)) return true; } return false; };
  const keep = new Map(), boxes = [];
  for (const t of tiles) keep.set(t, t.buildings.filter((b) => {
    const p = b.pts; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const v of p) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
    if (!clear(x0, x1, z0, z1) || walls.some((w) => x1 > w.minX && x0 < w.maxX && z1 > w.minZ && z0 < w.maxZ)) return false;
    for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / 3)); for (let k = 0; k < n; k++) if (onRoad(a.x + (c.x - a.x) * k / n, a.z + (c.z - a.z) * k / n)) return false; }
    if (Math.abs(area(p)) >= 12) for (const q of solidBoxes(p, b.h || 6)) boxes.push(q); return true;
  }));
  return { keep, boxes };
}
export function nearestOnStreets(streets, x, z) {
  let best = null;
  for (const s of streets) for (let i = 1; i < s.pts.length; i++) {
    const a = s.pts[i - 1], b = s.pts[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; if (!L2) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, x: px, z: pz, dx: dx / Math.sqrt(L2), dz: dz / Math.sqrt(L2), street: s };
  }
  return best;
}
const hash = (x, z) => { const s = Math.sin(Math.round(x) * 127.1 + Math.round(z) * 311.7) * 43758.5453; return s - Math.floor(s); };
const rgb = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map((v) => Math.pow(v, 2.2));
const SIDING = [0xd6cfc2, 0x8c4a38, 0x5c6b73, 0xc9b79c, 0x9e5a40, 0x587266, 0xd8cbb8, 0xa87654, 0xe2d9c8, 0x697565].map(rgb), SHINGLE = [0x34383f, 0x4a3a36, 0x2f3d36, 0x46403c].map(rgb);
const TRIM = rgb(0xd9d6cf), STONE = rgb(0x6b665e), CHIM = rgb(0x7c3d2a), ROOF = rgb(0x4a4d52), NONE = [1, 1, 1];

/**
 * Tile → triangles, grouped by material. Positions are relative to tile.origin, which keeps them sharp 20 km from the
 * map's anchor. `height(x, z)` is the ground (flat by default); `triangulate(points)` returns index triples for flat roofs.
 */
export function buildGeometry(tile, { height = () => 0, triangulate, detail = true, step = Infinity, lift = 0.025, omit = null, mapFoliage = 0, roads = true, open = null } = {}) {
  const layers = {}, O = tile.origin, colliders = [];
  const L = (k) => layers[k] || (layers[k] = { pos: [], nor: [], col: [] });
  const tri = (k, a, b, c, n, col = NONE, smooth = null) => { // winding follows the normal, so no face is ever inside out
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) [b, c] = [c, b];
    const l = L(k); for (const p of [a, b, c]) { l.pos.push(p[0] - O.x, p[1], p[2] - O.z); l.nor.push(...(smooth ? smooth(p) : n)); l.col.push(col[0], col[1], col[2]); }
  };
  const quad = (k, a, b, c, d, n, col, smooth = null) => { tri(k, a, b, c, n, col, smooth); tri(k, a, c, d, n, col, smooth); };
  const UP = [0, 1, 0];
  const ribbon = (k, a, b, off, w, y, ext = 0) => {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz); if (len < 0.05) return;
    const ux = dx / len, uz = dz / len, nx = -uz, nz = ux, n = Math.max(1, Math.ceil(len / step)); let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n * (len + 2 * ext) - ext, x = a.x + ux * t, z = a.z + uz * t, l = [x + nx * (off - w / 2), 0, z + nz * (off - w / 2)], r = [x + nx * (off + w / 2), 0, z + nz * (off + w / 2)];
      l[1] = height(l[0], l[2]) + y; r[1] = height(r[0], r[2]) + y;
      if (prev) quad(k, prev[0], prev[1], r, l, UP); prev = [l, r];
    }
  };
  if (roads) for (const s of tile.streets) { // roads: false where the game paves its own
    const w = s.width, y = lift + (s.arterial ? 0.006 : 0);
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1], b = s.pts[i]; ribbon('road', a, b, 0, w, y);
      if (i < s.pts.length - 1) for (let k = 0; k < 8; k++) { // round the bend
        const p = (q) => { const x = b.x + Math.cos(q * Math.PI / 4) * w / 2, z = b.z + Math.sin(q * Math.PI / 4) * w / 2; return [x, height(x, z) + y - 0.003, z]; };
        tri('road', [b.x, height(b.x, b.z) + y - 0.003, b.z], p(k), p(k + 1), UP);
      }
      if (!detail) continue;
      if (s.arterial) for (const o of [-0.22, 0.22]) ribbon('line', a, b, o, 0.14, y + 0.012);
      if (s.cls === 3) for (const side of [-1, 1]) ribbon('walk', a, b, side * (w / 2 + 1.9), 1.6, y - 0.012); // drawn under the roadway, so corners stay open
    }
  }
  if (detail && roads) for (const c of streetCorners(tile.streets)) { // crosswalks where a main street meets another
    if (!c.arms.some((a) => a.arterial)) continue;
    for (const a of c.arms) {
      const others = c.arms.filter((o) => o.name !== a.name); if (!others.length) continue;
      const back = Math.max(...others.map((o) => o.width)) / 2 + 2.6, n = Math.floor(a.width / 1.3);
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.3, x = c.x + a.dx * back - a.dz * o, z = c.z + a.dz * back + a.dx * o; ribbon('white', { x: x - a.dx * 1.3, z: z - a.dz * 1.3 }, { x: x + a.dx * 1.3, z: z + a.dz * 1.3 }, 0, 0.55, lift + 0.02); }
    }
  }
  for (const b of tile.buildings) {
    let p = b.pts.filter((v, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(v.x - q.x, v.z - q.z) > 0.05; });
    const A = Math.abs(area(p)); if (p.length < 3 || A < 12) continue;
    if (area(p) < 0) p = p.slice().reverse();
    const box = orientedBox(p); if (!box) continue;
    if (omit?.(box, b)) { for (const c of solidBoxes(p, b.h || 12)) colliders.push(c); continue; } // a hand-made landmark already stands here
    const seed = hash(box.x, box.z), seed2 = hash(box.z, box.x), g = height(box.x, box.z), base = g - (step === Infinity ? 0 : 3);
    const house = b.kind <= 2 && A < 330 && (b.h || 7) < 12.5, gable = house && A > box.A * 0.7 && box.W > 1.8;
    let top = b.h || (house ? 5.2 + seed * 2.6 : 4.4 + Math.min(3.6, A / 700)); top = Math.max(top, 2.8);
    const rise = gable ? Math.min(3.2, Math.max(1.1, box.W * 0.72), top * 0.45) : 0, eave = Math.max(2.4, top - rise);
    const own = house && b.look, wall = own?.wall ? 'siding' : house ? (seed2 > 0.72 ? 'brick' : 'siding') : top > 32 ? 'glass' : b.kind === 4 || seed > 0.45 ? 'brick' : 'stone';
    const col = own?.wall ? rgb(own.wall) : wall === 'siding' ? SIDING[Math.floor(seed * SIDING.length)] : NONE, roof = own?.roof ? rgb(own.roof) : SHINGLE[Math.floor(seed2 * SHINGLE.length)]; // look: a home for sale wears the colors in its own front photo
    // Houses stand on a limestone foundation. About a third of the frame houses are Kansas City shirtwaists: a stone or brick
    // first storey under a frame second storey (ours: which houses, and the split height).
    const shirt = house && !own?.wall && wall === 'siding' && seed2 > 0.42 && eave > 4.8, split = shirt ? 3.1 : house ? Math.min(0.85, eave * 0.2) : 0, low = shirt && seed > 0.5 ? 'brick' : 'stone';
    for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], len = Math.hypot(c.x - a.x, c.z - a.z), n = [(c.z - a.z) / len, 0, -(c.x - a.x) / len];
      if (split) quad(low, [a.x, base, a.z], [c.x, base, c.z], [c.x, g + split, c.z], [a.x, g + split, a.z], n, NONE);
      quad(wall, [a.x, split ? g + split : base, a.z], [c.x, split ? g + split : base, c.z], [c.x, g + eave, c.z], [a.x, g + eave, a.z], n, col); }
    if (gable) {
      const { ux, uz } = box, vx = -uz, vz = ux, at = (a, c, y) => [box.x + ux * a + vx * c, g + y, box.z + uz * a + vz * c], o = 0.45, lo = eave - o * rise / box.W, hi = eave + rise, l = box.L + o, w = box.W + o, m = Math.hypot(rise, box.W);
      for (const s of [-1, 1]) quad('roof', at(-l, s * w, lo), at(l, s * w, lo), at(l, 0, hi), at(-l, 0, hi), [vx * s * rise / m, box.W / m, vz * s * rise / m], roof);
      for (const s of [-1, 1]) tri(wall, at(s * box.L, -box.W, eave), at(s * box.L, box.W, eave), at(s * box.L, 0, hi - 0.06), [ux * s, 0, uz * s], col);
      const brick = (cx, cz, ax, az, hw, hd, y0, y1, k) => { // small box on axes (ax,az)
        const P = (i, j, y) => [cx + ax * i * hw - az * j * hd, g + y, cz + az * i * hw + ax * j * hd];
        for (const s of [-1, 1]) { quad('trim', P(s, -1, y0), P(s, 1, y0), P(s, 1, y1), P(s, -1, y1), [ax * s, 0, az * s], k); quad('trim', P(-1, s, y0), P(1, s, y0), P(1, s, y1), P(-1, s, y1), [-az * s, 0, ax * s], k); }
        quad('trim', P(-1, -1, y1), P(1, -1, y1), P(1, 1, y1), P(-1, 1, y1), UP, k); quad('trim', P(-1, -1, y0), P(1, -1, y0), P(1, 1, y0), P(-1, 1, y0), [0, -1, 0], k);
      };
      if (detail) {
        const front = nearestOnStreets(tile.streets.filter((s) => s.cls === 3), box.x, box.z);
        if (front && front.d < 60) { // the porch faces the street the house really stands on
          const fx = front.x - box.x, fz = front.z - box.z, du = fx * ux + fz * uz, dv = fx * vx + fz * vz, onU = Math.abs(du) / box.L > Math.abs(dv) / box.W, s = Math.sign(onU ? du : dv) || 1;
          const nx = (onU ? ux : vx) * s, nz = (onU ? uz : vz) * s, half = (onU ? box.W : box.L) * 0.78, out = (onU ? box.L : box.W), D = 1.05, px = box.x + nx * (out + D), pz = box.z + nz * (out + D), h = Math.min(2.75, eave - 0.1);
          brick(px, pz, nx, nz, D, half, step === Infinity ? 0 : -2, 0.42, STONE); brick(px, pz, nx, nz, D + 0.25, half + 0.25, h, h + 0.2, roof);
          for (const e of [-1, 1]) brick(px + nx * (D - 0.2) - nz * e * (half - 0.2), pz + nz * (D - 0.2) + nx * e * (half - 0.2), nx, nz, 0.11, 0.11, 0.42, h, TRIM);
        }
        if (seed > 0.35) { const c = at(box.L * (seed2 - 0.5), box.W * 0.55, 0); brick(c[0], c[2], ux, uz, 0.36, 0.36, eave - 0.3, hi + 0.7, CHIM); }
      }
    } else if (triangulate) for (const [i, j, k] of triangulate(p)) tri('flat', [p[i].x, g + top, p[i].z], [p[j].x, g + top, p[j].z], [p[k].x, g + top, p[k].z], UP, house ? roof : ROOF);
    for (const c of solidBoxes(p, top)) { c.minY = g; colliders.push(c); }
  }
  if (detail) streetLife(tile, { height, quad, tri, colliders, mapFoliage, open, lamps: roads });
  return { layers, colliders };
}

const LEAF = [0x2f5a2c, 0x3b6b33, 0x4a7a3a, 0x2c4f34, 0x56803f].map(rgb), BARK = rgb(0x4a3a2c);
/**
 * Street trees and streetlamps along the real streets (ours: kinds, spacing and sizes; nothing here is surveyed).
 * Trees stand in the front strip beyond the sidewalk, lamps on the curb strip, both clear of corners, driveways we can see
 * (buildings) and other streets. Same street, same trees, for every player.
 */
export function streetLife(tile, { height, quad, tri, colliders, mapFoliage = 0, open = null, lamps: mainLamps = true }) {
  const corners = streetCorners(tile.streets), boxes = tile.buildings.map((b) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const v of b.pts) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } return { p: b.pts, x0, x1, z0, z1 }; });
  const free = (x, z, r, own) => (!open || open(x, z)) && !corners.some((c) => Math.hypot(c.x - x, c.z - z) < 12) && !boxes.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && (inPoly(b.p, x, z) || edgeDist(b.p, x, z) < r))
    && !tile.streets.some((s) => { const n = nearestOnStreets([s], x, z); return n && n.d < s.width / 2 + (s === own ? 0.3 : 1); });
  const ring = (cx, y0, cz, r, h, sides, k, col, cap) => { // an upright prism
    for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2, m = (a + b) / 2, P = (q, y) => [cx + Math.cos(q) * r, y, cz + Math.sin(q) * r];
      quad(k, P(a, y0), P(b, y0), P(b, y0 + h), P(a, y0 + h), [Math.cos(m), 0, Math.sin(m)], col); if (cap) tri(k, [cx, y0 + h, cz], P(a, y0 + h), P(b, y0 + h), [0, 1, 0], col); }
  };
  const crown = (cx, cy, cz, r, ry, col) => { // a low-poly ellipsoid
    const LA = 4, LO = 7, phase = hash(cx, cz) * Math.PI * 2;
    const V = (i, j) => { const t = i / LA * Math.PI, f = j / LO * Math.PI * 2, st = Math.sin(t);
      const lobes = mapFoliage ? 1 + st * (0.12 * Math.sin(f * 3 + phase) + 0.1 * Math.cos(f * 5 + t * 3 + phase)) : 1;
      return [cx + st * Math.cos(f) * r * lobes, cy + Math.cos(t) * ry, cz + st * Math.sin(f) * r * lobes]; };
    const N = (v) => { const x = (v[0] - cx) / r, y = (v[1] - cy) / ry, z = (v[2] - cz) / r, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
    for (let i = 0; i < LA; i++) for (let j = 0; j < LO; j++) { const a = V(i, j), b = V(i, j + 1), c = V(i + 1, j + 1), d = V(i + 1, j), n = N([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]); const smooth = mapFoliage ? N : null; if (i === 0) tri('leaf', a, c, d, n, col, smooth); else if (i === LA - 1) tri('leaf', a, b, d, n, col, smooth); else quad('leaf', a, b, c, d, n, col, smooth); }
  };
  const along = (s, step, phase, fn) => { let d = phase; for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue; const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; for (; d < L; d += step) fn(a.x + ux * d, a.z + uz * d, ux, uz); d -= L; } };
  let trees = 0, lamps = 0;
  for (const s of tile.streets) {
    if (s.cls > 3) continue;
    const big = s.arterial, seed = hash(s.pts[0].x, s.pts[0].z);
    along(s, big ? 21 : 13, 4 + seed * 8, (x, z, ux, uz) => { for (const side of [-1, 1]) {
      const o = s.width / 2 + 3.4, tx = x - uz * o * side, tz = z + ux * o * side, h = hash(tx, tz); if (h < (big ? 0.2 : 0.32) || !free(tx, tz, 1.6)) continue;
      const k = 0.8 + hash(tz, tx) * 0.55, g = height(tx, tz); ring(tx, g - 0.3, tz, 0.17 * k, 2.6 * k, 6, 'trim', BARK); crown(tx, g + 4.4 * k, tz, 2.3 * k, 2.1 * k, LEAF[Math.floor(h * LEAF.length)]);
      colliders.push({ minX: tx - 0.3, maxX: tx + 0.3, minZ: tz - 0.3, maxZ: tz + 0.3, minY: g, maxY: g + 3, tree: true }); trees++; } });
    if (mainLamps || !big) along(s, big ? 31 : 52, 9 + seed * 12, (x, z, ux, uz) => { for (const side of big ? [-1, 1] : [1]) {
      const o = s.width / 2 + 0.55, lx = x - uz * o * side, lz = z + ux * o * side; if (!free(lx, lz, 0.8, s)) continue;
      const g = height(lx, lz), H = big ? 8 : 6.6, ax = uz * side, az = -ux * side; ring(lx, g - 0.3, lz, 0.09, H + 0.3, 5, 'pole', NONE, true);
      const hx = lx + ax * 1.5, hz = lz + az * 1.5, w = 0.5, d = 0.18, P = (i, j, y) => [hx + ax * i * w - az * j * d, g + y, hz + az * i * w + ax * j * d];
      if (mapFoliage === 2) {
        const A = (u,v,y) => [lx + ax*u - az*v, g+H+y, lz+az*u+ax*v], D=.045, L=1.25;
        for (const q of [-1,1]) { quad('pole', A(0,q*D,-D), A(L,q*D,-D), A(L,q*D,D), A(0,q*D,D), [-az*q,0,ax*q], NONE);
          quad('pole', A(0,-D,q*D), A(L,-D,q*D), A(L,D,q*D), A(0,D,q*D), [0,q,0], NONE); }
      } else { quad('pole', [lx, g + H - 0.05, lz], [lx + ax * 1.3, g + H - 0.05, lz + az * 1.3], [lx + ax * 1.3, g + H + 0.05, lz + az * 1.3], [lx, g + H + 0.05, lz], [-az, 0, ax], NONE);
        if (mapFoliage) quad('pole', [lx, g + H - 0.05, lz], [lx + ax * 1.3, g + H - 0.05, lz + az * 1.3], [lx + ax * 1.3, g + H + 0.05, lz + az * 1.3], [lx, g + H + 0.05, lz], [az, 0, -ax], NONE);
      }
      quad('pole', P(-1, -1, H + 0.12), P(1, -1, H + 0.12), P(1, 1, H + 0.12), P(-1, 1, H + 0.12), [0, 1, 0], NONE); quad('lamp', P(-1, -1, H - 0.08), P(1, -1, H - 0.08), P(1, 1, H - 0.08), P(-1, 1, H - 0.08), [0, -1, 0], NONE);
      for (const q of [-1, 1]) { quad('pole', P(q, -1, H - 0.08), P(q, 1, H - 0.08), P(q, 1, H + 0.12), P(q, -1, H + 0.12), [ax * q, 0, az * q], NONE); quad('pole', P(-1, q, H - 0.08), P(1, q, H - 0.08), P(1, q, H + 0.12), P(-1, q, H + 0.12), [-az * q, 0, ax * q], NONE); }
      colliders.push({ minX: lx - 0.15, maxX: lx + 0.15, minZ: lz - 0.15, maxZ: lz + 0.15, minY: g, maxY: g + H, tree: true }); lamps++; } });
  }
  tile.life = { trees, lamps };
}

/** Corners where two named streets share a point, with each street's direction there. */
export function streetCorners(streets) {
  const at = new Map();
  for (const s of streets) if (s.cls <= 3) s.pts.forEach((p, i) => {
    const k = p.x.toFixed(1) + ',' + p.z.toFixed(1), c = at.get(k) || at.set(k, { x: p.x, z: p.z, arms: [] }).get(k);
    for (const q of [s.pts[i - 1], s.pts[i + 1]]) if (q) { const L = Math.hypot(q.x - p.x, q.z - p.z); if (L > 3) c.arms.push({ name: s.name, ...(s.sourceName ? { sourceName: s.sourceName } : {}), dx: (q.x - p.x) / L, dz: (q.z - p.z) / L, width: s.width, arterial: s.arterial }); }
  });
  return [...at.values()].filter((c) => new Set(c.arms.map((a) => a.name)).size > 1);
}
/** The hundred block at a point, read from the nearest real address on that street ("2700"), or ''. */
export function hundredBlock(index, street, x, z) { const a = index.near(x, z, 110).find((g) => g.street === street); return a ? String(Math.floor(parseInt(a.nums[0]) / 100) * 100) : ''; }

/** Addresses grouped by point: a corner store and the flats above it often share one. */
export function addressIndex(list, cell = 40) {
  const at = new Map(), cells = new Map();
  for (const a of list) { const k = a.x.toFixed(1) + ',' + a.z.toFixed(1) + a.street, g = at.get(k); if (g) g.nums.push(a.num); else at.set(k, { x: a.x, z: a.z, street: a.street, zip: a.zip, nums: [a.num] }); }
  for (const g of at.values()) { g.nums.sort((a, b) => parseInt(a) - parseInt(b)); g.text = (g.nums.length > 1 ? g.nums[0] + '–' + g.nums.at(-1) : g.nums[0]) + ' ' + g.street; const k = Math.floor(g.x / cell) + ':' + Math.floor(g.z / cell); (cells.get(k) || cells.set(k, []).get(k)).push(g); }
  return { count: list.length, near(x, z, r) { const out = []; for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) for (const g of cells.get(i + ':' + j) || []) { const d = Math.hypot(g.x - x, g.z - z); if (d <= r) out.push({ ...g, d }); } return out.sort((a, b) => a.d - b.d); } };
}

/** Loads tiles a few at a time, nearest first, and remembers them. A failed tile rests for 30 s.
 *  Perf pass (2026-12-28): six fetches in flight instead of four (a cold tile is a
 *  multi-second server build of seven federal queries, so pipe width is what keeps
 *  Drive and Fly fed); eviction drops the tile FARTHEST from the player's centre
 *  instead of the oldest-loaded, which could evict the tile under the player on a
 *  long drive; and raw tile JSON persists in Cache Storage, so a tile fetched once
 *  never pays the server build again on this device - repeat visits, backtracking
 *  and return trips into the expansion cities stream from local cache. The tile
 *  data is static and versioned (v:1); any cache failure degrades to the network.
 *  Only a COMPLETE tile is ever persisted (Issue #729): the server deliberately
 *  never caches a half tile and answers it max-age=60 so the client asks again
 *  after the source recovers. A persisted record that names missing layers is
 *  stale by definition - it is dropped on its own (the rest of the cache is
 *  untouched) and the network is asked instead. */
export class TileStore {
  constructor(toMeters, { base = '/api/kc/tile/', parallel = 6, keep = 120, fetcher = (u) => fetch(u) } = {}) { Object.assign(this, { toMeters, base, parallel, keep, fetcher }); this.tiles = new Map(); this.jobs = new Map(); this.rest = new Map(); this.staleAt = new Map(); this.queue = []; this.active = 0; this.focusAt = null;
    this.pcache = null;
    if (typeof caches !== 'undefined') { try { this.pcache = caches.open('kc-tiles-v1'); this.pcache.catch(() => { this.pcache = null; }); } catch { this.pcache = null; } }
  }
  get(c, r) { return this.tiles.get(c + ',' + r); }
  load(c, r) {
    const k = c + ',' + r, held = this.tiles.get(k);
    // A held half tile is served while it is fresh - the server answers one
    // max-age=60 for the same reason - but once it is stale a load asks again,
    // so a recovered source replaces it instead of the gap becoming permanent (#729).
    if (held && (!held.missing.length || (this.staleAt.get(k) || 0) > Date.now())) return Promise.resolve(held);
    if (held) this.tiles.delete(k);
    if (this.jobs.has(k)) return this.jobs.get(k);
    if (!onGrid(c, r) || (this.rest.get(k) || 0) > Date.now()) return Promise.resolve(null);
    if (!this.focusAt) this.focusAt = { c, r }; // focus() owns the centre from here on; load() only seeds it
    const p = new Promise((done) => this.queue.push({ c, r, k, done })); this.jobs.set(k, p); this.pump(); return p;
  }
  /** Drop queued work the player has already left behind. */
  focus(c, r, n) { this.focusAt = { c, r }; this.queue = this.queue.filter((q) => { const far = Math.max(Math.abs(q.c - c), Math.abs(q.r - r)) > n; if (far) { this.jobs.delete(q.k); q.done(null); } return !far; }); }
  /** Evict the remembered tile farthest from the player's centre - never the centre tile itself. */
  evict() {
    const f = this.focusAt; if (!f) { const k = this.tiles.keys().next().value; this.tiles.delete(k); this.staleAt.delete(k); return; }
    let worst = null, wd = 0;
    for (const k of this.tiles.keys()) { const i = k.indexOf(','), d = Math.max(Math.abs(Number(k.slice(0, i)) - f.c), Math.abs(Number(k.slice(i + 1)) - f.r)); if (d > wd) { wd = d; worst = k; } }
    const gone = worst || this.tiles.keys().next().value; this.tiles.delete(gone); this.staleAt.delete(gone);
  }
  /** Raw tile JSON: local persistent cache first, network second, network result
   *  stored - but only complete v:1 records ever enter or leave the cache. A
   *  cached half tile (missing layers named) is stale: drop just that entry and
   *  ask the network, so a recovered source is seen on the next load (#729). */
  async rawTile(url, skipCache = false) {
    const cache = !skipCache && this.pcache ? await this.pcache.catch(() => null) : null;
    const complete = (raw) => raw && raw.v === 1 && !(raw.missing && raw.missing.length);
    if (cache) { try { const hit = await cache.match(url); if (hit) { const raw = await hit.json(); if (complete(raw)) return { raw, cache, fromCache: true }; try { await cache.delete(url); } catch { /* ignore */ } } } catch { /* fall through to the network */ } }
    const res = await this.fetcher(url); if (!res.ok) throw Error('HTTP ' + res.status); const raw = await res.json();
    if (cache && complete(raw)) { try { cache.put(url, new Response(JSON.stringify(raw), { headers: { 'Content-Type': 'application/json' } })); } catch { /* persistence is best-effort */ } }
    return { raw, cache, fromCache: false };
  }
  async pump() {
    while (this.active < this.parallel && this.queue.length) {
      const q = this.queue.shift(); this.active++;
      (async () => {
        let t = null;
        try { const url = this.base + q.c + '/' + q.r; let got = await this.rawTile(url);
          if ((!got.raw || got.raw.v !== 1) && got.fromCache) { if (got.cache) { try { await got.cache.delete(url); } catch { /* ignore */ } } got = await this.rawTile(url, true); }
          const raw = got.raw; if (!raw || raw.v !== 1) throw Error('tile version'); t = decodeTile(raw, this.toMeters); t.made = fillAddresses(t); t.index = addressIndex(t.addresses);
          const prev = this.tiles.get(q.k); if (t.missing.length && prev && !prev.missing.length) t = prev; // a half tile never displaces a complete one already in memory (#729)
          else { this.tiles.set(q.k, t); if (this.tiles.size > this.keep) this.evict(); }
          if (t.missing.length) this.staleAt.set(q.k, Date.now() + 60000); else this.staleAt.delete(q.k); }
        catch { this.rest.set(q.k, Date.now() + 30000); }
        this.jobs.delete(q.k); this.active--; q.done(t); this.pump();
      })();
    }
  }
}
export async function findPlace(q) {
  const res = await fetch('/api/kc/find', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q }) });
  if (!res.ok) throw Error(res.status === 429 ? 'Too many searches. Wait a minute.' : 'Address search is unavailable right now.');
  return (await res.json()).places;
}
