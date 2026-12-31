# The Things We Keep — original dining furniture contact (reserve only)

**Run:** December 30, 2026 (Central). **Pinned main base:** `122ee2407c74b62298b9705fc6aad152db738ba2`. Later main at inspection `240f0d6a44e339e8cb27f387fc0cc111184cfa1e` has the same keep-view.js blob `4115f24ef7948c64c0450ded06ffeb22ed13cc14`. The candidate changes only one decorative switch case in the existing game's renderer plus this evidence directory. The earlier floor-finish candidate `realism/keep-floor-finishes-20261225-1347` (b74d40af27fe635bac75581798e41ef7d84b3e77) is preserved, not merged or retested here. No map/runtime, collision, shared character, geo, asset ingestion, save, story, mission, narration, controls, account, casino, routes, builds, or workflow changes.

## Native geometry and provenance

All three original variants occur in the authored 13-house roster: Tale 1 kitchen (table), Tale 6 dining room (table-full), and Tale 10 dining room (table-six). These are authored fictional scene objects, not verified real-world furnishings or geographic data. The current primitive table had just two centerline legs which could tip, a 5 mm floor penetration, 25 mm overlap into tabletop, and (where set) six 10 mm floating plates.

| Property | Baseline | Candidate |
|---|---:|---:|
| Width × depth (metres) | 1.60 × 0.90 | unchanged |
| Top height | 780 mm | 760 mm |
| Top thickness | 60 mm | 60 mm |
| Square support legs per table | 2 | 4 |
| Leg cross-section | 60 × 60 mm | unchanged |
| Leg/floor signed gap | −5 mm | 0 mm |
| Leg/top overlap | 25 mm | 0 mm |
| Plate underside gap where present | 10 mm | 0 mm |
| Plates (Tales 6 & 10) | 6 each | same x/z and count |
| Unset table triangles / meshes | 36 / 3 | 60 / 5 |
| Set table triangles / meshes | 372 / 9 | 396 / 11 |

Metric reference: Furniture Industry Research Association, *Furniture Design Toolkit for Domestic Furniture*, p.62, https://fira-website.files.svdcdn.com/production/images/bookshop/Furniture-Design-Toolkit-for-Domestic-Furniture.pdf#page=62 (consulted Dec 30, 2026). The cited general domestic table height recommendation is 740 mm ± 20 mm; 760 mm is its upper end, and minimizes change to the existing 780 mm authored table. This is a dimensional reference only, not a copied design or imported photo.

Original procedural boxes and cylinders are already used by this game. Candidate uses the existing shared geometry and existing dark wood (roughness .7, metalness .02), white plate (roughness .5, metalness .02), renderer and lighting; no additional texture, mesh file, external asset, material or licensing obligation. No new content download or spend. Native Three.js Box3 world-space checks prove four legs, floor/top contact, footprint containment, actual solid-floor span, six plates where authored, unchanged width/depth and plate x/z, with tolerance 1e-6 m. All 3 model variants fail the complete contact check on the baseline, pass after. The actual geometry is not a structural-load simulation. Climbable platforms remain separate and untouched.

**Quality budget:** +24 triangles and +2 mesh submissions at most per visible table, same shared geometry and material cache. Common geometry for all existing tiers; no textures, LOD assets, or new allocations beyond the added two meshes. Actual tests use the title's low tier with primitive characters (the existing desktop vs mobile shadow policy remains active). No claim that high/ultra character modules, WebGPU, hardware FPS, complete engine adoption, photorealism or map recovery were tested.

## Evidence and reproduction

See browser.json for all native transformed geometry measurements, gameplay-state evidence, and diagnostic view draw counters. The paired JPEGs have actual local title gameplay and fixed diagnostic detail in the existing authored Tale 6 scene. The detail pass uses fixed camera/lighting per viewport with unchanged world geometry; it is not a claim about appearance under gameplay lighting. Real keyboard and emulated CDP touchscreen input, release/settle, pause and resume, tested in isolated localStorage context, original app's real page with no network to external services. Both variants render WebGL2 via software SwiftShader; Chromium 141.0.7390.0 from a cached @sparticuz/chromium package, Three 0.170.0 from cached package; no dependency added to the repository. Audio explicitly muted; no audible playback claim. No physical mobile handset or hardware benchmark.

To rerun: stage the existing pinned app dependencies and the build-generated pinned Three module, save the base source at a separate path via git show, then run:
```sh
python docs/realism-evidence/2026-12-30-keep-table/browser-pair.py . /path/to/base/keep-view.js axiom0-casino/floor/keep-view.js /path/to/evidence
node --test test-keep.mjs
```
Set CHROMIUM to a local Chromium executable (and its required library path) if not /usr/bin/chromium. The test intentionally asserts the verified baseline defect, then asserts the candidate correction; no silently mocked geometry. The exact Git blob of base/candidate and SHA256 of evidence are recorded. The actual title's 5 native regression tests pass both variants, including 26 winning story tapes (13 houses × 2 starts), non-winning idle, authored dialogue/book parity and shipping references. Core sandbox 23/23 and demo exit 0; witness sang for unmodified records and fell silent for tampered export. Nested `npm test` executed 49/51 on this partial exact-source checkout: outdated expected opening-poster string vs current /media/opening-poster.webp, and absent large photo-i70-keyart.js fixture in this partial checkout (not a verified source defect). The candidate never touched those paths. Full build, complete nested asset audit, CI, full physical-device and map boot gates remain unverified. Reserve / HOLD, no main merge or production deployment.

## Production observations, independent of this isolated candidate

Read-only main/branch/PR/workflow inspection. At initial check main `122ee2407c...` had failed Worker https://github.com/therealstablegenius/blueback-gaming/actions/runs/52880312781 and Azure https://github.com/therealstablegenius/blueback-gaming/actions/runs/52880312799; monitor https://github.com/therealstablegenius/blueback-gaming/actions/runs/52881874914 succeeded. Main subsequently advanced with vendored Three and both pipelines were independently running (Worker 52882281229, Azure 52882281207). Monitor success is not a playable-map test. Live URL fetch through web search unavailable; no independent full live boot claim. Map-worker workflow confirmed disabled_manually. No action taken on active deploys; no overlapping deployment initiated here.

Final paired browser results: 4/4 cases (2 baseline, 2 candidate), native geometry: 3/3 variants corrected on each device. Desktop fixed diagnostic calls 21→23, triangles 494→518; touch calls 20→22, triangles 482→506. Keyboard displacement 1.096 m in each; emulated touch 2.000 m baseline and 1.604 m candidate under variable real wall-clock frame pacing; the control and release checks passed, not a claimed equal-tick benchmark. All 4 scenarios had zero page errors, failed requests, blocked requests or warnings. Gameplay-state fixture remained house 6, 0% clean, 0 truths, idx 5; no save mutation asserted beyond those verified fields.
