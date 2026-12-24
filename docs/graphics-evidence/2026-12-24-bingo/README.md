# Bingo and Trucker Bingo — graphics/UX quality pass — December 24, 2026 CST

**Isolated candidate; release HOLD.** Main and live at entry were `0e85a3a82234cd6e5ce642a496ee3b4e81693ebb`. During verification live advanced independently to `b866e017589b492255b832e56c07a08d5a479fde`; the three affected source assets still matched the initial parent (room.js only has the expected build-stamp prefix). Health remained DEMO_ONLY and both room shells were HTTP 200. No live game account, purchases, real wagers, location collection or private access.

## Identified player deficits and implemented fixes

* Previously the board was marked up as an interactive ARIA grid without rows or keyboard navigation even though it was entirely read-only. The game already automatically marked matches; the UI now uses a native table, column header scopes for classic Bingo, cell names that include mark/current/winning-line state, visible checkmarks for every marked tile and an outline for the last called matching tile. The authoritative server marks and winning line are unchanged.
* A current-call panel shows the original math/trucking lesson, whether the call matched, call count and automatic mark guidance. The same existing persistent polite status region receives current-call and mark count; redundant identical writes are avoided, not additional speech/audio.
* Added chronological call history from the already-public `s.called` array, collapsed by default. Open state and summary focus survive polling for the same room/seat/game, but reset when room identity changes.
* A previously off-screen call button now appears alongside the caller above the card, in actual DOM/tab order. It is at least 44 CSS px high. Focus returns after room updates or the caller's completed request. Pending, paused, finished and absent legal action disable the native control. Retry retains the exact existing idempotent envelope; no changes to shared transport or action validation.
* Completion shows an authoritative win/loss/tie, own completed line if present, call count and no-wager statement. No opponent card is exposed. Trucker Bingo links and authored lesson data remain unchanged. The font floor for trucker labels increases 9→11 CSS px on the emulated phones, with variable-sized rows, natural wrapping where possible and no measured horizontal overflow or clipping. Some longer terms have awkward word breaks at 320px; further legibility tuning is a backlog item. The table itself grows vertically for clearer cues/history, but the action moves up.

Original in-repository CSS, native HTML and existing card/lesson data only; no external media, assets, audio, game rules, wallet, RNG, payouts, betting, auth or backend changed. No claim of photorealistic asset changes.

## Reproducible evidence

Browser Chromium 158.0.8127.0, headless Linux virtual AMD EPYC 9V74, software rendering (GPU disabled). CSS viewport 1280×720 keyboard/pointer, 390×844 and 320×568 touch emulation, DPR=1, reduced motion preference. Mocked transport and exact known card fixtures with actual room HTML/JS/CSS. No real hardware, real listening, real network gameplay, full application benchmark or location collection. The final candidate desktop and 320px used standard multi-process Chromium; 390px Bingo used standard mode and Trucker Bingo required single-process fallback following runner target crashes. This is a browser API/accessibility-tree and input functional check, not a certification of a physical iPhone or other actual mobile device.

Run `python deploy/test-bingo-ui.py --root . --chromium /path/to/chromium --profile desktop --output /tmp/bingo`; use `--profile phone` or `--profile small` and optionally `--game bingo|trucker-bingo` for constrained runs. `--low-memory` uses single-process Chromium; not representative of a device. Extract room.html, room.css, lobby.css, room.js and parlor-room.js from the tested parent for baseline. Final build was tested by pointing the same fixture at dist-casino as a public directory; exact source match for CSS/parlor JS and room JS minus stamp. `--benchmark` samples synchronous DOM rerender/layout flush after six warmups, not actual game FPS or transport latency.

| Game/profile | Baseline checks | Final checks | Call button top relative to room, before → after |
|---|---:|---:|---:|
| Bingo desktop | 19/42 | 43/43 | 981.4 → 521.6 px |
| Trucker desktop | 21/43 | 44/44 | 1078.3 → 521.6 px |
| Bingo 390px | 19/42 | 43/43 | 833.9 → 547.6 px |
| Trucker 390px | 21/43 | 44/44 | 852.7 → 589.6 px |
| Bingo 320px | 19/42 | 43/43 | 911.6 → 607.6 px |
| Trucker 320px | 21/43 | 44/44 | 903.3 → 607.6 px |
| Total | 120/255 | 261/261 | 263–557 px less room-relative scroll distance |

Baseline was run before the additional call-above-card assertion was added; all six baseline coordinate captures independently demonstrate the old control below the board. Later baseline reruns encountered runner crashes. Final exact candidate passed the expanded 261 checks across all six game/profile combinations, with one single-process fallback. These are individual assertions, not industry quality percentages. The old system already guarded duplicate actions at send level; new native disable makes that state visible before attempting it.

Only a same-profile 320px matched final synthetic timing set was completed. 20 samples, median Bingo 1.1→1.2 ms, Trucker 1.5→1.7 ms. Small single-run CPU layout observations, not a performance win; no comparable final desktop or 390px run, no GPU or display-to-input measurement, no actual load/peak-memory budget. Raw fixture heap values are not real product memory use.

| Profile | Bingo screenshots | Trucker Bingo screenshots |
|---|---|---|
| Desktop | [before](before-bingo-desktop.jpg) / [after](after-bingo-desktop.jpg) | [before](before-trucker-bingo-desktop.jpg) / [after](after-trucker-bingo-desktop.jpg) |
| 390px | [before](before-bingo-phone.jpg) / [after](after-bingo-phone.jpg) | [before](before-trucker-bingo-phone.jpg) / [after](after-trucker-bingo-phone.jpg) |
| 320px | [before](before-bingo-small.jpg) / [after](after-bingo-small.jpg) | [before](before-trucker-bingo-small.jpg) / [after](after-trucker-bingo-small.jpg) |

Screenshots show the actual room-play UI crop with fixture data and no remote media (portrait intentionally absent). Not a live multiplayer capture or rendering of the 3D parlor.

## Public benchmark scorecard

December 24, 2026. Reference the released mobile/social genre leader [Bingo Bash](https://www.bingobash.com/BINGOBASH), browser [My Free Bingo Cards Virtual Bingo](https://myfreebingocards.com/virtual-bingo), released road-themed iOS peer [Interstate Bingo](https://apps.apple.com/us/app/interstate-bingo/id1271211778) and [Roadtrip - Bingo](https://apps.apple.com/us/app/roadtrip-bingo/id384996173). Documentation-only comparison; no purchases, installs, accounts, paid perks, real trips, geolocation or wagers. No comparable peer hardware or emulation runs. Road spotting games have different intended gameplay from scripted classroom-style Trucker Bingo; their feature breadth does not establish an obligation to change rules. Technique references: [WAI-ARIA static table](https://www.w3.org/WAI/ARIA/apg/patterns/table/) versus interactive grid, [ARIA22 status](https://www.w3.org/WAI/WCAG21/Techniques/aria/ARIA22), [Epic Lumen performance guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine) and [Khronos KTX](https://www.khronos.org/ktx/) as 3D follow-on targets, not claimed implementations.

| Metric | Bingo | Trucker Bingo |
|---|---|---|
| Core mechanic | Comparable documented genre objective: called numbers and winner verification, 1–75 | Comparable documented five-in-a-row road theme |
| Gameplay depth | Below documented Bingo Bash room/event variety; different scope, no boosts/paid progression planned | Below documented Interstate Bingo pattern variety and Roadtrip Bingo visual spotting scope; original automatic educational call game, not physical trip tracking |
| Visual/material/geometry/light/motion/camera fidelity | Unverified 3D; 2D interface improved versus own baseline | Unverified 3D; 2D interface improved versus own baseline |
| Game-feel/input latency, frame stability and cold load | Own UI call and focus verified, hardware/peer measurements unverified | Same, with one single-process browser fallback |
| Memory/device scalability | Unverified; DOM synthetic timing only, no actual phone/GPU metrics | Same |
| Controls | Keyboard and touch emulation verified on final candidate, peer-relative quality unverified | Same |
| Onboarding and navigation | Explicit ready/auto-mark status and existing room links; end-to-end onboarding unverified | Ready/automatic marking and two existing game links retained; external destinations not traversed |
| Accessibility | Native table, cell labels, focus, noncolor check and status checked in browser; real screen-reader listening and full WCAG audit unverified | Same, long words at 320px need further tuning |
| Audio, animation and actual listening | Unverified; no edits | Unverified; no edits |
| Save/recovery/network/multiplayer | Simulated polling, retry and pause; real network and persistence unverified | Same |
| Demo/receipt | Explicit practice-only completion; simulated own/opponent/tie; no payments | Same; no receipt or money paths modified |
| Map/georeferencing | Not applicable | No real-world map/location collection; trucking lesson text retained, accuracy of legal facts not audited |
| Outperforming industry leaders | None verified | None verified |

Rubric (M material, G geometry, L lighting, A animation, C camera, I input, UI integration, P device performance, R polish): 0 broken, 1 primitive, 2 coherent stylized, 3 convincing production, 4 independently comparable industry-leading, U unverified; never average U. Bingo U/U/U/U/U/1/1/U/1 → U/U/U/U/U/2/2/U/2; Trucker Bingo same. Scoped UI ratings only.

## Gate and coordination

Full build passed final. Relevant game/receipt tests 21/21; shared video poker/holdem 80/80 and Spades/Bid Whist 68/68; release 170/170, SaaS 5/5 and engine 2/2 were run against the candidate before the final DOM-only call placement adjustment. Final build and focused UI checks and adjacent table fixtures passed after that change. Full root was not repeated because prior runner SIGKILL failures and this pass's browser crashes leave insufficient regression evidence; no full-suite certification. Targeted real WebGL engine smoke attempted on both resolutions, both target crashes. Do not mistake a runner crash for a confirmed site defect. Public health and asset checks succeeded; no real player transaction or multiplayer connection.

Prior draft #110 shares room.js/parlor-room.js/room.css; require joint integration and repeat combined UI and broader graphics/interaction tests against current main, not separate competing deployment. This pass's production gate remains CLOSED. No merge, deploy, assets purchased, or change to committed production. Notify reliability owner through draft PR, not by competing deploy. [Portfolio coverage snapshot](portfolio.md); [read-only HTTP evidence](live.txt).
