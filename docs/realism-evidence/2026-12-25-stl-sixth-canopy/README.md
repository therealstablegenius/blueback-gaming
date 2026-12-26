# Show Me the Dark — Night 1: Sixth Street canopy continuity
2026-12-25 CST | isolated `realism/stl-sixth-canopy-20261225-2347` | parent `e3ff8db77b583f020ee9509006b7063308e8a924`
  
## Scope, provenance and compatibility
Night 1 (No Refunds), existing fictional scene; original procedural Three r170 geometry only. All 14 existing post positions preserved; no real surveyed footprint/engineering approval claimed. The original slab did not cover two end posts and had no visible transverse/longitudinal load path or foot plates. Rebuilt just the canopy using original steel and timber meshes, with braced bays, seated bases and boards bearing on each frame. A generic component reference is OSHA's [supported scaffold overview](https://www.osha.gov/etools/scaffolding/supported), used as conceptual visual reference for runners, bearers and bracing, not copied assets or construction/safety guidance. The original fictional scene remains independent of GIS. No new textures, geometry imports, lighting, sound, gameplay collision or changes to NPCs, map, mission, input, or saves. Existing opt-in AXIOM/Three render pipeline and materials retained; no full-engine adoption claim. Shopfront graphics draft #114 and other worker resources untouched.
  
## Evidence
| Metric | Parent | Candidate |
|---|---:|---:|
| Uprights outside roof footprint | 2/14 | 0/14 |
| Post foot plates / cross beams / rails / braces | 0/0/0/0 | 14/7/2/12 |
| Roof boards | 1 slab | 60 |
| Roof Z extents (m) | −185.50 to −153.15 | −188.00 to −157.30 |
| Roof width / top level (m) | 2.60 / 5.46 | 2.60 / 5.46 |
| Minimum brace bottom (m) | N/A | 4.0731 |
| Canopy draws, both tiers | 15 | 3 |
| Canopy triangles desktop / mobile | 460 / 460 | 1,700 / 1,476 |
| Scene draw calls desktop / touch | 311 / 287 | 299 / 275 |
| Scene triangles desktop / touch | 62,424 / 60,234 | 63,664 / 61,250 |
  
Sidewalk .085 m, base plate .04 m thick, post foot .125 m; board top 5.46 m, 0.35 m roof end overhang on each end. Metal roughness .50/metalness .60, timber .95/.03. Desktop 10-sided post, mobile 6-sided; 3 instanced objects in both, no new texture bytes or lights, no new collision bodies. Dedicated cleanup disposes all three instanced meshes. These are measured geometry/renderer counters not measured physical hardware times or FPS.
  
### Pair: same camera, same seeded scene
Camera (3.1,1.62,−153) looking at (7.6,4.35,−168), FOV 74°, deterministic seed, source-page capture. Desktop 800x600 / portrait touch 390x650.
  
| Parent | Candidate |
|---|---|
| ![Parent desktop](baseline-desktop.jpg) | ![Candidate desktop](candidate-desktop.jpg) |
| ![Parent touch](baseline-touch.jpg) | ![Candidate touch](candidate-touch.jpg) |
  
### Executed checks
- [Canopy exact source delta, geometry/contact/material regressions](canopy-tests.log): 5/5 passed using actual extracted block and Three 0.170.0. Both tiers.
- [Parent](baseline-rules.log) and [candidate](candidate-rules.log) 13/13 scoped existing story/rule test groups (including available nights × choices, ledger, environmental hazards, dialogue metadata; RECORDING=1 disables real MP3 inventory checks). The final cleanup addition was render-only and was exercised by the browser check. Mapping tests were not run.
- [Four local source-page Chromium sessions](browser-results.json): real Night 1 launch, keyboard and CDP emulated-touch stick motion, pause/resume/menu. 4/4 passed; zero page errors or lost WebGL contexts. Motion distance unchanged: desktop 6.1473 m, touch 4.4824 m. All three candidate instanced mesh dispose events observed per profile. SwiftShader software renderer; rendering/compile held between input steps to fit the available software GPU. No continuous full-game play or timing benchmark.
- The local pinned snapshot lacks existing limestone, wet asphalt and sidewalk PBR webp textures and optional postfx/gltf modules; both revisions fell back identically (see missing entries); audio muted and external requests blocked. Full build, CI, real device/hardware frame timings, dense scenes and audible playback NOT run. No release readiness claim.
  
### Reproduce scoped evidence
Materialize pinned parent and candidate source snapshots under `baseline/` and `candidate/` respectively, retaining floor paths and compatible project runtime dependencies. The local fixture used cached Three 0.170.0 as `three.module.js` in both floor directories; it is not a new repo dependency. Place these evidence scripts in `evidence/` at their common parent:
- `node --test evidence/canopy.test.mjs`
- Run the repo's scoped night tests under each revision with RECORDING=1; consult logs for scope. For actual recordings, restore licensed/approved assets and run full inventory and playback separately.
- `CHROME_PATH=/path/to/chromium python evidence/paired.py` (Python Playwright, Chromium 158.0.8127.0). Source snapshot screenshot and JSON results written to evidence. No external audio/network requests.
  
## Portfolio and aerospace
See [rotating coverage ledger](coverage.md). THE DON's isolated head remained `3c733e5f91278e55f8f64594b7575380b902d237`: 29/230 original recordings verified in prior passes; 201 unreconciled. No additional approved replacement originals discovered; no competing code.
  
Existing original procedural spacecraft/orbital core inspected. Aerospace candidate evaluated, not imported: [poliastro v0.17.0 exact source license](https://github.com/poliastro/poliastro/blob/c7d12e9b715d3fd60f2be233af707d5b97617d39/COPYING), MIT, copyright 2012–2021 Juan Luis Cano Rodríguez and team, redistribution/commercial use subject to notice; [exact dependency manifest](https://github.com/poliastro/poliastro/blob/c7d12e9b715d3fd60f2be233af707d5b97617d39/pyproject.toml). Repository archived; Python >=3.8,<3.11, 11 runtime dependencies including astropy, numpy, numba, scipy, pandas, plotly, astroquery. Incompatible with browser ESM/Node ≥24 and local Python 3.12 without an isolated toolchain. Dependency licenses, security, performance and integration not qualified. HOLD; possible offline reference only after full review. No newly cleared/imported NASA, SpaceX, or other external asset or code, no spending.
  
Next: WICKED CRICKET then BLACK SALT, subject to current work and compatibility. Game-specific branch only; do not merge, deploy, or change production without release gate.
