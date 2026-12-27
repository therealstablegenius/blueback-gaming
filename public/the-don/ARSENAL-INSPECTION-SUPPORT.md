# THE DON — inspection support artwork (reserve, 2026-12-26)

## Original concepts

Refine existing **Trace Gloves** and **Sable Kit** instead of multiplying
assets. Trace Gloves now have mirrored, layered graphite mitts, dark palm
inlays, ceramic dorsal panels and original luminous leaf symbols on both
faces. Sable Kit has a layered slate case, sculpted front and rear bezels,
a rotating fictional status gem and a rear glyph. Detailed tiers retain
decorative accents and reduced tiers preserve both front and rear identity.

Both are **inspection-only** catalog concepts: no equip/operate action,
inventory charge, effect, combat mechanic, real equipment specifications,
internal components, external assets or textures. Their existing IDs,
descriptions, gameplay readiness and model registry are unchanged.
The shared static turntable uses the existing render-on-demand pose clock;
no new rendering loop, context or material family.

## Measured geometry

| Concept | Parent detailed/reduced triangles | Updated detailed/reduced triangles | Updated detailed/reduced meshes |
|---|---:|---:|---:|
| Trace Gloves | 256 / 160 | 336 / 216 | 22 / 12 |
| Sable Kit | 380 / 120 | 404 / 152 | 15 / 9 |

Canonical catalog still has **58** inspectable entries across 12 domains:
33 separate vehicle operations, 18 selectable utilities, two standard-issue
displays and five concept previews. Summing individually instantiated
previews gives 52,852 detailed / 11,874 reduced triangles (not simultaneous
scene geometry). Both updated models remain below 3,000/350 triangle
and 25 detailed mesh budgets. No new imports or binary assets; model source
increased by 1,069 bytes.

## Verification

Parent arsenal SHA `4939176c5a56c1986f6fe3f480cde94894a6303f`.
97 unchanged scoped fixture files / exact pre-edit source copies matched
their Git blob hashes, plus shared Three.js r170 and input source matched
`6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and
`4b86115c18a3ec456b8ac33fc3445f1d6ce1d881` respectively.

- Node 24.24.0, `node --test the-don-tests/*.test.mjs`: parent **194/194**,
  candidate **195/195**, no failed or skipped tests. New targeted regression
  fails on parent and passes on candidate.
- Actual Three.js raycasts: front and rear leaf/glyph are the nearest
  visible surfaces for each glove and Sable Kit in each tier; matching
  inspection silhouettes, mirrored glove group positions, consistent token
  pose over time, valid PBR materials, no texture dependency.
- Existing nine-episode, two-role and mobility tests passed in the scoped
  suite. JavaScript syntax and Python test compilation checked.
- Browser smoke extended to verify exact detailed/reduced rendered metrics,
  rear-angle retention, non-equipable concept rows, and optional screenshot
  capture for the four updated protective/support models. A comma-separated
  model filter now supports a focused run without changing the full default.
- **Executed real Chromium 158.0.8127.0 / Playwright software WebGL** against
  the isolated local source server with
  `THE_DON_MODEL_ID=veil-vest,dune-mask,trace-gloves,sable-kit`.
  Desktop 1366×768 and portrait 390×844 touch emulation: all eight model
  viewport checks passed, including front/rear LOD renders, exact counts,
  preview canvas reuse, actual WEBGL_lose_context loss/recovery, keyboard
  focus and synthetic standard controller X activation in a launched
  campaign. Zero page errors in either viewport. 24 local screenshots
  captured; selected detailed/reduced front and rear frames inspected.
  No screenshots added to the game payload.

| Model | Actual high/low rendered triangles (both viewports) | Actual high/low rendered draws |
|---|---:|---:|
| Veil Vest | 392 / 240 | 22 / 12 |
| Dune Mask | 756 / 236 | 15 / 8 |
| Trace Gloves | 336 / 216 | 22 / 12 |
| Sable Kit | 404 / 152 | 15 / 9 |

These are measured WebGL render counts, not GPU timings or FPS. Physical
mobile/controller testing, full browser catalog sweep, full repository build
and integrated release gate remain unexecuted.

## Release coordination

Main `c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6`, foundation
`3c733e5f91278e55f8f64594b7575380b902d237`, and arsenal parent checked.
Main aviation builders, PBR vehicle, marine, terrain, original NPC motion,
SimKit, GLTF asset rig and shared controller APIs reviewed read-only; no
new dependencies imported. Campaign and regional map blobs remain identical
on both Don branches. Arsenal parent is 90 commits ahead / 33 behind the
foundation; do not merge realism or narration changes into this art pass.

Reviewed all six arsenal workflow definitions and 23 main workflow
definitions. Declared production push triggers target main
(Azure build also matches azure-**); voices matches voices and Don release
validation matches the-don-release. No declared production push trigger
matches the-don-arsenal. Existing draft PR #266 targets the foundation.
No merge, workflow dispatch, production write, live/gallery publication,
character, facial, dialogue, campaign, ledger or unrelated changes.

Next: review Lightbridge (last remaining concept after these two) and
coordinate a separately authorized foundation/realism integration; retain
the distinction between inspection art and functioning loadout equipment.
