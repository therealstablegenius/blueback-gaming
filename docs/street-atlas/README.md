# Blueback street inventory v5 • 2026-12-21

The five city CSVs retain **1,453 source-name records**. v5 counts **1,451** distinct identities (two names on identity hold), 549 short of 2,000. See the v5 section for the 383 offline source streets. The table below preserves the previous v4 milestone. Continue toward 4,000 and successive 2,000-street milestones only within mapped playable footprints. No game boundaries were expanded. The v4 batch's 134 locally sourced streets were a separate measure, as are the 52 simplified labels/decks. No street is certified end to end for navigation.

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
