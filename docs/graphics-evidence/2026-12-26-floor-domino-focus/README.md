# Floor Dominoes keyboard focus — 2026-12-26 08:57 CST
**HOLD / isolated draft only.** Main and live build manifest: [bdae3717df2d7354ae58c4e24f326c01d3d21766](https://github.com/therealstablegenius/blueback-gaming/commit/bdae3717df2d7354ae58c4e24f326c01d3d21766), built 14:40:21 UTC. Public [Floor Dominoes](https://bluebackgaming.com/casino-floor/#/dominoes) index and compiled JS matched manifest; floor CSS and All Fives engine matched main source. No live game move, wager, payment, account, player location, audio listening or networked game session. Live runtime focus is not yet observed this pass; current source clears hand and spinner choice contents on every render, removing focused child nodes. Historical #196 shipped pips/blank faces; #146 original JS is already identical to main, so do not merge the obsolete draft or #132 again.

## Candidate and method
Original DOM-only fix around existing render functions: capture focus within the hand/end choices and persistent controls, restore matching tile/choice or safe hand group/action; never move focus from unrelated controls or when the player is outside the room. Preserve existing native buttons, labels, game actions and tile artwork. No new assets, rules, draws, AI, scoring, wallet, betting, receipt, auth, RNG, backend, network or audio changes. Code and harness passed local Node syntax checks; local browser executable unavailable. No paired interaction result claimed yet. New CI pins exact current baseline and compares actual built table section, CSS and engine in isolated Chromium with network blocked, seeded fixture only; screenshots and raw JSON uploaded. Four CSS viewport profiles: 1280x900 desktop keyboard; 390x844 and 320x568 portrait and 568x320 landscape, touch plus explicit focus, emulated reduced motion, DPR 1. Not physical device, actual AT, full app or hardware latency. Reproduce: build casino, copy pinned baseline dominoes.js to BASELINE_ASSET_DIR, npm ci in engine/axiom and install Chromium, then BASELINE_ASSET_DIR=/path/to/baseline EVIDENCE_DIR=/path/to/results node deploy/test-floor-domino-focus.mjs. CI runs full build and root, portal, engine, Genine, release and SaaS suites. 
   
## Genre scorecard
Rubric: 0 broken, 1 deficient, 2 functional below high-fidelity goal, 3 polished for genre, 4 leading equivalent measured quality, 5 demonstrated superior measured quality, U unverified, N/A not applicable. Scores are engineering judgments, not comparable commercial measurements. Historical [paired pips evidence](https://github.com/therealstablegenius/blueback-gaming/pull/146) measured 196/196 correct oriented faces and 56/56 blank halves, sizes at least 80x72 CSS px after fix, both modes preserved one practice exchange per profile. Now shipping source parity confirmed; current runtime reproduction pending.
| Axis | Classic / All Fives current | Candidate | Limit |
|---|---|---|---|
| Material / photorealism | 2 / 2 | unchanged | CSS, no geometric physical tiles |
| Geometry/scale/detail | 2 / 2 | unchanged | canonical pips in source; no 3D physical tile model |
| Lighting/GI/shadows | N/A | N/A | flat table |
| Anatomy/rig/animation | U | U | static cast, no listening or rig test |
| Camera/staging | N/A | N/A | flat table |
| Game-feel/input | 2 / 2 | U | focus-loss source risk; exact paired runtime pending |
| UI/legibility | 2 / 2 | U | previous pip correction; exact runtime focus test pending |
| Load/frame pacing/memory | U | U | no comparable measurement |
| Polish/regression | 2 / 2 | U | syntax passed only; build/CI pending |

Public genre feature refs: [PlayDrift practice](https://dominoes.playdrift.com/singleplayer), [PlayDrift multiplayer](https://www.playdrift.com/), [GameColony](https://node-61.gamecolony.com/domino_game_rules.shtml) describe Draw/Block/All Fives or Five-up and online play. [WCAG focus order](https://www.w3.org/TR/WCAG22/#focus-order), [focus visible](https://www.w3.org/TR/WCAG22/#focus-visible), [target size](https://www.w3.org/TR/WCAG22/#target-size-minimum) inform tests; not a conformance claim. 
* Comparable feature documentation only: at least two variations and solo practice, point scoring.
* Below documented feature breadth: no separate dedicated Draw variation in Floor UI; no rule changes proposed. A 2D CSS table is not a photorealistic 3D tabletop.
* Outperforming: none demonstrated.
* U: cross-title visuals, animation, gameplay depth, end-to-end input latency, FPS/p95/long frames, cold load, memory, physical desktop/mobile, onboarding and navigation, AT/reduced motion in actual app, audio, saves/recovery, network/multiplayer and reliability. Live practice markup explicitly says no cash; receipts not applicable to this local points-only table. Georeferencing N/A.

## Release and portfolio
Local syntax only. Do not merge or deploy without successful exact-head CI, latest-main integration/regression, complete practice-route visual/interaction evidence, device/AT and other required gates. Other workers' game logic is untouched. #174 fresh held-head Diesel run 51957331556: 725 passed, 3 skipped, zero failures, build and paired evidence succeeded; general Graphics 51957331546 succeeded on same held head c31f2789. [Evidence artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51957331556/artifacts/17915064714). Software SwiftShader, not capable-device FPS; older head than current main. No merge/deploy. [Portfolio](portfolio.md), 114 inherited rows plus 10 nested components, not distinct game count. No route change in five-commit source comparison. No additional costs.
