# Gulf Fleet — original decorative liner cradle continuity
**2026-12-30 CST — RESERVE ONLY; DO NOT MERGE, RELEASE OR DEPLOY.** Map expansion pause, map stability stop and release freeze remain binding.

Exact parent `3fa906c8e8ea3fcf8e4eee5ab64ea08acde1fe39` ([#273](https://github.com/therealstablegenius/blueback-gaming/pull/273)), not main. Current main inspected `fefa5cf867fc1cba7c933ef12eba965977b8c9f6`. This child preserves the prior five deckhouse skirts and separate [#163](https://github.com/therealstablegenius/blueback-gaming/pull/163) chart changes (not combined). Existing non-geographic ornamental civilian liner mesh; the board is authoritative independently of the background. No shared engine, actual map/world data, route, board, gameplay, payout, accounts, audio, saved state or service change. Source hashes verified for 13 downloaded source/build/test files against parent Git blobs. Original source mesh `47d637e391bd45b90fe478fb9b6d8546f29a0685`; candidate runtime blob `cddee1afce8ea5898904f8c81235d0f1e44e4f30`. One runtime insertion in fleet-ocean.js only.

## Asset provenance and scale
Existing original eight boat props float 0.12 model units (120 model-mm) above the promenade. Two simple original gray tapered cradles per boat: 0.12 along X, 0.15 tall, 0.065 base width, 0.19 top width; inboard feet seat 0.015 into the original deck roof and the top seats 0.015 into the boat underside. Fictional visual design, *not* a calibrated vessel or certified life-saving device design. Use the same original palette/material system (Standard roughness .66 / metalness 0 on high, Lambert on compact). Prior #273's general NOAA vessel reference and original authored geometry establish provenance; no real vessel copied and no new third-party visual/media/data acquisition. Exact model space only, not real-world cruise ship dimensions. Existing silhouette, all original geometry, material and ocean texture preserved. No maps. No new runtime dependency.

| Real native r170 comparison | Parent | Candidate |
|---|---:|---:|
| Actual ray-probed support pairs (3 liners × 2 tiers × 16 positions × 9) | 864 | 864 |
| Unsupported pairs | 864 | 0 |
| Maximum unsupported air gap | 119.9999 model-mm | 0 |
| Minimum base/top embed | none | 14.9999 / 15.0003 model-mm |
| Original triangles retained | 1,014 | 1,014 |
| Total tris / shared liner (both desktop and compact) | 1,014 | 1,206 |
| Vertices / shared mesh | 1,870 | 2,254 |
| Decorative liner mesh draws / scene | 3 | 3 |
| Total decorative liner tris / three instances | 3,042 | 3,618 |
| Existing water tris high / compact | 4,608 / 1,568 | unchanged |
| Texture and silhouettes | original | unchanged |
| New textures/materials/GLBs | 0 | 0 |

Exact triangle multiset, original bounds and ripple SHA-256 verified. Existing model checks pass on both parent and candidate; *990/990* previous deckhouse probes still seated. New native pair test checked actual mesh triangles with DoubleSide raycasts, all 864 original roof and boat samples and actual gray cradle upper/lower surfaces; no bounding-box-only claim. Original test-universe.mjs Fleet 60 seeded games test extracted verbatim into fleet-rules.mjs, ran once each on exact source core, both pass. No casino ledger or payment test requested or executed. Syntax checked using ESM input.

## Actual local software-WebGL tests
Pinned existing Three 0.170.0 package (SHA-256 `4a608a355dcaba72e0e5383cdc814303f5b6060b43c238cdf6932dceb699238d`); ephemeral Chromium test-only package @sparticuz/chromium 141.0.0 (SHA-256 `a7d30eaa6afa9a7ba7594cfa6c0a47b9769011285261b583dca8f406ba89e085`) from npm; no dependency additions or binaries committed. Chromium 141.0.7390.0 with ANGLE SwiftShader, actual local isolated parent & candidate application. Existing fleet.html, fleet.js, CSS, core, audio and narration modules and walk-kit match their parent blob hashes; served locally, sound disabled by the existing preference (no media files fetched/played). Four cases (1280×720 desktop keyboard high, 390×844 touch-emulated compact, each parent & candidate). Original game boots actual WebGL2, shuffle, solo shot and AI response, two-player handoff/shot, context loss and restore, state preservation; 4/4 passed without page, HTTP, or external requests. Paired board states equal within each device mode, including issued shots and messages. No cross-device determinism claimed. Fixed orthographic asset camera/projection exact within each pair; actual rendered single asset mesh 1 draw in both, 1,014 → 1,206 triangles. Matched screenshots are original geometry in WebGL, not gameplay-camera claims. Game screenshots show the original board, which occludes much of the decorative vessel; on touch the rest of board is below the scroll fold and was reached by taps. No geometry outside original props changed. Existing low-poly stylization remains, not photographic fidelity.

Reproduce with existing three and Playwright, an executable Chromium, two exact local floor module closures including the pinned Three module; no live requests:
```sh
node deploy/test-fleet-cradles.mjs PARENT/fleet-ocean.js axiom0-casino/floor/fleet-ocean.js
FLEET_MODEL_SOURCE=PARENT/fleet-ocean.js node --test deploy/test-fleet-model.mjs
node --test deploy/test-fleet-model.mjs
node docs/realism-evidence/2026-12-30-fleet-cradles/fleet-rules.mjs PARENT/fleet-core.js
node docs/realism-evidence/2026-12-30-fleet-cradles/fleet-rules.mjs axiom0-casino/floor/fleet-core.js
CHROMIUM_PATH=/path/to/chromium node deploy/fleet-cradle-pair.mjs PARENT_FLOOR CANDIDATE_FLOOR OUTPUT
```

- [Native](native.json) and [actual paired browser](browser.json)
- Desktop [before](before-desktop-asset.png) and [after](after-desktop-asset.png), touch [before](before-touch-asset.png) and [after](after-touch-asset.png)
- Existing page: desktop [before](before-desktop-game.png) / [after](after-desktop-game.png); touch [before](before-touch-game.png) / [after](after-touch-game.png)
- [Coverage](coverage.md). No dense GPU/device benchmark, frame pacing or FPS measurement, actual audio, full-repo/build or release gate claim. Preserve original design and original audio.

## Coordination and release hold
Reviewed 23 parent and 25 main workflow definitions. No workflow changes. The unique realism branch matches no production push selector; a draft PR stacked on #273 may run existing read-only graphics checks. No main merge, deployment or rollback. Map worker state `disabled_manually`; last observed map-worker run 52748026328 was successful on 3be3b59f, main then fefa5cf8. Latest visible prior Worker and Azure deployments successful on 3be3b59f, no deployment observed for fefa5cf8. Read-only /health, /kc-3d, /truth-ave and /fleet returned HTTP 200 shells; not full playable map health. No map data acquired, expanded, overwritten or activated.
