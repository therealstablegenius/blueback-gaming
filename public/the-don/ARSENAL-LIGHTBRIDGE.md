# THE DON — Lightbridge inspection artwork (reserve, 2026-12-26)

## Original concept

Refine Lightbridge, the last of the five remaining inspection-only designs
reviewed in this art pass. Its existing segmented silhouette now reads as
an impossible-light relief span: three chamfered graphite tiles, sculpted
ceramic insets, luminous leaf motifs, symmetric edge ribbons and a floating
decorative status crystal. The crystal moves and turns using the existing
inspection pose clock, consistently in both detail tiers. Detailed surfaces
have extra metallic trim and optical inlays; reduced detail retains the
original silhouette and all three visible leaf motifs.

No geometry, materials or markings imported. No dimensions or construction
specifications for a real bridge, deployable equipment, attack procedure,
or gameplay mechanic. Lightbridge remains inspection-only. No new item ID,
charge, cooldown, equip/operate path, texture, renderer, or context.

## Measured geometry

| Model | Detailed triangles / meshes | Reduced triangles / meshes |
|---|---:|---:|
| Exact parent | 300 / 25 | 132 / 11 |
| Refined Lightbridge | 432 / 25 | 300 / 14 |

The reduced tier stays under the existing 350-triangle and 18-draw gates;
the detailed model keeps the existing utility-model cap of 25 meshes.
The geometric increase preserves a more recognizable low-detail design,
not a performance improvement claim. Runtime model source adds 1,151 bytes;
no binary payload. No extra materials or simultaneous preview models.

The catalog remains **58 original inspectable entries in 12 domains**:
33 separate vehicle operations, 18 selectable utilities, two standard-issue
displays, and five inspection-only concepts. Counts by domain: Air 16,
Sea 8, Land 6, Protection 5, Infantry 4, Communications 3, Engineering 3,
Espionage 3, Reconnaissance 3, Rescue 3, Logistics 2 and Medical 2.

## Verification

Feature parent `b2d7f570835c4eef022df072224e8e7e9947352a`.
153 selected Don runtime, test and documentation files matched the exact
parent Git blob hashes; the original regional map, narration manifest,
Three.js r170 and shared game-input also matched the expected blobs.
Only the artwork, its native/browser regressions and this report change.

- Node 24.24.0, `node --test --test-concurrency=1 the-don-tests/*.test.mjs`:
  exact parent **195/195**, final candidate **197/197**, no failures/skips.
  New Lightbridge identity case fails on the parent; the independent
  camera case passes both. Test asserts actual visible raycast hits on
  each of three leaf marks in both LODs, mesh/material bounds, preserved
  inspection-only status, texture independence, matching animation pose
  and all eight turntable orientations. Existing global geometry gate
  remains unchanged. All existing scoped chapter, role, controls, fleet,
  utility and preview tests pass. JS syntax and Python compilation pass.
- Actual local Chromium 158.0.8127.0 / Playwright software WebGL,
  `THE_DON_MODEL_ID=lightbridge`, 1366×768 desktop and 390×844
  touch-capable portrait emulation: exact rendered **432/300 triangles,
  25/14 draws** in both. Front/rear detail-switch angle retention,
  inspection-only row, one canvas reuse, keyboard/focus, actual context
  loss/recovery and synthetic standard-controller X in the launched
  campaign passed. Zero page errors. Six local screenshots visually
  inspected; no screenshot added to the game payload. Portrait is
  emulated and the existing smoke clicks controls, not a physical tap.
- Full actual WebGL catalog sweep, same executable and isolated source:
  **116/116 model/viewport trials, 232/232 nonblank detailed/reduced
  readbacks**. All 58 models in both viewports reused one preview canvas,
  then disposed it; zero page errors or GL readback errors. The complete
  actual per-tier triangle/draw counts matched between viewports. Total
  individual high/low triangles 52,984 / 12,042 (77.27% reduced); maximum
  triangles 2,604 / 340, maximum draws 31 / 17, minimum nonbackground
  pixels 4,081. Lightbridge's two tiers read back 13,326 / 13,108
  nonbackground pixels. Counts are independent sampled renders, not
  concurrent scene geometry or GPU frame time. Sweep activates the DOM
  handlers directly and does not independently test pointer actionability.

An initial art candidate exceeded the pre-existing 25-mesh utility limit;
merged the decorative inlay into a single insert per tile and reran the
whole suite on the corrected candidate. Initial browser attempt could not
reach a server launched in a different shell; restarted the local server
with the browser in one shell; only completed final-candidate runs above
are counted. No hardware FPS/temperature, physical handset/gamepad,
assistive technology, audio recording or full repository build claimed.

## Coordination and release freeze

Inspected main `c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6` (latest
recheck `1311fb41a9ef6afb390237bdf2ec875063a9bba3`), production
`3c733e5f91278e55f8f64594b7575380b902d237` and arsenal parent. Main's
Axiom graphics/LOD and asset-license docs, aviation, maritime art,
vehicle physics bindings, original NPC scenery, terrain, camera and
shared input interfaces reviewed read-only. Reused the Don model factory
and locker instead of importing unrelated systems or asset packages.
Campaign and regional-map blobs match both branches. Parent was 91
commits ahead and 33 behind the production foundation. Production's
newer realism and recorded narration are independent; the arsenal
branch's narration manifest still lists no recorded files. Do not claim
the complete production/arsenal integration, nine-episode playthrough,
or release gate from these scoped art tests.

All six arsenal workflows and 23 main workflow definitions reviewed;
main workflow blob SHAs unchanged at latest recheck. Declared production
push triggers target main (Azure build also matches azure-**); voice
workflow matches voices and Don validation matches the-don-release.
No declared production push trigger matches the-don-arsenal. Draft
PR #266 already targets the foundation. No production/main merge,
deployment, workflow dispatch, live/gallery publication, character,
facial, dialogue, narration, map, campaign, or unrelated games/account/
ledger/payment changes.

Next: review all five concept previews in the integrated foundation,
coordinate realism and narration reconciliation without overwriting
either worker, run the release validation on an authorized isolated
integration branch, and collect physical-device and frame-time evidence.
