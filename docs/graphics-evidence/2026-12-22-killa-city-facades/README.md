# Killa City Arena: masonry facades (2026-12-22)

Paired local run, same build harness, same seeded Math.random, same fixed poses (KillaCity.core.setPosition + look).
`before` = main's killa-city.js served through a route override; `after` = this commit. Chromium 158, ANGLE SwiftShader software renderer, DPR 1, API requests blocked.
Probe: `deploy/probe-killa-city-facades.mjs`. Raw numbers: `results.json`.

| Run | Facade meshes | rAF (Hz, software) | Moved (m) | Errors | Bytes |
|---|---:|---:|---:|---|---:|
| desktop 1280x720 before → after | 0 → 5 | 1.8 → 1.5 | 1.23 → 1.11 (keyboard W) | none | 4,019,131 → 4,024,798 |
| mobile 390x844 touch before → after | 0 → 5 | 4.0 → 3.7 | 10.64 → 10.64 (joystick) | none | 4,019,131 → 4,024,798 |
| desktop ?quality=low before → after | 0 → 0 | 2.5 → 2.3 | 2.62 → 2.94 | none | 3,996,503 → 4,002,170 |

The low tier runs the old code path (no facades). The low-tier screenshot mean abs pixel difference is 1.08/255; the only visible difference is the clock text. rAF on this shared software renderer moves about ±0.3 Hz between identical runs, so it is not a GPU benchmark. The facade textures are generated at load (no downloads); +5.7 KB of JS.
