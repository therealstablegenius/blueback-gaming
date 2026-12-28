# Missouri living map — KC-3D world extension (2026-12-27)

Howard's roadmap, in his order: **St. Louis first, then Chicago, then Oklahoma.**
This pass builds St. Louis. The pattern below is how Chicago and Oklahoma get added —
the same way, not a new invention each time.

## The pattern (corridor / world-extension)

A new region is four additive pieces. Nothing existing moves: the KC lattice, tile keys,
projection (makeGeodesic, KCMO anchor), cache IDs and saved state are untouched.

1. **Lattice band** — admit the new country in `onGrid`, in BOTH copies
   (`axiom0-casino/floor/kc-grid.js` and `src/kc-tiles.ts`, tested to agree):
   Missouri = columns 88–950 east of the original grid, rows ≥ 5 on the west leg
   (c ≤ 400) and ≥ −105 on the east leg, rows < 145. Chicago = a north-east band;
   Oklahoma = a south band. The tile service already builds ANY admitted box on
   demand from the federal sources — there is no per-city data build.
2. **Places** — districts/towns list for the region (`STL_DISTRICTS`,
   `CORRIDOR_TOWNS`) so the Places strip and search can name it.
3. **Set pieces** — one landmarks module per region (`kc-stl-landmarks.js`):
   true 3D models at verified coordinates, seated on the streamed terrain,
   with colliders registered in the game's `blocked()`.
4. **Tile warming** — after deploy, fetch every route tile + the destination
   metro tiles through the live API once, so the edge cache (one week) holds
   them and the first drive doesn't wait on federal source builds.

## Map data & 3D models, per area (ASSETS-USED)

Every area below gets BOTH from the same pipeline Kansas City uses — this is the
"3d models and maps for all areas" rule, and it is structural, not per-area effort:

| Area | Map data | 3D models |
|---|---|---|
| Kansas City (unchanged) | Census TIGER streets, DOT NAD addresses via `/api/kc/tile` | FEMA/ORNL footprints at real heights, USGS DEM terrain, USGS imagery drape |
| I-70 corridor (all towns) | Same tile pipeline; route verified against MoDOT geometry (`i70-route.js`, every sample on-grid, tested) | Same FEMA masses in every town the highway touches; DEM terrain; imagery |
| Columbia | Same | Same, plus the Mizzou Columns set piece (modeled) |
| Boonville, St. Charles, Wentzville, Warrenton, Odessa, etc. | Same | Same FEMA masses; no bespoke set pieces yet — named gap, not faked |
| St. Louis metro | Same tile pipeline (TIGER + OSM-grade street detail comes from TIGERweb layers) | Same FEMA masses for the whole metro, plus set pieces below |
| St. Louis set pieces (`kc-stl-landmarks.js`) | Coordinates from `i70-corridor/corridor-landmarks.js` (verified 2026-12-27, 'reference' confidence) | Gateway Arch — true NPS weighted-catenary geometry (`archGeometry`, shared with the River Ledger build); Old Courthouse (cruciform + dome); Busch Stadium (ring wall, bowl, field, light towers); Union Station (headhouse, clock tower, train shed); Stan Musial Bridge (deck, pylons, cable stays); Mississippi riverfront water at DEM level |

## Physics — MLS across the whole map

- Surface under any vehicle is read from the live tile streets (`kc-terrain-physics.js`):
  pavement on a real street, soil off it — identical in KC, the corridor and STL.
- Response is an MLS-MPM-INFORMED terramechanics model (Bekker pressure–sinkage /
  traction tradition): soft ground caps traction and top speed, adds rolling
  resistance, dulls steering, and sinks the vehicle visibly. Wired into `kc-drive.js`,
  so the whole garage (cars, trucks, both motorcycles, both bicycles) and walking
  meet the same ground everywhere. Labelled honestly in the module: it is NOT a live
  MLS-MPM simulation. The stack's true MLS-MPM solver (Neo-Hookean, worker-based)
  runs in the Operating Room; world-scale particles do not fit a phone frame budget.
- Fly mode: the Apex 300's ground contact is a land-and-stop model in the shared
  aero module; it can fly the corridor and land on any street in STL (its landing
  test uses the same ground + colliders), but touchdown has no surface response —
  charted, not faked.

## Modes on the route (verified in test-missouri-living-map.mjs)

- Drive (car): simulated stepCar pursuit along the real MoDOT route, KC → STL → KC,
  never off-grid, arrives at the Arch and back home. ✔
- Motorcycle (Valkyrie): same simulation, same result. ✔ (Bikes share the Drive class
  and the terrain response, with lighter sinkage.)
- Fly: the only hard stop was the onGrid gate in the frame loop — now admitted;
  airspace, DEM terrain and tile streaming are position-generic. Hands-on flight
  verification is Howard's (no browser in the build environment).
- Walk: no grid gate existed; soft-ground pace now applies. ✔ by construction + test
  of the shared response function.
- Ride (History Tour): the tour is Kansas City content by design; it does not drive
  to St. Louis. Named plainly rather than stretched.

## Not in this pass (charted, honestly)

- The reserve branch's 75,000-citizen append for STL and its STL MLS homes
  extension (`reserve/missouri-living-map-125k-20261227`) — separate population /
  listings systems, not adopted here; KC's 50,000-citizen baseline is untouched.
  (Population itself was later settled by Howard's own table — see "Citizens:
  Howard's table, adopted" in the continuation below. St. Louis's 75,000 arrived
  through the Kansas City process in kc-souls.js, not through the reserve append,
  which remains unadopted, as do the STL MLS homes.)
- Bespoke set pieces for corridor towns beyond Columbia's Columns.
- Chicago and Oklahoma bands — built in the continuation below (2026-12-27, same day,
  Howard's order), following this pattern and the roadmap order.
- Real-scale drive time: the map is 1:1, so KC→STL is ~250 miles of driving at
  garage speeds. The Places buttons jump; the drive is there for those who take it,
  and Fly's jets cross in a fraction of the time.

---

# The world extension, continued: Chicago and Oklahoma (2026-12-27)

Howard's order after St. Louis: "Add all reciprocal Chicago and Oklahoma maps" — the
same recipe, applied twice more, in his order: Chicago first, then Oklahoma. Everything
above about how the map works applies unchanged; this part records what was added and
what was honestly not.

## Routes chosen, and why

- **Chicago: I-55 from St. Louis** (303.01 routed miles). I-55 is the interstate that
  actually joins St. Louis and Chicago, so the leg grows out of the St. Louis end of
  the existing world and the round trip KC → St. Louis → Chicago runs on real roads
  the whole way. The northern alternative (I-35/I-80 through Des Moines) is charted,
  not built.
- **Oklahoma: I-35 from Kansas City** (359.32 routed miles) through Ottawa, Emporia
  and Wichita to Oklahoma City, then the **I-44 spur** (108.88 routed miles) east to
  Tulsa. Tulsa is not on I-35; it is reached the way the road network reaches it, on
  I-44. The direct KC→Tulsa road (US-169) remains charted, not built.
- Centerlines are real: `tools/street-atlas/build-expansion-routes.py` routes the
  named interstate waypoints over the OpenStreetMap network (OSRM) and resamples
  every quarter mile into `i55-route.js`, `i35-route.js`, `i44-route.js` — the same
  frozen-module shape as the MoDOT-built `i70-route.js`, each with its SOURCE record.

## How the lattice grew

Same additive rule as Missouri: KC's lattice, keys, projection and cache ids never
move. The new country is admitted by bands and boxes in both grid copies
(`floor/kc-grid.js`, `src/kc-tiles.ts`, tested identical over the wider range):

- **I-55 band:** a polyline of tiles taken from the route's own centerline (St. Louis,
  Springfield IL, Bloomington, Joliet, Chicago among them), every centerline sample
  within 10 tiles of the line, the band 22 tiles wide; plus the Chicago metro box
  (columns 1350–1475, rows 630–905).
- **I-35 band:** same construction south from Kansas City; metro boxes at Wichita and
  Oklahoma City.
- **I-44 band:** Oklahoma City to Tulsa; Tulsa metro box.
- Tile coordinates run to four digits and negative in the new country, so the tile
  route's pattern widened to signed four-digit columns and rows. The roof-photo route
  did not widen: its imagery is the Missouri survey, and photo requests for the new
  metros return 404 and the game draws on without a drape (charted gap, below).
- `cityAt` learned CHI, OKC, TULSA and WICHITA; search uses each city's own
  corner-search box and geocoder suffix in `findPlace`, the pattern St. Louis set,
  and the game's search box appends the suffix of the city you are standing in.
- One Missouri boundary probe moved, disclosed in the test: (951,-30) sat one column
  past the Missouri band's east wall, but I-55's real centerline passes within a few
  tiles of it leaving St. Louis, so that tile is corridor now. The probe moved to
  (951,-90), still empty country outside every band, asserting the same thing.

## Set pieces (kc-expansion-landmarks.js)

Same contract as St. Louis — true massing, colliders, seated on the real ground.
Chicago: Willis Tower as its nine bundled tubes stepping down from 442 m with
antennas to 527 m; 875 N Michigan (the Hancock) tapered with X-bracing; Aon Center;
Trump Tower with its spire; St. Regis as three stems; Cloud Gate polished; Navy Pier
reaching into the lake with its wheel; Wrigley Field and Soldier Field as open bowls;
Lake Michigan as a water surface. Oklahoma City: Devon Energy Center (257 m),
BancFirst Tower, the Skirvin, Paycom Center, the Crystal Bridge over the Myriad
Gardens pond, and the National Memorial's gates and reflecting pool, kept plain.
Tulsa: BOK Center, the Boston Avenue Methodist tower, the Golden Driller (a stylised
silhouette at its true 23 m), the ORU Prayer Tower. Wichita: the Keeper of the Plains
on its pedestal with its ring of fire bowls, and Arkansas River water at the
confluence. Everything else in the new metros — every street and building — is the
tile pipeline's own TIGER/FEMA work.

Places: Chicago districts and I-55 towns; Wichita districts and I-35 towns; Oklahoma
City districts and I-44 towns; Tulsa districts — all in the Places panel and in
search.

## Modes and physics

Drive and Motorcycle are simulated end to end and back on all three new legs in
`test-expansion-living-map.mjs` (STL→Chicago→STL on I-55, KC→Oklahoma City→KC on
I-35, Oklahoma City→Tulsa→Oklahoma City on I-44), never leaving the admitted map;
Walk follows the same admitted tiles and street-following rules as the Missouri leg.
Fly keeps the Missouri state: the grid gate is the same `go()` check, so the new
country is admitted; hands-on flight remains Howard's phone verdict, unverified
here. Terrain physics is the shared `kc-terrain-physics.js` — MLS-MPM-INFORMED
Bekker terramechanics, never live MLS-MPM — and answers the same on the new tiles
because it reads whatever tile is under the wheels.

## Citizens: Howard's table, adopted (2026-12-27, later the same day)

Howard set the counts himself: **Kansas City 50,000 · St. Louis 75,000 · Chicago
100,000 · Oklahoma 75,000 — 300,000 semi-souls on the one map**, with his
clarification "Same process as Kcmo npc." Oklahoma's count is centred on Oklahoma
City, the leg's anchor city, the way St. Louis's is centred on St. Louis; Wichita
and Tulsa carry no separate counts. Semi-souls are statistical citizens with
wake-on-talk lives — deterministic character records, never sentience, and nothing
in the code or this document claims otherwise.

The adoption is the KCMO process itself, factored, not a new or lesser system:

- `kc-souls.js` builds every city through one factory (seeded soul, ties, settle
  onto a tile's real houses, whereNow, scripted lines, memory book). Each city
  spirals 160 residents per map square out from its centre: KC 313 squares, St.
  Louis 469, Chicago 625, Oklahoma City 469 — each city's squares partition its
  count exactly, proven in `test-souls-cities.mjs`.
- One numbering for the whole map: KC keeps numbers 0–49,999 **unchanged** (the
  test pins Kansas City's people — names, jobs, ties, lines — to their
  pre-expansion values), St. Louis takes 50,000–124,999, Chicago
  125,000–224,999, Oklahoma 225,000–299,999. A resident's person is generated
  from their map-wide number, so no two cities share a person.
- `kc-living-core.js` likewise builds a living core per city at its own scale
  (staff rosters, workplaces in the Kansas City proportions, duty rosters,
  congregation); the module's plain exports remain Kansas City's core,
  behaviour-identical to before (golden-checked).
- The municipal docket is a Kansas City institution in this codebase: Kansas
  City's whereNow consults it; the other cities hold nobody until they have
  dockets of their own. Charted, not faked.
- **Step cost at 300,000** (measured, `test-souls-cities.mjs`): registry build
  11.4 ms; generating every citizen's soul 704.6 ms total (2.35 ms per 1,000);
  a full whereNow step over all 300,000 in 474.7 ms (1.58 ms per 1,000). Nobody
  steps the whole map per frame — citizens wake per map square (160 residents,
  ≈0.6 ms a square) — but the whole population can be generated and located in
  about 1.2 s end to end, so the counts hold at standard.
- Remaining integration, named plainly: the 3D view's conversation/deeds layer
  (CitizenWorld in kc-mind.js and the souls views) is still Kansas-City-scoped —
  it is architecturally single-city, with bare-id state across ~15 call sites.
  The registry routes any map square to its city (`soulsForTile`), so the view
  renders nobody in the new cities today rather than the wrong people; routing
  the view layer per city is the follow-on pass.

## Charted gaps

- **Roof photos** are Missouri-survey only; the new metros draw without photo drapes.
- **Corridor-town set pieces** beyond the named landmarks: Springfield, Bloomington,
  Joliet, Emporia, Perry, Guthrie, Stroud and the rest are real tiles and real
  buildings from the pipeline, with no bespoke models yet.
- **Citizen view routing**: the population system covers all four cities (above);
  the 3D view's conversation/deeds layer is still Kansas-City-scoped, and the
  municipal docket exists only for Kansas City.
- **The northern Chicago route** (I-35/I-80 via Des Moines) and **KC→Tulsa direct**
  (US-169): charted, not built.
- **Real scale, again:** St. Louis to Chicago is 303 miles and Kansas City to
  Oklahoma City is 359; at garage speeds those are hours. Places buttons are the
  fast travel.

## Continuation, 2026-12-27 evening — companies, freedom of movement, balloon, waterways, trips

- **Companies menu** (Howard 18:30, "Both these go in the same menu"): one
  Companies dialog in KC-3D listing Truth Logistics (HQ Oklahoma City; hubs
  Fairfax KC, Earth City STL, Joliet Chicago) and Howard Rice Aerospace
  (KMKC, KCPS St. Louis Downtown, KPWK Chicago Executive, KPWA Wiley Post) —
  every site button jumps to the company's own recorded anchor; all eight
  anchors verified on-grid. The two company layers themselves remain staged
  by their own builds, held for the publish-to-main ride.
- **Freedom of movement** (Howard 18:38): audited, then fixed. Airspace: no
  restriction structure exists anywhere in the flight code — no no-fly zones,
  no TFRs, no locked sectors; Fly's only boundary is the world edge. All four
  company fields are on-grid, so airport-to-airport flight is unimpeded by the
  map layer. Roads: driving was never class-locked (stepCar is free
  kinematics; soft ground slows you, nothing walls you), but the Drive spawn
  snap only started you on classes 1–4 — it now takes every class the tile
  service serves (1–5, interstates to service roads). Paths, stairs and bike
  trails are not in the road data at all (the service's own line, unchanged).
  Walk's spawn snap (class 3) is a starting convenience only; walking itself
  is free everywhere.
- **Balloon mode** (Howard 18:38, "next to fly"): kc-balloon.js — a pure,
  tested physics module. Burner (Space) buys altitude, vent (C) spends it, a
  cooling envelope settles; the wind is a deterministic layered field that
  veers and strengthens with height, so altitude is the steering. Take off and
  land on open ground. Intercity legs at balloon pace are hours at real scale —
  the Trip selector and Places remain the fast travel.
- **Waterways** (Howard 18:41, "travel all waterways"): the tile service now
  carries Census TIGER hydrography (Hydro/MapServer areal + linear) alongside
  the roads: areal outlines at true widths (rivers, lakes, reservoirs, bays;
  swamp/marsh H3040 excluded — water on the map, not water a runabout
  travels), rings clipped to each tile; named streams without an areal
  outline carry a stated width (46 m rivers, 14 m creeks — the map's
  convention, named as such). Tile cache key rolled to v=2. The client draws
  water at the level the terrain gives it and floats the Boat mode on exactly
  that surface (kc-boat.js): shores beach the boat (S reverses off), bridge
  decks pass overhead — mast clearance is not modelled. Travelable today:
  the Missouri River (verified live in the KC riverfront tiles), the
  Mississippi at St. Louis, the Kansas River, Lake Michigan's shore, and
  Oklahoma's rivers/lakes wherever the federal data draws them. Obstructions,
  named: the Missouri main stem KC→St. Louis has no locks or dams (wing dikes
  exist in life, not modelled); on the Mississippi, Melvin Price Locks & Dam
  (Alton) and Lock & Dam 27 (Granite City) stand in the reaches the river
  runs — lock transit is not modelled and the river stays travelable through
  those reaches in-sim; that simplification is recorded here, not hidden.
  Cars are not buoyed: driving into a river is still driving on the riverbed
  terrain — water travel is the boat's mode.
- **Trip selector** (Howard 19:28): one Trip button; three destinations
  (St. Louis, Chicago, Oklahoma City); Kansas City is always the start —
  picking a destination places you at City Hall, Kansas City, with the
  corridor and its road miles named (I-70 ≈250; I-70 + I-55 ≈553; I-35
  359.32 — the frozen route modules' own numbers). No new travel mechanic:
  driving is the game's corridors, Places keeps its jump.
- **Deploy record for this continuation:** top-up 3d6a0939 (population +
  companies, script byte-identical), waterways d025eb7f (script 9992f513 —
  differs from the expansion bundle only in kc-tiles: hydrography + cache
  v=2; a parallel deploy had already shipped the identical bundle at
  01:18:58Z), trip 7c9b27f6. Tiles re-warmed under v=2: 4,865/4,865, 0
  failed. The churn pattern repeated all evening (loop redeploys reverting
  first assets, then the script itself to the pre-Missouri service — STL/
  Chicago/OKC tiles 404'd at 19:14 CST and were restored by the waterways
  deploy): every restore was fold-verified (bundle diff confined to
  kc-tiles; homepage and floor lobby carried verbatim once the storefront
  and radio lanes' newer builds were detected). Durability still waits on
  this tree landing on origin.
- **Pipeline note** (Howard's reference input, 19:13 CST): OSM/Overpass
  extrusion massing and Mapbox 3D Buildings were assessed against this
  service, not adopted mid-build. FEMA/ORNL already supplies footprints +
  heights from one federal provenance chain, fixture-tested and edge-cached;
  a second building source for the same structures would double-draw and
  dual-source the tiles, and Mapbox adds a keyed, billed dependency the
  house rules don't carry. Where OSM could strengthen the map additively:
  an OFFLINE OSM-vs-FEMA freshness diff for Chicago/Oklahoma infill (the
  municipal tables can lag active construction — Howard's own caveat), and
  TerraPrinter-style GLB blockouts as reference for future corridor-town
  set pieces. Both charted, neither built. The parcel-centroid vs
  block-polygon split the note calls for is the split the service already
  implements: NAD address points are the pins, FEMA polygons are the massing.
