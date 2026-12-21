# Blueback Gaming graphics north star (Howard Rice, Dec 21, 2026)

This is the target standard for every graphics worker. Each change should move at least one pillar forward, scored in `graphics-quality-baseline.md`. Be honest about the scores: browser WebGPU/WebGL can get close to the references, but no score of 10 goes in without side-by-side evidence.

## 1. Environment realism (target 10/10)
- High-fidelity architecture with each building modeled on its own, real-world proportions and geographically accurate streets (OpenStreetMap plus measured references).
- 2K–4K physically based textures (albedo, normal, roughness/metal, AO), delivered as KTX2 and chosen by quality tier.
- Detailed interiors, furniture and objects in the environment.
- Realistic pavement, vegetation, windows and signage.
- Weathering, surface imperfections and details that tell a story about the place.
- Dynamic weather and time of day, building on the existing kc-sky system.
- Realistic water, vegetation and environmental physics.
- Seamless level-of-detail transitions and world streaming.

## 2. Character realism (2/10 → 10/10)
- Anatomically accurate original human and animal models, with full skeletal rigs authored in Blender.
- Realistic faces, expressions and eye movement.
- Physically believable skin, hair, fur and clothing.
- Motion-captured or professionally authored animation, retargeted onto the original rigs. CMU and other free-to-use mocap is allowed if the license is recorded.
- Inverse kinematics for hands, feet and contact with the environment.
- Natural transitions between walking, running, fighting and riding.
- Muscle deformation and secondary motion.
- Lip sync for Ezmerelda and the other speaking characters, using visemes generated from the existing voice audio (for example Rhubarb Lip Sync, MIT license).
- Believable werewolf transformations.
- Characters must stop looking like assembled geometric shapes and start looking like living beings.
- References: MetaHuman (Eriksholm), a werewolf, a horse riding system.
- Characters stay original. Howard, Ezmerelda and the werewolf are improved, never replaced with stock models.

## 3. Lighting realism (3/10 → 10/10)
- Physically based lighting.
- Global illumination or a believable real-time approximation: probes or baked lightmaps, SSGI on the high tier.
- HDR environment maps.
- Accurate contact shadows and ambient occlusion.
- Physically plausible reflections, with SSR or probes on the high tier.
- Volumetric fog and atmospheric scattering.
- Calibrated exposure and cinematic color grading (AgX/ACES plus a LUT).
- Realistic glass, water and metal.
- Selective ray tracing where the hardware supports it. Browsers don't expose hardware ray tracing yet, so use the WebGPU path-traced or screen-space approximations on capable devices and say so plainly.
- References: a luxury interior render, a gaslight/candlelight period scene, a photoreal freeway.

## 4. AXIOM Hyper-Engine graphics pipeline
- Three.js, moving to the WebGPU renderer with WebGL2 fallback.
- Blender, run headless from scripts in `tools/blender/`, for original models and skeletal rigs.
- glTF/GLB delivery; KTX2 texture compression; meshopt geometry compression (gltf-transform build step).
- Inverse kinematics.
- Spatial audio. Placement only: never change the audio or voice content itself.
- Adaptive rendering with low, medium, high and ultra tiers plus dynamic resolution.
- Asset streaming for larger worlds.
- Automated visual regression testing: screenshot diffs in CI to prevent graphical deterioration.

## 5. Production priorities by game
| Game | Target |
|---|---|
| Werewolf in London | Photorealistic London; original cinematic werewolf characters and transformation |
| Truth Ave | Recognizable Kansas City streets and landmarks |
| She Devil | Realistic characters, vehicles and mission environments |
| Blueback Estates | Authentic horses, riders and luxury properties |
| Oracle | Cinematic architectural world |
| Casino | Photorealistic machines and tables |
| I-70 | Authentic highway driving environment (current hero) |
| Killa City | Production-quality urban arena |
| Ozark Deep | Cinematic underwater exploration |
| River Run | Physically believable water and vessels |

## Hard rules
- Keep everything that works today.
- No changes to game rules, RTP, credits, RNG, auth, multiplayer, audio/voice content or backend logic.
- Assets must be original or CC0 / licensed for commercial use, recorded in `graphics-asset-licenses.md`. No spending without Howard's OK.
- Phones must stay playable: the existing look remains the low-tier fallback.
