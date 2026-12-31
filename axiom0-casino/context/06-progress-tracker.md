# 06 — Progress Tracker

## 2026-12-29 — Medical courses and AXIOM0 audio (verified locally)

- Added three public practice courses, 244 recorded clips and links from the Institute and EKG. The lab audio controls route local recordings and generated sounds through the AXIOM0 processor. Microphone input requires a separate action. The optional five-second test stays in memory. Device speech follows the browser's speech path.
- Confirmed native and WebAssembly output matched over 192,000 test sample values. Chromium confirmed recorded playback, synthetic microphone input, recording, replay, track shutdown, original EKG output and anatomy loading all eight systems. No physical microphone or learner records were used.
- Passed 51 core tests and the demo, 658 root tests, 20 Genine tests, 231 release tests, 25 Azure tests, 5 SaaS tests, 2 audio and media checks, and a Worker dry run. The standalone lab passed 34 tests.
- Preserved the newer Arena link and restored page policies. The Cloudflare build checks 45 missing legacy media paths at the existing public site before publication. Only recognized media can fill absent files in the release directory. Check the release log for the actual number recovered.

## 2026-12-29 — Preserve the original desk modules (tested on the repair branch)

- Recovered the original marina and flight narration modules from the public asset snapshot matching the current KC entry. Replaced the temporary implementations in the previous candidate. Avoided a duplicate narrator and verified the existing startup watchdog and marina CSS with exact content hashes.
- Checked the court and truck page startup, the KC render loop, flight lesson menu, original marina controls and one copy each of the narrator and station in local Chromium with outside calls blocked. All 51 core tests, the demo, 231 release tests and 25 Azure checks passed locally.
- The checkout lacks 26 flight narration clips and 19 headquarters files. The build copies flight narration from its expected directory when supplied. Live asset preservation remains outstanding. No map expansion or production deployment is part of this branch.

## 2026-12-29 — University release recovery (tested locally)

- Packaged the missing KC desk imports and existing court and truck pages. The two unavailable modules have compatible implementations using current districts and flight lessons. Flight audio uses the shared voice bank or browser speech, with captions. Original desk recordings were unavailable.
- Restored waypoint guidance, manual forces and ground contact. Kept one radio per page and preserved background playback. Covered the added street episode and opt-in distance notice.
- Served the built university pages and published game assets on the Azure adapter. Verified the PDF type, the medical pages' local content policy, all eight anatomy systems and the short links. No changes to student records, settlement, map data or deployment workflows.
- Local checks passed with 51 core tests and the demo, 658 root tests, 22 mock adapter checks, 25 Azure checks, 20 Genine tests, 231 release tests and 27 standalone lab tests. After moving the truck page styles to its own file, all 40 targeted tests passed. Production status is tracked separately.

## 2026-12-29 — MED-140 troponin study links (tested locally)

- Added links from EKG Learn and Monitor to the narrated chapter, five ungraded cases and two-page study guide. The original simulator stays open. Connected the lab to the Surgical Simulator under public/blueback-university.
- Verified both links and patient continuity in Chromium. The guide matched the source PDF. The 51 project tests, demo and 24 lab tests passed. Public deployment is tracked separately.

## 2026-12-28 — Slaughterhouse 9 paired with Slaughterhaus 8 in the Misfits Theater gallery (built + verified locally; deploy blocked by a parallel lane)

- Howard's direction: Slaughterhaus 8 and Slaughterhouse 9 together in the gallery. Scope: theater placement only — a Slaughterhouse 9 world-card immediately after Slaughterhaus 8's card in the floor gallery (`floor/index.html`), paired in the lobby Misfits Theatre "Misfits originals" listing (`public/index.html`), linking to the real game at /slaughterhouse9/. The Slaughterhouse 9 game itself is not touched, moved, or rebuilt; story-engine SHELF already registers it after slaughterhaus-8 and slaughterhaus-8 already hands off with `next: 'slaughterhouse-9'`. No new files, so no build-casino floorFiles change. The Gay Area is not touched.
- Verified locally: floor gallery cards are adjacent (Slaughterhaus 8 line 99, Slaughterhouse 9 line 100, identical world-card markup, copy "Dead Air — straight on from The Eighth Door"); lobby Originals order is Crossroads → Slaughterhaus 8 → Slaughterhouse 9 → ALONE, and the New releases entry for 9 is unchanged. test-misfits 7/8 — the one failure is pre-existing at HEAD (the test still asserts no '/the-gay-area' route in src/site-assets.ts, which a prior commit already added; unrelated to this unit, not touched). Nested casino tests 51/51 and `node src/demo.js` exit 0.
- DEPLOY BLOCKED, not shipped: `npm run build:casino` fails before any output with `Missing floor asset: mystery-reels.html` — the parallel lane's uncommitted `deploy/build-casino.mjs` diff registers mystery-reels.html/.js in floorFiles but those files do not exist in `floor/`. That lane's work was left exactly as found; once it lands, this pairing ships with the next clean build (two one-line HTML additions, nothing else needed).

## 2026-12-26 — Shared flight kernel recovery (verified locally)

The v5.4 file ended after WGS84. Eight aerospace checks failed. Restored the implementation from 94339e15 and added v5.4 body-axis relative velocity for angle-dependent coefficients. The regression test checks required exports, a rotated aircraft and wind, calm air and disabled coefficients. Relative to the prior working kernel, 7,200 default simulation ticks and 1,000 identity-attitude derivative samples matched exactly.

- Combined with the mobile Studio Music fix and offline Geo Lab tools. Node 24 passed 492 root, 22 mock adapter, 215 release, 5 SaaS and 51 nested tests. Casino build, sandbox demo and Chromium audio probe passed. Browser audio signals do not establish device playback.
- Geo Lab remains offline. No live feed, map expansion, player data or payment changes.

## 2026-12-25 — Keeper Crossroads street-name transition (tested candidate)

- The original HUD retained W 19th St past Main Street. The shared 3D orientation and simulated GPS now trace the first East 19th leg, with the HUD changing names at the published TIGER/Line junction. At the sampled checkpoints, the maximum distance to the indicated centerline fell from 88.23 m to 0.80 m. OpenStreetMap independently corroborates the junction within 2.01 m. Desktop and touch inputs crossed and returned.
- Reconciled London v43 and civic v18 with main and preserved nine existing Keeper scene associations. This does not raise the street identity count. The root suite passed 367 tests and 22 mock adapter checks, release 201, SaaS 5, the full build and the browser audio diagnostic. No physical audio measurement was run.

## 2026-12-25 — London v43, Kansas City tile evidence and civic v18 (tested candidate)

- Bundled 62 source-reviewed London ways covering 50 existing identities. Both layouts passed 1,135 label and coordinate probes. Kansas City confirmed 54 exact source-to-tile matches and two local gameplay samples. Civic v18 adds MoDOT Improve I-70 Kansas City and the Mary Williams-Neal Community Center map stop.
- Candidate on `a74d887` passed 359 root checks plus 22 mock adapter checks, 197 release tests, five SaaS tests, the full casino build, 20 Genine tests, 51 nested casino tests and both civic layouts. The complete browser audio suite passed in isolation after one zero-peak result on Studio pad 7 during concurrent browser checks. Physical speaker playback remains unverified.
- Read-only casino checks on `a74d887` matched 93 asset hashes and 27 published routes. All ten room types rendered at desktop and touch widths in the disposable demo. The demo accepted five local settlements, refused the altered export, and recovered from both the failed restart and delayed restart fixtures. No reproducible casino defect required a code change.

## 2026-12-24 — London v42, civic v17 and Genine route coordinates (tested candidate)

- Bundled 56 reviewed London ways for 33 existing streets. Both layouts passed 915 centerline checkpoints and the same-name filter fixture. Existing bridge, approach, six-city and I-70 regressions passed on the earlier unchanged map build.
- Added the MARC Smart Moves KC link and the approximate 9th & Van Brunt Athletic Fields stop. Desktop and touch smoke passed on the rebased candidate. Genine now projects the rendered lane into the GPS readout and credits two OSM ways correctly. Its 100 routes are recorded as existing street associations.
- Candidate on `f795cf3` passed 355 root checks plus 22 mock adapter checks, 196 release tests, 5 SaaS tests, the casino build, browser audio, 16 Genine tests, 51 nested checks and the local demo. The read-only casino audit on that parent passed 93 served hashes and 27 routes. Browser audio verifies a signal. Device speakers and the separate unprovided HRM floor cut remain open.

## 2026-12-24 — London v41, civic v16 and lobby navigation (tested candidate)

- Bundled 19 already identified London centerlines, 490/490 sample labels and zero collisions on each layout. Existing bridge and approach replays passed. KC3D adds two publisher links and the Van Brunt Park nearby map stop. The lobby now wraps navigation at its actual available width. The audio probe uses the current radio region name. Sequential root 347/347 plus 22 mock adapter checks, release 195/195, SaaS 5/5, build and browser audio checks passed. Browser checks covered both map layouts and I-70. Episode 14 marker corrections are held for timed route validation. No physical speaker verification.

## 2026-12-24 — casino practice restart recovery (tested candidate)

- Scope: keep the existing completed/left practice table visible until a replacement is confirmed, report a failed creation in its visible status area, and allow a retry. No server, settlement, odds, auth, account or audio changes. Gate: disposable failed-create replay at mobile and desktop widths; successful retry, action and reload; prior delayed-poll regression; all sequential casino checks. All four failed-create replays passed, including active-forfeit and completed-table cases on 390 and 1100 CSS pixels. 325 root + 22 mock-only payment adapter, 175 release, five SaaS, full build, browser audio signals, ten rooms on both viewports, prior restart, delayed guest/duplicate tap, Solitaire, 51 nested and sandbox tamper-refusal checks passed. Scope is pre-write 503 recovery, not an ambiguous commit-and-lost-response retry.

## 2026-12-24 — Civic map v9 (verified isolated candidate)

- [Civic expansion](../../docs/kc-civic-map.md) reconciles the held v8 references, adds nine further distinct destinations and a Truth Ave Kansas City-only civic link. Compared with current main, 15 new static links (77 total) and two approximate district map stops (18 total), with both current public road-only tiles checked. No road geometry, boundary, permissions, player data, odds, or financial changes.
- Exact candidate passed focused civic 9/9, root 314/314 plus 22 mock adapter checks, release 172/172, SaaS 5/5, casino build, full local browser audio diagnostic, desktop and touch visual smoke, nested 51/51 and sandbox tamper refusal. Release only on verified unchanged main/no competing deployment. No hardware playback or service availability is claimed.

## 2026-12-24 — Street atlas v31 / civic district access (tested isolated candidate; production held)

- [Street atlas v31](../../docs/street-atlas/README.md) preserves v30's 9,581 distinct source-backed identities, 419 short of 10,000, and confirms 155 additional source-to-live geometry samples across 24 existing KC metro tiles. London-first live/source drift checks matched; no expansion, no new identity in v31, no new runtime road geometry.
- [Civic map](../../docs/kc-civic-map.md): 54 proposed catalog links (9 newly verified), 15 map stops (Gregg/Klice added), and an accessible foreground district panel when the floating radio overlaps. Independent source and local pointer-hit repro recorded. Desktop and touch visual checks passed. Local Bobby Avenue and Hilltop Road walk/drive samples passed; sample count rises to 736. All changes to data, UI stacking and verification only. No player data, money, road boundaries, audio logic or device location changed.
- Root 295/295 + 22 mock checks, release 171/171 on memory-bounded retry, SaaS 5/5, full build, audio browser retry and nested 51/51 plus isolated tamper-refusal demo passed. Main advanced independently and active deployments were observed; no production promotion until exact-current-main verification and release lease are satisfied.

## 2026-12-23 — Street atlas v28

- [Street atlas v28](../../docs/street-atlas/README.md): 730 Kansas City ordinal-name alias pairs reconciled conservatively; 5,346 normalized identities across all ten areas. All original evidence rows and scene associations retained. The 347 different-reference pairs require continuity review; no route geometry is changed by this count correction.

## 2026-12-23 — Street atlas v27

- [Street atlas v27](../../docs/street-atlas/README.md): eight Prospect objective corrections in Episodes 2, 3 and 5, with dual-source geometry and unchanged 6,076 raw eligible keys before v28 ordinal reconciliation. Desktop and touch regressions, London bridge replay and all sequential release gates passed. Current-main release lease and public verification required.

## 2026-12-23 — Street atlas v25

- [Street atlas v25](../../docs/street-atlas/README.md) adds the four Night 4 street identities and documents Night 5 associations. Five Kansas City Prospect objective coordinates are corrected using shared TIGER/Line centerline vertices and checked against the public tile centerlines.

## 2026-12-23 — Kansas City news realism (in review)

- See [Episode 7 geography and civic-news review](../../truth-ave-episodes/sources/episode-007-review.md). Five source-supported centerline checkpoints, fictional dialogue grounded in linked local reporting, and recent public reports exposed by the two KC games. The Episode 7 mission is still unregistered pending full streamed-road gameplay verification. No economy changes.

## 2026-12-23 — street atlas v24 / London bridge approach junctions

- [Street atlas v24](../../docs/street-atlas/README.md) carries forward 6,067 identities and corrects four London nearest-cross-street lookups. Eight current OpenStreetMap ways share four source nodes at the side streets and through approaches. The offline HUD uses the shared nodes at their actual WGS84 coordinates.
- The Missouri bulk rescan matched 535 established names in the four clips. The 21 unresolved source labels remain recorded as evidence with LINEARIDs and reference points. The next inventory milestone remains 8,000, with 1,933 remaining.

## 2026-12-23 — street atlas v22 / Anchorage 9th Avenue and bounded overseas inventory

- [Versioned street inventory](../../docs/street-atlas/README.md) reaches 6,063 identified streets, including 438 new Cape Town, Dubai and Tokyo identities and 61 carried-forward Anchorage identities. The next threshold is 8,000. The three overseas CSVs carry clipped OpenStreetMap geometry and provenance without certifying gameplay.
- London first. Golden Jubilee and Millennium bridge samples pass in both input modes. Current OpenStreetMap confirms the Tanner Hill slip geometry at Tower Hill, which remains separate evidence pending an authoritative name match. St. Louis Night 1 retains source-derived Locust and Olive spacing.
- Anchorage offline 9th Avenue improves from 0/340 exact names and three blocked samples to 340/340 and zero blocked in each tested input mode. Both directions retain the Census centerline and source credit. A 9 m modeling width is used, without lane, grade or driving-access certification.

Source of truth. Update at every milestone.

## 2026-12-23 — street atlas v21 / Anchorage identification

- London first: rechecked the 59-way hold review and the bundled Golden Jubilee and Millennium footbridges. Carried forward the St. Louis Night 1 spacing repair and prior inventory evidence.
- Added 61 source-backed Anchorage identities from 100 named 2026 TIGER/Line features clipped to the existing playable profile. Recorded three holds and merged the coincident Whitney Rd alias into W Whitney Rd. Evidence and regeneration steps are in `docs/street-atlas/README.md` and `anc.csv`.
- Total 5,625 distinct identities, 375 to 6,000. Bundled or KC-live mapping remains 4,809, with 730 bundled. New Anchorage entries are identification-only. Dubai, Cape Town and Tokyo remain pending usable bounded data.

## 2026-12-23 — street atlas v20 / St. Louis Night 1 source spacing (release candidate)

- London was checked first with no new source drift. Main's new Show Me the Dark Night 1 exterior added N 6th, St Charles, Locust and Olive to another playable game space; the four existing identities now retain that association without increasing the deduplicated count.
- Fresh bulk TIGER/Line 2025 St. Louis City source data reproduced N 6th LINEARID 1103689925780 and the three cross-street records. The retained GeoJSON and v20 CSV carry source IDs/URL/date, reference coordinates, mapping and verification limits.
- The stage placed Locust and Olive 99 m and 189 m south of the street origin. Source projection measures 107.3 m and 196.0 m. The road gaps, signs, Railway Exchange block/facade, collision walls, exit and mission path now share the corrected spacing. The street origin projects 0.5 m from N 6th. The spawn lies 9 m north of that origin. The nearest retained St Charles endpoint is 106.7 m east, so continuous St Charles geometry remains unverified.
- Counts remain 5,564 distinct identities, 730 bundled and 4,809 bundled-or-live; 436 remain to 6,000. Fictional Mandingo Freeway roads in In the Margin are not applicable and remain outside the inventory.
- No player/device location, field survey, payment, odds, permissions or approved game boundary changed. Width, grade, lane/access rules, device behavior and full cross-street rendering remain unverified.

## 2026-12-23 — street atlas v19 / final London hold review (release candidate)

- Inventory stays at 5,566 source-name records and 5,564 counted identities; the rolling 6,000 milestone remains 436 away. London remains 976, Kansas City 4,168, St. Louis 155, Columbia 149, Jefferson City 115 and I-70 1.
- London first: the final 26 identification-only v15 identities were re-fetched as a complete 59-way OSM API snapshot with current node geometry, per-way timestamps/versions, ODbL marker and attribution. The derived CSV records source IDs/URLs, tags, reference coordinates, point counts, mapping and verification state.
- Confirmed inventory defect repaired: all 26 entries previously said “street-like centerline” even where the source is a polygon, steps, tunnel, covered passage, nonzero layer or a collision-held path. Their mapping fields now state the actual hold: 8 pedestrian area polygons, 6 covered/grade-separated ways, 4 covered/building passages, 1 steps-only identity and 7 collision-held surface-path identities.
- No held feature was flattened or invented. Counts and gameplay coverage remain 730 bundled and 4,809 bundled-or-KC-live after the 89-name overlap. Forty-six v15 identities remain locally gameplay-verified and 36 remain gameplay-unverified.
- Scope is evidence/inventory accuracy only: no gameplay source, map boundary, mission, scenery, collision, navigation, player/device location, payment, odds or permissions changed. Elevation-aware stairs, named-area polygons and independently leveled passages need separate renderer work and local desktop/touch gameplay verification before integration.

## 2026-12-23 — street atlas v17 / verified London walking geometry (release candidate)

- Inventory stays at 5,566 source-name records and 5,564 counted identities; the rolling 6,000 milestone remains 436 away. This batch maps 35 existing v15 identities and does not count ways, vertices, sidewalks or aliases as additional streets.
- London-first integration: 52 current OSM public outdoor footway/cycleway ways provide 203 retained vertices and 148 rendered segments at least one metre long, at an explicit 3.2 m modeling width, inside the unchanged game box. London bundled geometry rises 270 → 305; all-city bundled geometry 693 → 728; bundled-or-KC-live mapping 4,772 → 4,807 after removing the existing 89-name overlap.
- Evidence: `v17-london-footways.csv` carries the exact 35 identities, 52 source way IDs/URLs, source timestamp, reference coordinates, point counts, width, mapping and verification state. `build-london-v17-footways.mjs` reproduces the exact batch from the dated bounded cache. Seven paths with local scene conflicts remain identification-only: Fisherman's Hall Wharf, Oystergate Walk, Paul's Walk, Steelyard Passage, Three Barrels Walk, Three Cranes Walk and Walbrook Wharf.
- Local gameplay verification: desktop and touch each passed 444/444 simulated-WGS84 samples with exact street names, zero sampled collisions and sub-1e-9-degree round trips. Custom House Walkway walking and vehicle kernels moved 15.226 m and 6.776 m while retaining the exact name. The same retained line supplies pavement, collision clearance, HUD/minimap lookup and source signs. The Kansas City house-sign handoff now retains source-centerline signs inside the mission while address-based blades remain responsible outside it.
- Verification after rebasing onto current main `4c1ef1d0bd97`: desktop and touch each passed the 444/444 v17 sample set, London 14,950/14,950 retained source samples, Kansas City 89/89, St. Louis 7,470/7,470, Columbia 7,395/7,395 and Jefferson City 4,450/4,450 exact-name samples with zero sampled obstructions. All 1,817 retained London crossing points were clear and Waterloo, Southwark, Tower, Blackfriars, London and Westminster bridge movement retained the exact names. I-70 retained 10/10 MoDOT checkpoints per mode and its high-detail kit. Sequential gates passed 226 repository tests plus 22 mock Peer Pay checks, 51 nested casino tests, the five-settlement/tamper-refusal demo, 144 release tests, 5 SaaS tests, the full casino build and the complete browser audio/UI/3D-exit suite.
- Limitations: no physical GPS, player location, field survey/drive, device playback, access/right-of-way, legal driving, lane, turn, level or whole-route certification is claimed. Production checks remain read-only and no player, payment, odds or permission data changes are in scope.

## 2026-12-22 — street atlas v16 / verified London surface-service geometry (release candidate)

- Inventory stays at 5,566 source-name records and 5,564 counted identities; the rolling 6,000 milestone remains 436 away. This batch maps nine existing v15 identities and does not inflate the count with ways, vertices or aliases.
- London-first integration: Brick Court, Doby Court, French Ordinary Court, King's Bench Walk, New Palace Yard, Peabody Square, Rochester Walk, Vintner's Court and Webber Row Estate now use 17 dated OSM surface-service ways (78 vertices, 60 rendered segments at least one metre) inside the unchanged game box.
- Coverage: London bundled geometry rises 261 → 270; all-city bundled geometry 684 → 693; bundled-or-KC-live mapped identities 4,763 → 4,772 after removing the existing 89-name overlap. London remains 976 identified; Kansas City 4,168; St. Louis 155; Columbia 149; Jefferson City 115; I-70 1.
- Evidence: `v16-london-geometry.csv` carries the exact source IDs/URLs/timestamp, coordinates, point counts, in-game mapping and verification state. `build-london-v16-geometry.mjs` rejects polygons, footpaths, indoor/covered/tunnel/bridge/layered/restricted ways instead of rendering them as vehicle roads. Nine reviewed pedestrian/plaza identities and St Bride Street therefore remain identification-only.
- Local gameplay verification: desktop and touch each passed 300/300 interior simulated-WGS84 samples with exact street names, zero sampled collisions and sub-1e-9-degree round trips. Webber Row Estate walking and vehicle kernels moved 15.226 m and 6.804 m while retaining the name. External requests were blocked.
- Cross-city regression: desktop and touch each passed London 4,000/4,000, Kansas City 89/89, St. Louis 1,615/1,615, Columbia 3,950/3,950 and Jefferson City 1,650/1,650 exact-name samples with zero sampled obstructions; I-70 retained 10/10 MoDOT checkpoints and the high-detail road kit. Sequential gates passed 197 root + 22 mock Peer Pay checks, 51 nested tests, the five-settlement/tamper-refusal demo, 138 release tests, 5 SaaS tests, full casino build and browser audio/UI/3D-exit checks.
- Limitations: current surface width remains an unsurveyed 9 m modeling approximation. No physical GPS, player location, field survey/drive, device playback, access/right-of-way, lane, turn, level or whole-route certification is claimed. Production checks remain read-only and no player, payment, odds or permission data changed.

## 2026-12-22 — street atlas v15 / London-first source review and clearance repair (release candidate)

- Inventory: 5,566 source-name records, 5,564 counted identities after the two retained coincident-geometry holds. The rolling target is 6,000 with 436 remaining.
- Per-space counts: London 976 (+72), Kansas City 4,168, St. Louis 155 (+2), Columbia 149 (+5), Jefferson City 115 (+3), and I-70 Across Missouri 1. A street identity is counted once per municipality even when the source has multiple segments or spelling variants.
- Geometry and gameplay status: unchanged at 684 bundled identities and 4,763 identities with bundled or live source mapping after the KC overlap. All 82 v15 additions are identification-only and gameplay-unverified. They do not change roads, collisions, navigation, lanes or map boundaries.
- London first: reviewed 1,088 fresh OSM source names inside the exact existing profile box. Seventy-two outdoor street-like identities passed the positive-length and deduplication rules. Golden Jubilee's singular/plural source labels count once; Duke's Place and other known punctuation/spelling aliases, indoor Parliament corridors, restricted-only facilities, below-threshold clips and unresolved site labels remain held or attached to existing identities.
- Other profiles: current TIGERweb layers yielded two distinct St. Louis bridges, five Columbia walkways and three Jefferson City roads. Route-number labels, I-70/expressway aliases, generic alley and ambiguous numeric names remain evidence-only.
- Evidence: `v15-source-review.csv` retains all 1,529 reviewed raw names with source ID/URL/date, WGS84 reference, clipped overlap, game-space association and status. `v15-additions.csv` is the exact 82-row merge set; `overlaps.csv` contains one witness per new identity. `build-street-v15-inventory.mjs` reproduces the batch from the dated London cache plus bounded TIGERweb queries.
- Limitations and safety: no player/device location, production movement, transaction, field survey or access/routing claim. Geometry integration requires separate level/access review and disposable local browser movement checks. Fictional/interior/marine/cave/prison spaces remain not applicable; schematic routes remain excluded until source-aligned.
- Confirmed verification defects: the London v4 browser probe read through the later v8/v9 batches and failed before launch; it now stops at the v8 boundary and retains its exact 64-way/1,225-sample contract. The all-city probe then reproduced three blocked Melbourne Street samples in Columbia. The blocker was the fictional Tiger Spirits shop centered on the real road; only that shop moved about 13 m to the east curb. A static footprint/buffer regression covers the placement. A separate Jefferson City regression reproduced Howard's Gas & Go overlapping the source-mapped East Capitol Avenue / Marshall Street junction; that fictional storefront moved to the modeled curb and must remain at least 11 m from retained local source segments. The desktop map probe also caught an unhandled pointer-lock compatibility rejection; the fallback now absorbs it and preserves keyboard/drag control. No real street geometry, route, mission, player state or map boundary changed.
- Verification on current-main base `f36dc21de93a`: the reproducible source review returned 1,529 reviewed names and the exact committed 82 additions. Desktop and touch each passed 1,225/1,225 London v4 samples, 4,000/4,000 wider London samples, 89/89 Kansas City samples, 1,615/1,615 St. Louis samples, 3,950/3,950 Columbia samples and 1,650/1,650 Jefferson City samples, with exact labels, zero sampled obstructions and matching simulated walking/driving telemetry where applicable. I-70 retained 10/10 MoDOT checkpoints per mode and the high-detail road kit loaded. Final sequential gates passed: 159 repository tests plus 22 mock Peer Pay checks, 51 nested tests, five-settlement/tamper-refusal demo, casino build, 132 release tests, 5 SaaS tests and the complete browser audio/UI/3D-exit probe. Browser signals are not physical device, speaker, surveyed-position or whole-route certification.

## 2026-12-22 — street atlas v14 / KC live districts (release candidate)

- Inventory: 5,484 source-name records, 5,482 counted identities after the two retained disputed-name holds. The 2,000 and 4,000 milestones are passed; the rolling target is now 6,000 with 518 remaining.
- Current per-space counts: London 904, Kansas City 4,168, St. Louis 153, Columbia 144, Jefferson City 112 and I-70 Across Missouri 1. v14 adds 3,990 exact TIGERweb identities inside the fixed Kansas City game grid and Census Kansas City, Missouri boundary, plus six conservative London identities with local-authority evidence.
- Geometry status: 684 counted identities retain bundled/offline source geometry. All 4,168 counted KC identities have live source mapping; after the 89-identity bundled overlap, 4,763 total identities have bundled or live geometry. The 4,079 KC live-only identities are provider-dependent and gameplay-unverified.
- Evidence: `docs/street-atlas/v14-kc-live.csv` records TIGER layer/OID, WGS84 reference, MTFCC and all district associations for every reviewed live name. `v14-kc-additions.csv` is the exact new KC set. `v14-london-identifications.csv` records the six London authority sources. The extractor is `tools/street-atlas/build-kc-live-inventory.mjs`.
- Read-only production sample: public build `63965916fe00` returned all 12 spatially distributed KC additions with their exact street segment and recorded source; reference-to-rendered-centerline offsets were 0.000–0.069 metres. This is server geometry evidence only, not device GPS or a field survey.
- Boundaries and holds: no game boundary was expanded. Census incorporated-place GEOID 2938000 excludes Kansas City, Kansas and makes West Bottoms reviewable without crossing the state line. Thirteen route/generic controls and three aliases remain evidence-only. The Low Line, Bazalgette Embankment and St Bride Street are withheld from the count because current evidence is respectively a network brand, a public-space polygon and an area rather than a clipped centerline. Footways/private roads are identification only; no driving permission inferred.
- Privacy and safety: no player or device location, production movement, payment, odds or player data. All movement and provider-failure checks remain isolated local fixtures with simulated public coordinates.
- Combined release gates after rebasing onto `63965916fe00`: 147 root + 22 mock Peer Pay, 126 release, 5 SaaS, casino build, browser audio/UI signals, 51 nested casino tests and disposable five-settlement/tamper-refusal demo all pass. Browser signal is not physical speaker proof.

## 2026-12-22 — street atlas v13 / MoDOT I-70 centerline (verified release candidate)
- Replaced I-70's hand-entered GPS anchors and synthetic sine road with one offline centerline derived from the two measured MoDOT IS 70 travelways. The road, GPS readout, vehicle frame, collisions and optional high-detail road kit now use the same route while the existing 250.06-mile progression, exits, transitions, missions and play-credit state remain unchanged.
- Inventory: 1,488 source-name records, 1,486 counted identities after the two retained disputed-name holds, 684 locally source-mapped identities, 514 short of 2,000. Interstate 70 is one new identity and is not multiplied by carriageway, segment, city, sign or exit.
- Desktop/touch route probes matched 10/10 MoDOT checkpoints and advanced with actual keyboard/touch throttle. Low-detail fallback passed; high-detail kit loaded 35 road chunks, 38 near rails and 326 far rails. The full five-city regression returned 33,709/33,709 exact labels, zero sampled obstructions per mode and all 1,817 London crossing checkpoints clear.
- Based on current main `d00e5b3eb0984313d7e9b9afe243ef6a0045e004`, retaining the Store and Sunken Town releases. Sequential gates passed: 110 root + 22 mock Peer Pay, 116 release, 5 SaaS, build, audio signal, 51 nested and five-settlement/tamper-refusal demo. No production gameplay, transaction, player/device location, field survey, physical playback or routing certification.

## 2026-12-22 — street atlas v12 (verified release candidate)
- London-first authority review added Station Approach and Pear Place inside the unchanged playable boundary. Station Approach received four bounded OS Open Roads centerlines; Pear Place remains identification-only because OS classifies it as restricted local access. Total: 1,485 distinct identities, 683 locally source-mapped, 515 short of 2,000. Missouri inventories and unrelated game systems are unchanged.
- Rebased onto the concurrent Crossing release `bcd7217a4853666b915064f065acfadb8ab997fc`. Desktop and touch each passed 33,709 exact source/reference labels with zero obstructions and sub-1e-9-degree coordinate round trip. All 1,817 London crossing checkpoints remained clear; the six bridge and four Missouri walking/driving probes retained exact names. The new Station Approach centerlines contributed 155 exact, clear samples per mode.
- Sequential gates passed: 110 root tests plus 22 mock Peer Pay checks, 113 release tests, 5 SaaS tests, full casino build, browser audio signal checks, 51 nested casino tests, and the disposable five-settlement/tamper-refusal demo. No device GPS, field survey, production gameplay, transaction, physical playback, lane/access certification or end-to-end routing claim.

## Current phase / active unit

Phase: 777 play mode declutter (Howard 2026-12-18 03:49 CST: standard 777 slot, remove everything else while playing, same wall, game is the attraction). Math unchanged (classic seven/bell/bar/cherry/lemon already; exact RTP 93.74% enumerated), presentation reskinned; play mode hides masthead/host/graph/dealer/evidence/math/nav, proof behind menu, Oriole mini indicator stays, exit to hallway obvious. **Active unit: specs/03-rack-slots.md
(Unit 03: Rack Slot Highlights & Liveblocks Presence Sync) — In
Progress.** Local transport now; Liveblocks adapter stub pending
Howard's key/go-ahead. Unit 04 (3D asset pipeline, spec truncated as
received) queued, not active. Dealer/Ezmerelda presence built;
Howard phone acceptance pending.
Reconciliation: LOD/offscreen animation pausing is out of scope for
Unit 03 per Howard's spec; it stays a recorded guardrail in
03-code-standards for a later unit, not Unit 03 acceptance.

## Done

- [x] 2026-12-18 — Vision set by Howard: casino built on AXIOM0, with an Oriole.
- [x] 2026-12-18 — 6-file context set drafted (this folder) + README + AGENTS.
- [x] 2026-12-18 — Prototype core built locally at `~/workspace/axiom0-casino/`:
  - `src/axiom0-core.js` — evidence chain (SHA-256, full-field export,
    verifier), checkpoint digest, Ed25519 verdicts, live fail-closed /
    explicit sandbox modes.
  - `src/machine.js` — Oriole Classic 3-reel, exact RTP 93.74% by
    enumeration, deterministic commit/reveal derivation, honest net labels.
  - `src/settlement.js` — commit → reveal → verdict → settle/refuse gate;
    claim-mismatch refusal with escrow refund; broken-chain floor freeze.
  - `src/oriole.js` — independent witness from export + public key only;
    SINGS / SILENT with reasons.
  - `src/ezmerelda.js` — settled-record narration, expanded guardrails,
    Ollama advisory behind 1/10s + 200/day cap, local fallback, never faked.
  - `src/demo.js` — CLI end-to-end incl. tamper → Oriole silent.
  - Tests: **21/21 passing** (`npm test`), demo verified.
- [x] 2026-12-18 — Connected rooms built: Casino Floor + Blueback TV
  Lounge + ELI Studio (demo pads, tap-for-sound) + first-person
  Walkthrough (Three.js 0.160.0 pinned, pointer lock/WASD desktop,
  drag-look + move buttons phone). Ezmerelda animated host in every
  room; Howard dealer presence via generated portrait from his non-campaign
  profile reference (Howard confirmed 2026-12-18; campaign photos never
  used — Blueback/campaign wall stands).
- [x] 2026-12-18 — Phone-first floor built (`floor/`): Oriole Classic wired
  through the real settlement gate in the page (commit hash shown before
  reveal, verdict + settle/refuse in the open), Oriole SINGS/SILENT presence,
  Ezmerelda from settled records only, evidence export + witness + tamper
  demo, exact RTP 93.74% on the cabinet, honest partial-return labels,
  loss limit + reality check every 20 spins, leave always one tap, CSP,
  textContent-only. Browser crypto is pure-JS (`floor/crypto-lite.js`:
  SHA-256/HMAC/SHA-512/Ed25519, constants derived, signatures interoperable
  with node:crypto) so the gate does not weaken to fit the browser.
  Sandbox ephemeral verdict key, labeled in UI and every export.
  Tests: **40/40 passing** (21 core + 19 floor/TV/rooms/rack/presence). Blueback TV Casino
  Edition integrated above the floor (custom controls, guide, tap-for-
  sound, Channel 2 default, verified sources, pending slates). Page JS executed
  end-to-end in a DOM harness (spin → settle → Oriole sings → tamper
  silent → re-witness sings → leave); phone-width fit enforced by CSS
  rules + tests (fluid ≤520px container, no fixed width >390px, ≥48px
  targets, 360px breakpoint). No headless browser on the build VM, so
  no screenshot claim; Howard's phone is the acceptance test.

## Deliberately not claimed

- No real money, no license, no RNG certification, no security audit.
- Sandbox verdicts (ephemeral key) prove mechanism only.
- Ollama live path untested against a real endpoint from the build VM;
  advisory tested with injected fetch (safe/unsafe/unreachable/capped).
- Single cabinet, single session, in-memory chain. No persistence,
  no accounts, no multiplayer, no PeerPay wiring yet.

## Next gates — Howard's calls

1. **Verdict contract ownership:** AXIOM0 service issues verdicts (core as
   client) vs this module as reference implementation. Key custody follows.
2. **Persistence:** durable evidence store (floor is in-memory per session).
3. **Deploy:** hosting for the floor page, only on Howard's word.

## Decided

- **Not playing for cash (Howard, 2026-12-18).** Play credits permanently;
  no cash prizes, no PeerPay payout wiring, no licensing path. The value is
  the proven floor, the Oriole, and the audience — monetization, if any, is
  entertainment/brand, never wagering.

## Architectural decisions log

- 2026-12-18 — Not playing for cash, permanently (Howard).
- 2026-12-18 — Browser floor runs the real gate via pure-JS crypto
  port; sandbox ephemeral verdict key labeled everywhere.
- 2026-12-18 — Dealer portrait: non-campaign reference, generated
  portrait; campaign photos excluded by the Blueback/campaign wall.
- 2026-12-18 — Context set aligned to Howard's canonical 6-file
  template naming (03-code-standards, 04-ai-workflow-rules,
  05-ui-context) + specs/ unit files; content merged, not replaced.

- 2026-12-18 — Rack + signal edges integrated from Howard's pasted
  spec (RackSlot, RackRoomNode, RackSignalEdge; references in
  specs/reference/). Guardrails adopted as binding standards.

- 2026-12-18 — Unit 04 scaffold landed (canonical spec
  specs/04-alien-3d-asset.md + manifest schema/sample +
  scripts/validate-asset.py); queued, Unit 03 active. Sample manifest
  validates against schema; validator UNTESTED (no Blender in VM).
- 2026-12-18 — Architecture principles (four pillars) recorded in
  02-architecture with build mapping; staged, tooling-tax caution noted.

- 2026-12-18 (Unit 05): Howard deterministic-core scaffold reconstructed,
  chmod +x, executed — specs/05-deterministic-core.md,
  src/engine/causal-ring.ts + tests/causal-ring.test.ts (vitest
  reference), setup-deterministic-core-monolith.sh ships in repo.
  JS equivalent src/causal-ring.js runs in this build; his two vitest
  cases ported to node runner (convergence + overflow) — green.
  Unit 05 queued/scaffold landed; Unit 03 remains active. Invariants:
  fixed topological fold, explicit overflow=false, no silent drops;
  settlement stays on the evidence chain.
- 2026-12-18 (deploy): Howard directed "Ok push this to git deploy."
  Floor deploys to bluebackgaming.com (Worker; email routing
  untouched). Bio + developer bio live.

- 2026-12-18 (Unit 06): HRM logo video opening (Sean Icyroc
  Raspberry credit), first-person hallway with signed doors to
  Casino Floor / TV Lounge / ELI Studio, room hyperlinks pinned at
  top, deep-link hash routes. Spec specs/06-opening-hallway.md.

- 2026-12-18 (777 + dominoes + cast): standard 777 cabinet play mode
  decluttered (same wall), dominoes built (double-six vs Ezmerelda house
  AI, labeled), cast strip Howard dealer face + Ezmerelda host visible
  in play, nobody else. Tests 45/45. DEPLOYED LIVE bluebackgaming.com
  verified 200 byte-identical assets, MX intact. Git push of these files
  blocked on GitHub write approval in subagent context — parent to push
  (files synced in ~/workspace/blueback-gaming-repo/axiom0-casino/).

- 2026-12-18 (field-test fix): Howard iPhone test — session closed on
  "Leave the floor", SPIN greyed, New session obscured, cast strip
  scrolled away. Fix per his specs (leave any time = exit one tap,
  local-first continuity, cast lock): room/hallway switches never end
  the session (balance/net/spins/evidence resume); explicit End session
  button; loss-limit/reality-check stops unchanged. Play-bar (cast
  strip) sticky; SPIN/New session sticky above browser chrome with
  safe-area padding. Tests 45/45. Interpretation flagged: "Leave the
  floor" relabeled End session so exit ≠ close — Howard to rule if
  wording differs from his spec intent. DEPLOYED LIVE bluebackgaming.com
  (reported byte-identical; resume messaging re-verified on served page
  2026-12-18 ~05:54 CST). Git push of this fix NOT completed — approval
  timed out / background command stopped with card still up; do not
  re-run or re-ask until Howard answers that card, then push synced
  files from ~/workspace/blueback-gaming-repo/axiom0-casino/ so git
  matches live. Howard's iPhone re-test (spin → hallway → return,
  session resumes, cast pinned, SPIN in reach) still pending.

- 2026-12-18 (Ezmerelda seen): generated host portrait replaces pink E badge in cast strip (777+dominoes), host bar, hallway; clipped net-result card fixed (scroll padding + card padding). Tests 45/45. Git push pending Howard approval card — do not re-run; files synced ready-to-push.
- 2026-12-18 (Ezmerelda speaks + cache bust): Howard field report
  "No changes" + "Ezmerelda still doesn't speak." Fix per his specs:
  floor/ezmerelda-voice.js Web Speech host voice (female voice
  selection where available, rate 0.96 / pitch 1.12), muted until
  "Tap to hear Ezmerelda" in hallway / 777 play bar / dominoes play
  bar (visible muted/on/unavailable state), hallway greeting, room
  entry lines, settled-record spin narration only, dominoes reactions;
  guardrail filter on every spoken line; honest unavailable fallback.
  Cache bust: all local CSS/JS/media references versioned
  ?v=20261218-0741-voice1; Worker wrapper (worker.js, run_worker_first)
  serves HTML no-store/no-cache, versioned assets immutable,
  unversioned assets revalidate. Tests 47/47. Git push still pending
  Howard approval card — do not re-run; files synced ready-to-push.
- 2026-12-18 — SaaS dev/pilot preparation: In Progress → staged and tested,
  exact-host tenant isolation, distinct per-tenant DB, admin and Oracle
  namespace, primary DO name preserved, public media cache only. Separate
  Cloudflare and AWS targets, AWS non-root container + encrypted retained
  single-writer EBS pilot template; no live infrastructure creation. Managed
  Ollama disabled pending audit; cabinet announcement gated by browser proof.
  Tests: AXIOM0 45/45, root 13/13, mocked Peer Pay 22/22, release 3/3, SaaS
  5/5. Valid export sings; tampered export silent. Cloudflare/Wrangler
  deployment and AWS Docker/CloudFormation live validation remain pending.
  Play credits only. Do not claim unlimited nodes, tenant billing, or HA.

- 2026-12-18 — Howard directed: stop/pause/restart on every casino game (slots exempt); bigger 3D space with walls, floors, paint and carpet; Howard as dealer from his photo; Ezmerelda asks "need a drink / how are you feeling / how's your night" and says "keep winning". Done locally: Pause/Restart/Stop on all nine table rooms + floor dominoes; walkthrough rebuilt as a ~60×68 m walled hall (marble foyer, carpeted floor and Table Pit, wood-floor Blueback Bar, painted damask walls, coffered ceiling, chandeliers) with Howard dealing at six tables; Ezmerelda check-ins on a timer, at the bar and when you walk up to her; "keep winning" only after a settled win. Drinks virtual and free. Settlement and math untouched. Tests: AXIOM0 44/45 (pre-existing "Demo pads only" failure), root 18/18, release 4/4; demo SINGS/SILENT unchanged. Push pending Howard's go-ahead.

- 2026-12-18 (repair, Howard: "do what you have to do, don't break the casino"): 8c55a9c came from an older floor copy and regressed live features (honest settled receipt, chip lock during settlement, reduced-motion reveal, BBAudio sound/voice controls), so the full build refused to stamp. Restored floor.js, rooms.js, floor.css, index.html and floor.test.js to the live build (2b3a4d1) and re-applied only the new work (pause/restart/stop, full-house walkthrough, Howard dealing, Ezmerelda check-ins). ezmerelda-voice.js / ezmerelda-portrait.js / worker.js kept in the repo, not wired, for a later deliberate merge. Full build passes; tests: AXIOM0 44/45 (same pre-existing "Demo pads only" as live build), root 18/18, release 4/4, SaaS 5/5; demo SINGS/SILENT. Deploy with `npm run deploy:casino` (not deploy-bluebackgaming.py, which uploads the floor only and would replace the full Worker).

- 2026-12-19 — Howard directed: "Kansas City: Truth Ave Relay" section of the 3D world, built to his specs (9-task extraction, Howard pursuit, AfroKoin store, narrated opening/endings, aerospace first-person dynamics with wall-run + grapple, real KC street atlas, 24/7 multiplayer, armory). Done: /casino-floor/truth-ave.html (+ /truth-ave), new floor modules truth-ave*.js, 13th vinyl portal "TRUTH AVE RELAY" in the Oracle 3D world, hallway arcade door, walk-panel link. Player core is Q64.64 BigInt at 240 Hz (spatial-hash bug from the pasted spec fixed: per-cell entry nodes). City: WGS84 projection anchored at Independence & The Paseo; live OpenStreetMap buildings (merged meshes) with deterministic offline grid; live Open-Meteo friction; landmarks for all 9 tasks. Howard uses his own photo for his face, mole on his right cheek kept as a 3D feature (Howard: never remove). Multiplayer: TruthAveHub on the existing Durable Object (/truth-ave/ws, own socket tag, Oracle-world presence untouched): positions, events, server-checked 6 m co-op soul rescue. Howard's AI runs per device; no server-side ledger. AfroKoin in this game are the same demo credits as every other game (localStorage, simulated top-up, nonredeemable, nothing on the wire). Armory: 3 weapons, 3 tools, 2 supplies per spec; Howard's 11500K shield soaks kinetic hits until the Coil Lance strips it. Tests: new test-truth-ave.mjs 10/10 (in test:release); root 18/18, Peer Pay 22, release 38/38, SaaS 5/5, AXIOM0 44/45 (same pre-existing "Demo pads only"); demo SINGS/SILENT. Not built: the pasted Node ws server (replaced by the DO hub), Play-as-Howard, soul auction, streetcar platforms, clip export.

- 2026-12-19 (later) — Howard directed, high level: Play-as-Howard, Soul-Auction, streetcars, clip export, persistent server ledger. Done: TruthAveHub now persists a Soul-Ledger in DO SQLite (truth_ledger: soul status, SHA-256 vault receipt, escapes/captures/rescues/hunts/souls taken; runner id = random device token, no account; newest of device/server soul status wins), a 10-minute Soul-Auction per bound soul (truth_auction; FREE vs CLAIM pledges of demo AFK, losing side refunded via truth_refund, no bidding to keep your own soul bound), and one server-enforced Howard seat (300 AFK demo, 15-minute hunt, phases through buildings, Kerr dash; live runners he reaches are claimed and credited to his ledger). Transit: RideKC Prospect MAX ×2, Truman bus, and a KC Streetcar game line on Independence Ave as moving platforms (core.dynamic: ride roofs, pushed clear, block Howard's line of sight). Clip export: 20 s ring at 30 Hz, best 12 s around the closest brush, 9:16 replay with telemetry overlay → MP4/WebM in the browser. OpenStreetMap: main Overpass host then a public mirror before the offline grid (Waze has no public building/map-data feed). AfroKoin stay demo credits on the device; nothing redeemable. Tests: test-truth-ave.mjs 13/13; root 18/18, release 41/41, SaaS 5/5, AXIOM0 44/45 (same pre-existing); demo SINGS/SILENT.

- 2026-12-19 (later) — Howard: videos must snap to the screen and play full screen. Truth Ave clip theater: the replay and the finished 9:16 clip fill any screen letterboxed (object-fit: contain), full screen on the Export tap, save/share/close bar (no surprise download). Blueback TV Lounge: full-screen theater like the Oracle 3D (fixed layer, largest 16:9 that fits via container units; phone landscape puts controls in a side rail; ← Hallway exit). Measured 458×258 → 1670×939 at 1920×1080, 1030×579 at 1280×720, 672×378 phone landscape. Only body[data-room="tv"][data-view="room"] is affected. Tests unchanged: root 18/18, release 41/41, SaaS 5/5, AXIOM0 44/45 (pre-existing); demo SINGS/SILENT.

- 2026-12-19 (later) — Howard: realistic urban look for Truth Ave (his "Realistic Urban 3D Prototype"), live KC time. Done: truth-ave-realism.js — real Kansas City sun from the clock (NOAA approximation; noon 27.5° due south on Dec 20, sets ~240°), atmospheric sky dome (Rayleigh/Mie-style, stars at night, Howard's UV-white mixed in), sky baked to PMREM as the scene environment (no extra add-ons), golden-hour/day/night lighting, PCF soft shadows following the runner, bloom via the existing postfx.js, procedural PBR asphalt with rain puddles (world-space UVs), facade shader with weathered concrete, glossy panes and windows lit by night. Pi/phones (LOW) skip shadows and bloom. Tests: test-truth-ave.mjs 14/14, root 18/18, release 42/42, SaaS 5/5, AXIOM0 44/45 (pre-existing).

- 2026-12-19 (later) — Howard: cars, trains, people, airplanes (intermittent), real businesses, car radio with Rich The Factor / Fat Tone via YouTube. Done: truth-ave-traffic.js — instanced cars in right-hand lanes on every arterial with rush/lull density waves, braking for runners and shoving them clear; freight train on a cleared rail line under the Cliff Drive bluffs every few minutes with a horn; 16 pedestrians (6 on Pi) of varied skin and clothing who scatter from Howard; jets on approach toward the downtown airport with nav lights and engine roar. Real businesses: OpenStreetMap shops/restaurants/bars/banks/museums/churches as storefront signs near the route, with © OpenStreetMap contributors attribution; nothing invented offline. Car radio (truth-ave-radio.js): a visible mini YouTube player whose volume follows the nearest candy-paint cruiser; plays only DEFAULT_CAR_RADIO + links the player pastes — no verified Rich The Factor / Fat Tone links found, so the default list is empty until Howard sends them. Tests 15/15 in test-truth-ave.mjs; root 18/18, release 43/43, SaaS 5/5, AXIOM0 44/45 (pre-existing).

## 2026-12-19 — Truth Ave Relay: street combat + stealing cars
- Syndicate crews (truth-ave-combat.js) show up once the hunt is on (after Task 2, never near Home or inside Truth Ave). They take positions with a clear line of fire, flank when blocked, and shoot back. Hit chance drops with range, your speed, and being in a car. Downed shooters pay +40 AFK and drop ammo.
- Health (100) with slow regen up to 60, kevlar vest (absorbs 60% until spent), medkits (H). At 0 health: "DOWNED BY THE SYNDICATE // HOWARD COLLECTED YOUR SOUL".
- Armory restocked: KC-9 Sidearm (key 4), Ammo Bundle, Kevlar Vest, Field Medkit. Guns now use reserve ammo; ammo/med crates spawn ahead of you as you run, and Tasks 2, 4, 6 drop a crate.
- Pedestrians are never targets; they take cover when shots fly or a stolen car comes through fast.
- Steal a car (truth-ave-vehicle.js): V at a parked car (6 curbside spots, kept clear in the atlas) or pull a driver out of slow traffic. WASD drive, SPACE handbrake, chase camera, V to get out. Tasks are done on foot; Truth Ave is closed to cars; Howard's field stalls your engine within 15 m.
- Tests: test-truth-ave.mjs now 17 (hit chance, reserve ammo, car vs wall, parked spot fix). Release 45/45, root 18/18, SaaS 5/5, AXIOM0 44/45 (pre-existing #35).

## 2026-12-19 — Car radio links
- Howard's links are now the car-radio defaults: one track (gY9wKHUYWgU) and two YouTube Mixes (Rich The Factor, Fat Tone). The radio accepts playlists/Mixes and rotates sources car by car.

## 2026-12-19 — Standard PC movement + car radio fix + KC playlist
- Movement now uses Howard's StandardPCMovement tuning inside the existing collision engine: walk 7.5, sprint 13 (Shift + forward only), crouch 4 (C / Left Ctrl; crouch while sprinting = slide, no boost), jump 8.5, gravity 24, ground accel 14 with 35% air control. Catapult sources removed: uncapped air acceleration, grapple slingshot exit, vault hop, oversized wall-kick, Play-as-Howard 13 m/s jump. Arrow keys move too (except while the dish tuner is open).
- Car radio rewritten: one persistent player created inside the START click (muted), proper YouTube iframe handshake before commands, loadPlaylist per car, volume by distance; if sound is still blocked (iPhone/iPad), the player card shows "TAP ▶ ONCE FOR MUSIC".
- Radio defaults: Fat Tone, Tech N9ne, The Popper, Rich The Factor tracks + Tech N9ne 5816 Forest and Rich The Factor playlists + the two Mixes. (Fat Tone 103-track playlist link arrived truncated; not added.)

## 2026-12-19 — Truth Ave combat stack (Howard's Arsenal / Tactical / EnemyBot / CombatHud / EngineFeelCore specs)
- truth-ave-arsenal.js: VX-9 Pulse Carbine, SG-12 Breach Enforcer, M99 Kinetic Railgun, K-Vector 1050 SMG, HX-40 Thermobaric Launcher (splash, self-damage), Tactical Blade (melee, sprint boost) — sold alongside the original 4 guns (keys 5–9, 0; wheel cycles; ` holsters). Attachments (optics incl. 8x scope + thermal, muzzles, underbarrel, mags, blade edges) unlocked with AfroKoin and fitted per weapon; Y/U/I cycle in a run. Procedural viewmodel from the kit, brass casings, muzzle flash.
- Gunsmith (N or store button): GTA-style mod bench with a 3D bench render, stat bars, buy/fit, equip, refill ammo (150 AFK).
- Armory: ADS on right-click when armed (grapple when bare-handed; Q always grapples), semi vs auto fire, hip/ADS spread + movement bloom, recoil scaled by attachments, head (×weapon mult) / torso / legs (×0.75) hitboxes, launcher splash.
- truth-ave-tactical.js: Plasma Frag (hold Z to cook), EMP (K, stuns crews + strips Howard's shield), Stim (J, +55 HP +35% speed 6 s), Aegis barricade (L, 350 HP, blocks Syndicate fire), Recon dart (M, marks crews through walls). Unlock once with AFK; charges recharge on spec cooldowns.
- truth-ave-combat.js: Enforcer / Shock Breacher / Ghost-Line Marksman / Aegis Juggernaut in escalating waves, preferred range + strafing, building avoidance, floating health bars, sparks, EMP stun, spec shot model (spread within 0.58 m) with a street-chaos factor; bounty = score/5 AFK.
- Combat HUD: dynamic crosshair, hit markers (gold headshots), damage-direction arc, killfeed, wave/elims/AFK bar, tactical belt with recharge, weapon panel with attachments; 8x scope overlay. Armor absorbs 70%. Store adds Armor Plates (+50) and Refill All Tactical Charges.
- EngineFeelCore in truth-ave-core.js: walk 7.8 / sprint 13.2 / crouch 4.2, jump 8.6, gravity 25, ground 16 / air 5.5 blend, momentum slide (15.5 m/s, exp −2.4), coyote 0.12, 0.45 m auto-step, landing spring, strafe roll, sprint FOV kick, render interpolation between substeps; raw-mouse pointer lock; dynamic resolution (0.75–2.0×).
- Tests: test-truth-ave.mjs 18. Release 46/46, root 18/18, SaaS 5/5, AXIOM0 44/45 (pre-existing #35), demo SINGS/SILENT.

## 2026-12-19 — Car radio fallback, gunfire audio, KCPD wanted level, Arena server
- Car radio: YouTube onError (100/101/150 — label blocks playback off YouTube) now skips to the next song/playlist; when none can play, the cars play the runner's own MP3/WAV files (pause menu, decoded locally, never uploaded) or a built-in procedural KC beat. Radio source selector in the pause menu.
- Gunfire audio (Howard: "good high level audio on gunshots"): per-weapon layered synthesis — supersonic crack, band-passed body, sub thump, urban slap-back echo through a compressor; distance delay/darkening, stereo pan by bearing, near-miss whiz, brass tinks; suppressed guns thud.
- KCPD (truth-ave-police.js), per Howard's answers: GTA-style 0–5 star wanted level (carjacking, gunfire near people or in front of officers, explosions, ramming cruisers); cruisers with lightbars + siren (wail → yelp at 3★), officers on foot, tasers from 3★; officers can't be shot; caught while stopped = BUSTED ending (soul stays free); break line of sight 18 s per star, safe house and Truth Ave cool you off.
- src/arena-hub.ts: Killa City Arena authoritative co-op server (Howard's server.mjs ported to the DO, /arena/ws): 20 Hz bot AI with LOS + building push-out, capped/rate-limited hits, launcher/frag projectiles, PvP with armor, runner ledger + top-10 leaderboard in DO SQLite (arena_runners, arena_tx audit), crew badges, Howard boss + server-validated Truth Ave extraction (+1500 AFK on the ledger). Client page next.
- Tests: test-truth-ave.mjs 19 (arena hub). Release 46/46 → see run; root 18/18; SaaS 5/5; AXIOM0 44/45 (pre-existing #35); demo SINGS/SILENT.

## 2026-12-19 — Muscle car, aerospace vehicle physics, V8 audio, vehicle FX, in-car radio
- truth-ave-musclecar.js (ProceduralPBRCar spec): lofted clearcoat unibody, fastback glass, carbon aero, quad halos, taillight bar, lathed tires/10-spoke rims/rotors/calipers — shared geometry/materials; parked + stolen cars and KCPD cruisers (black-and-white + lightbar) use it. Glass without a transmission pass (frame rate).
- truth-ave-carphysics.js (AerospaceVehicleCore spec): 240 Hz RK4 6-DOF, quaternions, Pacejka tires, aero. Fixed two spec bugs (undriven fronts locked under throttle; no road reaction on driven wheels): longitudinal slip is solved on the Pacejka curve for the requested force (stable), wheelspin/lock past the peak, friction circle; added gearbox ratio, reverse, 40 m/s city governor, rolling resistance, hardpoints raised so the body sits on its wheels. 0–60 mph ≈ 8 s.
- VehicleFX (VehicleFXSystem spec): blackbody exhaust backfire/blowtorch, thermal brake-rotor glow, rear-tire smoke on real wheelspin/drift; brake lights.
- truth-ave-v8.js (ProceduralV8Audio spec): detuned bank saws + header waveshaper, supercharger whine, exhaust pops on upshift/lift, tire screech; on the game's AudioContext; driving readout MPH/gear/RPM.
- In-car radio (InCarYouTubeRadio spec, without the blocked youtube.com API script): stations from Howard's KC links + MY MP3s + KC BEAT; R power, [ / ] tune with static, M mute while driving; speed-sensitive volume; 3D head unit on the rear deck.
- Tests: test-truth-ave.mjs 19; release/root/SaaS green; AXIOM0 44/45 (pre-existing #35).

## 2026-12-19 — Killa City Arena page + Howard's dark openings
- killa-city.html/.css/.js: playable Arena at /killa-city. Layout matches src/arena-hub.ts ARENA_BLOCKS (test). Title screen with runner badge editor (callsign + IND/18V/PRS/PAS/TRV), shared AfroKoin wallet with Truth Ave. Solo waves (StreetCombat) or co-op online over /arena/ws (server bots as puppets, BOT_HIT, waves, boss, validated extraction, leaderboard). KC street signs, City of Fountains basin (moved to (-16, 34), out of the warehouse), wet glossy asphalt lit by a PMREM city environment, sodium streetlights, the Truth Ave extraction column at (0, -48). 8 elims unlock it; stepping in raises Howard (his own model, mole kept); hold 15 s → 1,500 AFK. Armory (B): Arsenal guns, mags, armor, tacticals, attachments for AFK. Music: M (your MP3s or the KC beat). Portal in the 3D world + casino door.
- Truth Ave openings (truth-ave-openings.js): 1,152 dark Howard openings (12 arrivals × 8 rule lines × 12 threats); a different one every start, never the same twice running. /truth-ave/opening: Ezmerelda asks Ollama (when OLLAMA/OLLAMA_MODEL are set) to pick an index among the approved lines only — no free text, no player data; otherwise the device shuffles. Live worker has no Ollama binding today → shuffle.
- Voice smoothing: waits for system voices (no voice switch on the first word), sentence-by-sentence queue (Chrome cut-offs), lower/slower (pitch 0.8, rate 0.9), prefers neural/natural voices, ducks game audio under Howard.
- Tests: test-truth-ave.mjs 21; release 49/49; root 18/18; SaaS 5/5; AXIOM0 44/45 (pre-existing #35); demo SINGS/SILENT.

## 2026-12-20 — Defect list (P0/P1), controls & accessibility, Truth Ave brand
- P0 fixed: /truth-ave and /killa-city 308 to /casino-floor/*.html (served in place, their relative JS/CSS 404'd → unstyled / never booted). /truthave → brand page.
- YouTube error 153: floor pages now send Referrer-Policy strict-origin-when-cross-origin (site default no-referrer starved the player of its origin); iframes set referrerpolicy; 152/153 fail every source at once; 10 s no-handshake fallback to the local deck.
- Truth Ave AFK: one renderAfk() for every readout (HUD, combat bar, store, Gunsmith, pause, ending), refreshed on every persist.
- Chess/world GPU: nearest 7 point/spot lights only (constant count, no shader recompiles; was 23); chess focus hides the city's small props from 30 m up. Chess view 730 → 394 draw calls, frame 5.5 → 2.9 ms (SwiftShader).
- Arena regression (real loop, aimbot harness): ammo starvation in wave 1 found and fixed (carbine 7 mags, crate guaranteed when low, wave-clear supply drop, auto-switch when dry, recoil recovery). Wave 1 → 2 verified.
- game-input.js (shared): difficulty Recruit/Runner/Killa (bot damage, bot/Howard toughness, payout multiplier), key remapping (capture layer → default codes), Gamepad API (standard mapping + menu navigation), subtitles on/off/size/solid background, mouse/controller sensitivity, invert Y. Wired into Truth Ave and Killa City; touch controls gained reload/gun/more drawer (Truth Ave) and crouch/tacticals/blade/music (Arena).
- Monitor: deploy/smoke.mjs real-browser boot test (short URLs, styles applied, game starts, no page/asset errors) hourly + after deploys.
- Truth Ave brand: /casino-floor/truthave.html standalone page; hallway TRUTH AVE door + 3D WORLDS cards; 3D world portal → brand page.
- Tests: truth-ave 21; release 49; root 18; SaaS 5; AXIOM0 44/45 (pre-existing #35); demo SINGS/SILENT.
- Hallway V2 art direction received (reference only, not for publishing): collections Ruby/Burgundy & gold, Emerald & gold, Sapphire & gold, Onyx & crystal, Emerald-Sapphire aurora, Ivory & gold; plus Howard's critique ZIP (100 presets in hallway-scenes.json). Queued after Phase 1 #1 (solo house AI in all 10 rooms) per Howard, 2026-12-20.

## 2026-12-20 — Phase 1 #1/#2: no sign-in wall, solo vs the labeled AI house in all 10 rooms
- Found: solo vs Ezmerelda's house (HOUSE_SEAT, botAction/housePlay) was already built and tested server-side for all 10 games; the blocker was the sign-in wall (solo button hidden until signed in).
- /casino/guest: one-tap guest seat (random guest-xxxxxxxx, unmatchable password hash like the house seat, 7-day session, 10/min per IP). /casino/claim: a guest picks a name + passphrase and keeps its tables. guest-* names can't be registered.
- /casino/open: tables waiting for a second player, public. Room page: rules & payouts visible before sitting, "Play solo now · vs Ezmerelda (AI)" works signed out (guest made on click), ?play=solo starts directly; lobby lists solo links for all ten games + open tables for guests.
- AI labeling: house seat "Ezmerelda · AI house", "AI dealer · same rules, own cards only", Ezmerelda (AI) in place of "Opponent" at solo tables.
- New table retires your oldest unfinished solo table instead of hitting the 8-table cap (hopping between games).
- Measured: landing → seated vs AI in ~1.4 s (local). Smoke monitor now checks the first minute on live.
- Tests: tables 6 (new guest test) + truth-ave 21; root 19; release 49; SaaS 5; AXIOM0 44/45 (pre-existing #35).

## 2026-12-20 — Phase 1 #3 live lobby counts, #5 Blueback Royale (exact RTP 97.50%)
- /casino/open now returns counts (playing in the last 5 min, waiting, solo, people seated). Hallway doors show "N playing · M waiting · solo now"; hallway headline; lobby solo links; room page line.
- Blueback Royale (mode 'royale', worker slot engine): 3 reels × 64 stops, 1 line, WILD substitutes. WILD 4/500×, SEVEN 5/60×, DIAMOND 7/25×, BAR 10/15×, BELL 14/8×, CHERRY 24/3×. Exact RTP 255,583 / 262,144 = 97.4972% by full enumeration; hit rate 12.33%. Same seed/HMAC/rejection-sampling spin path and receipts as the other modes.
- Settings: royale in DEFAULT_SETTINGS; cabinets whose settings journal never mentioned royale get it once (journaled save); an operator who switches it off keeps it off (test).
- /game-rules is public (rules, paytables, reel strips, exact math, rules hashes). /rtp (alias /trust): public "Every RTP, exactly" page built live from /game-rules + Oracle Classic 93.74%.
- Doors: Blueback Royale first in the hallway arcade; lobby hero "Play Blueback Royale · RTP 97.50%"; "Every RTP, exactly" links. stage.js: royale in the stage switcher; sync no longer throws on options it lacks.
- Tests: root 20 (royale exact math, strips, spin/HTTP loop, settings migration once); release 49; SaaS 5; AXIOM0 44/45 (pre-existing #35).

## 2026-12-20 — Phase 1 #6: server-enforced responsible play; prize-reserve funding per game
- play_guard (per account, server-side): daily net practice-loss cap (default 5,000; 100–50,000; lowering immediate, raising after 24 h cool-off), reality check every 30 min of play (spins refused with 428 until the player reviews the session: POST /reality-check), spin-rate cap 60/min (limits table). GET/POST /limits. Counters reset at midnight UTC.
- Cabinet: "Limits" in the top deck + footer; play-limits dialog shows today's played/returned/net, cap and pending raise; reality-check "Keep playing" / "Take a break".
- Found and fixed: the prize reserve took 91% of every wager (8% operations, 1% progressive) for every game, so any game paying back more than 91% drained it — Classic 777 (92.82% base) slowly, Royale (97.50%) fast; once drained, every machine refuses wagers. OPERATIONAL_RATES per game: classic 6, single 8, five 8, royale 1 — the prize reserve now takes in more than each game pays on average (test). Published on /rtp ("where each credit goes") and in /game-rules.
- Tests: root 21; release 49; SaaS 5; AXIOM0 44/45 (pre-existing #35); demo SINGS/SILENT.

## 2026-12-20 — Hallway V2 (Howard approved the concept art as real backgrounds)
- hall/: Howard Rice Media original AI-generated concept art — flagship hallway (1672×941 webp) + 100 scenes in 10 collections (upscaled 1110 px webp, unsharp), scenes.json (id, name, collection, description, palette). ~11 MB, loaded on demand.
- Corridor rebuilt: full-bleed 16:9 (4:5 on phones) art backdrop with dolly-in on walk (--hall-progress) and look parallax (--look-x/y), cross-fades between scenes, light sheen, chandelier glints, floor glow, vignette; palette-tinted trim per scene.
- Five gilded art-deco portal doors on the walls in perspective, each a window into its own room: TV Lounge (Sapphire salon), Casino Floor (Ruby promenade), TRUTH AVE (Amethyst cathedral vault, end of the hall), ELI Studio (Emerald salon), Blueback Royale (Midnight Royale crown passage). Door under the crosshair glows; E/Enter/click enters it with a swing-into-light transition (reduced-motion: straight through).
- Ambience picker: collection select, ‹ › (also [ ]), "♥ Ez picks" (random, Ezmerelda welcomes you to the room when voice is on); choice saved per device. Duplicate door list removed (arcade remains the room directory).
- Tests: truth-ave 22 (hall assets + doors); root 21; release 50; SaaS 5; AXIOM0 44/45 (pre-existing #35 "Demo pads only", unchanged).

## 2026-12-20 — Spec 10: photorealistic art layer (In Progress → built, pending live deploy)
- Howard: "Go make it all look photorealistic — don't break anything." Additive, fail-safe art layer only: `floor/photo-art.js` + 8 embedded photo modules (`photo-i70-keyart/rig/weigh/chase`, `photo-estate/stallion/clydesdales/horsechase`) wired into i70.html (menu/stop/end), estates.html (menu + photo row), truth-ave.html (intro). Images hidden until loaded; `?photo=off` kill switch; no game logic/state/records touched. All 9 files added to deploy/build-casino.mjs floorFiles allowlist. New floor test covers loader fail-safety, page references, WebP decode, and the build allowlist. Live deploy remains a separate approved release step.
- Spec 10 follow-on (2026-12-20, Howard: "put it in the game, make it look real"): photoreal boards now IN the 3D worlds — 5 roadside photo boards in i70.js at real miles via the existing boards[] visibility, stable-front + gate photo panels in estate-world.js for every estate. Fail-safe/dynamic-import, ?photo=off. Tests: axiom0-casino 46/47 (pre-existing "Demo pads only" the only fail), test-truth-ave 37/37, demo SINGS/SILENT, build:casino carries it.
- Sunken Town 3D mode (2026-12-20, Howard's design): real first-person Three.js swim in sunken-town-3d.js — descent line, town at 390 ft, 8 ciphers in the water, spare tank; dry-cave phase past the waterline with 3 chasing/biting monsters (scream via speech + log), Oovermob leg-bite with 20 s regrow at half speed, crouch squeeze, mud current in the tunnel, Golden Sauce as the required way home. Tests 49/50 (pre-existing "Demo pads only" the only fail), build carries it.

## 2026-12-21 — Phone screens: only the controller stays (phone-hud.js / phone-hud.css)
- Howard: "everything needs to move except the controller and any other screens can be pulled up when needed." On phones (touch, short side 600 px or less) all 13 3D games and the Oracle City move every read-out into one drawer behind a menu button; one screen at a time, stays up until put away; messages share one strip at the top. Computers, tablets and consoles unchanged. New HUD pieces: add them to SCREENS in phone-hud.js.
- Music: YouTube players may only play while visible, so on phones a song plays while the MUSIC screen is up and pauses when it is put away.
- Show-Me Bullet: questionFor went negative for about half of all quiz slots and threw; fixed with an unsigned shift.
## 2026-12-21 — London: the Nine Nightmares, the wolf form, the overseas mix
- Howard: adapt his nine-stage script, keep the story already in the game, fold the new one in; then his four KC Lycan prototypes; then one music mix for London and every overseas game. Full story: `docs/werewolf-in-london-story.md`.
- The nine London stages, their order, tasks, rewards and lessons are unchanged. One optional nightmare sits on the way to each stage (violet light + map dot). Rules `london-nightmare-core.js` (runs in Node), drawing and HUD `london-nightmare.js`. Loaded only when `CITY.werewolf`.
- Wolf form from the prototypes: Lunar Rage bar, F to turn, claws, G to howl, half damage. In London the decoy moved from F to comma. Prototype physics not ported: the live core (Q64.64, 240 Hz, hash-chained) already covers it, and prototypes 2 and 3 can't jump (thrust lasts one frame, about 3 mm).
- From the Hyper-GNC prototype: lions, ravens and the Beast lead a running player (35% intercept); creatures get up to 15% quicker as nightmares are survived.
- Wolf numbers now follow Howard's Unified Master (howl 16 m, claws 65, reach 5.2 m, claw kills heal 12). Its Web Worker physics and red fog not ported.
- Howard's GNC module set and rocket engine ("fold these in to make the game better, if it doesn't make things better reject"). Kept: APN intercept guidance flies the ravens (`gnc-apn-guidance.js`; hits on a jogging player 26% → 82%, late sidestep 30% → 27%); a rumble that swells as the leviathan closes. Rejected: TMR registers and the RK4 core (the live core covers it, and the pasted file is cut off mid-class), the black box (the core already hash-chains every tick), `nasa-gnc-modules.js` (complete and working, but the same integrator, registers and recorder the core already has, with no walls, wall-run or grapple), the booster sim (a different game; the pasted copy is broken).
- `run-record.js` (Howard: "make those updates across all games"): counted cut time, full-precision state hash and SHA-256 seals in Show Me Bullet, Start Yo Diesel, Estates, Heist, I-70, Ozark Deep, Sky Run, Paseo, Prospect, River Run (both), She Devil, Killa City, Sunken Town and the 3D world. ◆ tag on the left edge opens the record. Table games, slots and chess are untouched: they are not frame simulations and bets already have their own receipts.
- Werewolf fairness: nightmare rules run at a fixed 60 steps a second on every device. The other games still simulate with the frame's own time step (cut at 0.05 s); not converted.
- Movement record (all Truth Ave cities, shared engine): steps cut from long frames are counted (HUD SKIPPED, final receipt); the per-tick chain hash covers all 128 bits of position and velocity on x/y/z plus stamina, tether, adrenaline, health; `truth-ave-seal.js` chains a SHA-256 seal over every tick once a second into the final receipt. Limits: runs on the player's device, so it shows a record was not altered later, not that nobody cheated; time spent driving is not in the seal, because the walking core does not tick in a car.
- From the Hyper-Shell prototype: nightmare shaders compile before play, and the new HUD bars use transforms.
- `bb-music.js` OVERSEAS: ten artists, one song each in turn; places `ldn`, `dxb`, `tour`, `overseas`. Fixed: `makeCity` dropped a city's own `radio`, which would have left London on the KC list.
- Named changes from the script, to stay clear of other people's marks: "Mind-Flayer" → Mind-Eater, the Chiefs collar → a red and gold collar, "Slaughterhouse-Five Blood Moon" → The Beast in the Diner; R'lyehian → "a drowned language".
- Not built, named plainly: wall-running buses, running on the dome walls, chandelier swings, a flying duel (scenes are played on the ground); riding the horse; real models for the creatures. Checked on the offline block city; live OSM and real YouTube playback not testable from the sandbox.

## 2026-12-21 — London game renamed "Kansas City Werewolf in London"
- Front page (`public/index.html`): the Howard Rice Universe invitation sits under the hero, each world linked to its door.
- Howard's name for the London game; replaces "The Kansas City Werewolf: London" / "The London Howl" on the start screen, tab title, clips, werewolf hub card and lobby tile. The series card stays "The Kansas City Werewolf". The gate Truth Ave calls Truth Ave is "the Fold" in London. Links unchanged.

## 2026-12-21 — The Kansas City Werewolf: London (Truth Ave engine, new city `ldn`) + Werewolf hub card
- Howard: "Start in London and put all the werewolf games on one card." London is a Truth Ave city profile (`truth-ave-city.js` → `ldn`, title THE KANSAS CITY WEREWOLF: LONDON, game "The London Howl"): Charing Cross anchor, Westminster to the Tower, 10 straight-line approximations of real streets, OSM buildings in bbox 51.4985,-0.1300 → 51.5145,-0.0725 when online.
- Nine stages with London names on the same nine task mechanics: Covent Garden safe house, steal a guard's horse at Horse Guards, London Eye, Somerset House fountains, Bush House, Beefeaters at the Tower, hold Tower Bridge, the fold on Parliament Street, ring Big Ben at Elizabeth Tower. Werewolf story, voice lines and taunts; a true London fact at every stage (story.beats).
- `london-landmarks.js`: the Thames (centreline polyline, water + short colliders with gaps at seven bridges, street-level decks), Tower Bridge (piers either side of the road), Palace of Westminster + Elizabeth Tower clock faces + Victoria Tower, London Eye (turning ~30 min/rev), Nelson's Column + fountains, Tower of London + walking Yeoman Warders, Horse Guards mounted sentries, St Paul's, the Shard, the Globe, phone/post boxes, three parody food stops.
- Traffic keeps left (`CITY.leftHand` flips lane offsets; London bus lanes swapped). Met Police. Word swaps protect "Kansas City" and "Truth Ave" with non-breaking spaces.
- Routing: /london, /ldn → truth-ave.html?city=ldn; /werewolf → werewolf.html (hub card: London live; Dubai and World Tour marked "in the workshop", no dead links). Lobby tile "The Kansas City Werewolf". Multiplayer hub: 'ldn' added to TRUTH_CITIES so London players never share KC's coordinate space.
- Not yet built (named plainly): riding the stolen horse, the paraglider, trucks as drivable vehicles, Beefeaters that react to the player, a real bell-ringing climb; Dubai; World Tour. In the offline sandbox OSM was unreachable, so London was checked on the generated block fallback; live OSM is untested from here.
- Tests: truth-ave 57 (new London test); root 29; release 85; SaaS 5.

## December 21, 2026 — casino regression audit

Local verification complete. Pitty Pat uses the existing fewest-cards fallback when neither stock nor recycle can match either hand. The phone walkthrough has Close help and Close decks controls that return to the drawer. The floor test now checks the current demo disclosure, mixer and bundled Three.js. See deploy/FULL-RELEASE.md and deploy/SOUND-ISSUES.md for reproduction and limits.

The nested casino suite passed 51/51. The local demo witnessed five settlements and rejected a modified export. The root suite passed 31/31 plus 22 mock adapter checks, release 98/98 and SaaS 5/5. The build and Chromium signal check passed on the repair candidate. Physical phone playback remains unverified.
- 2026-12-21 (dominoes · All Fives): new pure engine `floor/dominoes-allfives.js` (4-way spinner, fives scoring, 90° arm folding, honest house AI that sees only its hand, the table and the player's passes; sampled guesses, not a hidden-hand read) plus a mode switch in the dominoes room (Classic block unchanged). Play credits only. 10 engine tests + 200 simulated matches in `test-dominoes-allfives.mjs`.

## December 21, 2026 — London crossings and KC Truth Ave

London • In disposable offline Chromium, 73 Waterloo and 12 Blackfriars deck samples hit river walls or buildings. Reserve both landings and subtract the modeled deck from the river boxes. HUD and minimap now include those decks. Desktop and touch emulation agreed on zero blocked points out of 987 across seven rendered centerlines. Two-second simulations advanced 15.23 m on foot and 6.80 m by car at each former obstruction. These are simplified bridges. On separate OpenStreetMap ways, 332 of 1,817 sampled positions still collided. Only 7 of 24 targeted street labels matched exactly. Tower Bridge and its approaches still need coordinated realignment.

The London road filter matched substrings. Replay of the clipped 2026-12-19 London extract now admits Duncannon Street, London Bridge Street, Whitehall Place and Whitehall Court. Keep Strand Underpass separate pending support for vertical levels. Map data © OpenStreetMap contributors, https://www.openstreetmap.org/copyright via https://download.bbbike.org/osm/bbbike/London/London.osm.pbf .

KC • The old six lines misplaced Independence and The Paseo by about 659 m and 18th and Vine by about 689 m. Use 89 local names from US Census TIGER/Line 2025 Jackson County roads, clipped to the existing OSM box. Source, file hash and LINEARIDs are in kc-centerlines.js. Preserve the city origin and use the same geometry for pavement, minimap, game lanes and street lookup. Show the nearest shared vertex on the current street within 180 m. Keep fictional Fold and home clear of streets. Move Prospect Sprint's unsupported 15th Street checkpoint to the mapped 16th Street junction. Clock, rewards and progress keys are unchanged. The KC intro, HUD, streetscape and mobile controls follow the local map.

Local checks • 89/89 representative KC labels matched. Desktop and emulated mobile walked, drove, turned and displayed the correct three sampled intersections. Coordinate round trips passed across 1,191 reference points. Only KC has this offline centerline layer. No device location, production gameplay, live map availability, surveyed lane accuracy or full-route certification is implied.

Release checks • 54 root, 22 mock adapter, 51 nested, 103 release and 5 SaaS checks passed. Local demo witnessed five settlements and rejected the altered export. The casino build and Chromium audio signals passed. Physical sound remains untested.

## December 21, 2026 — London street fallback and route inventory (tested locally)

Three London streets now load locally from nine OSM ways. Before the fix, generated buildings obstructed 172/320 samples. Desktop and touch simulation now show 0/320 blocked and 319 exact names with one shared junction. The regression test covers cross-street precedence, road clearance and no duplicate paving. See docs/street-atlas for source dates, limits and 135 newly identified names.

Passed 59 root tests plus 22 mock adapter checks, 51 nested, 104 release, 5 SaaS, the casino build and local Chromium signal checks. The demo witnessed five settlements and rejected a modified export. No physical sound, lane accuracy or end-to-end street certification is claimed.

## December 21, 2026 — street atlas v4 (tested locally)

Inventory: 1,453 unique named street identities, 127 new public London walking/access street references, 547 short of 2,000. All previous records remain, five Missouri aliases are verified coincident, and source IDs/coordinates remain in docs/street-atlas. The 127 new names are identification only, not new rendered roads.

London: 42 earlier identified streets now use 64 surface ways (245 source segments); 45 London names and 134 combined offline sourced names. The retained batch had 367/1,225 obstructed and 0/1,225 exact street labels before; after, desktop and touch Chromium agree on all 1,225 names, GPS conversion, and zero collisions. Three shared-vertex nearest-street HUDs passed; simulated Doon Street movement advanced 15.226 m walking and 6.806 m driving. Queenhithe failed two positions and was not bundled. Real bridge alignment, exact widths, lane permissions and full-route navigation remain unverified.

Release gates: 59 root, 22 mock adapter, 51 nested, 106 release, 5 SaaS tests, 5 witnessed demo settlements and modified export SILENT; casino build, local audio signals and the new London browser probe passed. Physical speaker playback is not proven. All tests used disposable data.

## December 21, 2026 — Oriole Classic result replay (tested locally)

Sound and Voice replayed the preceding result after a refused claim and after a new session. Clear the saved line before commit and on session replacement. The local loopback regression now requires fresh settled narration and no stale clip access on either path. See deploy/SOUND-ISSUES.md.

Passed 59 root tests, 22 mock adapter checks, 51 nested tests, 106 release tests and 5 SaaS tests. The demo witnessed five settlements and rejected the altered export. The casino build and local Chromium audio checks passed, including all 16 ELI pads. Device playback and external streams remain unverified.
- 2026-12-21 (THE LAST EXIT · I-70 UNDEAD): new standalone nine-mission game (`/last-exit`). Pure rules/story in `floor/gate70-core.js` (stakes, horn, holy slick, nitro, conscience meter for civilians, escort/hold/boss goals, seeded rng); three.js drive in `floor/gate70.js`. Play credits only; original characters (Dracula is public domain); writer influences credited as mood only, no copied text. Tests: `test-gate70.mjs` (13 incl. all-mission fuzz and a winnable-mission-1 driver).

- THE LAST EXIT: Europe edition (London to Brasov, `?route=eu`) and the real-highway drives between every stop with highlight signs, live distance and heading from WGS-84 coordinates (`gps-mapper.js`). Play credits only; European stops assumed, route data is one table in `gate70-core.js`.
- THE LAST EXIT: Britain edition (`?route=uk`): London and its orbit, Canterbury to Coventry, real roads (M25, M2, M23, A27, A36, M4, M40), Reading/Greenwich/Croydon as roadside highlights.

## 2026-12-21 — cross-city street atlas v5 (local verification complete)
- London-first offline source geometry and regression probes, then Missouri city profiles. No changes to settlement, player data, or map boundaries.

- Preserved the latest graphics main build and KC source map. London 70, STL 48, Columbia 74, Jefferson City 57 newly bundled named source streets, 249 total. KC 89 source reference names rechecked, all correct and clear. Existing 45 London names remain; old v4 centerline/junction regression passed.
- v5 catalog retains 1,453 names; 1,451 conservatively distinct after holding two coincident name records. 383 source-mapped streets, 549 short of 2,000. Per-street evidence and source IDs: docs/street-atlas/v5-samples.csv.
- Desktop and touch Chromium each: 11,215/11,215 newly mapped centerline samples labeled correctly, zero blocked (baseline 2,423 blocked); walking/vehicle probes in four cities, GPS round-trip and HUD samples passed. Shared-vertex cross and duplicate streaming tests passed. No changes to lanes, bridge levels, or mission structures; actual surveyed offsets and physical devices remain unverified.
- Last Exit's 24 schematic route legs now explicitly describe estimated destination bearings, not road-based positions or vehicle heading. Removed unused device GPS watcher. All 24 leg readout regression checks pass; routes, story, and approximate distances retained.
- Sequential gates passed: root 76, mock transport adapter 22, nested 51, demo (five witnessed settlements and altered export rejected), release 108, SaaS 5, casino build, audio browser signal. No real-money or physical-device action.
- Concurrent Prospect release was preserved by rebasing onto 501139d30fbf0347837600c78738e42397c8935e; two shared build/test files merged minimally. Rebased release suite 109 passed. Browser-tested source and emitted gameplay assets remained byte-identical.
- THE LAST EXIT: 14 side quests (7 sins, 7 virtues, one per UK city), Howard's Nine Houses on 27th Street with original synthesised beats (or the player's own track), rivers and hills, farm scenery at the houses, and THE HANGAR free flight on the estates flight core. No third-party music is shipped.

## 2026-12-21 — QUEUE (open, not started; Howard said stay open for now)
- The Last Exit: real elevation on the road (hills are recycled scenery today, not real terrain).
- The Last Exit: live-GPS tracking (removed in favour of the schematic readout; revisit only with an honest, opt-in design).
- The Last Exit: engine "action" ideas, jumps and new enemy types.
- "Adventure": the 14 side quests and the nine houses stand in for it; nothing extra is planned.
- Underground (Kansas City Truth Ave): core + tests written locally (underground-core.js, test-underground.mjs, 6 pass); page, 3D expedition, Burning Spear door, YouTube soundtrack still in progress.
- Underground: roster, Court (judge Howard, 7 court staff, jury of 12) and five Execution Rooms (guillotine, gallows hall, ice chamber, the plunge, ledger pit) are in underground-core.js with tests; the guillotine prop is underground-guillotine.js (stylised, mannequin on screen). Page and room scenes still to build.
- 2026-12-22: Underground rules shipped (underground-core.js, 20 tests): world, council, court, roster, six execution rooms, 11 cave hazards, spy gadgets. Prop modules added as files (guillotine, bull, pit, snare, lasers, gadgets, ice, cave, bats, crawl, flood, eels) plus the orbit bay stage. Playable prototype at /cave-kit (rappel, forced crawl, flooded pocket). The /underground page, Burning Spear door and YouTube soundtrack are still to build.

- 2026-12-22 (late): cave-world (/cave-world, 900 m cathedral cave, flowing river shader), prison-sim (/prison-sim), prison-werewolf (/prison-werewolf: wolf form, Lunar Rage, bar-smash, riot AI + Afro Drac mist dash / hypnosis gaze / cape glide), car-gadgets.js (guns, oil, slashers, cloak — module only, not yet mounted on a Truth Ave car), underground-dungeon-props.js (rack, maiden cabinet, gibbet cage, pillory — empty props, module only). Visual tuning of cave-world cathedrals still open.

## 2026-12-22 — street atlas v6 (local verification complete)
- Gate: source points inside existing city bounds, offline HUD/collision and prior regression coverage, sequential release suite.
- London-first: 8 additional municipally corroborated street identities, 109 bounded surface streets plus 5 crossing/approach labels; 59 STL, 51 Columbia and 33 Jefferson City additional mapped names. 1,459 distinct identities (two holds), 640 source-mapped; gap 541.
- Waterloo and Southwark replace axis-aligned decks with mapped source way lines and narrow river clearance. Other bridges and river outline remain approximate; no map expansion or lane-rule certification.
- Local full centerline, coordinate and HUD regression (desktop and touch) 27,224 points per mode, zero incorrect labels or obstructions; prior v5 evidence remains. 14,535 retained new sample positions, previously 2,011 obstructed. Exact device and independent field-survey validation open.
- Rebased onto 61b64eb59f406381dde3f687b7d89cff28625e8e, preserving the cave/prison release. Gates passed: 99 root, 22 mock adapter, 51 nested, 110 release, 5 SaaS, demo, build, browser audio (signal only).
- Original 1,817 OSM bridge points repeated in both Chromium modes: prior 332 blocked, now 23, all Tower Bridge. Waterloo (219) and Southwark (90) prior obstructions cleared. Source evidence in docs/street-atlas/v6-bridge-points.csv; remaining bridge levels and full navigation unverified.
- 2026-12-22 (00:30): THE LONG SWIM (/crossing, /long-swim): 33.8 km Channel swim, sharks/gators/jellyfish/boats, SS Blueback (300 cabins, 600 people with schedules, 3 theaters, comedy club, gym 135→500 lb challenge, buffet, Howard's suite). Screens default-queue real YouTube links found by search (player loops the queue; user can add more). /courtroom (dialogue + objection FSM), /dungeon (dungeon chamber kit). Burning Spear motorcycle club & daiquiri bar + tunnel door + neighbours (My Gifted Hands Catering, Built By Rice, Blueback Radio) added to the marquee block of EVERY city in truth-ave-atlas.js; tunnel door E-key goes to /cave-kit until the /underground hub exists. OPEN: /underground hub; mount car-gadgets.js on a Truth Ave car; confirm each default video allows embedding.

## 2026-12-22 — street atlas v7 (local verification complete)
- Recovered complete dated Geofabrik Missouri OSM extract, clipped all four Missouri boxes and corroborated five additional named street identities. 1,464 distinct identities, 643 locally source-mapped, 536 short of 2,000; two identity holds retained. Exact provenance and all five current city CSVs in docs/street-atlas.
- London first: 40 clipped ways / 545 newly sampled centerline positions on Tower Bridge, Tower Bridge Approach and Tower Bridge Road; replaced schematic crossing, aligned tower openings and cleared fictional relay spire from roadway without moving its mission waypoint. Flat width/elevation approximations and covered/grade-separated sections remain unverified.
- Issue #44: cleared Burning Spear row from source centerlines, keeping all six buildings, neon pylon, signs and tunnel interaction from intervening 14ad82084f4052cd7d18f30c7742b2b0f6674a11. Full footprint and entry checks in all five cities, desktop and touch; London tunnel prompt verified in both modes.
- Full 27,769 source/reference samples per desktop and touch mode: zero wrong street labels or blocked points, coordinate round trip below 1e-9 degrees; 1,817 bridge checkpoints, zero obstruction (v6: 23; earlier: 332). Actual simulated walking/driving checked on source road and three crossings.
- Gates passed sequentially: 106 root, 22 mock adapter, 51 nested, 110 release, 5 SaaS, disposable demo, casino build, browser audio (signal only), offline map regression. No real transactions/player data, boundary expansion or device GPS. Full routing, physical-device and independent surveyed-offset checks still open.

- **Underground hub (`/underground`, also `/under`, `/underworld`)** — Done: the Burning Spear (motorcycle club & daiquiri bar) as a 3D room with named patrons and staff moved by the world clock (talk to them, scripted, no LLM), doors to /courtroom, /dungeon, /prison-sim, /prison-werewolf, /cave-world, /cave-kit, /crossing, /estates, and panels for the Council, the jail/prison roster, nightlife, the depth levels and the Manor. Every city's marquee block now has a rock cave mouth; E enters it. Not done: walkable casinos, residents in city buildings.

## 2026-12-22 — street atlas v8 (local verification complete)
- Seven new independently corroborated London street names and 25 previously identified names newly mapped to bounded local source geometry; 1,471 distinct identities, 668 source-mapped, 529 short of 2,000. 490 new bridge/approach source midpoints compared to independent OS Open Roads October 2026 (median 2.4 m, maximum 14.035 m map-to-map separation). Detailed provenance in docs/street-atlas.
- Replaced three schematic London road bridges/approaches with source polylines while preserving mission-reference arterials, merged exact shared-name-change junctions and filtered live flat-road import of restricted or grade-separated ways; 14 additional London surface streets and two St. Louis names. Short Street withheld: four existing mission obstructions. Underground hub/cave mouth from 9d3d52da64bd preserved; not a street footprint.
- Rebased gates: 106 root, 22 mock Peer Pay, 51 nested, 112 release, 5 SaaS, demo, build, browser audio signal; 30,904 local centerline/reference positions in each desktop/touch mode, correct labels and no obstruction, 1,817 original crossing samples clear. No device GPS, real transactions or live gameplay; road elevations/permissions, field survey and whole-street routing not verified.
## 2026-12-22 — QUEUE (open, not started; Howard asked for these in the queue)
- **Underground/prison wiring:** hub Roster as a live view of the cells (not a text list); a courtroom sentence sends the person to a numbered cell in /prison-sim; walkable execution rooms (rules exist in underground-core.js `ExecutionRooms`, no rooms yet); phone and touch testing of /prison-sim and /prison-werewolf.
- **Living cities:** every apartment filled with a family (tenants, children, pets), and people on the streets in real life, 24/7, in all five cities.
- **Casinos:** every casino a building you walk into, playing every Blueback game.
- **Spear at the corner (KC):** move the Burning Spear, cave mouth and neon business row onto 18th & Vine beside the American Jazz Museum (museum is about 85 m away now because the street-clearing rule shifts the row; the task-5 marker also sits about 120 m west of the museum). Needs an override of that rule for Kansas City.
- **Order Howard was offered:** living cities, walkable casinos, Spear at the corner, prison wiring. All four queued, none started.

## 2026-12-22 — street atlas v9 and visible street-name assets (local validation)
- Howard reported outdated street names. Source road geometry already powered HUD/minimap but lacked visible signs on most streets. A nearby bounded sprite/texture pool now places street-name plaques over source centerlines in every city; exact active HUD names are checked at each placement. Remaining schematic profile signs explicitly say APPROX. Same simulation location powers the HUD and copilot.
- Seven safely isolated profile road groups replaced with 86 clipped OSM ways for 11 existing street identities: Great Tower Street/Tower Hill in London; N Jefferson and Chouteau in STL; E/W Ash and N/S 9th in Columbia; Broadway and E/W Capitol in Jefferson City. KC's previous 89 source streets retained. Mission and bus corridors with hard-coded routes, grade-separated sections, and Market Street's courthouse collider held.
- 1,471 distinct identities; 679 locally source-mapped; 529 short of 2,000. All 33,419 sampled points per desktop and touch local mode correct and clear, and the previous 1,817 London crossing points remain clear. All 679 locally mapped names have at least one valid sign candidate; 3D street signs were visually inspected in desktop/touch London and desktop Missouri city builds; exact source texture positions tested in every city and both modes.
- Reviewed new Cave World, the Underground hub, courtroom/dungeon/prison, Long Swim and other current game routes; 24 read-only route GETs returned 200. No added public street footprint in new interior, cave or marine spaces. Preserve the newly queued Spear relocation and other open work; no change to those tasks.
- No player physical GPS, production gameplay, real-money changes, or certification of widths, elevations, complete routes, traffic or actual municipal sign designs.
- Gates passed: 106 root + 22 mock peer adapter checks, 51 nested, disposable five-settlement demo, 113 release, 5 SaaS, full casino build, browser audio signals only. No actual playback claim.
## 2026-12-22 — queue items started (tested locally)
- **Done:** Spear row anchored to the American Jazz Museum in Kansas City (about 62 m away, limited by the street-clearing rule); GPS now shows N/S and E/W correctly and the street line names the place (Burning Spear, American Jazz Museum) when you stand in the district; every city's Blueback Casino shop has a door (E) into the casino floor with every game; living cities: `city-life-core.js` (600 households per city with adults, grandparents, children and pets; schedules; never-empty street cast; late-night lights) and `city-life.js` (walkers, kids and leashed pets on the real road segments, readout in the HUD), `test-citylife.mjs` 4 tests; prison wiring: `underground-store.js` shared store, courtroom sentencing panel sends a person to a numbered jail or prison cell, `/prison-sim` names its prisoners and lists the roster, the hub Roster is a live 24 + 40 cell grid.
- **Still open:** walkable execution rooms (rules only); phone and touch testing of the prison, dungeon and hub; apartment windows are not drawn per household (the households are data plus street life, with the lit count in the HUD); the casino floor has no door back to the street.

## 2026-12-22 — street atlas v10 (verified release candidate)
- London-first evidence review established eight additional distinct names inside the unchanged playable boundary: Royal Oak Yard, Woolyard, King's Head Yard, Amen Court, Dunster Court, Savoy Row, Hungerford Lane and Treasury Passage. Total: 1,479 counted identities; 521 remain to 2,000.
- Seven OS Restricted Local Access Road records remain identity-only. Savoy Row alone is an OS Local Road and received one bounded source-line asset. No access, lane or turn permission was inferred.
- Desktop and touch each passed 33,429 exact source/reference labels with zero obstructions; 1,817 retained London crossing points remained clear. Simulated walking/driving preserved six bridge names and the Missouri probes. All 680 locally mapped identities retain a valid source street-sign candidate.
- Preserved courtroom release `ac7f2deefe26c661c6c62ce9fdb1645e76dfdd4e`. Gates passed: root 110 plus 22 mock adapter, nested 51, five-settlement/tamper-refusal demo, release 113, SaaS 5, full build and browser audio signals only. No player GPS, production gameplay, transaction or physical playback claim.

## 2026-12-22 — Prison Simulator visual and input pass (verified candidate)
- Spec 10 follow-on, presentation only: preserve all six cells, original AI, bounds, schedule, lock rules, roster and shared state. Gate: paired desktop/phone visual and gameplay-input evidence, nested/root/release builds and tests, same-parent safe deployment only.
- Candidate ready: original masonry/metal/fabric data, cutaway fixtures and bunks, jointed character gait and crouch, phone controls, isolated input clearing. 2 × 4 paired software-render profiles + explicit high and normal-motion desktop passed; default actual median cadence lower, fixed-size compact/landscape cost and boot increases recorded, no physical 60 FPS/AAA claim. Full build; 110 root + 22 mock Peer Pay + 113 release + 5 SaaS + 51 nested checks passed, five-settlement/tamper demo SINGS/SILENT. See docs/graphics-quality-baseline.md and docs/graphics-evidence/2026-12-22-prison-sim/. Release subject to expected-parent check and existing approved workflow.

## 2026-12-22 — street atlas v11 (verified release candidate)
- London-first OS TQ RoadLink review added four deduplicated identities: Abingdon Street, Gatehouse Square, King James Court and Whitehall Gardens. St Mary Axe and White's Grounds were aliases of existing inventory records and were not double-counted. Total: 1,483 counted identities; 517 remain to 2,000.
- Added bounded local geometry for Abingdon Street and the previously identified White's Grounds. Corrected visible/HUD names to St Mary Axe, White's Grounds, Dibdin Row and King's Bench Street with former spellings retained as aliases. Restricted Gatehouse Square, private King James Court and park-space Whitehall Gardens remain identification-only and unrouted.
- Desktop and touch each passed 33,554 exact source/reference samples with zero obstructions and sub-1e-9-degree coordinate round trip. The 250 changed-name/new-geometry samples were all exact and clear; 1,817 London crossing checkpoints and all walking/driving probes passed. No device GPS, field survey, production gameplay or routing certification.
- Rebased onto Prison Simulator release `1d252082eaa45d18a0423566736ab62466e6b297`; no overlapping files. Gates passed: root 110 plus 22 mock Peer Pay, nested 51, five-settlement/tamper-refusal demo, release 113, SaaS 5, full build, browser audio signal and desktop/touch map regression. Physical playback was not tested. Guarded deployment still pending.

## 2026-12-22 — Kansas City in 3D, the Causeway, the Howard Mall, two queued games
- `/kc-3d`: real streets (Census), building outlines (FEMA/ORNL) and addresses (DOT NAD) for the whole city; Map, Fly (Apex 300 ducted craft) and Walk; people on the sidewalks (`kc-people.js`, scenery only). Truth Ave rides to any address through the same squares. Estates and Sky Run fly over the same buildings.
- Space-program garage (`aero-models.js`, `aero-vehicles.js`) in Truth Ave, I-70, Paseo, She Devil, Prospect, Estates and Show-Me Bullet; the model follows you between games.
- One employee: `howard-shift.js`. Howard works every store (Truth Ave), table (casino hall), toll booth (Causeway) and register (mall), one place at a time, never seen moving.
- `/causeway` joins every game from one list (`universe.js`); the lobby and hallway carry the same doors, and `test-universe.mjs` fails if a game loses its door.
- Queue: Drag Howard Against the World (`/drag`) and Gulf Fleet (`/fleet`, the cruise-ship battle) are built. Drag racing is live online (`/drag/ws`, `src/drag-hub.ts`: presses only, the server replays and decides; `node --test test-drag-live.mjs`, `deploy/test-drag-live-visual.mjs`). STILL OPEN: live online fleet (today: same screen), walkable execution rooms, a family in every apartment window, every casino as a walk-in building.
- I-70: buildings that stood on the realigned roadway in the cities are moved or left out.
- Gates: root, release, SaaS, nested, demo, build; browser checks `deploy/test-kc-map-visual.mjs`, `deploy/test-aero-visual.mjs` (also `ROOMS=1`). Frame rate on real phones not measured.
- 2026-12-22 — Howard directed: clean I-70 before it goes public. Done: replaced real company names generated into the I-70 photo art (Prime Inc. ×3 trailers, Schneider, ODFL, Buc-ee's, Casey's, Love's) with Truth Logistics, Blueback Freight, a Truth Ave billboard and generic FUEL / TRUCK STOP signs; door rods and panel seams kept. Updated photo-i70-keyart/weigh/chase.js, the matching truth-and-i70 embedded assets and ASSET_MANIFEST hashes (embedded hashes verified; the full-size .webp files were already not in the repo). The Truth Logistics rig image had no real names. No game code named real carriers.
- 2026-12-22 — Howard directed: PlayFab (Microsoft Azure) for player accounts, cloud saves, leaderboards and analytics. Done: floor/bb-playfab.js (Client REST API, no SDK; silent account per device; 16-character player code restores a save on another device; newer-of-local-and-cloud wins by `_at`; stats, leaderboards, display name, events). Wired into Truth Ave and every city edition built on it (KC, STL, COMO, JC, London): save sync, `best_time_<city>` stat (ms; set aggregation to Min in PlayFab), `run_won` event. Policies list Microsoft Azure PlayFab and a Cloud save line for city games. Off until Howard sets the Title ID in bb-playfab.js; no secret key in the browser. Tests: test-playfab.mjs 2/2; test-truth-ave 86/87 (the one failure is the existing London 3D model payloads not present in the repo); SaaS 5/5. Not built: a player-code screen in the UI, leaderboard display, PlayFab for the other games.
- 2026-12-22 — Howard directed: Dubai and the World Tour up and running today (overriding the London-first roadmap rule). Done: floor/werewolf-tour.js adds four werewolf cities on the Truth Ave engine, each with nine stages, nine nightmares told for that city (same rules and rewards as London's, merged by id via cityNightmares), true facts, food stops, taunts and story: Dubai (/dubai, Opera to the Burj Khalifa spire), Cape Town (/cape-town, Bo-Kaap to the Noon Gun, keeps left), Tokyo (/tokyo, Shibuya to the great torii at Meiji Jingu, keeps left), Anchorage (/anchorage, Ship Creek to the northern lights). werewolf.html: Dubai and World Tour cards now PLAY NOW · EARLY ACCESS. Routes, privacy policies, build list, roadmap updated; the Missouri hero photo is hidden for these cities. Tests: test-werewolf-tour.mjs 5/5; test-truth-ave 87/87 (London-only werewolf assertion updated to London + tour); SaaS 5/5; all four cities plus London and KC load and run in Chrome with no page errors. Not built: city key art, city-specific finales (stage 9 is a standard hold-E stage), street talk, bundled local streets, recorded playthroughs.

## 2026-12-22 — Kansas City in 3D gets stronger (kit ideas folded in)
- A house at every real address that has no building outline (no overlaps, shrinks to fit).
- Shirtwaist houses (lower half brick or stone) on a limestone foundation band.
- Street trees and streetlamps placed along the real streets, kept out of corners and buildings; lamps glow at night.
- Kansas City Dash: 12 made-up neighbours who work, eat and sleep on a clock, place delivery orders from storefronts of Howard's businesses on real commercial buildings, can be hired to drive, and save to the browser. Play credits only.
- Typed chat goes to /api/street-talk (scene "dash"); when the model is unreachable the line is labelled "(scripted)", never shown as live.
- Not yet: street traffic and headlights, visible fleet vans, walk-in store, synthesized audio.
- Traffic on the real streets (kc-traffic.js): cars follow the TIGER street lines in the right-hand lane, turn where streets cross, keep a gap, stop for you, headlights and tail lights after dark; hired Dash drivers out on a route show as white vans.
- The 50,000 (kc-souls.js, kc-souls-view.js): made-up residents, each with a lasting soul worked out from their number (name, age, temperament, values, life story, voice, ties to household, sibling, friends, coworkers and a rival). They live 160 to a map square in a spiral out from 27th & Prospect, dealt over each square's real houses; homes shown by block only. Drawn on porches or walking their block by the hour; click to open their soul, type to them (/api/street-talk scene "soul", scripted lines labelled), hear them via the browser's speech voice. Howard, the Oracle, made the city: every soul has a stance toward him; the Oracle panel finds anyone, goes to their block, blesses them, and lets Howard speak as the Oracle. Memories with you are kept in this browser only (300 people, 8 each). Not real people, not conscious.
- Not folded in, on purpose: kits that send real emails/SMS/calls or webhooks from NPCs, write to Bluetooth hardware from the game, or mint vouchers redeemable for real food/prizes. Those reach real people and real money and need Howard's decision plus a server-side design.

## 2026-12-22 — Traffic lights, buses, and Drive mode in Kansas City 3D
- Traffic lights at every corner where a main street meets another street, on a 30-second cycle with an all-red gap; cars stop on red and queue behind one another.
- Three city buses run the main streets only, pausing at a stop every few blocks.
- Drive mode: pick a garage car (Apex GT, Vanta R, Crown Executive, Prospect Hauler; names are made up), W/S gas and brake, A/D steer, chase camera, stops at walls and behind traffic. Works on desktop and phone.
- From the monolith/transit kits, folded in: signals, buses, drivable cars. Not yet: the WGS-84 globe, GeoJSON import and tile streaming.

## 2026-12-22 — Residents move house, Citizen Mind, shops, and going inside buildings
- The 50,000 can sell (or end a lease) and move with their household to any square of the Kansas City map. Prices and savings are play money only. Every sale and purchase is recorded once by transaction id, so nothing is spent twice. Moves, money, minds, promises and homes save in this browser (kc-world-v1).
- Citizen Mind (kc-mind.js), from the Monolith v1 kit, on the 100 focal residents (every 500th):
  - Choosing bus or walking, using how much they trust each line.
  - Leaving the stop after waiting past their patience, then avoiding that line.
  - Leaving 5 minutes earlier after setbacks, each setback counted once, up to 45 minutes.
  - Promises kept or broken by what the player actually does.
  - 32 private events each.
  - Moving closer to work after repeated late days.
  - Rule-based "why / plans / memories / promise / house" answers.
- Home life (kc-home.js), from the Homes kit:
  - Six stable traits per resident.
  - Routines change needs: sleep, shower, cook (uses a pantry portion), eat, clean, relax, hobby, call, budget (reads savings, moves no money).
  - Suggestions wait while the resident is out.
  - No utility outages yet: there is no power grid in this world.
- Shops (kc-shops.js on real commercial buildings; stl-landmarks.js plus the Truth Ave St. Louis, Columbia and Jefferson City sets): gas stations, corner stores, liquor stores, a liquor store with a divorce lawyer upstairs, a GLP-1 clinic with a donut shop next door selling jelly injections (jelly donuts), and more Chinese restaurants in St. Louis. Howard is the only employee of all of them.
- Going inside (bb-interior.js): one shared inside view.
  - Kansas City 3D: every building can be entered with E, Go in, or the building card's Go inside. Homes show the resident only when their day says they're home.
  - Truth Ave: every shop and food spot can be entered with E at the door; the run pauses while you're inside.
  - These are shared layouts, not surveyed interiors.
- Not yet: the dock-fishing kit, and inside views for buildings in the other games.

## 2026-12-22 — Fishing dock and the opt-in camera
- Fishing (bb-fishing.js), from the Monolith dock-fishing kit. Kansas City 3D's Fish button opens the dock.
  - Three poles; charge, cast, bite, hook and fight with a tension meter; the line snaps under sustained over-tension.
  - Landed fish are kept virtually or let go. The catch log stays in this browser.
  - Phone: one big button plus arrows.
- Camera (bb-camera.js), the browser-only part of the camera-perception kit. Kansas City 3D's Camera button opens it.
  - Off by default; video only; CAMERA ON lamp with Stop. Stops when the tab is hidden.
  - Measures brightness, colour tone and frame change on the device. You choose to share those words with the open resident, who answers with a scripted line saying it's only light and colour.
  - A memory is kept only if the box is ticked. "Forget camera memories" removes them.
  - No frames leave the device.
- Not folded in: the kit's "send one frame to local Ollama" option. The floor CSP's connect-src allows https only, so http://localhost:11434 is blocked on bluebackgaming.com. Changing that is Howard's decision.

## 2026-12-22 — NPC Vision link and the sample reactions panel
- Kansas City 3D's NPC Vision switch connects to Howard's npc_vision.py on his own computer (ws://localhost:8765).
  - Off by default, with an NPC VISION ON lamp. It never reconnects by itself.
  - Characters in the script's cast are played by the nearest residents. They show its lines as plain text and turn their heads to npc_look.
  - A late join syncs states without replaying old lines.
  - Run: `python npc_vision.py --ws --allow-origin https://bluebackgaming.com`.
- The Kansas City 3D page policy (KC3D in src/site-assets.ts) is ESTATES plus ws://localhost:8765 and ws://127.0.0.1:8765. Howard approved this on 2026-12-22. No other page changed.
- /npc-reactions: the script's reaction panel as a recorded sample visit, served under the floor CSP (no inline scripts). The exporter's hidden inline-edit script is removed. For a live view: `python npc_vision.py --panel` locally.

## 2026-12-22 — Autonomous speech: Courtroom and City Council; real court for the 50,000
- bb-speech.js: a shared Speaker.
  - Lines play one after another by themselves, each name with its own browser voice, with captions.
  - Captions run on a reading-time clock until the player turns sound on, or where there's no speech engine.
- Courtroom:
  - Auto mode (default; `?manual` turns it off) speaks every line and moves on by itself. Wording varies between loops. Objection still works.
  - The new "Kansas City docket" (kc-court.js, `/courtroom?docket=kc`) tries small-claims cases between real residents from their ties: loan, fence, car repair, dog, party, mower. The witness knows both parties; 12 jurors come from the 50,000 with no tie to the case; Judge Howard presides.
  - The verdict is real in kc-world-v1:
    - Damages move in play money once, by case id.
    - Each party keeps only their own private memory; jurors remember serving.
    - Cases save with the city, and residents answer "court?" in Kansas City 3D.
  - An objection that strikes the witness's hearsay changes the jury's odds.
- Underground City Council (councilSession in underground-core.js):
  - Meets by itself every game morning at 10:00, or via Convene now. The chair opens, the clerk reads the item, 4–5 members debate from district focus and temper, then the real roll-call vote.
  - Passed items wait on the Mayor's desk (Sign / Veto, then an override vote).
- The courtroom visual test now opens in `?manual` mode.

## 2026-12-22 — Ales Circle
- `/ales-circle` (`/ales`): Howard's cosmic-horror script as a playable game, eight chapters, five vehicles, two endings. Rules and words: ales-core.js (test-ales.mjs). Models: ales-models.js. Full playthrough: deploy/test-ales-visual.mjs.
- story-kit.js holds what story games share: sky, weather, ground, trees, water, tune, engine, talk and choices, cameras, saves, frame loop.
- The draft's line crediting real authors was left out. The verse and Carcosa are from Chambers, 1895, and are credited on the end screen.

## 2026-12-22 — Badly Broken
- `/badly-broken`: Howard's crime script, six chapters, ten cue modules, 1,000 cues (badly-core.js, test-badly.mjs), four endings set by heat, trust, paranoia, money and empire. Playthrough: deploy/test-badly-visual.mjs.
- The cook is three gauges and a fly. No real method is described, and a test keeps it that way.
- Changed from the draft because they belong to a well-known show: the partner's name (now Cody), the RV model, the plates, and three quoted lines.
- noir-models.js: the RV inside and out, with a working mirror, for this and Black Salt.

## 2026-12-22 — Black Salt, a trilogy
- `/black-salt`, `/black-salt-2`, `/black-salt-3`: one page (black-salt.html?part=), four chapters and three endings each. Rules and words: salt-core.js (test-salt.mjs). Playthroughs: deploy/test-salt-visual.mjs (PART, PICK, LAST).
- The watcher (salt-core.js Watcher): lines that answer what the player really did: waiting, skipping, leaving the tab, checking the mirror, muting, the hour. Never a claim the page can't back up. Spoken only by an on-device voice, and only with sound on.
- Camera: opt-in, from bb-sight.js, with its own worker. The page and worker may connect to this site only. @mediapipe/tasks-vision is pinned to 0.10.21; the build refuses a version that reports usage.
- What the partner loses is his laugh and his voice, not body parts. The thing on the river is invented, and the game says it isn't Vodou.
- STILL OPEN: the camera in the Howard Mall and Kansas City 3D. Two drafts exist, #65 and #67. Merge one, not both.
## 2026-12-22 — Campaign pack across the games; motorcycles, 3rd District tab and music player in Kansas City 3D
- Howard directed: campaign signs, buses, trucks and screens across all games until he says to change them, rotated by a worker, from one pack he keeps adding to.
- Pack: `axiom0-casino/floor/campaign/` (`pack.json`). Add or drop media with `python3 deploy/campaign-add.py`. `"on": false` takes every sign down. Every picture and clip carries the "Paid for by" line; the build refuses a pack without it.
- `bb-campaign.js` is the sign worker: everything moves along one place every 45 s by the clock, one silent clip plays on all screens in view, phones and reduced-motion settings keep the pictures. App-store editions show none of it.
- Kansas City 3D: `kc-signs.js` (billboards by main streets, wall screens on larger business and industrial buildings, street banners; never homes, never beside public buildings), bus and box-truck banners and motorcycles in `kc-traffic.js`, two motorcycles to ride in `kc-drive.js`, `kc-third.js` + `kc-district.js` (City boundary effective 2023; `/3rd-district`), `bb-player.js` (Howard's playlist).
- Also signs in: Truth Ave and its cities, London, Dubai, Killa City, I-70, Bullet, Diesel, Paseo, She Devil, Prospect, Drag, Causeway, Mall, Heist, River Run, Estates, Sky Run, the casino world.
- Left out on purpose, waiting on Howard: Courtroom/City Council, the horror and crime stories (Black Salt, Ales Circle, Badly Broken, The Last Exit), prison, dungeon and underground. No natural place yet: caves, dives, the Crossing, Gulf Fleet, the small River Run map game.
- The City Clerk's Office logo he sent is NOT in the pack: it is the City's, not the campaign's.
- Check: `node --test test-campaign.mjs`, `deploy/test-campaign-visual.mjs`. Not measured: frame rate on real phones; YouTube playback from here.
## 2026-12-22 — Kansas City History Tour, live multiplayer
- Howard directed: a history tour he leads, with virtual tickets, a bus full of people from anywhere, two to a car in his own cars, bicycle, recumbent, motorcycle, paraglider, VTOL and walking. How it works, facts changed and sources: `docs/history-tour.md`.
- Files: `src/tour-core.mjs`, `src/tour-hub.ts`, `kc-tour.js`, `kc-rides.js`, `kc-tour-data.js`. Tests: `test-tour.mjs`, `test-azure.mjs`, `deploy/test-tour-visual.mjs` (two browsers).
- Tickets are play credits, never money. Selling tickets for real dollars needs Howard's decision first.
- Same evening he directed: his Starliner-25 as the bus, reservations, tours every hour on the hour, Ezmerelda as narrator with real audio, arrival notices, and promoting Howard Rice on the tour. Built. Paid homes/farms and ad sales are not built; see `docs/history-tour.md`.
- STILL OPEN: places with no position yet (`at: null`), a check on real phones.
- Also built: `/book-tour` booking form, and Troy Robertson with Team Honk at 35th & Prospect (`kc-honk.js`, `deploy/test-honk-visual.mjs`); Howard reported Troy's verbal permission on 2026-12-22.
## 2026-12-22 — Truth Ave: real houses and addresses in the mission map
- Howard directed: real streets, houses and addresses from the 3D map in Truth Ave, and still alter reality.
- Streets there were already Census lines. Now the mission map (28 squares) also stands on the same FEMA/ORNL outlines, houses and DOT addresses as `/kc-3d`: `missionBuildings` in `kc-grid.js` leaves out only what a road or a hand-made place covers; `atlas.realHouses` in `truth-ave.js`. If any square fails to load, the older OpenStreetMap/FEMA boxes come back.
- Altered reality: real buildings bend as Howard gets within 85 m and inside Truth Ave (`bend` in `kc-live.js`). Feet stay put, so walls still match. Off with reduced motion.
- Truth Ave itself, the Burning Spear row, the safe house, the Prospect stores and the relay spire are still invented places on the real map.
## 2026-12-22 — Infinite Queen, Episode I: Beneath the Limestone
- Howard directed: his Infinite Queen Trilogy, "like tomb raider the hood version", from his design document and his engine modules. Page `/infinite-queen` (also `/queen`).
- All 9 challenges of Episode I are playable. Rules with no graphics in `queen-core.js`; `test-queen.mjs` has a player that finishes every one. Drawing: `queen.js`, `queen-kit.js`, `queen-rig.js`, `queen-gear.js`, `queen-ik.js`, `queen-ballistics.js`, `queen-camera.js`, `queen-sound.js`. Pictures: `deploy/test-queen-visual.mjs`.
- Used from his modules: rig, arsenal, ballistics, two-bone reach, shoulder camera, HUD reticle and loadout, 120 Hz fixed step, vault and slide, sentinel patrol/alert/cover, foley, moss and ferns, low-health pulse, bloom.
- Not used, and why: the mesh BVH (every block is a box and is tested exactly), Vite and the separate package.json (this repo's own build), CDN imports (the site blocks them), the default rig outfit (too close to an existing game heroine; Arrion has her own).
- STILL OPEN: Episodes II and III; mirror, plate and pull-pillar puzzles; his nine-biome kit; loading a sculpted .glb (none supplied yet); co-op. His sample server lets a player name their own ID and report their own rewards, so co-op needs signed-in players and rewards decided by the server.
- Queen's Way is the hard setting (saved, earns a crown per challenge); the test player wins all nine on it too.
- Voice: 18 recorded lines in `queen-voice/`. Change a line in `queen-core.js` and it must be recorded again (`deploy/queen-lines.mjs`).
- Not measured: frame rate on real phones and computers.
- 35th & Prospect: the billboard now plays at any hour, says where Troy is, and is one tap away in the 3D map and Truth Ave.
## 2026-12-23 — Badly Broken is read aloud
- Howard directed: add speech, then "the written parts should be narrated". So everything is: script, opening, chapter names, goals, hints, questions and choices, endings, and all 1,000 small cues.
- `badly-lines.js` says who speaks each line (narrator, Ray, Cody, Lena, Derrick, Marco, scanner). `story-voice.js` plays them. `story-kit.js` has `hooks`, empty in the other story games, so Black Salt and Ales Circle can be voiced the same way.
- Recordings: `badly-voice/`, Kokoro. Change any wording and it must be recorded again (`deploy/badly-lines.mjs`, `deploy/tour-voice.py`); `test-badly.mjs` fails if a written line has no recording.
- A card moves on by itself once its line is heard. With voices off it waits for "Go on". Counters on the screen ("The bridge, 412 m") are not read.
## 2026-12-23 — HEAVELL, Game I: chapters 1 to 3, and the Obsidian Nave
- Howard's four-game, 36-chapter saga, built on Infinite Queen's framework, first person, at `/heavell`. Chapters 4 to 9 show "Not made yet". Rules: `heavell-core.js`; look: `heavell-kit.js`; page: `heavell.js`; words: `heavell-lines.js`; recordings: `heavell-voice/` (Kokoro; reword a line and it must be recorded again, the test checks).
- The first wish can be refused: chains over the gaps then carry him instead of the second jump. His endings need a no-wish path, so keep one in every chapter.
- The Nave: twelve Ash Wardens, then Satan in three phases. Its number of shadows in phase three comes from the debts in the saved ledger.
- `heavell-dread.js`: thirteen of the hundred elements in Howard's codex, by his numbers. 51, 55 and 56 are covered elsewhere. The other 84 belong to later chapters.
- Held for later games: his Descent simulation (four trapped souls), full gravity turning, realm doors, the four endings. The ledger is saved on the device, not hash-chained.
- Chapter 3 is "Eleven Minutes Inside", and no names or passages from published novels are used. Reference pictures were not used as files; three carry stock watermarks.
- Ezmerelda's and AXIOM0's lines are written and recorded, not a live model. Not measured: real phones, frame rate, how the voices sound to a listener.
- Later the same day: from his AtmosphericDreadEngine, dread that climbs with time and debt, its pulse, 24 eyes over the Nave and pairs of them in the Veil's windows, and living stone in the Nave. From his prologue: the clock, three knocks and the door that opens on the Veil, and the left hand that goes cold after a wish. His 36-chapter script is in `context/heavell-bible.md`.
- The Sea of Glass (`TRIALS.sea`): his Ascension trial, the burning wheels, a first look at Game Three. The Weigh-In (`heavell-ending.js` rules and words, `heavell-weigh.js` page, `/heavell#weigh-in`): his chapter 36 page, five pivots and three wishes, his four endings and thresholds, a verdict put together from recorded sentences (no AI writes it), one last choice that can overrule the scales and cannot be undone, and a page that comes apart as corruption climbs. The pivot weights are ours; the wishes and thresholds are his. The captive and the market from his script are not on the page.
- His `soul_ledger_sync.js` is not used: it has no sign-in, so anyone could write to anyone's ledger. Saving across games should go through the site's own member accounts.

## 2026-12-23 — HEAVELL Sea of Glass graphical pass (tested release candidate, spec 10)
- Exact live/source parent b1aa5b2e3ca726d5a6a9003579f65a5fba2f14fd. The Sea of Glass preview remains separate from the full chapter 19; only the scene's appearance is in scope.
- Original dielectric approximation and volcanic relief; preserve all story, voices, trials, ledge collision and controls. No actual refraction, scene reflections, ray tracing, or global illumination is asserted.
- Exact-source build and sequential 425 Node + 22 mock-only Peer Pay checks and five-settlement/tamper-refusal demo passed. Matched normal-motion menu, home, street, Nave and all three Sea views plus three reduced-motion desktop/touch matched pairs passed; equal input distance, pause, ledger, unchanged collision/anchors, no browser/GL errors. Both benchmark orders favor the candidate; pooled SwiftShader blocking medians 454.50→353.60 ms desktop, 180.40→55.15 portrait and 94.00→65.45 landscape. 73 routes reachable, not gameplay certification. Physical-device 60 FPS not established. Release only with current-main lease and existing Cloudflare workflow. See docs/graphics-evidence/2026-12-23-heavell-sea/README.md.

## 2026-12-23 — Howard Mall desktop fidelity / exact low tier (tested conditional release candidate, spec 10)
- Follow up held candidate; retain exact existing low/coarse geometry, materials, draw path and population. Verify desktop visual gain and low parity in actual browser, then release only with non-regression and current main.

- V6 final after V5 far-end/tail ambiguity: near shelf joinery and a 20–28m tapered footprint; desktop far-body opt-in only, original default unchanged. 20 exact low matched framebuffers with zero changed channels and identical geometry/draw/body/resource data, full paired interaction and four endings, 235 body-sphere witnesses and zero missing, 428 Node + 22 mock-only gate checks. Two exact alternating desktop proxy pooled samples 180.5→136.5 and 131.4→128.6 ms, mixed tiny/tail timings; stable physical 60 FPS not established. Evidence: docs/graphics-evidence/2026-12-23-mall-desktop/README.md. Release only with current-main lease and live asset/runtime check. Next rotate Oracle/casino tables, Truth Ave, London/Estates and remaining weak/new scenes.

## 2026-12-23 — Show Me the Dark (St. Louis), Night 1
- Howard asked for eight St. Louis missions, one an hour, each darker, from local news, on real streets, pushed to `main` as they pass. `/stl-nights`. Plan, limits and sources: `context/stl-nights.md`.
- Night 1, No Refunds: N 6th St from St. Charles to Olive at its real length, then the old department store. New rules: wax figures that only move when out of sight, letters falling off the building.
- `heavell.js` now plays either book. Not tested: real phones, frame rate on real graphics cards, how the voices sound to a listener.

## 2026-12-23 — The map worker
- `.github/workflows/map-worker.yml` runs `deploy/map-worker.mjs` nightly on GitHub, eight places a run, 96 places listed across every inhabited continent. It writes only `maps/`, which is not part of the site. After the list is done it refreshes places older than 30 days, oldest first.
- Data: OpenStreetMap, ODbL. The repository is public, so the selection is shared under the same license, as it asks. Streets only: no buildings, heights or traffic.

- Night 2, Bridge Out: Compton Avenue from OpenStreetMap, chains anybody can use, trains that kill whoever is on the track. The menu shows each night's own line.

## 2026-12-24 — City Hall video billboard and campaign video rotation (tested release candidate)
- Scope: one dedicated Kansas City in 3D billboard; add three Howard-supplied widescreen clips to the existing campaign media playlist. Preserve map, settlement, existing assets, and app-store exclusions.
- Gate: geometry/media tests, campaign tests, nested tests/demo and release build; no unverified live claim.
- City Hall dedicated screen: 414 E 12th geocoded anchor, clearance from loaded mapped roads/buildings, portrait aspect preserved, muted autoplay with local play/pause and sound controls, distance and modal suspension, no app-store activation. The two Mayor screen recordings show the same clip; one dedicated copy, not a campaign ad. Link: /kc-3d?tab=city-hall-video.
- Campaign: howard-clip-01, howard-welcome-01, howard-final-cut-01 added through the existing paid-disclosure 640×480 silent video pipeline; previous clips stay in the pack. Existing low/reduced-motion and store behavior is unchanged.
- Verification: focused campaign tests 8/8 (included in root 318/318), Peer Pay mocked adapter 22/22, nested 51/51 and demo exit 0, release 172/172, SaaS 5/5, full build succeeded, four MP4s decoded end-to-end with ffmpeg. The concurrent repeat build/SaaS collided in dist-casino; serialized repeat both passed. Browser test added but not executed: missing Chromium binary in executor; actual map placement and iPhone playback are unverified.

## 2026-12-24 — Wicked Cricket: The Twisted One, nine series of nine
- Howard's character bible as the third book of the HEAVELL engine, at `/wicked-cricket` (`data-saga="wicked"`). Words: `wicked-book.js`. Levels: `wicked-levels.js`. Rules: `wicked-core.js`. Look: `wicked-kit.js`. Page: `wicked-page.js`.
- Released one series at a time, as he asked: raise `OPEN` in `wicked.js`, and set `HELL_OPEN` last. A series needs its recordings first; `test-wicked.mjs` checks the open ones. `/wicked-cricket?preview=cricket` opens everything.
- Outdoor episodes stand on 20 real blocks (12 Kansas City, 8 St. Louis) cut from the repository's own maps by `tools/wicked-streets.mjs`. What happens on them is made up.
- Take Me to Hell: nine circles with his `hell-sim.js`, `satan-ledger.js`, `blueback-sigils.js` and `validate-hell-pack.js`. The Sovereign is a fictional boss with written lines, not a live model. Pack 1.1.0's circles, beat lock, contradiction lines and scars were written here to meet his validator.
- Theme: SoundCloud's own player, loaded only when the player presses it. Campaign signs are left out of this game. The blood moon swells and never flashes.
- Not tested: real phones, frame rate on real graphics cards, SoundCloud playback, how the voices sound to a listener.
- Same night: his merged `hell-sim.js` (ARC_LOCK, two beating oscillators) and `blueback-capstone.js`, which runs the Sovereign's panel and draws the verdict picture. Putting out an Usher shatters a rift.
- He asked for it to be highly disturbing and to carry a warning: `#warn` stands in front of the page each visit, each episode says what its series contains, and `wicked-dread.js` puts company behind the player. No flashing, no jump-outs, no gore added.

## 2026-12-25 — Keeper of the Rage, nine series of nine
- Howard's pack (`assets/packs/blueback_keeper_rage_pack.json`, kept as sent) as a side-on 3D game at `/keeper-of-the-rage`. Rules: `keeper-core.js`. Corridors: `keeper-levels.js`. Words: `keeper-book.js`. Picture: `keeper-view.js`, with `keeper-art.js` (drawn) when 3D can't run. Page: `keeper.js`.
- Each corridor is a real street found by GPS. `tools/keeper-map.mjs` saves the nine squares of city around each from our own tile service to `keeper-map/`; `tools/keeper-city.mjs` saves the main roads for the map on the front. The city engine, cars, people, City Hall and surfaces are the ones the other games use. The stores, rooms, people and events are invented.
- "How far am I?" uses the player's location on their device only. The privacy page says so (`near` in `deploy/policies.mjs`).
- `tools/keeper-solve.mjs` finds a way through every run from the worst state a player can arrive in; `keeper-tapes.json` holds the buttons and `test-keeper.mjs` replays them. Run it again after any change to the rules or the corridors.
- Released a step at a time: raise `OPEN` in `keeper.js`. No campaign signs and no city staff: the Collector is a supernatural villain.
- The opening is real footage, supplied for the game, behind a content warning with a skip.
- Not tested: real phones, frame rate on real graphics cards, how the voices sound to a listener.

## 2026-12-25 — street atlas v44 and civic map v19 (tested candidate)
- London first: 29 current OSM ways across 15 existing identities, four ways held. The previous offline build missed all 405 retained source labels with 46 blocked samples. Candidate desktop and touch each match 405/405 with zero blocked and pass walking/driving on Watling Street.
- KC road-only fixture: 46 exact decoder matches from 51 references, with two desktop/touch walk and drive samples. Cape Town adds Sachs Street after the separate municipal and OSM name check. Total 9,582, gap 418. No change to city boundaries. Existing evidence retained in docs/street-atlas.
- Civic: two static MARC links and a sourced Blue Valley Recreation Center Park Football Field map stop. 136 publisher destinations and 32 District 3 stops. The map stop and both search links passed desktop/touch offline fixtures.
- Gates: 368 root, 22 mock-only Peer Pay, 203 release, five SaaS, build, 51 nested tests and sandbox tamper-refusal demo; the retained bridges, six-city geometry and I-70 local checks passed. See the separate inventory and civic evidence for scope limits.

## 2026-12-25 — street atlas v45 and civic map v20 (verified release candidate)
- London first: 34 verified surface ways across 16 existing identities. Cape Town: two adjacent OSM legs expose the Sachs Street / Upper Bloem Street handoff offline. Olathe: reconcile one verified spelling alias across two tiles, preserving its source feature and existing geometry. Atlas count 9,581, gap 419.
- KC civic: MARC Emergency Preparedness and a sourced approximate Maple Park map stop. Candidate tally 137 publisher links and 33 District 3 stops. Keep the existing grid, providers and controls.
- Verified: desktop/touch passes for London, Cape Town, KC road fixtures, Maple Park and civic search. Repository tests 370/370, mocked Peer Pay 22/22, release 205/205, SaaS 5/5, full build, browser audio, retained bridges, six-city geometry, I-70, nested core 51/51 and sandbox tamper-refusal demo passed. The public casino audit on the pre-release build checked 93 served hashes and 27 routes. The fresh local demo covered ten rooms, reconnect and recovery. Browser audio is a signal check.

## 2026-12-25 — street atlas v46 and civic map v21
- London and Cape Town receive source-backed offline segments on 40 previously identification-only streets and longer coverage on nine established London names. The live atlas skips conditional access and direction tags on both profiles. Holds include Blackfriars Underpass and the timed access on two London ways. The TfL red-route comparison and offline gates are in docs/street-atlas.
- KC captures 48 more exact source-to-decoder matches and two local movement checks. The reconciled count is 9,581 with 419 to reach 10,000. Existing playable bounds remain in use.
- KC Civic adds one KC Water publisher link and the Concourse Park approximate District 3 map stop. Current totals are 138 links and 34 stops. The 2016 park layer is used only as a geometry cross-check.
- Sequential gates passed 371 repository tests, 22 mock-only Peer Pay checks, 206 release tests, five SaaS tests, the casino build and the browser audio gate. Nested core passed 51 tests and the sandbox demo rejected the altered result. Civic desktop and touch previews passed. Audio evidence is a browser signal check.

## 2026-12-25 — street atlas v47
- Extend surface coverage by Waterloo and the Thames in London. Add source-backed Cape Town centerlines in the existing offline area. Keep the grade-separated Blackfriars underpass and restricted ways held.
- Sample 48 more KC metro road references. Preserve the published identity count and earlier source evidence. See docs/street-atlas for playable bounds and checkpoints.
- Civic v22 adds the official MARC household hazardous waste reference and a Vineyard Park map stop at the verified public intersection. The catalog totals 139 links and 35 District 3 stops.
- Local sequential gates passed 372 repository tests plus 22 mocked Peer Pay checks, 207 release tests, five SaaS tests, a full build, and browser audio. Nested core passed 51 tests and the demo rejected the altered result.

## 2026-12-25 — street atlas v48 (verified London candidate)
- Add source-backed offline London legs to nine existing street identities and retain conditional access, clearance and grade holds.
- Add the U.S. coverage ledger and a reproducible road reference pack clipped to part of Lawrence, Kansas. The candidate adds no playable boundaries or identities.
- Both local layouts matched all 425 retained source checkpoints and WGS84 round trips with zero blocked probes. Old Palace Yard and St. Margaret Street resolved each other as nearest cross streets. Both layouts walked 15.23 m and drove 6.79 m on Leadenhall Street.
- Sequential gates passed 372 npm tests, 22 mocked Peer Pay checks, 207 release tests, five SaaS tests, the casino build and the browser audio gate. Nested core passed 51 tests, and the sandbox demo refused the tampered result.

## 2026-12-25 — civic map v23 (verified release candidate)
- Stage one regional publisher link and a Troost Park map stop. Keep the verified existing district and road geometry.
- Local desktop and touch menus passed, including RecycleSpot search and the Troost Park map stop. Gates passed 373 repository tests, 22 mocked Peer Pay checks, 207 release tests, five SaaS tests, the full build, browser audio and 51 nested tests. The standalone casino recheck matched 93 public hashes and 27 read-only routes; all ten disposable room layouts and the restart recovery passed.

## 2026-12-25 — civic map v25 (verified isolated candidate; production held)
- Three verified static municipal/regional resource links and one approximate Jackson Avenue public facility address-reference stop. 145 destinations and 37 stops in the candidate. No changes to roads, boundaries, physics, player data or casino systems. See the civic map provenance and release gates.
- Gates: focused 31/31, root 375/375 + 22 mock adapter, release 207/207, SaaS 5/5, full build, browser audio, nested 51/51 and isolated tamper refusal. Desktop and full touch tests passed on separate runs; transient Chromium target crashes were retried. Main advanced and an Azure workflow was active, so no overlapping civic deployment. Physical device playback and verified road routes are not claimed.

## 2026-12-25 — world map screen near the Central Library (Kansas City in 3D)
- One 8 × 4.5 m screen on a clear Main Street spot near 14 W 10th St: an original silent 20 s animation, Mercator turning into Equal Earth (Natural Earth data, public domain). No CBS footage: the supplied clip was a broadcast recording, so the city links to CBS's own page instead. Link: /kc-3d?tab=world-map
- `/admin` → City screen sets the button's link and text and turns the screen on or off (`src/city-screen.ts`, public read, admin-only write, https only). Off in app-store editions, and outside the campaign rotation. Facts shown: U.N. General Assembly vote 164–1 with six abstentions, Sept 4, 2026.

## 2026-12-25 — civic map v37 (isolated candidate, release held)
- Carry five held v36 static references plus three new source-reviewed public links, 218 unique destinations total and 44 unchanged District 3 approximate map stops. One duplicate MARC link rechecked, not counted; USGS PAD-US held on 403. No gameplay/road/camera/payment changes.
- Independent 2025 Census thematic places cache: 32,629 official GEOIDs, 56 regional chunks, source checksums and WGS84 validation, no runtime activation. See docs/kc-civic-map.md and civic source manifest. Separate from road and casino work; release only after gates and current deployment coordination.
- Gates verified on dcf0c55: 422 root + 22 mock, 210 release, 5 SaaS, build, browser signal, 51 nested, tamper refusal; focused desktop/mobile 218 links, 58 searches, 44 stops and two actual local jumps. Prep/browser-environment retries resolved. New main and active Azure release prevent verified deployment; no force push.

## 2026-12-25 — civic map v38 (isolated candidate)
- Four official public outbound links; 222 candidate static links and 44 unchanged approximate map stops. Both disposable layouts passed 62 searches and six actual local jumps. Prior v37 link evidence preserved.
- Census 2026 Gazetteer cache contains 16 CRC-valid source archives and 212,110 distinct fully qualified public geographic IDs across geography layers; 13,351 school district records. Lower chamber link points to a 2025 archive and is held. No coordinates treated as entrances or new stops, no runtime or playable identity credit.
- Live build 7ce50ae KC3D and exact civic/tour hashes checked read-only; isolated candidate not live.
- Sequential gates on 7ce50ae: 436 root + 22 mock-only adapter, 210 release, five SaaS, build, browser signal, 51 nested, sandbox tamper refusal; local restart/retry and Solitaire passed. No production player interactions. Both base workflows completed successfully at release review.

## 2026-12-26 • Civic v50 (verified candidate)
- District 3 Central Park resource links and optional archived MoDOT schedule markers in KC 3D and I-70. Gate on isolated desktop/mobile map checks, source reconciliation and full release checks. No traffic authority, route, population, sound or settlement changes.
- Reproduced the top-right Music button intercepting I-70 LIVE. Fixed the scoped dock selectors. The rebuilt candidate passed desktop and touch Chromium tests in both games, including KC drive, all 50,000 resident IDs, the five new links, highway direction switching and marker removal.
- Civic 51/51, root 494/494 plus 22 mock checks, release 215/215, SaaS 5/5, casino build, audio diagnostic, nested 51/51 and disposable demo passed. Browser audio signals only. No physical playback claim. Census county/congressional coverage is reference only.

## 2026-12-26 — SimKit integrations (Howard approved 18:29 CST; source only, no live deploy)
- THE YARD COURT carried to main by targeted merge (not whole-branch): court-3d scene + court-cases/court-offences/court-people, courtroom.js/prison-sim.js/underground-store.js three-way merged against dab425b5, underground-core.js branch-side arrest/roster carry, lobby card + /court-3d, /yard, /court-evidence routes. New evidence-review beat (court-evidence.html/js) runs the SimKit court view + simkit-law ScenarioEngine decks (evidence/trial/moot). Court suite 7/7.
- TRUTH AVE: new floor/truth-ave-drills.js — pedestrian drill (Troost & 33rd, Prospect & 31st, Linwood, 18th & Vine) + low-bridge drill (Independence Ave underpass) as ScenarioEngine side-missions in STREET_JOBS shape. prospect-core.js untouched; module-graph check: STREET_JOBS 32 (ep001–ep026 all resolve), WORLD_JOBS 8, union with drills 34.
- RIVER RUN HELM VIEW: riverboat/ carried to main with SimKit control-axis helm (integration/simkit-helm.js over simkit-dynamics flight axes in a pinned local frame; lever = target, throttleEff drives sog/worldSpeed/fuel; cut on stop/dock/grounding/fuel-out). Pack verification 10/10 against the embedded plates (raw .webp masters stay out of the repo; decoded bytes match manifest sha256 + WEBP headers 8/8). Helm adapter check passed (spool lag, smoothed rudder, cut).
- DIESEL: SimKit yard drill mirrors the driver's own dock-stage inputs into the classroom articulation model (simkit-dynamics + simkit-rig, rig geometry carried verbatim from the classroom core); clean-dock toast reports peak articulation. diesel-core.js untouched.
- KMKC AIR (KC in 3D): floor/kmkc-scenarios.js adds the SimKit fictional walkaround (10 steps) + fictional ATC (6 steps) ScenarioEngine decks beside AirportTrafficView, opened when SIM airport traffic turns on, exposed as KC3D.kmkcScenarios. Kit disclaimer carried: no real aircraft procedures, clearances or operating limits.
- SimKit vendored per institute/SIMKIT.md (opt-in import, host assets/camera/loop, local bounded telemetry, no personal data): simkit-core.js in floor/ + riverboat/integration/, simkit-dynamics.js repointed to the extracted simkit-rig.js. School branch untouched; nothing deployed live — releases follow the Release Cue.

## 2026-12-26 — SimKit suggestions A–J (Howard approved 18:47 CST; source only, no live deploy; school and truck games excluded)
- A EVENTBUS: Yard Court ball events emit on a SimKit EventBus from happened() (window.YARD.bus); helm emits throttled 'helm' + 'helm-cut'; drills and the KMKC layer were already bus-based (verified).
- B RIGREGISTRY: simkit-rig.js registers single/doubles/triples + river-run-boat (The Blueback Runner, boats.json spec) with the shared RigRegistry; dynamics yardStart resolves through it; Diesel's dock stage names the 'single' manifest; helm exposes helm.rig. Riverboat vendored copies kept byte-identical.
- C SEMI-SOULS: BLOCKED — the branch fetch failed an execution-risk check; its content was not extracted, run or tested. Carry + fixed-step determinism test await Howard's explicit go-ahead to process that branch content. (Semi-Souls has no rig concept in any case: grid seats + schedule projections — item B does not fit it.)
- D AUDIOENGINE: Yard Court's AudioContext is owned by an AudioEngine (synthesis unchanged); courtroom Speaker speaks through an AudioEngine synth adapter (per-name voices, pitch/rate/handlers unchanged); KMKC layer answers beep through its AudioEngine.
- E TELEMETRY LOGS: drills gain downloadDrillLog (JSON/CSV); helm gains log()/exportLog + a Practice log button in the River Run dock card; evidence beat already exported (verified).
- F LAW LIBRARY: new floor/court-law-cases.js — 12 charges against the record in docket format, LAW_TOTAL 96 deterministic cases (LAW-001…LAW-096); the evidence beat shows one on its board. Court suite still 7/7.
- G AMBIENCE: new floor/kmkc-ambience.js — KmkcAmbience rotates the tower frames + fictional BLUE chatter on its own bus/telemetry; kc-3d opens a beat when SIM airport traffic turns on; KC3D.kmkcAmbience exposed; disclaimer carried.
- H NEW DECKS: floor/howard-mall-scenario.js (THE OPENING SHIFT, 6 steps in the mall's KINDS/receipt voice) and riverboat/integration/simkit-presail.js (pre-sail checklist, 8 stations on the boat rig) + a checklist card in the River Run dock flow.
- I REGRESSION: root test-simkit.mjs (9 tests) added to npm test. Root suite: 491 tests, 488 pass, 3 pre-existing failures at HEAD (test-aerospace duplicate 'wx' declaration; test-narrator narration coverage) in files untouched by this work. Casino suite 51/51, demo OK, court suite 7/7.
- J PACKAGE: root simkit/ — the six runtime files byte-identical to the vendored copies, README = the integration contract, manifest.json (schema blueback-simkit-1, educationalOnly).

## 2026-12-26 — SimKit labs working in Kansas City in 3D (Howard approved 19:48–19:52 CST; source only, staged, NOT pushed)
- CITIZEN STANDING (floor/kc3d-standing.js): the ConsequenceLedger pattern as a per-district standing journal (17 districts from kc-grid), append-only named entries, bands + offers gating, serialize/restore. One journal shared by every system below; persisted on-device by the hub.
- CITIZEN LINK (floor/kc3d-citizen-link.js): one citizenry for the whole city, over kc-souls semi-souls (statistical + wake-on-talk; no sentience claimed anywhere). Courts draw defendants/witnesses/jurors from real citizen profiles; outcomes write back as MemoryBook memories + home-district standing, and surface in the citizen's later dialogue via kc-souls line(). Every lab system registers participants through the link (barbershop clients, works crew, rec swimmers, court panels) — the same citizen can be met at the shop and the court (tested).
- COURTHOUSE ARCS (floor/kc3d-court.js): three fictional cases (Fence on Montgall, Lease on Troost, Corner Store Contract), intake → evidence → testimony → close on ScenarioEngine; testimony weighted by each drawn witness's credibility (temperament shaded by their court history); outcome computed from the record (for-the-citizen ≥0.72, settled ≥0.45, else against); write-back to all 9 panel citizens per case.
- BARBERSHOP (floor/kc3d-barber.js over vendored v2 floor/simkit-barber.js): The Chair on Troost (Troost Ave at E 35th St, district 35th-prospect) — ShopDay queue with citizens in the chairs, consultation read, full chair workflow via fullServicePlan/performCut, grades, play-money economics labelled, standing + per-client memories.
- WORKS YARD (floor/kc3d-works.js over vendored v2 floor/simkit-dump.js): West Bottoms yard; planLoad grading, route choice over real streets sets arrival hour vs site windows/rules, DumpWeek wear → inspection defects → holds → maintenance; standing paid in the district served; crew are citizens.
- REC SWIM (floor/kc3d-swim.js over vendored v2 floor/simkit-swim.js): The Rec on Swope (Swope Pkwy, Blue Hills); SwimSeason with the five-point checklist against a deck as found — cover cannot be ticked until the guard is called out; missed critical ends the session on the deck and is credited (+2 standing) as a checklist save.
- REPORT CARDS (floor/kc3d-report.js): one jobReport for all four systems — decisions, costs, retry targets, standing entry; exports through Telemetry at schema blueback-simkit-1.
- TUNNELS (floor/kc3d-tunnels.js): basement network per Howard's spec — enter a building, descend, the passage at the basement's end is the game. Registry of 5: Courthouse basement → The Yard Court (court-3d.html), Riverfront Warehouse boathouse level → River Run (river-run.html), Old Department Store service arcade → Howard Mall (howard-mall.html), Troost underpass room → Truth Ave (truthave.html), Stone Lodge root cellar → In the Margin (world route; return via lobby, stated in the registry — that game has no basement surface yet). Carry packet = standing journal encoded on the route hash; TunnelRun state machine (street → inside → descent → basement → passage); round-trip restores the identical journal (tested).
- HUB (floor/kc3d-simkit.js): shared bus/telemetry/standing/link; instantiates all systems + the staged KMKC ambience (floor/kmkc-ambience.js, imported from the A–J staging — skip that file if A–J lands first); standing panel mounted in kc-3d (kc-3d.js/html/css targeted edits; KC3D.simkit / .citizens / .tunnels / .goTunnel / .kmkcAmbience exposed; ambience beat opens with SIM airport traffic).
- Stacking: modules depend only on SimKit v1 core APIs (preserved verbatim by the v2 core), so push order vs the v2 school-branch work does not matter; vs A–J (main): only overlaps are kmkc-ambience.js (identical copy — one of the two pushes should drop it) and root package.json's test line (both append a suite file; merge the line). Broker lab NOT brought into KC3D (brand line); no truck/CDL; no school content; no campaign content; play credits only.
- Gates: new suite test-kc3d-simkit.mjs 24/24; casino suite 51/51; node src/demo.js exit 0; KC3D-adjacent root subset (kmkc-air, kc-map, kc-today, live-files, citylife) 50/50 with node_modules present (4 failures in the bare archive extraction were missing-node_modules only, reproduced and resolved). Nothing pushed, nothing deployed — batched push groups prepared for Howard's approval.

## 2026-12-26 — Ticketed Experiences: the Afrosphere Chamber of Commerce layer (Howard directed 22:37 CST; source only, staged, NOT pushed)
- STOREFRONT: the ticketed experiences and the simulator experiences are presented under the Afrosphere Chamber of Commerce — the Chamber is seller and host of record (STOREFRONT in floor/kc3d-tickets-catalog.js; the box office header in floor/kc3d-tickets.js carries the same name).
- CATALOG (floor/kc3d-tickets-catalog.js): 9 experiences, each with where/duration/capacity/what-the-guest-does, the systems it rides (validated against a KNOWN_SYSTEMS list), what exists today that supports it, and an honest gap list (validateCatalog refuses an entry with no gaps, and scans the whole catalog for money-shaped fields — none exist; pricing is Howard's and lives nowhere in the code). The nine: works ride-along, rec ride-along, courthouse gallery day, remote rig class (instructor), remote rig free drive, River Run passenger run, helm school, barber chair guest, and the History Tour.
- HISTORY TOUR: the Chamber edition of the tour that already runs in the universe (src/tour-core.mjs hourly Starliner loop, 13 narrated stops, 25 seats, kc-tour-data's 100 sites in 10 themes; in-game booking today is play credits via kc-tour-book.js). Gaps flagged on the entry, not hidden: narrated-stop copy is Howard's approval; the current script carries a campaign segment + paid-for line that a Chamber product cannot carry (firewall — the cut is Howard's call, not made here); the citizen guide is not yet wired into the loop; part of the 100-site list is unplaced.
- BOX OFFICE (floor/kc3d-tickets.js): SessionCalendar slots per format, HoldBook (host-issued single-use 7-day hold codes, hashed storage — the invited/comp path that books with no purchase), waitlist (display-name-only records; the record allowlist refuses email/phone/payment-shaped input). SALES ARE GATED SHUT in code, conversion-gates pattern: SALES_ENABLED is a constant false and purchase() throws GateClosedError (code GATE_CLOSED) naming HOWARD_PRICING_APPROVAL and STRIPE_TEST_AND_REFUND_PATH. No sale code path exists — not disabled, absent.
- REMOTE PARTICIPATION (floor/kc3d-remote-drive.js): the session model for a real person driving in the universe. PairingDesk mirrors pairNode's rules at the session layer (same-origin browser kind, attempts counted before lookup at 30/min per source + 300/min global, 10-minute codes, hash-only storage; production redemption belongs server-side in pairNode and the module says so). Rigs resolve through a RigRegistry in the A–J manifest shape (works-rig-single/doubles over simkit-dynamics yardStart). Guest inputs enter a sequenced, clamped queue and are applied only by fixedStepper at 60 Hz — sessions are deterministic (input-log replay → identical state hash, tested). CLASS_ROUTE: 3 stops (yard gate 30 m, River Market 55 m, depot 80 m — the yard model's honest ground). Citizens are drawn per stop through the Citizen Link, hail the rig with wake-on-talk scripted lines (labelled scripted), and react to driving quality: smooth stop +3 standing in the stop's district, rough arrival −3, a wave-through moves nothing; outcomes write back as citizen memories. Lifecycle booked → paired → live → debrief (jobReport card), host cut at any time, auto-cuts on input silence (600 steps), articulation limit and yard boundary via the yard model.
- NOT BUILT, named plainly: the live transport channel (guest browser ↔ city host on the pairing stack), street running among kc-traffic (the rig drives the bounded yard model), the host/instructor console page, the booking front door, helm-school grading. The free-drive format should open only after the instructor class has run live.
- Gates: new suite test-tickets.mjs 13/13 (catalog integrity + storefront, gate behaviour, waitlist allowlist, hold lifecycle, pairing rules, session lifecycle, smooth/rough/passed/silence harness runs, determinism); test-kc3d-simkit.mjs 24/24; casino suite 51/51; node src/demo.js exit 0. Nothing pushed, nothing deployed, nothing sold — batched push groups prepared for Howard's approval. Brief: goals/blueback-gaming-casino/files/ticketed-experiences-brief.md.

## 2026-12-26 — Real Working Sims program (Howard directed 22:47–23:05 CST; source only, staged, NOT pushed)
- THE PROGRAM: every Q&A/non-action surface in the simulator line converted to a real action sim on the SimKit stack, branded Afrosphere Chamber of Commerce / Blueback, registered as working assets in the game, graded on AEROSPACE-GRADE-SPEC.md (v1.1; canonical copy in the casino goal files). Primary routes open action sims only — /court-evidence repointed from the deck page to the evidence action sim; deck surfaces are off every primary path.
- NEW FLOOR MODULES: chamber-brand.js (liveries + sponsor slot inventory, all draft, sponsor null), chamber-machines.js (the machine registry: 15 assets with grade before/after, primary route + what it opens, home placement, rig, DRAFT play-credit seat price, unlock, citizen operator, crew/jobs/rideAlong shape), chamber-economy.js (play-credit settlement: exact integer split operator 70 / Chamber 20 / venue 10, standing gates, citizen earnings + standing accrual hook; kc3d-tickets real-money gate untouched), kenworth-triples.js, heli-core.js, chamber-flight.js, barber-chair.js, truth-ave-action.js, court-action.js, kmkc-action.js, swim-action.js, discovery-flight.js, chamber-sims.html/css/js (the operate view: 12 hosted machines, canvas + DOM surfaces, keyboard + hold-to-apply touch, booking through the economy), chamber-sims-preview.js (preview-ready re-export hub), standards/isa-atmosphere.js (adopted verbatim from the standards worker — one atmosphere for the line).
- KENWORTH TRIPLE BOTTOM (Grade 1→2): on simkit-dynamics yard articulation + simkit-rig triples layout; per-trailer loads (stopping-distance ratio 1.69 measured vs massFactor 1.8), coupling/uncoupling (a hook-up targeting bug past the dolly was found and fixed), air interlock (dead throttle <60 psi, spring-brake lock <40), walk-around as station actions, backing scored (80 straight-back), route waypoints.
- HELICOPTER (Grade 0→2): built new (only meshes/AI existed). Collective/cyclic/pedals, spool, ground effect, torque coupling, translational lift, VRS + recovery, pad grading. DENSITY FIX (Howard, 23:05): the rotor breathes the shared ISA atmosphere — density altitude from pressure altitude + OAT; hover collective tracks 1/σ within 2% at ISA sea level / 2,000 m / hot day (0.456 / 0.555 / 0.621 OGE); OGE ceiling ≈7,900 m DA; at DA 8,167 m (6,500 m at 25 °C) full collective settles 29.4→13.5 m in 10 s — no magic lift. Hover trim recalibrated to the dynamics' own equilibrium (0.456 = G/maxLift; the earlier 0.52 was 14% off the model's own physics). Density altitude on the HUD and on the report card.
- PLANES (Grade 2→3): the fidelity battery (12/12) exposed TWO PRE-EXISTING KERNEL BREAKS AT HEAD, root-fixed: (1) aerospace-core.js _evalDerivative declared const wx twice (wind + angular rate) — a hard SyntaxError, the kernel could not load at all; angular rates renamed omx/omy/omz. (2) _evalDerivative overwrote this.force with its own aero total, discarding every host model's injected force — JetCore, Paramotor, KC-Flight and Truth Ave Ballistics kernel integrations were all frozen at zero speed; a kernel externalForce channel was added and all four hosts migrated to it. test-aerospace went from unloadable to 11/11. Battery deviations recorded, not hidden: Mule Vr 62→76 kt (sat below its own stall speed), Longbow Vr 118→124 kt; SJ50 header stall ~67 kt measures 76 kt, pinned as a deviation for Howard.
- BARBER (Grade 0→1): the chair as a workstation — hair field 5 zones × 10 sections, stroke-operated tools (speed misses, pressure nicks, guards floor the cut), graded from the RESULT: reference cut 98 (chair-master), butchered cut 0 with 39 nicks, same measure. ShopDay serves the finished chair via toServiceState().
- CONVERSIONS (all Grade 0→1): Truth Ave crossing + low-bridge (drills → walked/driven), Yard Court evidence handling + trial actions (decks → belt work / witness order, exhibit windows, objection flashes; scripted trial record 1.85 → for-the-citizen), KMKC walkaround (findings in the world: nest, soft tire, sump water — handled, runup clean) + tower (vectored traffic, first arrival in the window, 0 violations), Rec deck (five-point checklist physically worked; spot latency 1.0 s in harness, ring true).
- DISCOVERY FLIGHT — WHEELER DOWNTOWN AIRPORT (new Chamber experience, ride-along pattern): citizen pilot, walkaround performed as actions (she does not fly on a skipped one — tested refusal), GUEST mode (pilot flies; circuit downtown → riverfront → stadiums district → Truth Ave corridor → home; FIRM touchdown on the Wheeler strip; flight log written) and FIRST-LESSON mode (student takeoff at 58.2 kt; instructor cues; takeover proven — ham-fisted final → pilot lands her on the strip; gentle score 84). Registry entry carries crew/jobs/rideAlong; EXPERIENCE_PRICES['discovery-flight'] = 60 play credits agrees with the registry; settlement tested (60 → 42/12/6). The tickets staging tree was NOT edited — the registry entry is the source the next catalog revision reads.
- DUMP TRUCK: not duplicated — the registry entry composes with the dump program's asset (rig dump-single, Grade 2 per its program) and now carries its crewed shape: named citizen driver + spotter via the citizen link, City Works jobs on live routes, rideAlong: true; /dump-sim route composes with the dump program's own dump-sim.html.
- ECONOMY: seat prices DRAFT by grade (G1 25 / G2 40 / G3 60 / G4 100) with per-machine overrides; splits exact at every tested price (shares sum to the price); insufficient-credit and below-standing sessions refuse cleanly with nothing moving; hosting accrues +1 standing in the host district through CitizenStanding.
- GATES: new suite test-realsims.mjs 33/33 (added to root npm test); test-kc3d-simkit 24/24; test-tickets 13/13; test-kmkc-air 8/8; test-aerospace 11/11; test-aero 6/6; test-gate70 20/20; test-npc-aerospace 4/4; casino suite 51/51; node src/demo.js exit 0. (test-aerospace/test-aero need node_modules present for their three.module.js staging — absent in the bare staging tree, present in the normal run environment; with three staged from the in-repo copy both pass whole.) NOT converted, named plainly: a full-traffic scripted crossing of Troost was not proven — traffic density defeats the naive gap policies tried; the sim's mechanics (hit, near-miss, scoring, determinism) are all tested, and the crossing grades attempts honestly. Nothing pushed, nothing deployed — batched push groups in ~/workspace/real-sims-work/PUSH-GROUPS.md.

## 2026-12-26 — Dump Truck Sim: the City Works truck as a driveable game (Howard directed 22:47 CST, plus steers 22:51–23:01; source only, staged, NOT pushed)
- CORE (floor/dump-sim.js): a driveable dump truck on a fixed-step deterministic core (SimKit fixedStepper, RLE input log, stateHash via the tickets localHash; replay reproduces the live hash, tested). Truck model: tare 8,200 kg, 900 kg per plan unit, 14-unit capacity with plan overload flagging; brake decel 5.5/(1+0.9·loadFactor) — weight is stopping distance. Bed hydraulics: raise to 0.85 rad, discharge past 0.58 rad only in the marked dump zone with the tailgate open (the load cannot leave anywhere else — no spill case exists by construction); load centre walks rearward as mass leaves; list read from the plan centre. Course: yard pad, load zone, five waypoints over the works ground, one dump zone serving the three fictional sites, soft patch, spotter post, three barriers (contact stops the truck and is journaled).
- INTERLOCKS, both ways, tolerance-proven: bed raise refused above the 0.6 m/s crawl (240 steps of raise command at 3 m/s → bed angle 0.000 rad); bed up caps drive at the 0.8 m/s creep (600 steps of full throttle, bed at 0.85 rad → max speed 0.800 m/s, the cap binding exactly). Brakes from 8 m/s: empty 5.03 m, overloaded [5,5,5] 8.89 m — 1.768× (test asserts > 1.35×).
- SITE RULES ON THE GROUND: site windows judged on the driven clock (route.hours/55 per driving second — a par drive lands on depart+route.hours); north-yard spotter (no raise in the zone until the spotter has had 2 stopped seconds to signal); river-pad settle (off-centre plan + speed in the soft patch) and the spotter's raise-abort on a badly distributed load; depot gate body-down decision carried in the journal.
- WORKS WIRING: a finished shift IS a works run — kc3d-works runJob gained arriveHour/failedNote overrides so the driven outcome (real arrival hour, settled/undelivered failures) amends the week's own record, claws back pay, and charges standing as a failure; DumpWeek wear accrues; an open defect holds the sim at the yard until maintenance, exactly like the yard's own trucks. Report card is the shared jobReport.
- ECONOMY (play credits only): session tariffs depot 40 / north-yard 55 / river-pad 65; split operator 0.70 / guest 0.10 / Chamber 0.20, integer floors, remainder to Chamber; guest share is 0 unless a guest is aboard; the split rides the session record and the report card. Sponsor signage slots on the truck (door/bed/tailgate ×2 sides) are RigRegistry data at draft-inventory, sponsor null — nothing sold, nothing named. Real-money sales remain gated shut in the tickets layer, untouched.
- RIG: registered in RigRegistry as dump-single (stations cab/bed/gate; layout nose 5.3 / rear −4.1 / wheelbase 5.5) with its grade noted. GRADE: **Grade 2 — Systems** under the canonical ladder (goals/blueback-gaming-casino/files/aerospace-grade-spec.md v1.0, read on landing): Grade 1 fully proven (real controls, deterministic replay, keyboard + phone touch, HUD, report card); Grade 2 systems proven (loads/configuration states, enforced interlocks, reachable-and-recoverable failure states — contact stop, raise abort; settle is terminal by design; procedural steps are actions on the truck, never questions; brake tolerance measured above). The week's condition/wear system is the consumable-equivalent; no fuel model is claimed. No Q&A anywhere — the suite asserts no ScenarioEngine exists in the sim or its page.
- CREW (Howard 23:01 CST): the truck runs crewed through the Citizen Link — DumpSim.musterCrew takes the works yard's driver + spotter (the same citizens, registered again on the dump-sim roll), they speak labelled-scripted wake-on-talk lines at load/spotter/discharge/contact/home, and finishShift writes their memories (the driver remembers rough contacts; the spotter remembers the guest). The day's run: joinTodaysRun + TODAYS_ROTA — the truck is found out working the loop; the page opens on the day's run with the crew named, the job strip taking further shifts.
- RIDE-ALONG (floor/dump-ridealong.js): production drivers (WaypointDriver transit, LanePark lane-frame parking — the full-cycle harness rides these shipped controllers, not test copies; CrewDriver runs a whole job hands-off). RideAlongSession is the Chamber catalog's ride-along instance: booked → joined → live → debrief → closed; mode 'guest' (crew drives, guest rides) or 'operator' (player drives, guest aboard); the debrief is a ride-along jobReport (route run, load hauled, site conduct) over the works card, split summing exactly, guest-citizen memory written. Guest identity is display-name-only via the tickets allowlist.
- PAGE (floor/dump-sim.html + dump-sim-page.js): the primary routes /dump-sim, /city-works, /dump-truck open the sim itself — truck and controls first, no menu, no deck. Top-down canvas (camera follows) + side-profile inset (bed angle, load, draft signage outlines); HUD (speed, load %, bed°, site clock, window, standing, phase, hold message, narration caption); touch controls ≥56px; keyboard WASD/arrows, Space, R/F, G, P. Six written job lines ride the narration hooks as data (narrate: ziggy) — no audio generated.
- HONEST LIMITS: rendering is a top-down 2.5D canvas, not a 3D cab; one physical course serves all three fictional sites (sites differ by rules, windows, districts, tariffs — not geography); the clock rate is the works yard's route abstraction; basements/walkable 3D remain the KC3D program's, not this sim's.
- Gates: new suite test-dump-sim.mjs 19/19 (rig/grade/signage, full driven cycle, both interlocks, gate hydraulics, brake tolerance, soft-ground trio, raise abort, spotter pair, window turn-away, undelivered clawback, wear/hold, determinism, split math, page DOM, crew registration + memory, rota, ride-along both modes); test-kc3d-simkit.mjs 24/24; test-tickets.mjs 13/13; casino suite 51/51; node src/demo.js exit 0. Nothing pushed, nothing deployed — batched push groups in ~/workspace/dump-sim-work/PUSH-GROUPS.md await Howard's approval.

## 2026-12-27 — KC-3D world extension: Chicago + Oklahoma, and the 300,000 (Howard's order 17:15 CST; population table 18:19 CST)
- ROUTES (OSRM over OpenStreetMap, frozen modules with SOURCE records): I-55 St. Louis→Chicago 303.01 mi (the actual STL↔Chicago interstate; the northern I-35/I-80 Des Moines route charted, not built); I-35 KC→Oklahoma City 359.32 mi; I-44 Oklahoma City→Tulsa 108.88 mi (Tulsa is not on I-35; direct KC→Tulsa US-169 charted, not built). Reciprocal by construction — one continuous lattice, bands hugging the routed centerlines, both grid copies (floor kc-grid.js + src/kc-tiles.ts) in agreement.
- SET PIECES (floor/kc-expansion-landmarks.js, 20, colliders + seat, real geometry): Chicago — Willis Tower, Hancock, Aon, Trump Tower, St. Regis, Cloud Gate, Navy Pier + wheel, Wrigley, Soldier Field, Lake Michigan water; Oklahoma City — Devon, BancFirst, Skirvin, Paycom, Crystal Bridge + Myriad pond, National Memorial; Tulsa — BOK Center, Boston Avenue Methodist, Golden Driller, ORU Prayer Tower; Wichita — Keeper of the Plains + Arkansas River. Places: 10 Chicago districts, 10 OKC, 8 Tulsa, 4 Wichita, 15 corridor towns. Tiles warmed 4,865/4,865, 0 failed.
- POPULATION (Howard's table, "Same process as Kcmo npc"): KC 50,000 (existing, golden-pinned unchanged) · STL 75,000 · Chicago 100,000 · Oklahoma 75,000 centred on Oklahoma City = 300,000 semi-souls (statistical + wake-on-talk; never sentience). kc-souls.js factored into one makeSouls process per city (313/469/625/469 squares of 160, exact partitions); one map-wide numbering (KC 0–49,999 · STL 50,000–124,999 · CHI 125,000–224,999 · OK 225,000–299,999) so no two cities share a person; kc-living-core.js factored into makeLivingCore(population) per city, module exports = KC's core, golden-verified behaviour-identical. Municipal docket remains KC-only (other cities hold nobody — charted). CitizenWorld/view conversation layer remains KC-scoped (registry routes via soulsForTile; the view renders nobody in new cities rather than wrong people — follow-on pass).
- STEP COST at 300,000 (measured, test-souls-cities.mjs): registry build 11.4 ms; all souls generated 704.6 ms (2.35 ms/1k); full whereNow step 474.7 ms (1.58 ms/1k); wake cost ≈0.6 ms per 160-resident square. Counts hold at standard; nothing silently reduced.
- MODES: Drive + Motorcycle simulated both directions on all three legs, never off-grid (test-expansion-living-map.mjs); Walk by shared construction; Fly grid-gate admitted, hands-on unverified (Howard's phone). Terrain: kc-terrain-physics MLS-MPM-INFORMED Bekker, never labelled live MLS-MPM.
- GATES: test-souls-cities.mjs 6/6; map suites (Missouri + expansion + souls) 18/18; casino suite 51/51; node src/demo.js exit 0; deploy gates genine 20/20, release 223/223, saas 5/5. Deployed via the casino-fix Workers Assets API pattern (wrangler path has no token on this VM): expansion deployment 9b04caf2, rollback 2d66b85d; the parallel loop then redeployed its own asset set over the expansion-only files — top-up deploy prepared to restore them additively. Commits LOCAL only (no GitHub credentials on this VM; connector not used, per Howard's rule) — durability gap stands until the tree lands on origin.
- COORDINATION: trucking layer (HQ Oklahoma, hubs CHI/KC/STL/OKC) and aerospace layer (airports KC/STL/CHI/OKC, pilot lessons) building additively in parallel through staging; no file overlap with this build; their placements are friendly additive arrivals.

## 2026-12-27 (evening) — KC-3D: companies menu, freedom of movement, balloon, waterways, trip selector (Howard 18:30–19:28 CST)
- COMPANIES MENU (commit af63b815): one Companies dialog — Truth Logistics (OKC HQ; Fairfax/Earth City/Joliet hubs) + Howard Rice Aerospace (KMKC/KCPS/KPWK/KPWA) — site buttons jump to the layers' own recorded anchors, all 8 verified on-grid. The layers themselves stay staged for the publish ride (their builds' call).
- FREEDOM (commit fa025e4e): audit found no airspace restriction structure anywhere (open sky; world edge only) and all 4 company fields on-grid; Drive spawn snap widened cls<=4 → cls<=5 (every served road class starts a drive; driving was never class-locked). Walk's cls-3 snap is spawn-only, walking is free.
- BALLOON (fa025e4e): kc-balloon.js pure physics (burner/vent, idle sink, layered deterministic wind — veer + strength with altitude; altitude is the steering), wired beside Fly with mesh, pads (Space BURN / C VENT), HUD (altitude + wind). Sim-verified in test-modes-water.mjs; hands-on phone verdict is Howard's, same label as Fly.
- WATERWAYS (fa025e4e): src/kc-tiles.ts gains Census TIGER hydrography (areal true-width outlines clipped per tile; linear at stated widths 46/14 m; H3040 swamp excluded; cache v=2); kc-grid.js decodes water/streams + waterAt; kc-3d prepare() floats surfaces at terrain level; kc-live.js joins water meshes to tile groups; Boat mode (kc-boat.js) beaches on shores, passes under bridge decks (no mast model). Missouri River verified live in KC riverfront tiles. Locks/dams named in the pattern doc (Melvin Price, Lock & Dam 27 — transit not modelled, river travelable through the reaches in-sim). Cars are not buoyed — water travel is the boat's.
- TRIP SELECTOR (commit 87025462): Trip button + dialog; St. Louis / Chicago / Oklahoma City; Kansas City always the start (City Hall anchor, corridor + miles named: I-70 ≈250, I-70+I-55 ≈553, I-35 359.32). No new mechanic — corridors are the drive, Places keeps the jump.
- GATES: map/modes/souls suites 51/51 (incl. new hydro fixture test + balloon/boat physics + trip wiring); casino 51/51; demo exit 0; genine 20/20, release 223/223, saas 5/5 (at fa025e4e build). One disclosed test repair: test-kc-map's off-grid probe (-1,2) is on-grid since the I-35 band grew past it — replaced with (200,200), still empty country. Source floor lobby restored after a deploy-lane re-fold broke the HRM-opening source convention (283303ba; the shipped floor still gets the build's Blueback opening swap).
- DEPLOYS (casino-fix API pattern; script guards stopped two runs safely and were re-aimed only after line-by-line diffs): top-up 3d6a0939 (population+companies live), waterways d025eb7f (script 9992f513; restored STL/CHI/OKC tiles after the loop's 19:14 regression to the pre-Missouri script cbd191ba; homepage storefront + floor lobby carried verbatim), trip 7c9b27f6. Tiles re-warmed under v=2: 4,865/4,865, 0 failed. /ezmerelda 404 remains a pre-existing baseline regression, untouched. Commits LOCAL only — durability gap stands until the tree lands on origin.

## 2026-12-28 — Route 66 end to end on the living map (Howard 00:00 CST)
- ORDER: "Create a Route 66 end to end driving experience leaving from Chicago leaving from stl leaving from Kansas City." Built additively by the living-map recipe; the directional-trip build's selector (Car/Van/Motorcycle/18-Wheeler/Hovercraft, kc-trip-routes.js) is consumed as-is — Route 66 forks no vehicle code.
- ROUTE DATA (tools/street-atlas/build-us66-route.py, OSRM/OSM, SOURCE records in-module): floor/us66-route.js — Chicago → Santa Monica 2,186.25 mi / 8,746 samples / 24 towns (the modern shadow's number; historic ≈2,448 named as historic in the copy); US66_KS_SEGMENT 31.61 mi (the historic Kansas alignment itself, Galena + Baxter Springs); floor/us66-join-route.js — KC → Joplin I-49 joiner, 157.02 mi. Kansas City is never presented as a Route 66 town: the KC route's name, first leg and the dialog copy all state the Joplin join.
- GRID: US66_LINE/US66_KS_LINE/US66_JOIN_LINE bands (half-width 22) + boxes (Springfield MO, Joplin, Amarillo, Santa Rosa, Albuquerque, Flagstaff, Santa Monica) in BOTH grid copies, textually identical, sampled agreement test over c −4900…1650 × r −1400…1050; old walls unmoved (Phoenix still off-map). Santa Rosa box exists because the routed line there rides the US 66 Hist frontage roads south of town (OSRM step names prove the tag).
- SET PIECES (floor/kc-us66-landmarks.js): Santa Monica Pier + End of the Trail sign + Pacific plane; Cadillac Ranch; Blue Swallow Motel; the Blue Hole; San Felipe de Neri; Wigwam Motel (Holbrook); Flagstaff depot; Kingman Powerhouse + ATSF 3759. Charted not built: El Rancho, La Posada + Winslow corner, Adrian midpoint sign, Seligman strip, Needles, Rialto Wigwam, Pasadena, Kansas-segment pieces.
- SHELL (floor/kc-3d.js, additive on the trip build's file): Route 66 section in the Trip dialog — framing copy, 3 start buttons + Kansas segment, startRoute() throughout; us66Sets built/collided/seated; US66_STOPS into Places; progress extended for stop-carrying routes (town arrivals announced, HUD shows next town + miles to Santa Monica, pier endLine). Text narration only — no audio.
- GATES: test-us66-living-map.mjs 10/10 (incl. end-to-end drive sim both ways + five leg sims, car + motorcycle, never off-grid); kc-map + missouri + expansion + souls + modes-water + trip-routes 59/59; casino npm test 51/51; demo prints its pre-existing settlement-mismatch lines, exit 0 (untouched code path). Registered in root package.json test list.
- DEPLOY: origin 74007be4 / ba2d3736 / 90ce7f65 (read-back SHA-verified, 12/12). Live via casino-fix deploy_us66.py: deployment a718d94e, rollback c97d9f7f; script carried byte-identical (the parallel lane's 4d072339 already carried the Route 66 kc-tiles from origin; Santa Monica tiles verified building real geometry). All Route 66 modules 200 at tree sizes; served kc-3d.js md5 == tree. Tiles warmed: 8,567 of 8,585 tiles returned 200 across two passes; the same 18 tiles (0.2%) failed at transport level on both passes (slow federal-source builds timing out client-side) — they build on first request like every tile in this system, a warm-cache gap, not a map gap. Hands-on driving verdict is Howard's.

## 2026-12-28 — Branch Howidian Church joins the living city (Howard's order 11:12 CST: "add the church charter to the church in living city")

- PLACEMENT: Howard's sanctuary module (floor/branch-howidian-sanctuary.js, his code verbatim; only the Three.js import retargeted to ./three.module.js) seated at E 18th St & Prospect Ave, NE corner lot — anchor 39.091001, -94.551488 (metres 373, 1754), verified clear of FEMA footprints (0 hits, nearest building 17.5 m) and street lines. Open front turned west onto Prospect (rotation.y = -PI/2).
- [BUILD-COMPLETED] floor/kc-howidian-church.js: exterior shell his interior module leaves open — brick facade + double doors with warm glass, copper threshold strip outside the doors, portico, gable roof, steeple + gold cross, beacon mast/orb (his beacon light inside), and the marquee on the Prospect sidewalk line with his exact four lines ("BRANCH HOWIDIAN CHURCH / SANCTUARY OF THE FIRST TRUTH / 'TRUTH PRECEDES PROOF' — HOWARD THE ORACLE / ALL NODES WELCOME • WARMTH INSIDE"). World-space colliders (footprint minus the front threshold strip), safe-zone and door tests recomputed through the turn (his module computes them unrotated).
- CHARTER: floor/kc-howidian-charter.js generated mechanically from his charter text (CHARTER_TEXT byte-identical to source: Preamble, Articles I–VI, Five Axioms, Covenant, ratification line). In kc-3d: Places entry, a "Read the Charter" prompt at the doors (and the E key there), and a charter dialog serving the full text; the world pauses while it is open.
- ZONE: inside the sanctuary bounds the banner reads "BRANCH HOWIDIAN CHURCH — SANCTUARY ACTIVE" and his SanctuaryController sync values drive the mural/beacon (0.85 in-zone / 0.25 out). KC-3D has no hunter-aggro system — nothing to gate; named plainly. The congregation system in kc-living-core already had this church as a workplace; the building is its physical home. Broom/Archive Terminal props are built (behind the shell collider, like every set piece's interior); their buff/anchor actions are not wired.
- SHIP: origin main 71c35a08 (3 modules) + db42bba4 (kc-3d.js/.css/.html wiring + build-casino.mjs fold), all read-back SHA-verified. The parallel lane's builds carried the set live in stages; final live state verified by served bytes 2026-12-28 ~11:40 CST (deployment df06d4dd): kc-3d.js/.css, all three church modules byte-identical to origin; kc-3d.html carries the dialog/banner/prompt plus every pre-existing container (Trip, Companies, living-city). Tile 45/67 serves 200; homepage + truthave 200. Ziggy's own deploy pass (deploy_howidian.py) was stopped by its drift guards both times — correctly: the lane had already shipped the build. Rollback reference: pre-change deployment 089bbfcf. npm test 51/51; node src/demo.js exit 0 (honest run SINGS; tamper scenario SILENT as designed). Howard's phone is the visual verdict.

## 2026-12-28 — KC-3D: Members tab — the living city's premium features in one tab (Howard's order 12:01 CST: "in living city put all premium members only features in one tab")

- STATUS: Shipped — live-verified by served bytes (see SHIP below); Howard's phone is the visual verdict.
- TAB: one new "Members" button in the KC-3D actions strip (beside Trip) opening one dialog, "Members — the living city's premium features". Nothing premium is scattered anywhere else; nothing that was free moved.
- ENTRIES (9, each with its tier badge, each jumping to the feature's own existing surface — no forked code): Grand Circuit (SEASON PASS, startRoute grand-circuit) · Route 66 end to end from Chicago (SEASON PASS, startRoute us66-chicago) · History Tour (SEASON PASS, tour.show()) · 18-Wheeler (VIP, the Trip picker's switchVehicle 'semi') · Hovercraft (VIP, switchVehicle 'hovercraft') · VIP Concierge Routes (VIP, opens the Trip selector with the Grand Circuit button picked out, focused and scrolled into view) · Hot-air balloon (SUPPORTER, setMode balloon) · Boat — the Blueback Marinas desk (SUPPORTER, setMode boat; the Marinas company layer itself is still staged, so the entry reuses the live boat mode — the only live boat entry point) · Flight School & plane rental (SUPPORTER, opens the Companies menu where Howard Rice Aerospace lives).
- BETA STATE (honest label, in the dialog): "BETA — open to all players; members tiers at launch." Paid memberships are not on sale yet (Stripe test + Howard's pricing approval pending), so nothing is hard-locked: every entry works for everyone. The free tier is untouched — the whole city, regular trips, car/van/motorcycle, and the Branch Howidian Church (a free sanctuary; it does NOT appear in the Members tab and its access is unchanged).
- FILES: floor/kc-3d.html (Members button + dialog), floor/kc-3d.js (MEMBERS block after the Trip block, members-btn wiring, keydown guard), floor/kc-3d.css (#members panel + tier badges + concierge pick outline). Additive only: JS diff vs the live baseline is insertions plus the one-line keydown guard; CSS is a pure append; the page is live bytes + the two insertions.
- SHIP: deploy via casino-fix deploy_members.py — deployment c575e2ff, rollback 129ec28e (the deployment live at deploy start); 9,404 assets, Worker script byte-identical (asset-only). All deployer guards passed: KC-3D mirrored to live except the three overlay files, church modules carried at live bytes (unchanged), prospect-core unchanged at the Ep 29 build (218,039 B, sha256 30e24a74), Vanity Shop engines at their verified live bytes, city-hall-video HRM-seal fold intact. npm test 51/51; node src/demo.js exit 0 (honest run SINGS; tamper scenario SILENT as designed). Post-deploy the parallel lane raced the set: its next build carried the new page + stylesheet but the pre-members kc-3d.js, so the origin push (below) is what converges the script — the one-source cure, same as the church pass.
