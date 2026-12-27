# Glimpse Tile — chapter-specific scene report (reserve)
December 27, 2026 · parent `e84551a74176da2a2ede0cd57d37d687ebbe92ae`

## Why this checkpoint
The original gadget was already playable, but displayed generic "Waiting / Following" text for both data and survivor chapters and omitted safe/secured totals. The new report distinguishes all five campaign objective modes. It reads only internal fictional game state, and does not record, request, or display real camera data.

| Chapter mode | Starting report example |
| --- | --- |
| Rescue | Survivors: 3 waiting · 0 following · 0/3 safe |
| Escort | Survivors: 1 waiting · 0 following · 0/1 safe |
| Collect | Modules: 0/4 secured · 4 remaining |
| Defend | Relay: 0/35s · Beacon 100% |
| Boss | Automaton active · Integrity 100% |

The report updates while active, e.g. a contacted survivor now changes waiting/following counts without spending another charge. Data objectives report collected/remaining, and a disabled fictional automaton reports extraction. The HUD names the **Scene report** action and provides an accessible Glimpse-specific action label. Existing activation semantics remain unchanged: three finite charges per attempt, eight seconds of simulation-time visibility, 12 seconds between activations, pause freezes time. No mission state/score, data/actor positions, difficulty or rules are modified. No sensors, image imports, real-world coordinates, access instructions, network requests, or new permissions.

## Source and asset audit
- Reviewed arsenal parent source, `the-don-production` at `aecbccbda24260a2f3296b598fa829b47f1b0773` (new character rig and narration path) and `main` at `c0c40bb09dd47c06d5dc4af470c158252aa273b4` (graphics v2.9). Shared game-input blob `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881` matches main; both use Three.js r170. Production lacks the arsenal inventory and HUD integration, so this checkpoint does not pretend its features already exist there.
- No character, facial, dialogue, narration, map, physics, vehicle, or unrelated game changes. Existing original PBR mesh and decorative optical animation reused.
- Instantiated and disposed each of 58 catalog models through the existing display API: 33 playable vehicles, 18 playable utilities, two baseline items, five inspection-only concepts, 12 domains. Every reduced tier has fewer triangles than its detailed tier. Sum across the 58 independently inspected models: 52,984 detailed versus 12,042 reduced triangles (not a concurrent scene benchmark).
- Glimpse: **440 detailed / 132 reduced triangles, 12 / 6 meshes** (70% geometry reduction); same asset as parent, no additional GPU resources or texture/model download. Browser verified actual preview triangle counts and canvas disposal. Geometry counts are not device FPS or a hardware benchmark.
- Largest individual pair in the audit: Lark 2,604 / 340 triangles. Candidate for a subsequent scoped art/performance review, not changed here.

## Executed evidence
Local source snapshot from the pinned branch, files hash-checked against Git. Three.js 0.170.0 was installed from the local package cache, copied to the existing static path, and the exact shared game-input source copied to its built path. No production build, live server, or deployment invoked.

- Node v24.24.0: `node --test the-don-tests/*.test.mjs` **217/217 passed** (two new tests above prior 215). All nine episodes x Don/ally tested for live objective report, state nonmutation, finite charges, cooldown, expiry and retry, including actual core contact/collection/safe-arrival interactions with unit fixtures.
- Negative control: running the new report test with the exact parent arsenal implementation fails on the generic legacy label; the finite-charge test still passes. Candidate passes both.
- Loopback Chromium 158 with software WebGL: **5/5 distinct cases** (keyboard: Don/1 and ally/2; portrait touch: ally/3 and Don/9; synthetic standard controller: ally/4). Zero page/HTTP errors, zero camera requests, same 440/132 preview triangles, canvas disposed, selected utility persisted, charge consumed once, cooldown rejection and pause frozen. A second Don/1 run of the expanded script also passed: actual keyboard locomotion and the existing interact action changed the active report from 3 waiting / 0 following to 2 waiting / 1 following without another charge. Browser play used no injected mission state.
- Reproduce from the source snapshot with built `public/casino-floor/three.module.js` and `game-input.js`:
  ```sh
  node --test the-don-tests/*.test.mjs
  python -m http.server 8784 --bind 127.0.0.1 --directory public
  # Separate process; set CHROMIUM_EXECUTABLE when needed.
  THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html python the-don-tests/arsenal_glimpse_browser.py
  ```

## Release boundary
The six workflow files at the arsenal and production heads match; no push trigger targets `the-don-arsenal` and no deployment workflow is enabled by updating this ref. Main's additional workflows were reviewed for trigger paths; the Don release gate is specifically on `the-don-release`. No workflow definitions changed. Draft PR #266 remains review-only; branch comparison before this update was 105 ahead / 34 behind with a nonmergeable PR. Do not reconcile overlapping core/render/character/audio changes in this task. Coordinate a separate reserve integration review with the realism and campaign owners.

Unexecuted: full nine-episode playthrough, integrated production/realism branch build, physical handset/controller, GPU FPS, narration playback, full release gate. No main push, merge, gallery upload, Worker upload or deployment authorized by this document.
