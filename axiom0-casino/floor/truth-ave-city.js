/**
 * Truth Ave — city profiles. The same game (9 tasks, the Fold, Howard) runs on more than one real city.
 *   kc  — Kansas City, MO (Census centerlines and game landmarks)
 *   stl — St. Louis, MO: Washington Ave & Tucker, the Gateway Arch, Kiener Plaza, Laclede's Landing,
 *         North Broadway, Union Station, Busch Stadium, City Hall, the Old Courthouse, and parody food spots
 * The city comes from window.__TA_CITY (st-louis.html sets it) or ?city=stl; anything else is Kansas City.
 * Outside the KC layer, street lines are straight approximations of the real streets; buildings stream from OpenStreetMap when online.
 */
import { STORE_CITY } from './bb-store.js';
import { makeGeodesic, KCMO_GEODESIC_ANCHOR } from './truth-ave-core.js';
import { overseasLinks } from './bb-music.js';
import { tourCities, nightCity } from './werewolf-tour.js';

// Keep the original local origin (lat: 39.1068, lon: -94.5558) for saves and peers.
// KC street junctions use TIGER/Line 2025. The safe house, Fold and mission props are fictional.
const KC = {
  id: 'kc', name: 'Kansas City', short: 'KC', grid: 'KCMO GRID', police: 'KCPD', title: 'KANSAS CITY: TRUTH AVE RELAY', game: 'Truth Ave',
  anchor: KCMO_GEODESIC_ANCHOR,
  landmarks: [
    { id: 1, name: 'HOME SAFE HOUSE (NORTHEAST)', lat: 39.1082, lon: -94.55232, task: '1. Sync Q32.32 Safe House Deck' },
    { id: 2, name: 'INDEPENDENCE AVE & THE PASEO', lat: 39.106769, lon: -94.563426, task: '2. Inject Telemetry at Independence Pod' },
    { id: 3, name: 'CLIFF DRIVE SCENIC OVERLOOK', lat: 39.114343, lon: -94.557939, task: '3. Align Cliff Drive Signal Dish' },
    { id: 4, name: 'THE PASEO & 12TH ST FOUNTAIN', lat: 39.099255, lon: -94.563540, task: '4. Cool Core in The Paseo Fountain' },
    { id: 5, name: '18TH & VINE JAZZ DISTRICT', lat: 39.091232, lon: -94.563359, task: '5. Match Live 18th & Vine Radio' },
    { id: 6, name: 'PROSPECT AVE & 18TH ST CORRIDOR', lat: 39.090807, lon: -94.551811, task: '6. Recover Prospect Ave Dead-Drop' },
    { id: 7, name: 'PROSPECT & TRUMAN RELAY SPIRE', lat: 39.094790, lon: -94.551611, task: '7. Survive 11500K Singularity Hold' },
    { id: 8, name: 'TRUTH AVE QUANTUM FOLD PORTAL', lat: 39.10229, lon: -94.5532, task: '8. Manifest Truth Ave Gate' },
    { id: 9, name: 'CORE INVERSION NODE (TRUTH AVE)', lat: 39.1048, lon: -94.5532, task: '9. Sever Soul-Ledger Inside Fold' },
  ],
  arterials: [
    { name: 'INDEPENDENCE AVE', lat1: 39.1068, lon1: -94.5720, lat2: 39.1068, lon2: -94.5350, width: 18 },
    { name: 'THE PASEO', lat1: 39.1150, lon1: -94.5558, lat2: 39.0850, lon2: -94.5558, width: 24 },
    { name: 'PROSPECT AVE', lat1: 39.1140, lon1: -94.5508, lat2: 39.0850, lon2: -94.5508, width: 18 },
    { name: 'TRUMAN RD', lat1: 39.0956, lon1: -94.5720, lat2: 39.0956, lon2: -94.5350, width: 18 },
    { name: 'E 18TH ST (18TH & VINE)', lat1: 39.0912, lon1: -94.5680, lat2: 39.0912, lon2: -94.5420, width: 15 },
    { name: 'CLIFF DRIVE', lat1: 39.1124, lon1: -94.5620, lat2: 39.1124, lon2: -94.5420, width: 12 },
  ],
  arterialOSM: /independence avenue|the paseo|prospect avenue|truman road|east 18th street|cliff drive/i,
  truth: { lat1: 39.10229, lat2: 39.1065, lon: -94.5532, width: 10 },
  rail: { z: -712, x0: -1400, x1: 1800 },
  parked: [[287, -143, 0], [-540, 18, Math.PI / 2], [-656, 805, Math.PI], [-555, 1729, Math.PI / 2], [356, 1280, 0], [195, 43, Math.PI / 2]],
  osmBbox: '39.0880,-94.5640,39.1160,-94.5440',
  offline: [39.0880, -94.5640, 39.1160, -94.5440],
  ground: [200, 700],
  sentinels: [
    { a: [-120, 6], b: [200, 6], base: 'marcus' },
    { a: [438, 900], b: [438, 1600], base: 'tasha' },
    { a: [-10, 1726], b: [130, 1726], base: 'devon' },
    { a: [130, 1744], b: [-10, 1744], base: 'elena' },
  ],
  rivals: [[[-160, 8], [260, 8]], [[6, 60], [6, 860]], [[426, 200], [426, 1200]]],
  decoys: [-70, 130, 380],
  labels: { home: 'HOME · SAFE HOUSE', marquee: '18TH & VINE · JAZZ DISTRICT', bodega: 'BODEGA · CLOSED', spire: 'CENTRAL RELAY SPIRE' },
  transit: null, // keep truth-ave-transit.js's own KC routes
  radio: null,   // keep truth-ave-radio.js's own KC list (Fat Tone, Tech N9ne, The Popper, Rich The Factor)
  kit: true,     // KC storefronts + City Hall skyline from the v2 kit
  text: [],
};

/* ---------------------------------------------------------------- St. Louis */
const STL_ANCHOR = Object.freeze({ lat: 38.6311, lon: -90.1965, alt: 141.0 }); // Washington Ave & N Tucker Blvd
const g = makeGeodesic(STL_ANCHOR), M = (lat, lon) => g.toMeters(lat, lon);
const LAT = { cass: 38.6428, wash: 38.6311, market: 38.6268, chouteau: 38.6198 };
const LON = { jefferson: -90.2135, tucker: -90.1965, broadway: -90.1880 };
const X = Object.fromEntries(Object.entries(LON).map(([k, v]) => [k, M(LAT.wash, v).x]));
const Z = Object.fromEntries(Object.entries(LAT).map(([k, v]) => [k, M(v, LON.tucker).z]));
const STL_LANDMARKS = [
  { id: 1, name: 'HOME SAFE HOUSE (NORTH SIDE)', lat: 38.6416, lon: -90.2010, task: '1. Sync Q32.32 Safe House Deck' },
  { id: 2, name: 'WASHINGTON AVE & TUCKER', lat: LAT.wash, lon: LON.tucker, task: '2. Inject Telemetry at Washington Ave Pod' },
  { id: 3, name: 'GATEWAY ARCH GROUNDS', lat: 38.6247, lon: -90.1872, task: '3. Align Arch Grounds Signal Dish' },
  { id: 4, name: 'KIENER PLAZA FOUNTAIN', lat: 38.6259, lon: -90.1915, task: '4. Cool Core in the Kiener Plaza Fountain' },
  { id: 5, name: "LACLEDE'S LANDING", lat: LAT.wash, lon: -90.1856, task: "5. Match Live Laclede's Landing Radio" },
  { id: 6, name: 'N BROADWAY & CASS CORRIDOR', lat: LAT.cass, lon: LON.broadway, task: '6. Recover North Broadway Dead-Drop' },
  { id: 7, name: 'UNION STATION RELAY SPIRE', lat: 38.6281, lon: -90.2078, task: '7. Survive 11500K Singularity Hold' },
  { id: 8, name: 'TRUTH AVE QUANTUM FOLD PORTAL', lat: 38.6335, lon: -90.1925, task: '8. Manifest Truth Ave Gate' },
  { id: 9, name: 'CORE INVERSION NODE (TRUTH AVE)', lat: 38.6358, lon: -90.1925, task: '9. Sever Soul-Ledger Inside Fold' },
];
const near = (i, dx, dz, yaw = 0) => { const p = M(STL_LANDMARKS[i].lat, STL_LANDMARKS[i].lon); return [Math.round(p.x + dx), Math.round(p.z + dz), yaw]; };
const lane = (x, side) => x + side * 4.25;
const STL = {
  id: 'stl', name: 'St. Louis', short: 'STL', grid: 'STL GRID', police: 'SLMPD', title: 'ST. LOUIS: THE RIVER LEDGER', game: 'The River Ledger',
  anchor: STL_ANCHOR,
  landmarks: STL_LANDMARKS,
  arterials: [
    { name: 'WASHINGTON AVE', lat1: LAT.wash, lon1: -90.2150, lat2: LAT.wash, lon2: -90.1828, width: 18 },
    { name: 'LEONOR K SULLIVAN BLVD (RIVERFRONT)', lat1: 38.6440, lon1: -90.1828, lat2: 38.6188, lon2: -90.1828, width: 12 },
    { name: 'N TUCKER BLVD', lat1: 38.6440, lon1: LON.tucker, lat2: 38.6188, lon2: LON.tucker, width: 20 },
    { name: 'N BROADWAY', lat1: 38.6440, lon1: LON.broadway, lat2: 38.6188, lon2: LON.broadway, width: 18 },
    { name: 'MARKET ST', lat1: LAT.market, lon1: -90.2150, lat2: LAT.market, lon2: -90.1872, width: 18 },
    { name: 'CASS AVE', lat1: LAT.cass, lon1: -90.2150, lat2: LAT.cass, lon2: LON.broadway, width: 16 },
    { name: 'N JEFFERSON AVE', sourceReplaced: true, lat1: 38.6440, lon1: LON.jefferson, lat2: 38.6188, lon2: LON.jefferson, width: 18 },
    { name: 'CHOUTEAU AVE', sourceReplaced: true, lat1: LAT.chouteau, lon1: -90.2150, lat2: LAT.chouteau, lon2: LON.broadway, width: 16 },
  ],
  arterialOSM: /leonor k|washington avenue|tucker boulevard|north broadway|^broadway|market street|cass avenue|jefferson avenue|chouteau avenue/i,
  truth: { lat1: 38.6335, lat2: 38.6375, lon: -90.1925, width: 10 },
  rail: { z: Math.round(M(38.6204, LON.tucker).z), x0: Math.round(X.jefferson - 120), x1: Math.round(X.broadway + 60) }, // the Mill Creek Valley rail corridor
  parked: [near(0, -14, 14), near(1, -18, 18), near(3, -14, 14), near(4, -14, 30, Math.PI / 2), near(5, -14, 14, Math.PI), near(6, -14, 14)],
  osmBbox: '38.6185,-90.2150,38.6445,-90.1822',
  offline: [38.6200, -90.2110, 38.6435, -90.1885],
  ground: [Math.round((X.jefferson + X.broadway) / 2 + 150), Math.round((Z.cass + Z.chouteau) / 2)],
  sentinels: [
    { a: [-150, 6], b: [250, 6], base: 'marcus' },                                        // Washington Ave
    { a: [X.broadway + 6, Z.cass + 60], b: [X.broadway + 6, Z.market - 60], base: 'tasha' }, // N Broadway
    { a: [-260, Z.market + 6], b: [140, Z.market + 6], base: 'devon' },                    // Market St
    { a: [140, Z.market - 6], b: [-260, Z.market - 6], base: 'elena' },                    // Market St
  ],
  rivals: [[[-180, 8], [300, 8]], [[6, Z.cass + 40], [6, Z.chouteau - 40]], [[X.broadway - 6, Z.cass + 40], [X.broadway - 6, Z.chouteau - 40]]],
  decoys: [-70, 130, 380],
  labels: { home: 'HOME · SAFE HOUSE', marquee: "LACLEDE'S LANDING · RIVERFRONT", bodega: 'CORNER STORE · CLOSED', spire: 'UNION STATION RELAY SPIRE' },
  transit: [
    { id: 'tucker-n', label: 'METRO 40 · N TUCKER', kind: 'bus', axis: 'z', lane: lane(0, -1), from: Math.round(Z.chouteau - 20), to: Math.round(Z.cass + 20), speed: 9, phase: 0.0, stops: [Math.round(Z.chouteau - 20), Math.round(Z.market), 0, Math.round(Z.cass + 20)] },
    { id: 'tucker-s', label: 'METRO 40 · N TUCKER', kind: 'bus', axis: 'z', lane: lane(0, 1), from: Math.round(Z.cass + 20), to: Math.round(Z.chouteau - 20), speed: 9, phase: 0.45, stops: [Math.round(Z.chouteau - 20), Math.round(Z.market), 0, Math.round(Z.cass + 20)] },
    { id: 'market', label: 'METRO 99 · MARKET ST', kind: 'bus', axis: 'x', lane: Math.round(Z.market + 4), from: Math.round(X.jefferson + 30), to: Math.round(X.broadway - 30), speed: 8, phase: 0.2, stops: [Math.round(X.jefferson + 30), 0, Math.round(X.broadway - 30)] },
    { id: 'metrolink', label: 'METROLINK · GAME LINE', kind: 'streetcar', axis: 'x', lane: -4, from: -260, to: Math.round(X.broadway + 220), speed: 7.5, phase: 0.6, stops: [-200, 0, Math.round(X.broadway - 40)] },
  ],
  // Set by Howard (Dec 2026): St. Louis on the car radio — Nelly & the St. Lunatics, Zeus Rebel Waters.
  radio: [
    'https://www.youtube.com/watch?v=Y5qKNlcUwKs', // Nelly — Country Grammar
    'https://www.youtube.com/watch?v=GeZZr_p6vB8', // Nelly — Hot In Herre
    'https://www.youtube.com/watch?v=EiXWbi6GaHo', // Nelly — Hot In Herre (St. Louis Arch version)
    'https://www.youtube.com/watch?v=RtSDWq6HsJE', // Nelly — Ride Wit Me ft. St. Lunatics
    'https://www.youtube.com/watch?v=mNaMR8AyeWc', // Nelly — E.I.
    'https://www.youtube.com/watch?v=BfzsMQGqrt0', // Nelly — Air Force Ones
    'https://www.youtube.com/watch?v=HNGaa5Opfmc', // Nelly, St. Lunatics — Batter Up
    'https://www.youtube.com/watch?v=70o_F6Yo7ck', // Nelly — Pimp Juice
    'https://www.youtube.com/watch?v=NxNiGfPbCeg', // Zeus Rebel Waters — LUV
    'https://www.youtube.com/watch?v=d9r788ZZ678', // Zeus Rebel Waters — Baby
  ],

  // ---- "THE RIVER LEDGER" — the dark St. Louis story (Howard, Dec 2026) ----
  tasks: [
    { zone: 'NORTH SIDE SAFE HOUSE', title: '1. Sync Q32.32 Safe House Deck' },
    { zone: 'WASHINGTON AVE', title: '2. Inject Telemetry at Washington Ave Pod' },
    { zone: 'GATEWAY ARCH GROUNDS', title: '3. Align Arch Grounds Signal Dish' },
    { zone: 'KIENER PLAZA FOUNTAIN', title: '4. Cool Core in the Kiener Plaza Fountain' },
    { zone: "LACLEDE'S LANDING", title: "5. Match Live Laclede's Landing Radio" },
    { zone: 'NORTH BROADWAY', title: '6. Recover the River Ledger Page on N Broadway' },
    { zone: 'UNION STATION', title: '7. Survive 11500K Singularity Hold at Union Station' },
    { zone: 'TRUTH AVE PORTAL', title: '8. Manifest Truth Ave Gate (Exit Map)' },
    { zone: 'INSIDE TRUTH AVE', title: '9. CORE INVERSION: Return the River Ledger' },
  ],
  story: {
    title: 'THE RIVER LEDGER',
    intro: 'Before Howard ever built his grid up the Missouri River, he kept his first ledger on the Mississippi. Every soul that crossed the river at St. Louis was written down in river water — and the city kept feeding him names it wanted to forget. Tonight the river is rising, the lamps on Eads Bridge are going out one by one, and you wake in a North Side safe house with your own name already wet on the page. Eight tasks open Truth Ave. The ninth, inside the fold, returns the ledger to the river.',
    scripts: {
      intro: "Welcome to St. Louis, Runner. Before any grid up the Missouri, there was this river — and before the river forgot, I wrote everything down. Every name that crossed at the Gateway is in my ledger. Yours is the newest. Eight tasks open Truth Ave. The ninth, inside the fold, is the only way to take your name back.",
      broadcast: "The river is up tonight, Runner. Hear it under Washington Avenue? That's my ink moving. Run for the pods. I'll be on the levee, reading your name out loud.",
      truthOpen: "Manifest verified. Truth Ave is open over the North Side. Cross now and your body walks out — or stop at Node Nine inside the fold and give the river ledger back to the water.",
      soulSevered: "Core inversion complete. The ledger is soaked through — the ink is running back to the river, and every name on that page is free. Yours too. Step through the threshold, Runner.",
      winWithSoul: "You slammed the safe house door as the Arch went dark for one long second. On the river, the ledger came apart page by page, and the names floated south, free. Howard's book is empty tonight. You escaped St. Louis with your soul and your AfroKoin.",
      winWithoutSoul: "You crossed Truth Ave alive, Runner, but you left Node Nine standing. Your body made it home. Your name is still drying on Howard's page — and the river always rises again.",
      captured: "Howard caught you on the levee with the river at your heels. 'The river keeps everything,' he whispered, and your name sank into the ledger with the rest. In this city, the water remembers — and so does he.",
      capturedLine: "The river keeps everything, Runner. Now it keeps you.",
      huntIntro: "You are Howard now. The levee, the Landing, Union Station — all of it answers to your ledger. Fifteen minutes. Find the runners and write them into the river.",
      huntEnd: "The hunt is over. The river rolls on, and every name you wrote stays on the ledger until someone takes it back.",
    },
    taunts: {
      'NORTH SIDE SAFE HOUSE': ["The North Side remembers every address the city ever crossed out. So do I."],
      'WASHINGTON AVE': ["Washington Avenue was all garment lofts and shoe factories. Long shifts, short pay. I kept those books too.", "MetroLink runs right under your feet. So does my ledger."],
      'GATEWAY ARCH GROUNDS': ["Look up, Runner. Six hundred thirty feet of steel. They called it a gateway west. It's a staple — holding this city to my page.", "The higher the steel, the longer the shadow. You're standing in mine."],
      'KIENER PLAZA FOUNTAIN': ["Cool your core all you want. River water always finds its way back to me."],
      "LACLEDE'S LANDING": ["These are the oldest streets in the city — cobblestones the river laid down before the city had a name. The river learned mine first.", "Hear the calliope on the riverboat? It plays for every name I collect."],
      'NORTH BROADWAY': ["The barges unloaded on North Broadway for a century. Some cargo nobody wrote down. I did."],
      'UNION STATION': ["West of these rails was Mill Creek Valley — twenty thousand people, forty churches, eight hundred businesses, cleared for rail yards and highway starting in 1959. The city erased the addresses. I kept the names. That's what this ledger is, Runner.", "Hold the light if you can. Eleven thousand five hundred Kelvin. The trains never stopped for anybody else."],
      'TRUTH AVE PORTAL': ["The fold opens over the North Side. Every runner thinks the door is the end. It's only the margin of the page."],
      'INSIDE TRUTH AVE': ["Inside the fold the river runs backwards. Take the ledger, Runner — if you can carry that many names."],
    },
    beats: {
      2: "SIGNAL: the river is rising. Eads Bridge lamps going dark, east to west.",
      3: "The Arch hums when Howard is near. Somewhere under the steel, a page turns.",
      5: "Riverboat calliope on the Landing. The tune skips — Howard is listening.",
      6: "You found a torn ledger page: a list of North Side addresses, every one crossed out in river ink.",
      7: "Union Station: west of these tracks stood Mill Creek Valley, home to about 20,000 people, mostly Black, razed for urban renewal starting in 1959. The Pillars of the Valley memorial honors them today.",
    },
  },
  kit: false,
  // Applied to on-screen text, captions and Howard's voice lines in St. Louis.
  text: [
    // Truth Ave is Kansas City's alone: here the game is The River Ledger
    [/TRUTH AVE RELAY/g, 'THE RIVER LEDGER'], [/Truth Ave Relay/g, 'The River Ledger'], [/(^|[.!?:]\s+)Truth Ave/g, '$1The River Ledger'], [/TRUTH AVE/g, 'THE RIVER LEDGER'], [/Truth Ave/g, 'the River Ledger'], [/TRUTH-AVE/g, 'THE RIVER LEDGER'], [/the the River Ledger/g, 'the River Ledger'], [/THE THE RIVER LEDGER/g, 'THE RIVER LEDGER'],
    [/KANSAS CITY/g, 'ST. LOUIS'], [/Kansas City/g, 'St. Louis'], [/\bKCMO\b/g, 'STL'], [/\bKCPD\b/g, 'SLMPD'],
    [/INDEPENDENCE AVE(NUE)?/g, 'WASHINGTON AVE'], [/Independence Ave(nue)?/g, 'Washington Ave'], [/Independence/g, 'Washington'],
    [/CLIFF DRIVE/g, 'ARCH GROUNDS'], [/Cliff Drive/g, 'the Arch grounds'],
    [/THE PASEO/g, 'KIENER PLAZA'], [/The Paseo/g, 'Kiener Plaza'], [/PASEO/g, 'KIENER'], [/Paseo/g, 'Kiener'],
    [/18TH (&|&amp;) VINE/g, "LACLEDE'S LANDING"], [/18th (&|&amp;) Vine/g, "Laclede's Landing"],
    [/PROSPECT AVE(NUE)?/g, 'N BROADWAY'], [/Prospect Ave(nue)?/g, 'North Broadway'], [/PROSPECT/g, 'BROADWAY'], [/Prospect/g, 'Broadway'],
    [/TRUMAN( RD)?/g, 'UNION STATION'], [/Truman( Rd)?/g, 'Union Station'], [/Northeast/g, 'North Side'], [/NORTHEAST/g, 'NORTH SIDE'],
    [/\bKC\b/g, 'STL'],
  ],
  // St. Louis set pieces built by stl-landmarks.js (lat/lon; scenery + solid footprints).
  set: {
    kind: 'stl',
    arch: { lat: 38.6247, lon: -90.1848 },
    oldCourthouse: { lat: 38.6256, lon: -90.1895 },
    busch: { lat: 38.6226, lon: -90.1928 },
    cityHall: { lat: 38.6259, lon: -90.1995 },
    unionStation: { lat: 38.6256, lon: -90.2082 },
    food: [
      { kind: 'castle', name: 'BLACK CASTLE', sub: 'SLIDERS · OPEN 24 HRS', eat: 'a sack of sliders', heal: 25, lat: 38.6398, lon: -90.1952 },
      { kind: 'wok', name: 'GOLDEN WOK', sub: 'ST. PAUL SANDWICH · CHOP SUEY', eat: 'a St. Paul sandwich', heal: 40, lat: 38.6412, lon: -90.2118 },
      { kind: 'pizza', name: "PROVEL PIE CO.", sub: 'THIN CRUST · SQUARE CUT', eat: 'provel square-cut pizza', heal: 35, lat: 38.6290, lon: -90.2120 },
      { kind: 'custard', name: 'CONCRETE CORNER', sub: 'FROZEN CUSTARD · UPSIDE-DOWN SHAKES', eat: 'a frozen custard concrete', heal: 30, lat: 38.6216, lon: -90.2020 },
      { kind: 'bbq', name: 'SOULARD SMOKE', sub: 'PORK STEAKS · ST. LOUIS-CUT RIBS', eat: 'a pork steak', heal: 45, lat: 38.6290, lon: -90.1950 },
      { kind: 'cake', name: 'GOOEY BUTTER BAKERY', sub: 'GOOEY BUTTER CAKE · T-RAVS', eat: 'toasted ravioli (T-ravs)', heal: 30, lat: 38.6330, lon: -90.2060 },
      { kind: 'wok', name: 'JADE DRAGON', sub: 'ST. PAUL SANDWICH · CRAB RANGOON', eat: 'crab rangoon and a St. Paul sandwich', heal: 40, lat: 38.6380, lon: -90.2040 },
      { kind: 'wok', name: 'LUCKY HOUSE', sub: 'EGG FOO YOUNG · CHOP SUEY · CARRY OUT', eat: 'egg foo young with brown gravy', heal: 35, lat: 38.6442, lon: -90.2005 },
      { kind: 'donut', name: 'GLAZED & CONFUSED', sub: 'JELLY INJECTIONS · FILLED TO ORDER', eat: 'a jelly injection (a jelly donut, filled while you wait)', heal: 25, lat: 38.6305, lon: -90.21435 },
    ],
    // Not food: walk up and Howard, the only employee, has a word. Same Howard at every counter in the state.
    shops: [
      { kind: 'gas', name: "HOWARD'S GAS & GO", sub: 'UNLEADED · DIESEL · COLD DRINKS', howard: 'Pump 2 sticks. I pump it for you. I also run the register. And the car wash.', lat: 38.6345, lon: -90.2150 },
      { kind: 'corner', name: 'CORNER STOP', sub: 'SNACKS · LOTTO · OPEN LATE', howard: "Chips are on aisle one. There is only aisle one. I'm the manager of aisle one.", lat: 38.6395, lon: -90.2080 },
      { kind: 'liquorlaw', name: 'BOTTOMS UP LIQUOR', sub: 'BEER · WINE · SPIRITS', upstairs: 'SPLIT DECISION · DIVORCE LAW · 2ND FL', howard: 'Downstairs I sell the bottle. Upstairs I file the papers. Same guy, same stairs, free consultation.', lat: 38.6365, lon: -90.1985 },
      { kind: 'clinic', name: 'NEW YOU GLP-1 CLINIC', sub: 'WEEKLY SHOTS · NEXT TO THE DONUTS', howard: 'I run the clinic and the donut shop next door. Business is good on both sides of the wall.', lat: 38.6305, lon: -90.2160 },
    ],
    river: { bankLon: -90.1820, widthM: 620, eads: { lat: 38.6311 }, boat: { lat: 38.6262 } },
    landing: { lat: 38.6311, lon: -90.1856 },
    kiener: { lat: 38.6259, lon: -90.1915 },
  },
};


/* ------------------------------------------------- Columbia & Jefferson City (shared builder) */
function makeCity(d) {
  const geo = makeGeodesic(d.anchor), P = (lat, lon) => geo.toMeters(lat, lon);
  const ew = d.arterials.filter((a) => a.lat1 === a.lat2), ns = d.arterials.filter((a) => a.lon1 === a.lon2);
  const zOf = (a) => P(a.lat1, d.anchor.lon).z, xOf = (a) => P(d.anchor.lat, a.lon1).x;
  const xr = (a) => [P(a.lat1, a.lon1).x, P(a.lat2, a.lon2).x].sort((u, v) => u - v), zr = (a) => [P(a.lat1, a.lon1).z, P(a.lat2, a.lon2).z].sort((u, v) => u - v);
  const lm = d.landmarks, near = (i, dx, dz, yaw = 0) => { const p = P(lm[i].lat, lm[i].lon); return [Math.round(p.x + dx), Math.round(p.z + dz), yaw]; };
  const [e0, e1] = ew, [n0, n1] = ns, R = Math.round;
  const ex = xr(e0), nz = zr(n0), ex1 = xr(e1), nz1 = zr(n1);
  return {
    ...d,
    landmarks: lm.map((l, i) => ({ id: i + 1, ...l })),
    rail: { z: R(P(d.railLat, d.anchor.lon).z), x0: R(P(d.anchor.lat, d.railLon[0]).x), x1: R(P(d.anchor.lat, d.railLon[1]).x) },
    parked: [near(0, -14, 14), near(1, -18, 18), near(3, -14, 14), near(4, -14, 30, Math.PI / 2), near(5, -14, 14, Math.PI), near(6, -14, 14)],
    ground: [R((P(d.anchor.lat, d.offline[1]).x + P(d.anchor.lat, d.offline[3]).x) / 2), R((P(d.offline[0], d.anchor.lon).z + P(d.offline[2], d.anchor.lon).z) / 2)],
    sentinels: [
      { a: [R(ex[0] + 120), R(zOf(e0) + 6)], b: [R(ex[1] - 120), R(zOf(e0) + 6)], base: 'marcus' },
      { a: [R(xOf(n1) + 6), R(nz1[0] + 60)], b: [R(xOf(n1) + 6), R(nz1[1] - 60)], base: 'tasha' },
      { a: [R(ex1[0] + 120), R(zOf(e1) + 6)], b: [R(ex1[1] - 120), R(zOf(e1) + 6)], base: 'devon' },
      { a: [R(ex1[1] - 120), R(zOf(e1) - 6)], b: [R(ex1[0] + 120), R(zOf(e1) - 6)], base: 'elena' },
    ],
    rivals: [[[R(ex[0] + 80), R(zOf(e0) + 8)], [R(ex[1] - 80), R(zOf(e0) + 8)]], [[R(xOf(n0) + 6), R(nz[0] + 40)], [R(xOf(n0) + 6), R(nz[1] - 40)]], [[R(xOf(n1) - 6), R(nz1[0] + 40)], [R(xOf(n1) - 6), R(nz1[1] - 40)]]],
    decoys: [-70, 130, 380].map((x) => Math.max(ex[0] + 20, Math.min(ex[1] - 20, x))),
    transit: [
      { id: 'ns-n', label: d.bus + ' · ' + n0.name, kind: 'bus', axis: 'z', lane: R(xOf(n0) - 4.25), from: R(nz[1] - 20), to: R(nz[0] + 20), speed: 9, phase: 0, stops: [R(nz[0] + 20), R(zOf(e0)), R(nz[1] - 20)] },
      { id: 'ns-s', label: d.bus + ' · ' + n0.name, kind: 'bus', axis: 'z', lane: R(xOf(n0) + 4.25), from: R(nz[0] + 20), to: R(nz[1] - 20), speed: 9, phase: 0.45, stops: [R(nz[0] + 20), R(zOf(e0)), R(nz[1] - 20)] },
      { id: 'ew', label: d.bus + ' · ' + e1.name, kind: 'bus', axis: 'x', lane: R(zOf(e1) + 4), from: R(ex1[0] + 30), to: R(ex1[1] - 30), speed: 8, phase: 0.2, stops: [R(ex1[0] + 30), 0, R(ex1[1] - 30)] },
    ],
    radio: d.radio || null, kit: false,
  };
}

const COMO = makeCity({
  id: 'como', name: 'Columbia', short: 'COMO', grid: 'COMO GRID', police: 'CPD', title: 'COLUMBIA: THE ASH LEDGER', game: 'The Ash Ledger', bus: 'GO COMO',
  anchor: Object.freeze({ lat: 38.9515, lon: -92.3270, alt: 230.0 }), // Broadway & 9th St
  landmarks: [
    { name: 'HOME SAFE HOUSE (NORTH CENTRAL)', lat: 38.9578, lon: -92.3290, task: '1. Sync Q32.32 Safe House Deck' },
    { name: 'BROADWAY & 9TH ST', lat: 38.9515, lon: -92.3270, task: '2. Inject Telemetry at the Broadway Pod' },
    { name: 'FLAT BRANCH CREEK BLUFF', lat: 38.9497, lon: -92.3335, task: '3. Align Flat Branch Signal Dish' },
    { name: 'PEACE PARK FOUNTAIN', lat: 38.9488, lon: -92.3245, task: '4. Cool Core in the Peace Park Fountain' },
    { name: 'THE DISTRICT · BROADWAY', lat: 38.9515, lon: -92.3235, task: '5. Match Live District Radio' },
    { name: 'COLLEGE AVE & ASH ST', lat: 38.9548, lon: -92.3203, task: '6. Recover the College Ave Dead-Drop' },
    { name: 'THE COLUMNS RELAY SPIRE', lat: 38.9470, lon: -92.3310, task: '7. Survive 11500K Singularity Hold' },
    { name: 'TRUTH AVE QUANTUM FOLD PORTAL', lat: 38.9520, lon: -92.3320, task: '8. Manifest Truth Ave Gate' },
    { name: 'CORE INVERSION NODE (TRUTH AVE)', lat: 38.9532, lon: -92.3320, task: '9. Sever Soul-Ledger Inside Fold' },
  ],
  arterials: [
    { name: 'BROADWAY', lat1: 38.9515, lon1: -92.3420, lat2: 38.9515, lon2: -92.3170, width: 16 },
    { name: 'ELM ST', lat1: 38.9480, lon1: -92.3365, lat2: 38.9480, lon2: -92.3203, width: 14 },
    { name: 'PROVIDENCE RD', lat1: 38.9600, lon1: -92.3365, lat2: 38.9410, lon2: -92.3365, width: 18 },
    { name: 'COLLEGE AVE', lat1: 38.9600, lon1: -92.3203, lat2: 38.9410, lon2: -92.3203, width: 18 },
    { name: 'ASH ST', sourceReplaced: true, lat1: 38.9548, lon1: -92.3420, lat2: 38.9548, lon2: -92.3170, width: 14 },
    { name: '9TH ST', sourceReplaced: true, lat1: 38.9515, lon1: -92.3270, lat2: 38.9482, lon2: -92.3270, width: 12 },
  ],
  arterialOSM: /^broadway|elm street|providence road|college avenue|ash street|9th street/i,
  truth: { lat1: 38.9520, lat2: 38.9543, lon: -92.3320, width: 10 },
  railLat: 38.9592, railLon: [-92.3400, -92.3180],
  osmBbox: '38.9405,-92.3420,38.9600,-92.3170',
  offline: [38.9420, -92.3380, 38.9570, -92.3190],
  labels: { home: 'HOME · SAFE HOUSE', marquee: 'THE DISTRICT · BROADWAY', bodega: 'CORNER STORE · CLOSED', spire: 'THE COLUMNS RELAY SPIRE' },
  tasks: [
    { zone: 'NORTH CENTRAL SAFE HOUSE', title: '1. Sync Q32.32 Safe House Deck' },
    { zone: 'BROADWAY', title: '2. Inject Telemetry at the Broadway Pod' },
    { zone: 'FLAT BRANCH BLUFF', title: '3. Align Flat Branch Signal Dish' },
    { zone: 'PEACE PARK FOUNTAIN', title: '4. Cool Core in the Peace Park Fountain' },
    { zone: 'THE DISTRICT', title: '5. Match Live District Radio' },
    { zone: 'COLLEGE AVE', title: '6. Recover the College Ave Dead-Drop' },
    { zone: 'THE COLUMNS', title: '7. Survive 11500K Singularity Hold at the Columns' },
    { zone: 'TRUTH AVE PORTAL', title: '8. Manifest Truth Ave Gate (Exit Map)' },
    { zone: 'INSIDE TRUTH AVE', title: '9. CORE INVERSION: Burn the Ash Ledger' },
  ],
  story: {
    title: 'THE ASH LEDGER',
    intro: 'On the night of January 9, 1892, Academic Hall burned to the ground and six limestone columns were left standing in the cold. Everyone in Columbia knows that much. What they don\'t know is that Howard was there with his ledger open, writing down every name the smoke carried off. The Columns have been holding that page up ever since. Tonight the bells are wrong, the District is too quiet, and your name is already written in ash. Eight tasks open Truth Ave. The ninth, inside the fold, burns the ledger for good.',
    scripts: {
      intro: "Welcome to Columbia, Runner. Six columns, one fire, and a ledger that never burned. I wrote down every name the smoke carried off in 1892 — and tonight I added yours. Eight tasks open Truth Ave. The ninth, inside the fold, is the only fire that can touch my book.",
      broadcast: "Broadway is quiet tonight, Runner. Too quiet for a college town. That's because they can all hear me turning pages. Run for the pods.",
      truthOpen: "Manifest verified. Truth Ave is open behind Broadway. Cross now and you walk out — or stop at Node Nine and set the ash ledger on fire.",
      soulSevered: "Core inversion complete. The ash ledger caught. Every name in it is smoke again — free. Yours too. Step through, Runner.",
      winWithSoul: "You slammed the safe house door as the Columns went dark for one breath. Somewhere on the Quad, a ledger finished burning. Howard's page is blank. You escaped Columbia with your soul and your AfroKoin.",
      winWithoutSoul: "You made it out of the fold, Runner, but Node Nine is still standing. Your body is home. Your name is still in the ash — and ash keeps.",
      captured: "Howard caught you under the Columns. 'Limestone doesn't burn,' he whispered, 'and neither does my ledger.' Your name settled into the ash with the rest.",
      capturedLine: "Limestone doesn't burn, Runner. Neither does my ledger.",
      huntIntro: "You are Howard now. Broadway, the District, the Quad — all of it answers to your ledger. Fifteen minutes. Write them into the ash.",
      huntEnd: "The hunt is over. The ash settles, and every name you wrote stays until someone burns the page.",
    },
    taunts: {
      'NORTH CENTRAL SAFE HOUSE': ["Quiet street, Runner. Quiet streets are where I write the neatest."],
      BROADWAY: ["Every storefront on Broadway has a back door. I hold all the keys.", "Hear the bars emptying out? Nobody's coming to help a runner at closing time."],
      'FLAT BRANCH BLUFF': ["Flat Branch used to flood this whole valley. Water keeps records too. Mine are better."],
      'PEACE PARK FOUNTAIN': ["Peace Park. Cool your core, Runner. Peace is the one thing I never sell."],
      'THE DISTRICT': ["The District never sleeps. Neither do I."],
      'COLLEGE AVE': ["College Avenue. So many students, so many names. I never lose a roster."],
      'THE COLUMNS': ["Six columns held up a burning building in 1892. They're holding up my ledger now. Hold the light, Runner, if you can.", "Forty-three feet of limestone. They outlasted the fire. They'll outlast you."],
      'TRUTH AVE PORTAL': ["The fold opens behind Broadway. Every runner thinks the door is the end."],
      'INSIDE TRUTH AVE': ["Inside the fold it is always January, 1892. Can you smell the smoke?"],
    },
    beats: {
      3: "The creek is running backwards under the Flat Branch bridge. Howard is close.",
      5: "Every bar sign on Broadway flickers at once. Someone is reading names out loud.",
      7: "The Columns: on January 9, 1892, Academic Hall burned and its six limestone columns were all that stayed standing. They still are.",
    },
  },
  text: [
    // Truth Ave is Kansas City's alone: here the game is The Ash Ledger
    [/TRUTH AVE RELAY/g, 'THE ASH LEDGER'], [/Truth Ave Relay/g, 'The Ash Ledger'], [/(^|[.!?:]\s+)Truth Ave/g, '$1The Ash Ledger'], [/TRUTH AVE/g, 'THE ASH LEDGER'], [/Truth Ave/g, 'the Ash Ledger'], [/TRUTH-AVE/g, 'THE ASH LEDGER'], [/the the Ash Ledger/g, 'the Ash Ledger'], [/THE THE ASH LEDGER/g, 'THE ASH LEDGER'],
    [/KANSAS CITY/g, 'COLUMBIA'], [/Kansas City/g, 'Columbia'], [/\bKCMO\b/g, 'COMO'], [/\bKCPD\b/g, 'CPD'],
    [/INDEPENDENCE AVE(NUE)?/g, 'BROADWAY'], [/Independence Ave(nue)?/g, 'Broadway'], [/Independence/g, 'Broadway'],
    [/CLIFF DRIVE/g, 'FLAT BRANCH'], [/Cliff Drive/g, 'Flat Branch'],
    [/THE PASEO/g, 'PEACE PARK'], [/The Paseo/g, 'Peace Park'], [/PASEO/g, 'PEACE PARK'], [/Paseo/g, 'Peace Park'],
    [/18TH (&|&amp;) VINE/g, 'THE DISTRICT'], [/18th (&|&amp;) Vine/g, 'the District'],
    [/PROSPECT AVE(NUE)?/g, 'COLLEGE AVE'], [/Prospect Ave(nue)?/g, 'College Ave'], [/PROSPECT/g, 'COLLEGE'], [/Prospect/g, 'College'],
    [/TRUMAN( RD)?/g, 'ELM ST'], [/Truman( Rd)?/g, 'Elm St'], [/Northeast/g, 'North Central'], [/NORTHEAST/g, 'NORTH CENTRAL'],
    [/\bKC\b/g, 'COMO'],
  ],
  set: {
    kind: 'como',
    columns: { lat: 38.9461, lon: -92.3289 }, jesse: { lat: 38.9447, lon: -92.3289 },
    food: [
      { kind: 'pizza', name: "BARD'S PIZZA", sub: 'BY THE SLICE · SINCE FOREVER', eat: 'a slice from the Bard', heal: 35, lat: 38.9505, lon: -92.3262 },
      { kind: 'bbq', name: 'BACK-ROOM BURGERS', sub: 'POOL TABLES · CASH ONLY', eat: 'a back-room burger', heal: 40, lat: 38.9525, lon: -92.3300 },
      { kind: 'cake', name: 'HOLE TRUTH DONUTS', sub: 'DOUGHNUTS · LATE NIGHT', eat: 'a fresh doughnut', heal: 25, lat: 38.9535, lon: -92.3240 },
    ],
    shops: [
      { kind: 'gas', name: "HOWARD'S GAS & GO", sub: 'UNLEADED · DIESEL · COLD DRINKS', howard: 'Same Howard as St. Louis. I drive fast between stations.', lat: 38.9560, lon: -92.3310 },
      { kind: 'corner', name: 'CAMPUS CORNER STOP', sub: 'RAMEN · ENERGY DRINKS · OPEN LATE', howard: 'Finals week, I sell coffee by the gallon. I also ring it up. Only one of me.', lat: 38.9490, lon: -92.3220 },
      // The source-mapped Melbourne St centreline is -92.3200 here. Keep the fictional shop on the east curb,
      // not in the walking/driving lane; the visible placement remains an approximation, not a surveyed address.
      { kind: 'liquor', name: 'TIGER SPIRITS', sub: 'BEER · WINE · ID REQUIRED', howard: 'I card everybody. Even me.', lat: 38.9545, lon: -92.31985 },
    ],
  },
});

const JC = makeCity({
  id: 'jc', name: 'Jefferson City', short: 'JC', grid: 'JEFF CITY GRID', police: 'JCPD', title: 'JEFFERSON CITY: THE WALLS LEDGER', game: 'The Walls Ledger', bus: 'JEFFTRAN',
  anchor: Object.freeze({ lat: 38.5772, lon: -92.1710, alt: 190.0 }), // High St & Madison St
  landmarks: [
    { name: 'HOME SAFE HOUSE (OLD TOWN)', lat: 38.5758, lon: -92.1760, task: '1. Sync Q32.32 Safe House Deck' },
    { name: 'HIGH ST & MADISON', lat: 38.5772, lon: -92.1710, task: '2. Inject Telemetry at the High Street Pod' },
    { name: 'CAPITOL BLUFF OVERLOOK', lat: 38.5800, lon: -92.1800, task: '3. Align Capitol Bluff Signal Dish' },
    { name: 'CAPITOL LAWN FOUNTAIN', lat: 38.5779, lon: -92.1748, task: '4. Cool Core in the Capitol Fountain' },
    { name: 'HIGH STREET · DOWNTOWN', lat: 38.5772, lon: -92.1670, task: '5. Match Live High Street Radio' },
    { name: 'LAFAYETTE & DUNKLIN', lat: 38.5700, lon: -92.1630, task: '6. Recover the Lafayette Dead-Drop' },
    { name: 'THE WALLS RELAY SPIRE', lat: 38.5760, lon: -92.1590, task: '7. Survive 11500K Singularity Hold' },
    { name: 'TRUTH AVE QUANTUM FOLD PORTAL', lat: 38.5712, lon: -92.1750, task: '8. Manifest Truth Ave Gate' },
    { name: 'CORE INVERSION NODE (TRUTH AVE)', lat: 38.5728, lon: -92.1750, task: '9. Sever Soul-Ledger Inside Fold' },
  ],
  arterials: [
    { name: 'HIGH ST', lat1: 38.5772, lon1: -92.1860, lat2: 38.5772, lon2: -92.1600, width: 16 },
    { name: 'DUNKLIN ST', lat1: 38.5700, lon1: -92.1860, lat2: 38.5700, lon2: -92.1580, width: 16 },
    { name: 'MADISON ST', lat1: 38.5785, lon1: -92.1710, lat2: 38.5660, lon2: -92.1710, width: 14 },
    { name: 'LAFAYETTE ST', lat1: 38.5785, lon1: -92.1630, lat2: 38.5660, lon2: -92.1630, width: 14 },
    { name: 'MCCARTY ST', lat1: 38.5752, lon1: -92.1860, lat2: 38.5752, lon2: -92.1600, width: 14 },
    { name: 'BROADWAY', sourceReplaced: true, lat1: 38.5790, lon1: -92.1790, lat2: 38.5660, lon2: -92.1790, width: 14 },
    { name: 'CAPITOL AVE', sourceReplaced: true, lat1: 38.5785, lon1: -92.1700, lat2: 38.5785, lon2: -92.1560, width: 14 },
  ],
  arterialOSM: /high street|dunklin street|madison street|lafayette street|mccarty street|^broadway|capitol avenue/i,
  truth: { lat1: 38.5712, lat2: 38.5742, lon: -92.1750, width: 10 },
  railLat: 38.5806, railLon: [-92.1860, -92.1580],
  osmBbox: '38.5650,-92.1870,38.5812,-92.1550',
  offline: [38.5665, -92.1850, 38.5800, -92.1580],
  labels: { home: 'HOME · SAFE HOUSE', marquee: 'HIGH STREET · DOWNTOWN', bodega: 'CORNER STORE · CLOSED', spire: 'THE WALLS RELAY SPIRE' },
  tasks: [
    { zone: 'OLD TOWN SAFE HOUSE', title: '1. Sync Q32.32 Safe House Deck' },
    { zone: 'HIGH STREET', title: '2. Inject Telemetry at the High Street Pod' },
    { zone: 'CAPITOL BLUFF', title: '3. Align Capitol Bluff Signal Dish' },
    { zone: 'CAPITOL FOUNTAIN', title: '4. Cool Core in the Capitol Fountain' },
    { zone: 'DOWNTOWN', title: '5. Match Live High Street Radio' },
    { zone: 'LAFAYETTE ST', title: '6. Recover the Lafayette Dead-Drop' },
    { zone: 'THE WALLS', title: '7. Survive 11500K Singularity Hold at the Walls' },
    { zone: 'TRUTH AVE PORTAL', title: '8. Manifest Truth Ave Gate (Exit Map)' },
    { zone: 'INSIDE TRUTH AVE', title: '9. CORE INVERSION: Break the Walls Ledger' },
  ],
  story: {
    title: 'THE WALLS LEDGER',
    intro: 'In March 1836 the Missouri State Penitentiary opened on the bluff over the Missouri River, and for 168 years it never closed. They called it the Walls. In 1967, TIME called it the bloodiest 47 acres in America. Howard kept its intake register — and when the prison emptied in 2004, the register didn\'t. Tonight the Capitol dome is dark, the river fog is coming up Lafayette Street, and your name is the newest line in the book. Eight tasks open Truth Ave. The ninth, inside the fold, breaks the Walls ledger.',
    scripts: {
      intro: "Welcome to Jefferson City, Runner. The Capitol makes the laws. I keep the register. One hundred sixty-eight years of names went through the Walls, and I wrote every one. Tonight I wrote yours. Eight tasks open Truth Ave. The ninth, inside the fold, is the only way out of my book.",
      broadcast: "Hear the river under the bluff, Runner? It carried the stone that built the Walls. Run for the pods. The fog is coming up from the water, and so am I.",
      truthOpen: "Manifest verified. Truth Ave is open south of High Street. Cross now and your body walks — or stop at Node Nine and break the Walls ledger open.",
      soulSevered: "Core inversion complete. The register is torn at the spine. Every name in it walks out free tonight. Yours too, Runner. Step through.",
      winWithSoul: "You slammed the safe house door as the Capitol dome flickered back on. Down by the river, a ledger lay open and empty in the fog. You escaped Jefferson City with your soul and your AfroKoin.",
      winWithoutSoul: "You made it out of the fold, Runner, but you left Node Nine standing. Your body is home. Your name is still in the register — and the Walls always had room for one more.",
      captured: "Howard caught you in the river fog below the Walls. 'Nobody walks out of my register,' he whispered. The book closed on your name.",
      capturedLine: "Nobody walks out of my register, Runner.",
      huntIntro: "You are Howard now. The Capitol, High Street, the Walls — all of it answers to your register. Fifteen minutes. Write them in.",
      huntEnd: "The hunt is over. The fog lifts, and every name you wrote stays in the register until someone breaks it.",
    },
    taunts: {
      'OLD TOWN SAFE HOUSE': ["Old Town has thick walls, Runner. Thick walls are my specialty."],
      'HIGH STREET': ["High Street. Every lawmaker walks it. Every lawmaker's name is in a book somewhere.", "The Capitol makes the laws. I enforce the ledger."],
      'CAPITOL BLUFF': ["Look down at the river from the bluff, Runner. Everything that floats past ends up in my register."],
      'CAPITOL FOUNTAIN': ["Cool your core at the Capitol. Even the fountain works for the state."],
      DOWNTOWN: ["Downtown closes early. I don't."],
      'LAFAYETTE ST': ["Lafayette Street runs down to the old prison and up to Lincoln. One road, two kinds of book."],
      'THE WALLS': ["The Walls opened in 1836 and didn't close until 2004. Hold the light for fifteen seconds, Runner. Men held on in there for decades.", "TIME called it the bloodiest 47 acres in America. I called it inventory."],
      'TRUTH AVE PORTAL': ["The fold opens south of High Street. The gate is only the first page."],
      'INSIDE TRUTH AVE': ["Inside the fold, the cell doors never stop slamming. Keep running."],
    },
    beats: {
      3: "From the bluff you can see the river fog rolling toward the Walls.",
      6: "Up the hill is Lincoln University, founded in 1866 by soldiers of the 62nd and 65th U.S. Colored Infantry with their own pay. The one book Howard could never write in.",
      7: "The Missouri State Penitentiary operated from 1836 to 2004. In 1967 TIME called it the bloodiest 47 acres in America.",
    },
  },
  text: [
    // Truth Ave is Kansas City's alone: here the game is The Walls Ledger
    [/TRUTH AVE RELAY/g, 'THE WALLS LEDGER'], [/Truth Ave Relay/g, 'The Walls Ledger'], [/(^|[.!?:]\s+)Truth Ave/g, '$1The Walls Ledger'], [/TRUTH AVE/g, 'THE WALLS LEDGER'], [/Truth Ave/g, 'the Walls Ledger'], [/TRUTH-AVE/g, 'THE WALLS LEDGER'], [/the the Walls Ledger/g, 'the Walls Ledger'], [/THE THE WALLS LEDGER/g, 'THE WALLS LEDGER'],
    [/KANSAS CITY/g, 'JEFFERSON CITY'], [/Kansas City/g, 'Jefferson City'], [/\bKCMO\b/g, 'JEFF CITY'], [/\bKCPD\b/g, 'JCPD'],
    [/INDEPENDENCE AVE(NUE)?/g, 'HIGH ST'], [/Independence Ave(nue)?/g, 'High Street'], [/Independence/g, 'High Street'],
    [/CLIFF DRIVE/g, 'CAPITOL BLUFF'], [/Cliff Drive/g, 'the Capitol bluff'],
    [/THE PASEO/g, 'THE CAPITOL LAWN'], [/The Paseo/g, 'the Capitol lawn'], [/PASEO/g, 'CAPITOL'], [/Paseo/g, 'Capitol'],
    [/18TH (&|&amp;) VINE/g, 'HIGH STREET'], [/18th (&|&amp;) Vine/g, 'High Street'],
    [/PROSPECT AVE(NUE)?/g, 'LAFAYETTE ST'], [/Prospect Ave(nue)?/g, 'Lafayette Street'], [/PROSPECT/g, 'LAFAYETTE'], [/Prospect/g, 'Lafayette'],
    [/TRUMAN( RD)?/g, 'CAPITOL AVE'], [/Truman( Rd)?/g, 'Capitol Ave'], [/Northeast/g, 'Old Town'], [/NORTHEAST/g, 'OLD TOWN'],
    [/\bKC\b/g, 'JC'],
  ],
  set: {
    kind: 'jc',
    capitol: { lat: 38.5791, lon: -92.1730 }, mansion: { lat: 38.5779, lon: -92.1693 },
    walls: { lat: 38.5768, lon: -92.1560 }, lincoln: { lat: 38.5683, lon: -92.1612 },
    river: { side: 'north', bankLat: 38.5812, widthM: 380, bridgeLon: -92.1780, name: 'MISSOURI RIVER', bridgeName: 'MISSOURI RIVER BRIDGE' },
    food: [
      { kind: 'custard', name: 'CENTRAL CREAMERY', sub: 'ICE CREAM · MALTS · SINCE THE OLD DAYS', eat: 'a malt', heal: 30, lat: 38.5745, lon: -92.1690 },
      { kind: 'bbq', name: 'THE WALLS TAPHOUSE', sub: 'SMOKED CATFISH · RIB TIPS', eat: 'a plate of rib tips', heal: 40, lat: 38.5762, lon: -92.1600 },
      { kind: 'pizza', name: 'STATEHOUSE SLICE', sub: 'BY THE SLICE · LATE SESSION', eat: 'a statehouse slice', heal: 35, lat: 38.5762, lon: -92.1690 },
    ],
    shops: [
      // Keep the fictional station clear of the source-mapped E Capitol Ave / Marshall St junction.
      // This remains an approximate storefront position, not a surveyed address.
      { kind: 'gas', name: "HOWARD'S GAS & GO", sub: 'UNLEADED · DIESEL · COLD DRINKS', howard: 'Capitol traffic all session. I pump, I ring, I squeegee.', lat: 38.5736078, lon: -92.1648621 },
      { kind: 'corner', name: 'CAPITOL CORNER STOP', sub: 'SNACKS · LOTTO · PAPERS', howard: 'Every lawmaker buys gum here. I sell all of it myself.', lat: 38.5770, lon: -92.1720 },
      { kind: 'liquorlaw', name: 'LAST CALL LIQUOR', sub: 'BEER · WINE · SPIRITS', upstairs: 'UNCONTESTED · DIVORCE LAW · 2ND FL', howard: 'Liquor on the ground floor, lawyer up top. I do both shifts.', lat: 38.5750, lon: -92.1580 },
    ],
  },
});


// London: the Kansas City Werewolf's first city outside Missouri. Westminster to the Tower of London.
// Traffic drives on the left. Stage facts are real; buildings stream from OpenStreetMap when online.
// London street talk (heard from pedestrians near you). Light dialect, dark jokes aimed at the weather, the queue and the curse. Facts are real.
// g = voice gender, lang = preferred voice locale (falls back to en-GB), pitch tunes the timbre.
const LDN_CHATTER = [
  { who: 'Cockney geezer', g: 'm', lang: 'en-GB', pitch: 0.9, say: "I'm Hank Marvin, me. That's Cockney for starving. Hank Marvin, starvin'. Fish and chips off the Thames Chippy, and I'm not sharing." },
  { who: 'Cockney geezer', g: 'm', lang: 'en-GB', pitch: 0.9, say: "You look Hank Marvin, mate. Get a Sunday roast down you. The Yorkshire pudding is the whole point, and the wolf can have the gravy." },
  { who: 'Nigerian-British auntie', g: 'f', lang: 'en-NG', pitch: 1.0, say: "In this country we queue for everything, even the apocalypse. Stand behind me, wolf, and take your turn." },
  { who: 'Nigerian-British auntie', g: 'f', lang: 'en-NG', pitch: 1.0, say: "Cuppa first, panic second. That is how Britain survived the Blitz. Well, tea, and the RAF." },
  { who: 'Jamaican-British man', g: 'm', lang: 'en-GB', pitch: 0.85, say: "Mi love the pie and mash down at Tower Hill. The liquor is only parsley sauce, you know. Green. Don't ask what's in the fog." },
  { who: 'Jamaican-British man', g: 'm', lang: 'en-GB', pitch: 0.85, say: "Chicken and chips, that's the proper late-night food. The wolf is welcome, if he pays." },
  { who: 'Ghanaian-British woman', g: 'f', lang: 'en-GB', pitch: 1.05, say: "Keep left, love. We drive on the left, walk on the left, and apologise to lampposts when we hit them." },
  { who: 'Ghanaian-British woman', g: 'f', lang: 'en-GB', pitch: 1.05, say: "A and E is a four hour wait. For a werewolf bite it's six hours and a leaflet." },
  { who: 'Scottish woman', g: 'f', lang: 'en-GB', pitch: 1.1, say: "A wee scone with clotted cream at the Whitehall Tea Room. Cream first or jam first? That is how wars start in Devon and Cornwall." },
  { who: 'Cockney geezer', g: 'm', lang: 'en-GB', pitch: 0.9, say: "Seventy years, the Queen. Elizabeth the Second, never missed a cup of tea. God rest her. Now it is King Charles, and the Life Guards are still out on their horses." },
  { who: 'Londoner', g: 'm', lang: 'en-GB', pitch: 0.95, say: "Fog off the Thames. Last time it was this thick was the Great Smog of nineteen fifty two. Thousands died. That was coal. This one has teeth." },
  { who: 'Londoner', g: 'm', lang: 'en-GB', pitch: 0.95, say: "Tube's stopped again. Mind the gap, mind the wolf, mind your own business. That's the whole tradition." },
  { who: 'Londoner', g: 'f', lang: 'en-GB', pitch: 1.0, say: "Pie and mash, jellied eels, a pint. A dinner for kings and the damned." },
  { who: 'Londoner', g: 'm', lang: 'en-GB', pitch: 0.95, say: "Most British police don't carry guns, you know. So the wolf only has a truncheon to worry about. And the Met's tea break." },
  { who: 'Londoner', g: 'm', lang: 'en-GB', pitch: 0.95, say: "The Beefeaters at the Tower are Yeoman Warders. About thirty seven of them. Keep at least six ravens, or the kingdom falls. No pressure." },
  { who: 'Londoner', g: 'f', lang: 'en-GB', pitch: 1.0, say: "Big Ben is the bell, not the tower. The tower is Elizabeth Tower. People get it wrong, and then the wolf gets them." },
  { who: 'Londoner', g: 'f', lang: 'en-GB', pitch: 1.0, say: "Milk after the tea, or I will haunt you. Bank holiday, rain, and now a werewolf. Typical." },
];
/* Street talk, part two: one exchange per topic of the British-life list. A speaks (teaches), B answers (funny, dark). */
const LS = {
  cock: ['Cockney geezer', 'm', 'en-GB', 0.9], nan: ['Cockney nan', 'f', 'en-GB', 1.05], grime: ['Hackney lad', 'm', 'en-GB', 0.95],
  gyal: ['Peckham girl', 'f', 'en-GB', 1.1], jam: ['Jamaican-British man', 'm', 'en-GB', 0.85], aunt: ['Nigerian-British auntie', 'f', 'en-NG', 1.0],
  pub: ['Pub landlord', 'm', 'en-GB', 0.8], cab: ['Black cab driver', 'm', 'en-GB', 0.88], tube: ['Tube guard', 'f', 'en-GB', 0.95],
};
const LX = (a, say, b, reply) => ({ who: LS[a][0], g: LS[a][1], lang: LS[a][2], pitch: LS[a][3], say, reply: { who: LS[b][0], g: LS[b][1], lang: LS[b][2], pitch: LS[b][3], say: reply } });
LDN_CHATTER.push(
  LX('cock', "Cheers, mate, means thanks, goodbye, or a toast, all in one word. Efficient lot, us. Guv'nor is the boss, a bloke is any man, and bird is a woman, but that one's dated, so don't.", 'nan', "Don't call me bird, I'll peck you. And you, wolf, are a bloke with an unfortunate hobby."),
  LX('grime', "Proper means properly. Proper good, proper dodgy. Mint is great, and sorted means handled, fixed, done. Your curse, bruv? Not sorted.", 'gyal', "He's mint though, innit. Proper mint. A bit furry."),
  LX('nan', "Gutted is devastated. Chuffed is pleased. Knackered is exhausted. Skint is no money before payday. I'm all four, and it's only Tuesday.", 'cock', "Skint, knackered, gutted the wolf ate my pie. Chuffed about nothing."),
  LX('cab', "Dodgy means sketchy. A punter is a customer. A nutter is a wildcard. In this fog I've had all three in the back seat tonight.", 'cock', "Which one was the wolf?"),
  LX('grime', "Bantz is banter, playful ribbing and verbal sparring. And innit is a tag on the end that means right? The moon's big, innit.", 'gyal', "He roasted you, wolf, and you just stood there. Bantz."),
  LX('grime', "Wagwan means what's going on, it came from Jamaican patois. The mandem are the lads, the gyaldem the girls. Peng is gorgeous or tasty, and peak is bad luck. A wolf in the mandem is peak.", 'gyal', "Wagwan, wolf. Gyaldem say you look peng under the moon. Not the bite though. Peak."),
  LX('jam', "Allow it means drop it, stop that. Safe means cool, all good. Bruv is brother. So: allow it, bruv, safe. That's a whole conversation.", 'grime', "Allow it, bruv. Safe. See? I just said hello."),
  LX('cock', "Cockney rhyming slang. Apples and pears is stairs. Dog and bone is phone. Porkies, from pork pies, are lies. Have a butcher's, from butcher's hook, means have a look.", 'nan', "Don't tell me porkies. Pick up the dog and bone, ring your mum, and mind the apples and pears."),
  LX('cock', "More rhyming slang. Barnet, from Barnet Fair, is hair. Trouble and strife is the wife. Bees and honey is money. Tea leaf is a thief. Ruby Murray is a curry. And your boat race is your face.", 'nan', "I'll have a Ruby Murray with my bees and honey. Not enough bees. Not enough honey. Never is."),
  LX('cock', "Pie and mash, the East End classic. A meat pie, mash, and liquor, which is green parsley sauce, no booze in it. Jellied eels on the side, cold, with vinegar. Eaten by men who've seen things.", 'aunt', "I will pass on the eel, thank you. Even a wolf would pass."),
  LX('jam', "Fish and chips from the chippy. Cod or haddock, chunky chips, salt, malt vinegar. Mushy peas on the side, marrowfat peas mashed with butter and mint. Green. Don't judge.", 'nan', "Salt and vinegar, love. Never ketchup. We have standards, and a Blitz medal."),
  LX('cab', "A full English is bacon, sausage, eggs, beans, tomato, mushrooms, toast and black pudding. The new classic is the bacon naan roll, Punjabi bakery meets the fry-up.", 'grime', "Black pudding is blood, bruv. You're a werewolf. You'll love it."),
  LX('nan', "Sunday roast: carved meat, Yorkshire pudding, roast potatoes, vegetables, gravy. A carvery is the same in a pub, buffet style, with a queue.", 'cock', "A queue, naturally. Gravy over everything. Even the wolf gets gravy."),
  LX('gyal', "A Scotch egg is a boiled egg wrapped in sausage meat, breaded and fried. A sausage roll is pastry, from Greggs to fancy bakeries. And the meal deal: sandwich, snack, drink, one price.", 'cab', "The meal deal is the most British contract there is. Sign it and you're a commuter."),
  LX('cock', "Brick Lane beigel. Spelled the Jewish East End way, denser and chewier than a bagel. Salt beef on it, brined and steamed, with mustard. Open all night.", 'gyal', "Pop in at three a.m. under the full moon. Nobody asks questions."),
  LX('aunt', "Chicken tikka masala is British-Indian and nearly the national dish. Jerk chicken with rice and peas, Caribbean, all over London. Peri-peri chicken is grilled, Portuguese and Mozambican. And the late-night doner with chilli sauce and garlic sauce.", 'jam', "Jerk chicken with rice and peas. Don't argue, auntie. It's the best of the lot."),
  LX('nan', "A Cornish pasty is a crimped hand pie. Crumble and custard is warm fruit under oats. Sticky toffee pudding is date sponge in toffee sauce. Eton mess is strawberries, meringue and cream. And scones: jam first or cream first? Cornwall and Devon will fight you.", 'cock', "Jam first. Fight me. I've got a wolf behind me."),
  LX('cab', "Borough Market, by London Bridge. Cheese, sourdough, oysters, street stalls. Grazing, we call it. And London Bridge isn't falling down. It's been rebuilt, more than once.", 'gyal', "Grazing. The wolf's been grazing since the full moon. Look at that bin."),
  LX('aunt', "Builder's tea is strong black tea with milk and maybe sugar. And a cuppa is the offer. Someone upset? Cuppa. Someone dead? Cuppa. A wolf in the street? Cuppa.", 'nan', "Put the kettle on. The wolf takes two sugars."),
  LX('pub', "Cask ale is hand-pulled and served cellar-cool, not cold. And a round: everyone takes turns buying the drinks. Skip your round and you're finished in this town.", 'cock', "Half the year the pub's on the pavement anyway. And a pub garden is gold. Sit anywhere there's sun."),
  LX('pub', "Last orders is the bell. A lock-in is when the doors lock and the drinking carries on. Pimm's is summer in a jug. G and T is Victorian gin heritage. And crisps at the bar: ready salted, cheese and onion, or prawn cocktail.", 'nan', "Ring the bell, love. But not that one. That one's Big Ben's."),
  LX('gyal', "Tap water comes without ice unless you ask. Flat whites are everywhere in Soho, Shoreditch and Clerkenwell. Microfoam espresso, very serious faces.", 'grime', "Everyone in Shoreditch looks like they're dying, and doing it on a laptop."),
  LX('tube', "Mind the gap between the platform and the train. And on Tube escalators, stand on the right, walk on the left. Break that rule and the whole city looks at you.", 'cab', "Break it and the wolf won't be the scariest thing on that escalator."),
  LX('tube', "Tap in, tap out, Oyster or contactless, card or phone. Fares go by zone, one to six and beyond. People measure how far they live by zone, not miles.", 'cock', "Zone six. Might as well be Scotland."),
  LX('cab', "Black cab drivers do the Knowledge: years memorising every street and landmark, no satnav. And the night buses, the N routes, take over when the Tube stops.", 'grime', "Night bus. The only place you meet everybody at once and wish you hadn't."),
  LX('aunt', "Queueing is the quiet civic religion. If someone bumps you, you say sorry. We open every conversation with the weather, and we carry a brolly under a blue sky.", 'nan', "Lovely day for it. Mind the brolly. Sorry."),
  LX('cab', "Cars drive on the left, so crossing, look right first, then left. And postcodes are identity: SW, SE, E, N, NW, W. Say yours and people know your vibe.", 'gyal', "SE, innit. Peckham. Best postcode. Everyone else is just a number."),
  LX('pub', "Pub quiz night is weekly neighbourhood trivia. A bank holiday is a three-day weekend that reshapes the pubs and the trains. And cash is nearly dead. Tap your card or phone, even for a pint of milk.", 'cock', "Cash is for market traders and getaway drivers."),
  LX('cab', "North London versus South London. Friendly tribalism across the Thames. Friendly. Until the fare crosses the river.", 'gyal', "South's better. Fight me. The wolf's from Missouri and even he picked south."),
  LX('cock', "The East End: working-class roots, the docks and the markets, now glass towers at Docklands. And Soho and the West End: theatreland, neon, late dinners, and a long LGBTQ history.", 'nan', "My mum worked the docks. Now there's a Waitrose. Mind how you go."),
  LX('jam', "Camden and Chalk Farm: alternative markets, rock history, canal walks. And Notting Hill Carnival every August, a huge Caribbean street festival with the sound systems and the food.", 'grime', "Carnival, bruv. Bass in your chest like a second heartbeat. The wolf would howl in key."),
  LX('cock', "Football is Arsenal, Tottenham, Chelsea, West Ham, Palace, Fulham. Pick one, never switch, never sit with the wrong lot. Summer is cricket at Lord's or the Oval, and Wimbledon in SW19.", 'pub', "Cricket is five days of nothing and then tea. Beautiful."),
  LX('grime', "Rebellion in the record shops. Two-Tone, ska and punk. Then garage, grime and drill, from pirate radio to tower-block rhythm. London sounds like wherever you're standing.", 'gyal', "Grime, innit. Mention it right and you're family."),
  LX('grime', "Drum and bass and jungle: breakbeats born in this city, bass that rattles the walls. Britpop and indie: guitar nostalgia, venue circuits, pints thrown at the front.", 'cock', "Britpop. Pick a side. I picked Mondays."),
  LX('nan', "Blue plaques are round ceramic signs on houses saying who lived there. The royal parks are Hyde, Regent's, Greenwich and Richmond, the city's lungs. Charity shops are treasure hunts on every high street. And Sunday papers, toast, coffee.", 'cab', "Blue plaque for the wolf: here lived a man who stopped to help a friend. Sad, that."),
);
/* Street talk, part three: the haunted-London lore. Real places and objects, with the werewolf story laid over them. */
Object.assign(LS, {
  det: ['Special Branch detective', 'm', 'en-GB', 0.82], book: ['Soho bookseller', 'm', 'en-GB', 0.88], mud: ['Thames mudlark', 'f', 'en-GB', 0.95],
  witch: ['Hampstead hedge-witch', 'f', 'en-GB', 0.9], track: ['Tube trackwalker', 'm', 'en-GB', 0.92], ghost: ['A voice from the cemetery', 'f', 'en-GB', 0.7],
});
LDN_CHATTER.push(
  LX('mud', "Thames mudflats at low tide. Shingle, clay pipes, old coins, bones. Mudlarks have combed this foreshore for centuries. Tonight there's claw-marked driftwood too. I'm not touching that one.", 'cab', "A mudlark finds a coin. A wolf finds the mudlark. Circle of life, love."),
  LX('book', "Highgate Cemetery, west side. Victorian catacombs, the Egyptian Avenue, the Circle of Lebanon. Beautiful, overgrown, and in the story, a den. Go with a guide, in daylight, like a sensible person.", 'det', "Guide doesn't come after dark. I've asked."),
  LX('det', "Epping Forest, the old pollarded beeches. Hampstead Heath, the fog, the dark ponds, the tumulus. In the story, that's where the transformations happen, far from streetlights. In real life, it's dog walkers.", 'witch', "Dog walkers who've seen things, dear."),
  LX('cock', "The Ten Bells in Spitalfields. Victorian corner pub, Whitechapel fog, and a lot of legend about who drank there. Gas-lit alleys, wet cobbles. In the story, the smell of blood in the rain.", 'nan', "In real life, the smell of last night's lager. The wolf's welcome. Pay for your round."),
  LX('mud', "Crossbones Graveyard, in Southwark. An old burial ground for the poor, and the outcasts of medieval Bankside. Locals tie ribbons on the gate. Next door, the Clink, a real prison, on the Thames.", 'ghost', "Remember us, wolf. We were somebody's once."),
  LX('book', "St Dunstan in the East. A Wren church bombed in the Blitz, now a garden. Trees grow through the windows, moonlight through the arches. In the story, it's the quietest place in the city. In real life, it's the second quietest.", 'nan', "Don't tell people. They'll ruin it with picnics."),
  LX('cab', "The Tower of London and Traitors' Gate, the water entrance, where prisoners came in by boat. The Tower really kept a menagerie, lions, bears, a polar bear, until the 1830s. So a royal beast tale writes itself.", 'det', "A menagerie keeper's descendant is on my list. Trained in trapping apex predators. I'd like a word."),
  LX('det', "Smithfield Market at three a.m. Victorian ironwork, hooks, wet cobbles, sodium lamps, men in white coats. It's a working meat market, so nobody blinks at what comes in. A wolf blends right in.", 'cock', "Smithfield. Best bacon roll in London. Blood on the floor is just Tuesday."),
  LX('book', "The Old Operating Theatre in the attic of a church near London Bridge. Real. Wooden tiers, a surgeon's table, saws, jars. They used to operate with no anaesthetic. Quickly. Quite quickly.", 'ghost', "Quick doesn't mean kind."),
  LX('nan', "Postman's Park. A wall of ceramic plaques to ordinary people who died saving others. Real names, real courage. In our story it hides the names of slain hunters. In life, it's just the nicest wall in London.", 'det', "Nice wall. Read it. It'll do you good."),
  LX('track', "Beneath Ludgate Hill, the Fleet runs buried in a culvert. A lost river, foul. In the story, it's a werewolf highway. Chislehurst Caves, the chalk tunnels, are real, once an ammunition store and a wartime shelter.", 'mud', "Real tunnels, real dark. I don't need a wolf to be scared down there."),
  LX('book', "Brompton and Abney Park are Victorian cemeteries, colonnades and Gothic chapel ruins in the woods. Severndroog Castle is a triangular folly above Shooters Hill. Three-sided, like the curse. Look it up.", 'nan', "Three sides. He's gone numerology on us again."),
  LX('book', "A hallmarked silver bullet. Hand-cast, stamped with the leopard's head, the London Assay Office mark. Real silver is hallmarked, you see. A silver sword cane, a silver-nitrate lantern, silver-thread cord under the coat. In the story, silver is the language.", 'det', "In real life it's a very expensive spoon. Still don't want it in my chest."),
  LX('witch', "Wolfsbane tincture. Aconitum, monkshood, in a blue glass bottle with black wax. In real life it's a deadly plant, never touch it. In the story, it dulls the shift. I mix the safe kind: valerian, chamomile and a lot of tea.", 'nan', "Tea fixes everything. The kettle is on."),
  LX('book', "The Black Book of Wardour Street. Lunar cycles, pack bloodlines, binding sigils. And a brass orrery that predicts blood moons and eclipses. Greenwich keeps time for the world, so the astrologer there knows when the moon turns.", 'cab', "Greenwich Mean Time. Every wolf should be on time. Late wolves are rude."),
  LX('det', "Newgate manacles lined with silver wire. A Webley revolver with silver hollow-points. An ash-wood flaying knife. Don't take it as a recipe, take it as a warning: the hunters are real in this story, and they're tired.", 'ghost', "So are the hunted, Inspector."),
  LX('book', "An Enochian binding bell, bronze, rung to break a pack's howl. A tuning fork pitched to the Whispering Gallery in St Paul's. A mercury mirror that shows your wolf shadow before moonrise. Funny thing. The bell you want is in Elizabeth Tower.", 'det', "Ring that one, wolf. Thirteen bongs, and the curse breaks, they say."),
  LX('witch', "A plague doctor's beak mask, stuffed with herbs. That's real history, from 1665, the Great Plague, to keep the bad air off. In our story the herbs hide your scent from the pack. Smells like a pharmacy had a fight with a garden.", 'cock', "I'd rather smell like pie and mash."),
  LX('nan', "A mistletoe and rowan stake from Hampstead oaks. A cursed signet ring with a snarling hound, Mayfair blood. A cleaver from Smithfield. I'm a nan. I do cakes. Why am I listing this?", 'cock', "Because the wolf's listening, Nan."),
  LX('det', "The Mayfair alpha, Savile Row suit, treats the galas like a hunting ground. The Whitechapel gutter-stalker, thin, hard, sleeps in the railway arches. The wolf you are is neither. You're the moorland outcast. Newly bitten. Terrified of the moon.", 'nan', "Terrified, but polite. Bless."),
  LX('mud', "The mudlark reads the river. The bookseller trades silver wards for blood. The Highgate necromancer talks to the ghosts of the dead. The hedge-witch brews. Four jobs. All sound better at night.", 'book', "And the bookseller wants a word with you, wolf. Mind the blood. It's for the wards."),
  LX('track', "I walk the tracks on the night shift. Some of the sealed Ghost Stations are closed to the public, and not all of them are empty. The pack knows which. I just know not to ask.", 'cab', "A trackwalker who doesn't ask. Best kind."),
  LX('cab', "The Barghest of Blackheath. A huge, glowing-eyed spectral hound, folklore says it heralds a death. It's an old English legend from the north, borrowed for the heath in this story. If you see it, you're not on the Tube.", 'det', "If you see it, it's either death or Tuesday on the heath."),
  LX('book', "An East End bare-knuckle pugilist, a dockworker who trains in basement fight clubs. A Blackfriars monk-hunter with a vault of silver relics. Both orders old as the cobbles, both still keeping watch on the wolf, I'd say.", 'ghost', "Watched. Not hated. Not yet."),
);
/* Street talk, part four: British manners and humour. */
LDN_CHATTER.push(
  LX('aunt', "Politeness here is a weapon. Someone treads on your foot and you say sorry. Then you say no worries, and you are worried, and furious, and you smile. The smile is the knife.", 'nan', "Sorry, was that your foot? Oh, no, no, I'm quite all right. I'm dying inside, but quite all right."),
  LX('cab', "Queue jumping is the one real crime in London. Nobody shouts. You get a look, then a tut, then a whole line of people tutting in harmony. Worse than any sentence at the Old Bailey.", 'gyal', "I've seen a man leave the country over a tut. Wolf, get in line."),
  LX('nan', "Give a Londoner a compliment and watch their face. Lovely coat, you say. This old thing? Cost four quid, it's falling apart. We can't take praise. It's like handing us a hot plate.", 'cock', "Nice work, mate. Nah, was nothing, anyone could've done it. Anyone. Possibly a dog."),
  LX('grime', "Here's a thing. People who barely know each other end their texts with a kiss. X, or X X. A colleague, your landlord, your nan's neighbour. It means nothing and everything. Don't read into it.", 'gyal', "I got an X from the council. Terrifying. I replied with two. Which was a mistake."),
  LX('cab', "Understatement is our national sport. A catastrophe is a bit of a bother. A building on fire is a spot of bother. Something amazing is not bad, or quite nice. And a full-blown werewolf is, well, unusual.", 'det', "A werewolf on the loose in London, you say? Not ideal."),
  LX('cock', "Boasting is a crime here, so we insult ourselves first. Beat the others to it. I'm rubbish, me. Ugly as sin. Can't cook, can't dance, can't spell. And I'm brilliant at all three.", 'nan', "He's the worst. Terrible bloke. Marry him tomorrow."),
  LX('grime', "Banter rule: the closer you are, the meaner you get. If your mate is being lovely to you, something's wrong. If he's calling you a donkey, he'd take a bullet for you.", 'gyal', "My best friend said I look like a boiled egg. I cried. With happiness."),
  LX('nan', "The weather is our small talk. Raining, miserable, dreadful. Then the sun comes out, and twenty degrees, eighteen if you're fussy, and everyone moans it's too hot. We are never satisfied. It's a gift.", 'tube', "Lovely day. Bit close, though. Looks like rain. Always looks like rain."),
  LX('aunt', "Tea is our first aid. Stubbed toe? Tea. Divorce? Tea. A wolf at the door? Put the kettle on. The tea doesn't fix anything. But you've done something with your hands.", 'cab', "Doctor says I need rest. I told him, I'll have a cuppa. He said fair enough."),
  LX('pub', "A pint glass hits the floor and the whole pub goes wahey. Cheering, clapping, the lot. You've dropped a drink and lost four quid, and you're being applauded. That's London for you. We do like a disaster, as long as it's yours.", 'cock', "Dropped one last week. Got a round of applause and a mop. Best night out all year."),
  LX('nan', "We must catch up soon, we say. We must! And we never do. It's not lying, it's a goodbye with manners. Both of you know it. Both of you walk away pleased.", 'aunt', "We must have you round for dinner. Soon. Very soon. Never. Lovely to see you."),
);
/* Street talk, part five: gaming, food, humour, places, pop culture and everyday rituals. */
Object.assign(LS, { gamer: ['Brummie gamer', 'm', 'en-GB', 0.95], lass: ['Northern lass', 'f', 'en-GB', 1.0] });
LDN_CHATTER.push(
  LX('gamer', "LAN party. You carried a PC tower on a bus to Birmingham, with the monitor in a carrier bag. Before that, the bedroom coders: ZX Spectrum, Commodore 64, Amiga. Whole games written by one kid and a cassette tape.", 'cock', "My nephew's got a console the size of a sandwich. Where's the heroism in that?"),
  LX('gamer', "Britain's good at games. Rockstar North in Edinburgh, Rare, Media Molecule, Hello Games. And our humour gets in: dark, cynical, a narrator who thinks you're an idiot. Think Portal, The Stanley Parable, Fable.", 'lass', "A narrator who's rude to you? That's just my mum, love."),
  LX('gamer', "Football Manager. Thousands of hours, a spreadsheet, a man who has never kicked a ball. And Sunday league, the muddy pitch, the oranges at half time, nobody famous, everybody sure they could've gone pro.", 'pub', "The ref was a plumber. Called it for the wrong team. Pint after, though."),
  LX('grime', "The roadman look: tracksuit, puffer jacket, grime in the headphones. It shows up in games set on estates, rainy high streets, concrete everywhere. Gritty on purpose.", 'gyal', "Gritty. We call it Tuesday."),
  LX('book', "Folklore: Arthur, druids, stone circles, misty moors, haunted castles. Stonehenge and Avebury are real, thousands of years old, and nobody fully knows why they're there. Perfect for a game. Perfect for a curse.", 'witch', "And the druids never wrote a word down. Convenient for a story."),
  LX('book', "Victorian Gothic and steampunk: fog, cobbles, clockwork, gaslight mysteries. And post-apocalyptic Britain, Big Ben swallowed by ivy, the Underground flooded. We like picturing our own ruin. Politely.", 'cab', "Seen the Tube in August. It's already the apocalypse."),
  LX('gamer', "Worms Armageddon: little pink worms, a bazooka, a holy hand grenade. Team17, chaos, brilliant. Old School RuneScape, built in Cambridge, thousands of people still chopping logs for fun. And Warhammer World in Nottingham: tiny painted armies.", 'nan', "Painting little soldiers for six hours. My Ken did that and I never saw him."),
  LX('gamer', "A crisp packet is a strategic problem. Greasy fingers, clean controller. The answer's chopsticks or a tea towel. And late-night FIFA with the lads, trash talk on the headset until three a.m.", 'grime', "Dry banter in the lobby. 'You're rubbish.' 'You're worse.' Love you, bruv."),
  LX('gamer', "British voice actors in fantasy games: Yorkshire dwarves, Scouse wizards, Cockney goblins, Scottish warriors. Not everyone sounds like they're from California. Finally.", 'lass', "A Yorkshire dragon. 'I'll burn thee, lad.' I'd play that."),
  LX('gamer', "Speedrunning the British classics: GoldenEye, Banjo-Kazooie. Frame-perfect tricks, strangers on the internet shaving a second off. And cosy village games: rain on the window, green hills, a pleasant walk and nobody dying. Mostly.", 'aunt', "A walk where nobody dies. I'd pay for that, in this city."),
  LX('nan', "Greggs sausage roll. Warm, flaky, a couple of quid, fuel for the nation. And Jaffa Cakes: cake or biscuit? Went to court. It's a cake. They go hard when stale, that's how you tell.", 'cock', "Hobnobs and digestives, dunked. The skill is knowing when to pull it out. Soggy biscuit at the bottom, grim."),
  LX('cab', "Nando's with the squad, peri-peri chicken, cheeky. Friday night curry, tikka masala, garlic naan, poppadoms. And the crisps: Monster Munch, pickled onion, Wotsits, cheesy corn puffs, orange fingers.", 'gyal', "Orange fingers. We know what you've eaten, bruv."),
  LX('nan', "Marmite. You love it or you hate it, there is no middle. Lucozade, the glucose drink for the poorly and the hungover. Irn-Bru, bright orange, made in Scotland, nicknamed the other national drink. And Ribena, blackcurrant, diluted, never strong enough.", 'cock', "Ribena for the kids. Lucozade for me. Marmite for nobody."),
  LX('pub', "After logging off, the local. A pint of lager or a proper real ale with the lads. Then beans on toast at home, five minutes, comfort. Cadbury's: Dairy Milk, Wispa, Twirl, Crunchie. And a kebab at two in the morning, no regrets, plenty of chips.", 'gyal', "A kebab at two is a sacrament, Pete."),
  LX('aunt', "Kind regards is the most dangerous phrase in English. Said with a smile, it means I'm furious. We root for the underdog, the lower-league team, the solo player. And we can't stand a show-off. Tall poppies get cut.", 'nan', "Kind regards, love. Kindest. And mind your own business."),
  LX('pub', "Quiet moments get filled with Right, then. That's the whole sentence. It means: I'm leaving, or I'm about to say something awkward, or I've run out of things to say. And a pub quiz: obscure facts, a pencil, rivalry.", 'grime', "Right, then. Awkward silence. Right, then."),
  LX('book', "Monty Python, Blackadder, Peep Show. Silly, bleak and bitter. We laugh at the corporate jargon too, the going forward, the circle back, the let's take this offline. We hear it and we all go quiet and think of the pub.", 'cock', "Touch base. Blue sky thinking. I'd like to touch his base, with my fist."),
  LX('nan', "Creative swearing, mild kind. Muppet. Plank. Numpty. Wazzock. Absolute melt. Everyday nouns that become an insult if you say them right. And tea politics: everyone's milk ratio, who takes sugar, whose turn it is. Keep a ledger.", 'aunt', "Weak, no sugar. Don't ask me again. Fifteen years."),
  LX('pub', "The country pub: low beams, a fire, a sticky carpet. Rain on the window. A dog under the table. Red post boxes and red phone boxes, bright against grey stone. A cobbled alley in York, Edinburgh or Oxford. Postcards of ourselves.", 'witch', "And a ghost in each. Usually the landlord's wife."),
  LX('cab', "Brutalism: concrete tower blocks from the sixties, underpasses, ugly, loved by the right people. Seaside arcades: two-pence coin pushers, claw machines, neon, Brighton or Blackpool. Chips with a seagull watching.", 'cock', "A seagull will take your chips and your dignity. Never trust it."),
  LX('mud', "Ancient woodland, mossy oaks, bluebells in spring, misty footpaths. Canal towpaths: narrowboats, brick bridges, quiet water. And the corner shop, the off-licence, neon sign glowing late for snacks and drinks.", 'gyal', "Off-licence at midnight. Hello, my oldest friend."),
  LX('cab', "Abandoned factories, railway arches, overgrown docks, perfect for a game. Victorian terraces, rows of red-brick houses with chimney pots. The top deck of a double-decker, front seat, pretending to drive. Highlands and the Lakes for the grand scenery.", 'tube', "Front seat on the top deck. First come, first served. Fight to the death."),
  LX('book', "Doctor Who: a time traveller with a sonic screwdriver and a police box that's bigger inside. Wallace and Gromit: clay, cheese, contraptions. Taskmaster: comedians failing absurd challenges with total commitment.", 'nan', "Cracking cheese, Gromit. The wolf wants some."),
  LX('cab', "Top Gear and The Grand Tour: three blokes, ruined cars, long road trips. 28 Days Later: empty London, fast infected. Shaun of the Dead: head to the Winchester and wait for it all to blow over. Hot Fuzz: a sleepy village with a very dark secret.", 'pub', "The Winchester. That's my local, that is. Dead or alive, the pints are cold."),
  LX('book', "Mr Bean: silent chaos, a teddy bear, an ordinary errand that ends in disaster. David Attenborough: the soothing voice for every nature film, universally respected. Panel shows with comedians who like to lose. And Bond: tuxedos, an Aston Martin, spy gadgets.", 'grime', "Attenborough narrating this scene. 'Here, the wolf approaches the pigeon.'"),
  LX('nan', "Bonfire Night, the fifth of November: bonfires, fireworks, sparklers, a story about a plot to blow up Parliament. And Christmas panto: a man in a dress, the audience shouting he's behind you. And on Sunday, the car boot sale at dawn for secondhand treasure.", 'tube', "He's behind you! Oh yes he is! Oh no he isn't! The wolf is behind you."),
  LX('cock', "The garden shed: tools, tea, a radio, a kettle. A man hides there from chores for hours. Boxing Day: cold turkey sandwiches, football on telly. And Friday chippy tea, nobody cooks, everybody's tired.", 'nan', "He calls it tinkering. It's a nap with a spanner."),
  LX('aunt', "Crossword and Wordle with breakfast. Trainspotting: a man in an anorak, a flask, a notebook of carriage numbers, thrilled. Dogs in pubs, patting a stranger's golden retriever at the bar. And the electric kettle: boiling in a minute, and we're baffled when Americans use the microwave.", 'jam', "Water in a microwave. Barbaric. And no cup of tea for the wolf."),
  LX('mud', "Hedgehogs and badgers, the nocturnal woodland wildlife we adore. The two-finger salute from a van driver, or the little head nod to a stranger, hello without saying it. And the Irish exit: leaving the party without saying goodbye to anyone.", 'cab', "Irish exit. Best invention. Nobody cries. Nobody hugs. Nobody asks for a lift."),
);
const LDN = makeCity({
  id: 'ldn', name: 'London', short: 'LDN', grid: 'LONDON GRID', police: 'MET POLICE', title: 'KANSAS\u00a0CITY WEREWOLF IN LONDON', game: 'Kansas\u00a0City Werewolf in London', bus: 'LONDON BUS', leftHand: true, werewolf: true, chatter: LDN_CHATTER,
  radio: overseasLinks(), // Howard's overseas mix (bb-music.js): every London and overseas game plays it
  anchor: Object.freeze({ lat: 51.5074, lon: -0.1278, alt: 20.0 }), // Charing Cross
  landmarks: [
    { name: 'COVENT GARDEN SAFE HOUSE', lat: 51.5117, lon: -0.1235, task: '1. Wake the Wolf in the Covent Garden Safe House' },
    { name: 'HORSE GUARDS · WHITEHALL', lat: 51.5048, lon: -0.1269, task: "2. Steal a Guard's Horse at Horse Guards" },
    { name: 'LONDON EYE · SOUTH BANK', lat: 51.5030, lon: -0.1185, task: '3. Signal the Pack from the London Eye' },
    { name: 'SOMERSET HOUSE FOUNTAINS', lat: 51.5108, lon: -0.1160, task: '4. Cool the Fever in the Somerset House Fountains' },
    { name: 'BUSH HOUSE · ALDWYCH', lat: 51.5126, lon: -0.1192, task: '5. Match the Old World Service Frequency at Bush House' },
    { name: 'THE TOWER OF LONDON', lat: 51.5072, lon: -0.0790, task: '6. Slip Past the Beefeaters at the Tower of London' },
    { name: 'TOWER BRIDGE', lat: 51.5057, lon: -0.0754, task: '7. Hold Tower Bridge Until the Moon Breaks Through' },
    { name: 'PARLIAMENT STREET · THE FOLD', lat: 51.5036, lon: -0.1275, task: '8. Open the Fold on Parliament Street' },
    { name: 'ELIZABETH TOWER · BIG BEN', lat: 51.5006, lon: -0.1275, task: '9. Climb Elizabeth Tower and Ring Big Ben' },
  ],
  arterials: [
    { name: 'STRAND · FLEET ST · CANNON ST', lat1: 51.5112, lon1: -0.1268, lat2: 51.5112, lon2: -0.0790, width: 18 },
    { name: 'WESTMINSTER BRIDGE RD', sourceReplaced: true, lat1: 51.5009, lon1: -0.1290, lat2: 51.5009, lon2: -0.1120, width: 20 },
    { name: 'WHITEHALL · PARLIAMENT ST', lat1: 51.5080, lon1: -0.1266, lat2: 51.5000, lon2: -0.1266, width: 20 },
    { name: 'SOUTHWARK ST · THE CUT', lat1: 51.5048, lon1: -0.1150, lat2: 51.5048, lon2: -0.0890, width: 16 },
    { name: 'LONDON BRIDGE · KING WILLIAM ST', sourceReplaced: true, lat1: 51.5125, lon1: -0.0877, lat2: 51.5030, lon2: -0.0877, width: 18 },
    { name: 'GREAT TOWER ST · TOWER HILL', sourceReplaced: true, lat1: 51.5098, lon1: -0.0877, lat2: 51.5098, lon2: -0.0725, width: 16 },
    { name: 'ST KATHARINE WAY', lat1: 51.5068, lon1: -0.0760, lat2: 51.5068, lon2: -0.0725, width: 14 },
  ],
  // Match complete names. Duncannon Street is not Cannon Street. Keep Strand
  // Underpass out of the flat road layer until it supports separate levels.
  arterialOSM: /^(?:strand(?: underpass)?|fleet street|cannon street|westminster bridge(?: road)?|whitehall|parliament street|lancaster place|waterloo bridge|southwark street|the cut|london bridge|king william street|great tower street|tower hill|tower bridge(?: approach)?|st katharine(?:'s)? way)$/i,
  truth: { lat1: 51.5003, lat2: 51.5040, lon: -0.1275, width: 10 },
  railLat: 51.5030, railLon: [-0.1150, -0.0890],
  osmBbox: '51.4985,-0.1300,51.5145,-0.0725',
  offline: [51.4990, -0.1295, 51.5140, -0.0730],
  labels: { home: 'SAFE HOUSE · COVENT GARDEN', marquee: 'THE STRAND · THEATRELAND', bodega: 'OFF-LICENCE · SHUT', spire: 'TOWER BRIDGE' },
  tasks: [
    { zone: 'COVENT GARDEN', title: '1. Wake the Wolf in the Covent Garden Safe House' },
    { zone: 'HORSE GUARDS', title: "2. Steal a Guard's Horse at Horse Guards", horse: true },
    { zone: 'SOUTH BANK', title: '3. Signal the Pack from the London Eye' },
    { zone: 'SOMERSET HOUSE', title: '4. Cool the Fever in the Somerset House Fountains' },
    { zone: 'ALDWYCH', title: '5. Match the Old World Service Frequency at Bush House' },
    { zone: 'THE TOWER', title: '6. Slip Past the Beefeaters at the Tower of London' },
    { zone: 'TOWER BRIDGE', title: '7. Hold Tower Bridge Until the Moon Breaks Through' },
    { zone: 'THE FOLD', title: '8. Open the Fold on Parliament Street' },
    { zone: 'BIG BEN', title: '9. CURSE BREAKER: Climb Elizabeth Tower and Ring Big Ben', bell: true },
  ],
  story: {
    title: 'KANSAS\u00a0CITY WEREWOLF IN LONDON',
    intro: 'You stopped to help a friend on Truth Ave and something in the dark bit you back. Three points closed into a triangle, and you ran. Kansas City to Heathrow, the moon behind you the whole way. Tonight it rises full over the Thames and the Kansas City werewolf wakes up in a Covent Garden safe house with no passport, no pack and no good jacket. Something else came through with the moon. London has folded: Soho has slid into Covent Garden, Piccadilly hangs over Trafalgar Square, and Camden Lock has turned up on Aldwych without planning permission. Howard, the Oracle, followed you across the ocean. He says the curse breaks for one sound only: Big Ben, rung by your own hands. Eight stages carry you across London. The ninth is the bell. On the way wait nine nightmares, and the last one has your face. Mind the gap.',
    scripts: {
      intro: "Good evening, wolf. Every curse is a shape. Yours began with three points on Truth Ave: you, a friend you stopped to help, and the thing in the dark that bit you back. The triangle closed, and your name moved from the living ledger into mine. Tonight London shows you another face of it. Eight stages across the city. The ninth is the bell in Elizabeth Tower. Ring it, the nine points meet, and the curse breaks. Three. Six. Nine. Where you come from, you already know what that sounds like. One warning. The city has folded, and the violet lights are nightmares. Press F when the moon gets too loud.",
      broadcast: "Hear the river, wolf? Two thousand years of London have gone down the Thames. Keep to the left, mind the Met, and run for the stages. The fog is coming up from the water, and so am I. If a pub smells of wet wool and ozone, don't sit down.",
      truthOpen: "The fold is open on Parliament Street. There's a diner in there, and somebody in the back booth who knows you. Cross now and walk out a man — or climb the tower and ring the bell, and walk out free.",
      soulSevered: "The Great Bell rang thirteen and a half tonnes of bronze across Westminster. The curse is broken, wolf. Step through.",
      winWithSoul: "You came down from Elizabeth Tower as the bell's last note rolled across the Thames. The moon went behind the clouds and stayed there. The Kansas City werewolf flew home a man, with his soul and his AfroKoin.",
      winWithoutSoul: "You made it out of the fold, but the bell never rang. The moon will be full again in twenty-nine days, and London will be waiting.",
      captured: "Howard caught you in the fog under Westminster Bridge. 'Every wolf runs to the river,' he said. 'None of them can swim the ledger.'",
      capturedLine: "Every wolf runs to the river, and every river runs to me.",
      huntIntro: "You are Howard now, the Oracle in London. Westminster, the Strand, the Tower — all of it answers to your ledger. Fifteen minutes. Find the wolf.",
      huntEnd: "The hunt is over. The fog lifts off the Thames and the bell waits for the next full moon.",
    },
    winWhole: "And the Beast came home too, quiet, on the inside, where it belongs. The pitmaster kept your place in the queue. Your good jacket was on the hook where you left it.",
    taunts: {
      'COVENT GARDEN': ["Covent Garden has sold fruit and flowers since 1670. Tonight it sells you, wolf.", "Don't drink with the regulars. They've had their faces off since closing time."],
      'HORSE GUARDS': ["The King's Life Guard sits that horse for an hour at a stretch without moving. Can you hold still that long?", "Steal a horse in London and the whole Household Cavalry knows by morning."],
      'SOUTH BANK': ["The Eye turns once every half hour. I turn every page.", "The Bakerloo line is running, wolf. Nobody said what it's running from."],
      'SOMERSET HOUSE': ["Cool the fever, wolf. Fifty-five fountains and not one of them can wash out a curse.", "Everything in that museum was borrowed. I should know. I kept the receipts."],
      ALDWYCH: ["The BBC broadcast to the world from Bush House for seventy years. I broadcast to one wolf.", "I can smell burnt ends on Aldwych. That man is meant to be retired."],
      'THE TOWER': ["The Beefeaters have guarded the Tower since the 1400s. They have seen wolves before.", "Six ravens at the Tower, wolf. Legend says if they ever leave, the kingdom falls. Don't feed them.", "Lord Blackwood bought your debt from me at a very fair price. Take a ticket."],
      'TOWER BRIDGE': ["Hold the bridge until the moon breaks through, wolf. The bascules lift for ships, not for you.", "The other bridge wobbles, wolf. Tonight it bites."],
      'THE FOLD': ["Parliament makes the laws. I keep the ledger. Mind which one you break."],
      'BIG BEN': ["Big Ben isn't the tower, wolf. It's the bell. Learn the difference before you climb.", "Three hundred and thirty-four steps to the belfry. Count them."],
    },
    beats: {
      1: "Covent Garden: King Charles II granted a charter for a fruit, flower and vegetable market here in 1670.",
      2: "Beefeaters don't ride. They're the Yeoman Warders of the Tower, on foot since Tudor times. The mounted sentries at Horse Guards are the King's Life Guard of the Household Cavalry.",
      3: "The London Eye opened in 2000. It stands 135 metres tall, carries 32 capsules, and one turn takes about 30 minutes.",
      4: "London drives on the left, and the Metropolitan Police have policed the city since Robert Peel founded them in 1829. That's why officers are still called bobbies.",
      5: "Bush House on Aldwych was home to the BBC World Service from 1941 until 2012.",
      6: "The Tower of London was begun by William the Conqueror after 1066. The Yeoman Warders have guarded it since Tudor times, and at least six ravens are kept there by tradition.",
      7: "Tower Bridge opened in 1894. Its two bascules still lift so tall ships can pass up the Thames.",
      8: "In 1834 fire destroyed most of the old Palace of Westminster. Charles Barry and Augustus Pugin designed the Parliament you see today.",
      9: "Big Ben is the Great Bell, about 13.7 tonnes. The tower was renamed Elizabeth Tower in 2012 for Queen Elizabeth II's Diamond Jubilee. The bell first rang out in 1859.",
    },
  },
  text: [
    // The game's own name first (non-breaking space: its Kansas City survives the swap below), then the gate, which London calls the Fold.
    [/(KANSAS CITY: )?TRUTH AVE RELAY/g, 'KANSAS\u00a0CITY WEREWOLF IN LONDON'], [/(Kansas City: )?Truth Ave Relay/g, 'Kansas\u00a0City Werewolf in London'], [/SETTINGS — TRUTH AVE/g, 'SETTINGS — KANSAS\u00a0CITY WEREWOLF IN LONDON'], [/Truth Ave clip/g, 'Kansas\u00a0City Werewolf in London clip'],
    [/(^|[.!?:]\s+)Truth Ave/g, '$1The Fold'], [/TRUTH[ -]AVE/g, 'THE FOLD'], [/Truth Ave/g, 'the Fold'], [/\b([Tt])he the Fold/g, '$1he Fold'], [/THE THE FOLD/g, 'THE FOLD'],
    [/KANSAS CITY/g, 'LONDON'], [/Kansas City/g, 'London'], [/\bKCMO\b/g, 'LONDON'], [/\bKCPD\b/g, 'MET POLICE'],
    [/INDEPENDENCE AVE(NUE)?/g, 'THE STRAND'], [/Independence Ave(nue)?/g, 'the Strand'], [/Independence/g, 'the Strand'],
    [/CLIFF DRIVE/g, 'THE SOUTH BANK'], [/Cliff Drive/g, 'the South Bank'],
    [/THE PASEO/g, 'WHITEHALL'], [/The Paseo/g, 'Whitehall'], [/PASEO/g, 'WHITEHALL'], [/Paseo/g, 'Whitehall'],
    [/18TH (&|&amp;) VINE/g, 'COVENT GARDEN'], [/18th (&|&amp;) Vine/g, 'Covent Garden'],
    [/PROSPECT AVE(NUE)?/g, 'CANNON ST'], [/Prospect Ave(nue)?/g, 'Cannon Street'], [/PROSPECT/g, 'CANNON ST'], [/Prospect/g, 'Cannon Street'],
    [/TRUMAN( RD)?/g, 'SOUTHWARK ST'], [/Truman( Rd)?/g, 'Southwark Street'], [/Northeast/g, 'Covent Garden'], [/NORTHEAST/g, 'COVENT GARDEN'],
    [/SYNDICATE/g, 'SILVER HUNTERS'], [/Syndicate/g, 'Silver Hunter'], [/\bF Decoy beacon/g, 'F TURN INTO THE WOLF | G HOWL (as the wolf) | , Decoy beacon'], [/\bRunner\b/g, 'wolf'], [/\bKC\b/g, 'LDN'],
  ],
  set: {
    kind: 'ldn',
    food: [
      { kind: 'bbq', name: 'THE THAMES CHIPPY', sub: 'FISH & CHIPS · MUSHY PEAS', eat: 'a parcel of fish and chips', heal: 40, lat: 51.5116, lon: -0.1205 },
      { kind: 'pizza', name: 'TOWER HILL PIE & MASH', sub: 'PIE · MASH · LIQUOR', eat: 'pie and mash', heal: 35, lat: 51.5104, lon: -0.0830 },
      { kind: 'custard', name: 'WHITEHALL TEA ROOM', sub: 'SCONES · CLOTTED CREAM', eat: 'a scone with clotted cream', heal: 30, lat: 51.5060, lon: -0.1258 },
    ],
  },
});
// London buses keep left too: swap the paired bus lanes onto the other side of the road.
{ const [a, b] = LDN.transit; [a.lane, b.lane] = [b.lane, a.lane]; for (const t of LDN.transit.slice(2)) t.lane -= 8; }

const TOUR = tourCities(makeCity, overseasLinks); // Dubai, then the World Tour: Cape Town, Tokyo, Anchorage (werewolf-tour.js)
export const CITIES = Object.freeze({ kc: KC, stl: STL, como: COMO, jc: JC, ldn: LDN, ...TOUR });
function pick() {
  try {
    const w = typeof window !== 'undefined' ? window : {};
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('city') : null;
    const id = String(w.__TA_CITY || q || STORE_CITY || 'kc').toLowerCase();
    return CITIES[id] || KC;
  } catch { return KC; }
}
/** Released nights beyond the first: ?city=ldn&night=2. Only somebody who asks for one downloads it; anything else is night 1. */
export const NIGHT_FILES = Object.freeze({ 'ldn-2': './werewolf-ldn-night-02.js', 'dxb-2': './werewolf-dxb-night-02.js', 'cpt-2': './werewolf-cpt-night-02.js' });
async function nightOf(c) {
  try { const n = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('night') : null, f = n && NIGHT_FILES[c.id + '-' + n]; return f ? nightCity(makeCity, overseasLinks, await import(f)) : c; }
  catch (err) { console.warn('[night] ', err.message); return c; }
}
export const CITY = await nightOf(pick());

/** City-specific wording for on-screen text and voice lines (identity in Kansas City). */
export function cityText(s) {
  if (typeof s !== 'string' || !CITY.text.length) return s;
  let out = s; for (const [re, to] of CITY.text) out = out.replace(re, to);
  return out;
}
