# Casino table tier: asset provenance (2026-12-21)

No third-party image, texture, model, font file, HDRI or audio was added in this pass.

| Asset | Where | Source | Author | License |
| --- | --- | --- | --- | --- |
| Card faces (standard pips, framed court monogram), Blueback card back | `graphics/table-art.js` (`cardFace`, `cardBack`) | Drawn at runtime on a canvas | Original for Blueback Gaming | Project's own |
| Domino faces/backs, chip tops/edges | `graphics/table-art.js` | Drawn at runtime on a canvas | Original | Project's own |
| Felt fibre, wood grain, roulette wheel art, craps layout print | `graphics/table-art.js`, `axiom0-casino/floor/casino-hall.js` (`felt`) | Procedural canvas noise and vector drawing | Original | Project's own |
| Slot reel symbols | `graphics/table-art.js` (`slotFace`) | Redrawn from Howard's existing in-code symbol art (unchanged design) | Howard Rice / Blueback | Project's own |
| Lighting environment | Three.js `RoomEnvironment` (already a dependency) | [three.js](https://github.com/mrdoob/three.js) r170 | three.js authors | MIT |
| Fonts | System `Georgia, serif` stack via canvas | Not bundled | — | No file distributed |

All materials are Three.js `MeshPhysicalMaterial`/`MeshStandardMaterial` parameters set in code. Procedural fallbacks are the only path; nothing is fetched at runtime.
