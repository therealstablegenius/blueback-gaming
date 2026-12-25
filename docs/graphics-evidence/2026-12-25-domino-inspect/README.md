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
