# v103 — London artery completion candidate and I-70 paired-direction coverage gaps (2026-12-28 CST)

**Reserve only.** Parent 944653c2eaf9effd594c22900b32701dc5e92418, main observed 26e9d8355c2e000f3901b760a326d3f97c985150; no main, public boundary or production mutation. 114/114 top-level atlas entries identical to main 8d458c7e3d1f57eb7161152016daa184ecbc1c3d. Live homepage, /health and /build.json could not be retrieved read-only; no claim of public outage or current public build. Latest production Cloudflare [52424200755](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424200755) and Azure [52424200824](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424200824) failed; prior v102 [graphics gate 52424194768](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424194768) passed generic checks.

## London first

Replayed pinned Dec 24 2026 Geofabrik Greater London OSM extract evidence (SHA256 e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289, [ODbL 1.0 and attribution](https://www.openstreetmap.org/copyright)). The earlier v90 independent OGR verification covered all 104 ways and 372 raw vertices; this pass uses those stored exact coordinates, no new raw binary. Of 104 screened ways, 32 are already in reserve v102; 35 remaining in-box public surface geometry candidates have no flagged access, conditional bus/PSV, construction, layer, bridge/tunnel, maxheight, covered or unspecified note tags under the conservative screen. 37 held for those flags or underpass review. Even selected source one-way/lane details are **not** enforced; no road-deck, lane, access, legal route, width or clearance result claimed. No projected intersection found against current source-bridge flagged segments for selected ways; absence of intersection does not validate levels.

| Existing identity / source spelling | Ways | Exact edges | Game-local m | Source centerline HUD before → after |
|---|---:|---:|---:|---:|
| Lombard Street | 1 | 2 | 51.987 | 6/6 → 6/6 |
| Victoria Embankment | 3 | 9 | 53.149 | 27/27 → 27/27 |
| York Road | 5 | 13 | 101.550 | 39/39 → 39/39 |
| Byward Street | 1 | 7 | 87.672 | 16/21 → 21/21 |
| Saint Margaret Street | 1 | 1 | 5.510 | 0/3 → 3/3 |
| Waterloo Road | 3 | 4 | 33.777 | 12/12 → 12/12 |
| Aldwych | 3 | 6 | 70.419 | 4/18 → 18/18 |
| Strand | 9 | 32 | 327.039 | 24/96 → 96/96 |
| Cannon Street | 5 | 10 | 65.633 | 30/30 → 30/30 |
| Addington Street | 1 | 8 | 26.898 | 21/24 → 24/24 |
| Crucifix Lane | 1 | 3 | 77.680 | 0/9 → 9/9 |
| Broad Sanctuary | 1 | 2 | 11.347 | 6/6 → 6/6 |
| Druid Street | 1 | 7 | 112.559 | 10/21 → 21/21 |
| **Total** | **35** | **104** | **1025.221** | **195/312 → 312/312** |

All 35 IDs in [source manifest](sources/london-v103-arterial-batch.json) and [actual inventory overlay](v103-london-arterial-overlay.csv) carry original source URLs, source timestamps, names, street key and WGS84 vertices. All 13 identities already bundled in canonical main; Saint Margaret Street is a source spelling of the canonical St. Margaret Street, never a new identity. Each new edge exists exactly once in reserve local geometry. Records 7,341 → 7,445, all previous geometry retained. 22,011 old source quarter/mid/three-quarter HUD control samples replayed with **zero label regressions**. 312 new centerline samples return intended labels and correct numerical coordinates. Four additional cross-name exact-coordinate records (711 → 715) including Strand/Duncannon Street, Strand/Charing Cross, Strand/Trafalgar Square and Druid Street/Brunswick Court; existing Bridge Street/Parliament Street coordinate now also includes Saint Margaret Street. Records indicate coordinate coincidence, no grade-safe junction or routing validation. 9m geometry is renderer default, not measured road width.

Reproduce `node deploy/test-street-v103-arterial.mjs --full`. Exact short regression body in V8 passed (469 local + 21,542 far screened controls); separately completed full 22,011 before/after controls. No local Node/WebGL executable or physical device available (executor failed). New strictly head-scoped, read-only PR workflow `Street v103 reserve verification` attempts exact Node regression, sequential root/release/SaaS/build checks and local browser and audio. Browser test uses disposable local store, offline origin, real desktop/mobile-viewport Chromium and simulated coordinate placement followed by keyboard/touch Strand→Charing Cross walking. This evidence is pending until workflow results; no claim of tested driving or physical-device audio.

## Missouri I-70 entire reference grid — new gap ledger

Crosswalked every one of the v93 1,002 MoDOT averaged WGS84 route references against the archived v75 coincident E/W projection rows by exact mile. 505/1,002 have retained paired-direction references (504 distinct TIGER adjacent source IDs; 1 same-ID hold); 497 have no v75 pair. 99 runs of absent paired reference. Each retained paired row is within 25 m of nearest named TIGER primary edge; 26 unpaired rows exceed 25 m. Gaps at each 25-mile band:

| Reference mile band | All | Paired | Distinct-ID eligible geometry review | Missing pair | Same-ID held |
|---|---:|---:|---:|---:|---:|
| 0–25 | 100 | 21 | 21 | 79 | 0 |
| 25–50 | 100 | 49 | 49 | 51 | 0 |
| 50–75 | 100 | 68 | 68 | 32 | 0 |
| 75–100 | 100 | 73 | 73 | 27 | 0 |
| 100–125 | 100 | 60 | 59 | 40 | 1 |
| 125–150 | 100 | 58 | 58 | 42 | 0 |
| 150–175 | 100 | 71 | 71 | 29 | 0 |
| 175–200 | 100 | 66 | 66 | 34 | 0 |
| 200–225 | 100 | 33 | 33 | 67 | 0 |
| 225–250 | 100 | 6 | 6 | 94 | 0 |
| 250–275 | 2 | 0 | 0 | 2 | 0 |
Longest missing-pair run 233.75–250.06 reference miles (67 samples, maximum nearest TIGER offset 69.042 m); next 0–9.50 (39 samples, maximum 27.539 m). This objectively identifies end-of-corridor evidence gaps while all 1,002 averaged reference points remain in existing inventory. Full 99-run table in source manifest. Never treat absent dual-direction qualification as missing roads, or eligible references as safe spawn or route; no Genine activation, grade, direction legality, safe spawn or runtime promotion. The v90 exact-coordinate graph across 12 counties (113,937 edges), statewide 115-county water layers, national mixed-vintage archives and prior terrain/rail provenance remain unchanged.

## Main ledger and other areas

Replayed numerical coordinate conversion of the raw top-level ten CSVs (not deduplicated canonical ledger and not all metro packs). 6083 CSV rows with finite WGS84 and reversible frame math; maximum 1.3877787807814457e-17 degrees numerical roundtrip. I-70 single ledger row uses KC numerical frame only. No new city runtime integration or physical accuracy conclusion. Previously established per-scene evidence carries forward from [50 nonadditive associations](us-regions/mo-50000-benchmark-v100.json).

Main v76 canonical inventory: **9,581** identified, 1,047 bundled, 6,560 bundled or source sampled, 1,075 historically gameplay sampled, 8,506 not sampled; London 976, KC 7,672, STL 168, Columbia 149, Jefferson City 115, I-70 1, Anchorage 61, Cape Town 224, Dubai 132, Tokyo 83. 419 short of 10,000, 10,419 short of 20,000. New distinct identities, new bundled identities and new gameplay-verified identities in this pass all zero; 13 existing identities receive exact source edges in reserve. Missouri 7,014/50,000 (42,986 gap), 203,276 screened statewide candidates and 34,047 outside London candidates remain excluded. National mixed-vintage archive count 3,144 remains unchanged. No new raw data acquisition possible this pass because executor connection failed. No real player GPS, fictional road count, or unapproved playable boundary. No cost or production tests authorized by this branch. Production workflow triggers verified on parent; only main or manual deploy, no exact reserve match. PR scope only nondeploying graphics and newly scoped test workflow. Cross-workstream separation preserved.
