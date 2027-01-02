# THE DON — original continuous civilian nasal profile (reserve only)

January 1, 2027 · parent `70efa4057231b0f03ba2594d81be9b1441d366e3`, prior auricle [#793](https://github.com/therealstablegenius/blueback-gaming/pull/793). Dedicated `the-don-production` remains `1c87fde006311308057cfebc6186f38cb372e8e6`. Main inspected at `acd9cfde9c970608db44de062e680973f61f280c`. Title-local change, no mapping or environmental expansion.

## Defect and result

The fictional episode-seven civilian survivor previously had four overlapping ellipsoids (bridge, tip, two pigmented underside inserts). Inspection of 1,189 rays confirmed 721 first hits on separate primitives and a maximum adjacent 0.053 head-local-unit depth step. This reserve replaces them with one indexed continuous skin surface, using two conforming subdivisions of the small anterior patch, a softer original bridge, rounded tip, symmetric alae and inset underside surface. No skin color change or additional textures. No hero/partner modifications. Outside the tapered patch, 790 of the original 825 head vertices are exactly unchanged; 192 prior hair-contact rays and 18 prior lateral ear-contact checks still pass. Both original hero meshes and civilian non-nasal meshes/transforms remain identical in paired tests.

| Per civilian, head skin + nose | Exact parent | Candidate |
|---|---:|---:|
| Meshes / draw objects | 5 | 1 |
| Vertices | 1709 | 1373 (-19.7%) |
| Triangles | 2880 | 2568 (-10.8%) |
| Ray sample first hits on separate shells | 721/1189 | 0/1189 |
| Surface ray misses | 0 | 0 |
| Max adjacent depth step (0.005-unit grid) | .05299 | .01272 |
| Tip relief from analytic undeformed scalp | .07821 | .07485 |
| Interior paired oriented edges checked | 48 | 976 |

Candidate bridge relief .02886, wing relief .04772-.04921, underside relief .00548-.00596; min tested patch triangle area .000059. These are stylized rig-local units, not measured human anatomy or world metres. Geometry is original project-authored with the existing fictional hero approach as a lawful project reference; no external likeness, scan, texture, asset, media or third-party package was imported. All existing quality modes use the same reduced combined triangle budget; no texture bytes, extra material, additional collision or per-frame computation. No real hardware or FPS claim. Existing roughness .73, metalness 0; not photorealism.

## Executed gates

- All 112 available parent title and test files used for the run matched exact Git blob hashes; every Node test and all 32 narration files were present; only 39 unrelated browser test scripts absent from the local fixture, available in the repo. Existing Three r170 MIT and input blobs independently matched the prior pinned hashes. New targeted tests: 0/2 on exact parent → 2/2 candidate; baseline 190/190 → candidate 192/192 total title tests. Two old tests' intentionally changed civilian mesh counts updated, with hero geometry, morph and non-civilian assertions intact.
- 363 paired animation states and 15 geometry/material/transform fingerprints passed, excluding only the civilian head skin and its replaced four pieces. 790 unmodified base vertices, 976 conforming interior edges. Existing hair-contact, auricle, movement, narrative and saves regressions passed.
- 32/32 narration directory files match the dedicated branch; 29/29 installed original recordings decoded and waveform verified. Nothing changed in narration; 201 prepared cues still lack original recordings.
- Local actual browser run attempted but blocked by missing Chromium executable. Paired identical-camera front/oblique desktop and mobile-emulated native WebGL views, episode-seven playable keyboard/touch, recorded cue signal, surviving movement, save/memory and output metrics are requested via isolated PR-only CI. Parent #793 [native CI](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53220135477) completed successfully; that is NOT current-candidate evidence. No claim of current visual verification until this candidate's CI returns.

## Production checks (read-only)

Current main gallery and actual floor titles checked; unchanged Universe manifest blob `24d6e66064967d93da08f8e8ffebeee7adb0f383` (60 registered doors, not necessarily distinct or all playable); route definitions `62d15661d39fcb756c95bfb179682bcd2225a79d`. All five live HTML route GETs (KC 3D, Truth Ave, Africa, Big Blue, THE DON) returned HTTP 200. Live `/casino-floor/kc-3d.js` exactly matches current main blob `e95f20eb0adda20410dd90ad291aec64fec1e292`, 152400 bytes. HTTP success does not prove map boot. Main's last monitor workflow succeeded; Azure build failed; no release triggered by this work. Map worker disabled_manually. No expansion, acquisition, live mutation, merge, rollback or deployment. No spending.

See [coverage](coverage.md), proof logs and [asset provenance](asset-provenance.json). HOLD / DO NOT MERGE: full visual/browser and release approval gates are separate.
