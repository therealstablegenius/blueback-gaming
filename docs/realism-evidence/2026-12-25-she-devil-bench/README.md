# SHE DEVIL — solid original street benches
**2026-12-25 CST • isolated candidate • RELEASE HOLD**  
Baseline: `62fdaedf7fbc22892fc27ec8e1772f0540bab620`. Branch: `realism/she-devil-solid-benches-20261225-1947`. Only production source changed: `axiom0-casino/floor/she-devil-street-kit.js` (the bench plank builder). Existing active graphics weather/lighting/pipeline work, GIS, aerospace NPC integration, casino and THE DON branches untouched.

## Verified problem and material/scale changes

Every bench originally had four single-sided seat strips (the foremost strip had a front face), and three back strips with front, back and top only. They read as thin cards at shallow camera angles. All seven are now original, closed timber box meshes using the same grain bands and pooled atlas; the original steel frame, position, bounding dimensions, seat height, strip gaps, original daylight/weather shader, instancing, lighting and culling are unchanged. Seat 35 mm thick, overlaps steel braces by 5 mm; back 36 mm thick, embeds into steel uprights at least 8 mm in local Z. No collision or GIS alteration; furniture remains behind the existing curb. Seat height 0.47m above the sidewalk; preserved 1.76m × 0.88m × 0.51m model envelope. No new material, texture or runtime dependency; original existing 1024/512 atlas tiers (color, normals and packed ORM); existing low driving matte fallback remains. Original wood cell uses authored roughness 0.62–0.82 and zero metalness; builder in `tools/photoreal/gen_kc_street_kit.py`. End faces use a narrow crop of that same wood texture, not scanned end grain.

Reference for plausible **seat height only**, not a compliance claim: [U.S. Access Board, chapter 9 §903.5](https://www.access-board.gov/ada/chapter/ch09/) gives a 430–485 mm reference range. Geometry is original fictional roadside detailing, not verified survey data, structural certification or an ADA-compliant bench. No manufacturer asset, image, score, or proprietary code imported.

| Diagnostic | Original | Candidate |
|---|---:|---:|
| Closed seat/back slats, each tier | 0/7 | 7/7 |
| Timber board triangles, each tier | 28 | 84 |
| Total near bench triangles | 116 | 172 |
| Total far bench triangles | 108 | 164 |
| Bounding envelope (X/Y/Z) | 1.76/0.88/0.51 m | unchanged |
| Pooled fixture objects (both quality modes) | 11 | 11 |
| High fixture bench instances (near/far) | 1/4 | 1/4 |
| Low fixture bench instances (near/far) | 1/0 | 1/0 |
| Added triangle workload, high/low fixture | 0/0 | 280/56 |

The added 56 triangles per visible bench are a real geometry budget increase; no extra draw objects, materials, textures, lights or passes in the verified CPU pool fixture. GPU memory/frame time and actual draw calls are not measured.

## Evidence and gate

- Four scoped Node groups passed: welded closed edges and winding for each of 7 slats in both tiers, unchanged steel frame and bounding volume; other prop and facade geometry identical for both tiers; six-mode placement parity; actual street kit pool and transform parity with mocked texture acquisition, representative straight 440m first-mission fixture, high/low. See [CPU log](cpu-tests.log).
- [Near before](baseline-near-geometry.jpg) / [after](candidate-near-geometry.jpg); [far before](baseline-far-geometry.jpg) / [after](candidate-far-geometry.jpg). Actual geometry arrays rendered from an identical orthographic camera using the game's original atlas color pixels, backface culling and a simple fixed Lambert-like shade/depth test in a CPU diagnostic. These are NOT screenshots of the live/actual browser PBR scene, not proof of GPU performance. CPU previews visually inspected for near pair; candidate thickness is visible.
- Exact parent blob hashes verified for 51 fetched text/atlas asset inputs plus Three r170; no other game source changed. Generated fixture loader from official Three r170 MIT source (unbundled fixture-only; not in commit). `node --check` passed on changed module; `python -m py_compile browser.py` passed.
- Attempted actual source-page Chromium desktop/touch browser runner; failed before browser launch: `/usr/lib/chromium/chromium: not found` (wrapper installed, binary absent). Playwright bundled executable also absent. **0 browser scenes executed, no paired playable screenshots, no FPS, no hardware or device audio evidence.** Source-page candidate harness is staged and syntax-checked, but its actual interaction, screenshot and renderer assertions remain unvalidated.
- Full build/release/SaaS/AXIOM nested/CI checks not run on this partial fixture. No closed release unit, no merge/deploy. Controlled source diff avoids all rules, controls, saves, audio, account/ledger and production changes. Re-run on full repo and compare current main, inspect actual desktop/mobile images and gameplay, verify full release and hardware before promoting.

Reproduction from branch root with baseline commit, pinned Three 0.170.0, Node, Python + numpy/Pillow and Playwright:
```sh
node docs/realism-evidence/2026-12-25-she-devil-bench/prepare-fixture.mjs /tmp/she-devil-bench-pair
cd /tmp/she-devil-bench-pair
node --test bench.test.mjs
node export-geometry.mjs
python geometry-preview.py
CHROMIUM_EXECUTABLE=/path/to/working/chromium python browser.py
```

## Aerospace acquisition review (source-only, not imported)

- Main has existing native Three r170 renderer, AXIOM KTX2/meshopt/streaming/IK pipeline, HyperAerospaceCore, Sky Run integration, KC civil air NPCs and newly merged Earth-rate/Coriolis terms. Do not duplicate.
- NASA [GMAT R2026a release](https://github.com/nasa/GMAT/releases/tag/R2026a) (published 2026-05-06) identifies commit `08c2a2aae0b5fed077b2e7b4fda992ff54386c60`. Read pinned [License.txt](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/License.txt), [application README](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/application/README.txt) and [CMake](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/CMakeLists.txt). Root SPDX Apache-2.0 permits reuse subject to license/notice/modified-file marking and patent/trademark provisions; C++17/CMake ≥3.19, wxWidgets 3.2.9 GUI, CSPICE requirement, optional Boost/API/plugins. Third-party and optional plugin licenses/dependencies/security, binary reproducibility and platform compatibility remain unreviewed. No transitive clearing, checksum/build run or commercial deployment permission implied. Useful possible offline educational orbital-reference comparator (civilian cases), not a direct JS game dependency; no SDK imported.
- NASA [Lunar Reconnaissance Orbiter A](https://science.nasa.gov/3d-resources/lunar-reconnaissance-orbiter-a/) is NASA/Christopher R. Meaney credited, listed GLB 639.16 KB, April 9, 2025. [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) generally allows factual/educational simulation materials with source acknowledgment and no implied endorsement; individual third-party, identifiers/trademark and commercial-use terms must be checked. Source page only reviewed. Actual model contents, scale, GLB license/marks/embedded textures, checksum, LOD, and collision not inspected. No download, no clearance, no asset import. No SpaceX asset acquired; none assumed cleared.

**Next**: Blueback Heist, environment/contact (avoid ongoing graphics and production changes). [Coverage ledger](coverage.md).
