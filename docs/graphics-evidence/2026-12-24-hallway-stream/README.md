# Casino hallway — scene streaming and interaction audit
2026-12-24, Central time. Parent and observed live build: `d7487e0be956b10901025d93872686e9ea6c31de`. Candidate is an isolated graphics/UX branch, **HOLD: not approved for main or production**.

## Baseline and intervention
The hallway is a layered raster-art presentation (101 selectable existing Blueback scene plates), CSS movement/glints and clickable door overlays, not a physically rendered 3D world. On rapid selection with controlled out-of-order image delivery, the baseline publishes a stale image/name while storage contains the last requested scene. Next-image failure also persists the failing scene ID. Moving the picker below the corridor prevents it overlaying the artwork and navigation. The candidate uses a request generation guard, async decode, timeout, best-effort cancellation, retained opaque prior layer, final cleanup, and publication/storage only after the latest image succeeds. On failure the current scene stays valid and the user can retry; missing saved scene/catalog falls back to flagship. Previous/next, collection and Ez controls are at least 44 CSS px in both axes on tested profiles. Scene title stays visible on mobile. Reduced-motion preference controls fades and door motion; glints disabled under reduced motion. All 10 door link destinations and movement handlers retained, no auth, rules, wallet, backend, audio content or multiplayer edits. No new assets or purchases.

Tradeoff: removed eager neighbor loading, so cold next-scene latency may increase; no real-network saving or latency win claimed. Picker below scene can require vertical scrolling on small screens. Cancellation is best effort and does not establish a transferred-byte saving. Use original catalog/plate assets as checked in; provenance beyond project history was not independently verified. 102 WebP files including an alternate flagship, ~11 MB total; flagship 1672×941 (309666 bytes); three sample numbered plates ~1110×548–550 (100298, 111302, 115660 bytes). No new PBR geometry, HDR, GI, dynamic shadows, camera rigs or skeletal animation added.

## Evidence and measurements
- [Live request log](live-routes.tsv): 25/25 public read-only GETs HTTP 200, including 15 HTML destinations, scripts/assets/manifest and health/build. Health returned DEMO_ONLY. These are responses, **not gameplay or service capacity measurements**. [Asset hashes](asset-hashes.json): eight relevant shipped parent files matched (index, hallway script, CSS, manifest and four plates); opening script checked separately, build header differs.
- [Raw browser results](results.json) and [test log](verification.log), with controlled 404 and request reordering, parent/candidate same server/browser/device settings. Headless Chromium 158.0.8127.0, AMD EPYC 9V74 host, `--disable-gpu`, DPR 1; 960×720 desktop keyboard, 390×844 and 320×568 emulated touch/reduced motion. No physical phone, hardware GPU, calibrated input-latency rig, listening, screen reader, memory profiler or comparably measured competitor available.
- Baseline stale selections in 3/3 paired profiles; last clicked BBH-003, rendered BBH-002 desktop and BBH-001 on both phone profiles. Candidate 3/3 displayed and saved BBH-003. Failed BBH-004 retained scene, palette and stored BBH-003 (3/3) vs parent stores failed BBH-004. Retry and reload succeed in same three profiles. Missing saved scene and failed catalog fallback pass (2/2). No horizontal overflow; 4/4 picker targets at least 44×44 vs previous/next baseline 28×48. 10/10 door center hit checks pass in each profile; local floor door navigation, movement and look input verified, not all destinations' gameplay. Desktop keeps outgoing opacity 1 at start of fade; incoming decoded. Emulated reduced motion commits immediately with one layer. At settle one decoded image DOM node, no two retained DOM images; GPU memory unmeasured.
- Same race request count in each profile: 13→11 image attempts (7 unchanged permanent door art + 6→4 backdrop attempts). Successful response **body sizes in the synthetic fixture** 1,455,568→1,353,506 B, −102,062 B (7.01%). Server response accounting, not client-transferred bytes/cache or real-user bandwidth. First-latest time was variable (desktop 1530→1459 ms, phone 495→586 ms, compact 451→486 ms); single observations with forced timing and different commit semantics; no speed claim.
- [Before](desktop-before-race-initial.jpg) / [after](desktop-after-race-initial.jpg) desktop fixture screenshots, captured in earlier partial browser run; baseline happens during fade, so not color or realism A/B; show layout and picker placement only. [Baseline picker](desktop-before-race-picker.jpg) and [baseline race](desktop-before-race-race.jpg). Final automated run skipped screenshot capture to avoid headless screenshot timeout.
- Build passed ([log](build.log)); table suite 32/32, release 171/171, SaaS 5/5, engine 2/2. Local isolated test completed six paired profile runs and two fallback runs. These are distinct scopes, not a full production browser test or all package tests.

### Reproduction
Install existing pinned dependencies in a test checkout. Build parent with `npm run build:casino`; copy `dist-casino/casino-floor/{index.html,floor.css,hall-v2.js}` into a separate baseline folder. Switch to candidate, build again. From repo root, run:
```sh
BASELINE_ASSET_DIR=/absolute/parent-assets EVIDENCE_DIR=/absolute/output \
CHROME_PATH=/absolute/chromium PLAYWRIGHT_MODULE=/absolute/playwright/index.mjs \
SCREENSHOTS=0 node deploy/test-hallway-stream.mjs
node --test test-tables.mjs
npm run test:release
npm run test:saas
npm run test:engine
```
The test extracts actual built corridor markup, all ten links and movement controls, actual opening/hall scripts and CSS; stubs audio and room router; strict localhost-only CSP, no external media/API. Full-app browser path was blocked by an unrelated external connection; use of the isolated fixture intentionally avoids that external request, **not a replacement for full-app testing**. No purchases, real wagers, private accounts, location collection, or new costs.

## Scorecard (hallway component, 0–5)
0 absent/broken; 1 prototype or material UX deficit; 2 functional but visibly/architecturally limited; 3 cohesive production quality evidenced; 4 advanced contemporary techniques and comparable evidence; 5 measured best-in-class on relevant comparison; U unverified. Scores below are restricted to source and local fixture evidence, not overall casino or verified live gameplay.

| Dimension | Parent → candidate | Evidence / deficit |
|---|---|---|
| Photorealism/material fidelity | 2→2 | Same art plates; no real material response |
| Geometry/scale/environment | 1→1 | Raster layers rather than spatial architecture |
| Lighting/GI/reflections/shadows/atmosphere | 2→2 | Baked imagery/CSS; no dynamic GI evidence |
| Anatomy/rig/animation | U→U | No character rig comparison in hallway |
| Camera/effects/cinematic staging | 2→2 | CSS parallax and fades, not optically grounded |
| Game feel/input responsiveness | 1→2 | Latest-request reliability, movement input checks; latency unmeasured |
| UI legibility/integration | 1→2 | Unobstructed scene, visible title, larger targets, failure status; scroll tradeoff |
| Frame pacing/load/memory/scalability | U→U | Synthetic image request count only; 60 FPS and physical devices unverified |
| Polish/regression safety | 1→2 | Reproducible race/failure recovery in fixture; full app unverified |

## Industry reference (2026-12-24)
Closest documented genre/platform reference: [FlowPlay Casino World](https://www.flowplay.com/games-casino-world) (social casino, avatar interactions, public description of customizable Vegas-style spaces); [The Four Kings Casino and Slots](https://store.steampowered.com/app/260430/The_Four_Kings_Casino_and_Slots/) (PC social casino reference, not equivalent hardware/platform). Reference descriptions are feature scope, not same-method measurements. [MDN image decode](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) documents pre-decoding; it is an implementation reference, not a game benchmark. No competitor client was actually run or acquired in this pass; no matched hardware/resolution/settings, no quantitative industry wins.

| Metric | Industry status | Blueback evidence and limitation |
|---|---|---|
| Visual fidelity, geometry, animation | Below documented interactive social-space scope only; measured comparison U | Static plates, no full spatial/avatar rendering verified |
| Gameplay depth, feel, navigation/onboarding | U | Three local input/navigation profiles; full gameplay and competitors untested |
| End-to-end input latency | U | Synthetic delivery timing not measured input-to-photon |
| Frame times/stability | U | No hardware FPS measurement |
| Load/memory | U | Local request/response-body evidence only |
| Desktop/mobile controls | U | Candidate local target hit and size verified; no comparator or physical device |
| Accessibility | U | Reduced-motion and control size checked, actual screen reader not tested |
| Audio | U | Stubbed; no actual listening, Ezmerelda existing behavior not changed |
| Save/recovery | U | Local scene persistence/recovery verified, no game save comparison |
| Network/multiplayer/reliability | U | Read-only shell responses and local failures; no network load or multiplayer sessions |
| Demo/receipt clarity | U | Production health DEMO_ONLY; receipt flow and real game untested; no wagers |
| Georeferenced map fidelity | N/A | Corridor is fictional, map portfolio tracked separately |

Classification: outperforming = none proven; comparable = none established by matched method; below = feature-scope deficit above, not head-to-head measured ranking; unverified = quantitative and all other metrics. Explicit aim remains stable 60 FPS and photorealistic real-time rendering, not achieved in this pass.

## Priorities and release hold
1. P0: full app desktop and physical mobile test (including Ezmerelda, ten destination flows, cards/dominoes and existing sound/multiplayer), keyboard focus and screen reader; full integration intentionally withheld.
2. P0: synchronize with traffic/stability worker on live deployment before any release; revalidate previous Tunk/Pitty candidate #116 against current restored table engine (#118).
3. P1: original metric corridor geometry and calibrated materials, baked indirect illumination/probes, physically plausible reflections, LOD and device tiers. Establish actual GPU frame-time/texture-memory baseline prior to rendering changes; measure load and input on comparable actual hardware.
4. P1: next rotation weakest area with verified access; coordinate THE DON and civic map with assigned workers. [Portfolio matrix](portfolio.md) covers 88 source routes/experience aliases, not 88 independent verified games. Maintain previous evidence for untested components.

Do not merge or Cloudflare deploy until all relevant integration gates and current-main revalidation pass. No production changes in this pass.
