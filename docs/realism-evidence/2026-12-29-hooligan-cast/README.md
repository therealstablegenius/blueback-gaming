# Hooligan KC — original, grounded neutral cast (reserve only)

**HOLD — no merge, deployment, production update, compiled export replacement or map write.** Parent `reserve/hooligan-kc-godot-20261228` exact commit `3929f35c29e4c1d148c9821a36c068039f0c657a`; separate child `realism/hooligan-cast-20261229-0947`. All 26 pinned project files were fetched locally and independently checked to their Git blob SHA before baseline tests. Current main `ae35d3e95b35d56969e3403bc2101511ec133dbc` was inspected along with gallery and route source. Main's existing Hooligan Web export is not modified. The separate Hooligan KC standalone main `3893406ecd32cf0febae190e0c0fbdcbf0a73b1f` matches the original `hk_cast_visual.gd` and `main_alley.gd` source blobs. The separate standalone cinematic-audio branch `c6c9b5f1d22a16205ebef63987e53e2bf7ba5218` is not edited; reconcile it explicitly before any integration. Existing PCK integrity [#516](https://github.com/therealstablegenius/blueback-gaming/pull/516) is a distinct docs/tools candidate; its browser distribution is not patched by hand.

## Defect and intervention

The actual original scenes had a capsule for the body plus four disconnected sphere-like pieces for head, hair and hands. No lower limbs or soles. Existing actor visual geometry was nominally 75–130 mm above each root's local floor; this is a measured model-coordinate gap, not proof of the physics collider penetrating terrain. Keep the fictional all-Black adult cast direction and existing palettes, relative actor positions, collision volumes, player controls, enemy/companion logic, campaign rules, marker placements and all 13 scene layouts. Change only the visual factory. The candidate retains the old capsule node and its material but hides the primitive visually once an original stylized 19-piece neutral stance has been instantiated. Three authored shoulder/hair proportions, separate arms/forearms/hands, pants, thigh/shin, two shoes, head and neck. The original skin colors and shirt materials are reused; new materials are original simple nonmetallic PBR solids, no external textures, music, photogrammetry, likeness scans, or proprietary game assets. No new map, real-world coordinates, source data, audio, scene or camera logic.

The 1.87–1.92 m authored figures are approximate fictional adult dimensions, not surveyed anatomy. The AXIOM browser calibration figure is 1.78 m; Godot source does not bundle AXIOM Three.js or the shared runtime, so no cross-engine asset or rig claim. Cylinder ribs/ellipsoid topology are original primitives; this is **not** a high-detail skin rig, facial anatomy, gait/IK or photoreal asset. All actors use a single bounded geometry resolution (16 radial segments and eight sphere rings), not yet separate quality tiers. Geometry falls by 85.7% but visible meshes rise 5→19; actual draw calls, material batching, shadows, frame pacing and native GPU performance have not been measured. Keep as an isolated candidate; later batching and real skinned animation require their own evidence.

## Executed local results

Native Godot 4.8.stable.official.6b1d9928d, local headless import and original smoke on pinned source and final candidate. Both pass 76 original assertions, including each of 13 distinct campaign objective modes. In the additional test, each actual campaign scene is instantiated, all actors counted (39 crew placements, three family placements and five patrol placements), original body collision radius/height checked, and a short actual Input action drives CharacterBody physics at spawn. This is not a full campaign playthrough.

| Measurement (47 placements) | Parent | Candidate |
|---|---:|---:|
| Actor geometry at the nominal root floor | 0/47 | 47/47 |
| Individual named sole contact | 0 modeled | 94/94 |
| Minimum vertical mesh bound | +0.075 to +0.130 m | -0.000000004 to +0.000000008 m |
| Model total height | 1.840–1.960 m | 1.870–1.920 m |
| Conservative model width | 0.980 m | 0.699–0.769 m |
| Model depth | 0.700–0.840 m | 0.357 m |
| Actual visible mesh triangle count per actor | 20,352 | 2,904 |
| Visible mesh instances per actor | 5 | 19 |
| Headless scene/movement/geometry checks incl. 3 proof exports | 261 | 2,047 |
| Original campaign smoke | 76/76 | 76/76 |
| Actual short spawn movement, all 13 scenes | 2.1291676 m each | 2.1291676 m each |

All checks passed. Named neck, shoulder, elbow, wrist, hip, knee, ankle, shoe and hair **AABB overlap** checks are coarse nominal contact tests, not proof of a watertight skin surface or collision during walking. The render-only factory is idempotent and leaves original collisions and body node intact. A negative control on an offline copy shifted each sole up 40 mm; 94 individual contact assertions failed (158 total failures) and the test exited 1. Original and candidate camera/UI/movement, mission logic and campaign state source files are byte-identical. [Raw measurement results](results.json).

![Before: actual Godot buffer geometry in fixed CPU view](before.jpg)

![After: actual Godot buffer geometry at the identical camera](after.jpg)

Both reviewed images were generated from actual Godot procedural vertex/index buffers with the same fixed orthographic CPU projection and approximate neutral lighting. They are specifically **not** screenshots of the Godot renderer, texture/shadow validation, gameplay or mobile graphics evidence. The visible low-poly joints are still stylized; the images make the corrected silhouette and lower support clear without pretending final realism.

## Reproduce

On a clean checkout of parent and candidate, copy only the candidate geometry test .gd/.tscn into the parent test directory (not the visual factory). Use separate output directories.

    godot --headless --editor --path parent/apps/hooligan_kc --import
    godot --headless --editor --path candidate/apps/hooligan_kc --import
    godot --headless --path parent/apps/hooligan_kc res://tests/hk_smoke.tscn
    godot --headless --path candidate/apps/hooligan_kc res://tests/hk_smoke.tscn
    mkdir -p geometry/parent geometry/candidate
    godot --headless --path parent/apps/hooligan_kc res://tests/hk_cast_geometry.tscn -- --parent --mesh-dir="$PWD/geometry/parent"
    godot --headless --path candidate/apps/hooligan_kc res://tests/hk_cast_geometry.tscn -- --mesh-dir="$PWD/geometry/candidate"
    python candidate/apps/hooligan_kc/tests/render_cast_geometry.py geometry evidence

Renderer requires NumPy and Pillow. No assets downloaded. Local Chromium launch attempted and failed before page load: system wrapper could not execute /usr/lib/chromium/chromium; Playwright cached binary also absent. Godot local web export templates absent. No browser screenshots, actual browser desktop/touch play, browser frame timings, physical mobile/GPU or audio tests claimed. The staged PR-only workflow uses pinned Godot 4.3 and nonthreaded web template as in the prior preview QA, two independent temporary exports, read-only local JS test telemetry and Chromium loopback-only coverage: menu, desktop actual input motion, emulated touchscreen start, paired capture, no external requests. No touch locomotion exists in pinned original Hooligan source, so emulated touch movement intentionally remains a blocker even if startup passes. Browser runner is staged, not locally executed; do not infer it passed. The extra QA autoload is installed only in disposable test copies, not production game project settings or exports. Godot 4.3 verification remains pending.

## Release safety and next

Checked 24 pinned parent and 25 current-main workflow files (25 unique); Azure and Cloudflare deploy push triggers are main/named azure branches; the Misfits release-specific branch is excluded, as are voice/the-don release triggers. This new branch is excluded from deployment triggers and the new workflow is PR-only contents-read on an exact isolated base/head. Existing scheduled monitor restore, map worker and homes writes are separate risks, not invoked or altered. Current main Cloudflare run [52544213661](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52544213661) reports success; Azure [52544213868](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52544213868) failed. Not a live map health claim. #563/#565 own map recovery and mobile Map tap diagnosis; no overlap. Production, map data, other games, missions, saves, payments, accounts and shared engine untouched.

Next: actual paired browser evidence; original-source reconciliation against dedicated audio work; real touch locomotion and resolved-distance gait/foot contact; realistic facial/character geometry, proof of GPU/frame budgets and full shared release gates. Preserve dedicated THE DON approved narration and audio coverage review. No release authorization. See [rotating portfolio ledger](coverage.md).
