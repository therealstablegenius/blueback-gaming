# Dungeon Chamber: grounded wall torch supports — 2026-12-26 CST

**Isolated candidate only, release HOLD.** Main parent `2f2b684628d2eb5f9a90d3cdaea19cac44d05d55` (source blob `43e8bdb2c569d811fdeea38676e2b39c926c273c`); candidate source blob `f0a5ccf39f33f170eb4770775ed19a155b0c1777`. Branch `realism/dungeon-sconces-20261226-0347`. Dungeon has an actual /dungeon route and playable source. Courtroom #176 and #225 overlap in courtroom.js; #225 also modifies prison-sim.js. Prior graphics/dungeon-20261222 @931924b3 examined; current baseline includes its architecture/controls. This patch is confined to benign lighting fixtures, not hazard/antagonist prop mechanics, rule logic or other titles.

## Original scene change and evidence

Each of six existing wood torch stems had no physical contact with the visible wall, with nearest stem vertex 464.153 mm in front of the flat wall face. Add an original iron plate, square arm, and closed toroidal holder aligned to each existing stem. Plate and arm contact measured from actual static mesh vertices; ring cross section measured relative to the original rotated stem, not guessed from a screen. The collar's nominal 33 mm inner radius is slightly smaller than the nominal stem radius at that point (34.462 mm); the wooden stem is a six-sided approximation, not a load-tested joint. Arm/ring overlap is AABB evidence, not structural certification. No change to torch locations, stem, lights, existing iron material, movement limit, input, camera, player, quest, gameplay logic, exit or other geometry.

Lawful general reference: the Met's [iron Torch Holder, 55.61.59](https://www.metmuseum.org/art/collection/search/471625), dated 15th–16th century, catalogued 29.5 × 10.8 × 8.9 cm, public domain. Only the general concept of a metal support is used; no historical object replica, image, CAD or texture incorporated. The longer standoff here matches the fictional game's existing stem/world, not a surveyed or historical dimension. See asset-provenance.json. Existing AXIOM pipeline/manifest and separate Blueback3D engine overview reviewed; the native merged geometry is the compatible, smaller approach. No shared component or WebGPU migration.

| Measured property | Before | After |
|---|---:|---:|
| Supported visual torch stems | 0/6 | 6/6 |
| Nearest original stem to wall | 464.153 mm | unchanged, bridged by added arm |
| Plate/wall, arm/plate overlap | none | 20 mm each |
| Arm/collar AABB overlap | none | 13.30 mm |
| Ring outer radius / tube diameter | none | 61 / 28 mm |
| Added triangles (all six) | 0 | 1,680 high / 1,008 default+low |
| Added uncompressed attribute bytes | 0 | 161,280 / 96,768 |
| Matching high camera draw calls / triangles | 17 / 2,168 | 18 / 3,848 |
| Matching touch camera draw calls / triangles | 7 / 1,480 | 8 / 2,488 |
| Matching high / low texture counts | 12 / 5 | 12 / 5 |

## Executed checks
- Three 0.170.0 from exact cached npm tarball, module SHA-256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`. Candidate and baseline JS syntax checks. 3/3 scoped Node paired checks: high and lower geometry (all six, all previous static geometry attributes identical); exact source restoration once mount addition and shared torch constants are stripped, preserving unrelated gameplay. See geometry.log. No other rule code touched.
- Four matched actual local page Chromium 158.0.8127.0 / software WebGL2 SwiftShader sessions: desktop high and emulated touch low, both parent and candidate. Controlled fixed 50 ms ticks after initial rendered frame (RAF deliberately held), real keyboard/touch events, move from spawn to objective, toggle wolf-eye, open and claim existing objective, gate lifts, walk through exit to local stub. No errors. Identical camera coordinates within each pair, fixed lighting, actual canvas JPGs inspected (no generated imagery). Browser/results files include draw, triangle, texture counts and target reached. An initial run lost Chromium after closing first context; subsequent fresh-process-per-session rerun passed all four, then retested after camera moved to unobstructed view. Not a continuous frame-rate or full production-router test.
- Deferred: full build / repository suite / prior full visual gate (requires complete assets and local server); independent CI, full release, ambient sound and physical handset/GPU benchmarks. No FPS, photoreal, fabrication/structural or release certification. No production access/merge/deploy. No new external assets or payment/ledger changes.

## Reproduction (scoped)
Use candidate's source plus exact parent and unchanged HTML/CSS. Place them in before/ and after/ directories, each with repository-pinned Three 0.170.0 build/three.module.js. 
```sh
DUNGEON_BASELINE=before/dungeon-chamber.js DUNGEON_CANDIDATE=after/dungeon-chamber.js THREE_MODULE=before/three.module.js node --test docs/realism-evidence/2026-12-26-dungeon-sconces/sconces.test.mjs
CHROMIUM=/path/to/chromium DUNGEON_PAIR_ROOT=. EVIDENCE_DIR=./dungeon-evidence python docs/realism-evidence/2026-12-26-dungeon-sconces/browser_pair.py
```
Create the evidence dir in advance. Python Playwright and Chromium/software WebGL required. Local mock /underground exit only, no remote calls.

## Aerospace code candidate (not imported)
NASA Johnson Space Center [Trick 25.2.0](https://github.com/nasa/trick/releases/tag/25.2.0), released 2026-12-10; pin `bde5a265b0b81a013999a61b1ac3144288d5ac9a`. [Exact pinned license](https://github.com/nasa/trick/blob/bde5a265b0b81a013999a61b1ac3144288d5ac9a/LICENSE), SPDX NASA-1.3. It allows use/modification/distribution subject to obligations including same license for covered software, license/copyright notices, available source for binary distributions, documented modifications, no implied endorsement/commercial advantage from NASA participation, requested registration and export-law caveat. Native Linux/macOS simulation framework: potentially useful as offline civilian simulator timing/telemetry/reference harness, not a drop-in Three/browser or Cloudflare dependency. Dependency scan, platform build, export/legal/security review, numerical and runtime benchmarks and integration contract **not completed**; no source or binary imported; no NASA branding. Existing astronomy/SGP4/GMAT candidates remain separate. Current main already has its own v4.6 aerospace changes, not altered here. No cleared proprietary SpaceX source/asset acquired.

THE DON dedicated branch still reconciles 29 of 230 prior original cues; remaining 201 not filled. No new approved source identified. See coverage.md for rotation status. Next coordinate Courtroom/Prison Block; if still blocked inspect Sky Run independent environment/airframe visual fit avoiding graphics #165, or other oldest uncovered title.
