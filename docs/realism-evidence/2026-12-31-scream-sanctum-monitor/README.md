# No One Can Hear You Scream — grounded observation monitors, existing Chapter 9

**RESERVE ONLY / DO NOT MERGE, DEPLOY OR ROLL BACK.** December 31, 2026 Central. The exact selected parent as inspected is [#706](https://github.com/therealstablegenius/blueback-gaming/pull/706), `c15382dea0f292186d03f27c35d2970b68e3de64` (old gallery and church support work retained). Current main `efc95ff21561009557f1aeead637278f9a551e57`. Dedicated THE DON remains untouched. This is a title-local prop in an existing fictional interior, not geographic scenery or a new map.

## Confirmed defect and measured correction

Six existing observation display housings were unsupported, each 1.375 m above floor y=0. Add six original fixed equipment stands, using one cached box geometry and one existing iron PBR material (roughness .6, metalness .55). Each has a 720 × 60 × 460 mm base, 140 × 1,255 × 140 mm upright and 480 × 60 × 300 mm mount. All three joints and floor contact meet the model's existing housing exactly within 0.002 mm test tolerance. The base, post and mount are all contained in the original housing horizontal footprint; no new textures, no movement of existing housings, tables, screen panels or original collision envelopes. Not a real manufacturer's stand or a structural design; no mass/strength simulation, new collision or hardware performance claim. Existing decorative monitor shells and blank emissive faces retain their original stylized look. The supports are static visual props; player collision is intentionally unchanged. See asset-provenance.json for rights/reference, source scale, material and triangle budget. Public reference is used solely to understand the general base/upright/mount principle, without copying any shape or dimensions.

| Metric | Exact parent | Candidate |
|---|---:|---:|
| Monitor housings | 6 | 6 |
| Unsupported monitors | 6 | 0 |
| Unsupported span | 1,375 mm | 0 within tolerance |
| Original stand pieces | 0 | 18 |
| Entire chapter 9 mesh objects | 70 | 71 |
| Entire chapter 9 mesh triangles, pre-cull | 2,714 | 2,930 |
| New instance batch / triangles | 0 / 0 | 1 / 216 |
| New texture bytes | 0 | 0 |
| All nine collision and marker arrays | unchanged | exact equality |
| Other eight world mesh objects and triangles | unchanged | exact equality |

Current AXIOM engine README and seven asset entries inspected. This title owns its Three.js r170 geometry/material pipeline; no cross-title imports, render changes, new engine dependencies or quality settings. Same small mesh across existing quality options; the frame submission may include all 18 instances if one is visible, intentionally no FPS improvement claim.

## Native checks

Node v24.24.0, 59 exact source/test/asset files re-read and matched remote Git blob SHA, including original voice bytes, vendor/license, and existing regressions. Test title-local `node --test tests/*.test.js` uses pinned actual Three geometry with minimal Canvas API fixture for procedural texture creation.

- Exact parent 39/41 with expected absence-of-support/contact and disposal failures; candidate 41/41.
- Inherited 37/37 passed on both. New focused 2/4 → 4/4.
- All nine marker and obstacle lists identical; eight unaffected chapters' logged metrics exactly equal. No audio, input, saves, mission or shared runtime edits.
- Geometry/material, six preserved monitor transforms, 18 measured support pieces, bounding boxes, batch lifecycle, and world isolation verified. Logs and metrics retained.

## Actual local browser pair

4/4 actual game sessions on software WebGL 2 (baseline + candidate desktop high 900×600 and mobile-emulated touch low 390×740), with real keyboard/CDP touch movement, pause freezing, resume, chapter 2 swap, chapter 9 re-entry, reload/checkpoint and original chapter 9 narration request. Four separate fixed-camera renders verified equal projection/view matrices and no context loss, page errors, non-favicon failed HTTP requests or external network requests. Voice requests returned HTTP 200; no audible output or mix quality measured. All eight JPEGs visually inspected; the fixed desktop and touch camera clearly show the new floor-to-display support, while the mobile gameplay HUD and frame edge still obscure some furniture as previously. The original emissive blank display and stylized materials are not photorealism.

| Fixed-camera measured submission | Parent | Candidate |
|---|---:|---:|
| Desktop draw calls | 32 | 33 |
| Desktop triangles | 372 | 588 |
| Touch draw calls | 14 | 15 |
| Touch triangles | 156 | 372 |

No physical GPU or device FPS, dense scene performance, continuous full chapter replay, or full campaign claim.

The initially installed Chromium stub lacked a binary. Disposable test-only @sparticuz/chromium 158.0.1 package (npm MIT wrapper, tarball SHA-512 `0e47bee3d11584765316268d57ae55efe53458240cbd0a757034acd78cf2e6548fbb9850824bf4675dcbf493827d328c18898712137d47f0653ae80b13e1b957`, Chromium executable SHA-256 `78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`) provided Chromium 158.0.8127.0. First launch failed because SwiftShader ICD/library search did not resolve; retained failure log; rerun placed matching bundled SwiftShader libraries alongside executable and set LD_LIBRARY_PATH and VK_ICD_FILENAMES. Browser tooling is not included in runtime or repo.

Reproduce from disposable exact parent/candidate copies: title tests are copied into each game's tests/ and package.json into game root just as existing gate does, with the new regression copied to parent for negative controls. Run `node --test tests/*.test.js` in both game directories. Run `BROWSER_PATH=/path/to/chromium python tests/realism/scream-sanctum-monitor-pair.py <parent-root> <candidate-root> <output>` with a functioning software WebGL or supported graphics installation; harness only serves loopback and uses the exact source and original narration. Harness adds disposable fixture pages to both local copies; not runtime changes.

## Release and map safeguards

Current main Worker [53032221702](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53032221702) success, Azure [53032221635](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53032221635) failed, monitor [53032521506](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53032521506) success including existing real-browser smoke. Direct read-only GET on /health, /kc-3d, /truth-ave, /no-one-can-hear-you-scream and /the-don all returned 200, not full live map boot/recovery certification. Map worker state disabled_manually. All 26 distinct main/parent workflow definitions inspected; no production workflow matches branch `realism/scream-sanctum-monitor-20261231-1547` or a draft stacking on #706. Scream pull-request gate is contents-read test/build only. No changes to workflow files, no new map expansion, no live writes, no rollbacks or deployment. Hardware phone/GPU, full episodic campaign, full repo build, shared map tests and CI not qualified. Release remains HOLD.
