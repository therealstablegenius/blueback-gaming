# HEAVELL — ceiling-supported original pendant (reserve only)

**Base:** main `61238d251361098b10dc3b52aae296c15af5895b`, original renderer blob `40921a3084cc50ee457a003d4a9fcb7aebbb3f5d`. Candidate renderer `bb1c1df87d79f72141491c16ed6ff343a4e42ee1`. Only `VeilZone.home()` in heavell-kit.js and this evidence directory change. This is the already-authored fictional first-chapter interior, not a geographic area or external model. Prior home chair support, street lighting, street controls and Sea of Glass candidates remain distinct and unmerged.

## Physical geometry and source provenance

Existing visible ceiling height: 2.985 m; the original cone ends at y=2.620 m, floating 365 mm beneath it. Original lamp dimensions and illumination were preserved. Candidate: tapered open shade (560 mm base diameter / 220 mm top diameter / 240 mm tall), socket, emissive bulb, top collar, 305 mm suspension stem and ceiling rose. Original shade material (roughness .7, metalness 0) remains; collar/socket/canopy rough metallic material (.52/.65), stem rough dark finish (.85/.05), bulb roughness .3 with warm emissive finish. One existing PointLight at (0,2.35,-0.6), existing color, distance 9, decay 1.6, exact flicker formula, unchanged. No physical electrical/wiring model, collision or load simulation. Dimensions are chosen to suit the already-authored fixture, not a real product measurement.

General assembly reference, consulted Dec 30: [Besa Lighting J-series shade installation guide](https://www.besalighting.com/wp-content/uploads/2022/10/jkit.02_rev9_4.pdf#page=1) and [Meridian M7034 assembly sheet](https://images.belamiecommerce.com/supplier/Meridian/specsheets/M7034_Inst.pdf#page=1). Reference for ordinary ceiling-to-suspension-to-shade construction only; no design, illustration, dimensions, photos, wiring instructions, CAD or other property copied or acquired. Geometry and material values are original procedural Blueback assets. No external texture/model/license obligations added. Existing Three 0.170.0 and built postfx unchanged.

| Native geometry, metres unless indicated | Baseline | Candidate |
|---|---:|---:|
| Ceiling gap | 0.365 | 0 (tolerance 1e-5) |
| Maximum abs dimensional gap across 5 aligned connections (bulb/socket, socket/collar, shade/collar, collar/stem, stem/rose) | no connections | 3.25e-9 m |
| Shade base diameter × height | .56 × .24 | unchanged |
| Fixture mesh count | 1 | 6 |
| Normal desktop triangles | 20 | 800 |
| Mobile low triangles | 20 | 384 |
| Fixed desktop detail scene calls / triangles | 35 / 4316 | 40 / 5096 |
| Fixed touch detail scene calls / triangles | 28 / 2642 | 33 / 3006 |

Two existing quality paths: 20 segment shade/stem/collar and 20 sphere longitude × 12 latitude for normal desktop; 12 segment and 12 × 8 sphere for low/mobile. +5 mesh submissions, no new external assets, no new textures, no new lights. Per-frame motion and game collision unchanged; the modest fixture geometry is rebuilt only upon a preexisting scene rebuild and disposed by existing VeilZone lifecycle. No performance/FPS claim, frame times not measured. Additional high/medium system quality overrides are not independently gated for this title.

## Actual tests

Actual local HEAVELL title with loopback static serving and original pinned dependencies and texture blobs; Chromium 158.0.8127.0 software SwiftShader, Three 170 WebGL2. Desktop default quality (shadow enabled, existing postfx from cached build); emulated touch low (shadow disabled). Four scenarios pass: base and candidate, each keyboard/touch move, release/settle, pause, resume, real existing chapter and underlying solids/initial goal/ledger parity, point-light parameter parity. 0 page errors, 0 failed requests, 0 blocked requests, 0 console warnings in final runs. Candidate desktop moved 1.079 m, candidate touch 0.884 m (not identical-step/timing comparisons). Detail captures are actual rendered scene at identical camera/target per viewport; dynamic lamp flicker remains live until snapshot, so not pixel-identical or photometric calibration. The actual game captures show real HUD/input state (not fixed viewpoints). All runs muted through the ordinary UI; no recorded or audible narration claim.

Initial diagnostic uncovered two harness issues: OS Chromium launcher has no binary, so used existing cached Chromium; first checkout lacked texture blobs and generated postfx, exact repo texture blobs copied from existing local cache and existing generated postfx staged for final runs. First desktop baseline loaded the same pinned files with a harmless appended final newline from patch transport; 29 top-level unchanged source blobs plus renderer baseline subsequently hash-verified against GitHub, and candidate desktop/touch executed after normalization. No semantic source change to dependencies. Source SHA256 data included. The browser script is intended to be reproducible on a fully built checkout using `CHROMIUM` and `LD_LIBRARY_PATH` as appropriate.

`RECORDING=1 node --test test-heavell.mjs`: 10/10 native tests reported pass, but setting RECORDING bypasses local recording file presence assertions. Actual generated catalog filenames were independently compared with the pinned GitHub directory listing: exact 183 expected/183 present; no missing/extra. Audio bytes, playback and duration not checked. Native tests cover three authored chapters across four choices, ledger, movement and trial paths and ending branches. No full release build, complete CI, physical handset/GPU benchmark, playable production map, other books, SDK integration or full browser campaign claimed.

Reproduce: stage pinned generated Three and postfx in the existing floor directory (full normal repo build, not a deployment), save original renderer with git show, then:
```sh
python docs/realism-evidence/2026-12-30-heavell-pendant/browser-pair.py . /path/to/base/heavell-kit.js axiom0-casino/floor/heavell-kit.js /path/to/evidence
node --test test-heavell.mjs
```

## Release hold

Inspected all 26 main workflow trigger definitions. The realism reserve branch name is excluded from deployment pushes (Worker main; Azure main/azure-**; school exact school branch; other dedicated release/voice branches). PR graphics gate is verification only. The latest main Worker run [52887003032](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52887003032) failed, the last observed Azure run [52882281207](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52882281207) failed on earlier main, and [monitor 52886937535](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52886937535) succeeded; no independent full live map boot proved. Map-worker workflow state disabled_manually. Direct live page read could not be completed through web fetch. No production changes, main merge, release, geographical expansion, or automated rollback. Reserve only.
