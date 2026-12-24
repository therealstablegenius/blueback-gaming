# Floor Dominoes — canonical pip artwork and blank identification
**Audit: 2026-12-24 09:51 CST. HOLD — no merge or deploy.** Current source parent `fcd0e8b944632fbdb142bde31ee8fce584e9e755`, unchanged since 08:44; visual candidate `4edf609fcb9d38d1879fe2c80a9f737e363f3026`. No expenditure, purchase, private account, live practice transaction, wager, audio generation, or backend changes.

## Inventory, scope and evidence

Selected: local [casino floor Dominoes](https://bluebackgaming.com/casino-floor/#/dominoes), Classic Draw and All Fives modes vs Ezmerelda (AI). Distinguish the separate [network room](https://bluebackgaming.com/room?game=dominoes) from this source implementation. Dec 21 [historical browser evidence](../2026-12-21-dominoes/probe.jsonl) concerns network room's physical-look tile rendering, not evidence for the floor. Current floor uses stylized CSS/DOM shapes, not physically lit 3D domino models.

Fresh direct public web retrieval for home, health and floor returned unavailable via retrieval tool. The execution environment connection still fails, so independent current gameplay, build, screenshots, actual audio and hardware are not available. Do not infer downtime. Last available [separate reliability report](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/monitor-report.md) is **08:16 CST**, not refreshed on this pass: health 200 DEMO_ONLY (~167ms), game-rules 200 (~104ms), world/truth/arena non-upgrade GET 426 (~146/189/205ms). Other worker's endpoint snapshots do not verify gameplay, FPS, load of this scene or traffic absence. [Portfolio matrix](portfolio.md) now distinguishes 92 route/alias/component rows, not unique playable games.

## Confirmed source deficit and candidate

In [dominoes.js](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/axiom0-casino/floor/dominoes.js), Classic board and both modes' hands share `tileEl` using sequential pips in a two-column grid from [floor.css](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/axiom0-casino/floor/floor.css). The zero half shows a middle-dot character, and a lone pip is not assigned the center; standard diagonal patterns for two/three and four-corner/five-dot patterns are not encoded. The existing All Fives spinner board already uses a canonical row-major 3x3 mapping (`PIPS`) with nine cells. Thus hands and board can disagree in graphic notation even though values remain correct.

Candidate moves the existing original PIPS lookup to the shared artwork section and assigns each pip an explicit CSS grid row/column, with the same fixed 3x3 grid for each half. No mark on a zero half. Existing ivory tile shape, size, colors, shadows, label, event handlers, selection, audible Ezmerelda, AI, scoring, double/spinner layout, rules, RNG, timers, payouts, wallet, backend and multiplayer room stay unchanged. Decorative pip half is hidden from assistive tech while original button's name is retained. No new artwork or third-party asset; canonical dot patterns are the project's own existing notation, no copied proprietary game assets. No material simulation claim. **Tradeoff:** existing 30–34px half widths remain, so confirm actual dot separation and clipping, board scale and touch/focus at compact viewport; CSS layout can behave differently in a browser. No assertion of visual readability until rendered.

## Paired tests (executed source fragment, NOT browser)

Extracted exact `tileEl`, existing PIPS lookup and `halfEl` from parent and candidate; evaluated in JS with stubbed DOM nodes/handlers. Independent expected 3x3 coordinates for each 0–6 value. Tested all 49 oriented combinations (includes reverse orientations of 28 double-six tiles), not 49 unique physical tiles. Also checked exact CSS 3x3 declarations. Both original and candidate reverse/compare checks: only intended JS substitutions and one CSS rule change; no rules source changed.

| Check | Parent | Candidate |
|---|---:|---:|
| Correct number of actual pip nodes | 49/49 | 49/49 |
| Explicit canonical face coordinates and no extraneous marker | 0/49 | 49/49 |
| Oriented tiles including at least one truly blank half | 0/13 | 13/13 |
| Exact original accessible tile label | 49/49 | 49/49 |
| Interactive button class/type and mock click dispatch | 49/49 | 49/49 |
| Passive board creation retains no click handler | 49/49 | 49/49 |
| Decorative halves marked aria-hidden | 0/49 | 49/49 |
| All Fives spinner-board half pattern (0–6, existing separate renderer) | 7/7 | 7/7 |
| Explicit 3x3 grid declaration for shared hand/Classic | no | yes |

These assertions do not verify actual CSS computed layout, visual contrast/physical patterns, keyboard behavior, rule validity, browser performance or navigation. [Reproducible fixture](verify-pips-source.mjs) uses exact source; Node script itself not executed here, equivalent function was executed in tool JS. Reproduce from checkout:
```sh
git show fcd0e8b944632fbdb142bde31ee8fce584e9e755:axiom0-casino/floor/dominoes.js > /tmp/dominoes-parent.js
git show fcd0e8b944632fbdb142bde31ee8fce584e9e755:axiom0-casino/floor/floor.css > /tmp/dominoes-parent.css
node docs/graphics-evidence/2026-12-24-floor-domino-pips/verify-pips-source.mjs /tmp/dominoes-parent.js /tmp/dominoes-parent.css
```

## Benchmark and dated scorecard

Current references: [PlayDrift Dominoes web](https://dominoes.playdrift.com/singleplayer) documents Draw, Block and All-Fives; [Jogatina Dominoes mobile developer listing](https://play.google.com/store/apps/details?gl=us&id=air.com.jogatina.domino.android) documents Draw, Block, All Fives, single/offline bots, online friend/others, two/four players, difficulty tiers and tile/board customization; [iOS listing](https://apps.apple.com/us/app/dominoes-jogatina-board-games/id922516896) documents animation-speed customization. No purchases, account or runtime benchmark; public descriptions not same-device visual tests. No copied interface or artwork.

Existing rubric M/G/L/A/C/I/UI/P/R (materials, geometry, lighting, character/motion, camera/staging, input, UI, frame pacing/load/memory, regression): 0 broken, 1 primitive, 2 coherent stylized, 3 convincing production, 4 demonstrated leading/cinematic photoreal under comparable evidence, U unmeasured, N/A not relevant. Do not average U. No fresh rendered per-game rating available. Source-specific visual correctness is objectively improved in mock, not a 3D photoreal score.

| Component | Current M/G/L/A/C/I/UI/P/R | Notes |
|---|---|---|
| Floor Classic | U/N/A/N/A/U/U/U/U/U/U | CSS/DOM stylized, 0/49→49/49 canonical coordinates in mock |
| Floor All Fives | U/N/A/N/A/U/U/U/U/U/U | Same hand fix; board 7/7 existing pattern |
| Separate Copper Domino Club network room | Current U/U/U/U/U/U/U/U/U | Historical Dec 21 candidate 2/2/1/U/2/2/2/U/U; no current evidence, no edits |

| Metric | Evidence, relative classification |
|---|---|
| Tile fidelity, animation, room/staging | Canonical positions tested in stub; actual competitor frames, material/geometry, animation not measured, U |
| Gameplay depth and feel | Documented Classic Draw and All Fives overlap (comparable feature presence only); floor only two selectable modes vs documented additional Block and two/four-player variants, below breadth of reference. Floor AI and separate online room not equivalent to Jogatina modes. Do not infer missing modes across entire Blueback portfolio. No gameplay changes requested. |
| Input latency/touch and accessibility | Mock handler/labels preserved, decorative DOM marked; actual keyboard, touch, screen reader and latency U |
| Onboarding/navigation | Source mode labels and AI identification; casino practice only; UI screenshots U |
| Audio | Existing sound and Ezmerelda untouched; actual listening U |
| Save/recovery/network/multiplayer | Local floor AI mode vs distinct network room; no live match/save/recovery check, U |
| Frame pacing, load, memory, stability | No new hardware, resolution, FPS or synthetic timing, U. 60 FPS/16.67ms remains target; not claim. |
| Demo/receipt | Local floor source states points only/no cash, no real receipt; network room U, no changes |
| Map fidelity | N/A |

Outperforming: none established. Comparable: feature presence for Draw and All Fives only. Below: documented local mode breadth, no claim of runtime superiority. Unverified: visuals, animation, responsiveness, device performance, accessibility, network reliability and all other runtime metrics.

## Gates and backlog

P0: Current environment and prior draft queue require integrated verification; maintain isolation. Sync main (unchanged at inspection); run full build, `npm run build:casino`, `npm run verify:saas`, existing dominoes/All Fives rules/graphics regression suites, local floor smoke with no live transaction, separate multiplayer local fixture. Capture exact-parent and candidate scenes with deterministic *local* tile fixture (all seven halves; no random live game), 1348x928 DPR1, 390x844 DPR1, 320x568 DPR2 and 568x320 DPR1. Assert actual coordinates/blank, no spill, selected/focused outline, stable layout, all controls, legal and invalid move, arm selection, pause/resume, end game and navigation/active doors; check Ezmerelda and other table audio by actual listening, keyboard focus, screen reader, reduced motion. Record GPU/browser/resolution, actual frame p50/p95/p99 warm 60s, latency and cold/warm memory/load if measurable with like-for-like settings, not extrapolated. Test physical mobile/desktop; do not merge/deploy until all applicable gates verified, then authorized existing Cloudflare path and confirm assets/smoke after release. P1 floor canonical physical thickness and contact shading, actual end orientation/layout, keyboard focus retention, accurate animation and legibility at small scale; keep historical network-room work separate. P2 return to world PBR/LOD and portfolio rotation.