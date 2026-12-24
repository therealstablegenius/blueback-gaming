# Blueback graphics QA — Tunk and Pitty Pat
**2026-12-24, 03:49–04:03 CST. Release HOLD.** Candidate only, no deployment. No funds, real bets, private accounts, external player locations or purchased assets.

## Provenance and live baseline
Initial main c1920054bd248df5d0b11bfe3f792e95e1c07afd; synced to 37b6c86eb93f8370cfc98a0efa548ac2d3e9ede7 (GIS worker's update, no touched table/room/stage source differences). The five-file implementation before evidence was 57628106441fb1cd3a2625f2a04a77b10313a615. The build was run after syncing. Production shell checks are [recorded here](live-routes.tsv): 15 HTML and health/build returned HTTP 200; response time is HTTP wall-time, not scene load. /health reported DEMO_ONLY at baseline. The original production and locally built bundle, stage and room CSS hashes matched:
- blueback3d.js: 1690c15d10eccb4f69005fea1f6df1d6633e52f12b18a8b61a8fdfad010f9502
- stage.css: fa453c2cbaf4ce5532196a84b865e6d750e91761b6ee8da512e5129f21a7f78a
- room.css: 65746c8646b1123f7a0d78821e49c08fbb2fa3d1e4ae4d3ff1fec4b457a3f11f
- room.js parent asset: 98aee677a4b642cbf4af36533dd39017dde37ad32b45fe7873948ea4071cedf3. Live fetched after main advanced, same content except the generated build comment.
- candidate blueback3d.js: 4f7efb4b861440f15a3d40bf187327816103f50936633b20fb8f370061a8244b; stage.css: a82fb6575ce56768fa92bb3a4c426f942479dad53d1b67b1070a1d32d0a2a231; room.css: ee384cb4f2f4553a3666f5d762f28060c89936abfe7eea842d074ca3247bf312. room.js: 8d3dc5dbaa6537be52f47936aa75ee5e54d993551f183df70765d8c10b49b2fe (build header changes with commit).
- Live endpoints were not used for play, wagers or account changes. Local in-memory practice server only.

## What changed
- Original procedural 512px artwork, dual indices, rank-accurate center pips, simple geometric court motifs; rounded paper geometry with 1.4 aspect, thickness 0.0048x width (~0.30 mm at a nominal 63 mm card width), original earth/gold and violet woven table art. Not scanned materials or licensed artwork; miniature stage not a measured real 1:1 space. Compact uses inexpensive diffuse approximation; opt-in high uses metallic-roughness material for print/felt and existing environment. Not full GI, HDR capture, ray tracing, or photorealistic casino reconstruction.
- Restrict geometry, preview labeling, deal lift and context-recovery handling to these two games. Preserve pick index to authoritative DOM selection; static preview before seating visibly labeled sample not actual hand. Canonical own hand first, group stock/upcard, compact opponent backs, 44px touch targets, keyboard focus/aria-pressed retention. No game rules, action eligibility, balance, wallet, RNG, backend, audio files or voice behavior changed.
- First test round detected 320px sticky action-bar overlap (5/5 centers obscured in candidate, 12,100 CSS px² overlap). Fixed via in-flow action controls, reran all cases. In-flow layout trades constant sticky actions for an unobscured hand; scroll to actions on short displays. Baseline compact screenshot auto-scrolled during seating; candidate shows all five centers at scrollY=0; do not compare screenshots as identical scroll positions. Both matched across exact room/hand state rather than pixel-by-pixel.
- Source: graphics/table.js, public/room.js, public/room.css, public/stage.css, deploy/test-rummy-table-visual.mjs. No third-party art introduced.

## Matched measurements
Hardware exposed: Linux x86_64 AMD EPYC 9V74 virtual host, 10,206,448 kB reported host RAM (not browser footprint); Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader (Subzero). No physical GPU or phone; mobile DPR=1 emulation, not retail-device throughput. Same local room ID, same seat, hand, phase, controls, render buffer per pair. Baseline then candidate (not randomized order), two warmed calls then six synchronous stageFrame + gl.finish + 1-pixel readback each. Counts are actual GL submissions and triangles. Time includes software raster/readback and possible scheduler effects, excludes whole gameplay, screen refresh and input-to-photon. Never infer FPS, p95 frame pacing or user latency from these six samples.

| Case (CSS viewport / actual buffer) | Draw calls | Triangles | Median ms parent → candidate | Range ms parent → candidate | Result |
|---|---:|---:|---:|---|---|
| Tunk desktop 960x720 / 960x202, reduced motion | 12→12 | 3540→1060 | 40.55→36.00 | 35.9–55.1 → 31.8–47.4 | pass |
| Pitty Pat touch 390x844 / 390x144, reduced | 12→12 | 3540→1060 | 28.55→21.75 | 18.0–46.7 → 15.7–22.2 | pass |
| Tunk touch 320x568 / 320x130, reduced | 12→12 | 3540→1060 | 84.15→11.45 | 56.5–106.3 → 10.2–16.3 | pass; order/scroll sensitivity |
| Pitty Pat desktop 960x720 / 960x202, normal motion and explicit high tier on both reloads | 12→12 | 3540→1060 | 51.80→84.20 | 33.4–56.8 → 63.5–101.0 | interactions pass; performance hold |
| Dominoes unchanged control touch 390x844 / 390x135 | 16→16 | 4860→4860 | 68.70→29.40 | 48.7–217.0 → 24.2–34.7 | pass; timing variation warns against speedup claims |

Geometry is down 70.06% on five-card matched projections, not draw calls, VRAM, CPU or full game. High-tier 62.55% slower median in this run; no release claim. Unchanged Dominoes timing suggests substantial host/order noise. No GL error or observed page/shader exception in measured cases. Candidate after-ready intervals (reload to rendered/room CSS condition) 0.65, 0.65, 1.10, 3.79, 0.92 s, not comparable loads due to no equivalent baseline start and mixed warm-cache/quality conditions. Actual browser memory, actual 60 FPS, sustained animation frame pacing and input-to-photon unverified.

Actual card centers directly hit before→after (initial room state): Tunk desktop 0/5→5/5; Pitty touch 5/5→5/5; Tunk compact 5/5→5/5 (candidate at page top); high 0/5→5/5. All candidate hand targets >=44px both dimensions, zero measured overlap, no horizontal page overflow. Verified canonical selection by real ray-center click/tap; correct index both variants. Candidate real pause UI disables game action controls, resume, keyboard Enter establishes aria-pressed and retains focus. Tunk desktop intentionally lost WebGL; DOM remained usable and selected by keyboard; restore produced rendered state and same room hand. Same practice room reload on each pair. No assertion of screen-reader conformance, full gameplay completion, cross-device save, network RTT, or actual listening. Audio muted by test harness, Ezmerelda UI remained visible; not actual voice proof.

### Evidence and reproducibility
- [All raw results and six measurements per variant](browser-results.json)
- Tunk desktop: [before](tunk-desktop-before.jpg) / [after](tunk-desktop-after.jpg); [full UI before](tunk-desktop-before-room.jpg) / [after](tunk-desktop-after-room.jpg); [sample label](tunk-desktop-after-preview.jpg); [selected card](tunk-desktop-after-selected.jpg)
- Pitty Pat 390px: [before](pitty-mobile-before.jpg) / [after](pitty-mobile-after.jpg); [full UI before](pitty-mobile-before-room.jpg) / [after](pitty-mobile-after-room.jpg)
- Tunk 320px: [before](tunk-compact-before-room.jpg) / [after](tunk-compact-after-room.jpg); [stage before](tunk-compact-before.jpg) / [after](tunk-compact-after.jpg)
- High tier: [before](pitty-high-before.jpg) / [after](pitty-high-after.jpg). Dominoes: [before](dominoes-control-before.jpg) / [after](dominoes-control-after.jpg).
- Create an isolated worktree at baseline c1920054, install existing locked dependencies and run npm run build:casino; save four built assets to BASELINE_ASSET_DIR. On this branch npm run build:casino. With compatible local Chromium + Playwright installed: BASELINE_ASSET_DIR=/path/to/parent EVIDENCE_DIR=/path/to/evidence CHROME_PATH=/path/to/chromium node deploy/test-rummy-table-visual.mjs (optional PLAYWRIGHT_MODULE and CASES). Harness creates private localhost in-memory practice rooms and aborts remote requests. Start at same room hand; collect screenshots, 3D tap, keyboard and recovery. Re-run randomized A/B loads and trace real GPU timings on a phone and desktop prior to promoting.

## Dated per-game scorecard
Internal 0–4 rubric: 0 unusable observed, 1 functional but placeholder/minimal, 2 credible original component with limited evidence, 3 production-quality scene and validated device/accessibility performance, 4 specific leading benchmark exceeded in matched tests; U unverified, N/A not relevant. No overall average where unverified. This is narrow component scoring, not a claim of whole-world realism.
| Dimension | Tunk parent → candidate | Pitty Pat parent → candidate | Evidence/limit |
|---|---|---|---|
| Material/photorealism | 1→2 | 1→2 | original paper/pip/weave; stylized not photographic |
| Geometry/scale/detail | 1→2 | 1→2 | thin rounded paper; GL counters; no scanned real table |
| Lighting/reflections/shadows/atmosphere | 1→1 | 1→1 | same existing lighting; high material only, no validated GI |
| Character anatomy/rig/animation | U→U | U→U | no character work; Ezmerelda UI preserved |
| Camera/effects/cinematic staging | 1→1 | 1→1 | fixed tabletop composition, not cinematic; normal motion tested high |
| Game-feel/input | 2→2 | 2→2 | same index, local pointer/touch; full turn/depth and latency U |
| UI/readability/accessibility | 1→2 | 1→2 | own hand first, focus state, touch and no overlap; screen reader U |
| Performance/load/memory/scalability | U→U | U→U | smaller component, high tier regression; physical hardware U |
| Polish/regression | 1→2 | 1→2 | local demo preview; same projection, pause/resume, Tunk recovery; wider release U |

### Industry comparator matrix (documentation, not matched play)
Primary public listings/background only; no paid games, no copied assets, no comparator session. Genre/platform context: browser Gin Rummy [CardGames.io](https://cardgames.io/ginrummy/) is a released adjacent browser rummy title (sorting, scorecard and invitation), not exact Tunk/Pitty Pat. Exact genres: mobile [Tonk Star, developer listing](https://play.google.com/store/apps/details?gl=us&hl=en&id=com.gariagames.card.offline.tonk), [Tonk – The Card Game](https://apps.apple.com/us/app/tonk-the-card-game/id1566836820); [Pitty Pat, Deuces](https://play.google.com/store/apps/details?gl=us&id=pitty.pat). Exact hardware, resolution, FPS, input methods and settings for comparator sessions not measured, therefore no matched metric ranks.
| Metric | Tunk vs references | Pitty Pat vs references | Next comparable test |
|---|---|---|---|
| Visual fidelity and animation | U | U | capture same hand count, viewport, device, settings; compare print/UI/animation without copying |
| Depth/feel | U; exact mobile listing documents offline five-card single-player and alternate modes; Blueback full round not played | U; Deuces describes 3 robot opponents; Blueback observed two-seat solo table—documented feature gap, not a measured industry ranking | practice full round, opponent/player count and mode coverage |
| Desktop/mobile controls, onboarding, navigation | U industry; Blueback guest practice and index mapping tested | U industry; same local test | same touch + keyboard tasks, track success/time/steps |
| Input latency, frame times, stability, load, memory | U; Blueback software render/readback only | U; high tier slower | 60-second real GPU trace per platform, 3 repeated reloads; report p50/p95 frame times, memory, first usable interaction |
| Accessibility | U industry; local focus/44px/overlap check, no compliance certification | U industry; same | actual screen reader and keyboard-only complete round; 200% zoom |
| Audio | U; muted browser | U; muted browser | actual listening on desktop/mobile, existing Ezmerelda |
| Save/recovery/net/multiplayer/reliability | U industry; local same-room reload and context recovery only; offline listing is not proof of comparable Blueback offline | U industry; same-room reload only | two authorized guest practice clients in staging; reconnect and WebGL recovery; no live money |
| Demo/receipt clarity | U industry; local YOU VS THE SYSTEM + sample label; no actual receipt path | U industry; same | walk through nonfinancial demo / applicable receipt display separately from 777 |
| Georeferenced map fidelity | N/A | N/A | rotate Truth and other georeferenced worlds with civic map worker |

Outperforming: none verified vs industry. Comparable: none verified using matched methods. Below: candidate high tier vs its own controlled parent synthetic timing; Pitty Pat has documented opponent-count gap in observed solo mode, not a measured quality ranking. Unverified: all direct industry metrics. For the rendering workflow, [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) describes metallic-roughness PBR and environment maps; [W3C focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum) guides local overlap fix. These are technical references, not proof of compliance or AAA parity.

## Priority release gates and rotation
P0: do not merge or deploy until high-tier regression evaluated on a physical GPU and wider shared casino bundle exercised; real phone throughput, full practice turn/round, screen reader and actual audio/receipt checks remain incomplete. Keep current production unchanged. P1: standardize matte print texture cache/budget, measure repeat randomized A/B timing, include 6+ card/meld/stock-draw states, preserve exact semantics; no rule changes. P1: rotate untested card game and noncasino scene (arena/hallway/highway) rather than another Tunk-only pass, then city map with GIS worker and Don with its assigned workers. [Portfolio routes](portfolio.md) are a coverage inventory, not a count of unique playable games. No additional purchases or new costs approved or incurred.

## Executed regression suites (synced parent)
- [Build](build.log): PASS.
- [32 table/parlor/slot-receipt/dominoes tests](tables.log): 32 pass, 0 fail.
- [171 release tests](release.log): 171 pass, 0 fail (full-casino, Oracle, chess, Truth Ave, character motion).
- [5 SaaS tests](saas.log): 5 pass, 0 fail.
- [2 engine tests](engine.log): 2 pass, 0 fail.
- Five matched browser cases PASS for interactions, no shader/page errors; high-tier performance is still a release blocker. Total source tests 210, not a complete root-suite run or actual real-device verification.
