# THE DON — protective concept art, reserve milestone (2026-12-26)

## Original art change

The locker already contained a complete canonical registry of 58 inspectable
entries. Refine two existing, inspection-only concepts rather than creating
duplicate assets or presenting prototype art as playable equipment:

- **Veil Vest:** sculpted two-sided slate/teal shell and yokes, original
  fictional relief-leaf markings clearly visible from either side at both LODs,
  more dimensional chamfered pouches, layered decorative rear pads and trim.
- **Dune Mask:** ceramic sand hood with a stepped metallic visor frame,
  optical face, fictional luminous trim and a rear identification emblem in
  both LODs. Detailed tier retains extra decorative side accents.

Both use the existing original procedural Three.js r170 PBR material
library, two-tier LOD and shared static locker/hangar turntable. Geometry
remains visual-only: no functional equipment/armor specification, model
downloads, textures, external markings, cooldown or inventory changes.
No new model IDs or gameplay mechanics. No change to the character mesh,
face, dialogue, narration, cinematic, camera, mission/map, device/controller
mapping or shared runtime. The five concepts remain inspection-only.

## Measured and tested

Source fixture from arsenal parent
`3c4d15be7bd91360107efc1eca93ee862ba00e1a`: 151 selected text files
(Don JS/HTML/CSS/JSON, scoped Node/Python tests, shared input, root package)
matched the immutable Git blob hashes; Three.js r170 source blob
`6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` also matched. Shared
input blob `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881` unchanged.

| Concept | Before high/low triangles | After high/low triangles | After high/low meshes |
| --- | ---: | ---: | ---: |
| Veil Vest | 268 / 172 | 392 / 240 | 22 / 12 |
| Dune Mask | 672 / 176 | 756 / 236 | 15 / 8 |

Both remain below the existing generic 3,000/350 triangle budgets per
detailed/reduced utility model. The modest increase improves the rear and
three-quarter silhouette rather than multiplying assets. One preview is
constructed at a time; these are geometry/mesh counts, not GPU time, actual
draw counts or frame-rate measurements. No extra material family, texture or
context. The edited runtime file adds 1,407 bytes of source.

- Node 24.24.0, `node --test the-don-tests/*.test.mjs`: exact parent
  **193/193**, candidate **194/194**, zero failures/skips.
- New regression instantiates actual Three.js models, checks named 3D
  part presence, raycasts front and back emblem visibility (nearest hit,
  not merely scene-graph existence) on both LODs, tests emissive PBR,
  comparable bounding dimensions, reduced geometry/mesh budgets and
  lack of texture dependence. Fails on exact parent, passes on candidate.
- Existing eight-angle camera fitting, model registry, cleanup/lifecycle,
  keyboard/menu/role paths, nine campaign episodes and separate vehicle
  operation tests continue to pass. This is not a full browser playthrough.
- JavaScript syntax and Python browser test compilation pass. Expanded real
  browser smoke to verify inspection-only labels, expected high/low rendered
  triangle counts and rear 180-degree angle retention at either quality,
  with optional front/rear desktop/portrait screenshots.
- Attempted Playwright/Chromium; installed launcher exited 127 because
  `/usr/lib/chromium/chromium` does not exist. No browser scenario or
  screenshot ran. Physical mobile/controller, GPU draw/readback, FPS,
  full repository build and integrated release gate remain unverified.

Canonical registry measured with actual models: **58** entries across 12
domains (33 separate vehicle operations, 18 selectable utilities, 2 standard
issue displays, 5 inspection concepts). Summed separately instantiated
previews: 52,748 detailed / 11,786 reduced triangles, not simultaneous
scene geometry. No change to fleet or utility behavior.

## Coordination and release freeze

Main `c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6`, foundation
`3c733e5f91278e55f8f64594b7575380b902d237`, and arsenal parent inspected.
Main's existing aviation, shared vehicle/seat, SimKit rig/aviation, terrain,
civil NPC and controller interfaces reviewed read-only; avoid importing
real operational specs or unrelated world dependencies. Campaign and
regional-map blobs remain identical on foundation and arsenal. Arsenal was
89 commits ahead and 33 behind foundation before this checkpoint; no
character, narration or campaign integration attempted here.

Reviewed six arsenal workflow definitions and 23 current main definitions.
Production deploy push triggers are main (Azure build also matches
`azure-**`); voices matches `voices`; Don release validation matches
`the-don-release`. None of the declared production push triggers match
`the-don-arsenal`. Existing draft PR #266 targets the foundation and
is coordination only. No merge, production deployment, workflow dispatch,
live/gallery publication or unrelated game/account/payment/ledger edits.

Next: run two-viewport WebGL render evidence in an executable browser;
review the three remaining inspection-only concepts before any new art;
coordinate production/realism reconciliation in an explicitly authorized
integration/release pass.
