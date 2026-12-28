// axiom0-casino/floor/prospect-core.js
import { AERO } from "./aero-models.js";
var EPISODE = Object.freeze({
  id: "ep001-last-intake",
  episode: 1,
  title: "THE LAST INTAKE",
  darknessLevel: 1,
  // Darkness 1: mostly dusk, first freeze, Ledger ink only at the edges.
  darkness: Object.freeze({
    nightShare: 0.35,
    weather: "first-freeze, light snow, wind off the Missouri",
    stakes: "Get three fictional neighbours to warmth before the 8 p.m. last intake.",
    paranormal: "Ledger cold: breath-fog spells a margin note that fades before it can be read."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City (kcmo.gov) news releases, Dec 15, 2026",
    stories: ["Kansas City is Prepared for Winter Weather", "2026 Cold-Weather Shelter Activation / Zero KC Extreme Weather Plan"],
    fictionalized: "No real person is depicted. The shelter run, driver, and passengers are invented; only the civic situation — expanded cold-weather beds and timed intakes on the coldest morning — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "endurance", "raider"]),
  skills: Object.freeze({
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Surveyor flare lights the warm route between intakes; +XP on each beacon found." },
    endurance: { name: "High-Altitude Endurance", cityUse: "Cold endurance: stamina drain in the freeze is reduced while on foot between stops." },
    raider: { name: "Raider", cityUse: "Rooftop/ledge shortcut over the E 31st St loading docks; unlocks a KC history relic note at 18th & Vine." },
    crag: { name: "Crag & Ironcraft", cityUse: "Fire-escape and dock ironwork grip (introduced, not required this episode)." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Updraft lore only this episode — no flight segment at Darkness 1." },
    blade: { name: "Blade", cityUse: "Night-patrol stance if a Sentinel blocks Virginia Ave (defense only, winnable without fighting)." }
  })
});
var P = {
  vine: { lat: 39.091232, lon: -94.563359, label: "18th & Vine" },
  prospect31: { lat: 39.069866, lon: -94.552845, label: "Prospect Ave & E 31st St" },
  virginia: { lat: 39.106867, lon: -94.565878, label: "Independence Ave & Virginia Ave" },
  meyer: { lat: 39.007413, lon: -94.556416, label: "Prospect Ave & E Meyer Blvd" },
  indep: { lat: 39.106769, lon: -94.563426, label: "Independence Ave & The Paseo" }
};
var EPISODE_JOB = Object.freeze({
  id: "ep001-last-intake",
  name: "EP 1 · THE LAST INTAKE",
  rank: 0,
  time: 420,
  pay: 180,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 80,
  brief: "Coldest night of the season. The city has opened every cold-weather bed it has, but the last intake is at 8 p.m. and the van is running late. Start at 18th & Vine, pick up neighbours waiting at Prospect & 31st and on Independence Ave, and make the final intake on Meyer Blvd before the doors close — while a cold that is not weather starts writing in the margins of the street signs.",
  steps: Object.freeze([
    { type: "reach", ...P.vine, say: "The van is warm. The night is not. Roll." },
    { type: "reach", ...P.prospect31, say: "One aboard, wrapped in every blanket the van has.", skill: "pathfinder", xp: 30 },
    { type: "reach", ...P.virginia, say: "Two aboard. The fog on the sign reads like ink — then it is just fog.", skill: "endurance", xp: 30 },
    { type: "reach", ...P.indep, say: "A relic note under the Paseo sign: this corner has sheltered people before.", skill: "raider", xp: 30 },
    { type: "reach", ...P.meyer, say: "Last intake. Doors open, lights on, everybody in." }
  ])
});
var EPISODE2 = Object.freeze({
  id: "ep002-closed-loop",
  episode: 2,
  title: "THE CLOSED LOOP",
  darknessLevel: 2,
  // Darkness 2: full night downtown, the loop is dark, detour signs lie once,
  // and the Ledger margin now writes a second line before it fades.
  darkness: Object.freeze({
    nightShare: 0.55,
    weather: "clear, bitter, wind funnelling through the downtown canyon",
    stakes: "Walk a fictional courier and a sealed neighbourhood archive box across a closed downtown before the last streetcar-side handoff window shuts — on foot where the loop is closed.",
    paranormal: "Ledger pressure: under the dark I-670 deck, breath-fog spells two margin lines now — a street name, and underneath it, a name that is not a street."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City (kcmo.gov) news release, Nov 30, 2026",
    stories: ["Roy Blunt Luminary Park Construction Begins December 2, 2026 — I-670 closed I-35 to U.S. 71 through September 2028; Truman Road closed Broadway Blvd to Baltimore Ave"],
    fictionalized: "No real person is depicted. The courier, the archive box, and the moving detour signs are invented; only the civic situation — a multi-year closure of the south downtown loop for a park-over-highway build, with Truman Road shut alongside — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "crag", "aero"]),
  skills: Object.freeze({
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Surveyor flare reveals the true detour when a moved sign points down a closed street; +XP on each verified beacon." },
    crag: { name: "Crag & Ironcraft", cityUse: "Truss and scaffold ironwork: climb the detour scaffold at Truman & Broadway to read the real closure map bolted above street level." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Downtown canyon updraft: a short paraglider hop from the Union Station side over the dark deck, landing on Main — thermals off the towers, not the mountain." },
    endurance: { name: "High-Altitude Endurance", cityUse: "Long-detour stamina: the on-foot legs between River Market and Westport drain slower (introduced as a passive this episode)." },
    raider: { name: "Raider", cityUse: "Rooftop lore at the River Market: a relic note on the old market sheds (lore only this episode)." },
    blade: { name: "Blade", cityUse: "Night-patrol stance if a Sentinel waits at Troost & Linwood (defense only, winnable without fighting)." }
  })
});
var P2 = {
  riverMarket: { lat: 39.108543, lon: -94.581668, label: "River Market · E 5th St & Walnut St" },
  trumanBroadway: { lat: 39.096, lon: -94.5875, label: "Truman Rd & Broadway Blvd" },
  unionStation: { lat: 39.084027, lon: -94.58411, label: "Main St & Pershing Rd · Union Station" },
  westport: { lat: 39.0526, lon: -94.5908, label: "Westport Rd & Broadway Blvd" },
  troostLinwood: { lat: 39.06867, lon: -94.57142, label: "Troost Ave & E Linwood Blvd" }
};
var EPISODE_JOB2 = Object.freeze({
  id: "ep002-closed-loop",
  name: "EP 2 · THE CLOSED LOOP",
  rank: 0,
  time: 480,
  pay: 220,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 95,
  brief: "The south loop went dark on December 2 and stays dark for years while a park is built over the highway. Truman Road is closed, the detour signs have started disagreeing with the streets, and one of them was moved by hand in the night. Start at the River Market, read the real closure map above Truman & Broadway, ride the canyon wind over the closed deck at Union Station, and get the archive box to the handoff at Troost & Linwood — before whatever is writing under the street names finishes its second line.",
  steps: Object.freeze([
    { type: "reach", ...P2.riverMarket, say: "Market sheds, pre-dawn dark. A relic note: this ground fed a city before there were highways.", skill: "raider", xp: 20 },
    { type: "reach", ...P2.trumanBroadway, say: "The street-level sign lies. The map bolted to the scaffold does not. Climb and read it.", skill: "crag", xp: 35 },
    { type: "reach", ...P2.unionStation, say: "Surveyor flare up: the true detour glows green for nine seconds. Memorise it.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...P2.westport, say: "Canyon updraft off the towers — a short hop over the dark deck, down clean on the Westport side.", skill: "aero", xp: 35 },
    { type: "reach", ...P2.troostLinwood, say: "Handoff made on Truth Ave itself. Under the fog on the sign, the second line is still there. It is not a street name." }
  ])
});
var EPISODE3 = Object.freeze({
  id: "ep003-dead-wire",
  episode: 3,
  title: "THE DEAD WIRE",
  darknessLevel: 3,
  // Darkness 3: storm night, the overhead wire is dead the length of the south
  // line, headlights are the only beacons, and the Ledger margin now writes a
  // third line — in the player's own handwriting, one stop ahead.
  darkness: Object.freeze({
    nightShare: 0.7,
    weather: "storm night, rain on hot rails, wind down Brush Creek, overhead wire dead",
    stakes: "Walk a fictional relay of stranded night riders from the Plaza to the UMKC end of the suspended line before the last RideKC bridge bus gives up on the route — on foot, in the dark, because the wire is dead.",
    paranormal: "Ledger pressure: at every dark stop the margin note is already written before you arrive — a third line now, and it knows the next street before you do."
  }),
  newsHook: Object.freeze({
    source: "KMBC 9 / KCTV5 reporting, Dec 9, 2026 (via KC Streetcar service announcements)",
    stories: ["Semi-truck collided with a KC Streetcar near the Plaza stop at Brookside Blvd & Dr. Martin Luther King Jr. Blvd, pushing it off its tracks; service suspended ~3:30 p.m., Riverfront–Union Station resumed, Union Station–UMKC stayed suspended; no injuries reported"],
    fictionalized: "No real person is depicted, and the real collision — in which no one was reported injured — is not reenacted. The night relay, the stranded riders, and the dead wire are invented; only the civic situation — a streetcar line cut in two at the Plaza, with the whole southern leg dark — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["blade", "crag", "pathfinder"]),
  skills: Object.freeze({
    blade: { name: "Blade", cityUse: "Night-patrol stance on the dark platform at Brookside & MLK: keep the relay moving, defense only, winnable without fighting." },
    crag: { name: "Crag & Ironcraft", cityUse: "Wire-pole and scaffold ironwork at Main & 47th: climb to read by hand whether the overhead wire is truly dead before anyone touches a rail." },
    endurance: { name: "High-Altitude Endurance", cityUse: "Relay stamina: the on-foot legs from the Plaza to UMKC drain slower while carrying the relay lantern." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Dark-map survey at Cleaver & Troost: when the line map goes black, the surveyor flare draws the walking route street by street." },
    raider: { name: "Raider", cityUse: "Ledge route over Brush Creek at the UMKC stop; a relic note on the old streetcar barns (lore only this episode)." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Brush Creek valley updraft lore only this episode — nothing flies on a dead wire night." }
  })
});
var P3 = {
  plaza: { lat: 39.042101, lon: -94.586735, label: "Main St & W 47th St · Country Club Plaza" },
  brooksideMlk: { lat: 39.039267, lon: -94.585312, label: "Brookside Blvd & Dr Martin Luther King Jr Blvd" },
  cleaverTroost: { lat: 39.041, lon: -94.5713, label: "Emanuel Cleaver II Blvd & Troost Ave" },
  umkc: { lat: 39.034794, lon: -94.584253, label: "Brookside Blvd & E 51st St · UMKC" },
  troost55: { lat: 39.027183, lon: -94.573794, label: "Troost Ave & E 55th St" }
};
var EPISODE_JOB3 = Object.freeze({
  id: "ep003-dead-wire",
  name: "EP 3 · THE DEAD WIRE",
  rank: 0,
  time: 540,
  pay: 260,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 110,
  brief: "The line is cut in two. North of the Plaza the cars still run; south of it the wire is dead, the platforms are dark, and the last bridge bus is idling somewhere it should not be. Start at Main & 47th, check the wire by hand, and walk the relay of stranded riders down Brookside and across to Troost — Brookside & MLK, Cleaver & Troost, the UMKC stop, and the final handoff at Troost & 55th — while the notes in the margin arrive one stop before you do.",
  steps: Object.freeze([
    { type: "reach", ...P3.plaza, say: "Plaza lights, wet stone. Climb the scaffold and read the wire by hand: dead, the whole south leg.", skill: "crag", xp: 35 },
    { type: "reach", ...P3.brooksideMlk, say: "Dark platform. Blade stance, lantern up — nobody gets left on a blacked-out stop. The margin note was already here.", skill: "blade", xp: 40 },
    { type: "reach", ...P3.cleaverTroost, say: "The line map is black. Surveyor flare: the walking route draws itself across Troost, one street at a time.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...P3.umkc, say: "UMKC stop, rain on the rails. A relic note on the old car barns: this line has gone dark before, and people walked it home.", skill: "raider", xp: 30 },
    { type: "reach", ...P3.troost55, say: "Last handoff at Troost & 55th. The bridge bus finally turns its lights toward you. On the wet sign, the third line stops mid-word." }
  ])
});
var EPISODE4 = Object.freeze({
  id: "ep004-unlit-mile",
  episode: 4,
  title: "THE UNLIT MILE",
  darknessLevel: 4,
  // Darkness 4: full winter night in the Northland, first snow arriving, the
  // brand-new streetlights go dark one by one from south to north, and the
  // Ledger margin now writes a fourth line — a countdown of unlit standards,
  // and it is counting faster than you can walk.
  darkness: Object.freeze({
    nightShare: 0.8,
    weather: "winter night, first snow on a wintry blast, wind down Shoal Creek, fresh asphalt steaming cold",
    stakes: "Walk a fictional light-keeper’s log the length of the rebuilt North Oak mile — NE 42nd to NE Vivion Road — verifying each new light standard by hand before snow covers the fresh markings and the morning ribbon cutting opens a road nobody has checked in the dark.",
    paranormal: "Ledger pressure: every standard that goes dark adds a line to the margin — four lines now, and the fourth is a countdown. When it reaches zero, the margin starts writing the names of streets that have not been built yet."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City (kcmo.gov) news release, Dec 21, 2026; Flatland KC / KCPBS week-of-Dec. 21, 2026 preview",
    stories: ["Ribbon cutting Dec 23, 2026 for completed North Oak Trafficway improvements, NE 42nd St / NE Briarcliff Pkwy to NE 46th St — reconstructed 4-lane roadway, upgraded streetlighting, new bicycle and pedestrian facilities", "Wintry blast could bring up to 2 inches of snow to parts of the KC metro by Wednesday of Christmas week (Flatland KC preview, Dec. 21, 2026)"],
    fictionalized: "No real person is depicted. The light-keeper, the log, and the sequence of darkening lights are invented; only the civic situation — a rebuilt Northland corridor with brand-new streetlighting, formally opened the morning of Dec. 23, with snow moving in — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["endurance", "aero", "blade"]),
  skills: Object.freeze({
    endurance: { name: "High-Altitude Endurance", cityUse: "Cold-walk stamina: the on-foot legs up North Oak drain slower while carrying the light-keeper’s lantern against the Shoal Creek wind." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Shoal Creek valley updraft: a short paraglider hop across the dark creek dip when the pedestrian path ices over — cold air off the water, not the mountain." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the dark NE 46th underpass: keep the log moving, defense only, winnable without fighting." },
    crag: { name: "Crag & Ironcraft", cityUse: "Light-standard ironwork at NE 42nd: climb the new standard and read its feeder by hand before anyone trusts the switch." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Snow survey at Briarcliff: surveyor flare reads the fresh lane markings before the first snow buries them." },
    raider: { name: "Raider", cityUse: "Ledge route at Vivion: a relic note on the old North Oak road — this corridor carried the Northland long before it had lights (lore only this episode)." }
  })
});
var P4 = {
  oak42: { lat: 39.1585, lon: -94.5748, label: "N Oak Trafficway & NE 42nd St" },
  briarcliff: { lat: 39.1605, lon: -94.5785, label: "NE Briarcliff Pkwy & N Oak Trafficway" },
  oak46: { lat: 39.1658, lon: -94.5748, label: "N Oak Trafficway & NE 46th St" },
  oak48: { lat: 39.1695, lon: -94.5748, label: "N Oak Trafficway & NE 48th St" },
  vivion: { lat: 39.183, lon: -94.5745, label: "N Oak Trafficway & NE Vivion Rd" }
};
var EPISODE_JOB4 = Object.freeze({
  id: "ep004-unlit-mile",
  name: "EP 4 · THE UNLIT MILE",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 125,
  brief: "They rebuilt the mile and gave it new lights, and tonight — the night before the ribbon is cut — the lights are going out one by one, south to north, like something is walking the corridor ahead of you and switching them off. Snow is coming on the blast behind it. Start at NE 42nd, read the first standard by hand, survey the fresh markings at Briarcliff before the snow takes them, hold the dark underpass at NE 46th, ride the creek wind over the iced dip at 48th, and get the light-keeper’s log to Vivion Road — before the countdown in the margin reaches zero.",
  steps: Object.freeze([
    { type: "reach", ...P4.oak42, say: "Ribbon-cutting corner, pre-dawn dark. The first new standard is already out. Climb it and read the feeder by hand: warm, and switched — not burned.", skill: "crag", xp: 35 },
    { type: "reach", ...P4.briarcliff, say: "Surveyor flare over fresh paint: the new markings glow for nine seconds under first snow. Memorise them before the road forgets itself.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...P4.oak46, say: "The underpass at 46th is the darkest point on the mile. Blade stance, lantern high — nobody gets stopped in a blacked-out crossing. The margin adds its fourth line.", skill: "blade", xp: 40 },
    { type: "reach", ...P4.oak48, say: "The pedestrian path is sheet ice over the creek dip. Valley updraft off Shoal Creek — one short hop, down clean on the north bank. The walk is longer than the mile on the sign.", skill: "aero", xp: 35 },
    { type: "reach", ...P4.vivion, say: "Last standard at Vivion. A relic note on the old road: this corridor ran dark for a century and people walked it anyway. You relight one standard by hand — just one — and behind you the countdown stops at one. Not zero. One.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE5 = Object.freeze({
  id: "ep005-uncollected",
  episode: 5,
  title: "THE UNCOLLECTED",
  darknessLevel: 5,
  // Darkness 5: the last free drop-off day ends at 4 p.m., but after dark the
  // piles at the east-side sites keep growing — loads nobody hauled, counted
  // on a tally sheet nobody is holding. Rain turns to snow over Raytown Road,
  // the plows take the arterials first, and the Ledger margin writes a fifth
  // line: a list of addresses that never brought anything in.
  darkness: Object.freeze({
    nightShare: 0.88,
    weather: "winter night, rain changing to snow, refreeze on bridges and east-side arterials, wind across open lots",
    stakes: "Walk a fictional yard-keeper’s tally the length of the Raytown Road corridor — U.S. 40 down to the 10301 Raytown Road site — verifying each pile row by hand before the snow crews bury the count and the uncollected loads are written off as never having existed.",
    paranormal: "Ledger pressure: every uncounted pile adds a line to the margin — five lines now, and the fifth is an address list. When an address is finished being written, a pile appears somewhere in the city for a house that burned down years ago."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City (kcmo.gov) news release, Dec 17, 2026; KCTV5 reporting via Dec 21, 2026 snow-crews coverage",
    stories: ["Kansas City extends leaf and brush drop-off services — 13 additional free days (Dec 21–23, Dec 28–30, Jan 2, 4–9), 8 a.m.–4 p.m., at 10301 Raytown Road, 7700 E. U.S. Highway 40, and 11660 N. Main Street", "KC Public Works snow crews start 7:30 a.m. Wednesday Dec. 23 — rain changing to snow around 9 a.m., 12-hour shifts, up to 60 routes, refreeze risk (KCTV5, reported Dec. 21, 2026)"],
    fictionalized: "No real person is depicted. The yard-keeper, the tally sheet, and the extra piles are invented; only the civic situation — a last-minute extension of free yard-waste drop-off on the same morning snow crews roll for a holiday storm — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["raider", "pathfinder", "crag"]),
  skills: Object.freeze({
    raider: { name: "Raider", cityUse: "Ledge route at Gregory: a relic note on the old Raytown trail — wagons and streetcars ran this corridor before the drop-off lots, and the tally keeps an older column for them (lore plus the rooftop pass over the loader shed)." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Pile-row survey at Blue Ridge: surveyor flare reads the row markers before rain-turned-snow buries the count." },
    crag: { name: "Crag & Ironcraft", cityUse: "Gate ironwork at U.S. 40: climb the drop-off gate frame and read the chain count by hand before anyone trusts the lock." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Cold-front gust hop across the open lot at MO-350 when the service lane ices — front air off the fields, not the mountain." },
    blade: { name: "Blade", cityUse: "Night-patrol stance on the dark service lane: keep the tally moving, defense only, winnable without fighting." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long tally walk south: on-foot legs down Raytown Road drain slower while carrying the yard-keeper’s lantern against the front wind." }
  })
});
var P5 = {
  us40BlueRidge: { lat: 39.0455, lon: -94.458, label: "E US Highway 40 & Blue Ridge Blvd" },
  blueRidgeRaytown: { lat: 39.0078, lon: -94.4825, label: "Raytown Rd & Blue Ridge Blvd" },
  gregoryRaytown: { lat: 38.994272, lon: -94.464082, label: "Raytown Rd & E Gregory Blvd" },
  mo350Raytown: { lat: 38.988, lon: -94.4635, label: "Raytown Rd & MO-350 Hwy" },
  raytownSite: { lat: 38.9845, lon: -94.459, label: "10301 Raytown Rd · Drop-Off Site" }
};
var EPISODE_JOB5 = Object.freeze({
  id: "ep005-uncollected",
  name: "EP 5 · THE UNCOLLECTED",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The city gave everybody thirteen extra days to bring in their leaves and brush, and today — the last day before Christmas, gates closed at four — the piles are still growing after dark. Loads nobody hauled. A tally sheet nobody is holding, filling itself in. Snow is coming over the rain behind the plows. Start at the U.S. 40 gate, read the chain count by hand, survey the rows at Blue Ridge before the snow takes them, cross the old Raytown trail ground at Gregory, ride the front gust over the iced lane at 350, and get the yard-keeper’s tally to 10301 Raytown Road — before the fifth line in the margin finishes writing your address.",
  steps: Object.freeze([
    { type: "reach", ...P5.us40BlueRidge, say: "7700 East U.S. 40, gates chained at four. Climb the gate frame and read the chain count by hand: one link too many, and it is warm.", skill: "crag", xp: 35 },
    { type: "reach", ...P5.blueRidgeRaytown, say: "Surveyor flare over the pile rows: every row counts one load heavier than the sheet allows. Memorise the true count before the snow buries the markers.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...P5.gregoryRaytown, say: "Ledge pass over the loader shed at Gregory. A relic note on the old Raytown trail: this ground collected tolls long before it collected brush. The tally has a column for that, too. The margin adds its fifth line.", skill: "raider", xp: 40 },
    { type: "reach", ...P5.mo350Raytown, say: "The service lane is sheet ice under rain turning to snow. Front gust off the open fields — one short hop, down clean on the far side. A plow passes and does not slow for you. It is not avoiding you. It did not see you.", skill: "aero", xp: 35 },
    { type: "reach", ...P5.raytownSite, say: "Last site, 10301 Raytown Road. You finish the tally by hand — every real load counted, every phantom load struck through. Behind you the fifth line stops mid-address. Not finished. Waiting for the next drop-off day.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE6 = Object.freeze({
  id: "ep006-uncovered",
  episode: 6,
  title: "THE UNCOVERED",
  darknessLevel: 6,
  darkness: Object.freeze({
    nightShare: 0.92,
    weather: "deep winter night, holiday crowds thinning after midnight, tower wind, breath fog, wet pavement reflecting half-lit signs",
    stakes: "Carry a fictional outreach runner’s restock kit — drink covers, detection strips, and medication pouches — from Power & Light through the Crossroads to the 18th & Vine district before the last venues close, checking every stop on the route card by hand while the city celebrates around you.",
    paranormal: "Ledger pressure: every glass left uncovered too long gathers condensation in the shape of a letter. Six lines now in the margin — the sixth spells nothing yet, but the letters are learning to wait until nobody is watching the glass."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City (kcmo.gov) news release, Dec 18, 2026 — Drink Safety Resources; KCTV5 reporting carried in local coverage Dec 18, 2026",
    stories: ["Kansas City Health Department RENEW KC team distributing drink covers, drink-drugging detection strips and medication deactivation pouches in December, with outreach in the Power & Light and 18th & Vine districts during finals week and holiday celebrations"],
    fictionalized: "No real person is depicted. The outreach runner, the route card, and the untouched glasses are invented; only the civic situation — a health department handing out drink-safety supplies in entertainment districts on holiday nights — is drawn from the news. No tampering method is described; the mission is prevention and delivery only."
  }),
  skillsExercised: Object.freeze(["blade", "pathfinder", "raider"]),
  skills: Object.freeze({
    blade: { name: "Blade", cityUse: "Night-patrol stance through the Power & Light crowds: keep the kit moving and people at ease, defense only, winnable without fighting." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Route survey at Walnut: read the outreach route card against the real blocks before the crowd thickens and the signs go half-dark." },
    raider: { name: "Raider", cityUse: "Ledge pass at Truman & Grand plus relic lore: the Vine district’s music history is written on these walls — the route card keeps an older column for the clubs that stood here first." },
    crag: { name: "Crag & Ironcraft", cityUse: "Gate ironwork at Highland: climb the service gate frame and free a frozen latch by hand so the last stop can lock up safe." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Tower-gust hop over the 14th Street service gap when the wind funnels between the downtown towers." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long run east: on-foot legs from downtown to the Vine district drain slower while carrying the restock kit against the tower wind." }
  })
});
var P6 = {
  grand14th: { lat: 39.097159, lon: -94.581041, label: "Grand Blvd & E 14th St" },
  walnut13th: { lat: 39.098552, lon: -94.582132, label: "Walnut St & E 13th St" },
  grandTruman: { lat: 39.0882, lon: -94.5808, label: "Grand Blvd & E Truman Rd" },
  highland18th: { lat: 39.0893, lon: -94.5622, label: "E 18th St & Highland Ave" },
  vine19th: { lat: 39.0878, lon: -94.5628, label: "E 19th St & Vine St" }
};
var EPISODE_JOB6 = Object.freeze({
  id: "ep006-uncovered",
  name: "EP 6 · THE UNCOVERED",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Finals are done, the holiday crowds are out, and the health department’s outreach teams are handing out drink covers, detection strips, and medication pouches across the entertainment districts. One runner’s restock kit never made its last circuit — the route card is still on the first bar, unsigned. Start at Grand and 14th in Power & Light, survey the route at Walnut, cross at Truman, free the frozen gate at Highland, and finish the circuit at 19th and Vine — before the sixth line in the margin learns to spell what was left uncovered.",
  steps: Object.freeze([
    { type: "reach", ...P6.grand14th, say: "Power & Light, Grand and 14th. Night-patrol stance through the crowd: kit on your shoulder, hands visible, nobody startled. The route card’s first box is already ticked — in handwriting that is still drying.", skill: "blade", xp: 35 },
    { type: "reach", ...P6.walnut13th, say: "Survey the route at Walnut and 13th: five stops, two districts, one hour of open doors left. A strip from the kit reads clear on plain water. Clear is not a promise — the department says so itself. You write that on the card, word for word.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...P6.grandTruman, say: "Ledge pass over the service wall at Truman and Grand. Below you, the older city: streetcar ground, club ground. The route card has a column for the places that stood here first. The margin adds its sixth line — a single letter, patient as condensation.", skill: "raider", xp: 40 },
    { type: "reach", ...P6.highland18th, say: "The last Vine-district stop cannot lock up: its service gate latch is frozen shut. Up the gate frame, free it by hand, link by link. Somewhere behind you a glass has been sitting uncovered a long time, and the letters on it have stopped forming.", skill: "crag", xp: 35 },
    { type: "reach", ...P6.vine19th, say: "19th and Vine. You sign the route card yourself — every stop checked, every kit delivered, the health department’s own caution written on the back: a negative test guarantees nothing, so watch each other’s glasses. The sixth line stays one letter long. Tonight, that is enough.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE7 = Object.freeze({
  id: "ep007-undelivered",
  episode: 7,
  title: "THE UNDELIVERED",
  darknessLevel: 7,
  darkness: Object.freeze({
    nightShare: 0.94,
    weather: "scripted winter night: snowbanks at the curb, cold breath, patchy wet asphalt, amber streetlight reflections; weather is dramatic staging",
    stakes: "Carry a fictional trusted messenger’s last packet of plain-language Medicaid change notices from the Health Department corridor on Troost to five fictional meeting points around Hospital Hill. Explain that changes begin January 1 and each household must check its own notice. No paperwork or personal information is collected.",
    paranormal: "Ledger pressure: every undelivered notice in the packet gains a line in the margin overnight. Seven lines now — the seventh is addressed, in handwriting like frost, to a house the route has never listed."
  }),
  newsHook: Object.freeze({
    source: "The Beacon and The Community Voice, December 21, 2026",
    sources: Object.freeze([
      { publisher: "The Beacon", date: "2026-12-21", url: "https://thebeaconnews.org/stories/2026/12/21/kansas-city-leaders-worry-that-people-will-lose-medicaid-next-year/" },
      { publisher: "The Community Voice", date: "2026-12-21", url: "https://www.communityvoiceks.com/2026/12/21/medicaid-snap-changes-stay-covered-kc/" },
      { publisher: "Kansas City Health Department", url: "https://www.kcmo.gov/city-hall/departments/health/medicaid-changes" }
    ]),
    stories: ["Local health organizations prepared trusted messengers ahead of January 2027 Medicaid changes. Reporting describes changes to community engagement and eligibility reviews for some beneficiaries. Individual renewal dates and eligibility vary."],
    fictionalized: "The story, locations of interactions, dialogue and characters are fictional. No real person, household or clinic is identified. Players are referred to official public information rather than offered eligibility advice."
  }),
  skillsExercised: Object.freeze(["pathfinder", "blade", "raider", "crag", "endurance"]),
  skills: Object.freeze({
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Route survey at 24th & Troost: read the delivery packet against the real blocks before the ice fog thickens and the porch lights go out." },
    blade: { name: "Blade", cityUse: "Night-patrol stance on the Forest Ave leg: keep the packet dry and the street calm, defense only, winnable without fighting." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The southbound leg of Troost: account for winter walking time." },
    crag: { name: "Crag & Ironcraft", cityUse: "Notice-board ironwork at the fictional Holmes meeting point: observe weathering from the public street." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Read the wind on the Cherry Street approach; the mission does not require climbing or entering hospital property." },
    raider: { name: "Raider", cityUse: "At Cherry and 20th, read the story card about Hospital Hill. Keep the route on public streets." }
  })
});
var P7 = {
  troost24th: { lat: 39.083677, lon: -94.57065, label: "Troost Ave & E 24th St" },
  forest24th: { lat: 39.083633, lon: -94.569341, label: "Forest Ave & E 24th St" },
  cherry20th: { lat: 39.08881, lon: -94.576821, label: "Cherry St & E 20th St" },
  holmes25th: { lat: 39.08153, lon: -94.575987, label: "Holmes St & E 25th St" },
  troost27th: { lat: 39.077726, lon: -94.57097, label: "Troost Ave & E 27th St" }
};
var EPISODE_JOB7 = Object.freeze({
  id: "ep007-undelivered",
  name: "EP 7 · THE UNDELIVERED",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "December 2026. Local health groups have trained trusted messengers ahead of the January Medicaid changes. A fictional volunteer has five stops left around Hospital Hill. Meet Nia at Troost and 24th; carry public information cards to Forest, Cherry and Holmes, then close the route at Troost and 27th. Each person must confirm their own renewal date through official channels. Stay on public streets. The seventh line in the packet is the Ledger’s fiction, and it is yours to investigate.",
  steps: Object.freeze([
    { type: "reach", ...P7.troost24th, say: "Nia, fictional volunteer: Five meeting points. Keep the envelopes dry. The new rules start January 1; that is not everybody’s renewal date. Nobody asks for a name, case number or document tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...P7.forest24th, say: "Calvin, fictional neighbor: My notice is hard to follow. Nia: Keep it private. Check your own date with Missouri DSS or the Health Department. Take this public information card. The margin gains another line.", skill: "blade", xp: 35 },
    { type: "reach", ...P7.cherry20th, say: "Ruth, fictional courier: Cherry and 20th. The hill looks different from the map at night. Stay on the public sidewalk; no shortcuts through hospital grounds. The packet now carries a seventh line that was never printed.", skill: "raider", xp: 40 },
    { type: "reach", ...P7.holmes25th, say: "Marlon, fictional volunteer: You made it to Holmes and 25th. Leave a public resource card with me. No personal papers, no eligibility promises. The Ledger’s fictional seventh line is addressed to tomorrow.", skill: "crag", xp: 40 },
    { type: "reach", ...P7.troost27th, say: "Nia: Last stop. Five fictional meeting points completed. Keep your own renewal date and use the city’s official information. The seventh line is still blank. We close the route and walk back by the public streets.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE8 = Object.freeze({
  id: "ep008-refreeze",
  episode: 8,
  title: "THE REFREEZE",
  darknessLevel: 8,
  darkness: Object.freeze({
    nightShare: 0.96,
    weather: "second-night refreeze, black ice sheeting the 39th Street corridor after the day storm, bridge decks colder than the streets they carry, breath fog, salt dust hanging in still air",
    stakes: "Walk a fictional night checker’s refreeze route along 39th Street and down to Volker and Troost before dawn: chalk every sheeting corner, every slick bridge approach, and every dark crossing, so the morning crews — running 24-hour operations since midnight — hit the ice that re-formed after the plows passed, not the ice that was already cleared.",
    paranormal: "Ledger pressure: the ice on this corridor does not melt where the margin is written. Eight lines now — the eighth is forming under your feet, in frost, spelling a street the checker’s route has never listed, in a hand that writes from underneath the ice."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City (kcmo.gov) news release, Dec 23, 2026 — Crews Responding to Winter Weather in Kansas City",
    stories: ["Kansas City snow crews in 24-hour operations from midnight Wednesday, December 23, 2026, continuing at least through Thursday, December 24, priority on refreezing on streets, bridges and overpasses; bulky item pickups canceled Dec 23 so crews could support snow operations; recycling drop-off centers closed that day; residents asked to wait 24 hours after snow stops to report slick spots via myKCMO"],
    fictionalized: "No real person is depicted. The night checker, the chalk route, and the five stops are invented; only the civic situation — a city running round-the-clock snow operations against a second-night refreeze — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["aero", "pathfinder", "endurance"]),
  skills: Object.freeze({
    aero: { name: "Aero-Thermal Flight", cityUse: "Bridge-deck gust hop at Main and 39th: read the corridor wind shear where the deck runs colder than the street and the ice comes back first." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Route survey at Broadway and 39th: read the checker’s chalk map against the real blocks before the refreeze erases the morning’s work." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The all-night watch on foot from 39th down to Volker: on-foot legs drain slower while the temperature keeps falling." },
    crag: { name: "Crag & Ironcraft", cityUse: "Salt-bin ironwork at The Paseo: climb the bin frame and free a frozen lid by hand so the last grit on the route can be scattered." },
    blade: { name: "Blade", cityUse: "Night-patrol stance on the Prospect leg: keep the chalk dry and the crossing calm, defense only, winnable without fighting." },
    raider: { name: "Raider", cityUse: "Ledge pass at Volker plus relic lore: the old streetcar ran this corridor long before the plows — the route card keeps an older column for the rails under the ice." }
  })
});
var PE8 = {
  main39th: { lat: 39.057, lon: -94.5857, label: "Main St & E 39th St" },
  broadway39th: { lat: 39.057, lon: -94.5908, label: "Broadway Blvd & W 39th St" },
  paseo39th: { lat: 39.057, lon: -94.5655, label: "The Paseo & E 39th St" },
  prospect39th: { lat: 39.057, lon: -94.5545, label: "Prospect Ave & E 39th St" },
  troostVolker: { lat: 39.0395, lon: -94.5715, label: "Troost Ave & Volker Blvd" }
};
var EPISODE_JOB8 = Object.freeze({
  id: "ep008-refreeze",
  name: "EP 8 · THE REFREEZE",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The plows did their work in daylight. The ice is doing its work now. Crews have run 24 hours since midnight with one priority — the refreeze on streets, bridges, and overpasses — and one checker’s chalk route along 39th Street never got called in. Start at Main and 39th, walk Broadway, The Paseo, and Prospect, scatter the last grit, and finish at Volker and Troost before dawn — before the eighth line in the margin finishes writing itself from underneath the ice.",
  steps: Object.freeze([
    { type: "reach", ...PE8.main39th, say: "Main and 39th. The deck approach is colder than the street behind you and already glassing over. You ride the gust shear across the approach, land past the sheet ice, and chalk the first corner: REFREEZE, in letters big enough for a plow cab.", skill: "aero", xp: 35 },
    { type: "reach", ...PE8.broadway39th, say: "Broadway and 39th, Westport’s dark edge. Survey the chalk map against the real blocks: five stops, one corridor, and a morning route that only works if tonight’s marks survive until the crews roll. Behind you, the first chalk corner is already frosting over at the edges.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE8.paseo39th, say: "The salt bin at The Paseo and 39th is latched frozen, last grit on the route inside. Up the bin frame, free the lid by hand, link by link, and scatter the crossing by handfuls. The margin adds its eighth line — from underneath, so the letters read backwards.", skill: "crag", xp: 40 },
    { type: "reach", ...PE8.prospect39th, say: "Prospect and 39th. Night-patrol stance at the dark crossing, chalk inside your coat against the cold. You walk two fictional neighbors across the sheet ice by lantern light and read the rule aloud: wait a full day after the snow stops before you report the slick spots — let the routes finish first.", skill: "blade", xp: 40 },
    { type: "reach", ...PE8.troostVolker, say: "Volker and Troost, above the old streetcar’s buried run. Ledge pass down the corridor’s last rise, then the long walk in: route called in, every mark standing, dawn coming up grey. The eighth line stays unfinished — a street name with no street attached. Yet. You do not step on the ice where it formed.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE9 = Object.freeze({
  id: "ep009-exclusion-zone",
  episode: 9,
  title: "THE EXCLUSION ZONE",
  darknessLevel: 9,
  darkness: Object.freeze({
    nightShare: 0.97,
    weather: "pre-dawn stillness after a night of 40 mph south gusts, dust and splintered framing hanging in the air over 20th Street, debris cooling in the roadway, tape snapping in a wind that has already done its work",
    stakes: "Walk a fictional night inspector’s exclusion-zone route along 20th Street from Troost to Olive before dawn: tape every unstable corner, log every shifted frame, and keep the closed blocks between Olive and Park empty until Dangerous Buildings can evaluate — because what fell once in the dark can settle, shift, and fall again.",
    paranormal: "Ledger pressure: nine lines now. The ninth is not written in frost or chalk — it is written in the fallen framing itself, joists settled into the shape of a signature no builder drew, over a street the route card insists was never built on."
  }),
  newsHook: Object.freeze({
    source: "KCTV5 / Kansas City Fire Department reporting, Dec 22, 2026 — vacant home under construction collapses on Olive Street (also reported by KMBC and FOX4 Kansas City)",
    stories: ["Vacant two-story home under construction in the 2000 block of Olive Street collapsed just before 3 a.m. Tuesday, Dec 22, 2026, part of roof in roadway; wind believed a factor, gusts up to 40 mph, cause unconfirmed; 20th Street closed between Olive and Park for debris clearing; exclusion zone established, drone deployed to assess and search; Dangerous Buildings, City Planning and Public Works requested; no injuries reported"],
    fictionalized: "No real person is depicted. The night inspector, the taped perimeter, and the five stops are invented; only the civic situation — a vacant frame house brought down in the night wind and a street held closed until it can be judged safe — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["raider", "crag", "aero"]),
  skills: Object.freeze({
    raider: { name: "Raider", cityUse: "Ledge pass over the Troost end of the closure plus relic lore: this corridor stood long before the frame house — the route card keeps an older column for the homes that held through every wind since." },
    crag: { name: "Crag & Ironcraft", cityUse: "Framing ironwork at The Paseo: brace a shifted stud wall by hand, link by link, so the tape line holds a true edge." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Gust-corridor read at Prospect: trace the south-wind shear that took the roof, the way a thermal is read off a ridge." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Closure survey at Park: read the taped blocks against the real map before the morning crews reopen anything." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The pre-dawn watch on foot down to Olive: on-foot legs drain slower while the dust settles and the temperature drops." },
    blade: { name: "Blade", cityUse: "Night-patrol stance inside the zone: keep curious feet outside the tape and the work calm, defense only, winnable without fighting." }
  })
});
var PE9 = {
  troost20th: { lat: 39.0916, lon: -94.5715, label: "Troost Ave & E 20th St" },
  paseo20th: { lat: 39.0916, lon: -94.5655, label: "The Paseo & E 20th St" },
  prospect20th: { lat: 39.0916, lon: -94.5545, label: "Prospect Ave & E 20th St" },
  park20th: { lat: 39.0916, lon: -94.5428, label: "Park Ave & E 20th St" },
  olive20th: { lat: 39.0916, lon: -94.5465, label: "Olive St & E 20th St" }
};
var EPISODE_JOB9 = Object.freeze({
  id: "ep009-exclusion-zone",
  name: "EP 9 · THE EXCLUSION ZONE",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "It fell just before three in the morning, when nobody was inside to hear it go. A vacant frame house on Olive, roof in the roadway, 20th Street closed from Olive to Park, and one inspector’s perimeter route never got walked. Start at Troost and 20th, tape The Paseo, read the gust corridor at Prospect, survey the closure at Park, and finish at Olive — before the ninth line in the margin finishes settling into the fallen frame.",
  steps: Object.freeze([
    { type: "reach", ...PE9.troost20th, say: "Troost and 20th, the open end of the closure. Ledge pass along the corridor’s last standing eaves and down to the tape: the route card’s older column names homes on this street that held through every wind since before the frame house was drawn. You tie off the first corner: ZONE CLOSED, in letters big enough for a headlight.", skill: "raider", xp: 35 },
    { type: "reach", ...PE9.paseo20th, say: "The Paseo and 20th. A stud wall at the tape line has shifted since the crews pulled back, leaning into the sidewalk. Up the framing, brace it by hand, link by link, until the tape holds a true edge again. Under your glove, the timber is still ticking as it settles.", skill: "crag", xp: 40 },
    { type: "reach", ...PE9.prospect20th, say: "Prospect and 20th, mid-corridor. Read the wind the way you would read a thermal off a ridge: south gusts funnelled between the standing houses, lifted at the unfinished roof, and let go all at once. You log the shear line on the route card. Behind you, the tape snaps — though the air has gone still.", skill: "aero", xp: 35 },
    { type: "reach", ...PE9.park20th, say: "Park and 20th, the far end of the closure. Survey the taped blocks against the real map: five stops, two closed streets, and a morning decision — reopen or hold — that only works if tonight’s measurements are honest. The drone’s search found nobody. Your count agrees. You write it down twice.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE9.olive20th, say: "Olive and 20th. The long watch ends at the fallen frame itself, kept at tape distance, defense only, nobody inside the zone but the dust. You call the route in: perimeter true, blocks empty, evaluation left to daylight. In the settled joists, the ninth line holds its shape — a signature no builder drew. You do not step inside to read it closer.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE10 = Object.freeze({
  id: "ep010-repeat-address",
  episode: 10,
  title: "THE REPEAT ADDRESS",
  darknessLevel: 10,
  darkness: Object.freeze({
    nightShare: 0.98,
    weather: "deepest night of the season so far over Northeast Kansas City, snow light and wind thin, smoke-smell that may only be memory hanging over dark rooflines, every unlit window a question the watch has to answer on foot",
    stakes: "Walk a fictional fire-watch keeper’s route down the Benton corridor from 9th Street to 17th Street before dawn: log every repeat address honestly, check every dark stairwell from the sidewalk, and keep two invented, half-empty complexes standing empty and safe until the new task force can work in daylight — because an address that burns again and again stops being an address and becomes a warning nobody answered.",
    paranormal: "Ledger pressure: ten lines now. The tenth is not written at all — it is the blank space where an address used to be, repeated down the margin in a hand that keeps erasing the number before the ink dries, over a corridor the route card insists has already been counted and closed."
  }),
  newsHook: Object.freeze({
    source: "KCUR, Dec 23, 2026 — Jackson County’s new arson task force comes amid repeat fires at 2 Kansas City apartment complexes",
    stories: ["Arson cases filed by the Jackson County prosecutor doubled since 2024; dozens of fires were set in 2026 at two Kansas City apartment complexes less than a mile apart, including a March 11 fire in which three firefighters fell through a collapsed basement floor and were rescued with minor injuries; the county formed a task force of dedicated prosecutors, KCPD bomb-and-arson detectives, and KCFD and city officials; both complexes are being demolished; neighborhood advocates say arson has destroyed housing in the surrounding neighborhood for years"],
    fictionalized: "No real person, suspect, complex, or case is depicted or named. The fire-watch keeper, the two invented complexes, and the five stops are fictional; only the civic situation — repeat fires at two nearby complexes and a new joint task force answering them — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["blade", "pathfinder", "endurance"]),
  skills: Object.freeze({
    blade: { name: "Blade", cityUse: "Night-patrol stance at 9th and The Paseo: hold the start of the watch calm and defense-only, so the route begins with presence, not force." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Repeat-address survey at 12th and Benton: plot each fictional call against the real grid until the pattern, not the rumor, is what gets logged." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The all-night corridor walk to 17th and Benton: on-foot legs drain slower while the watch stays honest past the hour most routes quit." },
    raider: { name: "Raider", cityUse: "Rooftop-ledge check at Independence and Benton plus relic lore: this corridor’s older brick held whole blocks of KC history long before the newest fires." },
    crag: { name: "Crag & Ironcraft", cityUse: "Stair-rail ironwork at Truman and Benton: shore a fire-weakened rail by hand so the morning crews have one safe way up." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Smoke-drift read at the last stop: tell memory-smell from real heat lift off a dark roof, the way a thermal is read off a ridge." }
  })
});
var PE10 = {
  paseo9th: { lat: 39.1036, lon: -94.5648, label: "The Paseo & E 9th St" },
  independenceBenton: { lat: 39.0919, lon: -94.5372, label: "Independence Ave & Benton Blvd" },
  trumanBenton: { lat: 39.0883, lon: -94.5372, label: "Truman Rd & Benton Blvd" },
  benton12th: { lat: 39.0998, lon: -94.5372, label: "Benton Blvd & E 12th St" },
  benton17th: { lat: 39.0855, lon: -94.5372, label: "Benton Blvd & E 17th St" }
};
var EPISODE_JOB10 = Object.freeze({
  id: "ep010-repeat-address",
  name: "EP 10 · THE REPEAT ADDRESS",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Some addresses the city has to answer twice. Then ten times. Then so many times the number itself starts to feel like an alarm. Tonight a new task force exists on paper, two half-empty complexes stand dark on the Benton corridor, and one fire-watch route never got walked. Start at 9th and The Paseo, survey the pattern at 12th, check the rooflines at Independence, shore the stair rail at Truman, and finish at 17th — before the tenth line in the margin finishes erasing another address.",
  steps: Object.freeze([
    { type: "reach", ...PE10.paseo9th, say: "9th and The Paseo, where the watch begins. Night-patrol stance, defense only, hands visible and voice low: the first job of a fire-watch is that nobody on this sidewalk feels hunted by it. You log the start time twice. The second copy is for whoever walks this route after you.", skill: "blade", xp: 35 },
    { type: "reach", ...PE10.benton12th, say: "12th and Benton. Spread the fictional call log against the real map and plot it cold: same blocks, same dark hours, a pattern that only appears when somebody bothers to count honestly. You survey it, sign it, and send the pattern — not the rumors around it — up to the task force.", skill: "pathfinder", xp: 40 },
    { type: "reach", ...PE10.independenceBenton, say: "Independence and Benton. Ledge pass along a parapet, eyes over the rooflines of the first dark complex, and the relic lore comes with the height: this corridor’s older brick carried whole generations of Kansas City before any of these fires. From up here every window is accounted for. Every one is cold.", skill: "raider", xp: 35 },
    { type: "reach", ...PE10.trumanBenton, say: "Truman and Benton. A fire-weakened stair rail at the second complex gives under your glove. Up the ironwork by hand, link by link, and shore it true, so the daylight crews have one safe way up and nobody tonight has an excuse to climb a bad rail in the dark.", skill: "crag", xp: 40 },
    { type: "reach", ...PE10.benton17th, say: "17th and Benton, the end of the corridor and the longest hour of the watch. Read the air over the last roofline one final time: memory-smell and cold snow, no heat lift, no real smoke. You call the route in — addresses counted, complexes empty, nothing burning. In the margin, the tenth line stays blank. Tonight, blank is the win. You do not write an address in it.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE11 = Object.freeze({
  id: "ep011-last-car",
  episode: 11,
  title: "THE LAST CAR",
  darknessLevel: 11,
  darkness: Object.freeze({
    nightShare: 0.99,
    weather: "Christmas Eve in Kansas City, subfreezing and still, holiday lights burning over empty sidewalks, every public lobby that warms people on an ordinary night going dark for the holiday, and one free streetcar making its final run an hour early",
    stakes: "Ride and walk the Main Street corridor from the River Market to Cleaver Boulevard before the last streetcar ends service at 11 p.m.: log honestly which doors are open and which are closed for the holiday, guide the fictional last-car riders toward the warming places that remain, and finish the count before the eleventh line in the margin writes a name in place of an address.",
    paranormal: "Ledger pressure: eleven lines now. The eleventh is a timetable, not a sentence — departures written in a hand that keeps moving the last one earlier, over a corridor where every closed door tonight is counted twice."
  }),
  newsHook: Object.freeze({
    source: "KCTV5, Dec 23-24, 2026 — Out of the cold: Kansas City-area outreach teams, shelters work to move people out of the cold; RideKC Holiday Service Hours, Christmas Eve Dec 24, 2026 (KC Streetcar 7 a.m.–11 p.m.)",
    stories: ["Outreach teams, Shelter KC and warming centers across the Kansas City metro worked to move unhoused people indoors in subfreezing temperatures, including two Johnson County warming centers opening Christmas Day, Dec 25, 9 a.m. to 5 p.m., because other public buildings that typically serve as warming centers are closed on holidays; phone charging, meals and hot drinks offered (KCTV5). RideKC listed Christmas Eve service: fixed-route bus on a regular weekday schedule and KC Streetcar 7 a.m. to 11 p.m."],
    fictionalized: "No real person, guest, outreach worker, or case is depicted or named. The night guide, the last-car riders, and the five stops are fictional; only the civic situation — holiday closures shrinking warming options on a subfreezing night and an early-ending last streetcar — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "endurance", "blade"]),
  skills: Object.freeze({
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Open-door survey at 3rd and Grand: map which lobbies, centers and shelters are actually open tonight against the real grid, not the weekday list." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at 12th and Main: hold the downtown platform calm and defense-only while the last riders sort out where they can go." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full-corridor walk to Cleaver and Main: on-foot legs drain slower while the guide stays honest past the hour the car stops running." },
    raider: { name: "Raider", cityUse: "Ledge check at 31st and Main plus relic lore: this corridor carried KC streetcars for generations before this line, and its old stops still mark where people once waited out the cold." },
    crag: { name: "Crag & Ironcraft", cityUse: "Platform-gate ironwork at Armour and Main: free a frozen gate by hand so the morning crews have one clear way in." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Breath-fog read at the first stop: tell a waiting crowd from an empty platform by the heat lift off the shelter glass, the way a thermal is read off a ridge." }
  })
});
var PE11 = {
  grand3rd: { lat: 39.109, lon: -94.581, label: "3rd St & Grand Blvd" },
  main12th: { lat: 39.1005, lon: -94.5855, label: "Main St & W 12th St" },
  main31st: { lat: 39.07, lon: -94.5859, label: "Main St & W 31st St" },
  mainArmour: { lat: 39.063, lon: -94.586, label: "Main St & Armour Blvd" },
  mainCleaver: { lat: 39.041, lon: -94.586, label: "Main St & Emanuel Cleaver II Blvd" }
};
var EPISODE_JOB11 = Object.freeze({
  id: "ep011-last-car",
  name: "EP 11 · THE LAST CAR",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "On Christmas Eve the city runs on a shorter clock. The free streetcar starts late and ends early, the lobbies that warm people on ordinary nights go dark for the holiday, and the outreach teams are out in subfreezing cold doing the counting nobody else will. Start at 3rd and Grand, survey the open doors at 12th, check the old stops at 31st, free the frozen gate at Armour, and finish at Cleaver — before the last car leaves at eleven and the eleventh line finishes its timetable.",
  steps: Object.freeze([
    { type: "reach", ...PE11.grand3rd, say: "3rd and Grand, River Market, where the last run begins. Read the platform the way you would read a ridge: breath-fog over the shelter glass means people are still waiting, and waiting people need a true answer about tonight, not a weekday one. You log the real last departure twice.", skill: "aero", xp: 35 },
    { type: "reach", ...PE11.main12th, say: "12th and Main, downtown. Night-patrol stance, defense only, hands visible and voice low while the platform sorts itself out. Nobody here gets moved along into the cold for the look of an empty sidewalk. You walk each rider to the list of doors that are actually open.", skill: "blade", xp: 35 },
    { type: "reach", ...PE11.main31st, say: "31st and Main. Ledge pass above the stop, eyes over the corridor, and the relic lore comes with the height: streetcars ran this hill for generations, and the old waiting places still show where Kansas City once sheltered its own. From up here you survey which lights tonight are welcome and which are only decoration.", skill: "raider", xp: 35 },
    { type: "reach", ...PE11.mainArmour, say: "Armour and Main. A platform gate has frozen half-shut. Up the ironwork by hand, link by link, and work it true without breaking the latch, so the morning crews have one clear way in and nobody tonight has to climb a frozen gate in the dark.", skill: "crag", xp: 40 },
    { type: "reach", ...PE11.mainCleaver, say: "Cleaver and Main, the end of the corridor and the longest walk of the night, past the hour the car stopped running. You call the route in — doors counted honestly, riders guided to warmth that remains, platform empty and safe. In the margin, the eleventh line stays a timetable with no name in it. Tonight, an empty last car is the win. You do not write a name in it.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE12 = Object.freeze({
  id: "ep012-thousandth-door",
  episode: 12,
  title: "THE THOUSANDTH DOOR",
  darknessLevel: 12,
  darkness: Object.freeze({
    nightShare: 0.995,
    weather: "Christmas Eve in Kansas City, bitter cold under a clear sky, every library in the city locked for two days, the reading rooms and lobbies that anchor whole neighborhoods gone dark at once, and one corridor of kitchen steam and headlights carrying a thousand dinners to doors that do not open for just anyone",
    stakes: "Walk the Broadway corridor from the closed Central Library to Waldo before the dinner count closes: log honestly which public doors are dark for the holiday and which one kitchen is lit, carry the fictional last boxes to the homebound doors on the route, and finish the count before the twelfth line in the margin writes an address where a thank-you should be.",
    paranormal: "Ledger pressure: twelve lines now. The twelfth is a delivery list, not a sentence — a thousand doors written in a hand that keeps adding one more at the bottom, over a corridor where every dark library tonight is counted as a door that failed to open."
  }),
  newsHook: Object.freeze({
    source: "KCTV5, Dec 24, 2026 — Salvation Army delivers more than 1,000 Christmas dinners to seniors and the homebound in Kansas City; Kansas City Public Library notice, Dec 2026 — all locations closed Dec 24 and Dec 25 for Christmas, Digital Branch always open",
    stories: ["The Salvation Army prepared and delivered more than 1,000 Christmas dinners to seniors and homebound residents on Dec 24, 2026: volunteers began preparations at 9:30 a.m., forty kitchen volunteers packed the dinner boxes at the Divisional Headquarters at 3637 Broadway, distribution ran 11 a.m. to 12:30 p.m., and more than sixty volunteer drivers made the deliveries (KCTV5, via We Are Kansas City, Dec 24, 2026). The Kansas City Public Library announced all library locations closed Thursday, December 24, and Friday, December 25, for Christmas, pointing readers to its always-open Digital Branch for eBooks, audiobooks and movies."],
    fictionalized: "No real person, recipient, volunteer, or case is depicted or named. The route keeper, the doorstep households, and the five stops are fictional; only the civic situation — a thousand dinners moving through a cold city on the same two days every library door is locked — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "raider", "endurance"]),
  skills: Object.freeze({
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Route survey at 10th and Baltimore: lay a thousand fictional doors against the real grid and mark which public doors are dark tonight, starting with the closed Central Library." },
    blade: { name: "Blade", cityUse: "Night-patrol stance on the Waldo leg: hold each doorstep calm and defense-only while a box changes hands, hands visible, voice low, never a hand on a door that was not opened from inside." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full-corridor walk to 75th and Wornall: on-foot legs drain slower while the keeper stays honest past the hour the last driver went home." },
    raider: { name: "Raider", cityUse: "Ledge check over Westport and Broadway plus relic lore: this crossing carried streetcars, saloons and parade routes for a century, and its old waiting corners still show where Kansas City once gathered out of the cold." },
    crag: { name: "Crag & Ironcraft", cityUse: "Loading-gate ironwork at 37th and Broadway: free an iced gate by hand, link by link, so the kitchen line behind it does not stop." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Steam read at the headquarters door: tell a working kitchen from a dark building by the heat lift off the vents, the way a thermal is read off a ridge." }
  })
});
var PE12 = {
  baltimore10th: { lat: 39.1026, lon: -94.5848, label: "W 10th St & Baltimore Ave" },
  broadway37th: { lat: 39.0568, lon: -94.5912, label: "Broadway Blvd & W 37th St" },
  broadwayWestport: { lat: 39.052, lon: -94.5915, label: "Broadway Blvd & Westport Rd" },
  main63rd: { lat: 39.016, lon: -94.5859, label: "Main St & E 63rd St" },
  wornall75th: { lat: 39.0115, lon: -94.595, label: "Wornall Rd & E 75th St" }
};
var EPISODE_JOB12 = Object.freeze({
  id: "ep012-thousandth-door",
  name: "EP 12 · THE THOUSANDTH DOOR",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "On Christmas Eve the city locks its reading rooms and lights one kitchen. Every library in Kansas City is closed for two days, and out of a headquarters on Broadway a thousand dinners are moving to seniors and homebound neighbors who cannot come to the food. Start at the closed Central Library, read the steam at 37th and Broadway, cross Westport, walk the long south leg to 63rd, and finish at 75th and Wornall — before the twelfth line adds one more door to the bottom of the list.",
  steps: Object.freeze([
    { type: "reach", ...PE12.baltimore10th, say: "10th and Baltimore, the Central Library, locked for Christmas Eve and Christmas Day both. You log it honestly: a dark door, counted once, no blame in the entry. Only the Digital Branch is up tonight, and a screen is not a warm room. The route starts where the city stopped answering in person.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE12.broadway37th, say: "37th and Broadway, the headquarters kitchen. Read the block the way you would read a ridge: steam off the vents means a working kitchen, and forty hands inside are packing boxes against a clock. An iced loading gate has stuck half-open — up the ironwork by hand and work it true, link by link, so the line behind it does not stop.", skill: "crag", xp: 35 },
    { type: "reach", ...PE12.broadwayWestport, say: "Broadway and Westport Road. Ledge pass above the crossing, eyes over the corridor, and the relic lore comes with the height: streetcars, saloons and parade routes ran through here for a century, and the old waiting corners still show where Kansas City gathered out of the cold. From up here you count headlights — every one a driver carrying dinners south.", skill: "raider", xp: 35 },
    { type: "reach", ...PE12.main63rd, say: "63rd and Main, deep into the south leg. Night-patrol stance at each fictional doorstep, defense only, hands visible and voice low. A box changes hands only through a door opened from the inside. Nobody on this route gets hurried, questioned, or left standing in the cold for the look of a finished list.", skill: "blade", xp: 40 },
    { type: "reach", ...PE12.wornall75th, say: "75th and Wornall, Waldo, the last door of the count and the longest walk of the night, past the hour the drivers went home. You call the route in — doors counted honestly, the dark libraries logged without blame, the lit kitchen logged twice. In the margin, the twelfth line stays a delivery list with no address written where a thank-you should be. Tonight, a thousand doors knocked and answered is the win. You do not write an address in it.", skill: "endurance", xp: 40 }
  ])
});
var EPISODE13 = Object.freeze({
  id: "ep013-second-story",
  episode: 13,
  title: "THE SECOND STORY",
  darknessLevel: 13,
  darkness: Object.freeze({
    nightShare: 0.997,
    weather: "The night after the first snowfall in Kansas City, bitter air over Hyde Park, smoke long gone from the Charlotte Street roofline but the smell of a burned second story still sitting in the porches, and every window on the block dark except the ones watching the street",
    stakes: "Walk the Charlotte Street block honestly the night after the fire: log that no one was hurt and that the cause is not yours to name, check the fictional neighboring doors without inventing a culprit, and finish the perimeter before the thirteenth line in the margin writes a name where the report leaves a blank.",
    paranormal: "Ledger pressure: thirteen lines now. The thirteenth is a blank where a cause should go — and the margin keeps warming the page, as if an unnamed thing wants to be written into the empty space first."
  }),
  newsHook: Object.freeze({
    source: "KCTV5 / KMBC via Kansas City Fire Department, Dec 23, 2026 — two-story home fire, 3300 block of Charlotte Street, north of Hyde Park; heavy fire on second story, three hose lines and aerial stream, no injuries, cause under investigation",
    stories: ["Kansas City Fire Department crews were called at 3:26 p.m. Wednesday, Dec 23, 2026, to a two-story home in the 3300 block of Charlotte Street, just north of Hyde Park, and found heavy fire on the second story. Crews attacked with three hose lines and an aerial stream from a ladder truck and stayed nearly an hour working hot spots. No injuries were reported and the cause remained under investigation (KCTV5, Natalie Dattilio; KMBC, Sara Porter; both via KCFD, Dec 23-24, 2026)."],
    fictionalized: "No real resident, neighbor, firefighter, or case is depicted or named, and no cause is invented. The night keeper, the doorstep households, and the five stops are fictional; only the civic situation — a neighborhood counting itself lucky the night after a second-story fire nobody was hurt in — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["crag", "aero", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Fire-escape ironwork on the Armour leg: climb and check the iron by hand, rung by rung, the way pitons are set — and come down the moment the metal says no." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Smoke read over the Charlotte roofline: tell leftover heat lift from a cold roof by how the winter air bends above the shingles, the way a thermal is read off a ridge." },
    blade: { name: "Blade", cityUse: "Night-patrol stance on the perimeter walk: defense only, hands visible, voice low, so a keeper checking doors reads as a neighbor and never as a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full Hyde Park perimeter in below-freezing air: the long way around the block, paced, without cutting through a single yard that was not offered." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Door survey at 33rd and Charlotte: map which fictional doors answered, which stayed dark, and log the dark ones without inventing a reason for any of them." },
    raider: { name: "Raider", cityUse: "Ledge check over Gillham plus relic lore: Hyde Park was one of the city’s first great streetcar suburbs, and its wide porches were built for exactly the watching this block is doing tonight." }
  })
});
var PE13 = {
  armourCharlotte: { lat: 39.0675, lon: -94.5755, label: "Armour Blvd & Charlotte St" },
  charlotte33rd: { lat: 39.064, lon: -94.5755, label: "Charlotte St & E 33rd St" },
  gillham33rd: { lat: 39.064, lon: -94.5785, label: "Gillham Rd & E 33rd St" },
  charlotte36th: { lat: 39.0595, lon: -94.5755, label: "Charlotte St & E 36th St" },
  troost36th: { lat: 39.0595, lon: -94.5715, label: "Troost Ave & E 36th St" }
};
var EPISODE_JOB13 = Object.freeze({
  id: "ep013-second-story",
  name: "EP 13 · THE SECOND STORY",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Yesterday afternoon a two-story home on Charlotte Street, just north of Hyde Park, burned hard on its second story — three hose lines, a ladder truck, and by grace no one hurt. The cause is under investigation, which means it is not yours to guess. Tonight you walk the block the long way: Armour to 33rd, Gillham to 36th, and out at Troost — logging answered doors, cold roofs, and one blank line the margin wants filled before the investigators speak.",
  steps: Object.freeze([
    { type: "reach", ...PE13.armourCharlotte, say: "Armour and Charlotte, the north mouth of the block. Up the fire-escape iron by hand, rung by rung, and check it the way you would check a piton line: solid metal carries the night, tired metal ends the climb. From the landing you can see the whole street settle — porches lit, curtains still, a neighborhood doing its own quiet patrol.", skill: "crag", xp: 35 },
    { type: "reach", ...PE13.charlotte33rd, say: "33rd and Charlotte, the burned house itself, seen only from the street and only with respect. You log the two facts the day actually gave: heavy fire on the second story, and nobody hurt. No cause. No culprit. No story pasted over a family’s worst afternoon. The survey marks the address as a loss, not a clue.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE13.gillham33rd, say: "Gillham and 33rd, the west edge. Ledge pass above the crossing and the relic lore comes with the height: Hyde Park rose with the streetcars, all wide porches and deep lots, built so neighbors would know each other’s faces. Tonight those porches are doing the job they were built for — watching over the block until it feels like a block again.", skill: "raider", xp: 35 },
    { type: "reach", ...PE13.charlotte36th, say: "36th and Charlotte, the south end, where the smoke smell finally lets go of the air. Read the rooflines the way you read a ridge at altitude: a cold roof bends no air, a warm one still breathes. Every roof on this leg reads cold, and you write that down plainly, because a true nothing is worth more tonight than an exciting something.", skill: "aero", xp: 40 },
    { type: "reach", ...PE13.troost36th, say: "Troost and 36th, the end of the perimeter, the long walk done in winter air without one yard cut through or one door knocked twice. Night-patrol stance to the finish: hands visible, voice low, defense only. You call the block in — fire logged, no injuries, cause left blank on purpose. In the margin, the thirteenth line stays empty, because some blanks belong to the people whose job it is to fill them. Tonight, leaving it empty is the win.", skill: "blade", xp: 40 }
  ])
});
var EPISODE14 = Object.freeze({
  id: "ep014-unallocated",
  episode: 14,
  title: "THE UNALLOCATED",
  darknessLevel: 14,
  darkness: Object.freeze({
    nightShare: 0.998,
    weather: "Christmas night in Kansas City, the first snow melting into black ice on the southeast corridor, warehouse roofs breathing cold, and every pantry door on the route either lit for someone or dark with no explanation offered",
    stakes: "Walk the southeast food corridor honestly on Christmas night: log that a fortune arrived for hunger and that no allocation exists yet, survey the fictional pantry doors without promising any of them a dollar that is not yours to promise, and finish before the fourteenth line in the margin allocates the gift itself — to the hungriest paragraph instead of the hungriest block.",
    paranormal: "Ledger pressure: fourteen lines now. The fourteenth is a column with no numbers in it — an allocation table the margin keeps trying to fill in on its own, one dark pantry door at a time."
  }),
  newsHook: Object.freeze({
    source: "Harvesters / Feeding America via KCTV5, KMBC, and Kansas Public Radio, Dec 15-24, 2026 — Harvesters to receive $5.2 million from MacKenzie Scott’s $1 billion unrestricted gift to Feeding America; 900+ partner agencies, 27 counties, 420,000+ neighbors facing food insecurity; allocation decisions to begin early in the new year",
    stories: ["Harvesters, the regional food bank serving 27 counties in northeast Kansas and northwest Missouri, announced Dec 15, 2026 that it will receive $5.2 million as part of a historic $1 billion unrestricted gift from MacKenzie Scott to Feeding America, plus $75 million to the national organization — the largest gift in Feeding America’s history. The funds flow through a network of more than 900 partner agencies; more than 420,000 people in Harvesters’ service area face food insecurity. Harvesters said it had not decided how the money will be allocated, with decisions expected to begin early next year (Harvesters release, Dec 15, 2026; KCTV5/KMBC, Dec 18, 2026; Kansas Public Radio / Lawrence Journal-World, Dec 24, 2026)."],
    fictionalized: "No real pantry client, volunteer, donor, or staff member is depicted or named, and no allocation is invented or predicted. The night keeper, the pantry doors on this route, and the five stops are fictional; only the civic situation — a record gift announced, a region still waiting to learn where it lands — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["raider", "endurance", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Dock ironwork at Van Brunt: check the loading-dock plate and rail by hand, rung logic applied to steel — solid iron carries the load, tired iron ends the lift." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Cold-spill read over the warehouse rooflines on the Hardesty leg: tell a working cold room from a dead one by how the night air falls off the roof edge." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish on Swope: defense only, hands visible, voice low, so a keeper with a clipboard reads as a neighbor and never as a claim on anyone’s dinner." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full southeast walk on Christmas night — Independence to Swope in melt-and-refreeze cold, paced, without skipping a single dark door because the lit ones were easier." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Pantry-door survey the whole route: map which fictional doors are lit, which are dark, which are waiting — and log the waiting ones as waiting, not as answered." },
    raider: { name: "Raider", cityUse: "Ledge pass over Cleveland plus relic lore: this corridor fed the city long before it had a food bank — rail spurs, stockyard wages, and church-basement pantries were the first network, and the 900-agency web is their heir." }
  })
});
var PE14 = {
  independenceVanBrunt: { lat: 39.0895, lon: -94.512, label: "Independence Ave & Van Brunt Blvd" },
  hardesty23rd: { lat: 39.085, lon: -94.53, label: "E 23rd St & Hardesty Ave" },
  cleveland31st: { lat: 39.0705, lon: -94.536, label: "E 31st St & Cleveland Ave" },
  swope47th: { lat: 39.0385, lon: -94.545, label: "Swope Pkwy & E 47th St" },
  prospectSwope: { lat: 39.032, lon: -94.556, label: "Prospect Ave & Swope Pkwy" }
};
var EPISODE_JOB14 = Object.freeze({
  id: "ep014-unallocated",
  name: "EP 14 · THE UNALLOCATED",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Five million dollars arrived in this city last week with one instruction: feed people. Nine hundred pantry doors, twenty-seven counties, four hundred twenty thousand neighbors who are not sure about next week’s groceries — and no allocation yet, because the decisions start in the new year and honest waiting is part of the gift. Tonight you walk the southeast corridor door by door: Independence to Hardesty, Cleveland to Swope — logging lit doors, dark doors, and waiting doors, and promising none of them a dollar that is not yours to promise.",
  steps: Object.freeze([
    { type: "reach", ...PE14.independenceVanBrunt, say: "Independence and Van Brunt, the east mouth of the corridor. Hands on the dock iron first: plate, rail, hinge — check them the way you check a piton line, because everything this neighborhood eats once rode on iron like this. The dock reads solid. Behind it, the first pantry door is lit, and somebody’s Christmas is coming off a truck one box at a time.", skill: "crag", xp: 35 },
    { type: "reach", ...PE14.hardesty23rd, say: "23rd and Hardesty, the cold-spill read. Stand where the warehouse air falls off the roofline and feel for the working cold: a live cold room breathes down on you steady and clean, a dead one just leaks the night. You log which is which and nothing more — a survey is a record, not a rumor, and tonight the margin is hungry for rumors.", skill: "aero", xp: 35 },
    { type: "reach", ...PE14.cleveland31st, say: "31st and Cleveland, the ledge pass, and the relic lore comes with the height: before there was a food bank there were rail spurs, stockyard paydays, and church basements with the lights on late — the first network, built by hand. Nine hundred agencies stand on those basements tonight. From the ledge you can see three doors lit and one dark, and you write the dark one down as dark, not as failed.", skill: "raider", xp: 35 },
    { type: "reach", ...PE14.swope47th, say: "Swope and 47th, deep in the long walk, Christmas night thinning out around you. This is the endurance leg: meltwater refreezing underfoot, every block asking whether the far doors matter as much as the near ones. They do. That is the whole arithmetic of the gift — and the one column the margin cannot be allowed to total up by itself.", skill: "endurance", xp: 40 },
    { type: "reach", ...PE14.prospectSwope, say: "Prospect and Swope, the end of the corridor, night-patrol stance to the finish: hands visible, voice low, defense only. You call the route in — gift logged, doors surveyed, allocation left blank on purpose, because the blank belongs to the people whose job the deciding is. In the margin, the fourteenth line stays an empty column. Tonight, a fortune unallocated is not a fortune lost. It is a promise still being aimed.", skill: "blade", xp: 40 }
  ])
});
var EPISODE15 = Object.freeze({
  id: "ep015-fifteenth-ring",
  episode: 15,
  title: "THE FIFTEENTH RING",
  darknessLevel: 15,
  darkness: Object.freeze({
    nightShare: 0.999,
    weather: "Christmas night in Kansas City, the snow gone to black ice in the gutters, midtown windows lit one by one like switchboard lamps, and somewhere in the city a phone ringing for the fifteenth time with nobody yet free to pick it up",
    stakes: "Walk the midtown help corridor honestly on Christmas night: log that need in this city rose twenty-one percent this year and that every caller now carries more than one need, answer the fictional calls without inventing help that does not exist, and finish before the fifteenth line in the margin picks up a call itself — and starts answering in the caller’s own voice.",
    paranormal: "Ledger pressure: fifteen lines now. The fifteenth is a telephone line that rings in the margin at all hours, and whatever answers it has started finishing people’s sentences — correctly, kindly, and one sentence too early."
  }),
  newsHook: Object.freeze({
    source: "United Way of Greater Kansas City 211 via KCTV5, Dec 16, 2026, and United Way GKC, Dec 23, 2026 — 211 contacts up 21% this year; homelessness prevention +129%, home rehabilitation +76%, motel vouchers +64% in the past month; about 1 in 3 KC-area households cannot afford the basics; needs per contact up 15% over six months",
    stories: ["KCTV5 reported Dec 16, 2026 that calls to United Way’s 211 help line are up 21% this year as Kansas City-area families struggle to make ends meet during the holidays: contacts rose sharply in the past month for homelessness prevention programs (up 129%), home rehabilitation programs (up 76%), and motel voucher requests (up 64%), and United Way said about one in three Kansas City area households cannot afford the basics. Volunteers at a midtown charity center were helping families with food, clothing, and holiday gifts while United Way’s volunteer spots through the end of the year were full. United Way’s own Dec 23, 2026 account added that callers increasingly arrive with multiple needs at once — total identified needs up 9% and needs per contact up 15% over the past six months — and that 211 is free, confidential, and answered 24/7 in 150 languages (KCTV5, Dec 16, 2026; United Way of Greater Kansas City, Dec 23, 2026)."],
    fictionalized: "No real caller, volunteer, or staff member is depicted or named, and no real call is recreated. The night operator, the call room on this route, and the five stops are fictional; only the civic situation — a help line ringing 21% more often, each ring carrying more than one need — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "endurance", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Switchboard ironwork at Linwood: check the headset rack and the old exchange frame by hand, rung logic applied to steel — a line is only as honest as the connection it hangs from." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Heat read on the Indiana leg: tell a heated home from a cold one by how the air lifts off the roofline, because utility help is the second need hiding inside almost every first one." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish on Troost: defense only, hands visible, voice low, so the last caller of the night hears a neighbor on the line and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long night on the line — Linwood to State Line in refreeze cold, call after call, without letting the fifteenth ring sound any less important than the first." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Needs survey the whole route: map each fictional caller’s first need, then the second and third underneath it — rent under food, heat under rent, a ride under all of it — and log all three, not just the one that was asked for." },
    raider: { name: "Raider", cityUse: "Ledge pass over Armour plus relic lore: midtown has answered its neighbors’ calls for a century — parish halls, union halls, and settlement houses were this city’s first switchboard, and the three-digit line is their heir." }
  })
});
var PE15 = {
  linwoodPaseo: { lat: 39.068, lon: -94.565, label: "Linwood Blvd & The Paseo" },
  indiana31st: { lat: 39.071, lon: -94.543, label: "E 31st St & Indiana Ave" },
  broadwayArmour: { lat: 39.063, lon: -94.591, label: "Broadway Blvd & Armour Blvd" },
  stateLine39th: { lat: 39.057, lon: -94.608, label: "W 39th St & State Line Rd" },
  troost47th: { lat: 39.039, lon: -94.571, label: "Troost Ave & E 47th St" }
};
var EPISODE_JOB15 = Object.freeze({
  id: "ep015-fifteenth-ring",
  name: "EP 15 · THE FIFTEENTH RING",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Twenty-one percent more calls this year. One in three households in this city cannot afford the basics, and the calls do not come one need at a time anymore — they come in stacks: rent under food, heat under rent, a ride under all of it, needs per caller up fifteen percent while the line rings around the clock, free and confidential, in a hundred and fifty languages. Tonight you walk the midtown corridor with the night operator’s log: Linwood to Indiana, Armour to State Line — answering fictional calls, logging every need in each one, and inventing none of the help.",
  steps: Object.freeze([
    { type: "reach", ...PE15.linwoodPaseo, say: "Linwood and the Paseo, the west mouth of the corridor. Hands on the switchboard iron first: rack, frame, patch bay — check them the way you check a piton line, because a help line is a lifeline and lifelines get inspected by hand. The frame reads solid. Behind it the first lamp lights: a caller who asked for food and, underneath the asking, needs the rent to hold until January. You log both needs. That is the whole job tonight.", skill: "crag", xp: 35 },
    { type: "reach", ...PE15.indiana31st, say: "31st and Indiana, the heat read. Stand where the roofline air lifts and feel for the working warmth: a heated home breathes up steady, a cold one sits flat under the night. The second call on the log is a furnace question wearing a grocery question’s coat, and you write it down as heat, not as food — a survey is a record, not a guess, and tonight the margin is guessing at every caller before they finish speaking.", skill: "aero", xp: 35 },
    { type: "reach", ...PE15.broadwayArmour, say: "Broadway and Armour, the ledge pass, and the relic lore comes with the height: a century ago this corridor answered its neighbors from parish halls, union halls, and settlement-house desks — the first switchboard was a person who knew every name on the block. Three digits inherited all of that. From the ledge you can see the charity center windows still lit past midnight, volunteers moving boxes in the warm, and you log the corridor as what it is: the old network, still answering.", skill: "raider", xp: 35 },
    { type: "reach", ...PE15.stateLine39th, say: "39th and State Line, deep in the long night, the city split under your feet and the calls not splitting at all. This is the endurance leg: motel vouchers up sixty-four percent, homelessness prevention up a hundred and twenty-nine, and every ring asking whether the far end of the log matters as much as the near end. It does. You pace it out on refreezing pavement and keep the fifteenth ring exactly as important as the first.", skill: "endurance", xp: 40 },
    { type: "reach", ...PE15.troost47th, say: "Troost and 47th, the end of the corridor, night-patrol stance to the finish: hands visible, voice low, defense only. You call the route in — calls logged, needs stacked honestly, no help invented that does not exist, and the line left ringing into hands that will really answer it. In the margin, the fifteenth line rings once more, and for tonight, nobody picks it up. A city that keeps asking for help out loud has not gone quiet. That is not the darkness. That is the part the darkness has not reached.", skill: "blade", xp: 40 }
  ])
});
var EPISODE16 = Object.freeze({
  id: "ep016-extra-years",
  episode: 16,
  title: "THE EXTRA YEARS",
  darknessLevel: 16,
  darkness: Object.freeze({
    nightShare: 0.999,
    weather: "Christmas night downtown, the civic buildings dark except for one records floor lit green-white, certified mail sacks stacked by the elevator, and every clock in the corridor quietly agreeing it is a date that has not happened yet",
    stakes: "Walk the downtown civic corridor honestly on Christmas night: log that one hundred sixty-three certificates carried two extra years the constitution never granted and that the correction itself named the wrong day, verify each fictional certificate against the two-year line, and finish before the margin finishes the set — and starts seating people in years that do not belong to them.",
    paranormal: "Ledger pressure: sixteen lines now. The sixteenth is a term of office that keeps extending itself in the margin, two quiet years at a time, and whatever holds it has started practicing a signature that is almost, but not quite, a clerk’s."
  }),
  newsHook: Object.freeze({
    source: "Missouri House election certificates via The Kansas City Star, Dec 22, 2026, and The Kansas City Record, Dec 24, 2026 — certificates for all 163 House members printed 4-year terms; the constitution sets 2-year terms; a follow-up message named Jan 4, 2027 for swearing-in, due Jan 6, 2027; corrected certificates required before members can take their seats",
    stories: ["The Kansas City Star reported Dec 22, 2026 that election certificates signed for all 163 Missouri House members stated four-year terms, even though the Missouri Constitution elects House members to two-year terms; a follow-up apology message then named January 4, 2027 as the swearing-in date, when lawmakers are due to be sworn in on January 6, 2027. Corrected certificates are required before the members can take their seats, and a Kansas City representative questioned why the originals were sent by certified mail to all 163 members (The Kansas City Star, Dec 22, 2026; summarized by The Kansas City Record, Dec 24, 2026)."],
    fictionalized: "No real officeholder, clerk, or lawmaker is depicted or named, and no real certificate is recreated. The night clerk, the certificate room on this route, and the five stops are fictional; only the civic situation — a whole chamber’s paperwork carrying two extra years and a correction carrying the wrong date — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "raider", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Seal-press ironwork at City Hall: work the old embossing press and binding frame by hand, rung logic applied to steel — a seal is only as honest as the die it was struck from." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Records-room breath read on the Grand leg: a room full of fresh paper and hot copiers breathes differently from an archive at rest, and the difference tells you which stacks were printed tonight." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish on Troost: defense only, hands visible, voice low, so the last watcher on the corridor sees a neighbor checking the record and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long recount night — Oak to Troost, certificate after certificate, without letting the hundred-and-sixty-third check run any sloppier than the first." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Date survey the whole route: trace each wrong year and each wrong day back to the line that spawned it, and log the true line beside it — two years, the sixth of January — every time, without exception." },
    raider: { name: "Raider", cityUse: "Ledge pass over 11th plus relic lore: this corridor has kept the city’s paper for a century — charter, deed, and roll — and the oldest lesson in its stone is that a record outlives the hand that wrote it, so the hand had better write it true." }
  })
});
var PE16 = {
  oak12th: { lat: 39.0995, lon: -94.5785, label: "Oak St & E 12th St" },
  grand11th: { lat: 39.1015, lon: -94.581, label: "Grand Blvd & E 11th St" },
  walnut9th: { lat: 39.105, lon: -94.583, label: "Walnut St & E 9th St" },
  central11th: { lat: 39.102, lon: -94.5855, label: "Central St & W 11th St" },
  troost12th: { lat: 39.1, lon: -94.571, label: "Troost Ave & E 12th St" }
};
var EPISODE_JOB16 = Object.freeze({
  id: "ep016-extra-years",
  name: "EP 16 · THE EXTRA YEARS",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "One hundred sixty-three certificates, and every one of them carried two years that were never granted: four printed where the constitution writes two. Then the correction came, and the correction named the wrong day — the fourth for the sixth — so now a whole chamber waits on paper that has to be done again before anyone can sit down. Tonight you walk the civic corridor with the night clerk’s log: Oak to Grand, Walnut to Central — verifying fictional certificates against the true line, logging every wrong year and every wrong day, and granting none of them.",
  steps: Object.freeze([
    { type: "reach", ...PE16.oak12th, say: "Oak and 12th, under City Hall, the south mouth of the corridor. Hands on the seal press first: die, frame, handle — check them the way you check a piton line, because a seal is a promise struck in metal and promises get inspected by hand. The die reads true. The paper stacked beside it does not: four years, printed clean, where the charter line says two. You log the first wrong year. That is the whole job tonight.", skill: "crag", xp: 35 },
    { type: "reach", ...PE16.grand11th, say: "Grand and 11th, the date survey. Lay the fictional certificates out in order and trace each error to its source line: the term that doubled, the apology that moved a swearing-in two days early. A survey is a record, not a rumor, so you write the true line beside every false one — two years, the sixth of January — and in the margin of the log, something writes a third date underneath yours, in handwriting that is learning.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE16.walnut9th, say: "Walnut and 9th, the ledge pass, and the relic lore comes with the height: a century of this city’s paper has moved through these blocks — charters, deeds, rolls of names — and every stone cornice up here was cut by someone who knew the record would outlive the hand. From the ledge you can see the one lit records floor, a figure moving stack to stack, re-printing. You log the corridor as what it is: the place where the city promises itself, in writing.", skill: "raider", xp: 35 },
    { type: "reach", ...PE16.central11th, say: "Central and 11th, by the library, deep in the long recount. This is the endurance leg: a hundred sixty-three certificates to verify, each one a person the voters chose for exactly two years and not a day more, and the temptation at number ninety is to start trusting the stack. You do not. You pace it out in the Christmas-night cold and keep the last check exactly as careful as the first.", skill: "endurance", xp: 40 },
    { type: "reach", ...PE16.troost12th, say: "Troost and 12th, the east end of the corridor, night-patrol stance to the finish: hands visible, voice low, defense only. You call the route in — certificates verified, extra years struck, the true date logged, and the corrected set left ready for hands that will really sign it. In the margin, the sixteenth line offers you two extra years of your own, blank and waiting. You close the log on it, unsigned. Time that was not granted is not time anyone gets to keep. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE17 = Object.freeze({
  id: "ep017-safety-net",
  episode: 17,
  title: "THE SAFETY NET",
  darknessLevel: 17,
  darkness: Object.freeze({
    nightShare: 0.999,
    weather: "Christmas night on Hospital Hill, the clinic windows dark floor by floor as the holiday shutdown takes them, one qualification office still lit on the ridge, and the wind off the bluff carrying the smell of snow that has already fallen somewhere else",
    stakes: "Walk the Hospital Hill corridor honestly on Christmas night: log that the safety net is being re-woven by competition — every longtime provider re-qualifying from zero, applications due January 25, services promised uninterrupted — verify each fictional provider file against the standard, and finish before the margin finishes the list — and starts striking names that were never struck.",
    paranormal: "Ledger pressure: seventeen lines now. The seventeenth is a roster of the healed that keeps editing itself in the margin, one name fading at a time, and whatever holds the pen has learned to write in the small, neat hand of an eligibility form."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City news release, kcmo.gov, Dec 9, 2026 — Health Department opens a new competitive process for Safety-Net Healthcare Providers: Health Levy funding applications opened Dec 9, 2026, close Jan 25, 2027, under Resolution 260822 (adopted Oct 1, 2026); existing services continue; new contracts begin May 1, 2028",
    stories: ["Kansas City is changing how healthcare providers qualify for funding through its Safety Net Provider Program, replacing longstanding funding arrangements with a competitive application process. Beginning December 9, 2026, eligible providers within city limits can submit qualifications through the City’s Request for Supplier Qualifications process, with applications accepted through January 25, 2027. The change follows the City Council’s adoption of Resolution 260822 on October 1, 2026; current services will not be interrupted, and new contracts are scheduled to begin May 1, 2028 (City of Kansas City, kcmo.gov, Dec 9, 2026)."],
    fictionalized: "No real provider, clinic, official, or patient is depicted or named, and no real application is recreated. The night registrar, the qualification ledger on this route, and the five stops are fictional; only the civic situation — a whole safety net re-qualifying at once, on a deadline, with care promised uninterrupted in the meantime — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["crag", "aero", "pathfinder"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Gate ironwork on Hospital Hill: work the old hospital gate latches and railing frames by hand, rung logic applied to steel — a net is only as honest as the knots it was tied with." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Corridor breath read on the Holmes leg: a clinic floor still seeing patients breathes warm and uneven; a floor shut for the holiday breathes cold and flat, and the difference tells you which doors are truly still open tonight." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish on the Paseo: defense only, hands visible, voice low, so the last watcher on the ridge sees a neighbor checking the roster and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long qualification night — Charlotte to the Paseo, file after file, without letting the last review run any sloppier than the first." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Roster survey the whole route: trace each faded name back to the line that faded it, and log the true standard beside it — qualified on the record, services uninterrupted — every time, without exception." },
    raider: { name: "Raider", cityUse: "Ridge pass over 24th plus relic lore: this hill has carried the city’s sick for generations, through every name the hospitals have worn, and the oldest lesson in its stone is that a net is not the rope — it is the promise that someone is holding the other end." }
  })
});
var PE17 = {
  charlotte24th: { lat: 39.0845, lon: -94.5755, label: "Charlotte St & E 24th St" },
  holmes24th: { lat: 39.0845, lon: -94.578, label: "Holmes St & E 24th St" },
  gillham24th: { lat: 39.0845, lon: -94.5805, label: "Gillham Rd & E 24th St" },
  troost25th: { lat: 39.0835, lon: -94.571, label: "Troost Ave & E 25th St" },
  paseo24th: { lat: 39.0845, lon: -94.5635, label: "The Paseo & E 24th St" }
};
var EPISODE_JOB17 = Object.freeze({
  id: "ep017-safety-net",
  name: "EP 17 · THE SAFETY NET",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "For years the safety net just held: the same providers, the same funding, renewed on trust. Now the city has opened the whole net to competition — every provider re-qualifying from zero, applications in by January 25, services promised uninterrupted while the weaving is redone. Tonight you walk Hospital Hill with the night registrar’s roster: Charlotte to Holmes, Gillham to Troost — verifying fictional provider files against the standard, logging every name the margin tries to fade, and striking none of them yourself.",
  steps: Object.freeze([
    { type: "reach", ...PE17.charlotte24th, say: "Charlotte and 24th, at the foot of Hospital Hill, the south gate of the corridor. Hands on the old gate iron first: latch, hinge, frame — check them the way you check a piton line, because a net is a promise tied in knots and promises get inspected by hand. The iron holds. The roster in the registrar’s box does not: the first name on it is already fading, ink thinning like it was never approved. You log the name exactly as written. That is the whole job tonight.", skill: "crag", xp: 35 },
    { type: "reach", ...PE17.holmes24th, say: "Holmes and 24th, the corridor breath read. Press your palm to the clinic wall the way you read a thermal on the mountain: this floor breathes warm and uneven — patients still being seen on Christmas night, care uninterrupted, just as promised. The floor above breathes cold and flat, shut for the holiday. In the margin of the roster, something notes which floors are warm, in handwriting that is learning triage.", skill: "aero", xp: 35 },
    { type: "reach", ...PE17.gillham24th, say: "Gillham and 24th, the roster survey. Lay the fictional provider files out in order and trace each faded name back to the line that faded it: a deadline moved, a standard rewritten, a whole net re-woven at once. A survey is a record, not a rumor, so you write the true standard beside every mark — qualified on the record, services uninterrupted, applications due the twenty-fifth of January — and the fading stops wherever your pen has been.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE17.troost25th, say: "Troost and 25th, the ridge pass, and the relic lore comes with the height: this hill has carried the city’s sick for generations, through every name its hospitals have worn, and every generation has had to decide again whether the net holds. From the ridge you can see the one lit qualification office, a figure moving file to file, re-inking. You log the hill as what it is: the place where the city promises the vulnerable, in writing, that someone is holding the other end.", skill: "raider", xp: 35 },
    { type: "reach", ...PE17.paseo24th, say: "The Paseo and 24th, the east end of the corridor, deep in the long qualification night and night-patrol stance to the finish: hands visible, voice low, defense only. Every file reviewed as carefully at the end as at the start, because the last name on a roster is a person exactly as much as the first. You call the route in: files verified, faded names restored to the record, the net logged whole. In the margin, the seventeenth line offers you a shorter list, cleaner and cheaper, with whole blocks of the city quietly missing. You close the roster on it, unsigned. A net with holes cut on purpose is not a net. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE18 = Object.freeze({
  id: "ep018-two-percent",
  episode: 18,
  title: "THE TWO PERCENT",
  darknessLevel: 18,
  darkness: Object.freeze({
    nightShare: 0.9995,
    weather: "Christmas night downtown, the courthouse block dark except the security lamps, the payment windows shuttered for the holiday, and a thin skin of refrozen melt shining on 11th Street from Oak to Holmes under a sky too clear for the cold it carries",
    stakes: "Walk the courthouse block honestly on Christmas night: log that from January 1 a new toll stands at the payment window — a quarter plus two percent on every in-person card payment of fines and costs, collected by the vendor and not kept by the court, while cash, check, and money order still pass free — verify each fictional docket entry against that rule, and finish before the margin starts charging its own percentage on names.",
    paranormal: "Ledger pressure: eighteen lines now. The eighteenth is a receipt that itemizes a soul — subtotal, a quarter for the window, two percent for the dark — and whatever holds the pen has learned to round up."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City news release, kcmo.gov, Dec 11, 2026 — Kansas City Municipal Court to Assess Fee for In-Person Card Payments: beginning January 1, 2027, a card processing fee of $0.25 plus 2% of the total payment amount will be assessed on Municipal Court fines and costs paid in person by credit or debit card; the fee is collected by the Court’s third-party payment vendor and is not retained by the Court; online payment fees and other payment methods remain unchanged; cash, personal check, cashier’s check, or money order incur no processing fee",
    stories: ["Beginning January 1, 2027, a card processing fee of $0.25 plus 2% of the total payment amount will be assessed on payments of Kansas City Municipal Court fines and costs made in person by credit or debit card. The fee is collected by the Court’s third-party payment vendor and is not retained by the Court; it recovers processing costs historically absorbed by the Court. Individuals may still pay online through Missouri Case.net, or in person by cash, personal check, cashier’s check, or money order without a processing fee (City of Kansas City, kcmo.gov, Dec 11, 2026)."],
    fictionalized: "No real defendant, clerk, judge, vendor, or payer is depicted or named, and no real case or payment is recreated. The night clerk, the toll ledger on this route, and the five stops are fictional; only the civic situation — a small new fee at the window where the city’s smallest debts are settled, arriving with the new year — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["endurance", "pathfinder", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Courthouse ironwork on the Oak leg: work the payment drop-box latch and the 11th Street rail by hand, rung logic applied to civic steel — a toll gate is only as honest as the hands that can open it without paying." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Lobby breath read on the Locust leg: a window still staffed breathes warm paper and coffee; a shuttered window breathes cold stone, and the difference tells you which doors a person with a fine can actually walk through tonight." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish on Holmes: defense only, hands visible, voice low, so the last guard on the block sees a neighbor reading the fee schedule and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long payment line — Oak to Holmes, docket after docket, without letting the last entry be checked any faster than the first; small sums deserve the same stamina as summits." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Fee survey the whole route: trace each charge back to the line that assessed it, and log the true rule beside it — a quarter plus two percent, card only, vendor-collected, cash and check free — every time, without exception." },
    raider: { name: "Raider", cityUse: "Ridge pass over 11th plus relic lore: this block has collected the city’s fines for generations, through every courthouse the county has raised here, and the oldest lesson in its stone is that justice priced by the transaction quietly taxes the people least able to prepay it." }
  })
});
var PE18 = {
  oak11th: { lat: 39.1006, lon: -94.578, label: "Oak St & E 11th St" },
  locust11th: { lat: 39.1006, lon: -94.576, label: "Locust St & E 11th St" },
  mcgee11th: { lat: 39.1006, lon: -94.5748, label: "McGee St & E 11th St" },
  cherry11th: { lat: 39.1006, lon: -94.5728, label: "Cherry St & E 11th St" },
  holmes11th: { lat: 39.1006, lon: -94.5708, label: "Holmes St & E 11th St" }
};
var EPISODE_JOB18 = Object.freeze({
  id: "ep018-two-percent",
  name: "EP 18 · THE TWO PERCENT",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "For years the window just took the card: the court quietly absorbed what the card companies charged, and a fine paid was a fine settled. From January 1 that changes — a quarter plus two percent on every in-person card payment, collected by the vendor, not kept by the court, while cash, check, and money order still pass free. Tonight you walk the courthouse block with the night clerk’s docket: Oak to Locust, McGee to Holmes — verifying fictional entries against the rule, logging every charge the margin tries to invent, and assessing none of them yourself.",
  steps: Object.freeze([
    { type: "reach", ...PE18.oak11th, say: "Oak and 11th, the west end of the courthouse block, and the long night begins the way every payment line begins: standing still, in the cold, doing arithmetic you did not choose. Endurance first. The posted notice is plain — January 1, a quarter plus two percent, card payments in person. In the margin of the docket, the same figures are already written in a smaller hand, with a third line underneath that the notice never printed. You log the notice exactly as posted. That is the whole job tonight.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE18.locust11th, say: "Locust and 11th, outside the Violations Bureau at 511 East 11th, the fee survey. Lay the fictional docket entries out in order and trace each charge back to the line that assessed it: card, in person, vendor’s toll — that one is real, and it is small, and it is exactly what the release says. The entries the margin added carry no line at all, just totals that grow between glances. A survey is a record, not a rumor, so you write the true rule beside every mark — and the invented charges stop growing wherever your pen has been.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE18.mcgee11th, say: "McGee and 11th, the drop box, and hands on iron before anything else: latch, hinge, frame — check them the way you check a piton line. The box is where the fee-free road runs: check and money order, dropped in the dark, no quarter, no percent. The iron holds. But tonight the slot is narrower than the posted dimensions, a fraction at a time, as if something inside is learning to skim an envelope’s edge. You log the true width beside the measured one, and the slot remembers its size.", skill: "crag", xp: 35 },
    { type: "reach", ...PE18.cherry11th, say: "Cherry and 11th, the ridge pass along the courthouse rail, and the relic lore comes with the height: this block has taken the city’s smallest debts for generations — fines, fees, costs — from people paying in whatever they had. Every generation re-prices the window. From the rail you can see the one lit office, a figure moving docket to docket, re-inking totals. You log the block as what it is: the place where the city learns, two percent at a time, what its justice costs the people who can least prepay it.", skill: "raider", xp: 35 },
    { type: "reach", ...PE18.holmes11th, say: "Holmes and 11th, the east end of the block, deep in the long docket night and night-patrol stance to the finish: hands visible, voice low, defense only. Every entry checked as carefully at the end as at the start, because the last fine on a docket belongs to a person exactly as much as the first. You call the route in: rule verified, invented charges struck from the record, the fee-free roads logged open. In the margin, the eighteenth line presents its receipt — subtotal one soul, a quarter for the window, two percent for the dark, total due on signature. You close the docket on it, unsigned. A toll the payer never agreed to is not a fee. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE19 = Object.freeze({
  id: "ep019-twenty-sixth-name",
  episode: 19,
  title: "THE TWENTY-SIXTH NAME",
  darknessLevel: 19,
  darkness: Object.freeze({
    nightShare: 0.9997,
    weather: "Christmas night, the city gone quiet after the holiday, resolved encampment ground lying empty and frost-hard from Forest Avenue to the West Bottoms, and a wind off the river finding every gap in every fence the day left standing",
    stakes: "Walk the Housing Gateway route honestly on Christmas night: log that twenty-five people have real homes tonight and three sites stand resolved — no more, no less — verify each fictional key on the route against a name and a door, and finish before the margin adds a twenty-sixth name that belongs to no one, so it can collect on a home that was never given.",
    paranormal: "Ledger pressure: nineteen lines now. The nineteenth is a housing list with twenty-five true names — and a twenty-sixth line that writes itself in whenever no one is looking, addressed to a door that opens onto the dark between floors."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City news release, kcmo.gov, Dec 4, 2026 — Kansas City Housing Gateway Announces 25 People Have Moved into Housing: the public-private partnership has connected an initial 25 people to housing and resolved three encampments in downtown/central Kansas City since outreach began in August 2026; Phase 1 goal is 600 people connected to housing (200 directly from the streets, 400 through shelters); people housed directly from the streets receive 12 months of rent coverage and case management; supported by $4 million from the City and approximately $11 million in private fundraising commitments (also KCTV5, Dec 5, 2026)",
    stories: ["Kansas City Housing Gateway announced on December 4, 2026 that an initial 25 people had moved into housing and three encampments — including a site near 22nd and Forest streets, a Beardsley Road site, and Mulkey Square — had been resolved. The program uses a Housing First model, pays the first year of rent for people housed directly from the streets, and aims to connect 600 people to housing in Phase 1 (City of Kansas City, kcmo.gov, Dec 4, 2026; KCTV5, Dec 5, 2026)."],
    fictionalized: "No real resident, outreach worker, case manager, or housed person is depicted or named, and no real placement is recreated. The key-keeper, the phantom twenty-sixth entry, and the five stops are fictional; only the civic situation — a young program that has housed its first twenty-five people against a goal of six hundred, on the coldest week of the year — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "raider", "endurance"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Gate and fence ironwork on the Forest leg: work the resolved site’s chain and latch by hand and log what is sealed against return and what is left open for outreach — a resolved site is a promise kept in steel, not just in a report." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Doorway breath read on the Jefferson leg: a lived-in home breathes warm air, cooking, and lamplight at its seams; a unit the margin has hollowed breathes river cold, and the difference tells you which doors on the route are truly occupied tonight." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish in the Bottoms: defense only, hands visible, voice low, so anyone still out on this route sees a neighbor carrying keys and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long westward walk — Forest to the Bottoms, key after key, at the pace trust is actually built: no name checked faster because the night is cold, no door skipped because the list is long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Key survey the whole route: trace each key back to a name and each name back to a door, and log the true count beside it — twenty-five housed, three sites resolved, six hundred the goal — every time, without rounding a person into a number or a number into a person." },
    raider: { name: "Raider", cityUse: "Ridge pass over Mulkey Square plus relic lore: this west-side ground has sheltered travelers since the river trade, through every camp and settlement the city has raised and cleared here, and the oldest lesson in its stone is that a city is counted by who gets to come in out of the weather." }
  })
});
var PE19 = {
  forest22nd: { lat: 39.0875, lon: -94.559, label: "Forest Ave & E 22nd St" },
  beardsley12th: { lat: 39.1005, lon: -94.5965, label: "Beardsley Rd & W 12th St" },
  summit13th: { lat: 39.0988, lon: -94.6015, label: "Summit St & W 13th St · Mulkey Square" },
  jefferson16th: { lat: 39.0925, lon: -94.6025, label: "Jefferson St & W 16th St" },
  hickory9th: { lat: 39.1075, lon: -94.602, label: "Hickory St & W 9th St" }
};
var EPISODE_JOB19 = Object.freeze({
  id: "ep019-twenty-sixth-name",
  name: "EP 19 · THE TWENTY-SIXTH NAME",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Twenty-five people sleep indoors tonight who were sleeping outside in August. Three encampments stand resolved. Against a goal of six hundred, that is a beginning — and beginnings are exactly what the margin likes to edit. Tonight you walk the route west with the key-keeper’s ring: Forest and 22nd, Beardsley Road, Mulkey Square, Jefferson, and down into the Bottoms — verifying fictional keys against names and doors, logging the true count, and keeping a twenty-sixth name off a list it was never given a home to match.",
  steps: Object.freeze([
    { type: "reach", ...PE19.forest22nd, say: "Forest and 22nd, the first resolved site, and the survey begins the way every honest count begins: one name, one key, one door. Five people were listed from this ground in the late summer; tonight the ground is empty and frost-hard, and the fence iron is cold in your hands. You work the chain and latch the way you check a piton line and log the site as what it is — resolved, not erased. In the key-keeper’s book the first five entries sit clean. Below them, faint as breath on glass, a sixth line is already trying to form. You log the true count beside it. Five, from here. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE19.beardsley12th, say: "Beardsley Road and 12th, the second site, twelve people listed off this slope in the fall, and the long walk is already teaching its pace: outreach took weeks of returning before anyone here believed a key was real. Endurance is not speed. You check each fictional key on the ring against its name and walk the slope once, slowly, the way the teams walked it — because a count you rush is a count the margin can rush past you. At the bottom of the page, the forming line has followed you west. It has a key number now. It still has no door.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE19.summit13th, say: "Summit and 13th, Mulkey Square, eight people listed from this ground, and the ridge pass along the square’s edge brings the relic lore with the height: this west-side ground has sheltered travelers since the river trade, camp after camp, settlement after settlement, and the city has cleared it and filled it again for two hundred years. From above you can see the route whole — three dark, empty sites behind you, and across the city twenty-five lit windows the list can point to. The phantom line wants the opposite arithmetic: a name with a window that lights nothing. You log the square as what it is tonight. Empty ground. Full houses elsewhere.", skill: "raider", xp: 35 },
    { type: "reach", ...PE19.jefferson16th, say: "Jefferson and 16th, the doorway-breath leg, and you read the route’s homes the way you read a thermal: a lived-in unit breathes warm at its seams — cooking, lamplight, a life being lived at ordinary volume. Door by fictional door, the warmth is there. Then one doorway on the route breathes river cold through a lit window, and behind its glass the furniture is drawn, not placed — a home rendered for a photograph, occupied by no one. That is the twenty-sixth name’s address. You log the true temperature beside the listed one, and the drawn room folds flat, like the paper it was.", skill: "aero", xp: 35 },
    { type: "reach", ...PE19.hickory9th, say: "Hickory and 9th, down in the Bottoms, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every key checked as carefully at the end as at the start, because the twenty-fifth name on a list belongs to a person exactly as much as the first. You call the route in: twenty-five housed, three sites resolved, six hundred the goal, the phantom entry struck from the record. In the margin, the nineteenth line presents its lease — one name, no door, twelve months of a home that was never given, signature line open. You close the book on it, unsigned. A home counted is a person housed, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE20 = Object.freeze({
  id: "ep020-thirty-sixth-grower",
  episode: 20,
  title: "THE THIRTY-SIXTH GROWER",
  darknessLevel: 20,
  darkness: Object.freeze({
    nightShare: 0.9998,
    weather: "Christmas night deepening, frost sealing every garden bed from Ivanhoe to the West Bottoms, hoop houses ticking as they cool, and a thin wind moving through bare trellis wire like fingers counting strings",
    stakes: "Walk the PLANT route honestly on Christmas night: log that thirty-five fictional growers hold real grants and real ground — no more, no less — verify each plot on the route against a row and a table it feeds, and finish before the margin plants a thirty-sixth grower that grows nothing, so it can harvest a neighborhood that was never fed.",
    paranormal: "Ledger pressure: twenty lines now. The twentieth is a planting list with thirty-five true growers — and a thirty-sixth row that seeds itself overnight, in soil that has never been turned, bearing fruit photographed from other gardens."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City news release, kcmo.gov, Dec 2, 2026 — Kansas City Awards $250K to Local Growers: more than $250,000 awarded through the PLANT Microgrant Program (Neighborhood Services Department) to 35 community organizations to expand access to fresh, healthy food and strengthen the local food system (also KCTV5, Dec 2, 2026)",
    stories: ["Kansas City awarded more than $250,000 on December 2, 2026 through the Promoting Local Agriculture and Neighborhood Transformation (PLANT) Microgrant Program to 35 community organizations — gardens, farms, orchards and food networks rooted in Kansas City neighborhoods — to address food insecurity by investing directly in growers (City of Kansas City, kcmo.gov, Dec 2, 2026; KCTV5, Dec 2, 2026)."],
    fictionalized: "No real grower, organization, farmer, or grant recipient is depicted or named, and no real grant is recreated. The seed-keeper, the phantom thirty-sixth plot, and the five stops are fictional; only the civic situation — thirty-five small growers sharing a quarter-million dollars against citywide food insecurity, in the dead of winter — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "crag", "raider"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Cold-frame and trellis work on the Ivanhoe leg: hands on hoop-house ribs, latch wire and frozen latch iron, logging what is built to hold through winter and what is only drawn to look built." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Soil-warmth read on the Antioch leg: living ground under mulch and cover breathes a degree warmer than the air; a plot the margin has hollowed reads stone cold straight through, and the difference tells you which rows are real." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish in the Bottoms: defense only, hands visible, voice low, so anyone still out among the market stalls sees a neighbor carrying a seed book and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The long cross-city walk — Ivanhoe to the Northland and back down to the Bottoms, plot after plot, at winter pace: no row checked faster because the night is cold, no bed skipped because the list is long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Grant survey the whole route: trace each fictional grant back to a plot and each plot forward to a table it feeds, and log the true count beside it — thirty-five growers, a quarter-million shared, every row accounted — without rounding a garden into a headline." },
    raider: { name: "Raider", cityUse: "Ridge pass over the Troost leg plus relic lore: this corridor has fed Kansas City through victory gardens, church plots and vacant-lot farms for a century, and the oldest lesson in its soil is that a neighborhood that can feed itself is harder to erase." }
  })
});
var PE20 = {
  linwoodIvanhoe: { lat: 39.0668, lon: -94.5625, label: "Linwood Blvd & Ivanhoe Blvd" },
  troost33rd: { lat: 39.0628, lon: -94.5718, label: "Troost Ave & E 33rd St" },
  antiochVivion: { lat: 39.1725, lon: -94.5445, label: "NE Antioch Rd & NE Vivion Rd" },
  gillham36th: { lat: 39.0565, lon: -94.5785, label: "Gillham Rd & E 36th St" },
  belleview17th: { lat: 39.0915, lon: -94.6045, label: "Belleview Ave & W 17th St" }
};
var EPISODE_JOB20 = Object.freeze({
  id: "ep020-thirty-sixth-grower",
  name: "EP 20 · THE THIRTY-SIXTH GROWER",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Thirty-five growers share a quarter-million dollars and a winter. That is not a fortune — it is seed, soil, wire and time, spread thin across a whole city — and thin spreads are exactly what the margin likes to thicken with a lie. Tonight you walk the planting route with the seed-keeper’s book: Ivanhoe, Troost, up to Antioch, Gillham, and down into the Bottoms — verifying fictional plots against rows and tables, logging the true count, and keeping a thirty-sixth grower off a list it never planted a seed to join.",
  steps: Object.freeze([
    { type: "reach", ...PE20.linwoodIvanhoe, say: "Linwood and Ivanhoe, the learning-farm ground, and the survey begins the way every honest planting begins: one plot, one row, one table it feeds. Under the hoop houses the winter greens are tucked under cover, alive and waiting, and your hands find the ribs and latch wire solid — iron that will still be holding in March. You log the plot as what it is: small, real, and accounted for. In the seed-keeper’s book the first entries sit clean. Below them, faint as frost fern on glass, a new row is already trying to seed itself. You log the true count beside it. Thirty-five, citywide. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE20.troost33rd, say: "Troost and 33rd, and the ridge pass along the corridor brings the relic lore with the height: victory gardens in two wars, church plots, vacant lots turned by hand — this avenue has been feeding itself, on purpose, for a hundred years. From above you can see the pattern the grants are buying: not one big farm, but a net of small ones, so no single failure starves a block. The phantom row wants the opposite arithmetic: one grower, no ground, harvesting credit for all of it. You log the corridor as what it is tonight. Many hands. Real soil.", skill: "raider", xp: 35 },
    { type: "reach", ...PE20.antiochVivion, say: "Antioch and Vivion, the north leg, and you read the beds the way you read a thermal: living ground under mulch breathes a degree warm against the night; compost works even in December, and the covered rows hold that warmth like a held breath. Bed by fictional bed, the warmth is there. Then one listed plot reads stone cold straight through — no mulch, no cover, no turned earth under the frost, only a sign, freshly painted, in ground that has never been dug. That is the thirty-sixth grower’s field. You log the true temperature beside the listed one, and the painted sign fades to bare board.", skill: "aero", xp: 35 },
    { type: "reach", ...PE20.gillham36th, say: "Gillham and 36th, the market-garden leg, cold frames in a row like low glass houses, and the ironcraft check is hands-on: latches, hinges, trellis wire, every frame that claims to shelter a crop. Real frames are scarred, patched, and true. One frame on the route is perfect — and hollow, its glass clean because nothing has ever grown under it, its soil a flat drawing of soil. You work its latch and it opens onto the dark between the rows, where the margin keeps its unplanted acres. You log it as what it is, and the drawn soil tears like the paper it was.", skill: "crag", xp: 35 },
    { type: "reach", ...PE20.belleview17th, say: "Belleview and 17th, down in the Bottoms at the public-market edge, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every plot checked as carefully at the end as at the start, because the thirty-fifth grower on a list matters exactly as much as the first. You call the route in: thirty-five growers, a quarter-million shared, three dozen tables fed by name, the phantom entry struck from the record. In the margin, the twentieth line presents its harvest — baskets of fruit photographed from other gardens, a yield grown nowhere, signature line open. You close the book on it, unsigned. A garden counted is a neighborhood fed, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE21 = Object.freeze({
  id: "ep021-twenty-sixth-day",
  episode: 21,
  title: "THE TWENTY-SIXTH DAY",
  darknessLevel: 21,
  darkness: Object.freeze({
    nightShare: 0.9999,
    weather: "Christmas night into a day the calendar almost lost, frost on every cart lid from Holmes to Blue Ridge, and a wind that keeps trying to turn the page back to the 25th",
    stakes: "Walk the shifted Friday route honestly: log that Dec 25 had no collection by design, that Dec 26 is a real working day, and finish the route before the margin erases the 26th entirely — leaving a week of Friday streets uncollected and unmissed.",
    paranormal: "Ledger pressure: twenty-one lines now. The twenty-first is a calendar page with only thirty days in December, the 26th razored out so cleanly that even the people who set their carts out cannot remember why they did it."
  }),
  newsHook: Object.freeze({
    source: "City of Kansas City, kcmo.gov, Dec 2026 — Christmas Day, Dec 25, 2026: no trash & recycling collection; Friday routes collected Saturday, Dec 26, 2026 (city calendar / Leaf & Brush page)",
    stories: ["Kansas City published that there would be no regular trash or recycling collection on Friday, December 25, 2026 for Christmas Day, with Friday routes instead collected on Saturday, December 26, 2026, and extra leaf & brush drop-off days following Dec 28-30 (City of Kansas City, kcmo.gov, Dec 2026)."],
    fictionalized: "No real resident, driver, or route is depicted or named, and no real collection is recreated. The route-keeper, the stolen calendar day, and the five stops are fictional; only the civic situation — a whole city shifting one day of work by one day, on a holiday weekend — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "endurance", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Cart-and-truck iron check on the Holmes leg: lids, hinges and lift arms in the cold, logging what will hold a full holiday load and what is only painted to look ready." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Curb-warmth read on the Wornall leg: a street that set its carts out breathes household warmth at the curb line; a street the margin has erased reads cold and empty, and the difference tells you which blocks still remember the 26th." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish on Blue Ridge: defense only, hands visible, voice low, so anyone still awake sees a neighbor carrying a route book and never a threat." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full Saturday route at holiday pace: five legs, a week of Friday weight in every cart, no block checked faster because the day was almost stolen, no street skipped because the list is long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Route survey the whole shift: trace each Friday street forward one day to its Saturday collection, and log the true calendar beside the cut one — thirty-one days in December, the 26th a working day — without rounding a route into a rumor." },
    raider: { name: "Raider", cityUse: "Ridge pass over the Prospect leg plus relic lore: Kansas City has moved its work around holidays, floods and snow for a century, and the oldest lesson on this corridor is that a city is the days it refuses to drop." }
  })
});
var PE21 = {
  holmes75th: { lat: 39.0342, lon: -94.5762, label: "Holmes Rd & E 75th St" },
  wornall85th: { lat: 38.9898, lon: -94.5968, label: "Wornall Rd & W 85th St" },
  prospect85th: { lat: 38.9845, lon: -94.5552, label: "Prospect Ave & E 85th St" },
  troost75th: { lat: 39.034, lon: -94.5715, label: "Troost Ave & E 75th St" },
  blueRidge87th: { lat: 38.9768, lon: -94.4885, label: "Blue Ridge Blvd & E 87th St" }
};
var EPISODE_JOB21 = Object.freeze({
  id: "ep021-twenty-sixth-day",
  name: "EP 21 · THE TWENTY-SIXTH DAY",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "Christmas Day, no trucks run — that is the plan, written plain. Friday’s streets roll to Saturday the 26th, and the whole city holds one extra day of living in its carts. Thin plans are what the margin likes to cut. Tonight you walk the shifted route with the route-keeper’s book: Holmes, Wornall, Prospect, Troost, and out to Blue Ridge — verifying each Friday street against its Saturday collection, logging the true calendar, and keeping the 26th on the page it was printed on.",
  steps: Object.freeze([
    { type: "reach", ...PE21.holmes75th, say: "Holmes and 75th, and the survey begins the way every honest route begins: one street, one cart, one day accounted for. The lids are frosted shut, the hinges true, the holiday weight real inside them. You log the street as what it is: a Friday street, waiting for Saturday, by design. In the route-keeper’s book the first entries sit clean. Below them, faint as a razor line, a date is already trying to unprint itself. You log the true calendar beside it. Thirty-one days in December. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE21.wornall85th, say: "Wornall and 85th, and you read the curb the way you read a thermal: where families set carts out, household warmth ghosts along the curb line, bins breathing with a week of living. Block by fictional block, the warmth is there. Then one listed street reads stone cold — no carts, no tracks in the frost, doors dark, as if its people had agreed all at once to forget a day they were promised. That is the margin’s erased block. You log the true warmth beside the listed cold, and down the street, one by one, the cart lids lift as if set out again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE21.prospect85th, say: "Prospect and 85th, and the ridge pass along the corridor brings the relic lore with the height: this avenue has carried shifted work through snow years, flood years and holiday weeks for a hundred years, and it has never once agreed to drop a day to make the carrying easier. From above you can see the pattern the shift is buying: not a skipped week, but a moved one, so no single street bears the holiday alone. The phantom calendar wants the opposite arithmetic: one day, no trucks, a week of streets unmissed. You log the corridor as what it is tonight. Moved, not lost.", skill: "raider", xp: 35 },
    { type: "reach", ...PE21.troost75th, say: "Troost and 75th, the long middle of the route, and the endurance check is simply the walking: cart after cart, block after block, at the pace the work actually takes. Real carts are heavy with a real week. One cart on the route is perfect — and weightless, its lid clean because nothing has ever been lived into it, its inside a flat drawing of refuse. You lift it and it opens onto the dark between the days, where the margin keeps its uncollected weeks. You log it as what it is, and the drawn refuse tears like the paper it was.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE21.blueRidge87th, say: "Blue Ridge and 87th, the end of the shifted route, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every street checked as carefully at the end as at the start, because the last Friday street on a list matters exactly as much as the first. You call the route in: thirty-one days, the 26th restored, Friday’s streets collected on Saturday as promised, no block erased. In the margin, the twenty-first line presents its calendar — thirty neat days, the cut so clean it looks like mercy, signature line open. You close the book on it, unsigned. A day counted is a promise kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE22 = Object.freeze({
  id: "ep022-twenty-fifth-degree",
  episode: 22,
  title: "THE TWENTY-FIFTH DEGREE",
  darknessLevel: 22,
  darkness: Object.freeze({
    nightShare: 0.99995,
    weather: "A night balanced on one degree, wind working down Minnesota Avenue corner by corner, and every thermometer in the corridor reading a slightly different winter",
    stakes: "Walk the Minnesota corridor honestly: log that the shelter opens at 25 degrees or below, that the call is made fresh at 8 a.m. every day, and reach the Reardon door before the margin steals the twenty-fifth degree — leaving a whole corridor of nights that never quite qualify for warmth.",
    paranormal: "Ledger pressure: twenty-two lines now. The twenty-second is a thermometer with its lowest mark filed off, so the cold can fall forever and never once reach the number that opens a door."
  }),
  newsHook: Object.freeze({
    source: "KCTV5, Dec 15, 2026 — local municipalities activate cold weather plans; KCK moved its cold-weather overnight shelter to the Jack Reardon Center, 510 Minnesota Avenue, available when the temperature is 25 degrees or below, determination made each day at 8 a.m. (Wyandotte County / KCK via KCTV5)",
    stories: ["Kansas City, Kansas officials partnered with Wyandot Behavioral Health Network to operate a temporary cold-weather overnight shelter at the Jack Reardon Center, 510 Minnesota Avenue, moved there this year; the shelter is available when the temperature is 25 degrees or below, and whether it opens each evening is determined that morning at 8 a.m. (KCTV5, Dec 15, 2026)."],
    fictionalized: "No real guest, worker, or night is depicted or named, and no real shelter night is recreated. The door-keeper, the stolen degree, and the five stops are fictional; only the civic situation — a city drawing one honest line at 25 degrees and re-deciding it every morning — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["aero", "pathfinder", "endurance"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Door-and-cot iron check on the 5th Street leg: hinges, latches and cot frames in the cold, logging what will hold a full house on a qualifying night and what is only painted to look ready." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Doorway-warmth read down the corridor: a door that opened tonight breathes heat at the threshold; a door the margin has closed reads cold stone, and the difference tells you which blocks still remember the rule." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish outside the Reardon door: defense only, hands visible, voice low, so anyone arriving late sees a neighbor holding a logbook and never a guard." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full corridor at threshold pace: five legs against a falling thermometer, no corner checked faster because the night is cold, no block skipped because the wind is up." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Threshold survey the whole walk: trace the rule as written — 25 degrees or below, decided at 8 a.m., every day anew — and log the true number beside the filed-off one, without rounding a degree into a rumor." },
    raider: { name: "Raider", cityUse: "Ridge pass over the Armstrong leg plus relic lore: this avenue has carried river workers, streetcar crowds and winter lines for a century, and its oldest lesson is that a threshold only means something if somebody stands at it." }
  })
});
var PE22 = {
  minnesota5th: { lat: 39.1145, lon: -94.6255, label: "Minnesota Ave & N 5th St" },
  minnesota7th: { lat: 39.1145, lon: -94.6295, label: "Minnesota Ave & N 7th St" },
  armstrong5th: { lat: 39.118, lon: -94.6255, label: "Armstrong Ave & N 5th St" },
  minnesota10th: { lat: 39.1145, lon: -94.6355, label: "Minnesota Ave & N 10th St" },
  minnesota6thReardon: { lat: 39.1145, lon: -94.6275, label: "Minnesota Ave & N 6th St · Jack Reardon Center" }
};
var EPISODE_JOB22 = Object.freeze({
  id: "ep022-twenty-fifth-degree",
  name: "EP 22 · THE TWENTY-FIFTH DEGREE",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The rule is written plain, and it is re-decided every morning: at 25 degrees or below, the Reardon door opens for the night. One honest degree is the whole distance between a corridor outside and a room inside. Thin rules are what the margin likes to file down. Tonight you walk Minnesota Avenue with the door-keeper’s log: 5th, 7th, Armstrong, 10th, and back to the door itself — verifying the threshold at every corner, logging the true temperature, and keeping the twenty-fifth degree on the scale it was printed on.",
  steps: Object.freeze([
    { type: "reach", ...PE22.minnesota5th, say: "Minnesota and 5th, and the survey begins the way every honest threshold begins: one corner, one reading, one number accounted for. The door iron is cold, the hinges true, the cot frames stacked for a house that may or may not fill by morning. You log the corner as what it is: the first mark on a scale that runs down to 25 and stops there, by design. In the door-keeper’s log the first entries sit clean. Below them, faint as a file line, the lowest mark is already trying to unprint itself. You log the true scale beside it. Twenty-five degrees opens the door. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE22.minnesota7th, say: "Minnesota and 7th, and you read the doorways the way you read a thermal: where a door opened tonight, warmth ghosts along the threshold, breath and lamplight in the stone. Block by fictional block, the warmth is there. Then one listed doorway reads stone cold — no heat, no tracks in the frost, glass dark, as if its keeper had agreed all at once to forget a rule they were promised. That is the margin’s closed door. You log the true warmth beside the listed cold, and down the block, one by one, the doorways breathe again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE22.armstrong5th, say: "Armstrong and 5th, and the ridge pass along the avenue brings the relic lore with the height: this corridor has carried river hands, streetcar crowds and winter bread lines for a hundred years, and it has never once agreed to move its line to make the carrying easier. From above you can see the pattern the threshold is buying: not warmth for a season, but a decision remade every single morning, so no single night bears the winter alone. The phantom scale wants the opposite arithmetic: a lowest mark filed away, a cold that never qualifies, a door that never has to open. You log the avenue as what it is tonight. Decided daily, not dropped.", skill: "raider", xp: 35 },
    { type: "reach", ...PE22.minnesota10th, say: "Minnesota and 10th, the far end of the corridor, and the endurance check is simply the walking: corner after corner against a falling thermometer, at the pace the work actually takes. Real cold is heavy and it gets into the seams of everything. One thermometer on the route is perfect — and bottomless, its mercury sliding past every mark ever printed on it, its glass opening onto the dark below the scale, where the margin keeps its unnumbered winters. You log it as what it is, and the false glass frosts over like the paper it was.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE22.minnesota6thReardon, say: "The Reardon door, the end of the corridor, deep in the long count and night-patrol stance to the finish: hands visible, voice low, defense only. Every corner checked as carefully at the end as at the start, because the last degree on a scale matters exactly as much as the first. You call the walk in: the scale restored, 25 the mark, the 8 a.m. decision standing, the door opening on every night that earns it. In the margin, the twenty-second line presents its thermometer — the lowest mark filed smooth, the cold falling forever, signature line open. You close the log on it, unsigned. A degree counted is a door kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE23 = Object.freeze({
  id: "ep023-the-last-lights",
  episode: 23,
  title: "THE LAST LIGHTS",
  darknessLevel: 23,
  darkness: Object.freeze({
    nightShare: 0.99996,
    weather: "Christmas night over Longview Lake, wind off the water, and a whole drive-through of lights burning against a dark that keeps trying to count them out one by one",
    stakes: "Walk the Longview loop honestly: log that the lights run 5:30 to 11 p.m. on Christmas night and nightly through Dec 31, free to every car, and reach the exit gate before the margin steals the last lit mile — leaving a lake road where families drive through darkness that was supposed to be decorated.",
    paranormal: "Ledger pressure: twenty-three lines now. The twenty-third is a string of lights with every bulb unscrewed in the writing, so the road can be driven forever and never once be lit."
  }),
  newsHook: Object.freeze({
    source: "Jackson County Parks + Rec Christmas in the Park at Longview Lake, open Christmas night Dec 25, 2026 5:30–11 p.m., nightly through Dec 31, free drive-through with donations at exit (via The KC Scene, Dec 25, 2026; AVIA AREE, Dec 25, 2026); Plaza Lights nightly 5 p.m.–3 a.m. through mid-January (Visit KC)",
    stories: ["Christmas in the Park at Longview Lake is open nightly, Christmas included, through Dec. 31: Christmas night 5:30 to 11 p.m., free drive-through beginning at the Frank White Jr. Softball Complex and winding through the campground, donations accepted at the exit (Jackson County via The KC Scene / AVIA AREE, Dec 25, 2026)."],
    fictionalized: "No real visitor, worker, or night is depicted or named, and no real drive-through night is recreated. The light-keeper, the unlit mile, and the five stops are fictional; only the civic situation — a county keeping a free lit road open on the darkest nights of the year — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "aero", "crag"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Frame-and-cable check on the Grandview leg: display iron, cable runs and anchor stakes in the cold, logging what will hold through Dec 31 and what is only painted to look lit." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Display-warmth read down the loop: a lit display breathes heat and color at the roadside; a display the margin has darkened reads cold wire, and the difference tells you which stretches still remember the season." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the finish by the exit gate: defense only, hands visible, voice low, so any car arriving late sees a neighbor holding a logbook and never a guard." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The full lake loop at route pace: five legs against the wind off the water, no display checked faster because the night is cold, no corner skipped because the line of cars is long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Route survey the whole walk: trace the hours as posted — 5:30 to 11 p.m., nightly through Dec 31, free — and log the true route beside the darkened one, without rounding a lit mile into a rumor." },
    raider: { name: "Raider", cityUse: "Ridge pass over the lake road plus relic lore: this county has lit this loop for decades of Decembers, and its oldest lesson is that a light only means something if somebody keeps it burning on the nights nobody would blame them for going home." }
  })
});
var PE23 = {
  longviewGrandview: { lat: 38.9085, lon: -94.4865, label: "Longview Rd & Grandview Rd" },
  longviewBlueRidge: { lat: 38.915, lon: -94.472, label: "Longview Rd & Blue Ridge Blvd" },
  raytownLongview: { lat: 38.925, lon: -94.478, label: "Raytown Rd & Longview Rd" },
  longviewPkwy: { lat: 38.902, lon: -94.492, label: "Longview Pkwy & SW Longview Rd" },
  frankWhite: { lat: 38.91, lon: -94.48, label: "SW Longview Rd & Frank White Jr Softball Complex" }
};
var EPISODE_JOB23 = Object.freeze({
  id: "ep023-the-last-lights",
  name: "EP 23 · THE LAST LIGHTS",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The hours are posted plain, and they hold on the darkest night of the year: 5:30 to 11, Christmas night included, nightly through the 31st, free to every car that comes. A lit road is what the margin likes to unscrew, bulb by written bulb. Tonight you walk the Longview loop with the light-keeper’s log: Grandview, Blue Ridge, Raytown Road, the Parkway, and back to the softball complex gate — verifying the lights at every corner, logging the true route, and keeping the last lights on the road they were strung for.",
  steps: Object.freeze([
    { type: "reach", ...PE23.longviewGrandview, say: "Longview and Grandview, and the survey begins the way every honest route begins: one corner, one display, one mile accounted for. The frame iron is cold, the cable true, the anchors set for a run that lasts through the 31st. You log the corner as what it is: the first mark on a road that runs lit from 5:30 to 11 and stops there, by design. In the light-keeper’s log the first entries sit clean. Below them, faint as a pulled bulb, the first display is already trying to undraw itself. You log the true route beside it. Christmas night, lit. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE23.longviewBlueRidge, say: "Longview and Blue Ridge, and you read the displays the way you read a thermal: where a display burns tonight, warmth and color ghost along the roadside, breath and lamplight in the wire. Stretch by fictional stretch, the warmth is there. Then one listed display reads stone cold — no heat, no color, cable dark, as if its keeper had agreed all at once to forget a season they were promised. That is the margin’s dark display. You log the true warmth beside the listed cold, and down the road, one by one, the displays burn again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE23.raytownLongview, say: "Raytown Road and Longview, and the frame check is hands-on: display iron, cable runs and anchor stakes in the cold, logging what will hold a full run of nights and what is only painted to look ready. Real winter is heavy and it gets into the seams of everything. One frame on the route is perfect — and hollow, its bulbs drawn but never wired, its sockets opening onto the dark behind the display, where the margin keeps its unlit Decembers. You log it as what it is, and the false frame frosts over like the paper it was.", skill: "crag", xp: 35 },
    { type: "reach", ...PE23.longviewPkwy, say: "The Parkway and Longview, the far end of the loop, and the ridge pass brings the relic lore with the height: this road has carried holiday cars, county crews and winter lines of headlights for decades of Decembers, and it has never once agreed to shorten its lit miles to make the carrying easier. From above you can see the pattern the lights are buying: not brightness for a season, but a free road remade every single night, so no single family drives the dark alone. The phantom string wants the opposite arithmetic: every bulb unscrewed in the writing, a road driven forever and never lit. You log the loop as what it is tonight. Lit nightly, not dropped.", skill: "raider", xp: 35 },
    { type: "reach", ...PE23.frankWhite, say: "The Frank White gate, the start that is also the finish, deep in the long count and night-patrol stance to the end: hands visible, voice low, defense only. Every display checked as carefully at the end as at the start, because the last bulb on a string matters exactly as much as the first. You call the walk in: the route restored, 5:30 to 11 the hours, the 31st the last night, the road lit on every night that earns it. In the margin, the twenty-third line presents its string — every bulb unscrewed in the writing, the dark falling forever, signature line open. You close the log on it, unsigned. A light counted is a road kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE24 = Object.freeze({
  id: "ep024-the-saturday-run",
  episode: 24,
  title: "THE SATURDAY RUN",
  darknessLevel: 24,
  darkness: Object.freeze({
    nightShare: 0.99997,
    weather: "The morning after Christmas on the 63rd Street corridor, pre-dawn dark, carts lined in the cold, and a whole city route that only exists because yesterday did not",
    stakes: "Walk the Saturday makeup run honestly: log that Friday routes collect Saturday Dec 26, carts out by 7 a.m., extra bags tagged or left, and reach the last corner before the margin rewrites the week so the run was never owed at all — leaving a corridor of full carts standing in the dark past a day that already passed.",
    paranormal: "Ledger pressure: twenty-four lines now. The twenty-fourth is a calendar page with Saturday torn out, so a debt of work can be owed forever and never come due."
  }),
  newsHook: Object.freeze({
    source: "Kansas City, Mo. — no trash & recycling collection Christmas Day Fri Dec 25, 2026; Friday collection delayed one day to Saturday Dec 26, 2026 (kcmo.gov Trash page and holiday notices, Dec 2026); Unified Government of Wyandotte County/KCK press release Dec 21, 2026 — Friday collection moves to Saturday Dec 26, carts at curb by normal collection time; KCMO post-Christmas no-tag amnesty ended with wheeled carts, extra bags require prepaid tags (Charleston Harbor HOA notice citing KCMO rules, Dec 2026)",
    stories: ["Christmas Day 2026 fell on a Friday: Kansas City collected nothing that day, Friday routes run Saturday Dec 26 instead, and households across the metro were told to have carts at the curb by 7 a.m. for the makeup run. In KCMO the old post-Christmas no-tag amnesty week is gone — beyond the closed cart, extra bags need a prepaid tag or they stay at the curb."],
    fictionalized: "No real resident, driver, or route is depicted or named, and no real collection day is recreated. The route-walker, the unrun Saturday, and the five stops are fictional; only the civic situation — a city owing its Friday neighborhoods a Saturday — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["endurance", "pathfinder", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Cart-and-iron check on the Swope leg: lids closed, wheels true, loads under the limit, logging what a week of Christmas does to a cart and a curb in the cold." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Warmth read down the corridor: a house that held people yesterday breathes heat at its windows; a cart the margin has claimed sits cold and unclaimed, and the difference tells you which stops were really lived in." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the last corner before dawn: defense only, hands visible, voice low, so the first driver on the run meets a neighbor holding a logbook and never a guard." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The whole shifted route at route pace: five legs of an extra day nobody planned, no corner checked faster because the morning is cold, no street skipped because the week is already long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Week survey the whole walk: trace the shift as posted — Friday becomes Saturday, carts by 7 a.m. — and log the true run beside the torn-out one, without rounding a makeup day into a rumor." },
    raider: { name: "Raider", cityUse: "Overlook pass above 63rd plus relic lore: this corridor has carried streetcars, shoppers and Saturday crowds for generations, and its oldest lesson is that a city is mostly the promises it keeps on the days that are not on the calendar." }
  })
});
var PE24 = {
  swope63: { lat: 39.0115, lon: -94.5365, label: "Swope Pkwy & E 63rd St" },
  prospect63: { lat: 39.0118, lon: -94.5548, label: "Prospect Ave & E 63rd St" },
  troost63: { lat: 39.012, lon: -94.576, label: "Troost Ave & E 63rd St" },
  holmes63: { lat: 39.0122, lon: -94.5835, label: "Holmes Rd & E 63rd St" },
  brooksideMeyer: { lat: 39.0075, lon: -94.5895, label: "Brookside Blvd & E Meyer Blvd" }
};
var EPISODE_JOB24 = Object.freeze({
  id: "ep024-the-saturday-run",
  name: "EP 24 · THE SATURDAY RUN",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The week is posted plain, and it does not line up the way weeks usually do: nothing collected on Christmas Day, Friday’s routes run Saturday instead, carts at the curb by seven. A day that is owed but not printed is what the margin likes to tear out. Tonight you walk the makeup run down 63rd with the route-walker’s log: Swope, Prospect, Troost, Holmes, and out to Brookside and Meyer — verifying the carts at every corner, logging the true week, and keeping Saturday on the calendar it was promised to.",
  steps: Object.freeze([
    { type: "reach", ...PE24.swope63, say: "Swope and 63rd, before dawn, and the survey begins the way every honest week begins: one corner, one line of carts, one day accounted for. The lids are closed, the wheels set true against the curb, the loads heavy with a holiday. You log the corner as what it is: the first mark on a run that exists because Friday did not. In the route-walker’s log the first entries sit clean. Below them, faint as a torn page edge, Saturday is already trying to come out of the calendar. You log the true week beside it. Friday’s route, run Saturday. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE24.prospect63, say: "Prospect and 63rd, and you read the street the way you read a thermal: where a house held people yesterday, warmth ghosts at the windows and the cart at its curb is claimed, lived with, real. Cart by fictional cart, the warmth is there. Then one stretch reads stone cold — carts out, lids shut, and not one breath of heat behind them, as if the whole block had agreed all at once to forget a Christmas it was promised. That is the margin’s unrun block. You log the true warmth beside the listed cold, and down the street, one by one, the windows glow again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE24.troost63, say: "Troost and 63rd, the heart of the corridor, and the endurance check is the whole shifted day at route pace: a week of wrapping, cooking and company compressed into carts, and a run that has to be walked at full length because a makeup day forgives nothing. Real weeks are heavy and they get into the seams of everything. One cart on the route is perfect — and untagged, its extra bags drawn beside it with no tag on any of them, bags the posted rules say stay at the curb. You log it as what it is: the amnesty is over, the tag is the rule, and the false bags frost over like the paper they were.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE24.holmes63, say: "Holmes and 63rd, the far end of the run, and the overlook brings the relic lore with the height: this corridor has carried streetcars, Saturday shoppers and generations of people keeping ordinary promises for a very long time, and it has never once agreed to drop a day to make the carrying easier. From above you can see the pattern the run is buying: not a perfect week, but an owed day actually paid, so no single block stands in the dark past a collection that was promised. The phantom calendar wants the opposite arithmetic: Saturday torn out, the debt owed forever and never due. You log the run as what it is this morning. Friday’s work, done Saturday, not dropped.", skill: "raider", xp: 35 },
    { type: "reach", ...PE24.brooksideMeyer, say: "Brookside and Meyer, the last corner, deep in the long count and night-patrol stance to the end: hands visible, voice low, defense only. Every cart checked as carefully at the finish as at the start, because the last stop on a makeup run matters exactly as much as the first. You call the walk in: the week restored, Friday to Saturday the shift, seven the hour, the corridor run on the day it was owed. In the margin, the twenty-fourth line presents its calendar — Saturday torn out, the debt falling forever, signature line open. You close the log on it, unsigned. A day counted is a promise kept, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE25 = Object.freeze({
  id: "ep025-the-open-count",
  episode: 25,
  title: "THE OPEN COUNT",
  darknessLevel: 25,
  darkness: Object.freeze({
    nightShare: 0.99998,
    weather: "Downtown Kansas City the night after Christmas, near-midnight dark over the courthouse grid, damaged doors somewhere behind walls, and a count that no longer matches the doors it claims to describe",
    stakes: "Walk the downtown grid honestly: log that about forty-five doors stood open that should have stayed shut and a housing unit was damaged, verify corner by corner that the true count is restored, and reach the last corner before the margin rewrites the count so the open doors were never opened at all — leaving a city that cannot tell a shut door from an open one.",
    paranormal: "Ledger pressure: twenty-five lines now. The twenty-fifth is a door count with every number left blank, so any door can be opened forever and never be recorded."
  }),
  newsHook: Object.freeze({
    source: "KCTV5 (Dec 25, 2026): an inmate at the Jackson County Detention Center released about 45 others from their cells; a housing unit was damaged",
    stories: ["KCTV5 reported on Dec 25, 2026 that an inmate gained access at the Jackson County Detention Center and released about 45 other inmates from their cells, and that a housing unit was damaged. No names are used here."],
    fictionalized: "No real detainee, officer, or staff member is depicted or named, no real incident is recreated, and no method of opening any door is described. The night auditor, the fictional annex, and the five stops are invented; only the civic situation — a count of doors a city must be able to trust — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["crag", "raider", "blade"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Steel-and-hinge check on the downtown legs: listen to what a sound door sounds like closing, log damage as damage, and never call a bent frame whole." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Warmth read down the grid: a corridor people moved through in a hurry still holds their heat; a corridor nobody entered sits cold, and the difference tells you which doors were really passed." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met on the walk meets a neighbor holding a logbook and never a guard." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The whole grid at audit pace: five legs of a night nobody planned, no corner checked faster because it is cold, no door skipped because the count is long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Count survey the whole walk: trace the count as reported — about forty-five doors, one unit damaged — and log the true count beside the blank one, without rounding a failure into a rumor." },
    raider: { name: "Raider", cityUse: "Overlook pass above 13th plus relic lore: this grid has carried courthouses, jails and city business for generations, and its oldest lesson is that a city is mostly the doors it can account for." }
  })
});
var PE25 = {
  grand13: { lat: 39.0985, lon: -94.581, label: "Grand Blvd & E 13th St" },
  oak14: { lat: 39.097, lon: -94.5785, label: "Oak St & E 14th St" },
  locust12: { lat: 39.0997, lon: -94.5755, label: "Locust St & E 12th St" },
  cherry12: { lat: 39.0997, lon: -94.5728, label: "Cherry St & E 12th St" },
  holmes13: { lat: 39.0985, lon: -94.57, label: "Holmes St & E 13th St" }
};
var EPISODE_JOB25 = Object.freeze({
  id: "ep025-the-open-count",
  name: "EP 25 · THE OPEN COUNT",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The count is reported plain, and it does not add up the way counts are supposed to: about forty-five doors stood open that should have stayed shut, and a housing unit was damaged. A count with its numbers left blank is what the margin likes to keep. Tonight you walk the downtown grid with the night auditor’s log: Grand, Oak, Locust, Cherry, and out to Holmes — verifying the doors at every corner, logging the true count, and keeping the numbers on the page they belong to.",
  steps: Object.freeze([
    { type: "reach", ...PE25.grand13, say: "Grand and 13th, near midnight, and the survey begins the way every honest count begins: one corner, one door, one number accounted for. You listen to a sound door close — steel, hinge, weight — and log what whole sounds like, so damage has something true to be measured against. In the auditor’s log the first entries sit clean. Below them, faint as a pencil line erased, the numbers are already trying to come off the page. You log the true count beside it. About forty-five opened, one unit damaged. That is the whole job tonight.", skill: "crag", xp: 35 },
    { type: "reach", ...PE25.oak14, say: "Oak and 14th, and you read the street the way you read a thermal: where people moved in a hurry, warmth still ghosts along the corridor they used; where nobody passed, the cold sits undisturbed. Block by fictional block, the pattern shows — a route taken, and the rest of the grid untouched. That is the margin’s blank stretch: doors with no heat behind them and no number beside them, as if they had agreed all at once to be uncounted. You log the true warmth beside the listed cold, and down the street the count holds again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE25.locust12, say: "Locust and 12th, the heart of the grid, and the endurance check is the whole night at audit pace: a count this long tempts anyone to round, to skip, to call the last doors like the first. Real counts are heavy and they get into the seams of everything. One stretch on the route is perfect — and unnumbered, its doors drawn clean with no count beside any of them, doors a blank page says were never opened and never shut. You log it as what it is: a door without a number is not a safe door, it is an unrecorded one, and the false blanks frost over like the paper they were.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE25.cherry12, say: "Cherry and 12th, and the overlook brings the relic lore with the height: this grid has carried courthouses, holding rooms and the city’s hardest business for a very long time, and it has never once agreed to stop counting to make the carrying easier. From above you can see the pattern the walk is buying: not a perfect night, but a true count actually kept, so no single door stands unrecorded in the dark. The phantom ledger wants the opposite arithmetic: numbers blank, doors opened forever and never due. You log the count as what it is tonight. Opened, damaged, recorded — not erased.", skill: "raider", xp: 35 },
    { type: "reach", ...PE25.holmes13, say: "Holmes and 13th, the last corner, deep in the long count and night-patrol stance to the end: hands visible, voice low, defense only. Every door checked as carefully at the finish as at the start, because the last door on a count matters exactly as much as the first. You call the walk in: the count restored, forty-five the number, one unit the damage, the grid accounted for on the night it happened. In the margin, the twenty-fifth line presents its door count — every number blank, the opening falling forever, signature line open. You close the log on it, unsigned. A door counted is a city that knows itself, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE26 = Object.freeze({
  id: "ep026-the-leftover-evergreen",
  episode: 26,
  title: "THE LEFTOVER EVERGREEN",
  darknessLevel: 26,
  darkness: Object.freeze({
    nightShare: 0.99999,
    weather: "South Kansas City the evening after Christmas, light failing early, a weak rain-and-snow mix moving in late, and lots full of cut evergreens waiting to be counted before the mix turns every surface to glass",
    stakes: "Walk the south corridor honestly: log every leftover tree turned in for recycling, verify lot by lot that none were left uncounted in the dark, and reach the last corner before the wintry mix lands and the margin rewrites the count so the trees were never brought in at all — leaving a city that cannot tell a recycled tree from a dumped one.",
    paranormal: "Ledger pressure: twenty-six lines now. The twenty-sixth is a tree count with the total left blank, so any tree can be left forever in any lot and never be recorded."
  }),
  newsHook: Object.freeze({
    source: "FOX4/WDAF (Dec 26, 2026): list of where to recycle Christmas trees in the Kansas City area; KCTV5/FOX4 (Dec 26, 2026): low chance for evening wintry mix, otherwise quiet weekend",
    stories: ["FOX4/WDAF published on Dec 26, 2026 a list of places to recycle Christmas trees in the Kansas City area. KCTV5/FOX4 forecast on Dec 26, 2026 a low chance for an evening wintry mix, otherwise a quiet weekend. No names are used here."],
    fictionalized: "No real resident, crew member, or household is depicted or named, and no real drop-off transaction is recreated. The tree warden, the fictional south-lot count, and the five stops are invented; only the civic situation — a city counting what the holiday left behind before weather moves in — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "endurance", "aero"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Timber-and-ground check on the south legs: lift cut trees without tearing frozen ground, stack them square, and never call a dumped tree a recycled one." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Mix read over the corridor: rain that starts warm on the breath and ends cold on the pavement tells you how much walking time is left before every lot goes slick." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met in the dark lots meets a neighbor holding a logbook." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The whole corridor at hauling pace: five legs of lifting and logging, no lot checked faster because the mix is coming, no tree skipped because the count is long." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Count survey the whole walk: trace the count as reported — trees turned in, lot by lot — and log the true count beside the blank one, without rounding a leftover into a rumor." },
    raider: { name: "Raider", cityUse: "Overlook pass above Bannister plus relic lore: this south corridor has carried farms, rail and suburbs for generations, and its oldest lesson is that what a city does with what it cuts down says what it is." }
  })
});
var PE26 = {
  holmesRedBridge: { lat: 38.962, lon: -94.582, label: "Holmes Rd & E Red Bridge Rd" },
  wornall95: { lat: 38.9655, lon: -94.61, label: "Wornall Rd & W 95th St" },
  troostBannister: { lat: 38.9655, lon: -94.573, label: "Troost Ave & E Bannister Rd" },
  blueRidgeBannister: { lat: 38.9655, lon: -94.528, label: "Blue Ridge Blvd & E Bannister Rd" },
  jamesReedBannister: { lat: 38.9655, lon: -94.505, label: "James A Reed Rd & E Bannister Rd" }
};
var EPISODE_JOB26 = Object.freeze({
  id: "ep026-the-leftover-evergreen",
  name: "EP 26 · THE LEFTOVER EVERGREEN",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "The holiday is over and the count is plain: lots across the south corridor are filling with cut evergreens turned in for recycling, and a wintry mix is due before the night is out. A count with its total left blank is what the margin likes to keep. Tonight you walk the corridor with the tree warden’s log: Red Bridge, Wornall, Troost, Blue Ridge, and out to James A. Reed — verifying the trees at every lot, logging the true count, and keeping the numbers on the page they belong to before the mix lands.",
  steps: Object.freeze([
    { type: "reach", ...PE26.holmesRedBridge, say: "Holmes and Red Bridge, early dark, and the survey begins the way every honest count begins: one lot, one tree, one number accounted for. You lift the first evergreen the way timber wants to be lifted — square, steady, no tearing at the frozen ground — and log what a turned-in tree looks like, so a dumped one has something true to be measured against. In the warden’s log the first entries sit clean. Below them, faint as a pencil line erased, the total is already trying to come off the page. You log the true count beside it. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE26.wornall95, say: "Wornall and 95th, and you read the sky the way you read a thermal: the mix starts warm on the breath, rain before it is anything else, and ends cold where it touches pavement. That difference is your clock. Block by fictional block, the pattern shows — lots where trees arrived in family cars and were logged, and one stretch with no warmth behind it and no number beside it, as if its trees had agreed all at once to be uncounted. You log the true warmth beside the listed cold, and down the street the count holds again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE26.troostBannister, say: "Troost and Bannister, the heart of the corridor, and the endurance check is the whole evening at hauling pace: a count this long tempts anyone to round, to skip, to call the last lots like the first. Real counts are heavy and they get into the seams of everything. One stretch on the route is perfect — and unnumbered, its trees stacked clean with no count beside any of them, trees a blank page says were never brought in and never left. You log it as what it is: a tree without a number is not a recycled tree, it is an unrecorded one, and the false blanks frost over like the paper they were.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE26.blueRidgeBannister, say: "Blue Ridge and Bannister, and the overlook brings the relic lore with the height: this corridor has carried farms, rail lines and new suburbs for a very long time, and it has never once agreed to stop counting to make the carrying easier. From above you can see the pattern the walk is buying: not a perfect night, but a true count actually kept, so no single tree stands unrecorded in the dark. The phantom ledger wants the opposite arithmetic: totals blank, trees left forever and never due. You log the count as what it is tonight. Turned in, stacked, recorded — not erased.", skill: "raider", xp: 35 },
    { type: "reach", ...PE26.jamesReedBannister, say: "James A. Reed and Bannister, the last corner, the first flakes mixing into the rain and night-patrol stance to the end: hands visible, voice low, defense only. Every tree checked as carefully at the finish as at the start, because the last tree on a count matters exactly as much as the first. You call the walk in: the count restored, the lots accounted for, the corridor logged on the night the mix came in. In the margin, the twenty-sixth line presents its tree count — every total blank, the leaving falling forever, signature line open. You close the log on it, unsigned. A tree counted is a city that knows what it kept and what it let go, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE27 = Object.freeze({
  id: "ep027-the-closing-window",
  episode: 27,
  title: "THE CLOSING WINDOW",
  darknessLevel: 27,
  darkness: Object.freeze({
    nightShare: 0.999995,
    weather: "East Kansas City into Independence, the last full night before a public comment window closes, cold settling into every low cut of the U.S. 40 corridor, and a road everyone uses and almost no one has spoken for",
    stakes: "Walk the three-mile corridor honestly: verify stop by stop that public comments about the road were actually filed before the 4 p.m. deadline, log the ones the margin tried to leave unspoken, and reach the last corner before the window closes and silence gets recorded as consent — leaving a city rebuilt on a road nobody was ever heard on.",
    paranormal: "Ledger pressure: twenty-seven lines now. The twenty-seventh is a comment form with the comment left blank, so any silence can be filed forever as agreement."
  }),
  newsHook: Object.freeze({
    source: "Daily Kansas City News (Dec 26, 2026): Route 40 could change between Kansas City and Independence, residents have until Monday Dec 28, 2026 at 4 p.m. to weigh in; MoDOT U.S. Route 40 improvement project, I-435 to Blue Ridge Boulevard, about three miles, construction anticipated 2028-2029",
    stories: ["Daily Kansas City News reported on Dec 26, 2026 that MoDOT is accepting public feedback until 4 p.m. Monday, Dec 28, 2026 on a proposed U.S. Route 40 improvement project between I-435 and Blue Ridge Boulevard in Kansas City and Independence. No names are used here."],
    fictionalized: "No real resident, commenter, or official is depicted or named, and no real public comment is recreated. The comment keeper, the fictional unfiled-comment count, and the five stops are invented; only the civic situation — a deadline deciding whether a city is heard on its own road — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "raider", "crag"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Road-layer check on the east legs: read old pavement, grade and iron the way you read cut stone, and never call a planned road a built one." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Cold-pool read over the corridor: air that sinks and stays in the low cuts tells you where ice, fog and silence all gather first." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met on the dark shoulder meets a neighbor holding a logbook." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The whole corridor at walking pace: three miles end to end, no stop checked faster because the deadline is near, no comment skipped because the hour is late." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Comment survey the whole walk: trace each comment as filed or unfiled, and log the true record beside the blank one, without rounding silence into agreement." },
    raider: { name: "Raider", cityUse: "Overlook pass above the corridor plus relic lore: U.S. 40 is one of the old national roads, carried wagons, streetcars and highways, and its oldest lesson is that a road belongs to the people who are heard on it." }
  })
});
var PE27 = {
  us40Hardy: { lat: 39.0455, lon: -94.47, label: "E US-40 Hwy & Hardy Ave" },
  us40Sterling: { lat: 39.0455, lon: -94.485, label: "E US-40 Hwy & Sterling Ave" },
  us40I435: { lat: 39.0455, lon: -94.455, label: "E US-40 Hwy & I-435" },
  us40Noland: { lat: 39.0455, lon: -94.413, label: "E US-40 Hwy & Noland Rd" },
  us40LeesSummit: { lat: 39.0455, lon: -94.362, label: "E US-40 Hwy & Lees Summit Rd" }
};
var EPISODE_JOB27 = Object.freeze({
  id: "ep027-the-closing-window",
  name: "EP 27 · THE CLOSING WINDOW",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "A road is about to be remade, and the window to be heard on it closes Monday at four. A comment form with its comment left blank is what the margin likes to file. Tonight you walk the corridor with the comment keeper’s log: Hardy, Sterling, the I-435 crossing, Noland, and out to Lee’s Summit Road — verifying the comments at every stop, logging the true record, and keeping silence from being filed as agreement before the window closes.",
  steps: Object.freeze([
    { type: "reach", ...PE27.us40Hardy, say: "Hardy and U.S. 40, early dark, and the survey begins the way every honest record begins: one stop, one comment, one voice accounted for. You read the road the way ironcraft reads a seam — old pavement under newer plans — and log what a filed comment looks like, so an unfiled one has something true to be measured against. In the keeper’s log the first entries sit clean. Below them, faint as a pencil line erased, a blank form is already trying to file itself. You log the true record beside it. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE27.us40Sterling, say: "Sterling and U.S. 40, and the overlook brings the relic lore with the height: this is one of the old national roads, and it has carried wagons, streetcars and whole lifetimes of commutes without ever once asking the people along it to stop being heard. Block by fictional block, the pattern shows — stops where comments arrived and were filed, and one stretch with no voice behind it and no filing beside it, as if its people had agreed all at once to say nothing. You log the true record beside the listed silence, and down the road the count holds again.", skill: "raider", xp: 35 },
    { type: "reach", ...PE27.us40I435, say: "The I-435 crossing, the middle of the corridor, and the ironcraft check is the whole structure at once: layers of road built on layers of road, each one certain it was the final version. Real roads are heavy and they get into the seams of everything. One stretch of the record here is perfect — and blank, its comment forms clean with no words on any of them, comments a blank page says were agreement because they were never spoken. You log it as what it is: silence is not agreement, it is an unfiled comment, and the false blanks go cold like the pavement they were written on.", skill: "crag", xp: 35 },
    { type: "reach", ...PE27.us40Noland, say: "Noland and U.S. 40, and the endurance check is the whole corridor at walking pace: a deadline this close tempts anyone to hurry, to skip, to call the last stops like the first. From the shoulder you can see the pattern the walk is buying: not a perfect night, but a true record actually kept, so no single voice stands unfiled in the dark. The phantom ledger wants the opposite arithmetic: forms blank, windows closed, silence filed forever as consent. You log the record as what it is tonight. Spoken, filed, recorded — not erased.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE27.us40LeesSummit, say: "Lee’s Summit Road and U.S. 40, the last corner, the window nearly closed and night-patrol stance to the end: hands visible, voice low, defense only. Every stop checked as carefully at the finish as at the start, because the last comment on a record matters exactly as much as the first. You call the walk in: the record restored, the corridor accounted for, the comments logged on the night before the window closed. In the margin, the twenty-seventh line presents its comment form — every comment blank, the silence filing forever, signature line open. You close the log on it, unsigned. A city heard on its own road is a city that knows what it asked for, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});
var EPISODE28 = Object.freeze({
  id: "ep028-the-empty-seat",
  episode: 28,
  title: "THE EMPTY SEAT",
  darknessLevel: 28,
  darkness: Object.freeze({
    nightShare: 0.999996,
    weather: "East Kansas City on a Sunday game night, cold pooling over the parking lots of the Truman Sports Complex while the heat of a full bowl rises and thins above Arrowhead, and tens of thousands of people moving home through the dark at once",
    stakes: "Walk the sports-complex loop honestly: verify gate by gate and lot by lot which seats were truly claimed and which the margin marked empty, log the people a blank stub tried to erase, and reach the last gate before the count closes and an occupied city gets recorded as an absent one.",
    paranormal: "Ledger pressure: twenty-eight lines now. The twenty-eighth is a ticket stub with the seat left blank, so anyone who was ever there can be filed forever as no one who came."
  }),
  newsHook: Object.freeze({
    source: "ChiefsWire / USA Today and Yardbarker (Dec 27, 2026): Kansas City hosts San Francisco at Arrowhead Stadium on Sunday, Dec 27, 2026, kickoff 3:25 p.m. CT, Week 16, home team holding an AFC wild-card place",
    stories: ["ChiefsWire reported on Dec 27, 2026 how to watch Kansas City host San Francisco at Arrowhead Stadium that afternoon, and Yardbarker previewed the same Week 16 game at Arrowhead. No names are used here."],
    fictionalized: "No real player, fan, worker, or official is depicted or named, and no real seat, ticket, or game moment is recreated. The seat keeper, the fictional unclaimed-seat count, and the five stops are invented; only the civic situation — a whole city gathering in one bowl on a winter Sunday — is drawn from the news."
  }),
  skillsExercised: Object.freeze(["pathfinder", "aero", "endurance"]),
  skills: Object.freeze({
    crag: { name: "Crag & Ironcraft", cityUse: "Structure check around the bowl: read concrete, steel and grade the way you read cut stone, and never call a full stadium an empty one because a form says so." },
    aero: { name: "Aero-Thermal Flight", cityUse: "Game-day air read over the lots: cold sinks and stays at ground level while crowd heat lifts off the bowl, and the line between them shows you where people actually are." },
    blade: { name: "Blade", cityUse: "Night-patrol stance at the last gate: defense only, hands visible, voice low, so anyone met in the dark lots meets a neighbor holding a logbook." },
    endurance: { name: "High-Altitude Endurance", cityUse: "The whole complex loop at walking pace: lot by lot and gate by gate to the last whistle, no stop checked faster because the crowd is leaving, no seat skipped because the hour is late." },
    pathfinder: { name: "Pathfinder & Survey", cityUse: "Seat survey the whole walk: trace each section as claimed or truly empty, and log the true record beside the blank stub, without rounding a present crowd into an absent one." },
    raider: { name: "Raider", cityUse: "Overlook pass above the complex plus relic lore: this ground has held Kansas City crowds since the sports complex rose in the early 1970s, and its oldest lesson is that a seat is a promise a neighbor will be there." }
  })
});
var PE28 = {
  stadiumRaytown: { lat: 39.0492, lon: -94.4845, label: "Stadium Dr & Raytown Rd" },
  blueRidgeStadium: { lat: 39.0558, lon: -94.469, label: "Blue Ridge Cutoff & Stadium Dr" },
  arrowheadDr: { lat: 39.0489, lon: -94.4837, label: "Arrowhead Dr & Blue Ridge Cutoff" },
  lancerRedCoat: { lat: 39.0505, lon: -94.472, label: "E Red Coat Dr & Lancer Ln" },
  raytownBlueRidge: { lat: 39.043, lon: -94.4665, label: "Raytown Rd & Blue Ridge Cutoff" }
};
var EPISODE_JOB28 = Object.freeze({
  id: "ep028-the-empty-seat",
  name: "EP 28 · THE EMPTY SEAT",
  rank: 0,
  time: 600,
  pay: 300,
  // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief: "It is game night at the sports complex, and a whole city has gathered in one bowl. A ticket stub with its seat left blank is what the margin likes to file. Tonight you walk the loop with the seat keeper’s log: Stadium Drive at Raytown Road, Blue Ridge Cutoff, Arrowhead Drive, Red Coat Drive, and back down to Raytown Road — verifying the claimed seats at every stop, logging the true crowd, and keeping a present city from being filed as an absent one before the count closes.",
  steps: Object.freeze([
    { type: "reach", ...PE28.stadiumRaytown, say: "Stadium Drive and Raytown Road, late afternoon going dark, and the survey begins the way every honest record begins: one gate, one section, one crowd accounted for. You read the ground the way a survey reads a line — who arrived, who was counted, who the log actually holds — and log what a claimed seat looks like, so a blank stub has something true to be measured against. In the keeper’s log the first sections sit full and clean. Below them, faint as a pencil line erased, a stub with no seat on it is already trying to file itself. You log the true record beside it. That is the whole job tonight.", skill: "pathfinder", xp: 35 },
    { type: "reach", ...PE28.blueRidgeStadium, say: "Blue Ridge Cutoff and Stadium Drive, and the air read tells the story before the log does: cold sinking and staying over the lots, crowd heat lifting off the bowl in a slow column, and between the two a clear line where tens of thousands of living people actually are. Block by fictional block, the pattern shows — sections where fans arrived and were counted, and one stretch the margin lists as empty while its heat still rises into the winter air above it. You log the true record beside the listed emptiness, and up the road the count holds again.", skill: "aero", xp: 35 },
    { type: "reach", ...PE28.arrowheadDr, say: "Arrowhead Drive and Blue Ridge Cutoff, the heart of the complex, and the endurance check is the whole loop at walking pace: a crowd this size tempts anyone to estimate, to round, to call the last lots like the first. Real gatherings are heavy and they get into the seams of everything. One stretch of the record here is perfect — and blank, its stubs clean with no seats on any of them, a crowd a blank page says was never there because it was never written down. You log it as what it is: empty on paper is not empty in fact, it is an uncounted neighbor, and the false blanks go cold like the lots they were written on.", skill: "endurance", xp: 35 },
    { type: "reach", ...PE28.lancerRedCoat, say: "Red Coat Drive and Lancer Lane, and the overlook brings the relic lore with the height: this ground has held Kansas City crowds since the sports complex rose, generation after generation taking the same seats their parents took, and a seat here was never just a seat — it was a promise a neighbor would be there. From above you can see the pattern the walk is buying: not a perfect night, but a true record actually kept, so no single person stands uncounted in the dark. The phantom ledger wants the opposite arithmetic: stubs blank, counts closed, a present city filed forever as absent. You log the record as what it is tonight. Present, counted, recorded — not erased.", skill: "raider", xp: 35 },
    { type: "reach", ...PE28.raytownBlueRidge, say: "Raytown Road and Blue Ridge Cutoff, the last corner, the crowd streaming home and night-patrol stance to the end: hands visible, voice low, defense only. Every stop checked as carefully at the finish as at the start, because the last seat on a record matters exactly as much as the first. You call the walk in: the record restored, the complex accounted for, the crowd logged on the night the city gathered in one bowl. In the margin, the twenty-eighth line presents its ticket stub — every seat blank, the crowd filing forever as no one, signature line open. You close the log on it, unsigned. A city counted as it truly gathered is a city that knows it was there, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.", skill: "blade", xp: 40 }
  ])
});

// truth-ave-episodes/episode-029-the-second-giving.js
var EPISODE29 = Object.freeze({
  id: 'ep029-the-second-giving',
  episode: 29,
  title: 'THE SECOND GIVING',
  darknessLevel: 29,
  darkness: Object.freeze({
    nightShare: 0.999997,
    weather: 'East Kansas City the night after the day after Christmas, cold settling hard over Brooklyn Avenue, the giveaway tables folded, the line gone home, and the street holding the shape of four hundred people who stood in the winter for their children',
    stakes: 'Walk the Brooklyn Avenue row honestly: verify stop by stop which gifts were truly given and which the margin counted twice, log the families a duplicate receipt tried to erase, and reach the last corner before the count closes and a generous street gets recorded as a greedy one.',
    paranormal: 'Ledger pressure: twenty-nine lines now. The twenty-ninth is a second receipt printed for the same gift, so anyone who ever received can be filed forever as someone who took twice.',
  }),
  newsHook: Object.freeze({
    source: 'The StatePageMO morning briefing (Dec 27, 2026): over 350 families lined up at 1219 Brooklyn Ave, Kansas City, on Saturday Dec 26, 2026 for a first-ever post-Christmas giveaway of free toys and food, 2-6 p.m., first-come, first-served',
    stories: ['The StatePageMO briefing of Dec 27, 2026 reported the post-Christmas toy and food giveaway on Brooklyn Avenue the day before, where more than 350 families came through in four hours. No names are used here.'],
    fictionalized: 'No real organizer, volunteer, family, or child is depicted or named, and no real gift, line, or moment is recreated. The duplicate receipt, the fictional second count, and the five stops are invented; only the civic situation — a neighborhood giving to itself the day after Christmas — is drawn from the news.',
  }),
  skillsExercised: Object.freeze(['pathfinder', 'raider', 'crag']),
  skills: Object.freeze({
    crag: { name: 'Crag & Ironcraft', cityUse: 'Structure check along the row: read brick, dock and storefront steel the way you read cut stone, and never call a giving street a taking one because a form says so.' },
    aero: { name: 'Aero-Thermal Flight', cityUse: 'Winter air read over the avenue: cold pooling at curb level while the warmth of a crowd that stood here all afternoon still lifts off the pavement, and the line between them shows you where the giving actually happened.' },
    blade: { name: 'Blade', cityUse: 'Night-patrol stance at the last corner: defense only, hands visible, voice low, so anyone met on the dark avenue meets a neighbor holding a logbook.' },
    endurance: { name: 'High-Altitude Endurance', cityUse: 'The whole row at walking pace: stop by stop to the last family, no gift checked faster because the hour is late, no name skipped because the line was long.' },
    pathfinder: { name: 'Pathfinder & Survey', cityUse: 'Gift survey the whole walk: trace each stop as given once and truly, and log the true record beside the duplicate receipt, without rounding a generous street into a greedy one.' },
    raider: { name: 'Raider', cityUse: 'Overlook pass above the avenue plus relic lore: Brooklyn Avenue has carried Kansas City working families for a century, and its oldest lesson is that what this street gives, it gives once and means it.' },
  }),
});

// Real Kansas City points (lat/lon), all new this episode — none repeat Episodes 1–28.
var PE29 = {
  brooklyn12th: { lat: 39.100300, lon: -94.561600, label: 'Brooklyn Ave & E 12th St' },
  brooklynTruman: { lat: 39.094800, lon: -94.561600, label: 'Brooklyn Ave & E Truman Rd' },
  brooklyn17th: { lat: 39.090900, lon: -94.561600, label: 'Brooklyn Ave & E 17th St' },
  brooklyn18th: { lat: 39.089300, lon: -94.561600, label: 'Brooklyn Ave & E 18th St' },
  brooklyn9th: { lat: 39.104900, lon: -94.561600, label: 'Brooklyn Ave & E 9th St' },
};

var EPISODE_JOB29 = Object.freeze({
  id: 'ep029-the-second-giving',
  name: 'EP 29 · THE SECOND GIVING',
  rank: 0,
  time: 600,
  pay: 300, // play credits / AFK test tokens only, as in prospect-core.js
  rep: 150,
  brief:
    'It is the night after the day after Christmas on Brooklyn ' +
    'Avenue, where yesterday afternoon more than three hundred ' +
    'families came through a giveaway of toys and food in four ' +
    'hours. A second receipt printed for the same gift is what ' +
    'the margin likes to file. Tonight you walk the row with the ' +
    'volunteers\u2019 log: 12th Street, Truman Road, 17th, 18th, ' +
    'and back up to 9th — verifying the gifts at every stop, ' +
    'logging the true count, and keeping a generous street from ' +
    'being filed as a greedy one before the count closes.',
  steps: Object.freeze([
    { type: 'reach', ...PE29.brooklyn12th, say: 'Brooklyn Avenue and 12th Street, full dark now, the corner where the line began, and the survey begins the way every honest record begins: one stop, one gift, one family accounted for. You read the ground the way a survey reads a line — who came, who received, what the log actually holds — and log what a gift given once looks like, so a duplicate receipt has something true to be measured against. In the volunteers\u2019 log the first stops sit clean and single. Below them, faint as carbon paper, a second receipt for the same gift is already trying to file itself. You log the true record beside it. That is the whole job tonight.', skill: 'pathfinder', xp: 35 },
    { type: 'reach', ...PE29.brooklynTruman, say: 'Brooklyn Avenue and Truman Road, and the overlook brings the relic lore with the height: this avenue has carried Kansas City working families for a hundred years, through streetcar days and hard winters, and what this street gives it gives once and means it. From above you can see the pattern the walk is buying: not a perfect day, but a true record actually kept, so no single family stands counted twice in the dark. The phantom ledger wants the opposite arithmetic: receipts doubled, counts closed, a giving street filed forever as a taking one. You log the record as what it is tonight. Given, once, recorded — not doubled.', skill: 'raider', xp: 35 },
    { type: 'reach', ...PE29.brooklyn17th, say: 'Brooklyn Avenue and 17th Street, the middle of the row, and the structure check is the storefronts themselves: brick, dock and steel read the way you read cut stone, every loading door a place where boxes came off a truck and went into small hands. One stretch of the record here is perfect — and doubled, its receipts clean in pairs, a day of giving a second page says happened twice because it was written down twice. You log it as what it is: given on paper twice is not taken in fact twice, it is a neighbor counted against themselves, and the false copies go cold like the pavement they were printed on.', skill: 'crag', xp: 35 },
    { type: 'reach', ...PE29.brooklyn18th, say: 'Brooklyn Avenue and 18th Street, and the endurance check is the whole row at walking pace: a line of hundreds tempts anyone to estimate, to tally from the truck, to call the last families like the first. Real giving is heavy and it gets into the seams of everything. You check this stop as carefully as the corner where the line began, because the last family in a record matters exactly as much as the first, and a count that tires at the end is a count the margin finishes for you. Up the avenue the true tally holds again, single and clean.', skill: 'endurance', xp: 35 },
    { type: 'reach', ...PE29.brooklyn9th, say: 'Brooklyn Avenue and 9th Street, the last corner, the avenue empty and night-patrol stance to the end: hands visible, voice low, defense only. Every stop checked as carefully at the finish as at the start. You call the walk in: the record restored, the row accounted for, the giving logged once on the night after the street gave. In the margin, the twenty-ninth line presents its second receipt — every gift doubled, every family filing forever as someone who took twice, signature line open. You close the log on it, unsigned. A street recorded as it truly gave is a street that knows its own name, or it is nothing. That is not the darkness. That is the line the darkness cannot cross without a signature.', skill: 'blade', xp: 40 },
  ]),
});
var SAVE_KEY = "bb-truth-ave-v1";
var CARS = Object.freeze([
  { id: "transam", name: "1981 Pontiac Trans Am", note: "Arizona barn find, custom Chevy 350 — the show car", kind: "coupe", color: 723726, trim: 13935946, drive: "car" },
  { id: "280zx", name: "1983 Datsun 280ZX", note: "L28 build, turbo and nitrous", kind: "fastback", color: 12131356, trim: 15067115, drive: "car" },
  { id: "escalade", name: "2007 Cadillac Escalade ESV", note: "The mobile broadcast rig", kind: "suv", color: 1118484, trim: 12633804, drive: "car" },
  { id: "van1", name: "Crew Van 1 · Sprinter", note: "PROSPECT livery, room for the whole crew", kind: "van", color: 1447965, trim: 13935946, drive: "car" },
  { id: "van2", name: "Crew Van 2 · Sprinter", note: "The equipment van", kind: "van", color: 15067115, trim: 1447965, drive: "car" },
  ...["orbiter", "dually", "valkyrie"].map((id) => ({ id, name: AERO[id].name, note: AERO[id].note, kind: "aero", model: id, color: AERO[id].color, trim: AERO[id].trim, drive: AERO[id].family }))
]);
var RANKS = Object.freeze([
  { name: "PROSPECT", rep: 0 },
  { name: "RUNNER", rep: 300 },
  { name: "ASSOCIATE", rep: 900 },
  { name: "LIEUTENANT", rep: 2e3 },
  { name: "BOSS", rep: 4e3 }
]);
function rankOf(rep = 0) {
  let r = RANKS[0];
  for (const k of RANKS) if (rep >= k.rep) r = k;
  const i = RANKS.indexOf(r), next = RANKS[i + 1];
  return { ...r, index: i, next: next ? next.name : null, toNext: next ? next.rep - rep : 0 };
}
var P8 = {
  vine: { lat: 39.091232, lon: -94.563359, label: "18th & Vine" },
  prospect18: { lat: 39.090807, lon: -94.551811, label: "Prospect & 18th" },
  truman: { lat: 39.09479, lon: -94.551611, label: "Prospect & Truman" },
  paseo12: { lat: 39.099255, lon: -94.56354, label: "The Paseo & 12th · the fountain" },
  indep: { lat: 39.106769, lon: -94.563426, label: "Independence Ave & The Paseo" },
  cliff: { lat: 39.114343, lon: -94.557939, label: "Cliff Drive overlook" },
  ne: { lat: 39.1082, lon: -94.55232, label: "The Northeast" },
  prospect9: { lat: 39.102471, lon: -94.551213, label: "Prospect & 9th" },
  prospect16: { lat: 39.093574, lon: -94.551672, label: "Prospect & 16th" }
};
var STREET_JOBS = Object.freeze([
  {
    id: "drop",
    name: "THE PROSPECT DROP",
    rank: 0,
    time: 240,
    pay: 150,
    rep: 60,
    brief: "Pick up the package at 18th & Vine and get it to Independence & The Paseo before the clock runs out.",
    steps: [{ type: "reach", ...P8.vine, say: "Package in the trunk." }, { type: "reach", ...P8.indep, say: "Delivered." }]
  },
  {
    id: "collect",
    name: "THE COLLECTION",
    rank: 0,
    time: 360,
    pay: 220,
    rep: 90,
    brief: "Three stops to collect from: the Paseo fountain, Prospect & Truman, the Cliff Drive overlook.",
    steps: [{ type: "reach", ...P8.paseo12 }, { type: "reach", ...P8.truman }, { type: "reach", ...P8.cliff }]
  },
  {
    id: "sprint",
    name: "PROSPECT SPRINT",
    rank: 1,
    time: 150,
    pay: 260,
    rep: 110,
    brief: "A street race up the Prospect corridor: 18th, 16th, Truman, 9th, then Independence Ave. Every checkpoint, no excuses.",
    steps: [{ type: "reach", ...P8.prospect18 }, { type: "reach", ...P8.prospect16 }, { type: "reach", ...P8.truman }, { type: "reach", ...P8.prospect9 }, { type: "reach", ...P8.indep }]
  },
  {
    id: "getaway",
    name: "THE GETAWAY",
    rank: 1,
    time: 360,
    pay: 400,
    rep: 160,
    brief: "Grab the bag at Prospect & 18th. KCPD will be on you the second you do. Lose every star, then bring it to the Northeast.",
    steps: [{ type: "reach", ...P8.prospect18, say: "Got the bag — here they come." }, { type: "heat", stars: 3 }, { type: "lose" }, { type: "reach", ...P8.ne }]
  },
  {
    id: "cliff",
    name: "CLIFF DRIVE AFTER DARK",
    rank: 2,
    time: 200,
    pay: 380,
    rep: 150,
    brief: "Meet the buyer at the Cliff Drive overlook by way of the fountain and the Northeast. Two stars on you from the start.",
    steps: [{ type: "heat", stars: 2 }, { type: "reach", ...P8.paseo12 }, { type: "reach", ...P8.ne }, { type: "reach", ...P8.cliff }]
  },
  {
    id: "kingpin",
    name: "THE KINGPIN RUN",
    rank: 3,
    time: 420,
    pay: 900,
    rep: 400,
    brief: "The whole corridor in one night: every stop on Prospect, the fountain, the overlook, with four stars on you, then lose them.",
    steps: [{ type: "heat", stars: 4 }, { type: "reach", ...P8.prospect18 }, { type: "reach", ...P8.truman }, { type: "reach", ...P8.paseo12 }, { type: "reach", ...P8.cliff }, { type: "lose" }, { type: "reach", ...P8.ne }]
  },
  // Crew messages take short alphanumeric codes. Keep the full IDs for saved jobs.
  ...[EPISODE_JOB, EPISODE_JOB2, EPISODE_JOB3, EPISODE_JOB4, EPISODE_JOB5, EPISODE_JOB6, EPISODE_JOB7, EPISODE_JOB8, EPISODE_JOB9, EPISODE_JOB10, EPISODE_JOB11, EPISODE_JOB12, EPISODE_JOB13, EPISODE_JOB14, EPISODE_JOB15, EPISODE_JOB16, EPISODE_JOB17, EPISODE_JOB18, EPISODE_JOB19, EPISODE_JOB20, EPISODE_JOB21, EPISODE_JOB22, EPISODE_JOB23, EPISODE_JOB24, EPISODE_JOB25, EPISODE_JOB26, EPISODE_JOB27, EPISODE_JOB28, EPISODE_JOB29].map((job) => Object.freeze({ ...job, crewCode: job.id.slice(0, 5) }))
]);
var WORLD_JOBS = Object.freeze([
  { id: "heist", name: "THE VAULT UNDER 18TH & VINE", game: "Blueback Heist", href: "/heist", rank: 2, pay: 0, rep: 500, brief: "Take Howard’s ledger vault with your crew. Your share of the gold is the pay." },
  { id: "driver", name: "THE I-70 RUN", game: "I-70", href: "/i70", rank: 0, pay: 0, rep: 120, brief: "Take a run down I-70 and bring the car home." },
  { id: "pilot", name: "WHEELS UP", game: "Blueback Estates", href: "/estates", rank: 0, pay: 0, rep: 120, brief: "Fly into Bluff House outside Kansas City and land it." },
  { id: "captain", name: "THE RIVER", game: "River Run", href: "/river-run", rank: 1, pay: 0, rep: 150, brief: "Run the Missouri to St. Louis under budget." },
  { id: "courier", name: "THE COURIER", game: "Show-Me Bullet", href: "/train", rank: 1, pay: 0, rep: 150, brief: "Bring the 600 mph train in with everybody alive." },
  { id: "date", name: "DATE NIGHT ON THE PASEO", game: "Paseo", href: "/paseo", rank: 0, pay: 0, rep: 160, brief: "Get her from the Paseo fountain to Power & Light without Howard stealing her." },
  { id: "shedevil", name: "THE KANSAS CITY SHUFFLE", game: "She Devil", href: "/she-devil", rank: 1, pay: 0, rep: 220, brief: "Get everything Delilah took back before her hex takes the house." },
  { id: "diver", name: "THE CIPHERS", game: "Ozark Deep", href: "/dive", rank: 2, pay: 0, rep: 200, brief: "Bring all eight golden ciphers out of the cave." }
]);
function jobById(id) {
  return STREET_JOBS.find((j) => j.id === id) || WORLD_JOBS.find((j) => j.id === id) || null;
}
function unlocked(job, rep) {
  return rankOf(rep).index >= job.rank;
}
function prospectOf(save) {
  save.prospect = Object.assign({ rep: 0, done: {}, car: "transam", crew: "", mission: null, runs: 0 }, save.prospect || {});
  return save.prospect;
}
function startStreetJob(save, id, car, now = Date.now()) {
  const job = STREET_JOBS.find((j) => j.id === id), p = prospectOf(save);
  if (!job) return null;
  if (!unlocked(job, p.rep)) return null;
  p.mission = { id, car, step: 0, started: now, deadline: null };
  p.car = car;
  return p.mission;
}
function pendingStreetJob(save, now = Date.now()) {
  const m = save.prospect && save.prospect.mission;
  return m && now - m.started < 36e5 ? m : null;
}
function finishStreetJob(save, ok) {
  const p = prospectOf(save), m = p.mission;
  if (!m) return null;
  const job = STREET_JOBS.find((j) => j.id === m.id);
  p.mission = null;
  p.runs++;
  if (!ok || !job) return { pay: 0, rep: 0, rank: rankOf(p.rep) };
  const before = rankOf(p.rep).index;
  save.afk = (save.afk ?? 250) + job.pay;
  p.rep += job.rep;
  p.done[job.id] = (p.done[job.id] || 0) + 1;
  const rank = rankOf(p.rep);
  return { pay: job.pay, rep: job.rep, rank, promoted: rank.index > before };
}
function creditWorldJob(save, id) {
  const job = WORLD_JOBS.find((j) => j.id === id);
  if (!job) return null;
  const p = prospectOf(save), before = rankOf(p.rep).index;
  p.rep += job.rep;
  p.done[id] = (p.done[id] || 0) + 1;
  const rank = rankOf(p.rep);
  return { rep: job.rep, rank, promoted: rank.index > before };
}
var TV_VIDEOS = Object.freeze([
  { id: "gQtKJbptcns", artist: "MF DOOM", title: "Rapp Snitch Knishes", by: "MF Doom - Topic" },
  { id: "E7t8eoA_1jQ", artist: "ERIC B. & RAKIM", title: "Paid In Full", by: "EricBAndRakimVEVO" },
  { id: "okYZpiuvQi4", artist: "MF DOOM", title: "Madvillain — Money Folder", by: "Stones Throw" },
  { id: "95gP3m-uBHA", artist: "ERIC B. & RAKIM", title: "Follow The Leader", by: "EricBAndRakimVEVO" },
  { id: "x8Ru8d0l_fU", artist: "MF DOOM", title: "Madvillain — Meat Grinder", by: "Stones Throw" },
  { id: "uPfIIn5V_LQ", artist: "ERIC B. & RAKIM", title: "Microphone Fiend", by: "EricBAndRakimVEVO" },
  { id: "jytxkJUM_7U", artist: "MF DOOM", title: "Madvillain — America's Most Blunted", by: "Stones Throw" },
  { id: "2TN-kDEKxF0", artist: "ERIC B. & RAKIM", title: "I Ain't No Joke", by: "EricBAndRakimVEVO" },
  { id: "RHiXmzqfeEk", artist: "BLUEBACK GAMING", title: "2027 Lineup", by: "Howard Rice Media" }
]);
var SECURITY_CAMS = Object.freeze([
  { id: "front", name: "CAM 1 · FRONT DOORS", pos: [-31, 7.4, 18.9], look: [-12, 0, 27] },
  { id: "street", name: "CAM 2 · PROSPECT AVE", pos: [31, 7.4, 18.9], look: [2, 0, 32] },
  { id: "alley", name: "CAM 3 · THE ALLEY", pos: [-32.9, 7, -16], look: [-40, 0, 10] },
  { id: "lot", name: "CAM 4 · THE BACK LOT", pos: [30, 7, -18.9], look: [-6, 0, -32] }
]);
function kcHours(date = /* @__PURE__ */ new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(date).map((q) => [q.type, q.value]));
  return +p.hour % 24 + +p.minute / 60;
}
function daylight(h) {
  return Math.max(0, Math.min(1, Math.sin((h - 6.2) / 13 * Math.PI) * 1.4));
}
var WAREHOUSE = Object.freeze({
  w: 64,
  d: 36,
  h: 9,
  rooms: [
    { id: "garage", name: "THE GARAGE", x0: -32, x1: -8, z0: -18, z1: 18 },
    { id: "lounge", name: "THE TV LOUNGE", x0: -8, x1: 12, z0: -18, z1: 4 },
    { id: "board", name: "THE MISSION BOARD", x0: -8, x1: 12, z0: 4, z1: 18 },
    { id: "studio", name: "THE VAULT · STUDIO", x0: 12, x1: 32, z0: -18, z1: 0 },
    { id: "loft", name: "THE LOFT · KITCHEN · ARMORY", x0: 12, x1: 32, z0: 0, z1: 18 }
  ],
  // interior walls [x0, z0, x1, z1] with doorway gaps
  walls: [[12, -18, 12, -9], [12, -5, 12, 9], [12, 13, 12, 18], [12, 0, 18, 0], [22, 0, 32, 0], [-8, 4, -4, 4], [4, 4, 12, 4]],
  carSlots: [{ x: -27, z: -12 }, { x: -27, z: -2 }, { x: -27, z: 8 }, { x: -15, z: -12 }, { x: -15, z: 2 }, { x: -21, z: -12 }, { x: -21, z: 8 }, { x: -15, z: 12 }],
  spawn: { x: -4, z: 9 }
});
function roomAt(x, z) {
  return WAREHOUSE.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null;
}
function walkable(x, z, r = 0.35) {
  const W = WAREHOUSE;
  if (Math.abs(x) > W.w / 2 - r - 0.3 || Math.abs(z) > W.d / 2 - r - 0.3) return false;
  for (const [x0, z0, x1, z1] of W.walls) {
    if (x > Math.min(x0, x1) - 0.2 - r && x < Math.max(x0, x1) + 0.2 + r && z > Math.min(z0, z1) - 0.2 - r && z < Math.max(z0, z1) + 0.2 + r) return false;
  }
  for (const s of W.carSlots) if (Math.abs(x - s.x) < 1.3 + r && Math.abs(z - s.z) < 3.1 + r) return false;
  return true;
}
export {
  CARS,
  RANKS,
  SAVE_KEY,
  SECURITY_CAMS,
  STREET_JOBS,
  TV_VIDEOS,
  WAREHOUSE,
  WORLD_JOBS,
  creditWorldJob,
  daylight,
  finishStreetJob,
  jobById,
  kcHours,
  pendingStreetJob,
  prospectOf,
  rankOf,
  roomAt,
  startStreetJob,
  unlocked,
  walkable
};
