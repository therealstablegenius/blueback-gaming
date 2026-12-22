# Blueback street inventory v4 • 2026-12-21

The five city CSVs have **1,453 distinct street identities**, 127 more than v3's 1,326. The remaining gap to 2,000 is 547. Continue toward 4,000 and successive 2,000-street milestones only within mapped playable footprints. No game boundaries were expanded. The 134 locally sourced streets are a separate measure, as are the 52 simplified labels/decks. No street is certified end to end for navigation.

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
