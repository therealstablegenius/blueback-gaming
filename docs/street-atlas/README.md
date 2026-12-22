# Blueback street inventory v3 • 2026-12-21

Combine ldn.csv, kc.csv, stl.csv, como.csv and jc.csv by street_key. The 1,326 street identities include 135 additions since v2. The next targets are 2,000, 4,000 and successive increments of 2,000. The first gap is 674. Keep the existing game boundaries. The 92 offline streets with source geometry are a separate measure. No street is certified end to end for navigation.

| Area | Identified | Added | Offline sourced streets | Simplified links only |
|---|---:|---:|---:|---:|
| London |742|46|3|20|
| Kansas City including routes |178|89|89|0|
| St. Louis |151|0|0|10|
| Columbia |142|0|0|11|
| Jefferson City |113|0|0|11|

The legacy city layers use positive-length intersection with each osmBbox in truth-ave-city.js. Municipality is the game city, with Greater London grouped together. Directionals are retained. Spelling, punctuation, suffixes, ordinals and coincident aliases are grouped. Exclude fictional streets, grade-separated controls, individual lanes and uncertain aliases from new counts. A street can recur across spaces. Keep the individual associations. The release uses game positions only.

## London

New evidence includes 35 named service roads and 11 named walking streets. Walking additions require an explicit Street, Road, Avenue or Lane name. Sidewalks, crossings, area polygons and ways tagged private or no access were excluded. No promise of driving access is implied. Other named courts and passages remain candidates. The four retained approximate bridge profile associations plus Blackfriars and Southwark do not certify bridge geometry.

Duncannon Street, Whitehall Court and Whitehall Place were previously identified. Nine surface ways now supply 32 local segments before streaming, with source IDs suppressed on reimport. The HUD, minimap and building exclusions use the same segments. Traffic permissions and lane geometry have not been established. London Bridge Street includes elevated geometry and is outside this surface-only change.

At ten points per source segment, the offline mobile baseline had 172 of 320 positions obstructed and no exact names. After the change, desktop and touch Chromium agreed on zero obstructions and 319 exact labels. The shared node at 51.506257, -0.1243271 displayed Whitehall Court on both streets. Each street was sampled directly on the HUD. The phone INFO panel and desktop expose attribution. Rerun the London local streets test in test-truth-ave.mjs before changing this layer. Full navigation, live streaming availability, overpasses and the earlier 332 real bridge-route obstructions remain open.

London data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright . London-derived database available under ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ . [BBBike London extract](https://download.bbbike.org/osm/bbbike/London/London.osm.pbf) dated 2026-12-19 UTC, MD5 8d97720ef5216bb37d6a93a77f3755e6. Individual way IDs and reference positions are in the CSVs. Road geometry for the three bundled streets is in truth-ave-atlas.js.

## Kansas City

Truth Ave has 89 centerline names, including ten reused by Prospect. Date Night on the Paseo has 42, 22 and 20 route overlaps on paseo, plaza and pnl. She Devil has 1, 21, 14 and 2 on keys, car, bike and truck. Never sum those counts. Only 89 new names qualify outside the prior set. Oracle is a stylized association only.

The route pass replayed the centripetal Catmull-Rom splines, sampling step, normals and asphalt half-widths from paseo.js and she-devil.js. Each footprint is a union of adjacent ribbon quads in longitude and latitude. Only named TIGER S1400 and S1200 lines with a clipped part longer than 0.00006 degrees were considered. Additional ambiguous overlaps such as W 21st and W Pennway are withheld. An overlap is a geographic identification, not proof of a rendered turn or a road the vehicle follows. No additional buffers were used. The two water and air missions do not qualify.

The five city frames use game metres east and south of the corresponding profile anchor. Other frames are mission-specific local game coordinates with the same squeeze as the game. overlaps.csv records v3 reference points by source and space, including reused identities. Its rows are evidence only. Do not add them to the count.

US Census Bureau TIGER/Line Roads 2025, source URLs and LINEARIDs in the tables. Missouri NAD83 coordinates are treated as approximate WGS84 at game scale. These are map references without independent municipal or field survey certification. I-70, Bullet and Estates remain separate pending route alignment. Interiors, private scenery, water, fictional road networks and board games supply no additional real street counts.
