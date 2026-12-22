# Blueback street inventory v14 • 2026-12-22

The five city CSVs plus the I-70 route inventory retain **5,484 source-name records**. v14 counts **5,482 distinct identities**, with two disputed names still on hold. The 2,000 and 4,000 milestones are passed; the next rolling milestone is 6,000, with **518** remaining. **684** identities retain bundled source geometry. The Kansas City live-grid system source-maps all 4,168 counted Kansas City identities at runtime; after removing its 89-identity overlap with the bundled set, **4,763** counted identities have bundled or live source geometry in gameplay. The 4,079 KC live-only identities depend on TIGERweb availability and have not received the retained local browser suite; a separate read-only production spot check covered 12 spatially distributed additions. All prior evidence remains. No approved playable boundary was expanded and no player/device location was read.

**Correction, 2026-12-22:** the first v13 conversion mapped latitude to +z. With east as +x and y up, +z is south, so every I-70 bend was drawn as its mirror image. `gamePointAtMile` and its generator now use north = -z, and the `game_z_m` values in `i70.csv` and `v13-route-checkpoints.csv` have the opposite sign. Longitudes, latitudes, mileposts and distances are unchanged.

**Drawn curve, 2026-12-22:** a mile of I-70 is drawn as 55 m, which made the sharpest real bends tighter than the road is wide, so the lanes folded. The drawn centreline is now eased to a 28 m minimum radius (the rail ends at 22.4 m). The same turns, in the same order and direction, are spread over a longer stretch. It leaves the map position by at most 30.4 game metres (mile 249.94) and the map heading by at most 45.2° (mile 2.0). `game_x_m` / `game_z_m` in `i70.csv` and `v13-route-checkpoints.csv` are the drawn positions; the checkpoints keep the converted map position in `map_x_m` / `map_z_m`. The GPS readout, mileposts, longitudes and latitudes stay on the MoDOT line.

Historical v4 snapshot:

| Area | Identified | Added in v4 | Offline sourced streets | Simplified links only |
|---|---:|---:|---:|---:|
| London |869|127|45|20|
| Kansas City including routes |178|0|89|0|
| St. Louis |151|0|0|10|
| Columbia |142|0|0|11|
| Jefferson City |113|0|0|11|

Combine ldn.csv, kc.csv, stl.csv, como.csv and jc.csv using street_key. overlaps.csv is evidence only, never a count. All v3 keys and prior evidence are retained. Source dates, source IDs, URLs, reference positions, game coordinates and verification status are recorded. A mapped name or passing sample is not whole-street certification.

## v4 • London first

The cached 2026-12-19 London extract was re-clipped to the current profile. Public named street-like courts, alleys, passages, yards, places and access roads were reviewed for distinct identity. A qualifying clipped line had a positive length and at least 0.00012 degrees of aggregate named linework. Excluded private/no/customers access, indoor roads, grade-separated paths, area polygons, generic sidewalk/crossing/path controls, parking/driveways, uncertain compound grounds and aliases. Covered building passages are identification only, not pavement. The new 127 comprise 107 named walking streets and 20 named access streets. They are not yet integrated. Each new identity has its source way and all qualifying IDs plus clipped reference evidence.

The 42 previously identified surface streets bundled in this batch use 64 real source ways (245 segments before short-segment handling) on existing ground near Waterloo, Southwark and Tower Bridge. Together with the v3 layer they form 45 London street names. No elevated structures were flattened. Queenhithe was withheld after two remaining obstructions. Cooper's Row spelling variants were held out of this geometry batch, not counted twice. The added geometry is restricted to previously identified streets with surface road tags and source points inside the existing game box. Source coordinates preserve their original precision; game pavement width remains a 9 m modeling approximation. Live fetch avoids double paving the same way IDs.

The source geometry is used for pavement, HUD lookup, minimap and building exclusions. Three newly mapped shared-vertex junctions (Little Essex Street/Essex Street, Exton Street/Secker Street, Vine Yard/Sanctuary Street) now show the nearest mapped cross street within 180 m on the current local street. The junction detector does not infer crossings from lines on different levels. The London HUD and minimap use the simulated character or vehicle position instead of the interpolated view pose. No device GPS is accessed.

At five interior sample points per segment, the preceding public source snapshot had **367/1,225 collisions and 0/1,225 correct labels** on the retained batch. The candidate returned 1,225/1,225 correct names and no collisions in both desktop and touch-emulated Chromium with external requests blocked. A broader 43-name trial had 376/1,255 initially obstructed; Queenhithe's two residual failures account for the withheld name. See the new browser probe `deploy/check-london-streets.py` and per-street audit `v4-samples.csv`. These samples establish local centerline clearance and reference labels, not road legality, exact widths, actual buildings, all turns, or surveyed GPS accuracy. Offline loading was tested using disposable local sessions. Both desktop and touch passed the three junction HUD checks, exact six-decimal simulated position, and the Doon Street walking (15.226 m) and driving (6.806 m) kernel probes. Release gates passed: 59 root plus 22 mock adapter, 51 nested, 106 release, 5 SaaS, demo, build, browser audio signals. Physical speaker and handset tests were not performed. The 332 outstanding real bridge-route obstructions from prior tests remain open.

## v4 • other areas and routes

All four Missouri city boxes were rescanned using the cached 2025 TIGER/Line county files. Five coincident labels were retained as aliases rather than counted again: Shelley Ave / N Highland Ave, Mary Lou Williams Ln / Mary Lou Williams Dr, Biddle Pl / Biddle St, Ross Pl / Phipps St, Union St / Union Ave. The evidence includes source LINEARIDs and clipped reference positions. Columbia's five named walkway candidates require street classification evidence; ramps, highway route-number duplicates, and restricted service roads were not promoted. The KC route overlaps and other established associations below remain unchanged. I-70's interpolated mile anchors, the Bullet rail route, and Estates' private exterior/terrain require independent mapped-footprint verification before counting additional streets. No other confirmed new playable street footprint was discovered in this pass. Remaining shortfall requires additional qualifying public streets within existing bounds, independent municipal records, or Howard-approved expanded map coverage.

## v1–v3 retained methodology

The legacy city layers use positive-length intersection with each osmBbox in truth-ave-city.js. Municipality is the game city, with Greater London grouped together. Directionals are retained. Spelling, punctuation, suffixes, ordinals and coincident aliases are grouped. Exclude fictional streets, grade-separated controls, individual lanes and uncertain aliases from new counts. A street can recur across spaces. Keep the individual associations. The release uses game positions only.

## London

v3 evidence includes 35 named service roads and 11 named walking streets. Walking additions require an explicit Street, Road, Avenue or Lane name. Sidewalks, crossings, area polygons and ways tagged private or no access were excluded. No promise of driving access is implied. Other named courts and passages remain candidates. The four retained approximate bridge profile associations plus Blackfriars and Southwark do not certify bridge geometry.

Duncannon Street, Whitehall Court and Whitehall Place were previously identified. Nine surface ways now supply 32 local segments before streaming, with source IDs suppressed on reimport. The HUD, minimap and building exclusions use the same segments. Traffic permissions and lane geometry have not been established. London Bridge Street includes elevated geometry and is outside this surface-only change.

At ten points per source segment, the offline mobile baseline had 172 of 320 positions obstructed and no exact names. After the change, desktop and touch Chromium agreed on zero obstructions and 319 exact labels. The shared node at 51.506257, -0.1243271 displayed Whitehall Court on both streets. Each street was sampled directly on the HUD. The phone INFO panel and desktop expose attribution. Rerun the London local streets test in test-truth-ave.mjs before changing this layer. Full navigation, live streaming availability, overpasses and the earlier 332 real bridge-route obstructions remain open.

London data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright . London-derived database available under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ . [BBBike London extract](https://download.bbbike.org/osm/bbbike/London/London.osm.pbf) dated 2026-12-19 UTC, MD5 8d97720ef5216bb37d6a93a77f3755e6. Individual way IDs and reference positions are in the CSVs. Road geometry for the bundled streets is in truth-ave-atlas.js.

## Kansas City

Truth Ave has 89 centerline names, including ten reused by Prospect. Date Night on the Paseo has 42, 22 and 20 route overlaps on paseo, plaza and pnl. She Devil has 1, 21, 14 and 2 on keys, car, bike and truck. Never sum those counts. Only 89 new names qualify outside the prior set. Oracle is a stylized association only.

The route pass replayed the centripetal Catmull-Rom splines, sampling step, normals and asphalt half-widths from paseo.js and she-devil.js. Each footprint is a union of adjacent ribbon quads in longitude and latitude. Only named TIGER S1400 and S1200 lines with a clipped part longer than 0.00006 degrees were considered. Additional ambiguous overlaps such as W 21st and W Pennway are withheld. An overlap is a geographic identification, not proof of a rendered turn or a road the vehicle follows. No additional buffers were used. The two water and air missions do not qualify.

The five city frames use game metres east and south of the corresponding profile anchor. Other frames are mission-specific local game coordinates with the same squeeze as the game. overlaps.csv records reference points by source and space, including reused identities. Its rows are evidence only. Do not add them to the count.

US Census Bureau TIGER/Line Roads 2025, source URLs and LINEARIDs in the tables. Missouri NAD83 coordinates are treated as approximate WGS84 at game scale. These are map references without independent municipal or field survey certification. I-70, Bullet and Estates remain separate pending route alignment. Interiors, private scenery, water, fictional road networks and board games supply no additional real street counts.

## v5 — all five city profiles, 2026-12-21 CST

Inventory records remain **1,453**; the conservative distinct milestone is now **1,451** (549 short of 2,000). Two prior source names are held from the count, not deleted: the full Adell Pl geometry coincides with part of Arthur Pl (St. Louis); the full W Allison Rd geometry coincides with part of Schmidt Way (Jefferson City). The overlapping names and source IDs are retained in the five CSVs pending independent municipal street-name/segment confirmation. Both paired geometries were withheld from the pavement batch. No new distinct identity is claimed by mapping an already identified name.

| City | Counted identified | New offline source streets | Total offline source streets |
|---|---:|---:|---:|
| London |869|70|115|
| Kansas City (incl. route overlaps)|178|0|89|
| St. Louis|150|48|48|
| Columbia|142|74|74|
| Jefferson City|112|57|57|
| Total|1451|249|383|

There are 1,068 counted identities without locally bundled road geometry. The 52 existing approximate arterial/deck associations remain approximate; no city has end-to-end surveyed navigation certification.

### Scope and sources

Current main and live build `ec0acf1d2975265a4fb29decc8790a4aaf95faef` were checked first; the recent Paseo rendering changes are preserved. London was selected and sampled first from the same dated BBBike OSM extract and exact existing profile box, then all three Missouri city profiles were matched to 2025 U.S. Census TIGER/Line county road records (St. Louis City 29510, Boone 29019, Cole 29051). The source URLs, IDs, dates, reference coordinates and names remain in the inventory; `v5-samples.csv` links each new in-game mapping to the exact integrated source line IDs. The new source vertices are in `truth-ave-atlas.js` and `local-city-streets.js`.

London candidates were wholly inside the existing map box, named public surface roads, excluding covered, tunnel, bridge, layer, private and arterial definitions. For Missouri, only previously identified named S1400 local roads fully inside the existing boxes were selected, excluding the current arterial labels, bridge/ramp names and out-of-box parts. The TIGER source lacks lane widths and levels; game width remains a 9 m approximation, and the sample checks do not certify route permissions or all grade crossings. Coincident Ross Pl/Phipps St linework is paved once, and Sullivan spelling variants share a street identity. Confirmed source-name aliases remain evidence, not added street totals.

### Gameplay and local test results

The retained 249-street batch contains 11,215 sampled centerline positions (five interior points per source segment). On the preceding source snapshot, all 11,215 labels were missing or incorrect, and 2,423 positions were obstructed. The candidate uses the same bundled source geometry for pavement, nearest name, shared-vertex junctions, minimap, building exclusion, and ground collision clearance. For the Missouri profiles the HUD and map now read actual simulated character/vehicle positions rather than a camera interpolation. OSM live streaming suppresses named duplicate local Missouri roads; the London source IDs retain the existing suppression. No device GPS was used.

Withheld: Poplar St (Union Station shed), Cherry St (food-stop collision), E State St (existing mission landmark collider), Adell Pl/Arthur Pl and W Allison Rd/Schmidt Way (conflicting source names on coincident geometry). No mission structures were removed. Approximate arterial alignments, bridge levels, lane rules, actual buildings, intersection turn connectivity and I-70 stationing remain outstanding. The previous 332 London bridge-route obstructed samples are not represented as resolved. KC Truth Ave's existing 89 names and Paseo/She Devil overlap evidence remain intact; other driving, rail, water, private/interior and fictional spaces have no newly established real-street identities. Exact independent map checkpoint offsets, physical-device testing and live provider streaming remain unverified.

### New highway spaces on main

The Last Exit now has US, continental Europe and Britain routes (27 mission scenes, 24 inter-city legs). The latest code uses periodic sine bends and city-to-city coordinate interpolation, not a source-backed road polyline. It previously labeled the bearing to the next city as heading; it now labels it as an approximate destination bearing, and the intro discloses schematic compressed drives. The unused device-location tracker was removed from the game's GPS module (no prior call to start it was found). All 24 route legs retain their existing story, distances and road labels, and a pure regression covers route readouts and endpoint arrival. No new street identity is counted from these labels until an actual road footprint, source geometry and route stationing can be checked. No map expansion is implied.

### Local validation

The desktop and touch-emulated Chromium runs each returned 11,215/11,215 correct names, zero sampled collisions, and WGS84 round-trip error below 1e-9 degrees. The 89 KC Truth Ave identity reference positions also returned 89 correct labels and zero sampled obstructions in each mode. Walking and driving kernels advanced along four newly mapped road segments (Rushworth Street, Cerre St, Gentry Ave, N Chestnut St) with the correct street retained; each walking probe moved 15.226 m and each driving probe moved approximately 6.80 m. The previous London v4 1,225-point regression, three junctions and Doon Street motion passed on desktop and touch again. These are local simulations, not physical survey or device GPS.

Sequential release gates passed: 76 root tests, 22 mock adapter checks, 51 nested tests, demo, 108 release tests, 5 SaaS tests, full casino build and browser audio signal check. Physical audio playback is not verified.

The concurrent Prospect graphics release advanced main to `501139d30fbf0347837600c78738e42397c8935e` before the push. The v5 batch was reapplied to that exact snapshot. The two shared files (build asset list and release tests) were merged without replacing the new Prospect entries. All other changed files, including the gameplay browser-tested modules, were verified byte-identical to the previous tested candidate. Rebuilt gameplay assets were also byte-identical. The rebased release suite passed 109 tests.

## v6 — London crossings and bounded centerlines, 2026-12-22 CST

| City | Counted identified | New identified | Newly source-mapped | Total source-mapped |
|---|---:|---:|---:|---:|
| London |877|8|114|229|
| Kansas City (incl. route overlaps)|178|0|0|89|
| St. Louis |150|0|59|107|
| Columbia |142|0|51|125|
| Jefferson City |112|0|33|90|
| Total |1459|8|257|640|

819 counted identities have no bundled source centerline. The newly identified eight London names have current OSM line evidence inside the existing box and independent municipal/TfL naming evidence in [v6-identifications.csv](v6-identifications.csv). These are Shorter Street (restricted bus/cycle route), Dark House Walk, Huggin Hill, Old Fish Street Hill, English Grounds, Hop Gardens, Hanseatic Walk and Salisbury Square. No new driving access is inferred. Fish Wharf was held because the eligible surface portion fell below the established minimum length. Source IDs, reference coordinates, associated game spaces and evidence dates are in the CSVs. The [overlaps.csv](overlaps.csv) rows are witnesses only, not additional street identities.

### Corrected Thames crossings and city approaches

London first: source primary-road ways for Waterloo and Southwark bridges, and named Lancaster Place, Queen Street Place and Southwark Bridge Road approach portions, now replace the former straight Waterloo profile arterial and two north–south deck rectangles. The 47 source ways use the 2026-12-19 BBBike extract documented above. Waterloo's directed carriageways use approximate 12 m widths; Southwark and linked bridge approach ways use 20 m, ground approaches 9 m. Drawn decks and railings follow the source vertices. The minimap and HUD use actual line segments rather than a deck rectangle, and river collisions are cut by closely spaced narrow source-band rectangles. Queen Street Place has a short ground approach overlapping the schematic water; a narrow source-aligned pavement and clearance replaces that obstacle. No bank geometry or building structures were removed. Elevations, full bridge deck widths, actual flow direction, one-way enforcement, the underlying Thames water outline and other five bridges remain approximate. These are not surveyed bridge elevation or route rules.

The remaining candidate source lines were spatially clipped to the existing four city boxes, preserving original interior vertices. London excluded bridge, tunnel, area, covered, restricted and graded roads from the surface batch and prioritized bridge approaches. Missouri used named local S1400 TIGER lines (2025). Mapped examples include parts of previously identified names as far as the existing boundary only. New source points, IDs and per-name sample totals are in [v6-samples.csv](v6-samples.csv). Prior local geometry, KC reference checks and route evidence remain.

Withhold Queenhithe, S 18th St, Convention Plz, N Memorial Dr, N 4th St, Dickson St, Morgan St and Washington St: remaining river or mission-landmark collisions, or coincident names (Convention Rd/Plz, New Haven/Dickson St). No existing landmark or mission collider removed. The v5 identity holds are unchanged.

The St. Louis city centerline dataset (City Streets; [city data catalog](https://www.stlouis-mo.gov/data/datasets/dataset.cfm?id=68), [314maps mirror dated 2026-08-05](https://research.taylorgeospatial.org/314maps/datasets/streets.html)) was obtained in bulk for an independent name check: 1,316 bounding-box records, with 30 unmatched raw labels including blank/unnamed, ramps, interstate designations, vacated streets and aliases. Examples of spatially coinciding source names: Hogan Ave/Hogan St, Long St/Long Way, Plum St/Cerre St, N Twentieth St/N 20th St. Municipal Adell Pl OBJECTID 7005 coincides with both TIGER Adell and Arthur portions; the name conflict is not resolved for the complete segment. Clamorgan Alley (OBJECTID 17091, confirmed by the local Laclede's Landing history) is a candidate, not counted or bundled pending confirmation of reuse terms for the municipal geometry. The newer Columbia CATSO layer is a planning network with future as well as existing roads; no unconfirmed planned roads added. Overpass and its mirror failed to supply usable data for all four Missouri boxes; the guessed BBBike Missouri city endpoints returned 404, so the cached TIGER sources remain the basis. No new map footprint inferred from the provider failures.

### Validation

Before v6, 14,535 retained new source samples had 5 correct labels and 2,011 obstructions. The final desktop and touch Chromium runs exercise the full local inventory: 10,220 London positions (including 480 crossing/approach positions), 89 KC reference positions, 6,485 STL, 6,785 Columbia and 3,645 JC, totaling 27,224 per mode. Each must be labeled correctly, unobstructed and round-trip WGS84 within 1e-9 degrees. Gameplay walking/vehicle motion and HUD coordinates use only simulated local positions. Sample tests do not prove physical survey offsets, whole-street connectivity, lane permissions, overpasses, actual device rendering or live provider health. Re-run `python deploy/check-street-v6.py` after a build, with local Chromium and external requests blocked. The original 1,817-point all-seven-bridge OSM obstruction audit was repeated on desktop and touch: **332 previously obstructed → 23 still obstructed**, all 23 on Tower Bridge (prior 219 Waterloo and 90 Southwark obstructions now cleared). An intermediate prior snapshot had even had 26 additional Blackfriars obstructions; those were absent in this run. The [v6-bridge-points.csv](v6-bridge-points.csv) records all source IDs, WGS84 positions and observed before/after blockage. The other five bridge geometries and their access rules remain schematic, even when samples are passable. The test now requires no obstructions on the six other crossings and no increase in the known Tower Bridge count. Local visual inspection also showed the source-aligned diagonal Waterloo roadway/minimap on desktop and touch; low-quality procedural scenery is not field-surveyed or photorealistic.

All previously mapped spaces outside the five Truth Ave profiles retain their recorded limitations. Last Exit legs, I-70 approximate stationing, Bullet and Estates are not promoted to road-aligned geometry; private, interior, orbit and cave environments are not public real-world street footprints.

The concurrent cave/prison release (commit `61b64eb59f406381dde3f687b7d89cff28625e8e`) was reviewed before this batch; the cave world, cave kit, Prison Sim, Prison Werewolf and orbit stages use procedural local scene coordinates, not verified georeferenced public streets. They are not applicable to the street count. The batch was reapplied without replacing any of those changes; the tracker retains both releases.

The sequential gates on the rebased release snapshot passed 99 root tests, 22 mock adapter checks (zero real transfers), 51 nested tests, 110 release tests, 5 SaaS tests, the five-settlement demo with tampered export refused, full casino build, and local browser audio checks. Neither the new streets nor the casino checks touched any real player accounts. Physical audio playback is not proven.

## v7 — Tower Bridge and Missouri source recovery, 2026-12-22 CST

| City | Counted identities | New identities | Locally source-mapped | Identified without local source geometry |
|---|---:|---:|---:|---:|
| London |877|0|232|645|
| Kansas City (incl. route overlaps) |178|0|89|89|
| St. Louis |153|3|107|46|
| Columbia |144|2|125|19|
| Jefferson City |112|0|90|22|
| Total |1464|5|643|821|

**536** short of the 2,000 milestone. The two v5 identity holds remain excluded; 1,466 inventory records, not 1,466 distinct identities. The five additions are documented in [v7-identifications.csv](v7-identifications.csv): Clamorgan Alley, Collins Alley, Jonas Hubbard Street, Short Street and Artist Alley. These source-backed names intersect the existing playable city boxes and have independent street-name evidence. They are identifications, not new pavement or certified driving permission. All prior names and individual map-space associations remain.

The complete [Geofabrik Missouri OSM extract](https://download.geofabrik.de/north-america/us/missouri-261221.osm.pbf) (OSM timestamp 2026-12-21T21:22:51Z, 202,483,768 bytes; SHA-256 bc8f614a110001cdc2e3be3c837ea503cdce6f36aeb5cc8050e5edafe2cc0f0d) was recovered via bounded byte ranges after truncated provider responses. It decoded successfully and was clipped against the existing four Missouri city boxes: 437 KC, 1,264 STL, 360 Columbia, 347 JC named source ways. These are way counts, not street counts. After name normalization, 10/26/33/10 raw unmatched candidate labels respectively were spatially checked against the TIGER inventory. Coincident names, directional variations, cemetery/service access, private campus streets, trails, and unresolved street classifications are withheld. Examples include Benton Plaza/Benton Plz, N College Street/N College Ave, Tiger Avenue/Maryland Ave and East Campus Loop (historic city index describes it as private). Only the independently corroborated five new identities count. Municipal geometry was not copied; coordinates come from the licensed OSM extract. Missouri OSM data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright , ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ . Per-way provenance and coordinates are in the five inventory files and overlaps evidence.

London first: 40 previously unmapped clipped OSM ways (6 Tower Bridge, 8 Tower Bridge Approach, 26 Tower Bridge Road), adding source geometry for three previously counted names. The name transitions are supported independently by [TfL location schedule](https://content.tfl.gov.uk/tfl-lane-rental-scheme-schedule-of-locations-01042018..pdf#page=54), [TfL road order plan](https://tfl.gov.uk/api/document/1diiannex2plansofroadstoordermadebylavenderj.pdf?id=585bd2b4-cf99-4beb-a820-e36924660c81&type=document#page=8) and [Tower of London bus map](https://content.tfl.gov.uk/bus-route-maps/tower-of-london-a4.pdf#page=1). No TfL geometry was copied. The bundled London source retains its v6 BBBike timestamp and attribution. The bridge deck and Gothic tower openings are oriented to the actual source centerline and two mapped building passages, replacing the old straight approximate Tower Bridge/Approach. Deck and approaches use approximate 12 m/9 m game widths and flat elevation; covered southern railway portion and grade-separated approaches withheld. [v7-samples.csv](v7-samples.csv) identifies exact integrated ways and 545 additional sample positions.

The fictional relay-spire decoration had blocked a newly mapped bridge sample: its mesh, label, keep-clear area and collider now move together to a nearby clear lot without moving the mission waypoint. Issue #44: Burning Spear business-row colliders obstructed Tavistock Street, N 3rd Street and Waugh Street on prior main. The intervening main commit 14ad82084f4052cd7d18f30c7742b2b0f6674a11 added two shops and neon business pylon; the fix preserves all six shops, pylon, labels, lighting and tunnel entrance, relocates the row as a unit only when necessary, and ties the interactive tunnel location to its visible door. Fictional business names never count as streets. The original mission marquee/radio and waypoints remain in place.

Seven bridge reference point sets, all five city offline map footprints, round-trip game-coordinate conversion, actual simulated walking and driving, and business-row clearance are regression checked by deploy/check-street-v6.py. The 1,817 old bridge sample coordinates remain in v6-bridge-points.csv; v7 requires zero blocked points rather than allowing 23 on Tower Bridge. The complete local sample suite covers 27,769 positions per mode, including the new 545; these checks are not independent field-survey offsets or exhaustive street connectivity certification. Other bridge name/level transitions and route navigation still need independent evidence, and source provider availability, physical devices and real lane widths remain unverified. The 821 without local source geometry include route-overlap-only and approximate-profile associations. Other driving, water, rail and procedural areas retain their previous limitations; Long Swim, SS Blueback interiors, courtroom and dungeon do not qualify as public city-street footprints. No map boundary was expanded, no player/device GPS collected, and no production gameplay performed.

Final rebased release candidate (14ad82084f4052cd7d18f30c7742b2b0f6674a11) passed 106 root tests, 22 mock Peer Pay checks, 51 nested tests, 110 release tests, 5 SaaS tests, the disposable five-settlement/tamper-refusal demo, full casino build and browser audio suite (signal only). Desktop and touch each passed all 27,769 positions with the exact street label, zero obstruction, WGS84 round-trip below 1e-9 degrees, and walked/drove the source Tower, Waterloo and Southwark segments; all 1,817 original bridge samples now have zero reported obstructions (332 in the early baseline, 23 after v6). All six business colliders and entrance clearance passed in every city and mode; the London tunnel prompt was also confirmed in both local browser modes. Local screenshots confirm Tower Bridge road/tower rendering and the map marker; the stylized scenery and introductory overlays still limit visual fidelity, not a claim of photo-realistic or survey-grade simulation. No physical playback or device GPS verification.


## v8 — independent London road check and bridge approaches, 2026-12-22 CST

| City | Counted identities | New identities | Locally source-mapped | Without local source geometry |
|---|---:|---:|---:|---:|
| London |884|7|255|629|
| Kansas City (incl. route overlaps) |178|0|89|89|
| St. Louis |153|0|109|44|
| Columbia |144|0|125|19|
| Jefferson City |112|0|90|22|
| Total |1471|7|668|803|

529 more distinct streets needed. The seven new London identities are Keppel Row, London Bridge Walk, Gedling Place, Vinegar Yard, Gibbons Rents, St Swithin’s Lane and Creechurch Place. See [v8-identifications.csv](v8-identifications.csv) for dated OSM way IDs, authority records and representative coordinates inside the playable box. The Southwark public highway list (June 2020) corroborates five names and the City of London records corroborate the other two. Gedling Place, Vinegar Yard, Gibbons Rents, St Swithin’s Lane and Creechurch Place also have OS Open Roads records. London Bridge Walk has separate pedestrian/elevated portions and St Swithin’s Lane has access restrictions; these are identifications only. Do not infer permission or flatten them into a driving route. Previously established evidence and both disputed identity holds are preserved. No other space contains newly established public street footprints; the new Underground hub is fictional indoor scenery.

The independent [Ordnance Survey Open Roads](https://api.os.uk/downloads/v1/products/OpenRoads/downloads) October 2026 ESRI release was acquired using four bounded byte-range requests for the complete TQ RoadLink shapefile member set (ZIP member CRC verified; not a complete GB archive hash check). Metadata dated October 26, 2026; archive metadata 585,789,648 bytes, MD5 c3e40128d048db6c0bc022e913144803. Reprojected the TQ road links to WGS84 and intersected with the existing London box, yielding 643 normalized OS names, 617 matching existing inventory names and 26 unmatched labels. Do not count OS links, lanes or aliases. Unmatched labels include restricted sites and possible aliases: Allhallows Lane/All Hallows Lane, Bluelion Place/Blue Lion Place, Hilary Mews/Disney Place, Dibdin/Dibden Row. These are withheld pending distinct identity evidence. OS corroborates OSM; game road vertices still use the dated BBBike extract. Attribution for the independent comparison: Contains Ordnance Survey data © Crown copyright and database right 2026. [OpenData licence](https://www.ordnancesurvey.co.uk/customers/public-sector/public-sector-licensing/copyright-acknowledgments). OSM data © OpenStreetMap contributors, ODbL 1.0; see the original source details above. No nationwide download or survey-grade accuracy claimed.

London first: 199 clipped OSM primary-road ways provide three more corrected road crossings and approaches (Blackfriars Bridge / Blackfriars Road / New Bridge Street; London Bridge / King William Street / Borough High Street; Westminster Bridge / Westminster Bridge Road / Bridge Street). The old two straight profile arterials retain their mission-reference values but are no longer rendered; otherwise their deletion prevented all five cities from initializing (makeCity needs cardinal reference arterials). Existing sentinel and mission paths are preserved, not certified. The decorative bridge decks and labels follow real way vertices; bridge and approach widths and elevation are modeling approximations. Replace London Bridge granite lamp positioning along source alignment. Shared endpoint junctions now expose actual bridge-to-road name changes; no synthetic intersections between different levels. Live flat-surface streaming now accepts only supported ground-level public road classes and excludes tunnels, bridges, covered, restricted or area ways; duplicate bundled IDs and existing profile filters remain intact. This avoids creating planar roads from grade-separated or restricted source data, not a full routing graph.

The 14 additional London surface names and two St. Louis names (S 3rd St and Jonas Hubbard Street) use cached OSM and TIGER source segments, selected only within the existing bounds. No new Columbia, Jefferson City or KC mapping certified this pass: Short Street in Columbia still intersects an existing 18TH_VINE mission collider at four of 20 sample locations, so was excluded from new pavement. Queenhithe and other prior holds remain. No source geometry outside approved boundaries was added. The 25 new locally source-mapped identities have 3,135 retained source-centerline gameplay sample positions. Before the batch: 96 correct HUD names and 446 obstructed positions. In the candidate desktop diagnostic: 3,135 correct names and zero obstructions. See [v8-samples.csv](v8-samples.csv) for per-name source IDs and baseline counts.

Independent [v8-os-checkpoints.csv](v8-os-checkpoints.csv): all 490 midpoints of the newly bundled bridge and approach source segments are compared to nearest independent OS road-link geometry with matching name on approaches, or matching A-road route number on the three bridge decks. Median horizontal map-to-map difference 2.4 m; maximum 14.035 m (New Bridge Street). Blackfriars Bridge median 7.11 m / max 11.0 m; London Bridge 7.22 m / 8.76 m; Westminster Bridge 0.93 m / 1.32 m. OS approach and bridge alignments can represent different carriageway or centerline conventions; distances measure source disagreement in the simulated WGS84 frame, not physical GPS error, lane accuracy, permissions, or actual field-survey offsets.

The concurrent Underground hub/cave-mouth release 9d3d52da64bddf9aa2375b4a6a3aa97ad667dc8e was merged without changing its cave interaction or source files. The new hub is not a public real street; no player physical GPS, transactions or production gameplay used. Remaining needs: survey/source-grade elevation and lane rules, actual Thames outline, independent walking/driving route checkpoints, simulated boundary crossings/reconnects, other schematic arterial corrections, I-70 and Last Exit route stationing, and any future genuinely georeferenced playable spaces.

Sequential tests on the rebased release snapshot passed: 106 root tests, 22 mock Peer Pay adapter checks (zero real transfers), 51 nested tests, 112 release tests, 5 SaaS tests, disposable demo, casino build and local browser audio (signal only). Full local map regression passed per desktop and touch mode: London 13,720, KC 89, St. Louis 6,665, Columbia 6,785 and Jefferson City 3,645, total 30,904 with exact expected labels, no sample obstruction and round-trip error below 1e-9 degrees. The 1,817 original seven crossing coordinates remain unobstructed; actual simulated walk and vehicle kernels exercised six named road bridges, retaining their labels, plus each Missouri surface-profile movement probe. Source-defined connector names at the three new bridge approaches have shared-node regressions. These are local browser checks, not physical-device or field verification.


## v9 — visible streets and source-backed corridor corrections, 2026-12-22 CST

| City/game space | Distinct identified | New identities | Locally source-mapped | Not locally source-mapped |
|---|---:|---:|---:|---:|
| London |884|0|257|627|
| Kansas City Truth Ave/Prospect and route overlaps |178|0|89|89|
| St. Louis |153|0|111|42|
| Columbia |144|0|129|15|
| Jefferson City |112|0|93|19|
| Total |1471|0|679|792|

**529** additional, distinct source-backed street identities are needed for the current 2,000 target. No count padding from road segments, separate signs, aliases, underground interiors, or additional scene associations. Both previous disputed identity records remain excluded. The five city CSVs, overlaps.csv (evidence only) and previous milestone evidence are retained.

### Confirmed street-name defect and asset repair

Howard reported street names weren't updated. The previous build drew street signs on only the original simplified arterials and a few KC main roads; most source-backed local roads had correct GPS/HUD but no 3D street-name plaque. All five city profiles now draw source-aligned world-space signs using the exact rendered road name and centerline candidate, including bridges, Kansas City local roads and newly imported named live surface roads. The sign index selects by nearby 80 m cells, validates name at its location against the same HUD lookup, and uses an 8/14-sprite reusable texture pool; no thousands of textures are allocated. The original schematic profile signage is explicitly labeled APPROX. The copilot now uses the same source-backed location readout in all mapped cities. Signs are designed wayfinding assets, not copies or surveyed positions of actual municipal sign furniture. The visible road/landmark art is still procedural in many locations.

The 86 clipped source ways replace seven isolated straight profile groups:
- London: Great Tower Street and Tower Hill, separate names at their true modeled positions near Tower Bridge.
- St. Louis: North Jefferson Avenue and Chouteau Avenue.
- Columbia: East and West Ash Street; North and South 9th Street.
- Jefferson City: Broadway Street and East/West Capitol Avenue.
- KC: existing 89 source names preserved; visible signs extended to the complete local source layer.

Each way's OSM ID, URL, date, bounded reference coordinates and local asset are in [v9-source-ways.csv](v9-source-ways.csv); the per-name baseline sample evidence is in [v9-samples.csv](v9-samples.csv). London data is from the cached BBBike 2026-12-19 extract; US source paths use the dated complete Geofabrik 2026-12-21 Missouri OSM extract documented in v7. © OpenStreetMap contributors under ODbL 1.0. Existing 2025 TIGER/Line records remain as evidence; this batch does not overwrite those source IDs. Independently matched all 55 clipped London segment midpoints to same-name October 2026 OS Open Roads RoadLinks ([v9-os-checkpoints.csv](v9-os-checkpoints.csv)): Great Tower Street median 2.037 m, maximum 4.172 m; Tower Hill median 1.853 m, maximum 13.419 m. Contains Ordnance Survey data © Crown copyright and database right 2026. These are map-to-map offsets, not field survey or physical GPS accuracy.

A broader diagnostic tested source replacements for all qualifying remaining named arterial groups. London Strand/Fleet/Cannon and Whitehall/Parliament were locally passable, but held because currently hard-coded mission/transit routes still use schematic paths. Other transit/patrol-bound groups were also withheld rather than strand buses or missions on removed streets. Market Street has a remaining OLD_COURTHOUSE obstruction; grade-separated or access-controlled Southwark Street, St Katharine's Way, STL Broadway/Cass/riverfront, Columbia Elm and JC High/Dunklin/McCarty portions are not flattened. N College Avenue had no qualifying matching way. Existing ordinary traffic remains on the retained arterial network; new source roads are not yet certified for autonomous lanes, one-ways, full bus paths, intersections, or route stationing.

### Verification and newly discovered spaces

Before the retained batch, only 75/2,515 new sample positions had the expected road name, and 353 were obstructed. Desktop and touch browser regressions each returned 33,419/33,419 exact centerline/reference labels, zero sample collisions, sub-1e-9-degree WGS84 round-trip error, and the previous 1,817 bridge points remained unobstructed. Six real road bridges and the Missouri city movement probes retained their street names during simulated walking/driving. Tested the generated Three.js sign textures, their source-position labels and bounded pool in all five cities in desktop and touch modes. A separate desktop diagnostic confirmed at least one valid sign candidate for every one of the 679 locally mapped identities (London 257, KC 89, STL 111, Columbia 129, JC 93); visual screenshots included Tower Hill desktop/touch, E 18th St KC, Chouteau Ave, East Ash St and East Capitol Ave. Phone-emulated signs are visible but opening narration can temporarily overlap one; hardware/device display and full frame-rate benchmarks not established.

Reviewed current route table and new games in main at 7c78054371dc and the tracker-only 3c1ab424d6b1 change. Read-only GET checks on 24 playable routes returned HTTP 200: the five city profiles, Prospect, Paseo, She Devil, I-70, Last Exit, Heist, Estates, Bullet train, Diesel, Dive, Paramotor, Underground, Courtroom, Dungeon, Prison Sim, Prison Werewolf, Cave Kit, Cave World, and Crossing. The new Underground, courtroom, dungeon, prison and cave spaces use fictional interior/local axes; Crossing uses marine geometry, not mapped public streets. Route GETs are availability only, not gameplay certification. Existing Paseo, She Devil and Prospect associations remain; Last Exit, I-70, Bullet and other schematic driving/terrain spaces still need source-matched footprints, routing and stationing before adding street identities. No fabricated street counts from new games. Burning Spear relocation work is separately queued by Howard, preserved, and not attempted here. No player physical location, transaction or production gameplay used.

Release gates on the candidate: 106 root tests plus 22 mock peer adapter checks (no real transfers), 51 nested tests, sandbox demo with 5 settlements and tampered export refused, 113 release tests, 5 SaaS tests, full casino build, and browser audio check (signal only; physical speakers not verified). The only concurrent main change was the two queue entries in the tracker; they are retained unchanged.

## v10 — official London identity review and Savoy Row geometry, 2026-12-22 CST

| City/game space | Distinct identified | New identities | Locally source-mapped | Not locally source-mapped |
|---|---:|---:|---:|---:|
| London |892|8|258|634|
| Kansas City Truth Ave/Prospect and route overlaps |178|0|89|89|
| St. Louis |153|0|111|42|
| Columbia |144|0|129|15|
| Jefferson City |112|0|93|19|
| Total |1479|8|680|799|

**521** additional distinct source-backed identities remain to the current 2,000 milestone. The eight additions are Royal Oak Yard, Woolyard, King's Head Yard, Amen Court, Dunster Court, Savoy Row, Hungerford Lane and Treasury Passage. Each intersects the unchanged playable London boundary in the October 2026 OS Open Roads TQ data and has separate official local-government or Parliamentary identity evidence. Exact authority URLs, dates, OS RoadLink IDs and reference coordinates are in [v10-identifications.csv](v10-identifications.csv); the identity rows and WGS84/game reference coordinates are in [ldn.csv](ldn.csv) and [overlaps.csv](overlaps.csv). The two disputed pre-v10 identities remain excluded.

Only Savoy Row is classified as a Local Road by OS and appears in Westminster's traffic-sensitive street list, so it alone receives bundled surface geometry in this batch. The other seven OS links are Restricted Local Access Roads; Amen Court is documented as a private enclave and the Parliamentary Treasury Passage record states no public right of way. They remain identified-only. The game does not infer access, walking, driving, lanes or turn permission from a name. Live London import now suppresses same-name duplicates as well as identical source IDs when a local source line is bundled.

Savoy Row uses two OS RoadLink segments and the same WGS84-to-local transformation as the HUD, GPS marker, collision clearance and street-sign candidate. Its 10 five-point source samples returned 10 correct names and zero obstructions in desktop and touch Chromium. The wider regression returned 33,429/33,429 correct centerline/reference labels and zero obstructions per mode; all 1,817 retained London crossing checkpoints remained clear. Simulated walking and driving preserved the six tested bridge names and the Missouri movement probes. The width and flat elevation are modeling approximations. [v10-samples.csv](v10-samples.csv) records the new road result. Contains Ordnance Survey data © Crown copyright and database right 2026 under the OS OpenData Licence. No player location, device GPS, production gameplay, field survey or routing certification was used.

The batch was based on `ac7f2deefe26c661c6c62ce9fdb1645e76dfdd4e`, preserving the concurrent courtroom architecture/accessibility release. The courtroom is an interior fictional game coordinate space and adds no qualifying public street footprint. Sequential gates passed: 110 repository tests plus 22 mock Peer Pay checks, 51 nested casino tests, five-settlement/tamper-refusal demo, 113 release tests, 5 SaaS tests, casino build and browser audio signals. Physical playback was not tested.

## v11 — deduplicated OS review and official London display names, 2026-12-22 CST

| City/game space | Distinct identified | New identities | Locally source-mapped | Not locally source-mapped |
|---|---:|---:|---:|---:|
| London |896|4|260|636|
| Kansas City Truth Ave/Prospect and route overlaps |178|0|89|89|
| St. Louis |153|0|111|42|
| Columbia |144|0|129|15|
| Jefferson City |112|0|93|19|
| Total |1483|4|682|801|

**517** additional distinct source-backed identities remain to the current 2,000 milestone. The four new names are Abingdon Street, Gatehouse Square, King James Court and Whitehall Gardens. St Mary Axe and White's Grounds were initially flagged by OS as unmatched but were correctly deduplicated against the existing Saint Mary Axe and Whites Grounds records. St Mary Axe, White's Grounds, Dibdin Row and King's Bench Street now use authority-backed display spellings while preserving former source spellings as aliases. Exact authority URLs, dates, OS RoadLink IDs, source spellings and WGS84/game reference coordinates are in [v11-identifications.csv](v11-identifications.csv), [ldn.csv](ldn.csv) and [overlaps.csv](overlaps.csv).

Abingdon Street is a Westminster traffic-sensitive road and receives clipped OS A-road geometry inside the unchanged playable box. White's Grounds was already identified and now receives three OS Local Road links. Gatehouse Square is an OS Restricted Local Access Road associated with a Southwark housing square; King James Court is a Southwark-listed private secondary access road; Whitehall Gardens is a Westminster public garden. Those three remain identity-only and are not paved, routed or presented as public vehicular streets. St Mary Axe keeps its existing OSM surface geometry; only its visible/HUD spelling changed. No access, lane, turn or whole-route permission is inferred.

Desktop and touch Chromium each returned **33,554/33,554** exact source/reference labels, zero sample obstructions and WGS84 round-trip error below 1e-9 degrees. The changed London centerlines contributed 250 samples: Abingdon Street 45, White's Grounds 80, St Mary Axe 75, Dibdin Row 30 and King's Bench Street 20, all exact and clear in both modes; see [v11-samples.csv](v11-samples.csv). All 1,817 retained London crossing checkpoints stayed clear, six named bridge walking/driving probes retained their names, and Missouri movement probes passed. The displayed surface width and flat elevation remain modeling approximations. No player physical location, production gameplay, field survey, real transaction or routing certification was used.

The batch was rebased onto `1d252082eaa45d18a0423566736ab62466e6b297`, preserving the concurrent Prison Simulator graphics/input release. The prison is a fictional interior and adds no qualifying public street footprint. Sequential gates passed: 110 root tests plus 22 mock Peer Pay checks, 51 nested casino tests, five-settlement/tamper-refusal demo, 113 release tests, 5 SaaS tests, casino build, browser map regression and browser audio signals. Physical speakers were not tested. Public deployment verification is recorded in the progress tracker after the guarded release.

## v12 — Waterloo Station Approach and Pear Place, 2026-12-22 CST

| City/game space | Distinct identified | New identities | Locally source-mapped | Not locally source-mapped |
|---|---:|---:|---:|---:|
| London |898|2|261|637|
| Kansas City Truth Ave/Prospect and route overlaps |178|0|89|89|
| St. Louis |153|0|111|42|
| Columbia |144|0|129|15|
| Jefferson City |112|0|93|19|
| Total |1485|2|683|802|

**515** additional distinct source-backed identities remain to the current 2,000 milestone. Pear Place and Station Approach are separately listed by current public-authority records and intersect the unchanged playable London boundary in the October 2026 OS Open Roads TQ data. They are distinct from Pearman Street and from the existing Station Approach Road inventory entry. Exact authority URLs, OS RoadLink IDs, source dates and WGS84/game reference coordinates are in [v12-identifications.csv](v12-identifications.csv), [ldn.csv](ldn.csv) and [overlaps.csv](overlaps.csv).

Pear Place is OS Restricted Local Access Road and remains identified-only. No public access or driving permission is inferred. Lambeth's Waterloo Station Masterplan identifies Station Approach as a vehicular route used by buses, taxis, private hire and service vehicles. Four OS Local Access Road links now provide its source centerline for pavement, HUD name, GPS marker, minimap, street-sign candidates and collision/building clearance. The displayed width and flat elevation are modeling approximations; lane count, flow direction, turn permissions and whole-route public access remain unverified.

Before integration, the 155 five-point source-segment samples showed 35 obstructions and only neighboring or fallback names. After integration, desktop and touch Chromium each returned **155/155** exact Station Approach labels, zero sample obstructions and WGS84 round-trip error below 1e-9 degrees; see [v12-samples.csv](v12-samples.csv). The full retained regression returned **33,709/33,709** exact source/reference labels with zero obstructions per mode; all 1,817 London crossing checkpoints remained clear, and the six bridge plus four Missouri walking/driving probes retained exact names.

The batch was rebased onto the concurrent Crossing release `bcd7217a4853666b915064f065acfadb8ab997fc`; that marine game adds no qualifying public-street footprint. Sequential gates passed: 110 root tests plus 22 mock Peer Pay checks, 113 release tests, 5 SaaS tests, full casino build, browser audio signals, 51 nested casino tests, and the disposable five-settlement/tamper-refusal demo. No player physical location, device GPS, production gameplay, field survey, transaction, physical playback, lane/access certification or end-to-end routing claim was used.

## v13 — measured MoDOT I-70 centerline, 2026-12-22 CST

| City/game space | Distinct identified | New identities | Locally source-mapped | Not locally source-mapped |
|---|---:|---:|---:|---:|
| London |898|0|261|637|
| Kansas City Truth Ave/Prospect and route overlaps |178|0|89|89|
| St. Louis |153|0|111|42|
| Columbia |144|0|129|15|
| Jefferson City |112|0|93|19|
| I-70 Across Missouri |1|1|1|0|
| Total |1486|1|684|802|

**514** additional distinct source-backed identities remain to the current 2,000 milestone. Interstate 70 is counted once, not once per carriageway, exit, sign, segment, city association or game mile. The existing five-city inventory is unchanged. Other routes and newly discovered fictional/interior, rail, marine and schematic driving spaces remain excluded until their playable footprints share verified public-road geometry.

The prior I-70 implementation rendered a synthetic sine curve and displayed five-decimal GPS coordinates from 30 hand-entered anchors with a stated uncertainty of roughly one kilometre. The v13 offline asset is generated from the Missouri Department of Transportation public WGS84 IS layer: eastbound object 388508 / travelway 19 and westbound object 387973 / travelway 3506. It samples both M-enabled travelways at the same normalized game mile and uses their mean as the road centerline. The game's existing 250.06-mile progression, exits, lanes, collisions, city transitions, missions, scoring, audio, play-credit state and optional high-graphics road kit are preserved. The exact inventory row and reference coordinate are in [i70.csv](i70.csv); the generated route and reproducible builder are `axiom0-casino/floor/i70-route.js` and `tools/street-atlas/build-i70-route.py`.

MoDOT source layer: [BaseMap RoadsDynamic / IS](https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1), retrieved 2026-12-22. The service reports WGS84 polylines with M measures; v13 contains 1,002 quarter-mile center samples, not the provider's full vertex set. The runtime extrapolates only for decorative scene content immediately beyond the two route endpoints. Coordinates are map references, not a field survey, device-GPS test, legal lane model or guarantee of current construction geometry.

Verification on the `d00e5b3eb0984313d7e9b9afe243ef6a0045e004` main snapshot passed. Desktop and touch Chromium each matched all ten retained I-70 checkpoints to the bundled MoDOT coordinates and rendered centerline, advanced through actual keyboard/touch throttle input, and completed without page errors. The low-tier procedural road and high-tier road kit both followed the same centerline; the high-tier probe loaded 35 road chunks, 38 near guardrails and 326 far guardrails. Existing exit, city-transition and game-state regressions remained green.

The unchanged five-city atlas also passed its full retained regression in desktop and touch modes: London 14,285, Kansas City 89, St. Louis 7,475, Columbia 7,400 and Jefferson City 4,460, totaling **33,709/33,709** exact labels with zero sampled obstructions per mode. All 1,817 London crossing checkpoints remained clear, the six London bridge movement probes retained their names, and the Missouri movement probes retained Cerre St, Gentry Ave and Riviera St.

Sequential release gates passed: 110 root tests plus 22 mock Peer Pay checks (zero real transfers), 116 release tests, 5 SaaS tests, full casino build, browser audio signals, 51 nested casino tests, and the disposable five-settlement/tamper-refusal demo. No production gameplay, transaction, player/device location, field survey, physical playback, legal lane/access certification or end-to-end navigation claim was used.

## v14 — full Kansas City city boundary and conservative London identities, 2026-12-22 CST

| City/game space | Counted identities | New identities | Bundled/offline source geometry | Live source-mapped names |
|---|---:|---:|---:|---:|
| London |904|6|261|0|
| Kansas City 3D / Truth Ave expanded city |4,168|3,990|89|4,259 source names / 4,168 identities|
| St. Louis |153|0|111|0|
| Columbia |144|0|129|0|
| Jefferson City |112|0|93|0|
| I-70 Across Missouri |1|0|1|0|
| **Total** |**5,482**|**3,996**|**684**|**4,168**|

The 2,000 and 4,000 milestones are passed. Work now rolls to 6,000, with 518 remaining. The totals count a street identity once even when Census supplies spelling variants or it appears in multiple KC districts, and never count segments, lanes, source IDs, addresses or aliases as additional streets. The two prior coincident-geometry identity holds remain excluded. Of the 5,482 counted identities, 4,763 have bundled or live source geometry after removing the 89-identity overlap between those sets. The retained local browser sample suite covers the 684 bundled identities. The 4,079 additional KC live-only identities are mapped by the runtime source pipeline but remain gameplay-unverified and provider-dependent.

Main introduced the fixed Kansas City 3D grid and live-district renderer in `b9e83e3`. The game obtains road centerlines from U.S. Census Bureau TIGERweb Transportation layers 2, 6 and 8, clips them to fixed game tiles and uses the same geometry for the rendered road, nearest-street readout, intersection logic, movement surface and building clearance. v14 intersects those source roads with the Census incorporated-place polygon for Kansas City, Missouri (GEOID 2938000) and then clips them to the unchanged fixed game grid. This covers every menu district, including West Bottoms, without assigning Kansas City, Kansas or another municipality to Kansas City, Missouri.

The reproducible extractor [build-kc-live-inventory.mjs](../../tools/street-atlas/build-kc-live-inventory.mjs) used the current TIGERweb Kansas City polygon and road layers in one bounded bulk pass on 2026-12-22. It required positive-length source geometry inside both the city polygon and fixed game grid, normalizes suffixes while preserving directionals, and retains TIGER layer, OID, MTFCC class, reference WGS84 coordinate and all matching district associations. The source returned 4,259 distinct road-name labels: 253 matched established names or spellings, three were explicit aliases, 13 route/generic controls stayed on hold, and 3,990 were new counted identities. The 253 matching labels resolve to the 178 existing KC identities, so the counted KC total is 4,168, not 4,243. The full evidence is [v14-kc-live.csv](v14-kc-live.csv); [v14-kc-additions.csv](v14-kc-additions.csv) is the exact new-row set merged into [kc.csv](kc.csv). TIGERweb data are U.S. government public-domain data. A runtime tile is cached for one week only when all configured street/building/address sources respond; a partial tile is cached for 60 seconds and retried. This is fault recovery, not offline street availability. The versioned inventory is offline, but the 4,079 live-only KC identities are not yet bundled for offline gameplay.

London remained first in the review. Six addressable names with current authority evidence and positive-length OSM overlap were added: Borough Square, Collinson Walk, Scovell Crescent, Strand Lane, Plantain Place and Collingwood Street. Exact way IDs, authority URLs, dates and reference coordinates are in [v14-london-identifications.csv](v14-london-identifications.csv). They remain identified-only. Footways, steps and private-access lines were not flattened into vehicle roads, and no access permission is inferred. The Low Line was withheld because it is a walking-network brand, Bazalgette Embankment because the source geometry is a named public-space polygon, and St Bride Street because the fresh OSM evidence was an area rather than a clipped centerline. This preserves the established no-padding rule.

The live KC pipeline and its existing isolated fixture cover source failure, partial-tile retry, fixed-grid boundaries, exact 27th & Prospect geometry, intersection lookup, address grouping and collision cleanup. v14 adds inventory regressions for the 4,259 reviewed source labels, 3,990 new KC identities, six London authority records, unique counted identities, fixed-grid and municipal-boundary evidence, and the 16 alias/route/generic holds. A read-only production check against public build `63965916fe00` then sampled 12 additions across the fixed grid: every tile returned the recorded TIGER source, every exact street segment was present, and reference-to-rendered-centerline offsets were 0.000–0.069 metres. The reproducible check is [check-kc-live-samples.mjs](../../tools/street-atlas/check-kc-live-samples.mjs). This is a browser/server geometry signal, not physical device GPS or field-survey evidence. These checks do not establish public access, lane direction, current construction state, whole-street coverage, actual mobile-device playback or field-survey offsets. Production checks remain read-only; all movement and failure tests use local fixtures and simulated WGS84 positions.

After rebasing onto the concurrent drag-racing and cabinet release `63965916fe00`, sequential gates passed again: 147 root tests plus 22 mock Peer Pay checks (zero real transfers), 126 release tests, 5 SaaS tests, full casino build, the browser audio/UI signal suite, 51 nested casino tests, and the disposable five-settlement/tamper-refusal demo. No physical speaker playback or device GPS is claimed.
