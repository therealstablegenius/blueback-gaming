# I-70 low quality road material • December 25, 2026 (CST)
Base live and main afe6fecad57ffba3fde4c8cfc81c4ca44759d235, existing high-tier road kit remains untouched. This is original procedural color material, not a new geometry or a photorealism claim. 256×512 existing sRGB RGBA texture, repeat over 11×24 gameplay metres, unchanged shader, UVs, draw count, road boundary, paint placement, random-call count/order, gameplay, audio and networking. Existing high-quality tier unaffected when its road kit loads. Original four feathered wheel paths, shoulder paving joints, physically scaled grain, restrained wear inside white and yellow paint. No assets reused.

## Scorecard
0 broken, 1 severe, 2 obvious deficiency, 3 usable, 4 polished and measured, 5 same-method leader-equivalent or better, U unverified. No averaging U. Low tier only.
| Rubric | Before | After (pending test) |
|---|---|---|
| Material fidelity | 2 flat, random grain and perfectly uniform paint | U |
| Geometry/scale/detail | U | unchanged |
| Lighting/indirect/reflections/shadows | U | unchanged |
| Character/anatomy/animation | U | unchanged |
| Camera/cinematic effects | U | unchanged |
| Game feel/input | U | unchanged, test actual controls |
| UI legibility | U | unchanged |
| Performance/load/memory | U | same nominal texture bytes, software timing pending |
| Polish/regressions | U | build/engine/visual/resume evidence pending |

[American Truck Simulator and Euro Truck Simulator 2 lighting system](https://blog.scssoft.com/2021/03/under-hood-new-lighting-system.html), released commercial driving references, and [Three.js PBR](https://threejs.org/docs/pages/MeshStandardMaterial.html). Commercial titles have documented broader rendering systems. No comparable test on same hardware, no outperforming claim. Gameplay depth, latency, load, GPU memory, actual devices, save/recovery, network/multiplayer, real-world map accuracy, onboarding, audio listening, accessibility beyond tested touch/keyboard, reliability and comparative fidelity U. Source geometry and georeferenced world maintained; route uses compressed distance.

## Reproduce
On Ubuntu 24.04 Chromium SwiftShader at DPR1: 1280×720 day keyboard, 390×844 day touch reduced motion, 844×390 night touch reduced motion. Build compiled site, run release and SaaS, pair baseline module with candidate compiled shell. Use seeded texture fixture identical across variants; capture color texture and scene, sample paint and track pixels, actual accelerator, collect 24 RAF intervals (software scheduling only). Isolated local origin; block external media and network. No actual listening or real hardware FPS claim. Review screenshots, tests and main sync before release. Keep rolling backlog for high fidelity road details, vehicle customization and physics coordinated with gameplay workers and real GPU/device coverage. 
