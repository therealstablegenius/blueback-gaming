# Blueback visual and interaction engineering — 2026-12-23, 22:46 CST

## Baseline, live and player-facing defects

Main and the live build manifest initially matched at `0f19aa5f4ea41a5589bbd44f6ce6b1d8cfc73932`. /health reported DEMO_ONLY. /room?game=video-poker and /room?game=holdem returned 200 HTML; the served room.js matched the source after removing the first-line release stamp, and parlor-room.js matched byte for byte. Live browser onboarding inspection timed out, so these are HTTP and build-identity checks, **not live gameplay or live screenshot evidence**.

Video Poker: a room version update from the other player silently reset local holds even when the player's exact five cards, hand number and draw phase were unchanged. A draw could then submit no held indices; reproduced in the actual room.js polling and render path using fake transport. Further, card selection replaced the focused element; the visual HELD tag had no corresponding pressed semantics; Draw did not indicate how many cards would be replaced, and cards could still be toggled during a pending request or pause. A deal appeared enabled despite the server-supplied legal set being empty. Hold'em preserved its visible stage, legal action labels and hidden opponent cards in this fixture; no modification to that game.

Fix only frontend:
- preserve selected holds during strictly same-room, same-seat, active draw-phase updates with the same five cards in the same order and same hand count. Clear when the hand, seat, phase or session changes. Existing successful-action clearing, retry key/version, pause reset, polling cadence and server authority are unchanged.
- restore focus to the same available card across a render, supply stable native accessible names/aria-pressed, reserve room for HELD text, name the selected count and exact number of replacements in the draw control. Do not submit anything from a hold toggle.
- disable hold/draw/Oracle and deal controls based on existing legal actions and existing pending/paused/finished state; old cached room.js can still render the updated parlor renderer using its active flag. Keep existing selected appearance while a response is pending.
- No changes to game rules, payout tables, betting, wallets, auth, RNG, backend, timing, card art, 3D stage, audio, assets, purchase or real play.

## Controlled browser results

Run `python deploy/test-video-poker-ui.py --root . --chromium /path/to/chromium --output /tmp/poker-evidence`. Actual room.html, room.js, parlor-room.js and production CSS; all network requests aborted, BB auth and transport stubbed with synthetic state. Actual pollRoom, send and retry paths executed; intercepted action envelopes are mock-only. No application account/session, real transaction, purchase, private data or location. Chromium 158.0.8127.0, software UI rendering in virtual AMD EPYC 9V74 x64 environment (9 visible logical CPUs), 1280×720 desktop and 390×844 phone emulation, DPR 1, touch on phone, reduced-motion preference; not actual mobile silicon or screen reader. Chromium CDP accessibility tree verifies button role with native pressed state. Full room-play screenshot crops include fixture opponent and omit network-dependent portrait/stage assets. No real FPS/latency/load/memory measurement.

| Game / device | Before | Candidate source | Built candidate |
|---|---:|---:|---:|
| Video Poker desktop | 16/33 | 33/33 | 33/33 |
| Video Poker phone | 16/33 | 33/33 | 33/33 |
| Hold’em desktop | 7/7 | 7/7 | 7/7 |
| Hold’em phone | 7/7 | 7/7 | 7/7 |
| **Total** | **46/80** | **80/80** | **80/80** |

Exact draw action after intervening version update is now `{type:'draw',hold:[0,1]}` with latest version 2; before it submitted an empty selection. Native accessible pressed state, focus restoration, all/one/zero replacements, exact Oracle hold, pause/resume, pending safety, successful clearing, changed card/hand/seat/phase/finish reset and interrupted/idempotent retry all tested. Hold’em: two hidden opponent cards; preflop explanation; flop three visible cards; Call 10/Fold/Raise to 40; exact call command; waiting no actions; no width overflow. Both before/after Hold'em JPEGs were byte-identical at each viewport. Mobile Hold’em action row is below initial viewport in the full room layout; further mobile density/accessibility review warranted. All tests are fixture scope, not live multiplayer latency or end-to-end reconnect certification.

Photos: [desktop before](before-video-poker-desktop.jpg) / [after](after-video-poker-desktop.jpg); [phone before](before-video-poker-phone.jpg) / [after](after-video-poker-phone.jpg); unchanged Hold’em [desktop](holdem-desktop.jpg) / [phone](holdem-phone.jpg). [Before results](before-results.json), [after results](after-results.json), [built results](built-results.json), [prior Spades/Whist regression](parlor-regression-results.json) 68/68.

## Build and release gates

Exact parent extracted, only three runtime files changed. Node 24.24.0; existing local dependencies + cached Acorn 8.15.0. First build failed with local temporary-volume exhaustion; moved the isolated checkout to available space and full build passed. No production files modified by local tests.
- `npm run build:casino` PASS; built parlor-room.js SHA-256 `a5044aa423b7ea5774066b49113b955f026bd42d25da2975ce2abc16408fa828`, room.css `65746c8646b1123f7a0d78821e49c08fbb2fa3d1e4ae4d3ff1fec4b457a3f11f`, room.js excluding stamp `98aee677a4b642cbf4af36533dd39017dde37ad32b45fe7873948ea4071cedf3`.
- `npm test` 293/293 plus 22 mock Peer Pay checks; `npm run test:release` 170/170; `npm run test:saas` 5/5; `npm run test:engine` 2/2. Focused table/parlor/domino tests 26/26.
- First software-WebGL screenshot gate was invalidated by overlapping release/SaaS suites rebuilding dist-casino, missing assets and crashes; not a pass. Sequential rerun after all suites stop: 8/10 pass, both I-70 cases crashed the local software-rendered browser. With the same built tree, freed only disposable evidence files, placed browser temporary profile on available storage and reran the two I-70 cases in isolation: both pass at 0.000% differing pixels. Combined verified coverage: 10/10, max 0.001% (She Devil desktop), all others 0.000%; 1% threshold; no baseline re-generation. [Sequential gate](visual-live-recheck.log), [I-70 isolated retry](visual-i70-retry.log). The initial and sequential crashes are local verification failures, not proof of a live I-70 failure or physical device performance.

Public shell checks also returned HTTP 200 for /casino-floor/#/walk (Oracle hash route shell), /estates, /killa-city, /start-yo-diesel, /river-run, /bullet-train, /the-don/, /slaughterhouse9/, /kc-3d, /truth-ave and /london. Hash route smoke is not proof of a rendered scene. Bare /oracle is not a registered source route; do not classify its 404 as game downtime.

## Portfolio and benchmark scorecard — addendum to [full portfolio inventory](../../graphics-quality-baseline.md)

Criteria M/G/L/A/C/I/UI/P/R: 0 unavailable/broken, 1 primitive, 2 coherent stylized, 3 convincing production quality, 4 demonstrably leading with comparable evidence, U unmeasured. Only score dimensions in fixture scope; do not average unknown values or claim AAA. Peer documentation only: [VideoPoker.com apps](https://www.videopoker.com/apps/) describes interactive hold selection/assistance in established video poker apps; [PokerStars Learn](https://www.pokerstars.com/poker/learn/lesson/texas-holdem-rules/) describes the board stages and hand progression from an established client; [W3C ARIA button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) specifies pressed state and stable toggle names for assistive tech. No peer app play, signup, wagers or purchases. No copies of proprietary assets or UI. This informs UX/design targets rather than a comparable performance benchmark.

| Game | M/G/L/A/C/I/UI/P/R | Benchmark classification / exact remaining gaps |
|---|---|---|
| Video Poker | U/U/U/U/U/1/1/U/1 → U/U/U/U/U/2/2/U/2 | Below accessible control pattern previously; corrected in synthetic case. Peer parity/outperformance **unverified**. Need full practice-only gameplay, paytable comprehension, actual audio/listening, stage composition and physical device tests; actual peer hold/keyboard experience, network/recovery, latency, memory, FPS unverified. |
| Texas Hold’em | U/U/U/U/U/2/2/U/2 (fixture only; unchanged) | Documented board progression/actions consistent with public genre description; comparable methods/hardware and peer full gameplay depth, animation, accessibility, lag, save/recovery, audio, receipts and multiplayer unverified. Phone vertical density and clear active-seat staging P1. |
| Spades, Bid Whist | prior dated assessment retained | 68/68 regression; still no live multiplayer or physical-device benchmarks. |
| Truth Ave Episode 10 — The Repeat Address | U/U/U/U/U/U/U/U/U | New root episode-010-the-repeat-address.js in main; no integration/launch proven. /truth-ave HTTP 200 alone not evidence episode 10 playable. Coordinate with separate episode worker. |
| KC 3D | existing matrix retained | civic map + street atlas v29 independently landed; /kc-3d HTTP 200. No visual/map accuracy rescore, no location captured, existing map worker owns. |
| THE DON | U/U/U/U/U/U/U/U/U | Live shell reached 200 /the-don/; no rendered play verified, separate realism/arsenal/release workers. |
| Slaughterhouse 9 | U/U/U/U/U/U/U/U/U | /slaughterhouse9/ shell 200, source includes nine act files; release schedule means don't assume nine live playable. Separate release worker; queue visual review after availability. |

**Outperforming:** none verified. **Comparable:** documented genre actions only, no measured cross-title metrics. **Below benchmark:** old held selection/focus and accessibility behavior, corrected against W3C semantics in fixture. **Unverified:** peer device/settings, rendered performance, load/memory/input latency, actual listening, full real-player navigation/recovery, multiplayer and wallet/receipt flow. Next rotation: Three Card Poker and Pai Gow, then Bingo/Trucker Bingo; revisit weak actual 3D worlds/character and lighting quality as workers clear their areas. Prioritize actual physical GPU/phone testing and independent visual comparisons; no unsupported frame rate or industry superiority claims.
