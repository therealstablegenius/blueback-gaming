# THE DON — fictional weathered-rock reserve candidate (2026-12-28, CST)

**HOLD / draft only.** Dedicated baseline 1c87fde006311308057cfebc6186f38cb372e8e6.
Main inspected 7cfd99b4ac53b143a6c11dc9eefd08d248a6b480. No main, route, production, game-core, narration or rig edits.
The 29 installed MP3s and all previous character improvements were carried forward unchanged. No new recording was found in approved audio PR #105; 201 prepared cues still unrecorded.

## Defect and comparison

Previous r170 DodecahedronGeometry(r,0) has ±0.93417r horizontal bounds, and applying y-scale h/r at y=h/2 yields an unintended exposed height about 1.43417h + 0.06. Across all 450 rock placements (27 chapter/profile combinations, four chapters with rocks), the old exposed-height error was **0.761–7.814 arena units** and burial depth 0.641–7.694. New original irregular, tapered and sloped-crown meshes keep the same X/Z bounds to 0.0000008 arena units; exposed height is h to floating-point tolerance, with 0.015 embed into y=-0.06. Same placement order, seed, nominal parameters and asset draw items. These are decorative arena props, not collision obstacles, measured survey geometry or real combat sites. Existing gameplay collision remains unchanged; physical collision is outstanding.

| Tier | Triangles / rock before → after | Max chapter rock geometry objects | Materials | Existing selector |
|---|---:|---:|---:|---|
| high | 36 → 168 | 46 → 6 | 46 → 1 | desktop |
| medium | 36 → 100 | 46 → 6 | 46 → 1 | factory tested, not exposed in current UI |
| mobile | 36 → 64 | 34 → 6 | 34 → 1 | coarse pointer / existing low override |

Maximum new rock mesh triangle budget 7,728 desktop, 4,600 medium, 2,176 mobile in chapters 2, 3 and 8. Chapter 1: 4,704 / 2,800 / 1,024. No extra per-prop meshes or textures. Geometry/color/normal buffers, one shared vertex-color MeshStandardMaterial (roughness .93, metalness 0, flat shading), no texture atlas, normal map or displacement map. Original asset authored for Blueback Gaming; no third-party images, geometry, music or data imported. Six deterministic variants, peak one material per arena, new ownership on rebuild. Resource disposal now deduplicates shared geometry, material and maps.

Reference for visual vocabulary only (no media copied): NPS [Station 1 Granitic Weathering](https://www.nps.gov/places/geological-trail-station-1.htm) and [Station 4 Joints](https://www.nps.gov/places/geological-trail-station-4.htm). These are qualitative examples of natural weathered shapes, not references for regional geology or exact dimensions. Nominal metric-equivalent arena units, no verified geographic footprint. The existing engine manifest documents Three r170 with optional AXIOM modules; this asset uses only the existing game's r170 WebGL-compatible geometry/material API. No cross-game adoption claimed.

## Executed evidence

- All pinned local game/test/package files compared against the dedicated Git tree blob IDs; 0 mismatches. Three r170 fixture matches the repo's bundled r170 blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7; game-input blob matches 4b86115c18a3ec456b8ac33fc3445f1d6ce1d881.
- Actual local Node 24 suite: baseline 124/124, candidate 127/127. New checks cover 450 placements, all six shape variants in each tier, outward/manifold nondegenerate triangles, finite data, deterministic color/geometry and one disposal per shared GPU-resource object. No full repo build/CI run.
- Independent V8 actual r170 geometry exercise: 3,870 counted assertions across those placements; max horizontal bound delta 7.8749e-7, height error 1.78e-15, all tested unique meshes manifold/outward with positive volume; minimum normalized triangle area 0.01443. Node test is reproducible in the fixture.
- FFmpeg: 29/29 original waveform checks (including measured fictional line envelopes); no new audio acquired. Not a human listening or transcript audit.
- Matched-camera geometry-only CPU diagnostic [geometry-comparison.png](geometry-comparison.png). Actual Three mesh positions projected, then painter shading approximated; not WebGL nor gameplay, no claim of PBR output, visual photorealism, real-world accuracy or hardware performance.
- Paired browser test was authored and attempted. Playwright launch failed because /usr/bin/chromium points to missing /opt/codex/browsers/chromium/chromium in the recovered execution environment; no desktop/touch browser outcomes or in-game images this pass. No frame times, actual render calls, hardware FPS, physical device checks or full nine-episode play claimed. Pending before merging even to dedicated branch.
- Tests: node --test the-don-tests/*.test.mjs and python the-don-tests/verify_reconciled_audio.py. Paired playable/identical-camera browser procedure: python the-don-tests/rock_environment_browser.py --before BASELINE/public --after CANDIDATE/public --output shots --chromium /path/to/chromium. Diagnostic projection: see rock_geometry_preview.py. Browser procedure is unverified this pass.

## Next

Restore local Chromium and rerun paired Chapter 2 desktop/ally and touch/Don movement, audio signal, pause/inspection/resume and actual before/after camera screenshots. Inspect full canyon skyline and dense scene/software graphics metrics then physical device. Reconcile independently updated arsenal PR #266 before integration. Original Don's narration gap remains highest priority; a next compatible environment candidate is city façade grounding/window contact, or rotation to another title if the dedicated branch remains blocked. Do not merge/publish.
