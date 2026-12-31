# Blueback street inventory v76 • 2026-12-26 CST (source-reference batch)

**Current main/public build checked:** `a30fa5267caecee8950829036d487845002dac8d`, verified civic v49 (Cloudflare [51983735880](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51983735880) and Azure [51983735833](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51983735833) successful). 21/21 current scene module byte matches, 20/20 read-only route shell GETs, stable build and DEMO_ONLY. The canonical v69 count of 9,581 identities remains unchanged; deterministic WGS84 replay of 9,580 city coordinates and 1,002 I-70 route points passed, no new runtime mapping. London structure/source-edge evidence retained unchanged, no out-of-box promotions. [Live audit](sources/live-v76-audit-2026-12-26.json) · [coordinate replay](sources/coordinate-v76-audit-2026-12-26.json).

**Nationwide v27:** Acquired and independently validated 10/100 North Carolina county archives (Alamance through Brunswick by county FIPS), 35,816 eligible unique LINEARIDs, 35,204 additional vs all prior reference types, 35,805 additional to county-only union. 35,836 county associations, 38,682 line parts, 34,120.629115 km of source-association lengths. Every output vertex checked against independently intersected and transformed raw geometry, plus exact streamed county-union overlap. Retried Georgia 13303, Nevada 32005 and Oklahoma 40067; all remain held. National county-only union 11,497,726 distinct source IDs, 2,606 distinct county archives, 47 states plus DC at least partly sourced, 43 states plus DC archive-complete. No playable identity, runtime or gameplay credit, no grade/access cert. [Coverage v27](us-regions/coverage-v27.json) · [state table](us-regions/state-coverage-v27.csv) · [manifest](us-regions/nc-initial-county-roads-v1-manifest.json) · [independent replay](us-regions/nc-initial-county-roads-v1-validation.json).

**Release gates:** sequential root 487 + 22 mock adapter, release 215 (missing ignored prerequisite on initial run; retry passed), SaaS 5, build, audio browser diagnostic and Genine 20 all passed. London isolated offline desktop and mobile viewport spawn, movement and changing GPS passed; no bridge/road-name transition or driving certification and no physical device output claim. [Gate evidence](sources/gates-v76-2026-12-26.json).

## v75 retained checkpoint


**Current main checked:** `ec0dc6c1613971b0f9ca4aa912d36900f2c49235`, KC Living City merge following restoration of the aerospace release and University update. Cloudflare [51980581175](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51980581175) and Azure [51980581176](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51980581176) succeeded. Read-only live pass 21/21 map modules exact deployed-source byte matches, 20/20 route-shell GETs and stable before/after deployed main; DEMO_ONLY. Initial read-only comparison crossed the preceding deployment, so repeated on the stable build. No changes to canonical v69 identities on main: 9,581 identified, 1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets, 8,506 not sampled. 419 to 10,000 and 10,419 to 20,000. All 9,580 per-city coordinates and 1,002 I-70 game-route points passed deterministic WGS84/metric replay; no runtime geometry or approved play bounds changed. [Live audit](sources/live-v75-audit-2026-12-26.json) · [Coordinate replay](sources/coordinate-v75-audit-2026-12-26.json).

London first: 364 exact shared-source-node bridge/tunnel approach pairs (46 bridge, 318 tunnel), 352 nodes, 15 distinct bridge source names, 321 wholly in offline box and 34 explicit nonidentical named transitions (32 offline). 23 conservative direction-tagged geometry review pairs, 341 held for policy, unknown direction, class, deflection, boundary and other review flags; 145 existing identity associations (10 with conservative review references). Independent raw PBF replay of 5,375 source ways and 352 nodes passed. The 30-degree threshold is a source-geometry review filter only; neither grade, lane, access, collision nor navigation is certified. 34,047 opt-in outside-box candidates remain excluded. [Source manifest, ODbL](sources/london-v75-structure-approach-manifest.json) · [validation](sources/london-v75-structure-approach-validation.json).

Missouri I-70: corrected the earlier comparison of differently spaced along-road direction samples by projecting each of the SAME 505 reference points separately to MoDOT E/W centerlines in EPSG:26915. All 505 projected-pair separations below 50m, both independently matched TIGER source offsets at most 15m; 504 distinct nearest TIGER identifiers and one held for same ID. Median projection separation 20.330906m, maximum 37.221529m. Independent OGR geometry-distance and selected-leg scalar replay passed. These projections are not perpendicular lane width, grade, safe spawn, road access or traversability. No Genine activation; no new playable count. [Coincident directional reference](us-regions/mo-i70-v75-coincident-direction.json) · [validation](us-regions/mo-i70-v75-coincident-direction-validation.json).

Nationwide v26: requested all 124 remaining Georgia county archives; verified 123, held 13303 after two attempts. Georgia now 158/159 acquired, 412,443 state-unique eligible LINEARIDs. Incremental v2 acquired 243,825 geometry IDs (235,383 new versus all prior reference types; 243,696 new to county-only union), 244,738 county associations, 276,601 line parts, 249,152.331341 km source-association length. Independent archive/geometry/identity replay passed, no additional geometry holds. National exact county-only source union 11,461,921 IDs, 2,596 distinct archives, 46 states plus DC acquired at least in part; 43 states plus DC archive-complete. County 13303, NV 32005 and OK 40067 held; latter two retried again without usable ZIP. CA, NC, TX, VA county-level remaining. All of these counts are source IDs rather than named streets, routable geometry or verified gameplay. [Coverage v26](us-regions/coverage-v26.json) · [state table](us-regions/state-coverage-v26.csv) · [Georgia manifest](us-regions/ga-county-roads-v2-manifest.json) · [validation](us-regions/ga-county-roads-v2-validation.json).

Previous held v70–74 source evidence retained; no production mutation or runtime map expansion. Current exact base candidate release gates in progress. London, KC, St Louis, Columbia, Jefferson City, Anchorage, Cape Town, Dubai and Tokyo share the canonical coordinate check; other fictional/non-georeferenced spaces and airport-only environments without mapped streets remain excluded from counts. All reference-only and gameplay-sampled statuses are distinct.

---

# Blueback street inventory v74 • 2026-12-26 CST (reference-only candidate)

Current main 1475fec7472d9ad9baeee193481aece97b59f9d5, public build a670350a39965828598a2e30b091ca696b5a460e stable, 21/21 exact map module bytes and 20/20 served route shells, DEMO_ONLY. Main's v69 canonical ledger unchanged: 9,581 identified, 1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets, 8,506 not locally sampled; 419 to 10,000, 10,419 to 20,000. All 9,580 city coordinates plus 1,002 MoDOT game route points replayed. [Live audit](sources/live-v74-audit-2026-12-26.json) · [coordinate math](sources/coordinate-v74-audit-2026-12-26.json). The previous v73 reference package stays separate. No new playable count. Fictional, nongeoreferenced, airport-only and unresolved catalog areas remain excluded.

London first: all 258 pinned Dec 24 OSM turn restrictions reviewed for exact member-node edge relationships and full raw member-way policy tags. 221 simple member shapes, 176 exact node-pair references, 159 offline, 73 explicitly direction-tagged offline pairs, 62 remaining conservative geometry-only eligible references after policy, grade and relation exceptions screened; 196 held. Independent raw source replay validated all 258 relations and 451 member ways. 134 existing street identity references, including 38 with conservative exact directed offline relation references (not runtime or legal navigation). The 560 mixed-grade prior node holds and 34,047 outer candidates remain separate. No turn enforcement, route certification or gameplay labels changed. [Manifest](sources/london-v74-turn-reference-manifest.json) · [validation](sources/london-v74-turn-reference-validation.json), ODbL 1.0.

Missouri I-70: all 505 prior reference candidates joined to independent MoDOT east/west source offset observations, 505 within 15m in both samples, 504 different nearest TIGER source IDs. 488 sample-separation and one same-source ID flag, 17 unflagged on these specific checks. Direction sample separation is not carriageway width or safe-spawn clearance. [Reference pool review](us-regions/mo-i70-v74-direction-pool.json), no Genine activation.

Nationwide v25: 35/159 Georgia county ZIPs selected and acquired, Atlanta and adjacent highway corridors; 175,494 raw source IDs, 168,714 distinct eligible geometry LINEARIDs, 165,234 additional vs earlier reference sources, 168,918 county associations, 176,861 line parts, 100,751.843884 km of source-association length. No geometry holds. All 35 requested archives passed independent integrity, geometry, identity validation; remaining 124 unrequested. County-source cumulative union 11,218,225 IDs, 2,473 distinct archives across 46 states + DC; 43 states + DC archive-complete. California, NC, TX, VA not acquired at county level; Georgia partial and missing NV 32005/OK 40067 held. [Coverage](us-regions/coverage-v25.json) · [state CSV](us-regions/state-coverage-v25.csv) · [manifest](us-regions/ga-county-roads-v1-manifest.json) · [validation](us-regions/ga-county-roads-v1-validation.json). Source record identities are not named playable streets, topology/grade routing or access.

Prior exact stable-base tests pass recorded at v73; no runtime changes on this branch. Current main's Cloudflare [51973128403](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51973128403) and Azure [51973128410](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51973128410) release gates failed. Latest civic candidate separately exercising local release gates, no overlapping deployment. Fresh targeted gameplay movement remains unverified after prior Chromium crashes; source math is not gameplay testing. Hold push, no production writes, no physical player GPS or paid data.

---

# Blueback street inventory v73 • 2026-12-26 CST (isolated reference checkpoint)

**Current main inspected:** a631fe00aec7257c12c782eb3bc6ab8b3492cc2e, subsequently e7550133854f7313f1b90697618b5de24797a34f (voice-worker recordings; no atlas delta). Public build a670350a39965828598a2e30b091ca696b5a460e was stable at initial read-only inspection; 21/21 map modules matched exact source bytes and 20/20 route shells returned HTML, DEMO_ONLY. Main's aerospace-core truncation remains a concurrent release blocker, not a street correction. No merge or deployment over that head. Main still records v69 and the same 9,581 identities. The initial and final checks both found stable a670350a public build and identical counts, including all 21/21 exact map-module bytes and 20/20 route shells. [Initial audit](sources/live-v73-audit-2026-12-26.json) · [final audit](sources/live-v73-final-audit-2026-12-26.json) · [workflow status](sources/live-v73-workflows-2026-12-26.json).

**Inventory:** 9,581 distinct identified mapped-area street identities, 1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets, 8,506 not locally sampled. No new approved playable identities. Gaps: 419 to 10,000 and 10,419 to 20,000. London 976, KC 7,672, St Louis 168, Columbia 149, Jefferson City 115, I-70 1, Anchorage 61, Cape Town 224, Dubai 132, Tokyo 83; each identity counted once even across spaces. All 9,580 canonical city coordinates and 1,002 I-70 route checkpoints replayed with WGS84 math, no roundtrip failure ([audit](sources/coordinate-v73-audit-2026-12-26.json)). Fictional/nongeoreferenced interiors, casino rooms and anatomy spaces not applicable. Existing catalog-only places are not counted. The export script preserves previous ledger cells and appends source-reference counts; none of these reference records confer runtime or gameplay credit.

**London first:** exact pinned 2026-12-24 Geofabrik Greater London OSM source-node segments for accepted v71 ways. Independent full replay verified 16,776 consecutive source-node segments (15,148 offline), 16,481 nodes, 5,375 query edge ways, 217.175461 km query / 198.125914 km offline, 5,739 explicitly direction-tagged segments, 258 exact source restriction relations (217 with every way member in query edges), 246 query and 203 offline crossing edges withheld. 915 existing identities exact source edges, 813 offline; 335 explicit direction and 135 restriction associations. Preserved 4,514 junctions, 1,934 name transitions, 89 structure name transitions and 560 mixed-grade holds. No grade or access inferred, no turn enforcement, no runtime wiring. The 34,047 outer London candidate groups remain excluded. [Manifest](sources/london-v73-edge-reference-manifest.json) · [independent validation](sources/london-v73-edge-reference-validation.json). ODbL 1.0, © OpenStreetMap contributors.

**I-70:** screened all 1,002 pinned MoDOT route coordinates against retained Census TIGER/Line 2026 road (mainline/ramp), rail and linear-water geometry with 4,008 independent nearest-layer checks. 505 reference-only candidate points (up from previous 25), in 24/25 ten-mile bins; 497 held. The 240–250 mile bin has no candidates under these thresholds. Exact runtime GPS coordinate function replay succeeded on all 505; simulated step 1.0485–1.0990 game m with zero roundtrip drift. This is not lane, grade, collision, physical movement or safe spawn certification. Candidate pool not activated in Genine. [Manifest](us-regions/mo-i70-start-reference-v2-manifest.json) · [validation](us-regions/mo-i70-start-reference-v2-validation.json) · [coordinate math](us-regions/mo-i70-start-reference-v2-coordinate.json).

**Nationwide v24:** all 36 Oregon Census TIGER/Line 2026 county archives, 406,264 raw source IDs, 391,678 eligible distinct LINEARIDs, 388,509 additional compared with all prior reference packages; 391,880 county associations, 395,509 line parts, 381,117.149876 km source-association length. Full independent replay passed; no geometry holds. Exact cumulative county-only union 11,049,522, 2,438 distinct county archives, 45 states plus DC acquired, 43 states plus DC archive-complete. CA, GA, NC, TX, VA remaining plus county NV 32005 and OK 40067; official downloads for the last two returned rejection HTML rather than ZIP and remain held. Native NAD83 transformed to WGS84, explicit provenance/checksums. Source LINEARIDs are not unique street names, grade-aware links or validated routes; all national assets remain geometry reference only. [Coverage](us-regions/coverage-v24.json) · [State table](us-regions/state-coverage-v24.csv) · [Oregon manifest](us-regions/or-county-roads-v1-manifest.json) · [validation](us-regions/or-county-roads-v1-validation.json).

**Fresh local London gameplay diagnostic:** 80 previously unchecked source-leg probes at 51 structure name-change nodes and 72 ways. Desktop telemetry completed with 26 exact street labels, 8 exact-source geometry matches, 8 blocked points, no WGS84 failure, no page error or isolated surface-defect candidate; Chromium crashed during HUD movement. Bounded desktop and touch retries crashed during initialization, before samples. These diagnostics do not prove a runtime geometry correction, road traversability or a new gameplay-verified identity. Prior v72 completed desktop/touch checks remain historical evidence. [Diagnostic summary](sources/london-v73-gameplay-audit.json). No street fix claimed.

**Sequential stable-base gates:** repository 473/473 plus 22 mock adapter checks, release 215/215, SaaS 5/5, casino build, audio browser signal, Genine 20/20 all passed locally. Not physical speaker playback or verification of latest main. No real player GPS, production writes, paid sources, permission or game-boundary changes. No runtime street edit or deployment in this pass.

---

# Blueback street inventory v72 • 2026-12-26 CST (isolated reference checkpoint)

Main originally checked at e5be0a9fb458b116e0d00e8671cc36cc07bfe0f3; rechecked a670350a39965828598a2e30b091ca696b5a460e, monitor-only delta and stable public 21/21 map module exact byte matches and 20/20 route shells, [audit](sources/live-v72-audit-2026-12-26.json). Canonical ledger remains 9,581 identified mapped-area street identities (1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets); gaps 419 to 10,000 and 10,419 to 20,000. All 9,580 canonical city coordinates and 1,002 route checkpoints replayed using WGS84 transforms, [results](sources/coordinate-v72-audit-2026-12-26.json). This is arithmetic verification, not a physical survey. Fictional and nongeoreferenced interiors, casino rooms and anatomy spaces not applicable.

London first: pinned 2026-12-24 OSM source-node topology for 5,448 accepted v71 source ways yields 4,514 exact shared query nodes, 3,997 offline; 1,934 name-change nodes (1,716 offline), 89 structure-associated name-change nodes (86 offline), 560 mixed-tagged-grade nodes. Independent validation confirms 10,246 exact geometry vertex associations and 219/228 prior v60 structure nodes; the other nine have fewer than two accepted v71 ways and earlier evidence is retained. 906 existing London identities now have exact historical source-way junction references; 807 offline, 862 with name-change nodes. No new playable identities; the 34,047 out-of-bounds names remain separate. Local desktop/touch each 114 public coordinate samples, 29 junctions, 48 ways, 70 exact labels, 59 exact source geometry points, no isolated correction or roundtrip failure. [Source graph validation](sources/london-v72-junction-validation.json), [local audit](sources/london-v72-structure-audit.json).

National v23: all 103 Louisiana/Washington TIGER 2026 county archives; 586,379 distinct eligible LINEARIDs, 574,147 additional against all prior references, 587,223 county associations, 626,911 line parts, 469,771.577908 km of source-association length. Independent package validation passed, no geometry holds. County-only exact union 10,657,881 across 2,402 distinct county archives, 44 states plus DC, 42 states plus DC archive-complete; remaining CA GA NC OR TX VA and two missing county archives NV 32005 / OK 40067. [Coverage](us-regions/coverage-v23.json) · [State table](us-regions/state-coverage-v23.csv) · [Source manifest](us-regions/la-wa-county-roads-v1-manifest.json) · [Validation](us-regions/la-wa-county-roads-v1-validation.json). County source roads are not named playable streets, legal routes, grade-aware topology, or confirmed access.

I-70 desktop low quality local drive passed 10 MoDOT checkpoints and simulated 3.859 game m; touch and high-quality Chromium targets crashed on this local host including touch retry. No isolated code diagnosis; no unsafe spawn/turn claim or new playable boundary. Separate street reference-only checkpoint, no push while browser and release overlap gates remain blocked. No player GPS or production writes.

---

# Blueback street inventory v71 • 2026-12-26 CST (reference checkpoint)

Current main `a9eeeaf764cb360e5ee6f01673ffec7ff6051b5b`, stable public build, 21/21 map module exact byte matches and 20/20 route shells. [Read-only audit](sources/live-v71-audit-2026-12-26.json). Canonical inventory remains 9,581 distinct identified mapped-area street identities, 1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets, 8,506 not locally sampled; gaps 419 to 10,000 and 10,419 to 20,000. No new playable boundaries or runtime geometry.

London first: the pinned 2026-12-24 Greater London OSM extract yields 5,448 accepted query-overlap source ways (4,833 offline) and exact historical name/geometry overlap for 926 existing identities (824 offline; 102 query-only). 36 unresolved and 14 non-OSM retained. 1,681 additional normalized-name source ways associated for 402 existing identities are reviewed separately: 131 extra ways for 94 identities have exact shared source nodes within the query and compatible tagged road/family grade; 106 overlap the offline box. These are reference-only, not identity merges or traversable routes. Forty unmatched candidate name groups are held, including 32 with offline overlap; 34,047 outside-box expansion candidates remain excluded. [Source manifest](sources/london-v71-full-reference-manifest.json), [validation](sources/london-v71-full-reference-validation.json), [name connectivity](sources/london-v71-name-connectivity.json). Desktop/touch London rechecks each sampled 114 coordinates/29 name-change junctions/48 source ways; 70 exact labels and 59 exact-geometry points, no isolated defect or coordinate failures.

National coverage v22: all 100 Idaho/Montana TIGER 2026 county archives, 412,431 eligible distinct source LINEARIDs, 409,532 additional versus all previous reference IDs, 453,361 line parts, 532,072.881074 km source-association length. Exact county-only union 10,071,635 IDs across 2,299 distinct county archives, 42 states plus DC; 40 states plus DC fully acquired at archive level. Nevada 32005 and Oklahoma 40067 held again, CA GA LA NC OR TX VA WA not acquired at county level. [Coverage v22](us-regions/coverage-v22.json), [state table](us-regions/state-coverage-v22.csv), [manifest](us-regions/id-mt-county-roads-v1-manifest.json), [independent validation](us-regions/id-mt-county-roads-v1-validation.json). Source IDs are not unique street names or routes; no playable, runtime, or gameplay count credit from national references. No service access, grade-aware route or legal boundary certification.

Reference candidate not released: prior high-quality I-70 Chromium smoke crashed; this branch has no new runtime geometry, but full exact-source release and I-70 browser gates are outstanding. No force push or changes to production. Separate civic v46 branch tests underway.

---

# Blueback street inventory v70 • 2026-12-26 CST (reference candidate)

**Current main inspected:** `7bc920382584512e5b3b0b1eac58f193d7a898bb` (monitor report changes only since v69). [Read-only public build audit](sources/live-v70-audit-2026-12-26.json): 21/21 map modules matched Git sources, 20/20 route shells returned HTML, stable build and DEMO_ONLY. **9,581** distinct identified streets in existing mapped areas, including 1,047 bundled centerline identities, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets. Gaps: 419 to 10,000 and 10,419 to 20,000. No runtime or boundary alterations or new playable identities; four Anchorage query-only identities below retain their existing count, not marked offline-ready.

**London first:** desktop and touch rechecked 114 public coordinates, 29 junctions and 48 distinct source ways each, 70 exact labels, 59 exact-source geometries, zero isolated surface defect candidates and zero coordinate roundtrip failures. Do not turn the remaining 44 ambiguous label samples into speculative geometry edits. Prior outer-region 34,047 candidate groups remain excluded from playable count. Other georeferenced route shells and loaded map-module hashes checked; no fictional roads promoted.

**Anchorage:** fresh official TIGER2026 county archive 02020 rechecked against all 100 exact source IDs in the clipped local dataset. All 61 counted identities retain exact source names/classes and positive query-box overlap; 57 also overlap the smaller offline box. Four query-only identities (E Warehouse Ave, Hyder St, M Ct, O St) are not certified in offline gameplay. Bidirectional vertex-to-line offset against same-source local dataset was 0.000 m in EPSG:32606 (source agreement, not independent ground survey). No unmatched named eligible source feature in the query box, and three prior identity holds retained. [Audit](sources/anchorage-v70-county-recheck.json).

**National v21:** acquired and independently validated all 58 county archives for Alaska, Hawaii and Wyoming; 248,188 eligible distinct source LINEARIDs, 245,668 additional across earlier reference datasets, 248,320 county associations, 254,145 line parts, 303,274.104551 km of source-association length, 312,074 exact endpoint nodes summed across counties and 86,034 endpoint-only components. No grade, routes, access or game activation certified. Nationwide exact deduplicated county source total now **9,659,367** (+248,131); 2,199 distinct county archives, 40 states + DC have county references, 38 states + DC archive-complete, with the prior NV 32005 and OK 40067 gaps still pending. Ten states remain without county source acquisition. [Coverage](us-regions/coverage-v21.json) · [Manifest](us-regions/ak-hi-wy-county-roads-v1-manifest.json) · [Independent validation](us-regions/ak-hi-wy-county-roads-v1-validation.json).

**Shared I-70 priority:** existing v69 full corridor and 25 reference-only candidate game-spine starts retained; no Genine activation or safe road spawn claims. Tests and release evidence retained in the v70 checkpoint; no high-impact runtime changes proposed.

---

# Blueback street inventory v69 • 2026-12-26 CST (reference candidate)

**Current main checked:** `431c794f44fe5ab4d6d27e8305659617b5eae9fe` (civic v45, aerospace changes only since previous reviewed map source; no canonical atlas/geography changes). Public read-only 21/21 map module byte matches, 20/20 route shells, stable main build and DEMO_ONLY. **9,581** deduplicated source-backed identities in the current mapped areas: 1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets (not whole-street verification). Gaps 419 to 10,000 and 10,419 to 20,000. No new playable identities or boundary/runtime changes. [Public audit](sources/live-v69-audit-2026-12-26.json) · [canonical coordinate roundtrips](sources/coordinate-v69-audit-2026-12-26.json).

| Map space | Identified | Bundled | Bundled or sampled | Locally sampled target |
|---|---:|---:|---:|---:|
| London | 976 | 577 | 577 | 577 |
| Kansas City metro / Truth Ave / KC3D | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **1,047** | **6,560** | **1,075** |

**London first:** exact-source structure audit samples 114 public coordinates, 29 distinct name-change junctions and 48 source ways per desktop/touch. Prior local replay: 70 exact labels and 59 exact-source geometry points, zero collision/coordinate failures; 44 nonmatching labels are proximity/geometry/grade ambiguity holds rather than isolated corrections. [Audit](sources/london-v67-structure-audit.json). Outer alias reference: 2,447 explicit alias observations on 2,431 of the 124,714 original ways; 52 distinct nonhistorical source-node-supported name pairs flagged for identity review, 816 normalized variants kept in existing group. No alias merges, 34,047 out-of-bounds groups remain separate; no new count. [Manifest](sources/london-v67-alias-manifest.json) · [validation](sources/london-v67-alias-validation.json). Earlier 1,736 geometry tiles, 83 dated London ID-only references, and 4,234 existing KC reference-only identities retained, not promoted into runtime counts.

**I-70 priority:** 25 reference-only candidates, one per 10-mile bin, all on the existing game MoDOT spine and at least 0.55 game route mile from listed game exits. Independently projected TIGER centerline match EPSG:26915 maximum 13.30861 m. This is a centerline comparison, not safe stopping, road access, grade, entrance or Genine spawn validation. No candidate activated. [Candidate ledger](us-regions/mo-i70-start-reference-v1.json) · [independent metric validation](us-regions/mo-i70-start-reference-v1-validation.json). Prior complete Missouri main-corridor reference, water, rail, terrain and route samples retained; no complete lane/grade-aware interchange claim.

**National v20:** 130/131 source county archives in Arizona, Nevada, New Mexico, South Dakota, with Douglas County NV (32005) source returning HTML Request Rejected twice. 974,951 distinct eligible source LINEARIDs, 967,380 additional against all prior reference IDs, 976,606 county associations, 1,225,455 line parts and 1,005,546.894818 km of source-association length. No lane/grade/route certification. Accumulated 9,411,236 unique eligible county LINEARIDs, 2,141 distinct county archives, 37 states plus DC (35 states plus DC complete at county archive level). Oklahoma 40067 remains held. [Coverage v20](us-regions/coverage-v20.json) · [cross-pack checks](us-regions/coverage-v20-validation.json). Source identifiers are not streets, never count toward playable milestone. No personal GPS, payments, permission/spending or production mutation. Nongeoreferenced interiors, fictional areas and unresolved overseas reference catalogs excluded.

Reference-only work v63–v69 is separately packaged, no runtime geometry changes beyond those already on main v62. Source package identifiers and hash checks in manifests. Reproduce canonical CSV with `tools/street-atlas/export-playable-inventory-v65.py` using the current baseline commit and KC membership CSV from the cited package. Gameplay samples are separate from whole-street certification.

---

# Blueback street inventory v66 • 2026-12-26 CST (isolated reference candidate)

**Current main confirmed:** [1fb12160](https://github.com/therealstablegenius/blueback-gaming/commit/1fb12160686760c6ed08b0a0676b004ebb87b276), no atlas changes since v62; public read-only checks 21/21 map modules and 20/20 route shells, DEMO_ONLY. **9,581** distinct source-backed identified playable-area street identities, 1,047 bundled, 6,560 bundled or source-sampled, 1,075 sampled gameplay targets (not exhaustive whole-street verification). Gap 419 to 10,000, 10,419 to 20,000. No new distinct playable identity or changed boundary/runtime geometry. v63–v65 held reference work retained in this isolated candidate, not yet live.

**London first:** transformed the pinned prior Greater London outer OSM source ways into 1,736 independently validated 1km EPSG:32630 tiles with WGS84 output. Exactly 124,714 original way IDs, 34,047 normalized groups, 142,026 way-tile associations and 142,913 line parts, 14,217.984097 km of projected source length. Maximum source-vertex replay offset 0.00652062m, largest compressed tile 47,692 bytes. Boundary/grade/access/alias flags preserved; source-node topology in previous package retained. These are opt-in references outside the approved offline play box; 7,201 multicomponent groups remain identity-review-only. No street count credit or live activation. [Manifest](sources/london-v66-tiles-manifest.json) · [independent check](sources/london-v66-tiles-validation.json).

**I-70 corridor:** official TIGER/Line national rail archive acquired and checksummed, 111,781 unique source rail LINEARIDs (catalog-only national coverage). Existing Missouri corridor 1km reference buffer has 193 distinct rail IDs, 197 line parts, 202.685508km summed source association length, 12 named labels, 5 degenerate rounding holds; independent replay max source-vertex offset 0.00639701m. Public Census centerline only, not operational rail or crossing grades, access or routes. No new streets from rail. [Manifest](us-regions/mo-i70-rail-v1-manifest.json) · [independent replay](us-regions/mo-i70-rail-v1-validation.json). Existing hydrography, road/terrain and two-direction route references carried forward.

All 9,580 canonical city source coordinates and 1,002 MoDOT route checkpoints passed WGS84 coordinate/movement-sign arithmetic replay; maximum city roundtrip 1.39e-17 degrees. Mathematical consistency is not surveying or exhaustive gameplay certification. [Coordinates](sources/coordinate-v66-audit-2026-12-26.json) · [public audit](sources/live-v66-audit-2026-12-26.json). Nongeoreferenced, fictional and airport/runway-only areas add no street identities. No real player GPS, production writes, paid sources or permission changes.


**Concurrent map worker recheck:** main advanced to [e5c10ac3](https://github.com/therealstablegenius/blueback-gaming/commit/e5c10ac367602c7ffee3bfab128fa4d84643be96) (aerospace runtime and eight new global catalog locations), atlas files byte-identical. Catalog has 129 mapped place files / 133 declared, 63,424 segment rows, 15,587 per-place normalized name-group associations, not unique global street identities. Eight additions have 3,820 Overture-derived segment UUID rows / 1,030 place-name groups; exact OSM way IDs, playable boundary and local gameplay are unresolved, no literal runtime refs found in current floor/reserve/driving code. Zero playable credit. [Current main catalog audit](sources/global-map-catalog-v66-2026-12-26.json). Existing canonical 9,581 remains unchanged; no duplicate national/overseas map integration.

**National v19:** Florida and South Carolina 113/113 county source ZIPs; 923,410 eligible distinct LINEARIDs, 908,114 additional versus all prior reference IDs. 8,436,672 distinct county source IDs across 2,011 unique county archives, 33 states plus DC, 32 states plus DC complete at archive level. Source LINEARIDs are not named streets, navigation or playable geometry. [Ledger and source evidence](us-regions/coverage-v19.json).

**Release hold:** current main subsequently advanced to 63b7e4cc (public build observed at that commit). The prior candidate passed 471 repository, 215 release and 5 SaaS tests, build and browser audio signal, and desktop/mobile London coordinate checks on old base 1fb12160. No combined latest-base release gate was completed; no push, no deployment. Public map evidence is read-only, audio browser signals are not device playback.

---

# Blueback street inventory v65 • 2026-12-26 CST (reference-only candidate)

**Current main checked:** [b94cec40](https://github.com/therealstablegenius/blueback-gaming/commit/b94cec40609e96d68541e60171d65d223a67f301), stable public build stamp, 21/21 served map modules and 20/20 route shells, DEMO_ONLY. **9,581 distinct source-backed identified playable-area street identities**, 1,047 bundled, 6,560 bundled or source-sampled, 1,075 locally gameplay-sampled targets (not whole-street certification). **419** to 10,000 and **10,419** to 20,000. No new playable identities or boundary/runtime changes in this pass.

**London first:** carried forward v63 dated source geometry (83 previously ID-only identities, 149 source ways, 69 offline-box overlaps, 14 wider query-box overlaps, 30 identities held), plus v64 outer-London exact source topology (124,714 source ways, 641,327 source nodes, 34,047 normalized name groups outside approved offline play box; 7,201 multicomponent name groups held; 1,889 boundary-held ways). No new named street counts from these candidates. Existing v62 White's Grounds/Druid verified correction is on the baseline. [v63 evidence](sources/london-v63-id-backfill.json) · [outer topology manifest](sources/london-v64-topology-manifest.json) · [validation](sources/london-v64-topology-validation.json). KC reference-only 4,234 already identified identities retained, 6,342 county/source associations and 6,352 clipped parts; same-source replay, not survey or gameplay verification.

**I-70 first corridor expansion:** all 12 official 2026 Census LINEARWATER county source archives across the existing 250.06-mile Missouri corridor, 1,007 distinct source water LINEARIDs, 1,046 clipped line parts, 741.360063 km, 91 named labels. 175 planar source-water/game-spine intersections are review checks only (bridge/grade unverified). Independent recomputation of every source clip, maximum vertex offset 0.006778 m; unchanged 1,000 m reference buffer. [Manifest](us-regions/mo-i70-linearwater-v1-manifest.json) · [validation](us-regions/mo-i70-linearwater-v1-validation.json). Existing areal water reference is complementary and not counted as roads.

**National:** 54/54 official 2026 county archive references (DE, DC, ME, MD, NH), 442,661 eligible distinct source LINEARIDs; 220,036 additional versus all prior reference sources; 455,544 line parts, 265,751.751045 km. 7,513,312 deduplicated eligible county LINEARIDs cumulative, 1,898 distinct county archives in 31 states plus DC (30 states plus DC complete at archive level); 1,922 archive-pack associations, with 24 Maryland county ZIPs revalidated against identical prior checksums, 12 packs. Earlier v63 MI/ND and v64 Northeast archives retained; Oklahoma 40067 remains held. These are source record IDs, not distinct named streets, accessible routes, runtime mapping or gameplay verification. [Coverage v18](us-regions/coverage-v18.json) · [manifest](us-regions/atlantic-five-jurisdiction-roads-v1-manifest.json) · [validation](us-regions/atlantic-five-jurisdiction-roads-v1-validation.json).

All 9,580 canonical city references plus 1,002 I-70 reference checkpoints passed simulated WGS84 coordinate transforms; largest roundtrip 1.39e-17 degrees. This is arithmetic consistency, not independent surveying, lane/grade/collision or exhaustive gameplay verification. [Coordinates](sources/coordinate-v65-audit-2026-12-26.json) · [public audit](sources/live-v65-audit-2026-12-26.json). Export actual 9,581 canonical rows with `tools/street-atlas/export-playable-inventory-v65.py` and the KC reference membership CSV. Airport runways, fictional roads, nongeoreferenced game spaces and outer reference-only packages do not add playable identities. No player GPS, paid API, production writes or permission changes.


**Exact baseline test gate:** root 471/471 plus 22 mock adapter checks, release 215/215, SaaS 5/5, casino build, audio local-browser signal passed sequentially. Initial local Chromium London probe crashed after all 70 desktop geometry samples passed; bounded fresh retry then passed all 70/70 per desktop and touch, zero blocked or coordinate roundtrip failures, actual HUD and shared street-name transition. I-70 controls are recorded in the accompanying release gate. The test source runtime is the unchanged b94cec40 baseline; this candidate edits reference manifests, documentation and standalone replay tools only. No physical speaker playback or full-street verification asserted.


**Release hold (05:04 CST):** I-70 initial local Chromium test crashed at drive-phase wait; fresh retry passed 10/10 MoDOT source checkpoints and actual simulated driving in each desktop and touch layout, but Chromium then crashed during high-quality road-kit state check. A separately launched fresh browser for just the high-quality check also crashed at state evaluation. The high-quality visual gate is unverified, not a confirmed source defect. No street or game runtime files were changed; earlier v63 same-route runtime high-kit probe passed. All reference ingestion, source replay, dedup and required sequential npm/audio gates passed; do not release this candidate while the high-quality visual gate is blocked. Keep isolated and retry on an independent capable browser. Public baseline remains b94cec40; no production writes or deployment triggered by this pass.

---

# Blueback street inventory v63 • 2026-12-26 CST (isolated release candidate)

**9,581 distinct source-backed identified playable-area street identities retained.** 419 to 10,000 and 10,419 to 20,000. No approved boundary expansion or new distinct identities. Current main preflight v62: 1,047 bundled, 6,560 bundled/source-sampled, 1,075 locally gameplay-sampled targets (not whole-street verification); 34,047 outer London candidate groups remain separate and contribute zero playable streets. The canonical export preserves all established aliases, mapping and gameplay evidence.

**London first:** replayed 188 exact historical OSM way IDs for the 113 London ID-only identities not covered by v62. From pinned 2026-12-24 Greater London Geofabrik extract, 149 dated named source way traces represent 83 existing identities (69 offline-box overlap, 14 wider query-box only); 39 restricted ways and 30 identities with no eligible reference held. No motor-road additions: most traces are pedestrian, with access/layer/area restrictions; do not flatten or make them drivable. [Reference evidence](sources/london-v63-id-backfill.json) and independent replay checker. v62's existing White's Grounds/Druid transition retained and locally rechecked; no new runtime street or geometry changes.

**KC metro:** pinned original six TIGER/Line county archives and two place-boundary archives; original conservative jurisdiction/grid clip replayed for 4,235 historical rows, 4,234 canonical identities including the separately preserved Carriage Road typo alias. 6,342 unique county/source IDs; 6,352 clipped line parts; 2,079.787171 km summed length. Every primary checkpoint recovered from the same source; conservative maximum offset 0.007721 m (not independent survey accuracy). All jurisdiction/extent checks passed; no new runtime geometry, access, road grade, routing or gameplay claim. [Manifest](sources/kc-metro-v63-reference-manifest.json) · [independent gate](sources/kc-metro-v63-reference-validation.json). Library geometry package includes actual per-source geometry, membership, canonical alias and reproducible scripts.

**National acquisition:** 136 new county archives (Michigan 83, North Dakota 53), 505,292 eligible source IDs, 498,258 additional vs all prior references. 6,384,837 unique eligible county source LINEARIDs across ten regional packs / 1,743 archives / 22 states (21 complete); 40067 remains held. Reference-only, not distinct named streets. [Coverage v16](us-regions/coverage-v16.json). Shared civic package adds 36,360 generalized Census 2025 county-subdivision polygons in 56 states/territory areas, all 50 + DC, 1,394 Missouri, 1,521 Kansas; no new geometry activation. Civic directory v42 proposes three verified outbound federal resources, 231 links, same 44 map stops.

**Public preflight:** 84d62008 served matching 21/21 map modules and 20/20 route shells, DEMO_ONLY. Existing I-70 across Missouri control (10 MoDOT source checkpoints per desktop/touch, simulated driving and high-kit assets) passed. London 70/70 source checkpoints each desktop/touch, exact transition plus reciprocal HUD and WGS84 passed on the same runtime baseline. Reference packs are not routing or gameplay certification. No physical location, player data, cost, credentials, odds or payment changes.

**Reconciled public preflight (03:33 CST):** `2f2b684628d2eb5f9a90d3cdaea19cac44d05d55` matched [21/21 map modules and 20/20 route shells](sources/live-v63-reconciled-audit-2026-12-26.json). Stable public build stamp and complete 93/93 published casino asset hashes, 25/25 GET route shells, health DEMO_ONLY; no production transactions. The public browser diagnostic separately reported 12/12 files verified and an Ezmerelda welcome signal of -29.1 dBFS after explicitly enabling sound and voice. HTTP shell success is not a gameplay test, and browser signal is not physical audio playback. The Jefferson County, Oklahoma 40067 retry was rejected; held.

**Exact-base test evidence:** source candidate `303951b6638973cfa3470852a2a29a28f6b16b61` on `2f2b6846` (aerospace-only concurrent change) passed root 471/471 + 22 mock adapters, release 215/215, SaaS 5/5, full build, local browser audio, nested 51/51, disposable proof-tamper refusal and Genine 20/20. Canonical coordinate replay 9,580 city WGS84 references and 1,002 route checkpoints passed. Normalizing only the build stamp, every one of 93 manifest-listed casino assets matched the public build, so no casino source defect was reproduced or changed. Audio checks are browser signal only; physical and device-specific behavior remain open.

# Blueback street inventory v62 • 2026-12-26 CST (isolated candidate)

**9,581** source-backed deduplicated identities retained, no newly playable streets. Gaps: 419 to 10,000; 10,419 to 20,000. No approved boundary expanded. Prior candidate 1,047 bundled, 6,560 bundled or sampled, 1,075 sampled street targets; v62 improves one existing bundled identity, does not increase these counts. The 34,047 London outer candidates remain opt-in reference only. Use `tools/street-atlas/export-playable-inventory-v62.py` for the actual canonical inventory and carry-forward evidence.

**London first.** Pinned Dec 24 Greater London OSM reference crosswalk covers 3,034 ways and 596 already counted identities. Backfilled 72 previously ID-only identities (164 source ways); 35 identities (81 ways) overlap the narrower offline box; 37 overlap only the wider existing query box. All reference-only, zero new runtime mapping. 147 residual ways held for grade, conditional access, alias or existing OS geometry. See [source review](sources/london-v62-reference-backfill.json), with geometry, source IDs, dates and terms.

**Confirmed exact name-transition defect**: three existing OS Open Roads White's Grounds links differ from 70 independent OSM checkpoints by median 1.58537 m, maximum 4.74974 m. The short surface approach to Druid Street was incorrectly labeled DRUID STREET at four checkpoints (66/70). Added only the exact OSM 11523986 approach and retained OS geometry. The common OSM node 106290413 establishes the transition; a covered way remains excluded, no claim of lane, grade, directional or access accuracy. Desktop and touch each 70/70 exact after correction, zero collision or WGS84 roundtrip failures; actual HUD labels and reciprocal nearest-cross labels checked. One previously mapped identity corrected, not a new street. [Source topology](sources/london-v62-whitegrounds-junction.json) · [regression](../../deploy/check-london-v62-reference.py). Geometry credit OSM contributors (ODbL) and OS OpenData; widths remain approximations.

**National reference:** 159 Wisconsin/Minnesota official county archives and 531,280 new eligible source LINEARID references (not streets or playable identities). 5,879,640 distinct eligible county source IDs now across 20 states, 19 complete, 1,607 archives. [Coverage v15](us-regions/coverage-v15.json). Civic statistical boundary references also acquired (1,156 layer-specific geometries, none integrated). No player location, no spending or production changes.


**Reconciled exact-base release gate (02:50 CST):** Main 8de2c0765051af70ac489d39475e3ecdd1dc42a7 (development-only court capstone, no map/casino runtime changes). Candidate tested d8d6d0ea7a5ddeb4a98ae128ee8cbfb31f4aace2. After prior full gate on 8734f903, reran sequentially on the new exact base: root 470/470 and 22 mock-only adapter checks, release 215/215, SaaS 5/5, full casino build, browser audio, nested core 51/51, disposable demo proof tampering refusal, Genine 20/20. London White's Grounds 70/70 per desktop and touch, no blocked/roundtrip failures, actual reciprocal HUD junction labels; prior unchanged v61 740/740 per layout including walking/driving and continuation controls. Civic desktop/touch menu 228 links, 44 map stops, fixture terrain, two actual simulated map jumps; all ten disposable local room controls on two layouts passed. All 9,580 non-I-70 canonical city coordinates and 1,002 route checkpoints [roundtrip/movement sign checks](sources/coordinate-v62-audit-2026-12-26.json). Mathematical coordinate checks are not a survey or full-route proof. Stable [public read-only map check](sources/live-v62-final-audit-2026-12-26.json) at main 8de2c076: 21/21 modules and 20/20 route shells, DEMO_ONLY. 93/93 casino manifest hashes, 25/25 casino shells, all 93 local normalized casino assets matched public source fingerprint; direct external Chromium navigation ERR_EMPTY_RESPONSE despite successful GETs, not a reproducible casino defect. Browser signal only, not physical playback. Cloudflare 51922638275 and Azure 51922638305 completed successfully before the expected-parent release check. Only geometry/links, tests, evidence and offline references are changed; no player data, payment/odds, boundary, credential or service activation change. This records pre-publication evidence, not a claim that this candidate is already served.


# Blueback street inventory v61 • 2026-12-26 CST (isolated candidate)

**Current main baseline:** v54, `a72a7d699f0f8de248a105ccf48f2ae4c5a29620`; **9,581** distinct source-backed playable-area street identities (419 to 10,000; 10,419 to 20,000). No expansion or new distinct identities. Initial public build 75d8405d matched 21/21 map module hashes and 20/20 route shells, DEMO_ONLY. A second audit observed main propagation 15f4a1db to 029a88ee (21/21 modules, 20/20 routes, but not a stable-build observation). Main atlas bytes unchanged through a72a7d69. Final stable public observation at a72a7d69 matched 21/21 modules and 20/20 route shells, DEMO_ONLY.

| Playable area | Identified | Candidate bundled | Candidate bundled or source-sampled | Candidate local gameplay sample target |
|---|---:|---:|---:|---:|
| London | 976 | 577 | 577 | 577 |
| Kansas City metro (KC3D / Truth Ave) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **1,047** | **6,560** | **1,075** |

Main remains at 986 bundled, 6,499 bundled/source-sampled, 1,014 locally sampled (source and sample evidence differs from whole-street verification). 34,047 out-of-bounds Greater London groups stay catalog-only; fictional rooms/nongeoreferenced spaces excluded.

**London first:** Screened 309 previously unreviewed named source ways from the pinned 2026-12-24 Greater London Geofabrik OSM extract (ODbL, © OpenStreetMap contributors). 53 exact source ways across 48 established street identities eligible after clipping to the unchanged playable area; 256 held (including two sub-meter overlaps without valid gameplay points). 11 previously ID-only identities now partially bundled. Earlham Street receives a new evidenced source ID, not new street identity. Preserve bridge/approach v60 dedup and v58 transitions. [Review](sources/london-v61-road-review-2026-12-26.json) · [integrated ways](london-v61-integrated.json) · [gate](london-v61-gate.json). Independent TfL TLRN layer 19, item 6a758705f48c4b6c95af28c5a828109e (Open Government Licence), 845 features in unchanged play box, 444 sampled source positions: 36 same-name local corroborations within 12 m (median 1.1059 m, max 1.6826 m); 63 remote same-name sections >50 m and 345 no same name in partial TLRN source. No 12–50 m potential local discrepancies. No claim full map/lanes/grade/access or independent proof for unmatched road sections. [Comparison](sources/london-v61-tfl-comparison-2026-12-26.json).

**National acquisition:** 149 additional official 2026 U.S. Census TIGER/Line county archives, all AL 67/MS 82. 611,466 source LINEARIDs, 553,775 eligible geometry IDs (AL 312,384; MS 241,425; 34 shared), 542,356 incremental reference IDs vs all earlier sources, 611,353 line parts, 460,115.524895 km summed association length, 555,054 associations, 1,279 multi-county IDs. 859,047 endpoint nodes and 314,018 components summed by county, not a merged navigation graph. Eight county reference packs: 1,448 archives across 18 states, 17 complete at archive level; 5,337,659 deduplicated eligible source LINEARIDs. Oklahoma Jefferson County 40067 archive still held after a bounded 2026-12-26 retry returned a non-ZIP Request Rejected page; no data credited. Public/source-only, not new named streets or active map geometry. [Coverage v14](us-regions/coverage-v14.json) · [manifest](us-regions/al-ms-county-roads-v1-manifest.json) · [validation](us-regions/al-ms-county-roads-v1-validation.json).

**Inventory and existing spaces:** Export with tools/street-atlas/export-playable-inventory-v61.py; 44 Missouri reference-only backfills and all existing evidence retained. All 9,580 city source references and 1,002 I-70 route coordinates passed simulated WGS84 transforms, max round-trip error 1.39e-17 degrees; mathematical consistency only, not full location accuracy. Airport runways not street identities. No player physical location, boundary changes, paid APIs, production transactions or permission changes. [Coordinate audit](sources/coordinate-v61-audit-2026-12-26.json).

**Sequential release gate:** Exact tested base 15f4a1db354ef1f3e0d8b72a050a83d11589ef47. Root 462 + 22 mock adapter checks, release 215, SaaS 5, full casino build, browser audio signal, nested core 51, disposable tampering refusal and Genine 20 passed. New London 740/740 source checkpoints per desktop/touch layout, prior v60 575/575 per layout passed, no collision or WGS84 round-trip failures, Old Palace Yard and Blackfriars name-change junctions, simulated movement and continuation filter passed. Prior v58 initial desktop source 6,210/6,210 matched before a browser crash during junction; clean post-build sequential retry completed 6,210/6,210 per layout with junction, movement and continuation checks. Final v61 740/740 per layout repeated on reconciled base. Physical speaker output not confirmed.

**Hold:** During checks main advanced to a72a7d69 anatomy assets and tooling, Cloudflare run 51915509353 in progress / Azure 51915509273 pending at recheck. No release overlap, no force-push. Current candidate runs only on prior exact main base. Reconcile and rerun the required gates on latest main prior to release. Draft PR #214 untouched.

**Final recheck (01:55 CST):** Reconciled v61 onto `8627654b2210f5323399d3616c0b9763f94c8a0f`. All exact-base sequential gates passed: root 465/465 and 22 mock adapter checks, release 215/215, SaaS 5/5, full build, browser-only audio signal, nested core 51/51, disposable demo tampering refusal, Genine 20/20 and London 740/740 per desktop/touch layout (zero blocked or round-trip failures, junction/movement/continuation checks passed). During this gate main advanced to `c1bdf4d7326f404109bbac7c988d2b9ca3b8c56f` with institute catalog/runtime and test changes; no atlas change. Stable public build c1bdf4d matched 21/21 served map hashes and 20/20 route shells, DEMO_ONLY. Cloudflare 51917554008 and Azure 51917553972 completed successfully by final check, but candidate not tested on that new exact base. After repeated reconciliations in this pass, keep candidate isolated instead of pushing without complete exact-current-main verification. [Live evidence](sources/live-v61-final-recheck-2026-12-26.json).

---

# Blueback street inventory v60 • 2026-12-26 CST (isolated candidate)

**Main baseline:** v54, `d302f9a1235caba1702a371bc7ad68d6f824d252`; 9,581 distinct source-backed playable-area identities. 419 to 10,000; 10,419 to 20,000. Read-only public checks at that same build: 21/21 module hashes and 20/20 route shells; DEMO_ONLY. No boundary expansion or new distinct identity. Civic v39 runtime changes remain outside this street-only branch; latest airport PR #221 is preserved.

| Playable area | Identified | Candidate bundled | Candidate bundled or source-sampled | Candidate local gameplay sample target |
|---|---:|---:|---:|---:|
| London | 976 | 566 | 566 | 566 |
| Kansas City metro (KC3D / Truth Ave) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **1,036** | **6,549** | **1,064** |

Main remains at 986 bundled, 6,499 bundled/source-sampled, 1,014 locally sampled. The 34,047 out-of-bounds Greater London groups remain catalog-only. Fictional rooms/non-georeferenced spaces do not contribute.

**London:** Screened 109 previously unreviewed alias-tagged public surface source ways from the pinned 2026-12-24 Geofabrik extract. Exact established primary name (not alias guessing); 32 eligible ways across seven existing identities, including three previously without bundled geometry (Great St. Thomas Apostle, Parliament Square, Parliament Street). Seventy-seven held, including two ways already rendered in the established crossing set. The previous candidate v58 also contained 13 exact same-ID, same-name, same-geometry and same-width duplicate crossing/approach ways; suppress their duplicate pavement, retain source evidence and the established crossing render. Source way ID now accompanies local road segments for regression checks. [Review](sources/london-v60-road-review-2026-12-26.json) · [integrated ways](london-v60-integrated.json).

**Structure and bridge evidence:** Re-extract exact OSM shared node IDs and public reference centerlines from the pinned PBF, not guessed screen intersections: 3,034 screened source ways, 158 structure/grade-tagged ways, 228 shared in-box node junctions (29 with name changes), 314 supporting and structure ways. Reference-only graph; no assumed traffic grade, access, routing or simulation verification. Includes London Bridge / King William Street as an exact shared node. [Graph](sources/london-v60-structure-graph-2026-12-26.json), © OpenStreetMap contributors, ODbL; replay with tools/street-atlas/build-london-v60-structure-graph.py. Previously established v55-v59 evidence retained, including 44 Missouri reference-only backfills.

**National acquisition:** All 215 Kentucky and Tennessee county archives (120 KY, 95 TN) acquired and independently validated, with 545,498 eligible distinct source LINEARIDs, 523,201 incremental vs all prior reference IDs, 601,767 line parts, 451,223.04542 km summed association length. 1,299 county archives across 16 states, 15 complete at source archive level; Oklahoma Jefferson County 40067 retry still held. The seven county reference packs contain 4,783,953 deduplicated eligible source LINEARIDs, not named streets or playable identity credit. [Coverage v13](us-regions/coverage-v13.json) · [manifest](us-regions/ky-tn-county-roads-v1-manifest.json) · [validation](us-regions/ky-tn-county-roads-v1-validation.json). All new national geometry is reference-only, not runtime or gameplay verified.

**Inventory:** Export with tools/street-atlas/export-playable-inventory-v60.py, preserving canonical identities, source IDs, dates, coordinates and separate mapping/gameplay evidence. Candidate counts are local sample evidence only, not live or whole-street verification. All 9,580 city inventory reference coordinates and all 1,002 I-70 route checkpoints passed current simulated WGS84 transform checks, with max round-trip error 1.39e-17 degrees. This is mathematical consistency, not external positional or whole-street accuracy. [Coordinate audit](sources/coordinate-v60-audit-2026-12-26.json) · [live audit](sources/live-v60-audit-2026-12-26.json).


**Sequential gates:** 462 root tests + 22 mock adapters passed; release first detected four static test expectations for the new exact dedup filter and source-ID annotation. Updated assertions to require the new predicate/annotation rather than remove verification, and the complete release retry passed 214/214. 5 SaaS tests, build, browser audio signal verification, nested core 51/51 and Genine 20/20 passed. No physical speaker claim. New London desktop/touch 575/575 each and earlier v58 desktop/touch 6,210/6,210 each source checkpoint checks passed, zero collision or round-trip failures; exact junction names, simulated movement and continuation filter passed. A concurrent release rebuild temporarily removed local asset files during the v58 touch control; separate clean post-build touch retry passed with no missing asset errors. No production transactions.

**Release hold:** During validation main advanced to `2914b4c9c42192088c880a35d7b2fc353d6cf006` (body explorer asset changes); Cloudflare run 51912572872 and Azure run 51912572909 both subsequently completed successfully. Public build propagation was observed, followed by stable current 21/21 module hash and 20/20 route checks at the new commit, DEMO_ONLY. This candidate was tested on the prior exact main base; reconcile and repeat applicable gates on latest main before any non-force push. No overlapping release and draft PR #214 untouched.

---

# Blueback street inventory v59 • 2026-12-26 CST (isolated candidate; not live)

**Main baseline confirmed:** v54, 9,581 distinct source-backed playable-area identities. 419 to 10,000; 10,419 to 20,000. No new identity or playable boundary. Main/public read-only comparison at `9f3df669` returned 21/21 exact map module hashes, 20/20 map route shells and DEMO_ONLY. Candidate reconciled onto `5e6e734d5d7bf9c7e2dc3645f171d27b6058c3fa`, preserving current civic, streetcar, aerospace, casino and game changes. Main has continued moving; do not overlap releases.

| Playable area | Identified | Candidate bundled | Candidate bundled or source-sampled | Candidate local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 563 | 563 | 563 |
| Kansas City metro (KC3D / Truth Ave) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **1,033** | **6,546** | **1,061** |

Main remains at 986 bundled, 6,499 bundled/source-sampled, 1,014 locally gameplay-sampled. Non-georeferenced fictional interiors, casino rooms and the anatomy game do not contribute. The 34,047 out-of-bounds Greater London normalized groups remain separately counted, not playable.

**London first:** Correct the v58 release failure at the explicitly shared source node on Blackfriars Road, Boundary Row and Surrey Row; this was a three-name junction, not a choice between two cross names. The pinned 2026-12-24 Geofabrik extract identifies OSM ways 406750219, 982369059, 982369058 sharing exact vertex (-0.1045713, 51.5022339). Preserve all source-backed other names in deterministic sorted labels rather than returning the first Set entry. All three approach labels and exact source vertex are required by regression coverage. Prior v58 482 ways across 124 existing identities (38 previously ID-only) still retained; 80 held. No inferred grade, one-way enforcement or full route claims. [Source review](sources/london-v59-junction-review-2026-12-26.json). © OpenStreetMap contributors, ODbL. Replay via tools/street-atlas/check-london-v59-junction-source.py.

**Missouri reference backfill:** Crosswalk 44 of 46 existing ID-only checkpoint rows to the same official TIGER/Line 2026 LINEARID, normalized name and reference point (maximum observed separation 0.530804 m). St. Louis 27/29, Columbia 6/6, Jefferson City 11/11. Pine St and S Tucker Blvd held; no fabricated substitution. County reference lines can extend beyond playable bounds, no runtime or distinct identity count change. [Evidence](sources/missouri-v59-reference-2026-12-26.json).

**National geometry reference:** 151 of 152 new county All Roads archives (Arkansas 75; Oklahoma 76), CRC and WGS84 validation, 723,899 observed distinct source LINEARIDs, 624,506 valid geometry IDs, 612,379 incremental vs earlier source references, 628,371 county associations, 825,221 line parts, 598,058.364057 summed association km. State geometry IDs AR 256,192 / OK 368,409, 95 shared. One Oklahoma county (Jefferson, 40067) rejected twice, not bypassed. 1,084 county-equivalent archives across 14 states, 13 complete at source archive level, including all 10 I-70 states. This is reference geometry, not road identity, complete topology, access, grade, spawn or runtime certification. [v12 coverage ledger](us-regions/coverage-v12.json) · [manifest](us-regions/ar-ok-county-roads-v1-manifest.json) · [validation](us-regions/ar-ok-county-roads-v1-validation.json).

**Civic coordinated reference:** 13,310 distinct valid 2025 Census generalized school district polygons across all 50 states, DC and five territories; 10,861 unified, 1,971 elementary, 478 secondary. Offline WGS84 cache only. Not a legal attendance boundary source, no service availability or new gameplay claim. [Civic manifest](../civic-map/sources/civic-school-boundaries-v1-manifest.json). Three public airport links and KC3D clock fix were scoped to the separate held civic v39 candidate, not the v60 street branch. No airport footprint activation or sensitive infrastructure detail.

**Inventory handoff:** tools/street-atlas/export-playable-inventory-v59.py exports the complete 9,581-row deduplicated ledger, including geometry/reference evidence and MO reference-only fields, with separate KC mapping and gameplay evidence. Do not treat any source-only geometry as gameplay verified.

**Release verification:** On pinned base `5e6e734d`, 453 root tests and 22 mock adapters, 213 release tests, 5 SaaS tests, complete casino build and browser audio signal gate passed. Browser signal is not physical playback. Both desktop and touch London local regressions passed 6,210/6,210 exact samples each, zero collision or WGS84 roundtrip failures, all three HUD approach labels, Old Palace Yard junction, simulated 15.23 m walking and 6.80 m driving and mocked continuation filter. Civic desktop and touch passed. Nested core 51/51, disposable tampered result refused, and Genine 20/20 passed. All applicable sequential gates completed on the tested base. Main advanced to `cd4558b61c9b073a4fc8e9be6dcf7aa98df392d8`, changing overlapping KC3D runtime and build files; Cloudflare 51909208253 and Azure 51909208268 in progress at recheck. Hold main, reconcile and rerun release gates; draft PR #214 unchanged.

---

# Blueback street inventory v58 • 2026-12-25 CST (isolated candidate; not live)

Main `1f73f99d1804ca0b16eb9356e66ae8e53f360e5c` still has v54 and **9,581 distinct source-backed street identities** (419 to 10,000; 10,419 to 20,000). Zero new identities or boundary changes. Read-only checks against two changing public builds matched 21/21 map module hashes and 20/20 map route shells each time, mode DEMO_ONLY. Main then progressed to `61a578ae72da32212b34c75e7a0ce2947603b0cd`, still v54, with Cloudflare in progress (51902046297) and Azure queued (51902046295); do not release over them. Draft PR #214 remains unchanged.

| Playable area | Identified | Candidate bundled | Candidate bundled or source-sampled live | Candidate local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 563 | 563 | 563 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **1,033** | **6,546** | **1,061** |

**London first**: Pinned 2026-12-24 Geofabrik OSM regional extract (ODbL; © OpenStreetMap contributors). Screened 3,034 reference ways using existing local play-box and normalized identities, reviewed 562 previously unbundled ways across 140 known names, 482 source ways locally included across 124 identities; 38 previously ID-only. 80 ways held due to class, restrictions, unresolved grade, geometry or collision evidence. Broad Sanctuary way 245384520 held after 2/10 samples blocked. All 6,210 eligible direct source samples on desktop and touch matched HUD street and coordinate transform without collision; Old Palace Yard/St Margaret Street junction and Druid Street simulated movement passed, as did mocked online continuation filters. This is partial surface alignment, not verified one-way/turn enforcement, elevation, widths, full-route navigation or complete observation. Of the included ways, 436 carry one-way tags. Retained v56 controls (1,075), v56 new (1,595), v55 controls (390) and v55 new (1,120) all passed per layout. Root 437/437 and 22 mock adapters passed. **Release held: 212/213**, with formerly Blackfriars Road nearest cross label now Surrey Row at a shared fixture; investigate source/topology before activation. No test weakening. Subsequent gates stopped. No new live activation. [Local gate](london-v58-gate.json) · [Full source review](sources/london-v58-road-review-2026-12-25.json).

**Nationwide acquisition**: 192 additional official 2026 TIGER/Line county All Roads archives (99 Iowa, 93 Nebraska), all CRC checked, county clipped, CRS transformed and independently validated. 416,430 distinct source LINEARIDs, 331,040 retaining WGS84 eligible geometry, 323,154 incremental reference source IDs vs previous national and regional references, 335,048 county associations, 619,170 line parts, 497,079.775941 km summed association length, 4,008 multi-county IDs. State geometry IDs: IA 168,795; NE 162,247; two shared across states. 933 county-equivalent archives across 12 states cumulatively, including all ten I-70 states. Access, direction, topology beyond endpoint diagnostics, spawn, terrain and grade remain unverified. Reference only, not unique road names or gameplay. [Coverage v11](us-regions/coverage-v11.json) · [manifest](us-regions/ia-ne-county-roads-v1-manifest.json) · [validation](us-regions/ia-ne-county-roads-v1-validation.json). Other national catalog candidates and 34,047 Greater London outer groups remain outside approved playable area and excluded.

**Release status:** Current main retained 986 bundled, 6,499 bundled/source-sampled and 1,014 locally gameplay-sampled. The candidate is based on local v57, not a current-main rebase. No force push, no overlap, no real player GPS, no production player actions, no payments or wagering or unauthorized boundary changes. Homes reuses existing KC roads; straight distance commute estimates not route proof. Airport runway geography is not a street identity; KMKC feed reported NOT_CONFIGURED, zero tracks. All established prior evidence below is retained.

---

# Blueback street inventory v57 • 2026-12-25 CST (isolated, not released)

### Howard-approved publication checkpoint • December 25, 2026 CST

The isolated changes were reconciled with civic release `382f6264eb0569e15974e2ce52a438856c4ba9cc`, and the full sequential gates passed (436 root tests + 22 mock checks, 213 release, 5 SaaS, build, browser audio signal, both London layouts, nested 51, Genine 20). Main advanced to Kansas City flight release `246edc479188b886eddcf69ea8be6cdd7e87dcfa`; the candidate was reconciled again and the full sequence passed (437 root + 22 mock, 213 release, 5 SaaS, build, audio signal, 1,075 retained and 1,595 added exact local checkpoints per layout, simulated junction/HUD/walking/driving, nested 51 and Genine 20). Audio verification is browser-signal only. No real player position, account, odds, payments or production gameplay changed.

Main subsequently advanced to `6b6e664fab5789c890b8cff95264105b76df279c` with unrelated anatomy tooling and live-feeds changes. Its Azure workflow 51898974401 is pending; Cloudflare 51898974397 succeeded. To preserve the tested source without overlapping release or silently integrating untested code, publish only an isolated GitHub release branch based on the tested flight release. This is not a live deployment and no new playable identities or boundaries are claimed. Reconcile and rerun applicable release gates against current main before activation.

**Main at the start of this pass: v54, 9,581 distinct source-backed identities; 419 to 10,000, 10,419 to 20,000.** Zero new distinct identities. London v55–v57 compound candidate has 202 source ways across previously identified names, including two exact control ways needed to repair the v56 regressions. No civic changes, boundary expansion, physical GPS or new live activation. Candidate count and release status must stay separate from main.

| Playable area | Identified | Candidate bundled | Candidate bundled or sampled live | Candidate local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 525 | 525 | 525 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **995** | **6,508** | **1,023** |

**London first:** v56 had eight name mismatches on two previously correct OSM control carriageways. The original 24 December extract and v56 review establish way [494886934](https://www.openstreetmap.org/way/494886934) (Queen Victoria Street) and [680253229](https://www.openstreetmap.org/way/680253229) (Cannon Street). Include their exact centerlines in the shared rendered surface, street-key, way-ID and junction lists. No new name or identity is minted, and the original 99-control-way sample is retained. Both desktop and mobile-layout local controls now pass 1,075/1,075 labels each, zero blocked samples and zero coordinate round-trip failures, with both corrected names and live HUD coordinates asserted. The new v56 geometry also passes 1,595/1,595 per layout, Old Palace Yard/St. Margaret Street intersection labels, simulated 15.23 m walk and 6.81 m drive on Upper Thames Street, and isolated continuation filtering. First desktop HUD junction wait timed out at 12 s; retry with a bounded 45 s wait preserved the same labels and passed both layouts. This is sample evidence, not surveyed full widths, grades, legal turn directions, or complete routes. [Source review](sources/london-v57-transition-review-2026-12-25.json) · [local centerlines](london-v57-integrated.json) · [gate](london-v57-gate.json). © OpenStreetMap contributors, ODbL.

Additional retained London gates: v55 new 1,120/1,120 and old 390/390 per layout; v53 new 1,270/1,270 and old 815/815 per layout. All report zero sample obstructions and round-trip failures. Sequential gates on the pinned base passed: 420 root tests + 22 mock-only payment adapter checks, 213 release tests, five SaaS tests, full casino build, browser audio signal check, 51 nested tests, isolated demo tamper rejection and 20 Genine tests. The first Genine command used a non-existent test file; the documented npm script then passed. The refreshed read-only audit on bf3cdfb matched 21/21 source modules and 20/20 route shells; Main continued to move. [Second live audit](sources/live-v57-new-build-audit-2026-12-25.json). This does not constitute physical-device playback or a live gameplay test.

**National acquisition:** 239 further county-equivalent archives from official TIGER/Line 2026 in Colorado, Utah, Pennsylvania, West Virginia and Maryland. All 239 chunks passed full reference-only validation: 1,483,939 unique source LINEARIDs with geometry, 1,455,950 incremental vs previous reference membership, 1,611,863 line parts. Combined with the 502 prior chunks, all 741 county-equivalent areas in the ten I-70 states have offline county reference road files. No claim of complete routability, directions, grades, safe spawns, runtime mapping or playable identity additions. [v10 ledger](us-regions/coverage-v10.json).

**Read-only production start:** main and public build ba0303bed3d6c72e69ed10cbfdfbe726d23be2ca, 21/21 map module hashes, 20/20 map route shells, DEMO_ONLY health. No production actions. [Evidence](sources/live-v57-audit-2026-12-25.json). Main advanced, including a new KC Living Map release, public-safety and aerospace changes. At bf3cdfb89510c6fecc3bc7062c1e5c94e0869ef2, Cloudflare workflow 51895380670 was in progress and Azure 51895380643 pending. The isolated street candidate is not eligible for deployment until revalidated at the new base, without conflicting release work. No production push.

The separately held outer London checkpoint (34,047 screened names, 45,591 borough-group name candidates) remains outside playable bounds. All previous source, alias and overlap evidence is preserved. Current live baseline retains 986 bundled identities, 6,499 bundled or live-sampled and 1,014 with local gameplay samples. All other candidate changes remain outside that live baseline.

---

# Blueback street inventory v56 • 2026-12-25 CST (local candidate)

**9,581 distinct source-backed playable identities; 419 to 10,000 and 10,419 to 20,000.** Existing boundaries unchanged; zero new playable identities. Retains v55 locally tested improvements. Counts below are the candidate, not live deployment status.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 525 | 525 | 525 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **995** | **6,508** | **1,023** |

**London first.** Reviewed 230 remaining in-bounds OSM source ways from the pinned 24 December Greater London extract; 99 already satisfied 1,075 baseline checkpoint samples, 12 held by source restrictions/notes, three named Blackfriars Underpass ways held for unresolved grade despite lacking explicit layer tags, and one held because no segment reaches 1m. The 115 retained ways extend seven already mapped identities: Cannon Street, Queen Victoria Street, Southwark Bridge Road, Upper Thames Street, Victoria Embankment, Waterloo Road and York Road. Baseline 388/1,595 exact source HUD labels, 174 blocked; corrected local desktop and touch checks each 1,595/1,595 exact, zero blocks and WGS84 round-trip failures. Simulated Upper Thames Street walking and driving, Old Palace Yard/St Margaret Street transition, and mocked online continuation filter passed. Grade, legal one-way enforcement, full-road widths/lanes, and complete routes/spawns remain unverified; source data may be used only as partial centerline evidence. No player physical GPS. [Review](sources/london-v56-road-review-2026-12-25.json) · [local geometry](london-v56-integrated.json) · [gate](london-v56-gate.json). © OpenStreetMap contributors, ODbL.

**National acquisition.** All 180 Indiana/Ohio 2026 Census county road archives acquired, clipped to county boundaries and independently validated. 780,426 source IDs observed, 718,556 geometry-ready unique source IDs (300,769 IN, 418,019 OH, 232 state overlaps), 701,185 additional vs prior national highways, Missouri, Kansas/Illinois and I-70 reference membership. 723,968 county associations, 1,143,855 line parts and 612,337.293319 km summed clipped length. 1,144,274 exact endpoint nodes and 383,821 components summed by county; no grade-aware topology or route/spawn proof. 61,887 excluded class associations. All 502 county equivalents in MO/KS/IL/IN/OH have offline reference geometry; 51 jurisdictions retain the highway reference. These are source LINEARIDs, not playable named identities. No live activation. [Coverage v9](us-regions/coverage-v9.json) · [manifest](us-regions/in-oh-county-roads-v1-manifest.json) · [validation](us-regions/in-oh-county-roads-v1-validation.json).

Read-only production check on main/public bd9d7f5: 21/21 map modules matched source, 20/20 URL routes returned HTML; no production actions. The 34,047 Greater London outer-ring name groups are still separate catalog-only candidates. The civic v36 links and prior national county pack remain carried forward from the held v55 candidate.

**Release hold:** Sequential root test (420 + 22 mock adapters), release (212), SaaS (5), casino build, browser audio, nested casino (51), demo and Genine (20) passed on base 044b06c. However the supplemental preexisting desktop control regressed to 1,067/1,075 correct labels at Cannon Street / Queen Victoria Street (two source ways, four mismatches each); touch control and downstream older regressions were not run after the failure. The v56 candidate is NOT eligible for release, including the locally sampled mapping counts above. Current main moved to dcf0c55 after the tested base; no push, no deployment. National geometry pack independently validated and separate.

---

# Blueback street inventory v55 • 2026-12-25 CST

**9,581 distinct source-backed identities; 419 to 10,000 and 10,419 to 20,000.** Nine previously identified London identities now have partial source-backed offline geometry. Existing playable boundaries unchanged; the 34,047 screened outer London candidate groups remain separate, with zero playable credit.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 525 | 525 | 525 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **995** | **6,508** | **1,023** |

London first: pinned 24 December Greater London Geofabrik OSM extract, 175 source ways within the existing London runtime rectangle reviewed. 54 held on source restriction or notes, including all 24 Tower Bridge Road and eight Tower Bridge Approach candidates; 36 Westminster Bridge Road ways already satisfied 390 local baseline checkpoints, left unchanged. The remaining 85 ways (Addington Street, Bermondsey Street, Crutched Friars, Lower Thames Street, Mansell Street, Puddle Dock, Redcross Way, Temple Place, Union Street) originally had 0/1,120 exact HUD source-checkpoint matches and 138 collision hits. New local desktop/touch tests pass 1,120/1,120 each with zero blocked samples and zero WGS84 round-trip failures. Actual simulated walking and driving, Old Palace Yard–St. Margaret Street name transition, and live same-name continuation filter verified locally. First desktop HUD transition timed out despite correct telemetry; full retry passed both layouts. Widths are modeled where not given; bridges, grade, entire named streets, direction, lanes and road access are not certified. No new street identity counted. [Source way review](sources/london-v55-road-review-2026-12-25.json) · [local centerlines](london-v55-integrated.json) · [gate](london-v55-gate.json). © OpenStreetMap contributors (ODbL).

For source replay, use the pinned PBF SHA-256 and the existing-play-box GeoJSONL reference chunk from the London borough archive. Run `tools/street-atlas/build-london-v55-review.py` against the recorded c3cb937 atlas baseline (before adding v55 runtime arrays) with a local GDAL OSM config including complete line tags and timestamps. The documented baseline/probe tests distinguish already-correct, source-held and candidate ways; the integration file contains only the 85 accepted ways. Independent ledger checker: `python tools/street-atlas/check-atlas-v55.py`.

**National acquisition:** Kansas and Illinois, all 207 county archives (105 KS, 102 IL), TIGER/Line 2026 All Roads, clipped to county boundaries and independently validated. 722,376 observed source IDs; 649,281 unique eligible geometry IDs (KS 224,650, IL 424,631), 636,068 additional vs prior national highways/primary, Missouri county and I-70 corridor reference membership. 655,838 county associations, 1,041,979 line parts, 718,596.487 km summed source association length; 6,557 multi-county IDs. 1,055,510 exact endpoint nodes and 309,115 components summed by county; not a route graph. 73,141 excluded class associations; no private service/parking/unsupported class geometry retained. Access, direction, grade, interchanges, spawns and full routes unverified. These are not street-name identities or runtime map activations. The saved reusable library package is indexed with checksum in [coverage v8](us-regions/coverage-v8.json), [manifest](us-regions/ks-il-county-roads-v1-manifest.json) and [validation](us-regions/ks-il-county-roads-v1-validation.json). All 115 Missouri county references and 51 highway reference regions retained. No high-impact boundary changes.

Sequential release gates on latest tested base 3c91e97: 419 root tests, 22 mock-only adapter checks, 51 nested casino tests, disposable demo tamper rejection, 211 release tests, five SaaS tests, casino build, browser audio and 20 Genine tests. Focused civic smoke also passed desktop/touch on the same base. Read-only public check at c3cb937: 21/21 map JS hashes match the corresponding main files, 20/20 HTML routes return 200; no player sessions/actions. No physical GPS. Civic v36 adds five verified official references, 215 links total, 44 unchanged approximate map stops; no separate road work or new service data imported. [Civic review](../civic-map/sources/civic-reference-v36.json).

---

# Blueback street inventory v54 • 2026-12-25 CST

**9,581 distinct source-backed identities; 419 to 10,000 and 10,419 to 20,000.** No new identity counted; the held v53 candidate is carried forward plus 46 further KC source geometry checkpoints. Existing playable boundaries unchanged.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 516 | 516 | 516 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,602 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **986** | **6,499** | **1,014** |

London carries the v53 reviewed 98 surface centerline ways across 11 identities (8 newly mapped); only selected segments are verified. Twenty-four fresh KC public road-only tiles cover 48 prior ID-only checkpoints; 46 pass exact source name and local decoder/mesh validation with maximum 0.024846 m reference-point offset. N 29th and N 30th Street ordinal discrepancy holds remain. This adds no local gameplay sample or guarantee of route, grade, lanes or survey accuracy. [KC source overlay](kc-metro-v54/manifest.json).

**Missouri reference coverage.** All 115 Census 2026 county-equivalent All Roads archives acquired, ZIP-CRC checked, clipped to authoritative county boundaries, and validated independently. 522,996 distinct source IDs observed; 432,499 retain eligible WGS84 geometry with 415,558 additional relative to prior Missouri state highway and I-70 corridor reference IDs. 435,577 county associations, 586,879 line parts, 360,525.073 km summed association length; 3,078 multi-county IDs. The 90,541 excluded class associations include private service roads, other unsupported classes and parking lot roads. Access remains unverified for included ways. Endpoint-only diagnostics are county-local (681,617 nodes, 225,474 components summed), not routing proof. The 12 I-70 corridor source archives matched the earlier source SHA-256s. No out-of-bounds source ID or named group is counted as a playable identity; no geometry activation, grade/direction, spawn, service availability, or routing claim. [Coverage v7](us-regions/coverage-v7.json) · [manifest](us-regions/mo-county-roads-v1-manifest.json) · [validation](us-regions/mo-county-roads-v1-validation.json).

Read-only production check at a7bae79 matched 21/21 map modules and 20/20 HTML routes; main advanced to 5285a67 with monitor-report.md only. Civic source and district tour assets matched live main, 205 static links and 44 map stops; five additional candidate civic links and policies were rechecked (10/10 HTTP 200). The v35 candidate includes 210 links, unchanged 44 approximate map stops. No locations or service data imported for these links. No actual player's GPS was accessed.

**Current release gate.** On base a7bae79 plus carried v53/v35 runtime changes, 418/418 root tests, 22 mock-only adapters, 210/210 release tests, 5/5 SaaS, casino build, browser audio, desktop and touch civic and London checks, local KC movement fixtures and append-only inventory/decoder checks passed sequentially. The intervening 5285a67 changes monitor-report.md only; no source or test code changed. County package independently validated before release. No device playback or live full-route verification claimed.

---

# Blueback street inventory v53 • 2026-12-25 CST

**9,581 distinct source-backed identities; 419 to 10,000 and 10,419 to 20,000.** No new identity is counted this pass. New mapped evidence is partial and existing playable bounds are unchanged.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 516 | 516 | 516 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,556 | 117 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **986** | **6,453** | **1,014** |

**London first.** In the pinned Dec 24 Greater London Geofabrik extract, 152 eligible source ways overlap the existing playable box. 54 have 815 already-correct local samples and remain unchanged. 98 source ways on 11 identities were retained (8 newly bundled; 3 extended), including Southwark Bridge Road and King William Street surface approaches. Baseline labeled just 3 of 1,270 retained checkpoints correctly and blocked 123; on the corrected local desktop and touch builds all 1,270 correctly labeled and cleared, with zero WGS84 round-trip failures. Both layouts preserved all 815 current control samples, 1,990 prior v52 samples and 205 v52 controls. Old Palace Yard/St. Margaret junction labels, 15.23 m simulated walking and 6.80 m driving on The Cut, and the isolated online continuation filter passed. Seven approximate profile associations remain approximate elsewhere; only selected source legs are verified. No legal direction, width/lanes, bridge deck height or full route claim. [Source review](sources/london-v53-road-review-2026-12-25.json), [geometry](london-v53-integrated.json), [gate](london-v53-gate.json). © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)).

**Kansas City.** 24 new and two cached public road-only tile references, 56 separate existing identity checks. 55 exact source-name matches through the local decoder and mesh; a North KC ordinal alias remains held. Maximum sampled offset 0.035704 m against the stored Census reference coordinates, not independent survey accuracy. Desktop E 25th Ave and touch NW Dorsey Dr verified local HUD, floating GPS, walking and driving using isolated fixtures. These are point/segment checks only; no live route or lane assurance. [Evidence and mapping overlays](kc-metro-v53/manifest.json). Additional Misfits Theater exteriors share KC LiveCity without a new city count. Non-georeferenced interiors and fictional roads excluded. Existing I-170 direction/grade and Crossroads anchor holds remain.

**Nationwide expansion.** The [v6 coverage ledger](us-regions/coverage-v6.json) records all 50 states and DC, their 51 official 2026 TIGER/Line primary and secondary road archives and validated WGS84 chunks. 262,814 distinct source LINEARIDs, 198,740 additional compared with the ten-state pack, 262,982 state associations, 270,151 clipped line parts and 1,689,311.556 km summed source length (not unique road length). All prior ten state chunks byte-identical. 251,233 exact endpoint nodes and 48,427 endpoint-only components summed by state, not a routable or grade-aware topology. Public source reference only, zero runtime or gameplay additions. The full compressed data and reproducible scripts are saved for Howard; see [source manifest](us-regions/us-state-highways-v3-manifest.json) and [validation](us-regions/us-state-highways-v3-validation.json). No national scope counted in the playable milestone; the 34,047 outer London candidate groups remain catalog-only.

**Release evidence.** Read-only production baseline 9db73a9 matched 21/21 map modules and all 20 checked routes; after rebasing to dc8257d4dd4f2845cd240661ebfe5293452feda1, the live health returned DEMO_ONLY, 93/93 published manifest hashes matched (73 recorded voice assets) and all 25 checked casino routes returned HTTP 200. The sequential local release gates passed 413/413 root tests plus 22 mock-only adapter checks, 210/210 release tests, 5/5 SaaS tests, full casino build and browser audio gate. Both civic layouts passed 210 links, search, 44 tour labels and local map-stop fixture checks. Inventory and KC decoder checks also passed. No real player location, account or transaction was used.

---

# Blueback street inventory v52 • 2026-12-25 CST

**9,581 distinct source-backed playable identities; 419 to 10,000, 10,419 to 20,000.** v52 improves existing geometry without inventing new identities or changing play boxes. The previous 34,047 outer-London candidate name groups are catalog-only. The new ten-state I-70 highway reference packet contributes zero to the playable street count.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 508 | 508 | 508 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,501 | 115 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **978** | **6,390** | **1,004** |

**London first.** The pinned Dec. 24 Geofabrik Greater London OSM extract overlaps 194 additional reviewable source ways of 58 existing identities after prior exclusions. Fourteen ways have unresolved access, proposed/construction or width/direction attributes; 29 had already-correct baseline samples and do not need duplicate geometry. Three more ways (Godliman Street and two Tooley Street approaches) were withheld after a broader regression identified 13 mislabeled samples near St Paul's Churchyard and Druid Street. The corrected candidate retains 148 additional source ways across 49 previously mapped names. On the 1,990 retained centerline probes, prior main labeled 328 correctly and blocked 252, while both final local desktop and touch checks labeled 1,990/1,990 correctly, blocked zero, and round-tripped WGS84. All 205 already-correct checkpoints remained correct and clear on both layouts. Old Palace Yard/St. Margaret Street cross-street labels still work, and simulated walking (15.23 m) and driving (6.80 m) on William IV Street passed. The selected legs are not a claim of full streets, surveyed widths, grade, legal travel direction, precise lanes or complete routes. [Source review](sources/london-v52-road-review-2026-12-25.json), [bundled geometry](london-v52-integrated.json), [gate](london-v52-gate.json). Contains OpenStreetMap data © OpenStreetMap contributors under [ODbL](https://www.openstreetmap.org/copyright).

**Newly discovered playable area.** Crossroads uses the KC LiveCity map with the current KC source tile geometry, not an independently counted city; its story interiors and other non-georeferenced spaces remain excluded. The new road-only [anchor audit](sources/crossroads-v52-anchor-review-2026-12-25.json) checks all 18 named story/district anchors against 12 live KC tiles (simulated WGS84, 232 source road records, no addresses or buildings retained). Some named anchor positions snap to other streets, including 19th to E 20th, 39th/Troost to Forest Ave, Independence Ave to Maple Blvd; this is a selection/anchor review, not an in-game spawn or independent full-road verification. Hold story anchor changes until independently sourced same-name/grade/route and local gameplay tests pass. I-70 remains held at the I-170 direction-specific interchange checkpoint.

**National geometry acquisition.** [Coverage v5](us-regions/coverage-v5.json) adds ten I-70-state TIGER/Line primary/secondary reference chunks, 64,074 distinct source LINEARIDs (59,585 not in the prior national primary layer), 64,110 state associations, 65,324 parts, and 369,933.677 km summed source length (not unique network length). Missouri: 5,990 source features, 5,490 additional IDs. All state data is reference-only; no routing, gameplay integration, lane direction, spawn or new boundary is claimed. The complete compressed geometry is in Howard's saved files; all ten archive URLs, checksums and coverage in the [manifest](us-regions/ten-i70-states-highways-v2-manifest.json); deterministic replay and every decoded record passed validation.

The prior street-source read-only check against main d279955d5524ad838f61566ff03f8d7a8bde6d16 matched 16/16 map modules and all 16 checked routes, including Crossroads; availability is not a complete gameplay verification. Other city and road evidence is retained. The local candidate against d279955 passed 397 root tests and 22 mock-only adapter checks, 209 release tests, five SaaS tests, full casino build and browser audio check. These browser signals are not physical-device playback. Before publishing, main advanced to 95e9fb08753f7ff089760b92879af218065d7092; the rebased combined street and civic candidate passed the sequential release gates: 398/398 root tests, 22 mock-only adapter checks, 209/209 release tests, 5/5 SaaS tests, full casino build, and browser audio diagnostic. The final desktop and touch London checks each passed 1,990 retained centerline samples plus 205 existing control samples, junction labels, simulated movement and isolated online continuation filtering. The first control rerun intersected the local build directory replacement; the retry against the completed build passed. No source or gameplay assertion was relaxed.

# Previous Blueback street inventory v51 • 2026-12-25 CST

**9,581 distinct source-backed playable identities; 419 to 10,000 and 10,419 to 20,000.** We retain all established evidence and add verified local surface-centerline legs on five previously identified London streets, not five new identities. The five city profiles and existing gameplay bounds remain unchanged. The 34,047 screened outer-London candidate groups remain outside the playable ledger; the national primary-road and I-70 road/terrain packs are still separate source references.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 508 | 508 | 508 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,501 | 115 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **978** | **6,390** | **1,004** |

**London first.** In the Dec 24 pinned Geofabrik Greater London PBF, a broad match of existing ID-only reference groups identified 26 candidate OSM ways for further tag and geometry review. Fifteen source ways remain after conditional/proposed access, single-lane clearance and actual local collision holds. Their five names are Aldwych, Friday Street, Spring Gardens, The Sanctuary and Wellington Street. On these exact 345 source-segment probes, the previous runtime labeled none correctly and blocked 81; both the corrected desktop and touch local builds labeled 345/345 correctly, blocked zero and round-tripped WGS84 coordinates. Both also preserved the Old Palace Yard / St. Margaret Street cross-street labels, simulated walking 15.23 m and driving 6.80 m on Wellington Street, and the isolated online continuation filter. This is partial coverage, not verified lane placement, widths, whole-road connectivity or legal routing. Six candidate ways still fail clearance and five other source ways remain held. Source way IDs, raw tags, original coordinates, dates and hold explanations are kept in the [source review](sources/london-v51-road-review-2026-12-25.json), [bundled reference](london-v51-integrated.json) and [offline gate](london-v51-gate.json). Contains OpenStreetMap data © OpenStreetMap contributors, [ODbL attribution and terms](https://www.openstreetmap.org/copyright).

Read-only production inspection before this candidate: all 15 tested map/civic modules matched main 01d60d576fe50aa67b3551fb7f67b0fa6efa7884 and all 15 checked map/connected game routes returned HTML. This includes London, KC3D/District 3, Truth Ave KC, St. Louis, Columbia, Jefferson City, Cape Town, Anchorage, Dubai, Tokyo, I-70, Genine and the Werewolf page. These are availability and source-hash checks, not runtime proof of every road. I-170 remains held for direction-specific geometry; all maps retain prior evidence. Fictional streets and non-geographic interiors remain out of the atlas.

**I-70 water reference.** The new independently replayed [national v4 ledger](us-regions/coverage-v4.json) records 12 Census AREAWATER county archives, 926 unique HYDROID source IDs and 936 clipped polygon parts, all reference-only. No lane, water-level or bridge-deck heights and no new playable streets claimed.

Local combined release verification: 391 root tests and 22 mock-only adapter checks; 208 release tests; five SaaS tests; full casino build and browser audio check; London offline desktop/touch source geometry and movement gate; civic desktop/touch smoke. Source inventory validation recursively replayed v48 and confirmed 9,581 identities, all prior source evidence and v51's five mapping-status changes. The browser checks use disposable local data and signals, not physical speakers or surveyed streets.

---

# Blueback street inventory v50 • 2026-12-25 CST

**9,581 distinct playable street identities, 419 short of 10,000.** The v48 per-space totals still apply. The inventory retains 973 bundled identities, 6,385 bundled or sampled live, and 999 with comparable local gameplay samples. This pass adds 19 USGS bare-earth reference chunks across the existing Kansas City–St. Louis I-70 corridor. All 1,002 existing route checkpoints land in the 503,898-cell reference. The 40 m horizontal grid is documented separately from source vertical accuracy. The terrain pack adds zero runtime-mapped or gameplay-verified geometry and no new playable identities. The [v3 regional ledger](us-regions/coverage-v3.json) records the terrain and a cached national Census Primary Roads source.

At the I-170 interchange, distinct MoDOT direction checkpoints align closely to like-named Census lines while the current averaged I-70 marker is 69.03 m from the nearest eligible line at game mile 238.75. That interchange remains held for direction-specific geometry, grade, lane and collision validation. [Terrain assets and directional evidence](us-regions/README.md#missouri-i-70-bare-earth-terrain-reference)

**Kansas City reserve scenes.** Reviewed the new *Infinite Queen* challenge 13 Highland Avenue block and *HEAVELL* side chapter 4 Vine Street block. Both names already exist under Kansas City in the atlas. The Dec. 23 OSM-derived source measures 270.99 m on Highland from E 18th Street to the southern end, with E 19th Street at 152.95 m. The scene uses 270.60 m and 152.70 m. The northbound Vine reference from E 21st Street measures 121.96 m against the scene's 121.70 m. These comparisons sum source vertices on a spherical Earth; they verify approximate block scale. Both scenes are reserve content with stylized block geometry, and need live coordinate, turn and collision checks before a playable association can be verified. Keep the invented alleys and interiors outside the street ledger. [Source geometry and ODbL attribution](../../maps/streets/kc-18th-and-vine.json) · [Highland scene](../../reserve/infinite-queen/queen-level-13.js) · [Vine scene](../../reserve/heavell/heavell-side-04.js)

---

# Blueback street inventory v49 • 2026-12-25 CST

**9,581 distinct playable street identities, 419 short of 10,000.** This pass acquired a separate Missouri I-70 road reference for the existing 250.06-mile route. The [corridor pack and gate](us-regions/README.md#missouri-i-70-corridor-reference-pack) retain 11,272 clipped Census road parts across 12 county-equivalent areas, including 782 ramps and 59 highway service drives. The [national ledger v2](us-regions/coverage-v2.json) records this reference coverage separately.

The comparison places the largest source discrepancy near the I-170 interchange. No lane, bridge deck or Genine spawn was assigned. The v48 area counts and source evidence below carry forward.

---

# Blueback street inventory v48 • 2026-12-25 CST

**9,581 distinct source-backed playable street identities, 419 short of 10,000.** This pass extends offline London centerlines on nine previously mapped identities and introduces the U.S. region ledger and the first county road pilot. Net new playable identities: zero.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 503 | 503 | 503 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,501 | 115 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **973** | **6,385** | **999** |

**London.** The dated Greater London bulk extract and current OSM metadata back 38 surface ways, including Lambeth Palace Road on the Westminster Bridge side of the Thames, Old Palace Yard, Ludgate Hill and St Paul's Churchyard. The previous offline build matched 133 of 425 expected labels and blocked 36 probes. The candidate matches 425 of 425 with no blocked probes on desktop and touch. Both layouts resolve the Old Palace Yard and St. Margaret Street cross-street labels and walk 15.23 m and drive 6.79 m on Leadenhall Street. All 45 independent samples on Lambeth Palace Road and Great Dover Street fall within 2.86 m of a same-name TfL red-route line. The other names lack same-name coverage in that TfL layer. Five conditional Gracechurch Street ways and four Long Lane ways needing manual clearance review stay held. The existing grade hold at Blackfriars remains in force. Source ways are ODbL. Widths remain modeled where absent in OSM. [Source review](sources/london-v48-road-review-2026-12-25.json) · [Retained centerlines](london-v48-integrated.json) · [Offline gate](london-v48-gate.json) · [TfL comparison](sources/london-v48-tfl-comparison-2026-12-25.json) · [OSM terms](https://www.openstreetmap.org/copyright)

**United States.** The new ledger indexes 50 states and Washington, DC. A reproducible, WGS84 road-only pilot clips 94 named source features in Lawrence, Kansas. The reference stays outside the playable atlas pending runtime geometry, terrain and movement checks. [National ledger and pilot](us-regions/)

**Other playable areas.** The public read-only pass matched all 12 checked map modules to main. The latest *The Things We Keep* rooms use KC and St. Louis street names as story settings. The current room renderer has no georeferenced traversable street surface, so no new identity or gameplay sample is recorded. The established KC, Missouri and other international source evidence carries forward. [Scene location references](../../axiom0-casino/floor/the-things-we-keep-LOCATIONS.md)

The atlas retains 3,196 identified streets without bundled or sampled geometry and 8,582 without comparable local gameplay samples. The existing playable limits and distinct-count rules apply. The new centerlines have been checked along sampled legs. Full routing, turns, grade and lane placement still require validation.

---

# Blueback street inventory v47 • 2026-12-25 CST

**9,581 distinct source-backed street identities, 419 short of 10,000.** This pass extends 18 existing London streets, adds offline centerlines for 22 already identified Cape Town streets, and records 48 additional Kansas City metro road-tile matches. Net new identities: zero.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 503 | 503 | 503 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,501 | 115 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 45 | 45 | 45 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **973** | **6,385** | **999** |

**London.** The bounded bulk extraction and current OSM way check produced 51 eligible ways. The baseline matched 110 of 580 labels and blocked 58 probes. Desktop and touch each matched all 580 and had zero blocked probes. The sample includes additional curved surface legs on Stamford Street and York Road by Waterloo and Northumberland Avenue by the Thames. The independent TfL red-route check placed 192 of 219 sample points within 12 m of a like-named TfL line. All 93 Stamford Street samples agreed within 1.48 m. Twenty-seven Marshalsea Road samples lacked nearby like-named TfL coverage. Six ways remain held, including Poultry, Gracechurch Street and three Duke Street Hill legs. The Blackfriars hold continues because the documented A3211 underpass and A201 bridge approach occupy different levels. [Source review](sources/london-v47-road-review-2026-12-25.json) · [Runtime catalog](london-v47-integrated.json) · [Gameplay checks](london-v47-gate.json) · [TfL comparison](sources/london-v47-tfl-comparison-2026-12-25.json) · [Blackfriars transport assessment, section 18.4](https://tideway.london/media/1177/transport-assessment_blackfriars-bridge-foreshore.pdf#page=43)

**Cape Town.** Twenty-two source ways cover 22 names. The baseline missed all 570 labels and blocked 104 probes. Both layouts matched all 570 labels and coordinate round trips with zero blocked probes. All 342 comparison points on retained ways are within 3.66 m of a matching municipal centerline. Longmarket Street remains held for restricted access. Vos Street remains held because the municipal record ends at the Strand Street junction and the longest unmatched sample is 41.67 m from the municipal Vos segment. The road widths are modeled when absent in OSM. [Source review](sources/cpt-v47-road-review-2026-12-25.json) · [Runtime catalog](cpt-v47-integrated.json) · [Gameplay checks](cpt-v47-gate.json) · [Municipal offset comparison](sources/cpt-v47-municipal-comparison-2026-12-25.json)

**Kansas City metro.** Twenty-four bounded road-only tile requests produced 48 additional exact matches across six municipal or county areas. The largest source-to-decoder offset was 0.048 m. The local walk/drive replays used Knight Street in Merriam and Royalty Way in Overland Park. [Source, tile and movement status](kc-metro-v47/)

The inventory has 3,196 identities without bundled or sampled geometry and 8,582 without comparable local gameplay checks. Full route continuity, lane placement and grade separation remain unverified outside the checked legs. The existing playable limits and distinct-count rules apply. Fictional roads and non-georeferenced interiors are outside the inventory. Earlier catalog versions and scene overlaps retain their source evidence. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Independent comparison by Transport for London, [OGL v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

---

# Blueback street inventory v46 • 2026-12-25 CST

**9,581 distinct source-backed streets, 419 short of 10,000.** This batch adds offline centerlines to 40 existing identities and records 48 more Kansas City live-tile matches. Nine previously bundled London identities gained additional segments. The distinct count is unchanged.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 503 | 503 | 503 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,453 | 113 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 23 | 23 | 23 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **951** | **6,315** | **975** |

**London.** Inside the existing offline rectangle, 76 OSM surface ways cover 28 existing names. The batch includes parts of Upper Thames Street, Victoria Embankment and the Waterloo Bridge approaches. The previous build gave the expected label at 33 of 1,110 checkpoints and blocked 118. Desktop and touch each matched all 1,110 labels and WGS84 round trips with zero blocked probes. Both resolved the Old Palace Yard and St. Margaret Street cross-street labels and walked 15.23 m and drove 6.80 m on Victoria Embankment. Eleven ways were held for access, direction or structural review, including four Blackfriars Underpass ways and two time-restricted ways on Poultry and Gracechurch Street. The London and Cape Town live import now also skips conditional vehicle access and direction tags. A bounded TfL red-route extract returned 845 features. Across 12 shared names, 358 of 495 sampled OSM positions were within 12 m of a like-named TfL centerline. Marshalsea Road and Minories had no nearby like-named TfL match. Waterloo Road and Victoria Embankment have partial agreement. The independent comparison leaves the remaining legs open. Three TfL slip-road links add no distinct street. [Source review](sources/london-v46-road-review-2026-12-25.json) · [Offline catalog](london-v46-integrated.json) · [Game checks](london-v46-gate.json) · [TfL comparison and reference IDs](sources/london-v46-tfl-comparison-2026-12-25.json)

**Cape Town.** Twenty-seven OSM ways cover 21 names inside the existing offline rectangle. The previous build gave none of the 915 expected labels and blocked 300 checkpoints. Desktop and touch each matched all 915 labels and WGS84 round trips with zero blocked probes. Both layouts resolved the Pentz Street and Upper Leeuwen Street intersection and walked 15.23 m and drove 6.80 m on Lion Street. Four uncertain-width ways were held. This batch uses OSM geometry and does not extend the separate municipal comparison previously performed at Sachs Street. [Source review](sources/cpt-v46-road-review-2026-12-25.json) · [Offline catalog](cpt-v46-integrated.json) · [Game checks](cpt-v46-gate.json)

**Kansas City.** Twenty-four bounded road-only tile requests yielded 48 exact name and centerline matches across seven municipal or county areas. The largest independent horizontal offset was 0.0259 m. Verde Drive in Kansas City, Kansas and Clear Creek Drive in Parkville also passed disposable desktop and touch walking and driving fixtures respectively. The remaining 46 matches are decoder checks. [Tile evidence and source IDs](kc-metro-v46/) · [Census TIGERweb](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer)

The atlas still has 3,266 identities without bundled or sampled geometry and 8,606 without comparable local gameplay checks. Gameplay counts describe checks along retained segments. Surveyed widths, lane placement, grade and full connectivity beyond the checked segments remain open. Approximate arterials are still labeled as such. The two offline boundaries stayed the same. Fictional roads and non-georeferenced interiors are outside the inventory. Existing CSVs, alias evidence and overlap records remain the source of the distinct count. Reconcile the batch with `python tools/street-atlas/check-atlas-v46.py`. Geometry attribution: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Comparison data: Transport for London, [OGL v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

---

# Blueback street inventory v45 • 2026-12-25 CST

**9,581 distinct source-backed streets**, **419 short of 10,000**. No new identities were counted. One Olathe spelling alias was removed from the distinct count, with both source records preserved. London and Cape Town add offline geometry on 18 existing identities.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 484 | 484 | 484 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,672 | 89 | 5,405 | 111 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 2 | 2 | 2 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,581** | **911** | **6,227** | **933** |

**London.** The dated Geofabrik bulk record and two bounded OSM requests establish 34 eligible source ways representing 16 existing names inside the current offline rectangle. The cohort includes Great George Street by Parliament Square and segments of Aldgate, Eastcheap, Fenchurch Street and Ludgate Hill. One Poultry way and one Princes Street way remain held for source review. The previous offline build missed all 525 labels and blocked 126 checkpoints in the retained cohort. Desktop and touch each matched all 525 labels and WGS84 round trips with zero blocked probes. Each layout walked 15.23 m and drove 6.81 m on Fenchurch Street. The [source review](sources/london-v45-road-review-2026-12-25.json), [gate](london-v45-gate.json) and [catalog](london-v45-integrated.json) retain the exact geometry and exclusions. Lane widths and full route continuity are unverified. © OpenStreetMap contributors, ODbL.

**Cape Town.** Two source legs now connect at the shared OSM node between Sachs Street and Upper Bloem Street. The prior offline build missed all 60 labels and blocked 20 checkpoints. Local desktop and touch matched all 60 labels with zero blocked probes, and walking 8.99 m and driving 6.81 m each crossed the correct street-name handoff. The nearest intersection names and simulated GPS draw from those same centerlines. The [pack](cpt-v45-integrated.json) and [gameplay gate](cpt-v45-gate.json) link the earlier independent municipal comparison. This pass's broader municipal bulk request did not return the layer. City linework was used only for comparison and is not redistributed. Cape Town Night 2 is in reserve. Its plan includes corridors east of the current Cape Town rectangle and adds no identities to this public-play count. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

**KC metro.** The [tile evidence](kc-metro-v45/) covers 43 new exact decoder matches across seven municipal or county areas at a maximum sampled centerline offset of 0.0401 m. Two tile requests failed after retry, leaving four references unchecked. The adjacent Olathe tiles share the same source line at their seam. Current OSM ways 36806866 and 237542795 corroborate South Carriage Road, including fragments called S Carraige Rd in TIGER. Ninety-five centerline probes across the two tiles are within 2.11 m of the OSM linework. The HUD now uses S Carriage Rd on those two tiles and retains the original spelling in source metadata. The [crosswalk](sources/kc-olathe-carriage-v45-2026-12-25.json) keeps both source features and counts them once. The local desktop HUD and movement test used the previously misspelled leg. The touch smoke walked and drove on Eagle Lane with the expected label and simulated coordinate updates. These were isolated road-only fixtures. The name correction preserves centerline coordinates and limits its scope to the two affected tiles.

The six-city local recheck passed 23,288 retained source label and GPS samples across desktop and touch, with zero blocked probes. Both layouts passed 70 bridge checkpoints, four bridge-approach name and GPS checks, and ten I-70 checkpoints with local driving. Public build `91ba501` matched the 12 checked map modules and returned HTTP 200 on all 18 checked map routes. The deduplicated count replays the existing KC ordinal crosswalk, metro increments and the single new Olathe alias. Run `python tools/street-atlas/check-atlas-v45.py` to verify it. Across the inventory, 3,354 streets lack bundled or sampled live geometry and 8,648 lack comparable local gameplay samples. Existing per-scene overlaps remain evidence only. The playable boundaries are unchanged. Fictional roads and non-georeferenced interiors remain outside the inventory.

---

# Blueback street inventory v44 • 2026-12-25 CST

**9,582 distinct source-backed identities across the playable inventory**, up **1**, with **418** to reach **10,000**. Sachs Street in Cape Town now clears an existing name collision hold. London gains offline centerlines on 15 existing identities and Kansas City gains served-geometry evidence on 46.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London | 976 | 468 | 468 | 468 |
| Kansas City metro (KC3D / Truth Ave exterior) | 7,673 | 89 | 5,362 | 109 |
| St. Louis | 168 | 111 | 111 | 111 |
| Columbia | 149 | 129 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 | 2 |
| Cape Town | 224 | 0 | 0 | 0 |
| Dubai | 132 | 0 | 0 | 0 |
| Tokyo | 83 | 0 | 0 | 0 |
| **Total** | **9,582** | **893** | **6,166** | **913** |

**London.** The pinned Geofabrik Greater London extract was screened inside the existing offline bounds. Two bounded OSM requests verified current names, versions and tags for 33 source ways. The [source review](sources/london-v44-road-review-2026-12-25.json), [catalog](london-v44-integrated.json) and [gate](london-v44-gate.json) retain 29 ways on 15 already-counted streets, including Watling Street, Pilgrim Street and St Andrew's Hill. The previous build missed all 405 labels and blocked 46 checkpoints across those retained ways. Desktop and touch each matched all 405 source labels and WGS84 round trips with zero blocked probes. Watling Street passed 15.23 m of walking and 6.81 m of driving on each layout, with the expected street in the HUD. Four ways remain held, including a Russell Street fragment with a local HUD or clearance conflict. Widths are modeled where absent from the source. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

**Kansas City.** One cached and 24 freshly requested public road-only tiles yielded 51 references, 46 exact source-to-decoder matches and five spelling or ordinal holds. The maximum offset among accepted references was 0.0315 m. Local movement and simulated WGS84 passed on Mettee Street in Lenexa (desktop) and Hillcrest Drive in Platte City (touch). The other 44 added samples establish decoder and road mesh agreement at the reference only. The [v44 evidence](kc-metro-v44/) lists source IDs, dates, tiles, offsets and statuses. Live-tile coverage is provider dependent. [Census TIGERweb](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer)

**World Tour.** The bounded recheck carried forward 3,193 source ways in Cape Town, Dubai and Tokyo and reproduced positive overlap for all 439 currently counted street identities. Of those, 202, 115 and 75 respectively overlap the existing offline boxes and remain candidates for local geometry. Cape Town's [Sachs Street review](sources/cpt-v44-street-names-2026-12-25.json) retains the current OSM way and its shared node with Upper Bloem Street. Both roads have separately named municipal centerlines. The 15 Sachs samples were within 2.74 m of the municipal record. The older cached Upper Bloem line merged the two names. Lower Street remains held because the municipal query found Cullinan records and yielded no separate Lower record. Municipal linework stayed local for comparison. [City of Cape Town Transport Road Centreline](https://citymaps.capetown.gov.za/agsext/rest/services/Theme_Based/ODP_SPLIT_6/FeatureServer/8)

The local six-city replay matched 23,288 retained source label and GPS samples with zero blocked probes across desktop and touch. Each layout passed 70 bridge checkpoints, four bridge-approach HUD/GPS checks and ten I-70 route checkpoints with local driving. The baseline public build at `3689671` matched 12 served map modules and returned HTTP 200 on 24 read-only map and game routes. [Previous London bridge evidence](v18-london-footbridges.csv)

Across the inventory, 3,416 identities lack bundled or sampled live geometry and 8,669 lack comparable gameplay samples. The count replays the 730-entry [KC ordinal crosswalk](v28-kc-ordinal-aliases.csv) and the v29/v30 disjoint metro additions. Street counts are deduplicated across scene memberships. Existing bridge approaches, I-70 and scene overlaps carry forward. Playable boundaries are unchanged. Fictional roadways and non-georeferenced scenes remain outside the geographic inventory. Whole-route connectivity, grade separation beyond the checked crossings, lanes and traffic direction remain open. The next eligibility checks are additional named roads inside the current playable boxes and separate-authority records for unresolved name conflicts.

---

# Blueback street inventory v43 • 2026-12-25 CST

**9,581 distinct source-backed identities** remain in the playable inventory, **419 below 10,000**. This batch bundles source geometry for **50 existing London streets** and confirms source-to-live tile agreement for **54 existing Kansas City metro streets**. No new identity qualifies for the count this pass.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London |976|453|453|453|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|5,316|107|
| St. Louis |168|111|111|111|
| Columbia |149|129|129|129|
| Jefferson City |115|93|93|93|
| I-70 Across Missouri |1|1|1|1|
| Anchorage |61|2|2|2|
| Cape Town |223|0|0|0|
| Dubai |132|0|0|0|
| Tokyo |83|0|0|0|
| **Total** |**9,581**|**878**|**6,105**|**896**|

The [London source review](sources/london-v43-road-review-2026-12-25.json) compared the dated Greater London Geofabrik extract against existing runtime ways and local inventory rows. It checked 66 selected way IDs and their current versions and tags using three bounded OSM requests. Four ways remain held for source review. The [geometry catalog](london-v43-integrated.json) and [validation gate](london-v43-gate.json) cover 62 newly bundled public surface ways, including portions of Shad Thames, Upper Ground, Queen Victoria Street and Park Street. Desktop and touch each matched 1,135 sampled source labels and WGS84 round trips with zero blocked probes. The previous offline runtime missed all 1,135 labels and blocked 204 probes. The Ufford Street smoke moved 15.23 m walking and 6.80 m driving on both layouts with the expected street label. The existing playable box is unchanged. Widths remain modeled where absent from the source. These checks cover sampled centerlines, clearance and map projection, with whole-street navigation, surveyed widths and independent lane geometry still open. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

The [Kansas City tile evidence](kc-metro-v43/) contains 54 matches across six municipal or county areas. The read-only check requested 24 tiles and reused one road-only tile. Five requests remained unavailable after a retry, covering 14 unchecked references. The game decoder agreed with 54 of the 60 available source references. Six spelling or canonical-name differences remain held. The largest accepted decoder offset was 0.0462 m from the retained source sample. The public tile geometry remains provider-dependent. A desktop fixture walked 1.50 m and drove 1.80 m on NW Highcliffe Court. A touch fixture walked 1.56 m and drove 1.81 m on Prairie Creek Drive. Both kept the expected HUD street and updated simulated WGS84 coordinates. The remaining 52 new matches lack comparable gameplay samples. Across the full inventory 3,476 lack bundled or sampled live geometry, and 8,685 lack local gameplay samples. [Census TIGERweb source](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer)

The existing search reviewed 64 London uncounted name groups for existing-boundary overlap, aliases and access status. The Camden Flitcroft Street source geometry clips to a fragment outside the offline playable box. The City of London Panyer Alley source fragment is also beyond that offline edge. The Southwark street list records Horsemongers Mews as private. These examples stay out of the playable total. The two Wicked Cricket preview candidates remain held while production opens Series 1 and their corridors stay gated. Non-georeferenced interiors and fictional roads remain outside the inventory. [Camden traffic schedule](https://www.camden.gov.uk/documents/d/guest/moving-traffic-map-based-consolidation-notice-of-proposal-dated-14-may-2026) · [City of London Panyer Alley record](https://democracy.cityoflondon.gov.uk/documents/s131107/19-00939-FULL%20Committee%20Report.pdf) · [Southwark street list](https://services.southwark.gov.uk/assets/attach/8432/Street-list-June-2020.pdf)


Read-only public checks on `6280074` and `a74d887` each matched 12 served map modules and all 18 map routes. Genine and Wicked Cricket both returned their published entry pages on `a74d887`. The six-city browser sweep passed all 23,288 existing source-label samples with zero blocked probes across desktop and touch. The rebased build passed the prior 915-point London replay and the Golden Jubilee and Millennium bridge regression, with 70 bridge checkpoints and four approach HUD/GPS samples on each layout. I-70 passed ten MoDOT checkpoints and local driving on each layout.

[Keeper of the Rage corridor review](sources/kc-keeper-v43-corridors-2026-12-25.json) covers the newly published Kansas City game. The source comparison checked **6,682 simulated position samples** across 81 series-stage combinations against cached 2025 Census TIGER/Line county linework and the nine shipped tile bundles. The West 19th Street label previously persisted 88.23 m beyond its named centerline. The shared scene/GPS heading now follows the first East 19th Street leg and the HUD changes at Main Street in either direction. The worst sampled horizontal offset against TIGER/Line on this stage fell to **0.80 m**. The independent [OpenStreetMap junction](https://www.openstreetmap.org/node/190977002) agrees on the street-name change and is 2.01 m from the Census vertex. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The ledger records nine existing street identities across nine stages with source IDs and game-space associations. The player deck is fictional, so the scene references add no new mapped streets or road-play verification. The new She Devil shopfronts use the existing frame and do not expand its playable boundary. The Things We Keep uses authored story scenes.

On the Dec 25 recheck, public build `e8ff028` matched all 17 checked map and civic modules and returned HTTP 200 on all 22 map and game routes. The local 3D Crossroads check walked west-to-east and back on desktop and touch with the expected HUD labels and simulated coordinates. Traffic direction and connectivity outside the sampled corridors remain open.

---

# Blueback street inventory v42 • 2026-12-24 CST

The inventory remains at **9,581 distinct source-backed identities**, with **419 to reach 10,000**. This candidate bundles 56 surface ways for **33 existing London identities**. The earlier bridge and approach records remain in the atlas.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry | Local gameplay samples |
|---|---:|---:|---:|---:|
| London |976|403|403|403|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|5,262|105|
| St. Louis |168|111|111|111|
| Columbia |149|129|129|129|
| Jefferson City |115|93|93|93|
| I-70 Across Missouri |1|1|1|1|
| Anchorage |61|2|2|2|
| Cape Town |223|0|0|0|
| Dubai |132|0|0|0|
| Tokyo |83|0|0|0|
| **Total** |**9,581**|**828**|**6,001**|**844**|

The [London source review](sources/london-v42-road-review-2026-12-24.json) scanned 66 dated ways from the pinned Greater London OSM extract and checked current names, versions and tags through three batched OSM read requests. Eight source ways remain on hold for manual review, including sections of Bear Gardens, Queenhithe and Stoney Street. Desktop probing of the initial candidate exposed building collisions on one Swan Lane way and one Exeter Street way. Both ways are held. Their identification evidence remains in the ledger. The 56 retained ways missed all 915 labels in the prior offline runtime, with 136 blocked probes. Centerline widths use a game approximation unless source-tagged. Source © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

Local desktop and 390 × 844 touch Chromium each passed **915/915** street labels and WGS84 round trips with zero blocked checkpoints. Savoy Place walked 15.23 m and drove 6.80 m with the expected HUD street. The [London geometry catalog](london-v42-integrated.json) and [validation gate](london-v42-gate.json) retain the exact bundled ways, holds, identical city profile hash and per-layout results. **844** distinct identities now have local gameplay samples and **8,737** lack equivalent local samples. The Golden Jubilee and Millennium regression passed 70 bridge checkpoints and four approach HUD/GPS junctions per layout with zero blocked probes. Full road connectivity, turn legality, lane widths and physical devices remain unverified.

The online road filter continues to skip stable bundled way IDs and the earlier name-based exclusions for legacy bundles. The new partial bundles admit eligible same-name continuations on unbundled ways. The fixture tests an unbundled continuation against bundled, restricted, one-way and elevated examples. The offline v40 source cache still contains 2,962 additional geometry-backed identities beyond this game geometry count. Another 618 lack equivalent source geometry. In total, 3,580 identities lack bundled or sampled live source geometry. Fictional and non-georeferenced streets stay out of the identity count.

The public read-only check on main 447f03c returned all 18 existing map routes and 12 byte-matching map/civic modules. The new **The Things We Keep** anthology uses street labels in choice-driven scenes. Those labels do not establish a navigable real-world road network, so the game adds no atlas identities. [Episode 15 junction review](sources/kc-episode15-v42-review.json) found four source-backed marker offsets of **67.7–340.8 m** and one unresolved Broadway/Armour name pairing. The E 31st Street and Indiana Avenue vertex independently agrees with OSM within 2.09 m. These timed marker changes remain held for route and clock verification, along with the already documented Episode 14 candidates.


Main advanced through `2bb5e4a` to `f795cf3` during verification. Both public builds matched all 12 map and civic modules and returned 200 on all 18 existing map routes. The unchanged geometry checks across six cities matched 23,288 labels and WGS84 round trips across desktop and touch with zero blocked probes on the initial candidate. I-70 passed ten MoDOT checkpoints per layout and moved 3.859 game metres in both local driving replays.

The newly shipped Wicked Cricket source configures 20 named corridors across ten cached map areas. The public progression gate currently opens Series 1, while all of these corridors belong to Series 2–9. The [corridor review](sources/wicked-cricket-v42-review-2026-12-24.json) reproduces 19 distinct names and their exact scene associations, source IDs, WGS84 endpoints and straight-corridor implementation. Seventeen names already appear in the street inventory. [Two new candidates](wicked-v42-identity-candidates.csv), Billups Avenue and Church Road, overlap configured St. Louis preview corridors and independently match the U.S. Census 2026 TIGER/Line city extract. The 21 samples per corridor were within 2.124 m and 2.680 m of their respective TIGER/Line centerlines. Both candidates stay outside the current playable count until their series open. The core ten files and v29/v30 ledgers reproduce the 9,581 counted identities.

Genine arrived on `f795cf3` with 100 selectable routes across 81 chapters. The [route crosswalk](genine-v42-overlaps.csv) links all 50 Kansas City and 50 St. Louis routes to existing street keys and records chapter and route number, three WGS84 references, extent and source. Ninety-seven source IDs match the core ledgers directly. The other three match verified segment IDs in prior sample evidence. The routes add 100 scene associations and zero distinct identities. The HUD formerly kept identical WGS84 coordinates across two rendered lanes 6.4 m apart. It now derives the simulated WGS84 position from the same lateral sample as the rendered car. Chouteau Avenue and North Jefferson Avenue use OSM ways, and the active route now credits the relevant publisher. Both emulated layouts drove center, left and right lanes. The six HUD readings were within 0.984 m of their projected simulated lanes at the displayed precision.

---

# Blueback street inventory v41 • 2026-12-24 CST

The atlas contains **9,581 distinct source-backed street identities**. This batch corrects **19 already identified London streets** and leaves the 10,000 milestone **419 identities away**. The Civic v16 pass adds two service links and one map stop. The stop does not alter the road inventory.

| Playable area | Identified | Bundled source geometry | Bundled or sampled live geometry |
|---|---:|---:|---:|
| London |976|370|370|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|5,262|
| St. Louis |168|111|111|
| Columbia |149|129|129|
| Jefferson City |115|93|93|
| I-70 Across Missouri |1|1|1|
| Anchorage |61|2|2|
| Cape Town |223|0|0|
| Dubai |132|0|0|
| Tokyo |83|0|0|
| **Total** |**9,581**|**795**|**5,968**|

The [v40 offline source cache](https://github.com/therealstablegenius/blueback-gaming/commit/68ee7952feb08e2bcbb957f75c265530745f06a0) contains this cohort. Of 3,014 v40 backfills, 2,995 still have source-cache geometry only. An additional 618 identities lack equivalent source geometry. The candidate has local gameplay samples for 811 identities and 8,770 lack equivalent samples. Existing fictional roads, interior-only spaces and non-georeferenced areas do not contribute identities.

The cache covers Greater London from the dated Geofabrik OSM extract. A bounded OSM API multiread confirmed exact way versions and names of 20 selected single-way surface streets. The [source ledger](sources/london-v41-road-review-2026-12-24.json) retains IDs, source times and exact coordinates, full source tags and pinned extract checksum. Dean's Yard is held because the source restricts motorcars. The existing public London runtime returned 0/490 correct labels across the 19 candidate ways, with 97 blocked centerline checkpoints in local desktop browser reproduction. Disposable desktop and touch Chromium each returned 490/490 with zero blocks and exact HUD latitude/longitude at a source checkpoint. Mitre Road walked 15.23 m and drove 6.81 m with the expected label on both layouts. Existing Golden Jubilee and Millennium bridge coverage passed 70/70 centerline checkpoints and 4/4 approach HUD/GPS checks per layout with zero sampled obstructions. These changes include Pudding Lane, Watling Court and St. Dunstan's Hill. Width remains a 9 m game approximation. The map pack does not establish surveyed width, full street connectivity, turn restrictions or lane accuracy. Source © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

The newly shipped Truth Ave Episode 14 has four named-junction markers approximately 290–2,133 m from matching shared TIGER/Line vertices. Three of those vertices were independently corroborated by OSM within 3.97 m. A fifth named pair lacked a shared source vertex. [Episode 14 mission marker evidence](sources/kc-episode14-v41-review.json) retains the source IDs, coordinates and offsets. I kept the timed objectives in place pending a full local route, clock and arrival check and resolution of the two ambiguous road names.

The cross-city regression returned 23,288 matching named checkpoints and zero blocked probes across London, Truth Ave Kansas City, St. Louis, Columbia, Jefferson City and Anchorage on desktop and touch. An intermediate test build temporarily removed some decorative assets while this extended sweep was running. Its name, position and collision probes completed, and the focused London and civic browser tests ran before the shared build changed.

The I-70 replay passed ten MoDOT checkpoints per layout and moved 3.859 game metres in local driving on each. This checks the compressed game route against the existing public checkpoint references.

The public main check covered 12 byte-matched map/civic modules and 18 read-only route GETs through London, KC3D, Truth Ave cities, I-70 and georeferenced spinoffs. The unrelated Truth Ave Episode 14 arrived during the check and the candidate was based on its commit. The release requires a clear current-main window. [Candidate gameplay and centerline probe](../../deploy/check-london-v41-roads.py).

---

# Blueback street inventory v39 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero newly identified); **419 remain** to 10,000. This pass adds geometry evidence for **223 existing identities**: 17 additional bundled London centerlines and 206 Kansas City metro source-to-game tile checkpoints. **5,949** have bundled or sampled live source geometry; **3,632** remain identification-only. **776** have bundled geometry; **792** retain distinct local gameplay sample coverage, **8,789** lack equivalent local samples. No boundaries, fictional-road counts or prior identities changed. This candidate reconciles the previously tested v38 street and v15 civic work onto intact current main e5a13c023fbf4f873c850ac4c8468e40545ba8cf.

| Playable area | Identified | Bundled geometry | Bundled or sampled live geometry |
|---|---:|---:|---:|
| London |976|351|351|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|5,262|
| St. Louis |168|111|111|
| Columbia |149|129|129|
| Jefferson City |115|93|93|
| I-70 Across Missouri |1|1|1|
| Anchorage |61|2|2|
| Cape Town |223|0|0|
| Dubai |132|0|0|
| Tokyo |83|0|0|
| **Total** |**9,581**|**776**|**5,949**|

London first: five bounded official OSM read-only multi-fetch requests retrieved 50 previously identified named ways and 302 nodes. The [source review](sources/london-v39-road-review-2026-12-24.json) preserves dated versions, IDs, exact vertices, source tags, and positive-length play-box overlap. Seventeen public surface-way candidates (including Laurence Pountney Lane, Kennett Wharf Lane, John Carpenter Street and Great Guildford Street) reproduced **0/375** exact HUD names and **53** blocked probes in the previous candidate. All seventeen [integrated ways](london-v39-integrated.json) passed **375/375 per desktop and touch viewport** after correction, with zero collision probes and WGS84 round-trip errors below 1e-9 degrees. Fair Street walking 15.23 m and driving 6.80 m retained the expected street label on both layouts. The other 33 ways remain unintegrated for direction, access, grade, class or boundary review, explicitly including Leake Street's grade ambiguity, King Charles Street's restrictions and Hammett Street's vehicle restriction. Existing bridge and approach geometry is preserved. Width remains an approximation (9 m except tagged Great Guildford Street 6 m); no full-street, surveyed lane, elevation, legal access or routing assertion. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

[KC metro v39 crosswalk, road-only fixtures and manifest](kc-metro-v39/) document 206 exact named matches of 210 references actually compared. 72 bounded fresh tile requests (69 retrieved, three unresolved after retry) plus one retained tile provided 70 road-only meshes. Nine requested references in unavailable tiles are explicitly held; four retrieved ordinal name conflicts are also held. Max reference-to-actual-decoder offset 0.0519 m; this is numerical source agreement, not surveyed accuracy. Existing live geometry is not newly bundled. Newbury Lane (Independence) desktop fixture walked 1.56 m / drove 1.67 m; Shadowbrook Drive (Kearney) touch viewport keyboard fixture walked 1.56 m / drove 1.76 m. Both passed HUD name and changing simulated WGS84. Local road-only flat terrain fixtures are not physical-device, full-road or offline live-tile validation. Source: Census [TIGERweb transportation](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer), public-domain US government data, [terms](https://www.census.gov/about/policies/quality/copyright.html). No private addresses or actual player location retained.

At start, public /health was healthy DEMO_ONLY, /build.json matched e5a13c023fbf4f873c850ac4c8468e40545ba8cf, all 12 map/civic source modules matched main bytes and all 18 map routes returned 200 on the first read-only GET. Cached Anchorage, Cape Town, Dubai and Tokyo inventories reproduced 61, 223, 132 and 83 identities respectively. Prior KC v33–v38 evidence checks passed. The v28 ordinal alias reconciliation reproduced 3,438 canonical Kansas City core identities and 5,346 core total; the v29 and v30 inventory validators reproduced 3,124 and 1,111 additions respectively, preserving 9,581 total. Previous London bridge, eastern Missouri and I-70 source inventories remain intact; no new independently sourced identity or playable boundary was established in this pass. Fictional roads, interiors and non-georeferenced spaces are not applicable. Additional distinct identities require new evidence inside existing bounds or separately approved expansion; overlapping scene and route memberships do not increase identity count.

Combined local smoke passed prior v37 and v38 London road samples, plus 70/70 previously validated bridge checkpoints and 4/4 approach HUD/GPS junctions on each layout (zero collision probes). Golden Jubilee and Millennium bridge movements passed. The independently authorized civic v15 menu was also reconciled: 130 unique resource links and 28 map stops; desktop and mobile menu, radar failure recovery, district tour and paraglider smoke passed. Fresh read-only source retry returned 200 for the Clerk and county assessment pages and a 403 challenge for Census QuickFacts (official rendered page verified previously; direct availability unverified). No personal/case/parcel records or official-service availability imported.

Final sequential gates passed: 325 root tests plus 22 mocked Peer Pay checks, 175 release checks, five SaaS checks, fresh casino build, browser audio signal checks, new and retained KC movement samples, 51 nested casino tests and local sandbox tamper-detection demo. Final built-tree Newbury Lane walk 1.50 m / drive 1.65 m, Shadowbrook Drive walk 1.56 m / drive 1.57 m, expected GPS and labels. Physical-device playback and survey are not established. All release changes limited to the street atlas and public-reference menu.

Reproduce with tools/street-atlas/check-kc-metro-v39.py and .mjs, deploy/check-london-v39-roads.py, deploy/test-kc-metro-v39.py, and prior London bridge/approach checks. Source review helper build-london-v39-review.py consumes bounded cached OSM responses; extract-kc-metro-v39.py performs at most 72 fresh three-concurrent tile reads. Source hypotheses without passing gameplay evidence remain held.

---

# Blueback street inventory v38 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero newly identified); **419 remain** to 10,000. This pass adds geometry evidence for **231 existing identities**: 20 newly bundled London centerlines and 211 Kansas City metro source-to-game tile checkpoints. **5,726** have bundled or sampled live source geometry; **3,855** are identification-only. **759** have bundled geometry. Local gameplay sample counts are distinct street identities, not road segments or points. No playable boundary, prior identity or fictional-road count changed.

| Playable area | Identified | Bundled geometry | Bundled or sampled live geometry |
|---|---:|---:|---:|
| London |976|334|334|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|5,056|
| St. Louis |168|111|111|
| Columbia |149|129|129|
| Jefferson City |115|93|93|
| I-70 Across Missouri |1|1|1|
| Anchorage |61|2|2|
| Cape Town |223|0|0|
| Dubai |132|0|0|
| Tokyo |83|0|0|
| **Total** |**9,581**|**759**|**5,726**|

London first: four bounded official OSM read-only multi-fetch requests retrieved 50 previously identified named ways and 281 nodes. The [source review](sources/london-v38-road-review-2026-12-24.json) retains source IDs, source edit dates, clipped overlap and exact source vertices. Of 22 initially eligible surface-way candidates, All Hallows Lane and Catherine Street each exposed one blocked checkpoint and remain on hold; 28 other ways were held for class, access, level, direction or boundary review. The [20 accepted roads and checkpoint evidence](london-v38-integrated.json) reproduced 0/535 exact telemetry street names and 135 blocked probes before integration, then passed 535/535 on **each** desktop and touch viewport with zero sampled obstructions and WGS84 round-trip errors below 1e-9 degrees. Brunswick Court moved 15.23 m walking and 6.80 m driving with the expected street name in both layouts. Existing bridges passed 70/70 source checkpoints and 4/4 approach HUD/GPS junctions per layout, zero collisions; Golden Jubilee and Millennium bridge movement passed. The prior seven v37 streets passed 115/115 checkpoint samples in both layouts. Width 9m is a game approximation except Chicheley Street (source width tag 7.5m); actual lanes, direction/level and full streets remain unverified. Source attribution: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

[KC metro v38 crosswalk, road-only tiles and manifest](kc-metro-v38/) retain 211 existing identities with exact named nearest-centerline matches across 72 fresh public fixed-grid tiles (216 attempted); max independent reference offset 0.0421 m, actual decoder offset 0.0423 m. The five ordinal name differences are held, not counted as new identities or accepted geometry. The KC runtime already served these lines; this is new evidence, not additional bundled gameplay geometry. Source: US Census [TIGERweb transportation service](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer), public-domain US government data, [terms](https://www.census.gov/about/policies/quality/copyright.html). Only public named road geometry retained; no private address or physical player positions. Offsets compare references to decoded source, not field-survey accuracy.

At pass start the public build was 67b00a4e67342cd25ac698813f50ac3e199f094e, health DEMO_ONLY, all 12 map/civic source modules identical to this base and all 18 readonly map route GETs returned HTTP 200. Cached Anchorage and Cape Town/Dubai/Tokyo identity inventories reproduced (61, 223, 132, 83). Prior KC evidence validators v33–v37 passed. No new confirmed playable geographic bounds or distinct identities. The earlier bulk county, overseas, I-70 and London inventories remain intact; fictional roads, interiors, marine and non-georeferenced game areas remain excluded. New distinct identities need new source-backed overlap or separately approved boundaries. No padding.

**773** identities retain local gameplay sample coverage; **8,808** lack equivalent local sampling. Lloyd Street (Kansas City, KS) desktop walked 1.62 m / drove 1.66 m; Coachlight Circle (Smithville, MO) touch viewport keyboard fixture walked 1.56 m / drove 1.57 m with expected street labels, centered source reference and changing in-game WGS84. These are isolated road-only flat-terrain fixtures, not continuous road, off-network offline tile or physical-device validation.

Sequential local gates passed: 324 root tests plus 22 mocked Peer Pay checks, 174 release checks, five SaaS checks, full casino build, browser audio signal gate, 51 nested casino checks and isolated sandbox demo (tamper refused). No real payments, player data or odds changes. Current main subsequently advanced independently through FX hash-chain and external kiosk/hardware changes; Azure release for 4b00165b8d591e70efba998ed1e6fd7f093ba457 was still in progress. This candidate is retained on an isolated tested branch rather than releasing unrelated concurrent payment work. Reconcile onto latest main and retest during a clear release window.

Reproduce: tools/street-atlas/check-kc-metro-v38.py and .mjs, deploy/check-london-v38-roads.py, deploy/check-london-v18-footbridges.py and deploy/test-kc-metro-v38.py. Source review helper build-london-v38-review.py uses the cached road-only multifech responses; extract-kc-metro-v38.py performs at most 72 fresh three-concurrent tile network reads.

---

# Blueback street inventory v37 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero new); **419 remain** to 10,000. This pass adds verified geometry for **218 existing identities** (211 KC metro source-tile references and seven London source centerlines). Combined with preserved v33–v36 candidate evidence, this is 932 more geometry-evidenced identities than published v32. **5,495** have bundled or sampled live source geometry; **4,086** are identification-only. **739** have bundled geometry; **751** retain local gameplay sample coverage and **8,830** lack equivalent samples. No playable boundary, prior identity or fictional-road count changed.

| Playable area | Identified | Bundled geometry | Bundled or sampled live geometry |
|---|---:|---:|---:|
| London |976|314|314|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|4,845|
| St. Louis |168|111|111|
| Columbia |149|129|129|
| Jefferson City |115|93|93|
| I-70 Across Missouri |1|1|1|
| Anchorage |61|2|2|
| Cape Town |223|0|0|
| Dubai |132|0|0|
| Tokyo |83|0|0|
| **Total** |**9,581**|**739**|**5,495**|

London first: current main and public London crossing, city and atlas assets were byte-identical. Overpass broad extraction returned HTTP 406; the official OSM read-only multi-fetch provided 25 ways and 141 nodes in three requests with dated source versions. The [source review](sources/london-v37-road-review-2026-12-24.json) preserves positive-length overlap for all 25 already-counted named ways. Seven public surface roads wholly within the existing play box (Zoar Street, America Street, Tanswell Street, Waterloo Court, Temple Avenue, Belvedere Place and Bedford Row) reproduced 0/115 exact offline HUD labels and 22 blocked checkpoint probes before integration. The [seven exact source centerlines](london-v37-integrated.json) yielded 115/115 correct labels, zero sampled obstructions and coordinate round-trip error below 1e-9 degrees on desktop and touch after integration. Existing width model remains approximate where source width is absent; no independent level, lane, legal access, field survey or whole-route validation. Eighteen other source-reviewed ways remain identification-only, not counted as geometry integrated or verified. OSM contributors, [ODbL](https://www.openstreetmap.org/copyright).

The [v37 KC metro crosswalk, cached road-only tiles and source manifest](kc-metro-v37/) retain 211 exact named nearest-centreline matches of 216 attempted across 72 fresh bounded tiles (all retrieved); max independent reference offset 0.0340 m, actual decoder 0.0342 m. Five ordinal-name variants are held, not counted as new or accepted; no name inferred from a proximity match. Neva Drive (Kansas City, KS) desktop walk 1.50 m and drive 1.58 m; Trailside Drive (Parkville, MO) touch viewport with keyboard walk 1.50 m and drive 1.57 m; HUD and changing simulated WGS84 passed on both. The source is Census TIGER/Line and TIGERweb, public-domain US government data; source URL, source dates, geometry references and retrieval record preserved. These are local flat-terrain fixture checkpoints, not surveys, offline coverage of all live tiles or field GPS.

The prior v33–v36 verified exact-coincident ordinal name correction and all evidence were reconciled without replacing current main's independent aerospace, graphics and practice-room restart change (1b8879d87fb803c08243da2ca8521839ca0fbcaa). Both base release workflows succeeded. All 12 read-only public map/civic modules matched exact main source, /health reported DEMO_ONLY, /build.json reported this same commit, and all 18 public map route GETs returned HTTP 200 after three bounded transient retries. These read-only route checks establish availability, not geography. The new Truth Ave Episode 12 source remains a reserve script rather than evidence of a new playable georeferenced boundary. Fictional and interior spaces remain excluded; cached worldwide sources outside existing playable bounds are not counted. No player physical location, private addresses, payment, odds, or production gameplay actions used.

Final combined validation received 324/324 root tests and 22 mocked Peer Pay checks, 173/173 release checks, five SaaS checks, a fresh casino build and a passing browser audio gate (signals only). All v33–v37 Python/Node evidence validators passed. The local London source checks and both bridge/approach passes succeeded; America Street walk 15.23 m, drive 6.79 m, correct HUD on desktop and touch. On the final built tree Neva Drive desktop walk 1.56 m / drive 1.80 m and Trailside Drive touch walk 1.50 m / drive 1.57 m repeated with changing WGS84 and correct street names. The combined civic desktop/touch smoke passed with 127 links and 28 map stops. The recent local stale-room restart regression passed both layouts, along with 51 nested casino tests and the sandbox demo/tamper refusal. No full-route or physical-device verification.

Reproduce with the v37 inventory Python and Node checks in tools/street-atlas, check-london-v37-roads.py, check-london-v18-footbridges.py and test-kc-metro-v37.py after build. The source review helper build-london-v37-review.py reads cached multi-fetch responses; extract-kc-metro-v37.py bounds fresh network reads to 72 tiles at three concurrent requests.

---

# Blueback street inventory v36 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero added); **419 remain** to the 10,000 milestone. In this pass 283 previous identities gained verified source-to-decoder geometry checkpoint evidence from 72 fresh bounded KC metro road-only tiles (284 attempted). Across the held v33–v36 batches this is 714 more evidence-backed identities than published v32. **5,277** identities have bundled or sampled live source geometry evidence; **4,304** remain identification-only. 732 have bundled geometry. **742** have retained local gameplay sample coverage and **8,839** lack equivalent samples. No boundaries, fictional road counts, identity counts or earlier evidence changed.

| Playable area | Identified | Bundled geometry | Bundled or sampled live geometry |
|---|---:|---:|---:|
| London |976|307|307|
| Kansas City metro (KC3D / Truth Ave exterior) |7,673|89|4,634|
| St. Louis |168|111|111|
| Columbia |149|129|129|
| Jefferson City |115|93|93|
| I-70 Across Missouri |1|1|1|
| Anchorage |61|2|2|
| Cape Town |223|0|0|
| Dubai |132|0|0|
| Tokyo |83|0|0|
| **Total** |**9,581**|**732**|**5,277**|

London first: read-only London crossings, Truth Ave city and atlas, KC grid/live/district, Truth Ave, St. Louis Nights and I-70 served JS exactly matched public main `e648d78a3fd7a081dfc317adaee1b71235f547d0`; /health returned healthy DEMO_ONLY and /build.json reported that commit. All 17 read-only game route GETs ultimately returned 200 (four transient connection timeouts recovered on bounded retry); route availability is not gameplay accuracy. Earlier London crossing and approach evidence remains unchanged. No new usable boundary or street identity established in this pass; the prior seven-county source inventory review and other city/route limits stand. Fictional or interior spaces have no applicable actual streets; inactive reserve episode source is not new playable coverage.

The [v36 mapping ledger, road-only fixtures and manifest](kc-metro-v36/) retain existing source date, ID, URL, municipality, game scene association, projected and WGS84 references. Independent tangent-plane nearest-name comparison and actual decoder/mesh builder agreed on all 283 accepted references (maximum discrepancy 0.0462 m), without implying the original source has centimeter survey accuracy. Held: Lee's Summit SE 1st Ter vs SE 1 Ter (exact name mismatch even with zero offset); no alias correction without stronger evidence. All 72 source tile requests succeeded. Census TIGERweb public-domain data; [source service](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer) and [terms](https://www.census.gov/about/policies/quality/copyright.html). References are simulated/public road coordinates only; no private addresses, real player locations, lane, elevation, route, field survey, offline live-tile coverage or device GPS claims.

The initial local London footbridge check reached the approach HUD assertion after passing its static bridge checkpoints and movement probes, but timed out at Boundary Row on software rendering. Diagnostic retry observed the exact expected street, GPS, Blackfriars Road cross street and 0 m distance after the deadline, with core coordinates equal to source coordinates. The probe now waits up to 45 seconds for the same exact HUD assertion and reports actual/expected telemetry on timeout; no gameplay logic or threshold changed.

The exact London check subsequently passed desktop and touch: 70/70 source bridge checkpoints and 4/4 approach HUD/GPS junctions each, zero collisions, and movement on both Golden Jubilee and Millennium bridges. Progress Street (Liberty) desktop walk 1.56 m / drive 1.66 m and SW Hook Farm Drive (Lee’s Summit) touch-emulated walk 1.56 m / drive 1.75 m passed source HUD and changing WGS84 checks. Sequential gates passed: 320 root plus 22 mocked Peer Pay, 172 release, 5 SaaS, full build, browser audio signals, London desktop/touch, v33/v35/v36 local walk/drive and 51 nested tests, sandbox five-settlement/tamper refusal. No physical device or full route certification.

Reproduce the inventory and source-to-game checks with `python tools/street-atlas/check-kc-metro-v36.py` and `node tools/street-atlas/check-kc-metro-v36.mjs`. `python tools/street-atlas/extract-kc-metro-v36.py` is the bounded, three-concurrent-read extractor (new network observations may differ with time). Existing v33–v35 code and evidence are carried forward on the intact e648 main.

---

# Blueback street inventory v35 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero new identities); **419 remain** to the 10,000 milestone. Reconciles the previously held v33–v35 work onto intact public main `6c359886222c8fa8a683dc7a4d7df9ef4bb9b37c` without replacing any civic or casino changes. Combined with v33 and v34, this batch adds **431** source-geometry checkpoints for distinct existing identities since published v32; **4,994** now have bundled or live source-geometry evidence, **4,587** are identification-only. KC metro is 4,351 of 7,673 source-geometry evidenced; other city totals remain as listed in v31. Bundled coverage remains 732. **740** identities retain local gameplay sample coverage; **8,841** lack equivalent local gameplay samples. No map boundary expanded.

v35 uses 48 previously unsampled KC metro road-only tiles and one retained tile, giving 192 accepted comparisons of 196 attempted. The [source ledger, tile fixtures and manifest](kc-metro-v35/) retain the Census source dates, IDs, links, coordinates and all scene associations. Maximum reference-to-decoder offset 0.0383 m. Four holds remain: W 10 St and W 8 St in Parkville (ordinal source labels without proven identical full geometry at the sampled lines), Derry Hale Way and Shannon Avenue in Smithville (reference offsets outside the 2 m threshold). These are not new identities, surveys or whole-street verification.

The shared KC live decoder formerly allowed coincident complete source lines with an ordinal spelling and a bare number to expose different HUD street names and create a false same-road junction. The retained SW 11 Cir/SW 11th Cir fixture reproduced the issue. The correction selects the source-backed valid ordinal spelling **only** for an exact coextensive line of the same class and width, allowing reverse vertex order but not partial overlap, differing directionals or road classes. Raw names remain on source records for address and block association; no centerline, road width, collision surface, traffic rules or street count changes. The regression tests confirm exact duplicate aliases (including E 28th Ave and W 11th St). Existing civic source observations retain raw names and offsets; three civic checks now assert both the explicitly known canonical spelling and the actual identical source geometry. No private addresses or player positions were collected.

London first: on current live build the crossings, city and atlas modules matched pinned main. KC grid, live and district, Truth Ave, STL nights and I-70 files also matched. No new London defects or boundary changes established; earlier bridge/approach evidence and limitations remain. Current changes since published street v32 are civic catalog, billboard and casino work, not new georeferenced street footprints. Other five-city and overseas retained evidence remains unchanged; fictional/interior/rail/marine spaces and inactive reserve episodes do not add identities. Further distinct names require verified new source evidence or an approved coverage expansion, not padding.

Two additional local gameplay samples passed: East 28th Avenue, North Kansas City (desktop walk 1.56 m, drive 1.67 m) and West 11th Street, Parkville (touch-emulated viewport with keyboard input, walk 1.56 m, drive 1.59 m). Both HUD names and changing WGS84 matched the actual decoded source lines; see [gameplay samples](kc-metro-v35/gameplay-samples.csv). Repeated both v33 movement fixtures. Flat test terrain and explicitly missing buildings/addresses limit these results.

Sequential tests on the pinned 6c35988 candidate passed: 320 root tests and 22 mock Peer Pay checks, 172 release tests, five SaaS tests, full casino build, browser audio diagnostics, both v35 movement samples, both v33 movement samples, 51 nested tests and the five-settlement/tamper-refusal demo. No physical-device playback or device GPS was tested. Release held at 17:17 CST because main advanced to `acf1e20604c90f3aae5a8593ca5135cf415c45a7` (Truth Ave Episode 12 source); its Cloudflare deployment succeeded but Azure failed. Public /build.json reports the concurrent new commit. Do not overlap releases or assume verification of the newer combined tree.

Reproduce with `python tools/street-atlas/check-kc-metro-v35.py`, `node tools/street-atlas/check-kc-metro-v35.mjs`, `node --test test-kc-map.mjs test-kc-civic.mjs`, and the local road-only `deploy/test-kc-metro-v35.py` after building. The historic v34 shared-core blocker below is no longer present on current main. The 19 live route GETs (London first, Missouri profiles, KC3D, I-70, all four overseas profiles, Prospect, STL Nights, Paseo, She Devil, Last Exit, Diesel, Paramotor, Estates) returned 200; availability is not gameplay certification. A randomly spawned bus test failed twice before seeding the disposable traffic-test RNG; the current and original decoders return byte-equivalent road and address data for that fixture, and all existing traffic assertions are unchanged. No gameplay RNG changed. No field survey, lane/elevation, full-route, physical device or player GPS claim.

---

# Blueback street inventory v34 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero added); **419 remain** to 10,000. This evidence supplement builds on the held v33 candidate and adds 119 prior identities with independently compared source geometry (24 previously unsampled KC metro tiles, 120 attempted). **4,802** have bundled or live source geometry evidence, including 4,159 of 7,673 KC metro identities; 4,779 are identification-only. 732 bundled and 738 retained local gameplay sample identities are unchanged (8,843 lack equivalent samples). All previous evidence is preserved. One exact-name mismatch, SW 11th Cir versus SW 11 Cir, was held despite zero reference offset. No count padded.

The [v34 source crosswalk, manifest and road-only fixtures](kc-metro-v34/) retain source IDs, names, retrieval dates, associations and WGS84 references. Each accepted checkpoint passed both independent nearest-name matching and the intact game's road decoder, mesh builder and projector, max reference offset 0.0340 m. This is not field-survey, elevation, lane, full-route or gameplay verification. No actual player locations or private address/building data collected. Reproduce with `python tools/street-atlas/check-kc-metro-v34.py` and `node tools/street-atlas/check-kc-metro-v34.mjs`.

Release blocker: main `c2110e9` replaced the entire shared GPS/player core with a placeholder and `504b5dc` restored only 32 lines (missing makeGeodesic, KCMO_GEODESIC_ANCHOR and AxiomHyperGeodesicCore). The public core matched the truncated main. The decoder checks use exact previously intact parent `d7487e0`, SHA256 007e0597125c391422cb5a3d02b55d4154c48f069bcc4335e246d9a0789b256e. No new gameplay coverage or release claimed while the runtime recovery is separately gated. No boundaries changed.

---

# Blueback street inventory v33 • 2026-12-24

**9,581 distinct source-backed normalized identities** (zero new identities versus v32). Next 10,000 milestone: **419 remaining**. This pass adds 120 source-to-live-geometry checkpoints across 24 previously unsampled Kansas City metro tiles; **4,683** identities have bundled or sampled live geometry evidence, including 4,040 of 7,673 KC metro identities. 4,898 remain identification-only. Bundled geometry stays at 732. Two additional isolated local movement samples bring gameplay sample coverage to 738 identities; 8,843 lack equivalent coverage. All prior city counts and evidence are retained.

London first: checked the crossing, city and atlas modules against current main and the public build. Twelve direct map modules matched source; the thirteenth, Prospect, matched the existing local built bundle rather than raw source. All 104 Truth Ave/city/route tests passed, including bridge and approach geometry. No new London full-browser pass; prior limitations still apply. Current main/playable build ac677a04e8cd894b52620bf305f17e98f1731e49 differs from the tested v32 source only in reserve files, which are not shipped playable rooms. No boundary or runtime geometry changes.

The official Census county envelope query identified seven counties intersecting the existing KC grid. Leavenworth County, KS (20103), is newly covered by the source scan but contributes zero qualifying groups inside the existing area. Replayed all eight prior archive fingerprints and verified the ninth. A bounded GDAL extraction across seven county and two incorporated-place archives reviewed 14,868 normalized groups of named local/secondary roads; all were known, already-source-linked or conservatively held, including ambiguous direction/name variants and connected continuations. No artificial street additions. The [county and mapping evidence, source archive fingerprints, retrieval date and crosswalk](kc-metro-v33/) are versioned. This is not an assertion that all possible road classes or sources have been exhausted. Further identity gains require independent source/alias reconciliation or explicitly approved playable coverage expansion.

The 120 independent nearest-name comparisons and actual decoder/road-mesh/projector checks passed (maximum reference offset 0.0389 m). Two local road-only fixture samples passed: Arnet Drive, Liberty, MO (desktop walk 1.62 m, drive 1.84 m) and Glen Brook Lane, Liberty, MO (touch viewport with keyboard walk 1.56 m, drive 1.65 m), matching HUD street and changing simulated WGS84. Elevation was flat fixture terrain; not continuous road, lane, collision, physical-device or field-survey verification. No player locations, personal address/building records, or production writes were collected.

Reproduce offline with `python tools/street-atlas/check-kc-metro-v33.py`, `node tools/street-atlas/check-kc-metro-v33.mjs` and `python deploy/test-kc-metro-v33.py` (local Chromium/Playwright). Re-extract with `/usr/bin/python3 tools/street-atlas/extract-kc-metro-v33.py docs/street-atlas CACHE OUTPUT_JSON` using the nine archives identified in the manifest. This is evidence-only; the documented v32 sequential full release/SaaS/casino/audio gates were on the same playable runtime. This pass reran the relevant 104 map tests, integrity/decoder checks and both movement samples; no new full runtime gates are claimed. No change to gameplay source, road geometry, player data, or deployment configuration.

---

# Blueback street inventory v32 • 2026-12-24

**9,581 distinct source-backed normalized identities** (+1,111 versus published v29; zero new identities versus v31). Next 10,000 milestone: **419 remaining**. This read-only follow-on samples **136 additional distinct prior identities** across 24 previously unsampled KC metro road tiles, reaching **4,563** identities with bundled or live source geometry evidence; **5,018** remain identification-only. The 732 bundled identities and 736 local gameplay sample identities (8,845 without equivalent coverage) are unchanged. KC metro geometry-evidenced coverage is now 3,920 of 7,673. All other per-area counts in the v31 table below remain unchanged.

London first: the public crossing, Truth Ave city and atlas files matched current source, then nine additional KC/city/route modules matched. The [data-only v32 crosswalk and road-tile evidence](kc-metro-v32/) preserve the established source IDs, dates and WGS84 references. The 136 exact nearest-name matches independently passed the actual game decoder, road mesh builder and round-trip projector (maximum 0.0343 m source-reference offset; 24 meshes). Three ordinal spellings in North Kansas City, E 27th Ave, E 28th Ave and E 31st Ave, were withheld because the live source omits the ordinal suffix; these do not add new identities. The offset measures agreement at a reference coordinate, not a field survey, full road, elevation, lane or player movement. No actual gameplay, source boundary, player data or road geometry changed for this v32 evidence-only supplement. No real player locations or address/building records were collected.

Reproduce with `node tools/street-atlas/check-kc-metro-v32.mjs` and `python tools/street-atlas/check-kc-metro-v32.py`. Retained per-area counts and gameplay sample limitations below. The v31 runtime/civic candidate was reconciled unchanged against main's tested casino first-tap fix `c1920054bd248df5d0b11bfe3f792e95e1c07afd`. Sequential gates on this runtime tree passed: 296 root tests and 22 mocked Peer Pay tests, 171 release tests, five SaaS tests, casino build, full audio browser diagnostics (first Chromium target crash; clean retry after removing superseded local build copies), civic desktop/mobile visual, both v31 movement samples, auth race, 51 nested tests and sandbox tamper refusal. The v32 supplement is documentation and road-only fixtures, added without modifying the runtime tree; both v32 integrity/decoder checks passed after the runtime gates. No physical-device audio or field-survey claim. No boundary change.

---

# Blueback street inventory v31 • 2026-12-24

**9,581 distinct source-backed normalized identities** (+1,111 versus published v29; no added identities versus v30). Next 10,000 milestone: **419 remaining**. The v30 additional identity records and all existing evidence are preserved. This pass adds **155** source-to-live-geometry matches for existing identities across 24 previously unsampled KC metro tiles. The [mapping-only crosswalk, manifest and road-only evidence](kc-metro-v31/) do not add streets to the identity total.

| Playable area | Identified | Bundled source geometry | Bundled or live geometry evidenced |
|---|---:|---:|---:|
| London | 976 | 307 | 307 |
| Kansas City, MO and metro (KC3D / Truth Ave) | 7,673 | 89 | 3,784 |
| St. Louis | 168 | 111 | 111 |
| Columbia | 149 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 |
| Cape Town | 223 | 0 | 0 |
| Dubai | 132 | 0 | 0 |
| Tokyo | 83 | 0 | 0 |
| **Total** | **9,581** | **732** | **4,427** |

5,154 identities remain identification-only; 736 retain local gameplay sample coverage and 8,845 do not. All 156 independent comparisons passed the exact-name nearest-centerline test within 2 m; the actual game decoder agreed on 155. For SW 9 St it selected the coincident ordinal variant SW 9th St, held rather than counted as a confirmed mapping increase. Maximum accepted reference offset 0.038 m. The live tile provider supplies U.S. Census Bureau TIGERweb public-domain streets. Reference IDs, dates, geometry, game associations and WGS84 coordinates remain tied to the v29/v30 identity ledgers; the new mapping crosswalk identifies the retrieved tile and date. These are source-to-tile checkpoints, not whole-street, field-survey, lane, elevation, collision or offline-route validation. No real player location, addresses or unrelated buildings were collected. No map boundary or gameplay source changed by this evidence update. Two newly matched identities passed disposable local movement smoke: Bobby Avenue in Belton (desktop walk 1.56 m, drive 1.70 m) and Hilltop Road in Kearney (touch viewport with keyboard input, walk 1.50 m, drive 1.68 m), with matching source/HUD street name and changing WGS84. See [gameplay sample evidence](kc-metro-v31/gameplay-samples.csv). Flat terrain and missing building/address fixtures are explicitly not whole-route or physical-device verification.

Reproduce with `node tools/street-atlas/check-kc-metro-v31.mjs` and `python tools/street-atlas/check-kc-metro-v31.py`. Reproduce the two movement samples after a fresh build with `CHROMIUM_PATH=/path/to/chromium python deploy/test-kc-metro-v31.py`. Existing v29/v30 extraction and verification procedures below remain applicable.

---

# Blueback street inventory v30 • 2026-12-23

**9,581 normalized source-backed street identities** (+1,111 since v29); next 10,000 milestone: **419** remaining. The ten core ledgers, v28 alias crosswalk and v29 metro identities remain unchanged. The [new ledger and source manifest](kc-metro-v30/) cover 46 incorporated municipalities and five unincorporated county jurisdictions within the existing Kansas City 3D and Truth Ave exterior tile grid. The three identity CSVs count each street once; the mapping-update CSV and tile-samples JSON are evidence only.

| Playable area | Identified | Bundled source geometry | Bundled or live geometry evidenced |
|---|---:|---:|---:|
| London | 976 | 307 | 307 |
| Kansas City, MO and metro (KC3D / Truth Ave) | 7,673 | 89 | 3,629 |
| St. Louis | 168 | 111 | 111 |
| Columbia | 149 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 |
| Cape Town | 223 | 0 | 0 |
| Dubai | 132 | 0 | 0 |
| Tokyo | 83 | 0 | 0 |
| **Total** | **9,581** | **732** | **4,272** |

5,309 identities remain identification-only. There are 734 identities with retained local gameplay sample coverage (732 bundled plus two streamed centerline fixtures), and 8,847 without equivalent gameplay samples. The new batch adds 759 incorporated and 352 unincorporated identities. Of 182 reference comparisons across 24 road-only public tile responses, 180 agreed within 2 m with the exact named nearest centerline. These are 15 newly identified streets and 165 prior v29 identities. The two exact-name mismatches are West 42nd Avenue and West 43rd Avenue (tile spelling W 42 Ave and W 43 Ave, offsets 0.000 m and 0.009 m). They are ordinal spelling variants, not established displaced geometry; retained as unverified exact-name evidence and excluded from these mapping increases. The actual game decoder, WGS84 projector and road mesh builder passed all 180 matched references, with maximum centerline offset 0.0464 m. These are source-to-tile reference offsets, not surveyed GPS accuracy, full-street traversal, lane, grade or traffic-direction validation. The [two local gameplay samples](kc-metro-v30/gameplay-samples.csv) additionally passed HUD naming and changing WGS84 coordinates: Ashton Circle in Liberty (desktop, 1.56 m walking and 1.70 m driving) and Seneca Avenue in Kansas City, KS (touch-emulated viewport, keyboard control, 1.62 m walking and 1.76 m driving). These used captured public roads and flat fixture terrain with missing buildings/addresses, not whole routes or physical devices. Reproduce after the build using `CHROMIUM_PATH=/path/to/chromium python deploy/test-kc-metro-v30.py`.

## v30 evidence and reproducibility

* London first: current source and served atlas, city and crossing modules agreed byte-for-byte. Two local browser reruns encountered Chromium target crashes. The 70 bridge locations and four approaches retain their earlier evidence; no new browser claim from those failed reruns. The other nine KC, Missouri and I-70 source map modules were inspected; the Prospect live bundle differs from the unbundled source as expected. Retained Missouri core extracts reproduce 556 raw names, 535 known and 21 route/generic-name holds. Retained overseas clips reproduce Anchorage 61, Cape Town 223, Dubai 132 and Tokyo 83. No fictional, rail-only, interior, marine or regional world-only spaces are included.
* The eight previously cached public-domain Census TIGER/Line 2026 archives match their v29 SHA-256 fingerprints and dates. The unchanged WGS84 grid is longitude -94.784 to -94.344 and latitude 38.82 to 39.4. The extraction reviewed 14,807 municipality/normalized name groups using ordinary named S1400 roads with at least 20 m overlap inside the clipped area after a ~5 m inward buffer. For unincorporated land, use the county road archive's jurisdiction and remove the union of all incorporated-place polygons; no municipality is invented.
* Continue to exclude established source IDs, existing KCMO identities, same-place name/direction variants, common named-edge aliases and cross-municipality segments. A candidate can share a name with another municipality only when all same-stem source ways and prior references are conservatively separated by at least 750 m (85 km per angular degree lower bound within the grid). This is an intentionally conservative identity screen, not proof that historically interrupted streets cannot share a name. Twenty direction variants within one jurisdiction were held rather than counted. See the manifest for all exclusion categories and counts. The latest target is not artificially filled with aliases or segments.
* Each new row retains all known source IDs/spellings, source URL/date, positive overlap length, jurisdiction ID, WGS84/projected game reference, separation evidence, game associations and mapping/verification status. No private address or device position is in the evidence. Verified source references already present in online tiles were sampled; no new offline geometry, game boundaries, street or mission rendering changed.
* Reproduce: `/usr/bin/python3 tools/street-atlas/extract-kc-metro-v30.py docs/street-atlas CACHE /tmp/v30-candidates.json` then `python tools/street-atlas/build-kc-metro-v30.py docs/street-atlas CACHE /tmp/v30-candidates.json docs/street-atlas/kc-metro-v30/tile-samples.json`. Cached zip filenames and hashes are in the manifest. The extraction needs GDAL. Offline checks: `python tools/street-atlas/check-kc-metro-v30.py` and `node tools/street-atlas/check-kc-metro-v30.mjs`.


### Dec 24 reconciliation (01:10 CST)

Source and served build `4168717e1b6182f60982c48d9e12680a86aed58f` were inspected first; its Cloudflare/Azure releases and public monitor had completed successfully. The three London map modules and eight other unbundled map modules matched byte-for-byte. The built Prospect bundle also matched the served bundle exactly. The new Show Me the Dark night 8 and Truth Ave episode 11 are in the reserve, not shipped by the build; their cached maps are not counted as newly playable streets. Fictional zones, interiors and non-road-only vehicle scenes remain not applicable; the globally cached district maps are not evidence of gameplay overlap by themselves.

Replayed the eight cached Census archive hashes and performed a bounded, two-pass named S1400/S1200 road scan across the six county archives for the Kansas City, MO municipality. Clipped to the existing grid and ~5 m municipal interior buffer, with a minimum 20 m of positive overlap. There were 3,135 source normalized name groups; all except one were already represented by the established aliases/source IDs. That last candidate shared a named edge with a differently named source feature and was held. **Zero additional canonical identities** beyond the v30 candidate are justified by this KCMO review. The four Missouri core files reproduce 556 raw names, 535 known and 21 generic/route holds; the prior Anchorage, Cape Town, Dubai and Tokyo clips reproduce 61, 223, 132 and 83. All 75 older atlas files (excluding this README) matched their current Git blob fingerprints after regeneration.

The v29/v30 identity checks and all 180 new decoder, projector and mesh checks passed again. On the current isolated build, the two v30 gameplay fixtures passed: Ashton Circle desktop walk 1.62 m, drive 1.74 m; Seneca Avenue touch-emulated layout walk 1.56 m, drive 1.58 m. Seneca used keyboard movement; both used captured source road tiles and flat fixture terrain. This is a local sample, not physical-device testing or continuous road/travel verification.

Sequential unmodified repository gates on this reconciled source passed: 294 root tests and 22 mock Peer Pay checks, 171 release tests, five SaaS tests, full casino build and the complete audio browser gate. Browser audio signals are not physical-speaker certification. No production test used accounts, spins, payment or player location.

The full London desktop/touch supplemental browser check did not complete: Chromium target crashes recurred on the normal low-quality preview and on the optional asset-off preview. In one desktop attempt the unchanged test passed its 70 bridge collision/coordinate assertions and both walking assertions before crashing during the approach HUD polling. The separate release unit tests for London deck cuts, distinct approach names, local streets and source-aligned footbridges passed. No current London browser pass or new geographic verification is claimed. London retains the previously recorded v29 gameplay evidence and no London code or geometry is changed in v30. This is a street-data inventory and fixture-evidence batch only; the gameplay build inputs are unchanged. Keep any London gameplay corrections on hold pending a stable desktop/touch re-run.

---

# Blueback street inventory v29 • 2026-12-23

**8,470 normalized source-backed street identities** (+3,124); both 6,000 and 8,000 milestones reached in the evidence inventory. Next milestone 10,000: **1,530** remaining. The existing ten ledgers and v28 crosswalk are unchanged. The new [metro ledger](kc-metro-v29/) covers 47 incorporated municipalities within the existing Kansas City 3D and Truth Ave live exterior tile grid, not an expanded game boundary. See the [manifest](kc-metro-v29/manifest.json) for each municipality count, eight public source archives, SHA-256 hashes and source dates. The eight identity CSVs count once even when associated with both game spaces; the alias-holds CSV and tile-samples JSON are evidence only.

| Playable area | Identified | Bundled source geometry | Bundled or live geometry evidenced |
|---|---:|---:|---:|
| London | 976 | 307 | 307 |
| Kansas City, MO and incorporated metro (KC3D / Truth Ave) | 6,562 | 89 | 3,449 |
| St. Louis | 168 | 111 | 111 |
| Columbia | 149 | 129 | 129 |
| Jefferson City | 115 | 93 | 93 |
| I-70 Across Missouri | 1 | 1 | 1 |
| Anchorage | 61 | 2 | 2 |
| Cape Town | 223 | 0 | 0 |
| Dubai | 132 | 0 | 0 |
| Tokyo | 83 | 0 | 0 |
| **Total** | **8,470** | **732** | **4,092** |

4,378 identities have identification evidence without individually verified source geometry in gameplay; 7,738 lack the existing bundled local gameplay sample coverage. For the new group, 11 accepted identities have a matching public source-tile centerline reference, but all 3,124 are gameplay-unverified. Eighteen road-only tile samples across the region passed exact-name matching and local game decoder/projector checks, with source-reference offsets below 0.02 m in the independent tile probe (not a survey or device GPS test). Seven samples belong to withheld alias groups and are not counted. This is not a claim of entire streets, full collision, grade, traffic direction, routing or offline coverage.

## v29 evidence and reproducibility

* London first: live atlas, city and crossing modules matched the inspected main snapshot. Retained desktop and touch bridge tests each passed 70 source checkpoints and four approach HUD/GPS checks. Current KC grid, district, local Missouri and I-70 map modules matched served bytes. The cached Missouri core review reproduced 556 raw source names (535 known, 21 held). The retained overseas extracts revalidated in this pass: Anchorage 61, Cape Town 223, Dubai 132 and Tokyo 83 identities. THE DON regional Natural Earth world reference is not a local street footprint. Fictional, railway, interiors and marine-only scenes remain excluded.
* The [Census TIGER/Line 2026](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html) county road archives (Johnson and Wyandotte KS; Cass, Clay, Jackson and Platte MO) and Kansas/Missouri incorporated-place archives were extracted locally. Sources are U.S. Government public-domain files; dates and checksums are in the manifest. The unchanged WGS84 grid is longitude -94.784 to -94.344 and latitude 38.82 to 39.4, from `kc-grid.js`. The extraction requires ordinary named S1400 road overlap of at least 20 m inside an incorporated place intersected with this grid, after a conservative small inward buffer. No source lines outside this grid count.
* Existing Kansas City and I-70 names and direction variants are excluded. Ambiguous repeated municipality names, directional aliases, and matching/coincident source edges are held. The second deduplication pass holds 670 candidate identities where an alternate name shares a centerline or close source reference. Meaningful directional and road-type labels stay in the evidence. No individual segment or lane is counted. The original evidence and crosswalk remain unchanged.
* Each new CSV row contains name, municipality, two associated game spaces, Census LINEARID, county source URL, source date, all matched source IDs, reference coordinate, projected game coordinate, municipality GEOID, positive line-overlap distance, polygon source URL, mapping/verification status. No individual private addresses or player positions were retained. The records provide source references, not bundled street geometry.
* Rebuild with the eight bounded cached ZIPs named as in the manifest: `/usr/bin/python3 tools/street-atlas/extract-kc-metro-v29.py docs/street-atlas CACHE`, then `/usr/bin/python3 tools/street-atlas/dedup-kc-metro-v29.py CACHE`, then `python tools/street-atlas/build-kc-metro-v29.py CACHE docs/street-atlas` with the retained road-only sample JSON copied as `CACHE/metro-tile-samples.json`. GDAL is needed for extraction only. Offline checks: `python tools/street-atlas/check-kc-metro-v29.py` and `node tools/street-atlas/check-kc-metro-v29.mjs`.
* Candidate sequential validation repeated successfully on exact main base 7946ca7046134b862ee69034539378d27554dfe3: 293 root tests, 170 release tests, five SaaS tests, full casino build, desktop and mobile civic smoke, local audio checks and 51 nested casino tests plus isolated settlement/tamper-refusal demo passed. Current street rendering, active providers, road geometry, gameplay and boundaries are unchanged. The separate civic menu update adds public resource links and map stops without modifying streets. Continue sampling and integrating verified geometry before elevating identification-only entries.

---

# Blueback street inventory v28 • 2026-12-23

The ten area and route CSVs contain **6,083 evidence rows**, of which seven remain held. The [v28 Kansas City ordinal-alias crosswalk](v28-kc-ordinal-aliases.csv) conservatively groups another 730 non-held keys as spelling variants of existing keys, giving **5,346 normalized street identities** (not 6,076). The 6,000 threshold needs **654** more; the previously advertised 8,000 target needs **2,654** more. No new distinct streets are claimed. There are **732** identities with bundled source geometry and **4,081** with bundled or Kansas City live source geometry after deduplication. The remaining **1,265** have identification evidence without verified source geometry in the game. The crosswalk, overlaps and version-specific evidence tables never add to these totals. The original area CSVs remain the source-evidence ledger, retaining every former key, URL, date, coordinate, and game-space association.

| Playable area | Identified | Bundled geometry | Live source geometry |
|---|---:|---:|---:|
| [London](ldn.csv) | 976 | 307 | — |
| [Kansas City](kc.csv), including Truth Ave and Kansas City in 3D | 3,438 | 89 | 3,438 |
| [St. Louis](stl.csv), including The River Ledger and Nights 1–7 | 168 | 111 | — |
| [Columbia](como.csv) | 149 | 129 | — |
| [Jefferson City](jc.csv) | 115 | 93 | — |
| [I-70 Across Missouri](i70.csv) | 1 | 1 | — |
| [Anchorage](anc.csv) | 61 | 2 | — |
| [Cape Town](cpt.csv) | 223 | 0 | Pending |
| [Dubai](dxb.csv) | 132 | 0 | Pending |
| [Tokyo](tyo.csv) | 83 | 0 | Pending |

The 732 bundled identities have retained local sample coverage. The 4,614 identities without equivalent local gameplay coverage consist of 3,349 Kansas City live-only identities and 1,265 identification-only identities. The retained Kansas City public spot check covered 12 live-only references. Sample coverage does not establish whole-street, grade, width, lane or field accuracy.

### v28 — conservative numbered-road deduplication and map drift review

The original Kansas City import distinguished ordinal suffixes in street numbers (for example, E 100 St versus E 100th St). Grouping names by municipality and identical tokens after removing only ordinal suffixes from numeric tokens yields 730 two-key groups: 383 share a six-decimal WGS84 reference and 347 have different reference points. The latter are conservatively counted once as the same normalized street name, not certified connected or identical road segments. All source rows stay in `kc.csv`. Meaningful directions and road types stay separate (E 39th St, W 39th St, E 39th Ter). The [crosswalk](v28-kc-ordinal-aliases.csv) maps aliases to stable existing canonical keys; both rows retain their full source IDs, URLs, coordinates, dates, and scene associations. `python tools/street-atlas/reconcile-kc-ordinal-aliases.py` checks the crosswalk; add `--canonical-kc /tmp/kc-canonical.csv` to materialize one row per canonical identity with the combined game-space and source-ID associations and linked original source keys. No source geometry or HUD label changed for this count reconciliation, and no existing coverage is discarded. The historical counts below remain as originally published.

London was first; its atlas, city and crossing modules matched the live build. The desktop and touch bridge rerun passed 70/70 samples and 4/4 approach HUD/GPS junctions each after a transient browser crash. Eight other current game map modules matched the live source byte-for-byte. The four retained Missouri core clips reproduce 556 raw source names, 535 known and 21 held route/generic labels; Anchorage, Cape Town, Dubai and Tokyo reproduce 61, 223, 132 and 83 identities respectively. No added name is established. A [retained preliminary batch match](sources/kc-prospect-v28-candidates.json) of Prospect Episodes 6–9 against cached 2026 TIGER/Line county data found four Episode 8 marker candidates at Main, Broadway, Paseo and Prospect at 39th (28.7–209.7 m from current markers), with current public tile centerlines and OSM shared nodes agreeing within 0.5 m. These are not changed in this batch. Five displaced markers within the simplified 18th/20th Street core need road/mission alignment before a safe correction. Unmatched points and the divided Volker/Troost junction remain held. Source links and runtime verification for the next checkpoint fixes must precede their release.

### v27 — Kansas City Prospect Episodes 2, 3 and 5

London came first: the deployed atlas, city and crossing modules matched current main byte-for-byte. Search for an official separate Tanner Hill street identifier did not establish one. It remains evidence-only. The Missouri core clips again show 21 unresolved route/generic-name candidates, and the retained Anchorage and overseas clips reproduce their existing identity counts. No usable new distinct name was found in those clips.

[Eight objective checkpoints](v27-kc-prospect-checkpoints.csv) covering 13 existing inventory keys are displaced 75.5–712.1 m from the intended shared Census TIGER/Line 2026 vertices, beyond the existing 22 m completion radius. The [source and road-only tile evidence](sources/kc-prospect-v27-tiger2026-osm.json) retains both centerline IDs, 16 current-version OpenStreetMap ways and their shared intersection nodes; independent OSM corner offsets are 0–8.94 m. All eight points are outside the Truth Ave core in the existing streamed city grid, with both Census road names at the source vertex. River Market is East 5th at Walnut. The Brookside objective keeps the official Dr. Martin Luther King Jr. Boulevard name: [KCMO Parks](https://kcparks.org/places/dr-martin-luther-king-jr-boulevard/) confirms the corridor rename, while the tile still reports Volker Boulevard. The rename's full extent and the general street HUD label are a separate hold, not a new counted identity. The Raytown Road/Gregory point lies in Raytown city, confirmed against Census TIGERweb place GEOID 2960788; existing broader KC-grid keys are not counted again. US 40/Blue Ridge and MO-350/Raytown remain held for the gate/traffic-pattern context and divided-road geometry; other unmatched or ambiguous points are held. No mission sequence, pay, skills, save structures, streets, or game boundaries changed.

The isolated browser harness reproduced all eight old markers accepting the incorrect location and rejecting the source point in both desktop and touch layouts. Both corrected layouts passed all eight tests, rejecting the old location and accepting the source point. London independently passed 70/70 bridge samples with zero sampled collisions and 4/4 approach HUD/GPS junctions in each layout; the first browser process crashed, and the full retry passed. It checks the mission HUD, gold beam, both named streamed road centerlines and coordinate round trips; it does not certify full-route driving, pedestrian access, grade, or road widths. Source attribution: US Census Bureau TIGER/Line 2026 (public domain), OpenStreetMap contributors (ODbL 1.0), KCMO Parks official naming. The sequential release gates passed 289 Node tests plus 22 mock-only Peer Pay checks, 165 release tests, five SaaS tests, the casino build, the browser audio check (not physical playback), and 51 nested AXIOM0 tests plus the isolated demo. Each evidence row is an association, never a new street count. Reproduce after `npm run build:casino` with `CHROMIUM_PATH=/path/to/chromium python deploy/test-prospect-street-checkpoints.py . docs/street-atlas/sources/kc-prospect-v27-tiger2026-osm.json` (Python Playwright required).

### v26 — St. Louis Nights 6–7 and map drift sweep

London came first: the live crossing, city profile and atlas modules matched the pinned main source byte-for-byte. The Tanner Hill approach remains on hold without independent naming evidence. Eight other deployed map modules (KC, Missouri and I-70) also matched their source blob IDs. This is a code/asset consistency check, not a new physical survey.

[Six Saint Louis crossing references](v26-stl-nights.csv) use bounded [OpenStreetMap way versions and shared nodes](sources/stl-night67-osm-2026-12-23.json) and [eight independently retained Census TIGER/Line 2026 street centerlines](sources/stl-night67-tiger2026.geojson). The maximum distance from an OSM corner to the nearest vertex on either selected TIGER line is 4.5 m. Night 6 (Carondelet) adds Virginia Avenue, Haven Street and Krauss Street; Night 7 (Dutchtown) adds Osage Street and Louisiana Avenue. Virginia Avenue gains a Night 7 association and the existing South Compton Avenue gains a second association. Loughborough Avenue is 191.2 m along Virginia, beyond the collision wall at 187 m, and is retained as background evidence only. The opposite Haven branch is the same identity. House interiors add no streets. Night 6 has three counted associations and Night 7 four. The station references agree with the current source; no change to collision, missions or the rendered stage is proposed. These stages have stylized straight axes and are not validated continuous road geometry. Source attribution: OpenStreetMap contributors, ODbL 1.0; U.S. Census Bureau TIGER/Line 2026. The existing NASA reference manifest now reflects 169 St. Louis CSV reference points (including the held identity) and their updated extent; all five new points are covered by the original tile 8/63/98, so no imagery download or game boundary change was needed. The isolated desktop and touch Chromium checks rendered both stages and their source-dependent signs, including the shifted decorative signs at the far boundary; the six geographic reference stations remain separate from visible sign placement. London passed 70 bridge samples with zero sampled collisions, four approach junction HUD/GPS readouts, and 19.1 m walking samples on both bridges in each layout. The four cached Missouri core extracts again produced the same 21 route-label or generic-name review candidates, with no new canonical identity. The repository gates passed 289 unit tests plus 22 mock Peer Pay checks, 164 release tests, five SaaS tests, the casino build, and the audio browser check (not physical-device playback).

### v25 — Kansas City Prospect checkpoints and St. Louis Nights 4–5

London was checked first. The deployed atlas, profile and crossing modules matched Git bytes, and the four retained approach junctions still share the source vertices from v24. This pass reused the prior bounded London, Missouri and overseas extracts and expanded the Kansas City junction scan to the newly registered Prospect episodes.

Five shipped Prospect objectives in Episodes 1 and 6 were displaced by 38.1 to 1,134.0 m from shared TIGER/Line 2026 centerline vertices. The [retained junction evidence](sources/kc-prospect-v25-tiger2026.json) includes source segment IDs, both intersecting segments and old and corrected coordinates. The published KC tile roads also intersect at all five corrected points at tile precision. The Grand and Walnut targets now correctly use **East 14th** and **East 13th**. These five objective checks cover nine previously counted streets across two existing jobs. Changes affect objective labels and coordinates only. The game still streams these five tiles. Disposable desktop and touch Chromium checks passed all five objective labels, rejected the previous simulated positions and accepted the corrected positions. Both layouts round-tripped the corrected positions through the Kansas City projection. Continuous routes, physical devices, offline road recovery and traffic rules remain unverified.

The source scan also found candidate offsets elsewhere in Episodes 1–8. Core tiles need direct scene validation because Truth Ave uses its local mission geometry there. Several pairs lack an unambiguous shared vertex, and Episode 8 is unregistered in the tested release. Those points stay outside this batch.

[The St. Louis evidence table](v25-stl-nights.csv) ties the new scenes to [versioned OpenStreetMap ways and shared nodes](sources/stl-night45-osm-2026-12-23.json), independently matched to current TIGER/Line centerlines within 3.3 m at seven crossing references. Night 4 adds Cherokee Street, South Jefferson Avenue, Texas Avenue and Ohio Avenue. Night 5 gains three existing associations for North Broadway, Brooklyn Street and Mound Street. North 7th Street is a background crossing without a playable opening, and Howard Street lies beyond the stage brink. The underground scenes add no streets. These are mapped-area identifications and sign associations. The stage remains stylized and does not provide verified continuous street geometry.

Slaughterhouse 9 reuses the existing Independence Avenue identity, with a repeating stylized street exterior. Its geographic hub supplies map references but no additional verified playable street.

### v24 — London approach junctions and Missouri bulk rescan

The offline London HUD reported Kingscote Street 55 m away at the Watergate–New Bridge Street junction. The bridge-approach index considered endpoints only. The [London junction evidence](v24-london-junctions.csv) records four current OpenStreetMap nodes shared between a side-street endpoint and an interior vertex of a through approach. The other restored pairs are Bedale Street–Borough High Street, Boundary Row–Blackfriars Road and Hulme Place–Borough High Street. Both ways in each pair use the same source node ID. The game indexes shared vertices from the existing bundled lines. Projected crossings without a shared vertex do not create junctions. Nearby independent Ordnance Survey centerline checks are in [v8 checkpoints](v8-os-checkpoints.csv). The City of London independently names the [Watergate junction](https://democracy.cityoflondon.gov.uk/documents/s193705/Appendix%204%20Revised%20Final%20Fleet%20Track%20Changes.pdf), and Southwark identifies [Hulme Place as a private access road](https://moderngov.southwark.gov.uk/documents/g8093/Public%20reports%20pack%20Wednesday%2023-Oct-2024%2019.00%20Planning%20Committee%20Smaller%20Applications.pdf?T=10#page=21). The readout reports physical street connectivity. Traffic access and turn permissions still need a separate validation. OpenStreetMap contributors, ODbL 1.0.

The 2026 TIGER/Line bulk rescan clipped named source features to the existing Kansas City core, St. Louis, Columbia and Jefferson City profile bounds. Respectively, 113 of 116, 156 of 164, 147 of 149 and 119 of 127 normalized source names matched the retained inventory or a source spelling. The [21 review candidates](v24-missouri-route-review.csv) include 18 route labels and three generic or numeric source labels. The evidence table retains their LINEARIDs, public source links and reference coordinates. Canonical street identities and route concurrency need further verification before any candidate changes the inventory. These source counts describe the four clipped extracts and do not establish the maximum number of streets across the playable areas.

The offline desktop and touch-emulated Chromium probe checked all four junction names and their six-decimal GPS readout. Each layout also passed 70 existing Golden Jubilee and Millennium bridge samples with zero sampled collisions, and a 19.1 m walk on each bridge. The touch preview needed a second launch tap. The tests use simulated game positions. Physical-device behavior and surveyed offsets at the four junctions remain unverified.

### v23 — St. Louis Compton and Carter approaches

London remained first. Golden Jubilee and Millennium each retained their route labels and collision clearance in the desktop and touch probes. The Tanner Hill approach remains a source hold pending independent identification.

[The Night 2–3 evidence table](v23-stl-nights.csv) matches 22 current-version [OpenStreetMap ways](sources/stl-night23-osm-2026-12-23.json) and 13 independent [2026 TIGER/Line features](sources/stl-night23-tiger2026.geojson) to the existing stage corridors. Four identities qualify: South Compton Avenue, Carter Avenue, Peck Street and North Grand Boulevard. Market and Spruce gain Night 2 associations under their existing keys. Obear Avenue crosses at station 221.1 m, 15.6 m past the rooftop boundary, so it remains background evidence. I-64's two carriageways cross underneath Compton at 60.3 and 97.1 m and are evidence only. The railyard and park interior add no streets.

The game now places the Compton market and Spruce signs at source stations 0 and 116.6 m. In Night 3, Peck is at 0.9 m and North Grand at 105.3 m. The North Grand sign moves 16.9 m and the ground road moves 6.3 m along the stage. The premature Obear sign is removed. The seven reference points agree with the independent TIGER crossing lines within 4 m. The rendered streets remain stylized. The source contributes longitudinal reference positions without changing deck gaps, roof play, scaffold collision, mission triggers, lanes or navigation. The four additions are identification-only and unverified as complete playable street geometry. St. Louis remains at 111 bundled identities and the total mapped count remains 4,811. Night 2 has three counted associations and Night 3 has three. The [station regression](../../test-stl-nights.mjs) checks the retained source geometry and stage references.

The Episode 5 Raytown Road corridor and Episode 6 have source storylines in the repository. These episode scripts have no shipped playable route in this batch, so no additional space association is counted. The Mandingo Freeway figure-eight remains fictional. No map boundary changed.

### v22 — Anchorage directional continuity and the overseas tour

London stayed first. The 59-way hold review and Golden Jubilee and Millennium bridge checks passed again. The newer worldwide map cache supplied a separate overlap check. Of 43 normalized Whitechapel-cache names inside London's playable box, 42 join existing London identities. The remaining [Tanner Hill approach record](v22-london-approaches.csv) matches an exact current OpenStreetMap slip-road line and connects to Tower Hill at both endpoints. An independent official street identity remains unconfirmed, so the label is outside the count.

The Anchorage offline game omitted both halves of 9th Avenue. The profile already suppressed the straight schematic and the live street filter excluded the street. At 340 source sample points the baseline returned zero exact names and three collision hits. The existing surface builder now uses the two retained [Anchorage TIGER/Line 2026 centerlines](sources/anchorage-tiger2026.geojson), LINEARIDs 11050888938 and 11050888940. Their shared endpoint at 61.213624, −149.883286 marks the W 9th Ave to E 9th Ave name change. Desktop and touch-emulated Chromium each returned 340 of 340 exact HUD names, zero sampled collisions and a WGS84 round trip below 1e-9 degrees. The two directionals remain separate identities. The game uses a 9 m modeled surface and shows its 2026 source credit. Width, lanes, access, level and physical-device behavior remain unverified.

[Cape Town](sources/cpt-v22.json), [Dubai](sources/dxb-v22.json) and [Tokyo](sources/tyo-v22.json) add 438 identification-only identities from 3,193 named source ways. Six bounded OpenStreetMap API tiles supplied current per-way IDs, geometry, version and date. Cape Town also uses the dated OpenStreetMap-derived map-worker snapshot for overlap evidence. The extracts include source URLs and input checksums and clip the retained centerlines to the existing city profiles. Overlapping ways, linguistic aliases, off-map segments and repeated source IDs never increase the identity count. Cape Town's Heerengracht suffix variants share one identity. Lower Street and Sachs Street remain on hold because their retained centerlines coincide with Cullinan Street and Upper Bloem Street, respectively. The upper and lower Financial Center Road features share one inventory identity, with both level-tagged sources retained. No geometry for these three cities was promoted to gameplay. Rerun [the v22 validator](../../tools/street-atlas/build-tour-v22.py) with Python to reproduce each CSV from its checked-in clipped extract.

The global map-worker catalogue remains a source cache for possible future game spaces. Its city previews outside the verified playable bounds do not count. Fictional routes, landmark interiors and games without an established world-to-map frame remain outside the total. This release uses public reference coordinates and simulated game positions.

## v21 summary

The six city CSVs plus the I-70 route inventory retain **5,630 rows**, including five identity holds. v21 counts **5,625 distinct identities**, up 61 from v20, with **375** remaining to the 6,000 milestone. **730** identities retain bundled gameplay geometry. Kansas City source-maps 4,168 counted identities through its live grid when available. After removing the 89-identity overlap, **4,809** have bundled or live source geometry in gameplay. The 4,079 KC live-only identities depend on TIGERweb and have not received the retained local browser suite. A separate read-only production spot check covered 12 spatially distributed additions. Forty-six of the 82 v15 identities are locally gameplay-verified. The 61 Anchorage additions are identification-only, so the mapped and gameplay-verified counts do not increase. No playable boundary was expanded and no player/device location was read.

## v21 — Anchorage playable-boundary inventory, 2026-12-23 CST

London remained first. The 59-way London hold review and the two newly bundled pedestrian crossings were rechecked. This batch carries the St. Louis Night 1 correction forward and adds the first bounded inventory for [Kansas City Werewolf in Anchorage](https://bluebackgaming.com/anchorage). [anc.csv](anc.csv) records 61 street identities and three holds. The public-domain [U.S. Census TIGER/Line 2026 Municipality of Anchorage roads](https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_02020_roads.zip), released October 14, 2026, supplied 100 named source features clipped to the existing Anchorage profile (61.2110 to 61.2250 latitude and −149.9100 to −149.8680 longitude). [The clipped extract](sources/anchorage-tiger2026.geojson) retains the source lines and their LINEARIDs. The downloaded ZIP SHA-256 is `18941416f7d7d705f1610ffc8b0a343f99d2b10acf186ad4063acdc1f103ff13`.

Identification requires at least one metre of interior centerline. East and west street names retain their directionals. The exact duplicate `Whitney Rd` geometry is retained as evidence for `W Whitney Rd`. Three source labels remain on hold: the generic `Bridge`, `AK Rte 1` (one coincident E 6th Ave segment and unresolved names on the other pieces), and `Small Boat Launch Rd` (service road near the boundary with access unverified). Street rows include source coordinates and their reference position in the game's frame. They do not certify rendered roads, grades, lane permissions or gameplay. To reproduce, run [build-anchorage-v21.mjs](../../tools/street-atlas/build-anchorage-v21.mjs) with the original ZIP and GDAL, or run it without arguments to validate the tracked extract and CSV.

| Playable area | Identified | Bundled geometry | Live geometry |
|---|---:|---:|---:|
| London | 976 | 307 | — |
| Kansas City, including Truth Ave and Kansas City in 3D | 4,168 | 89 | 4,168 |
| St. Louis, including The River Ledger and Night 1 | 155 | 111 | — |
| Columbia | 149 | 129 | — |
| Jefferson City | 115 | 93 | — |
| I-70 | 1 | 1 | — |
| Anchorage | 61 | 0 | Not verified |

Dubai, Cape Town and Tokyo also have playable georeferenced profiles. The bounded Overpass extraction returned an HTTP error. Their inventory counts remain pending usable geometry and deduplication. The district centers in `maps/places.json` are map-source requests. Entries without confirmed playable overlap are outside the totals. The scripted Mandingo Freeway and the latest *In the Margin* mountain scenes remain outside the real-street count where no evidence-backed street mapping exists.

## v20 — St. Louis Night 1 cross-street correction, 2026-12-23 CST

London was checked first and its v19 source/hold set remained unchanged. Main then introduced a newly playable real-world exterior, **Show Me the Dark: Night 1**, on North Sixth Street from St. Charles Street past Locust Street to Olive Street. All four names were already counted in the St. Louis inventory, so v20 adds the new game-space associations without counting them again. Fictional Mandingo Freeway roads in the concurrently added *In the Margin* space remain not applicable to the real-street total.

The checked-in [TIGER/Line source extract](sources/stl-night1-tiger2025.geojson) retains the seven 2025 St. Louis City road records used for N 6th, St Charles, Locust and Olive. [v20-stl-night1.csv](v20-stl-night1.csv) records each atlas identity, source IDs/URL/date, reference coordinate, mapping and limitation. The Night 1 street origin at scene z = 0 projects 0.5 m from N 6th source LINEARID 1103689925780. Along that source line, Locust is 107.3 m south of the origin and Olive is 196.0 m south. The player spawns 9 m north of the origin, at z = 9. The stage previously placed the crossings at 99 m and 189 m from the origin, giving offsets of 8.3 m and 7.0 m. The road gaps, signs, Railway Exchange block, facade, collision walls, exit and mission path now use the source-derived spacing. The retained TIGER St Charles feature ends 106.7 m east of N 6th. Continuous St Charles geometry remains unverified.

Counts remain unchanged: London 976 identified / 307 bundled, Kansas City 4,168 / 89 bundled / 4,168 live, St. Louis 155 / 111, Columbia 149 / 129, Jefferson City 115 / 93 and I-70 1 / 1. Overall, 5,564 distinct identities remain identified, 730 have bundled geometry, 4,809 have bundled-or-live geometry after deduplication and 436 remain to 6,000. The correction uses public source coordinates and disposable simulation only; width, grade, lane rules, access, field offsets, physical devices and full cross-street geometry remain unverified.

## v19 — London final-hold source review, 2026-12-23 CST

London remained first. The final 26 identification-only identities from the v15 London cohort were re-fetched from the read-only OpenStreetMap API as a complete, versioned 59-way source snapshot. [v19-london-holds.csv](v19-london-holds.csv) now records every source ID and URL, per-way OSM timestamp/version, class and level tags, reference coordinate, point count, exact hold reason, in-game mapping and verification status. The retained [source snapshot](sources/london-v19-ways-2026-12-23.json) includes the exact current node geometry, ODbL licence marker and attribution. [fetch-london-v19-source.mjs](../../tools/street-atlas/fetch-london-v19-source.mjs) performs serialized, delayed, retrying API reads; [build-london-v19-review.mjs](../../tools/street-atlas/build-london-v19-review.mjs) validates the exact 26-identity/59-way cohort and reproduces the inventory wording.

The review replaces the misleading generic phrase “street-like centerline” with the actual reason each identity is not rendered: eight are pedestrian area polygons, six are covered or grade-separated ways, four are covered/building passages, one is steps-only, and seven retain the prior scene-collision hold on their outdoor surface portions. The area polygons are not drawn as perimeter roads; stairs, tunnels, bridges, covered passages and nonzero layers are not flattened into the ground plane. The collision-held paths remain absent rather than removing or moving unrelated mission scenery without a separately verified repair.

This is an evidence and inventory-accuracy correction, not a gameplay-geometry release. Counts therefore remain unchanged: London 976 identified / 307 bundled, Kansas City 4,168 identified / 89 bundled / 4,168 live, St. Louis 155 / 111, Columbia 149 / 129, Jefferson City 115 / 93 and I-70 1 / 1. Across all spaces, 5,564 distinct identities remain identified, 730 have bundled geometry and 4,809 have bundled-or-live geometry after deduplicating the 89-name Kansas City overlap; 436 remain to 6,000. The 26 reviewed identities remain gameplay-unverified. No physical GPS, player location, field survey, access/right-of-way, elevation, device or whole-route claim is made.

## v18 — Golden Jubilee and Millennium pedestrian bridges, 2026-12-23 CST

London remained first. Two already-counted identities now replace flat schematic/reference treatment with eight current OpenStreetMap pedestrian-bridge ways inside the unchanged playable box: three ways for Golden Jubilee Bridges and five for Millennium Bridge. Their 22 source vertices produce 14 segments of at least one metre and 1,034.6 m of source linework. The same line drives the narrow rendered deck, river-wall cutout, rails, minimap, HUD/street name, WGS84 marker, collision clearance and in-world source sign. Both use an explicit **3.2 m modeling width**, without lane markings or any vehicle-access claim. [v18-london-footbridges.csv](v18-london-footbridges.csv) records every rendered way and [build-london-v18-footbridges.mjs](../../tools/street-atlas/build-london-v18-footbridges.mjs) validates the exact vertices and tags against the cached Overpass snapshot dated 2026-12-23T12:10:49Z.

Desktop and touch-emulated Chromium with every external request blocked each returned 70/70 correct bridge labels, zero sampled collisions and WGS84 round-trip error below 1e-9 degrees. The real walking kernel moved 19.126 m on each bridge while retaining the exact name. The old `MILLENNIUM BRIDGE · FOOT ONLY` schematic was removed so it cannot compete with the source alignment. OSM way 151744359 remains in the earlier v15 identity evidence but was absent from the newer bounded snapshot and is not rendered; that drift, whole-route continuity, surveyed width/elevation, legal access, bicycle rules, physical devices and field offsets remain unverified.

Counts do not change: London remains 976 and the cross-city total remains 5,564, leaving 436 to 6,000. London bundled/offline coverage rises from 305 to **307**; all-city bundled coverage rises from 728 to **730**; bundled-or-live gameplay coverage rises from 4,807 to **4,809** after removing the 89-name Kansas City overlap. No other city, route or game-space count changed. The newly merged I-70 downtown presentation streets remain explicitly fictional and are not counted.

## v17 — London walking/cycling centerlines, 2026-12-23 CST

London remained first. Thirty-five already-counted v15 identities now use 52 public outdoor OpenStreetMap footway/cycleway ways inside the unchanged playable box. The retained source contains 203 vertices and the engine draws 148 segments of at least one metre at an explicit **3.2 m modeling width**. The street/HUD name, minimap, collision clearance, simulated WGS84 conversion and world-space source sign use the same geometry. This batch does not treat ways, segments, sidewalks or aliases as additional streets and does not infer vehicle access. [v17-london-footways.csv](v17-london-footways.csv) records each identity, source way ID and URL, Overpass source timestamp, class/surface, reference coordinate, point count, modeling width, in-game mapping and verification status. [build-london-v17-footways.mjs](../../tools/street-atlas/build-london-v17-footways.mjs) reproduces the exact batch from the bounded cached response.

The selector is restricted to the carried-forward v15 London identities and rejects area polygons, indoor ways, tunnels, bridges, covered ways, nonzero layers and private/no/customers access. A disposable collision probe withheld Fisherman's Hall Wharf, Oystergate Walk, Paul's Walk, Steelyard Passage, Three Barrels Walk, Three Cranes Walk and Walbrook Wharf; those seven remain identified but are not rendered. Existing missions and scenery were preserved. The Kansas City real-house sign handoff was also corrected: source-centerline plaques remain available inside the mapped mission footprint, while the address-based corner blades continue to own the wider city outside it.

Desktop and touch-emulated Chromium with every external request blocked each returned 444/444 correct v17 labels, zero sampled collisions and coordinate round-trip error below 1e-9 degrees. Simulated walking and vehicle kernels on Custom House Walkway moved while retaining its exact name. The full retained map regression and release gates are recorded in the progress tracker. These are disposable local simulations using public coordinates, not physical GPS, field access, a legal driving claim, a whole-route survey or device testing.

Counts do not change: London remains 976 identified and the cross-city total remains 5,564, leaving 436 to 6,000. London bundled/offline coverage rises from 270 to 305; all-city bundled coverage rises from 693 to 728; bundled-or-live gameplay coverage rises from 4,772 to 4,807 after removing the existing 89-name Kansas City overlap. Other city and route counts are unchanged. Source snapshot: OpenStreetMap Overpass, 2026-12-23T12:10:49Z, © OpenStreetMap contributors, ODbL 1.0. Width, access details, turns, elevations, surface condition and independent field-survey accuracy remain unverified.

## v16 — London surface-service geometry, 2026-12-22 CST

London remained first. Nine already-counted v15 identities now use 17 dated OpenStreetMap surface-service ways in the offline game: Brick Court, Doby Court, French Ordinary Court, King's Bench Walk, New Palace Yard, Peabody Square, Rochester Walk, Vintner's Court and Webber Row Estate. The retained source contains 78 vertices; the engine draws 60 segments of at least one metre and intentionally suppresses one 0.97 m Doby Court sliver. [v16-london-geometry.csv](v16-london-geometry.csv) records each street key, source way ID and URL, OSM timestamp, highway class, reference coordinate, point count, in-game mapping and verification state. [build-london-v16-geometry.mjs](../../tools/street-atlas/build-london-v16-geometry.mjs) reproduces the exact batch from the dated v15 Overpass snapshot.

The selector accepts only named `service` centerlines in the unchanged London profile box and rejects area polygons, indoor ways, every tunnel or building passage, bridges, covered ways, nonzero layers and private/no/customers access. Bow Churchyard, Floral Court and the seven reviewed plazas/squares therefore remain identification-only; the current renderer would otherwise misrepresent footpaths or polygon boundaries as nine-metre vehicle roads. St Bride Street remains withheld because its source feature is an area. No held geometry was flattened to raise the mapped count.

The same source line drives pavement, collision clearance, nearest-street/HUD name, minimap and simulated WGS84 conversion. On desktop and touch-emulated Chromium with every external request blocked, [check-london-v16-streets.py](../../deploy/check-london-v16-streets.py) returned 300/300 correct interior labels, zero sampled collisions and coordinate round-trip error below 1e-9 degrees per mode. Simulated walking and driving on Webber Row Estate moved 15.226 m and 6.804 m respectively while retaining the exact street name. These are disposable local simulations using public coordinates, not physical GPS, field driving or device testing.

Counts do not change: London remains 976 and the cross-city total remains 5,564, leaving 436 to 6,000. London bundled/offline coverage rises from 261 to 270; all-city bundled coverage rises from 684 to 693; bundled-or-live gameplay coverage rises from 4,763 to 4,772 after removing the 89-name Kansas City overlap. All other city and route counts are unchanged. The nine London surfaces use the engine's current 9 m modeling width because the source has no surveyed width or lane model. Whole-route continuity, legal public/vehicle access, lane count, turn permissions, exact elevations and independent survey remain unverified.

Sequential release gates on the rebased candidate passed 197 repository tests plus 22 mock Peer Pay checks (zero real transfers), 51 nested casino tests, the five-settlement/tamper-refusal demo, 138 release tests, 5 SaaS tests, the full casino build and the complete browser audio/UI/3D-exit suite. The audio suite was made tolerant of newly inserted verified items in Blueback Main's rotation while still requiring that the rotation reach, restore and mute a Granicus clip. Browser audio signals are not physical speaker or handset playback.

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

## v15 — current London source-name review and remaining city profiles, 2026-12-22 CST

| City/game space | Counted identities | New identities | Bundled/offline geometry | Live source-mapped identities | Gameplay status of v15 additions |
|---|---:|---:|---:|---:|---|
| London / Kansas City Werewolf in London |976|72|261|0|Unverified|
| Kansas City 3D / Truth Ave expanded city |4,168|0|89|4,168|Not applicable to this batch|
| St. Louis / The River Ledger |155|2|111|0|Unverified|
| Columbia / The Ash Ledger |149|5|129|0|Unverified|
| Jefferson City / The Walls Ledger |115|3|93|0|Unverified|
| I-70 Across Missouri |1|0|1|0|Not applicable to this batch|
| **Total** |**5,564**|**82**|**684**|**4,168**|**82 unverified**|

The next rolling milestone is 6,000, with **436** identities remaining. This is the actual shortfall inside the approved mapped areas; the count is not padded with source segments, individual lanes, indoor corridors, duplicate aliases, route numbers, site labels or invented grids. After removing the 89-identity overlap between the bundled and Kansas City live sets, 4,763 counted identities have source geometry available to gameplay. The retained browser regression covers the 684 bundled identities. The 4,079 KC live-only identities remain provider-dependent and only 12 spatially distributed additions have the separate read-only public geometry signal. None of the 82 v15 additions is presented as gameplay-verified or locally bundled.

London was reviewed first from the cached Overpass response whose OSM base timestamp is 2026-12-22T18:11:06Z. Its 6,042 named ways resolve to 1,088 raw source names inside the unchanged `51.4985,-0.1300,51.5145,-0.0725` game box. Seventy-two new outdoor street-like identities passed the retained positive-length threshold. They include public walking streets, alleys, passages, courts, wharves, squares and named bridges such as Millennium Bridge and the deduplicated Golden Jubilee Bridges. Identification does not imply vehicle access, public right of way, level, lane, turn or whole-route accuracy. Golden Jubilee Bridge and Golden Jubilee Bridges share one identity; Duke's Place, St Botolph Street, St Brides Passage and The Queen's Walk were correctly recognized as spellings of existing identities. Flitcroft Street, Panyer Alley and Whitehorse Mews fell below the minimum clipped length and were held. Indoor Palace of Westminster corridors, loading bays, generic facilities, private/no-access candidates and unresolved aliases remain uncounted.

The other three Missouri profile boxes were checked in the same pass against current U.S. Census Bureau TIGERweb Transportation layers 2, 6 and 8. The distinct additions are Poplar Street Bridge and Stan Musial Veterans Memorial Bridge in St. Louis; Providence, Moore, Allen, Bryant and Fisher walkways in Columbia; and Short Street, Taylor Drive and Stadium Boulevard in Jefferson City. Interstate, U.S. and state route labels, Mark Twain Expressway, ambiguous numeric labels and a generic alley label remain holds or aliases. I-70 remains one established identity and is never recounted by city, carriageway, segment or sign.

[v15-source-review.csv](v15-source-review.csv) is the complete 1,529-name source review: 1,088 London, 165 St. Louis, 149 Columbia and 127 Jefferson City raw source names. It records source IDs and URLs, source date, reference WGS84 coordinates, clipped overlap, associated game spaces, normalized status and hold reason. Its 1,322 existing-name rows, 124 holds and 83 raw new-name rows resolve to 82 new identities because the two Golden Jubilee source labels are one bridge identity. [v15-additions.csv](v15-additions.csv) is the exact merge set and each identity also has a witness in [overlaps.csv](overlaps.csv). The reproducible builder is [build-street-v15-inventory.mjs](../../tools/street-atlas/build-street-v15-inventory.mjs). London data © OpenStreetMap contributors under ODbL 1.0; TIGERweb data are U.S. government public-domain data.

This batch changes inventory and evidence only. It does not flatten pedestrian/bridge/covered features into roads, alter collisions or navigation, widen a map boundary, collect player physical location, exercise production movement, or certify device GPS. Geometry integration remains a separate small-batch task after level/access review and disposable local walking/driving checks. New-game review remains unchanged: fictional interiors, caves, prisons, marine spaces and local procedural scenes are not applicable; I-70 is source-aligned, while other schematic driving routes still require a verified footprint before new street identities can be associated.

The final local regression pass also repaired three verification/clearance defects already present on the rebased main line. The v4 London probe now stops before the later v8 street batch instead of trying to parse its comment as JSON, with a regression that preserves the exact 64-way boundary. In Columbia, three sampled Melbourne Street points were blocked by the fictional Tiger Spirits storefront at the road's source centerline. Only that fictional shop moved approximately 13 m east to the modeled curb; a footprint/buffer test prevents it returning to the lane. In Jefferson City, the fictional Howard's Gas & Go footprint overlapped the source-mapped East Capitol Avenue / Marshall Street junction. The storefront moved to the modeled curb and a regression now requires at least 11 m of clearance from every retained local source segment. A desktop map probe also exposed an unhandled rejection when Chromium denied the pointer-lock compatibility retry without a user gesture; the fallback now absorbs that denial and leaves keyboard/drag controls available. The repaired desktop and touch probes each returned exact names and zero sampled obstructions for 4,000 wider London, 89 Kansas City, 1,615 St. Louis, 3,950 Columbia and 1,650 Jefferson City samples. The separate London v4 probe passed 1,225 samples per mode, and I-70 retained 10/10 MoDOT checkpoints per mode. These are public-coordinate local simulations, not device GPS, field survey, physical playback or whole-route certification.

### Dec 24 03:17 CST live drift and mapping evidence

London first: the current London crossings, Truth Ave city and atlas served assets matched pinned base `4e7dfd011ca205503ea00c2061be5fca4f1839f6`. The KC3D, grid, district, Missouri and I-70 modules and built Prospect bundle likewise matched exactly. The new reserve episodes are not active playable georeferenced surfaces and do not expand the inventory. The v31 regression checks passed 155 decoded road-only checkpoint references and 24 meshes, maximum projected centerline offset 0.0379 m. Earlier source and gameplay evidence remains unchanged.
