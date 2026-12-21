# BLUEBACK GAMING — KANSAS CITY WEREWOLF IN LONDON
## Original environment kit, production candidate 01 — December 21, 2026

This is game-ready geometry and material source, not screenshots or a fictional AAA claim. The original London-inspired modular set is designed for a haunted cinematic British city without using movie/game characters, levels, textures, artwork or interfaces. All geometry and textures were authored procedurally for Blueback in this session. No purchased or third-party assets. References are general architectural forms; these are fictional modular buildings, not measured replicas or OpenStreetMap data.

### Contents
- 8 assets in two levels of detail (16 self-contained glTF 2.0 binary models): Georgian terrace, stone civic hall, Victorian shopfront, cast-iron gas lantern, wrought iron railing (3 m), oak park bench, iron bollard, wet street/kerb module.
- 4 authored 1024×1024 PBR material sets: aged London stock brick, Portland limestone, granite setts and rain-dark asphalt. Each has sRGB base color, tangent-space OpenGL normal, linear roughness and 16-bit authored height. Non-metal materials; no height inference from a photograph.
- 2 pre-baked 1024×1024 distant façade sheets (Georgian and limestone), sRGB base color/emissive, roughness; far volumes avoid per-fragment procedural façade hashes. LOD1 models embed emissive when applicable. Roofs use a separate slate material.
- Blender source scripts, deterministic material authoring script, GLB verification script, manifest with exact per-model triangle counts, mesh primitives, embedded texture count, bytes and SHA256 digest. Preview is an offline Blender Cycles render **of the actual exported LOD0 models**, not gameplay footage. No denoiser available in that renderer; noise is visible.
- All geometry authored in metres (Blender Z up, exported glTF Y up, front faces generally +Z in glTF). Each model uses its own ground origin. Model dimensions and texture scale are in the source.

### Integration into Blueback London
1. Keep this asset library separate from the current live map until profiling; game rules, colliders, mission positions and movement are untouched. Use a new isolated branch based on latest main.
2. Replace the near visual-only fallback block shells with appropriate modules only after matching building bounds; retain the existing physics AABBs and road network. Use shared geometry/materials, instancing, and cache loaded textures by material. Near hero placements initially cover one Covent Garden street, not every fallback building.
3. Import GLB with a version-matched loader and validate that textures remain sRGB/linear appropriately. Use LOD1 beyond an empirically profiled threshold; far façade sheets are simple visual approximations, not surveyed streets. Reserve 1024 source materials for near surfaces; derive smaller device tiers and KTX2/Basis or equivalent GPU-compressed runtime resources after profiling. Independent GLBs intentionally embed textures for portability but repeat texture bytes; deduplicate them before streaming production builds. Do **not** eagerly download the entire kit or instantiate hero geometry city-wide.
4. Preview lighting is offline physically based; runtime requires separately engineered physically plausible light placement, reflected environment, contact shadows, exposure and performance. Do not claim live global illumination or physically verified reflections from this kit.
5. Matched-pose before/after screenshots, full low/mobile and high desktop GPU/CPU timing, cold-start budgets, accessibility/controls and regression checks are required before using the authorized Cloudflare path. Prior London street readback regression remains an explicit hold; use baked façade textures to investigate that cost.

### What still needs production work
- The original lycanthrope protagonist and NPCs require separately authored continuous meshes, skinning, anatomically credible deformation, facial and creature gait animation, grooming/fur LOD and motion validation. No such rig is included. No likeness or assets copied from any existing werewolf film/game.
- Location-specific landmarks, accurate street survey, architectural variation, more interiors, foliage, crowds, atmosphere, audio and mission cinematics are not covered by this first environment kit.
- No 60 FPS claim, no mobile memory verification, no gameplay integration, no deployment; GLB format and triangle-count validation are mechanical, not a full game regression. Visual inspection shows a coherent detailed modular style but not yet ultra-photoreal AAA.
- No game credits, wallet, betting, RNG, auth or backend changes.

### Rebuild (offline)
Python 3 with NumPy, SciPy, Pillow: `python source/create_materials.py`.
Blender 4.3+: `blender -b -P source/create_models.py`; then `python source/verify_assets.py`.
Optional CPU preview: `blender -b -P source/render_preview.py`.
