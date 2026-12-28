# ATC specialist — miniature traffic crossing workshop (2026-12-27 19:58 CST)
**Reserve only.** Exact school source parent 194eb8022aa24a0db9316f13481be3345e9e14d1. Main read 9e386cb87c7c1258fbe5769546581cd405aae843 (Cloudflare 52201934791 success, Azure 52201934787 failure); 19:56 CST production manifest returned 87025462d75604ddaa5ab0a333855157bc9e61e0 (built 01:31:54Z), different from current main. This is an observed snapshot, not a deployment-failure assertion. School QA 52068503543 failure and isolated school deployment 52068503539 success. No production merge, upload, configuration change, credential/data access or deployment. Prior workflow audit at 507fb0c2 and exact school ref found deploy jobs restricted to main or exact school release branch; compare main since then showed no workflow changes. Candidate modifies only school menu, isolated workshop and dated evidence. Draft school navigation overlaps other independent candidates; reconcile under separately verified release, never bundle automatically.

## Baseline and design
Independent ATC specialist reviewed exact school code and executed the defect reproduction before implementation (separate read-only review). The current primary school entry uses generic practice3d: three draggable plane models, static designated targets. Exact function moveTo accepts A dragged over B at x=0,z=7, reports contacts=0; dragging both into (-8,-5) and completing goal for B also succeeds. This is a code-level reproduced defect, not an observed live collision. Existing replay module has three offline seven-sample paths and gap-preservation; leave that and the original placement room available. Draft #283 covers replay, #218 live aircraft, #351 preflight; no overlap with their model or provider files. No actual clearance, real airport, real aircraft limits or callsigns.

New primary school menu entrance opens an original tabletop board with two rolling airplane miniatures, actual animated gate arms, physical request levers, separate synthetic sample indicators, overhead/angled camera and local status. Reuses existing Blueback motor-pool procedural plane mesh (unmodified original asset; no OEM scan, no purchases). Entire environment is new procedural geometry: roughness/metalness materials, contrasting tabletop paths/rails, switches and lamps, hemisphere+directional lights, artist-selected exposure. No HDR, GI, real reflection, shadow quality or photorealistic claim. Keyboard and touch controls wired in code, alternate step mode for reduced motion, hidden-tab pause, reload required on GL context loss, local opt-in narration/transcript fallback, no autoplay or remote provider. No Q&A or scoring. In-memory state only; no student data, persistent records, live sensor, network, business logic or normal game integration. Airport worlds/Sky Run candidate mapping only.

## Requirements, verification and assumptions
| Requirement | Evidence and result |
|---|---|
| R1 exclusive gate; no coincident virtual crossing | Integer coordinate p in [-72,72], quarter-board-unit per tick. Shared zone strictly between p=-24 and +24; single owner granted FIFO at entry. Original plane scale .30; local model maximum axis span 3.35400009 units. 18,816 admissible discrete pairs of measured mesh AABBs checked analytically; minimum horizontal gap 2.93699999 board units. Continuous swept contact, gate/plane collision, friction, real wingspan and braking not validated. |
| R2 missing observations do not create fake movement | Link fault freezes that miniature and retains exclusive owner if occupied; stale after 12 logical ticks, sample lamp suppressed; simulation ground-truth model remains clearly labeled. Restore alone never moves model; fresh explicit request needed. Synthetic fault only; no inference about real data quality or altitude. |
| R3 deterministic replay and bounded execution | 60 Hz logical tick, one integer movement step, FIFO order; equivalent differently batched input sequence deep-equal. 32 seeded action sequences × 800 ticks preserve invariant; max 60 ticks/API batch, six render-loop catch-up steps; 18,000-tick reset boundary. Two queued moves complete in exactly 192 logical ticks. Not a certified real-time scheduler or ATC procedure. |
| R4 interaction, UI and recovery | Actual Three.js scene geometry transforms, lever and indicator state, disposal and static linked HTML tested. Keyboard/touch, reduced-motion, context loss/no-WebGL and narration are source-wired but **not exercised in a browser this run**. Chromium wrapper exits 127 because /usr/lib/chromium/chromium absent; Playwright bundled executable missing too. No screenshots, rendered frames, input latency, audio listening or device claims. Reproduction script included; execute once a browser is available. |
| R5 preserve gameplay/assessment | 38 inherited school workflow tests passed; no normal game files, real-data paths, betting, wallet, authentication, RNG, multiplayer, audio global state or assessment curriculum edited. Full repo and shared device/graphics tests not executed; release held. |
 
Official engineering sources: ASAM OSI 3.8.0 (19 May 2026) https://www.asam.net/standards/detail/osi/ — conceptual distinction between ideal modeled state and obtained sensor data; not an OSI/protobuf implementation, no external schema/library copied or licensed. NASA-STD-7009B Change 1 active (2024-03-05) https://standards.nasa.gov/standard/nasa/nasa-std-7009 — bounded intended use, verification and evidence, no formal certification. W3C C39 https://www.w3.org/WAI/WCAG22/Techniques/css/C39.html — reduced-motion approach, not WCAG conformance. No actual physical/operational validation, no formal standards acceptance. See 27-entry coverage matrix; only this row advanced and other entries carried forward.

## Reproduce
Use exact school checkout and existing project dependencies (Three 0.170.0, acorn 8.19.2 from offline npm cache). 71 exact source blobs fetched/verified against Git SHA; source school build passed in isolated subset. Existing school builder generates 23 specialist rooms and five bonus configurations. Run:
```
node school-simulators/build.mjs
node --test school-simulators/immersive.test.mjs school-simulators/atc-workshop/atc-crossing.test.mjs
node school-simulators/atc-workshop/atc-crossing-bench.mjs
BASELINE_PREVIEW=/path/to/unmodified/dist-school-preview CHROMIUM_EXECUTABLE=/path/to/chromium python docs/engineering/evidence/atc-crossing-20261227/browser-test.py
```
49/49 tests pass (38 inherited, 11 new, including one reproducing the baseline defect); actual Three geometry built in Node, no renderer. CPU-only synthetic benchmark 300 independent samples of 200 step calls (192 active + 8 completed), 80 warmups, Node 24.24.0 virtual AMD EPYC 9V74 x64 Linux; p50/p95/p99 0.02683/0.07370/0.24759 ms per batch. No GPU, real-device, browser memory/GC, loading, input-to-photon or 60 FPS claim; resolution N/A for Node, future desktop 1280×800 and mobile emulated 390×844 DPR1. No commercial side-by-side timing. Evidence in same dated directory. Browser attempt failed before navigation; script intentionally not counted as passed.

## Dated comparative industry scorecard
Commercial released PC example: developer FeelThere's [Tower! Simulator 3](https://feelthere.com/shop/tower-simulator-3/) (page describes update 9 dated Dec 14 2026) documents a detailed 3D tower, real-world airport scenes, dynamic lighting, voice input and multiplayer. Feature comparison only; no purchase, asset/interface imitation or actual benchmark on commercial title. Scores 0 absent, 1 basic, 2 bounded capability demonstrated, 3 measured comparable leading implementation, U unverified.

| Area | Exact baseline → reserve | Industry relationship |
|---|---|---|
| Visual fidelity, original model/detail, environment | 1→1; original aircraft mesh plus board equipment, PBR material definitions | Below documented detailed real-world commercial airports; no rendered comparative score |
| Lighting, camera, atmosphere | 1→1; authored lighting and two presets in code; no live rendering | Below documented dynamic lighting / multi-view tower; quantitative U |
| Animation / characters | 1→2: model transforms/gate/lever verified in Node; no humans | Below full tower operations; actual motion appearance U |
| Game-feel and task depth | 1→2: collision defect reproduced, competing requests and explicit fault recovery model tested | Below scope of commercial airport operations; model correctness verified internally only |
| Input latency and frame times | U→U: CPU batch timing only; no rendering or physical touch | U |
| Load and memory | U→U: isolated build passes, no browser measurement | U |
| Desktop/mobile controls | 1→1: supported keys and tap controls wired; not executed | U |
| Onboarding/navigation/legibility | 1→1: primary link, legacy links and text checked; visual readability U | U |
| Accessibility/reduced motion | 1→1: explicit step/no-animation option, labels and keyboard code; actual assistive technology U | U |
| Audio | U→U: optional local voice fallback source; no listening | U |
| Save/recovery | 0→1: local reset and explicit context-loss halt in source; no storage; browser recovery U | U |
| Network/multiplayer | 0→0: intentionally offline | Below documented multiplayer, outside school scope |
| Reliability | 1→2: verified 49 tests, deterministic integer positions, geometry invariants; full gates U | U commercial equivalent |
| Real-world map fidelity | N/A: fictional abstract teaching board | Below documented real-world locations by design; not comparable |
| Casino demo/receipt clarity | N/A: school, no wagering/payment | Not assessed |

No outperforming or comparable industry metric claimed. Next: actual rendered browser/device screens, physical controls and input recovery, visual polish, teacher review, no-world-regression and independently isolated release gate.

## Portfolio and coordination
Re-read both roster and SimKit contracts from prior reserve and exact school branch. 110 distinct relative non-fragment lobby links observed (not 110 games); prior inventory 105 under preceding extraction. Read-only HTTP checked 16 actual route shells 200 plus manifest; four guessed paths 404 are noncanonical, not outages: actual linked casino-floor/#/floor, #/hallway, Killa City, classic cabinet, dominoes and poker resolved 200. No bets, private accounts, audio playback, live flight calls or player locations. Browser render unavailable. Keep #283 separate, coordinate school build link with all open simulator branches, ordinary game integration pending. Next oldest eligible specialist barber; four adult/restricted public-room exclusions carry forward. No cost incurred.
