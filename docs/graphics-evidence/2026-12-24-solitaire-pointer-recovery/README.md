# Silver Solitaire (single-board) — input recovery audit, Dec 24 2026 08:44 CST

**HOLD: no merge or deployment.** Exact parent `fcd0e8b944632fbdb142bde31ee8fce584e9e755`; candidate `b3d7f46a02b73456a55bf6e7a486f399117b1672`. No new asset, subscription, private account, real wager, backend call or audio change. Standalone CSS/DOM game, not a 3D world; avoid needless 3D or proprietary aesthetic replication. Scope is player-visible input and recovery only.

## Current source and live evidence

The execution environment is unavailable (connection failure), and independent web retrieval for Blueback homepage/health/room URL did not return contents. No current screenshot, hardware/browser execution or individual live game smoke. This is not evidence that Blueback is down. The separate [monitor report](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/monitor-report.md) at 08:16 CST reported GET health 200 DEMO_ONLY (~167 ms), game-rules 200 (~104 ms), non-upgrade world/ws 426 (~146 ms), truth-ave/ws 426 (~189 ms), and arena/ws 426 (~205 ms). Those are another worker's samples, not verified frame times, actual sessions, or provider-wide bottleneck data. Latest main changes since the preceding pass include opening-menu featured links (Truth Ave, The Don, Kansas City in 3D), a monitor report and reserve content, not Solitaire source. Do not modify the other worker's lobby. [Current portfolio coverage](portfolio.md) 91 route/alias entries, not 91 certified games.

Source: [room setup and two-board race](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/public/room.js) already offers three choices — play alone, play system (Ezmerelda AI), or play friend. [Room HTML](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/public/room.html) points to the [standalone classic Klondike](https://bluebackgaming.com/casino-floor/solitaire/index.html), which [build-casino.mjs](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/deploy/build-casino.mjs) copies from `portal/solitaire` and adds a back link and a reduced-motion override. Standalone uses semantic HUD controls, CSS-positioned card divs and original stylized card art (same assets), Draw 1/3, hint, undo, auto-finish, local saved game and best-time records. No active gameplay was exercised. System and friend routes are distinct from standalone; not tested or changed. Source documents practice-only flows.

## Defect and correction

In [original game.js](https://github.com/therealstablegenius/blueback-gaming/blob/fcd0e8b944632fbdb142bde31ee8fce584e9e755/portal/solitaire/game.js), normal pointerup removes the dragging class. The pointercancel path only nulled press and rendered; render resets position/z-index, but never removes dragging, leaving different shadow/transition behavior. No explicit lost-capture recovery; all pointers could mutate the one press. A second pointer could replace the first or commit a gesture on its release, even though the intended card is still held. Following [Pointer Events guidance](https://www.w3.org/TR/pointerevents/), [MDN pointercancel](https://developer.mozilla.org/en-US/docs/Web/API/Element/pointercancel_event), and [MDN lostpointercapture](https://developer.mozilla.org/en-US/docs/Web/API/Element/lostpointercapture_event), the candidate:
- captures the initiating pointer (stock and cards), tracks its identifier; ignores other pointers and non-primary mouse buttons while a gesture is held;
- removes the dragging class from every affected card and renders on owner cancellation or true loss of board capture; ignores bubbling child capture loss when touch capture transfers to board;
- leaves the existing normal 7px drag threshold, geometric drop target, legal move, auto-target and scoring pathways exactly intact; stock release outside board cancels rather than drawing or leaving a stale press. This last deliberate input-edge change needs real-browser verification.

Only the pointer-input fragment in `portal/solitaire/game.js` changes. Exact inverse of six substitutions returned the fetched UTF-8 source, confirming no other text changes. No change to `rules.js`, random shuffle, cards, save schema, hints, timers, sound, portal integrations, table/AI mode, wallet, betting or backend. No model or material added; existing CSS and authored card graphics retained. This is a gameplay input quality improvement, not a rendering-quality win.

## Paired synthetic regression

Actual executed here: exact pointer handler fragment from both parent and candidate evaluated in JS with a fake board/element map, rules stub returning deterministic outcomes, simulated pointer IDs and event callbacks. Actual fixture logic includes the original drop-target math; no real DOM, browser pointer capture, CSS animation, actual draw or motion timing, real audio, game engine runtime, account or capture. [Reproducible harness](verify-pointer-source.mjs) supplied; Node CLI itself not executed in this environment. Parent 7/17 passing, candidate 17/17 passing, no failures in candidate:
 
| Synthetic assertion | Parent | Candidate |
|---|---|---|
| Ordinary tap applies one existing auto-target move | PASS | PASS |
| Ordinary legal drag moves both cards visually and applies one move | PASS | PASS |
| Below threshold motion does not enter drag | PASS | PASS |
| Illegal drag restores original visual state without applying | PASS | PASS |
| Cancelled active drag clears both drag classes and restores layout | FAIL | PASS |
| Cancelled gesture release cannot apply a move | FAIL | PASS |
| Capture loss on board cancels and restores active drag | FAIL | PASS |
| Child implicit capture transfer does not cancel board gesture | PASS | PASS |
| Capture loss after ordinary release does not apply or restore twice | PASS | PASS |
| Other pointer cannot replace active drag | FAIL | PASS |
| Other pointer cannot move active cards | FAIL | PASS |
| Other pointer cannot commit active drag | FAIL | PASS |
| Other pointer cancellation cannot clear active gesture | FAIL | PASS |
| Stock tap captures and draws exactly once on release | FAIL | PASS |
| Stock release outside board does not draw or leave stale press | FAIL | PASS |
| Stock cancellation does not draw and next stock tap works | PASS | PASS |
| Non-primary mouse button does not start a gesture | FAIL | PASS |

The cancelled release test includes visual cleanup; the parent did not apply a move on cancelled release, but retained dragging class. Fake capture intentionally invokes callbacks in the fixture, not browser's actual event queue. Additional actual device behavior unverified (including Safari/Android implicit capture, drag across HUD, gestures on rotation, multi-touch on stock, and input under SDK pause/visibility changes).

Reproduce after fresh checkout:
```sh
git show fcd0e8b944632fbdb142bde31ee8fce584e9e755:portal/solitaire/game.js > /tmp/silver-solitaire-parent.js
node docs/graphics-evidence/2026-12-24-solitaire-pointer-recovery/verify-pointer-source.mjs /tmp/silver-solitaire-parent.js
```

## Dated scorecard and industry benchmark

Portfolio's 0–4/U rubric (0 broken, 1 primitive, 2 coherent stylized/preproduction, 3 convincing production-quality, 4 demonstrably industry-leading under comparable evidence, U unmeasured; N/A for dimensions not applicable) is unchanged. M materials, G geometry/scale, L illumination, A character/motion, C staging, I input/feel, UI, P performance/load/memory, R regression. Since no new browser render, no current full numerical quality score assigned. Specific input-recovery submetric (source mock only): 7/17 → 17/17. Source suggests CSS-stylized 2D cards, not 3D photorealism. Do not average U or conflate a mock pass with device performance or score 4.

| Game | M/G/L/A/C/I/UI/P/R | Evidence |
|---|---|---|
| Silver Solitaire standalone | U/N/A/N/A/U/U/U/U/U/U | Existing DOM/CSS, paired synthetic input result, runtime unknown |
| Solitaire vs system AI | U/U/U/U/U/U/U/U/U | Source selection and two-board race only |
| Solitaire friend race | U/U/U/U/U/U/U/U/U | Source selection and two-board race only |

Genre reference [Solitaire.com](https://solitaire.com/) publicly describes browser/phone Klondike, hint, unlimited undo, daily challenges and no registration. [Microsoft Casual Games](https://www.microsoftcasualgames.com/about) documents its long-running casual releases and challenges/events/rewards and web/iOS/Android/Windows coverage; [Microsoft mobile Solitaire Collection](https://www.microsoftcasualgames.com/promo/solitairemobileqr/?trafficSource=mssoSolitaireMobile) is a released mobile title reference. No installation, account creation, shopping, advertising interaction or play performed. Public descriptions are not same-device runtime metrics. Blueback's own source limits undo history to 300 entries; competitor documents unlimited undo — a documented feature limit below that reference (not measured live). Other feature-scope overlaps: local solo play, hint and undo; play against system/friend is Blueback's distinct race mode, not claimed superior. No daily challenges found in the standalone source inspected; do not extrapolate to other Blueback modes.

| Metric | Blueback evidence | Relative classification |
|---|---|---|
| Visual fidelity/card animation | 2D CSS card faces, back patterns, transforms; no capture | U |
| Gameplay depth/feel | Draw1/3, hint, undo, auto-finish, separate race; standalone undo limit 300 | Below documented unlimited undo in this specific feature; comparable *feature presence* (hint and undo), runtime U |
| Pointer recovery/input latency | Synthetic 7/17 → 17/17 only | U against released titles |
| Desktop/mobile controls and accessibility | Tap/drag, some keyboard shortcuts; card/stock are divs with no complete keyboard play; viewport limits zoom, build overrides reduced-motion but may remove visible animated card hint | U competitor control comparison; confirmed source gaps to accessibility goal |
| Onboarding/navigation | Source choices for solo/system/friend and build back link; no actual navigation | U |
| Audio | Existing sound toggles kept; no new audio, nothing heard | U |
| Save/recovery | Local storage best times and game snapshot, catches storage failures; no reload execution | U |
| Network/multiplayer | Standalone local; race distinct and untested | N/A standalone network session; race U |
| Frame pacing, load, memory, device scaling, reliability | No new hardware/emulation/device resolution or timing data; separate service monitor not gameplay | U |
| Demo/receipt; map fidelity | Solitaire free practice with no cash receipt flow; not georeferenced | N/A |

Outperforming: none. Comparable: documented feature overlap only, not actual behavior or metrics. Below: documented undo cap vs unlimited competitor, no new runtime comparison. All other relative metrics unverified. No new FPS or load claim. 60 FPS at 16.67ms remains a physical-device target, not achieved in evidence.

## Release gates and rotation

P0: hold this and existing draft queue until execution is available. Sync exact latest main, verify no overlapping worker, build and run existing game/build/regression suites (including `npm run build:casino` and `npm run verify:saas`), test standalone portal and built casino-floor route with no real wager/account, verify actual device and browser capture semantics. Desktop 1348×928 DPR1; mobile 390×844 DPR1 and 320×568 DPR2; landscape 568×320 DPR1; physical iOS Safari/Android Chromium if available (record model/GPU/browser/resolution). Capture paired screenshots for idle, held drag, canceled drag and normal release under equal settings; compare before/after identical seeded local board, assert same state for invalid/cancel and same legal result, no stale drag class, no double draw; test lost capture on rotation/app switch, second finger, off-table release, regular stock, undo/hint/new game, actual listening, pause/recovery, back navigation, correct race choices and card/dominoes/voice regression. Reduced motion and screen-reader keyboard need separate checks; existing zoom restriction needs evaluation, not silently changed. Warm/cold load, frame interval p50/p95/p99, memory method and device/input latency under comparable settings. No deploy without verified benefit and regression safety, no external payment. If authorized safe Cloudflare release, verify live assets and idle smoke.

P1: full keyboard single-card/foundation navigation, visible reduced-motion static hints, zoom/reflow for compact layout, original card finish/typography and appropriate performance instead of pointless heavy 3D. Confirm race focus retention and demo wording, then rotate to additional card/domino games and weak world scenes. Coordinate newly featured links with stability worker; do not overlap other workers or introduce incompatible changes.