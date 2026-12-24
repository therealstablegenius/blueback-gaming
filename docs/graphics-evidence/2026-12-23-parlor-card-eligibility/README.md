# Blueback visual and interaction engineering — 2026-12-23, 21:47–21:55 CST

**Scope and baseline:** main and the live build stamp both `b98b554e122740e1bdbe353169fbc29e90c0a073` at the start; healthy /health, DEMO_ONLY. Both /room?game=spades and /room?game=bid-whist returned HTTP 200 HTML. This is a follow-up to the earlier public room onboarding inspection; no public account, gameplay actions, payment, wager or location information was used in this pass.

## Player-facing problem and correction
For Spades/Bid Whist in the play phase, the server-provided legal action set was already enforced by the click handler. However, dimmed unavailable cards still acted as enabled native buttons, took keyboard focus, and appeared enabled to accessibility clients. The handler correctly sent no action. This was reproduced in actual Chromium DOM before editing. The targeted patch in `public/parlor-room.js` marks only ineligible hand buttons natively disabled while retaining the existing visual muted state, accessible card names and exact legal-action predicate. A brief instruction appears only for a restricted hand. No other tables, bids, kitty selection logic, card data, game logic, movement, financial systems, randomness, audio or assets changed. The previously guarded click callback remains intact. No generated or purchased assets.

## Reproduce
From the exact main or this candidate, Python Playwright and Chromium installed:
`python deploy/test-parlor-card-ui.py --root . --chromium /path/to/chromium --output /tmp/parlor-proof`
This is an **offline fixture**, not an active live casino. Real `room.js` card/group/score helpers and both production CSS files are used alongside the actual ParlorRoom renderer. The fixture passes controlled states and intercepts commands in an array, blocks network requests, and tests 13-card Spades / 12-card Whist hands with a led suit and three submitted legal cards. It does not substitute for full engine or multiplayer tests. Screenshots deliberately show test-only Before hand/After hand buttons as tab sentinels. Actual browser Chromium 158.0.8127.0, x64 virtual AMD EPYC 9V74 CPU (9 logical visible), software UI rendering, 1280×720 and 390×844 CSS px, DPR 1, touch enabled for mobile, reduced motion, no physical phone/GPU measurement. Screenshots are full-page captures at those viewport widths, not fixed-size crops. Storage and elapsed frame/input latency not measured. Native accessibility tree checked via CDP.

| Case | Before | After |
|---|---:|---:|
| Spades desktop | 11/15 | 15/15 |
| Spades phone | 11/15 | 15/15 |
| Bid Whist desktop | 15/19 | 19/19 |
| Bid Whist phone | 15/19 | 19/19 |
| **Total** | **52/68** | **68/68** |

Four previously failing assertions per case: exact legal-enabled set, explicit guidance, native accessibility disabled state, keyboard skipping ineligible controls. After two Tab presses the focus ring advances to 3 of spades rather than the dimmed off-suit card. Play commands tested with Enter and pointer/touch; invalid cards still send no command. All-legal hands, waiting hands, Spades bid and Bid Whist bid, six-card kitty selection and exact trump/discard actions pass. Existing card dimensions preserved: 78×110 desktop and 43×64 phone CSS px. No horizontal overflow at either tested width in fixture; actual full-screen HUD and mobile interaction under real network conditions still need verification.

**Paired evidence**: [Spades desktop before](before-spades-desktop.jpg) / [after](after-spades-desktop.jpg), [phone before](before-spades-phone.jpg) / [after](after-spades-phone.jpg); [Bid Whist desktop before](before-bid-whist-desktop.jpg) / [after](after-bid-whist-desktop.jpg), [phone before](before-bid-whist-phone.jpg) / [after](after-bid-whist-phone.jpg). [Before numeric checks](before-results.json) / [after numeric checks](after-results.json).

## Full release verification
Exact main snapshot extracted to a disposable local directory, then only runtime patch applied. Node 24.24.0; reused existing dependencies, recovered compatible Acorn 8.15.0 from local npm cache after an initial missing-dependency failure. Repeated full root suite passed.
- `npm run build:casino` passed; built parlor-room.js SHA-256 `c25b85325ee105713a8c8b8a9bf423af0cf480da217ce385425bcd9c17a7d536` equals edited source. Parent source hash `b84aad12040ecaefc271a6ebd25604d695c960ad1d6bdd21563f8511272ea183`.
- `node --test test-parlor.mjs test-tables.mjs test-dominoes-allfives.mjs` 26/26 passed (local/mock data).
- `npm test` 289/289 + 22 mock transport peer adapter checks passed after local dependency resolution. No real transactions.
- `npm run test:release` 170/170; `npm run test:saas` 5/5; `npm run test:engine` 2/2.
- `CHROMIUM_EXECUTABLE_PATH=/tmp/chromium node engine/axiom/tools/visual-live.mjs` against built candidate: 10/10 pass; I-70, Arena, Ozark, She Devil and engine smoke at desktop and mobile. Maximum difference 0.001% on She Devil desktop, all other samples 0.000%, 1% threshold. Seeded software WebGL visual tests with fixed time and reduced-motion, not a GPU FPS benchmark. [Raw comparison output](visual-live.log). No baseline rewritten.
- Prior isolated AXIOM streamer draft #94 also passed fresh [pipeline gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51495481351) and [live game gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51495481327) at head cd138fa1d052. Thirty further main commits arrived (including dedicated THE DON and She Devil work); do not combine its old snapshot with this candidate or rerun CI in a rolling merge loop. Streamer draft remains separately held.

## Portfolio matrix addendum to [full coverage inventory](../../graphics-quality-baseline.md)
Rubric M/G/L/A/C/I/UI/P/R: 0 broken; 1 primitive; 2 coherent stylized; 3 convincing production quality; 4 leading under comparable evidence; U unmeasured. Table-specific UI and input subset only; not an overall game score.

| Game | Score prior → candidate | Observed evidence | P1 remaining |
|---|---|---|---|
| Spades | U/U/U/U/U/U/2/U/U → U/U/U/U/U/2/2/U/2 | 30/30 focused interaction assertions desktop and phone; four-seat DOM | Full live practice, mobile onboarding vertical flow, actual card animation/UI contrast, multiplayer reconnect |
| Bid Whist | U/U/U/U/U/U/2/U/U → U/U/U/U/U/2/2/U/2 | 38/38 focused checks incl kitty and bid; four-seat DOM | Same plus full turn and hand transition, real touch devices |
| THE DON: Warrior in the Garden | U/U/U/U/U/U/U/U/U | New main source under public/the-don; /the-don/ redirects and /the-don/index.html serves 200 HTML; actual in-game coverage not performed | Dedicated realism/arsenal/release workers own this area; include as separate inventory, no parallel modifications. Held branches tracked in reserve inventory are not asserted live. |

Industry references: [World of Card Games interactive Spades tutorial](https://worldofcardgames.com/how-to-play-spades/) documents interactive learning and solo/multiplayer; [Trickster Whist](https://www.trickstercards.com/games/whist/) and [rules options](https://www.trickstercards.com/help/whist-rules/) document Bid Whist and selectable variants. The native HTML disabled property is documented by [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/disabled). **Outperforming: none verified. Comparable: no peer quantitative measurements. Below benchmark: Blueback's previous active controls for unavailable cards fall short of native accessible control semantics; fixed in sample. No direct peer UI deficiency/parity claim. Unverified: peer hardware, settings, actual play, load, memory, frame pacing, input latency, depth, reliability, save/recovery, actual audio/listening, receipt flows and network/multiplayer device tests.** Existing rules and onboarding described in previous pass; don't infer peer UI performance from documentation. Generic card preview and rendered playing table remain stylized, not photoreal.
Next rotation: Texas Hold’em and Video Poker, or unverified KC 3D visuals once the other worker finishes; no repeat work with dedicated character/street/reliability workers. Full hardware 60 FPS benchmark remains required. This change carries no new external asset, service or purchase.
