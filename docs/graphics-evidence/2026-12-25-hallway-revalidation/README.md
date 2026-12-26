# Casino hallway — current-main full-page revalidation (Dec 25, 2026, 23:50–23:55 CST)

**HOLD — not deployed.** Main and captured production build `e3ff8db77b583f020ee9509006b7063308e8a924` matched. Production /build.json was stamped 2026-12-26 05:24:10Z (Dec 25 23:24 CST); health returned DEMO_ONLY. Existing draft [#120](https://github.com/therealstablegenius/blueback-gaming/pull/120) was three-way synchronized without conflicts, preserving subsequent floor and lobby changes. Runtime candidate commit `349bba0b1bd22cbaa5e5e07342a8a2692a07e0a5`. Only floor.css, hall-v2.js and index.html runtime diffs; prior fixture/test evidence retained. Git blob IDs of the candidate three files match the tested local files. No asset, rules, casino wallet, auth, payout, RNG, backend, input-handler or audio changes.

## What changed and what the new test establishes
A previous isolated fixture had established a late image-load race and layout improvement. This pass goes further with the **complete captured deployed floor HTML and existing production same-origin scripts**, not a stubbed router. In a controlled interception test, serve the original scene plates and delay BBH-001 2200 ms, BBH-002 1200 ms, BBH-003 50 ms; fail BBH-004 once then retry. The candidate is the previously held decode/latest-request guard, retained opaque image, failure/timeout and committed name/storage, 44 CSS px picker and moving controls outside the picture. No new assets; 101 selectable original project plates including flagship, provenance as previously recorded, not new real geometry.

| Full page profile, DPR1 | Parent | Candidate |
|---|---|---|
| Desktop 1280×800 normal motion | After three clicks, BBH-002 drawn / BBH-003 saved; failed BBH-004 saved | BBH-003 drawn/saved, failed BBH-004 retains BBH-003 and error note, retry loads/saves BBH-004; 4/4 picker center hits, 10/10 door center hits |
| Mobile 390×844 touch, reduced motion | Center hit for Next blocked, cannot validly compare race | Race/latest and failure/retry correct; 1/4 picker center hits when group scrolled into place; 10/10 door centers after scrolling corridor |
| Compact 320×568 touch, reduced motion | Center hit for Next blocked | Race/latest and failure/retry correct; 3/4 picker center hits, only 6/10 simultaneous door center hits; floor door remains clickable after targeted scroll |

Three candidate profiles: 3/3 successful rapid selection, failure retention and retry; 12/12 picker targets at least 44×44 CSS px; 8/12 picker and 26/30 door centers hit in the specified scroll position. 3/3 W-key progress and right-arrow look state change; 3/3 floor door enters #/floor with actual room route. No spins, selections within casino floor game, payouts, or real wagers. Zero page errors collected in six sessions; no horizontal overflow found on completed candidate sessions. Both reduced profiles had 0 glints, 0s fades. Keyboard focus/full tab-order, screen readers, actual audio and all destination gameplay remain unverified. The expanded Mandingo Wave radio covers portions of the game/disclosure and hit surface; handoff [#143 comment](https://github.com/therealstablegenius/blueback-gaming/pull/143#issuecomment-8085985426), without touching audio. Compact misses: floor, Truth Ave, I-70, studio in corridor-level scroll check. A real targeted floor click still works, so this is not a claim of four dead links.

## Evidence, limitations and method
- [Raw results](full-hall-results.json), [runner](full-hall.cjs), [public status](extra-status.tsv). Full document/scene/CSS bytes from verified production build. Runtime candidate HTML substitutes only the hallway portion in the deployed captured HTML, using exact three-way merged source; CSS/JS matched the candidate commit. Main hall-v2.js and floor.css match captured live bytes; corridor block matches. It is **not** a complete built candidate or live deployment.
- Headless Chromium 158.0.8127.0 on AMD EPYC 9V74, software ANGLE/SwiftShader requested, no /dev/dri, physical GPU and actual display/input-to-photon unverified. Mobile profiles are emulation, not iPhone/Android. The managed proxy requires ignored TLS errors. Service worker blocked, no private account or requests to payment/game APIs; non-GETs, external frames/media, API/session traffic withheld. Original document fulfilled locally (production response CSP was not replayed); hence no production CSP, network, audio, multiuser or recovery certification. No content or music downloaded from external providers.
- Ready-to-flagship (ms, single run each, with intercepted requests + changing network): desktop 9709→7798, mobile 8988→10766, compact 9362→9146. Mixed and noisy, not a load-speed win. No hardware GPU frame time, measured input latency, memory or 60 FPS evidence.
- Screenshots, identical settings within each pair: [desktop before](shot-before-initial.jpg) / [desktop candidate](shot-candidate-initial.jpg) (separate 960×720 DPR1 reduced-motion disabled-GPU capture because 1280×800 screenshots timed out); [390×844 before](mobile-before-initial.jpg) / [candidate](mobile-candidate-initial.jpg), [compact before](compact-before-initial.jpg) / [candidate](compact-candidate-initial.jpg), [candidate failure and expanded player](mobile-candidate-failure.jpg). Different profile/control positions; no claim of PBR fidelity change. Real art plates, not a new rendered environment.
- Node syntax check passed. [Exact runtime head Graphics gate 51905526177](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51905526177): dependency install and engine gate passed; build/visual step running at this report's snapshot. Floor-domino dedicated gate skipped (path filter). Exact release/SaaS/physical device tests not independently rerun this pass. Prior 171 release, 32 table, 5 SaaS, 2 engine and fixture results belong to old base (not carried forward as current passes). No merge/deploy.
- Reproduce only if live published build equals the logged baseline: create directory with live/candidate/evidence; capture /casino-floor/ to live/_casino-floor_, /casino-floor/floor.css and /casino-floor/hall-v2.js to respective live files, /casino-floor/hall/{scenes.json,flagship.webp,BBH-001.webp,BBH-002.webp,BBH-003.webp,BBH-004.webp} to live/hall/. Copy candidate commit's floor.css and index.html as candidate/floor.css.merged and candidate/index.html.merged, hall-v2.js as candidate/hall-v2.js. Replace only the section from `<section class="hallway"` through just before `<nav class="worlds"` in captured document with candidate section and save as candidate/live-index.html. Run full-hall.cjs in that directory with Playwright, Chromium path adjusted if needed, managed proxy. It is an interception diagnostic, not an automated full release gate. Prior deterministic local isolated fixture can also be run per previous README. Screenshots of desktop fallback used CDP capture with --disable-gpu at 960×720, reduced motion; mobile pair from main diagnostic. All artifacts are recorded as captured, no edits.

## Component scorecard, 0–5
0 absent/broken, 1 prototype/material deficit, 2 functional but limited, 3 evidenced production quality, 4 advanced contemporary techniques with comparable evidence, 5 measured best-in-class. U unverified. No average over U.

| Dimension | Live parent → held candidate | Evidence |
|---|---|---|
| Photorealism / materials | 2→2 | Same original raster plates. Real material response unverified. |
| Geometry & scale | 1→1 | Layered CSS, not metric spatial architecture. |
| Lighting, GI, reflections, shadows, atmosphere | 2→2 | Static art and CSS, no dynamic light transport verified. |
| Character anatomy, rig and motion | U→U | Not assessed in corridor. |
| Camera, effects, staging | 2→2 | Parallax and fades unchanged in kind. |
| Input/game feel | 1→2 | Scene selection/recovery and 3/3 route/movement checks; compact hit deficits. |
| UI integration/legibility | 1→2 | Visible title/status, 44px controls, artwork unobstructed by picker, but radio/compact failures. |
| Pacing/load/memory/device scale | U→U | Mixed one-run timings; no physical GPU/memory evidence. |
| Polish/regression | 1→2 (diagnostic only) | Full-page recovery now verified; hold for release safety. |

## Industry scorecard
Relevant documented social casino competitors: [FlowPlay Casino World](https://www.flowplay.com/games-casino-world) (community, player-built city and party rooms, avatars; same broad web/social genre), [Digital Leisure The Four Kings Casino and Slots](https://store.steampowered.com/app/260430/The_Four_Kings_Casino_and_Slots/) (PC social multiplayer casino, avatar customization). Reference [MDN image decode](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) and [W3C target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) for release technique and accessibility design (24 CSS px baseline with exceptions; our 44px design objective is stricter, not full conformance). [Three.js color management](https://threejs.org/manual/pages/color-management.html) is a future physical-material pipeline reference. No comparator client run, no common platform/settings/hardware measurements.

| Metric | Industry status |
|---|---|
| Original environment realism and dynamic geometry, animation | Below documented interactive/avatar world scope; quantitative comparison U. |
| Gameplay depth and feel | U; no competitor session or Blueback gameplay tested in this pass. |
| Camera/interactions, desktop/mobile controls | U vs comparator; Blueback diagnostic numbers above. |
| Input latency, frame times/stability | U; no synchronized rig/GPU. |
| Loads and memory | U; mixed controlled times, no memory data. |
| Navigation/onboarding | U; candidate floor navigation 3/3, simultaneous mobile misses. |
| Accessibility | U vs competitor; target size and reduced motion verified in emulation only. |
| Audio, narration, Ezmerelda | U; muted, media blocked, no listening or device output. |
| Save and recovery | U vs competitor; only scene ID recovery verified. |
| Network/multiplayer/reliability | U; controlled scene faults not native network stress. |
| Demo and receipt flow | U; health DEMO_ONLY, visible disclosure partly obstructed; no receipt transaction. |
| Georeferenced fidelity | N/A corridor; map portfolio tracked separately. |

**Outperforming: none measured. Comparable: none established under matched method. Below: documented feature scope only. Unverified: comparative performance and every nonmatched metric.** No above-industry-leader claim.

## Prioritized backlog / release
P0: resolve mobile overlay with assigned audio/presentation worker; validate all door/picker hit centers at compact portrait/landscape, game route, assistive tech, physical phones and actual listening. P0: complete exact current-main CI and relevant release suite, ensure no interference with separate floor dominoes/slot work, check real mobile/desktop and authorized Cloudflare release path. P1: true metric hallway geometry (original architecture), authored calibrated PBR materials, HDR probe/baked GI, correct reflections/shadows, LOD and texture budget; cannot claim photorealistic real-time AAA from static artwork. P1: apply the same measures to all games with fair rotation. [112-row portfolio matrix](portfolio.md). **No deployment**: current compact hit failures are sufficient to hold even if CI subsequently turns green.
