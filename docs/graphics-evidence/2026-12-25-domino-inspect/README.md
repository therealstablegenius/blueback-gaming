# Domino public-room chain inspector — 2026-12-25 (CST)
## Scope and current baseline
Main 36162411ee9fd03e4fa3a416cab8d7ee4e1995c9, live /room?game=dominoes HTTP 200 and its room.js build id 36162411ee9f; live /room.css blob matches git e54933e41f9f2a9c9e486499f0a4f83042d449ef. Lobby HTTP 200, 92 distinct root-relative hrefs; availability only. Prior full coverage matrix [here](../2026-12-25-bullet-cab/portfolio.md) remains authoritative for historical results and unverified coverage. Today's rotation is this public practice room only, not the separate 3D casino floor mode.

Source: double-six draw dominoes, canonical pips, local AI and invitation rooms, wrapped chain, public board and private hand projections. Previous broad draft [#177](https://github.com/therealstablegenius/blueback-gaming/pull/177) passed its historical two-profile fixture and common graphics gate; isolate and strengthen the room-only subset, leaving Diesel/driver changes and all other table modes unaffected. New: reversible overview/inspect, 108px large tiles, readable public end summary, direct left/right jumps, retained scroll and focus, pin viewed end when chain grows, clear on room change. Original CSS/DOM; no third-party assets, audio, new server or API actions. Existing rules, scores, wallet, payouts, auth, RNG, network protocol, 3D floor, Ezmerelda, cards and doors unchanged. #177 must reconcile room changes before broader merge.

## Reference and comparison
[Tabletopia platform](https://tabletopia.com/about) documents 2,500+ board games, setup/turn handling and browser/mobile support; [official camera/object controls](https://help.tabletopia.com/knowledge-base/actions-with-game-objects/) documents pan, zoom, rotation and saved views. Blueback differs (rules-authoritative practice games); no direct benchmark run on the reference, no matched hardware/settings. Below documented breadth for general cameras, tabletop authoring and catalog; actual fidelity, inputs, latency, FPS, network, reliability and onboarding comparative classification **unverified**. No outperforming/comparable labels.

Score criteria: 0 broken; 1 rudimentary; 2 functional basic; 3 polished with scoped repeatable evidence; 4 independently verified high-fidelity/robust on target devices; 5 verified leading against matched released references. U = insufficient evidence, not zero; no aggregate with missing axes. 
| Rubric | Baseline (source/limited prior result) | Candidate acceptance |
|---|---|---|
| Material fidelity / geometry | 2 / 2 (CSS representations, not calibrated PBR 3D) | unchanged; no visual fidelity claim |
| Lighting, indirect, shadows, reflections, atmosphere | 1 (CSS shading only) | unchanged |
| Characters / anatomy / motion | U (not inspected) | unchanged |
| Camera / staging | 1 (wrapped chain) | 2 if reversible inspection, endpoints, growth and reset proven |
| Game feel / input | 2 (public selection; prior paired guest turn) | 3 only scoped keyboard/touch fixture and two-seat sync if passed |
| UI legibility | 2 (prior pips/compact layout) | 3 scoped if larger chain and no horizontal document overflow proven, focus retained |
| Frame pacing / load / memory / scalability | U | U; no FPS or memory inference from DOM assertions |
| Polish / regression safety | 2 historical local gate | 3 only scoped if exact-head suites and desktop/mobile cases pass |
Gameplay depth, navigation/onboarding, accessibility assistive tech, physical audio, save/recovery and live network behavior U beyond tested local source/fixture; do not claim physical phone/controller or actual listening. Real-world map fidelity and paid receipt flow not applicable to this non-wager practice room, separately tracked in portfolio.

## Reproduction
Run the isolated workflow, pinned same JS/CSS baseline against exact current built shell and a 20-tile continuous unique chain; actual local two guest clients join and play one tile before synthetic board injection. Capture 12 before/overview/inspect screenshots (4 profiles × 3), report widths, end travel, focus, state and zero inspector action requests. Profiles: headless Chromium, desktop 960×640 normal and reduced, 390×844 touch reduced, 844×390 touch normal, DPR 1; software SwiftShader, CI CPU model recorded in job. Screenshots are captured by test, not physical display captures. No remote private accounts, purchases, wagers, physical locations or real production room writes. Browser blocks external requests, media and sockets: local HTTP polling only, no actual listening or real internet network measurement. Full build, release, SaaS, existing graphics gate and scoped browser suite required. Release only if safe on current main; record results in PR; physical device/AT/live multiplayer coverage remains outstanding.

## Executed candidate evidence, 13:55 CST
Exact candidate ce9461a542b9243e05075f59ef41d3af1e60e5b7. [Successful workflow 51839026508](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51839026508); [12 paired screenshots and report artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51839026508/artifacts/17869147129). Downloaded and inspected portrait before/after, landscape and desktop after. CPU AMD EPYC 9V45, 4 exposed vCPUs, Ubuntu CI; headless Chromium software rendering, DPR 1. No real GPU, phone, listening or FPS/latency/memory claim.
| Viewport (CSS px) | Tile width baseline → inspect | Pip size | Right-end scroll before → after chain grows | Document x overflow |
|---|---|---|---|---|
| 960×640 normal | 88 → 108 (+22.7%) | 7 → 9 | 1413 → 1528, exact end | 0 |
| 960×640 reduced | 88 → 108 | 7 → 9 | 1413 → 1528, exact end | 0 |
| 390×844 reduced touch | 80 → 108 (+35%) | 7 → 9 | 1961 → 2076, exact end | 0 |
| 844×390 normal touch | 88 → 108 | 7 → 9 | 1525 → 1640, exact end | 0 |
4/4 local two guest seats entered and synchronized a public tile; inspector issued 0 action requests; focus, midpoint, left/right and new-room reset passed. Build successful, 207/207 release, 5/5 SaaS, 2/2 engine, existing live visual regression passed. No page errors or missing same-origin static resources across scoped tests. Original overview widths preserved. Candidate scores for measured scope: camera/staging 2, game feel 3, legibility 3, polish 3 (per above rubric); remaining unchanged/U. This is not a photorealistic 3D upgrade and no claim of beating Tabletopia. Captures use synthetic board only; normal browser vertical scrolling still needed on portrait. Audio status differed due local user gesture; audio was muted/blocked, no listening evidence.
Concurrent main advanced to 199865331888adcf02165445c4141b9f203d32b2 (voice worker) after initial test; room.js and room.css blob SHAs identical. Synced and rerunning full gates against current main; no merge or deploy until retest. Keep prior audio and other changes untouched.
