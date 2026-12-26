# OZARK DEEP — caudal-fin geometry and lateral motion

**Isolation:** 2026-12-26 15:47 CST rotation; candidate `realism/ozark-caudal-fin-20261226-1547` from main `328bd0c99f74f2af645b2398b2fe8f80528cdeb6`. No deploy, no merge, no release approval. Game route /dive, actual floor source ozark-dive.html, source-page play includes the existing local simulation and UI. Graphics #147 is particle-pool work in ozark-dive.js; no overlap with its changed files. THE DON's isolated branch `3c733e5f91278e55f8f64594b7575380b902d237` remains untouched: 29/230 approved original recordings installed, 201 outstanding, no new matching approved source identified.

## Environment and asset provenance

The underwater wildlife uses a shared generic three-sided flattened cone; the per-frame Y rotation was applied to an X-rotated cone with no peduncle pivot. The result barely shifted the aft point laterally and gave forked, rounded and other species effectively identical tail outlines. Replaced only that fin with an original closed metric-relative Y/Z extrusion, centered on the hinge (0.42 × existing body length). Existing swim update, frequencies, amplitude, flock/predator logic, fish counts, position and depth envelopes, skin generation, dorsal/body anatomy, cave/town and turtle meshes are unchanged. Existing THREE r170 and PBR material helper; no new package, texture, map, external model or shared engine change.

Provenance: original authored procedural shapes, retained game colors/material and body scale. Qualitative comparisons, not dimension surveys, scans or exact anatomy. Missouri Department of Conservation descriptive field-guide reference text; no photo, mesh, illustration or sound copied. Channel catfish deeply forked and flathead comparatively square/slightly notched; paddlefish upper/lower asymmetry, walleye fork and cavefish rounded outline inform the six broad original silhouettes:

- https://mdc.mo.gov/discover-nature/field-guide/channel-catfish
- https://mdc.mo.gov/discover-nature/field-guide/flathead-catfish
- https://mdc.mo.gov/discover-nature/field-guide/paddlefish
- https://mdc.mo.gov/discover-nature/field-guide/walleye
- https://mdc.mo.gov/discover-nature/field-guide/ozark-cavefish

Other species use plausible stylized shallow fork, rounded or asymmetric type rather than a verified individual specimen. Use regional animal references only; game geography/scenes remain fictional. Scale is existing body-length parameter L, not verified overall fish length. Geometry: 11 species/size combinations, six profile types, 40 closed triangles each, extrusion thickness .004L, axial tip .72L. Root .416L and hinge .42L. Existing translucent fin color and PBR roughness are unchanged, no texture resolution/LOD changes, no new collision; visual root-to-body contact only. Existing scene r170 low/medium/high all use same fin geometry. Cap on immutable geometry cache is 24 distinct keys; 11 actual initial wildlife combinations. No new meshes/materials/texture allocations or additional render submissions attributable to fin replacement, 100→11 distinct fin geometries (85 lake/15 cave fish), 600→4,000 tail triangles over population (+3,400 all-visible fins); five turtles unchanged. No new LOD or compression burden; evaluate dense underwater camera performance before release.

## Measurements

Exact paired source CPU fixture, pinned THREE 0.170.0. Tests measure actual vertices/world transforms at −.35 to +.35 radians, fifteen poses, 11 species, using ray intersections with rendered body skin. `metrics.json` retains each species.

| Measurement | Parent | Candidate |
|---|---:|---:|
| Lateral aft-centroid stroke / existing body length | 0.00823–0.03772 | 0.20231–0.20574 |
| Root surface misses (face-vertex samples; different sample multiplicity) | 0/660 | 0/2,970 |
| Neutral tail aft extent (all species, relative to L) | .72L | .72L |
| Tail triangles per mesh | 6 | 40 |
| Separate species tail forms | 1 | 6 |
| Fish fin meshes | 100 | 100 |
| Distinct fin geometries, instantiated 100-fish population | 100 | 11 |
| Scoped groups (new acceptance criteria on exact source) | 1/4 | 4/4 |

Candidate checks geometry finite, closed with welded edge multiplicity two, nonzero triangle area, bounded triangles, shared geometry, distinct trailing notch and lobe proportions, embedded root across stroke, and unchanged population and valid motion. State digest exactly equal after matched seeded initial positions/phases and 120 simulated updates across all 105 fish/turtles: `498a21e46c707e17dc12a4ef4311e5d6edc7b4e9f4bcd4e80a61ee5d87e812a8`. UUID/texture random consumption can differ with geometry caching; unseeded layout is already stochastic; do not claim pixel-identical whole-world spawn.

## Executed browser evidence

Chromium 158.0.8127.0 software-WebGL (SwiftShader), four controlled local real-page sessions, parent and candidate, landscape 960×540 and emulated touch 390×844; quality=low. Initial fixture attempt failed because the sparse checkout/server omitted root Truth Ave episode imports; corrected serving of exact pinned episode modules without altering game source. Each successful run loads actual source, starts dive, holds keyboard C or CDP touch Down, advances 48 fixed simulation frames (render skipped for intermediate steps to avoid software renderer overload), releases key or cancels touch and toggles actual light via F/tap, renders before capture. Four of four passed; no page exceptions, missing observed JS/CSS/image responses or shader error messages. Final Y positions equal −.201286853 m within floating point from +.2 m; light true, all 105 animals present, same phase. HUD integer depth differs by one foot at the sampling/rounding edge; position matches. Browser fixture suppresses native pointer-lock and external requests, so this is controlled smoke, not continuous unmodified play, pointer-lock/auth/audio/network validation or physical device benchmarking.

Paired `*-fish.jpg` render actual original/revised meshes with same camera, pose (.35 rad), lights, viewport and normalized scale (channel catfish, flathead, paddlefish, cavefish; desktop row-major, touch top-to-bottom). Normalization permits outline comparison, not cross-species scale. Desktop clips the unchanged tip of paddlefish snout; touch captures its full outline. These are isolated actual WebGL diagnostic captures, not images of fish encountered on the playable route; `*-play.jpg` are actual shallow-water smoke frames. The latter are not an exactly seeded dense wildlife benchmark. Diagnostic render counts: 25 calls both, 1,324→1,596 triangles, 17 geometries and 4 textures both (renderer double-sided transparent passes explain why the triangle delta is twice the four-fin mesh delta). Actual play sample desktop 742→747 calls, 394,388→399,188 tris; touch 605→600 calls, 380,044→383,024 tris. Counts vary with randomly generated placements/frustum/adaptive settings; not attribution of additional draws to one asset or a frame-time measurement. `browser-results.json` stores raw results. Paired images inspected visually; same proportions/body, distinguishable fin silhouettes. No measured FPS/frame times, dense-scene test, hardware or high/medium browser test.

## Reproduction and gates

From exact branch:
```sh
git show 328bd0c99f74f2af645b2398b2fe8f80528cdeb6:axiom0-casino/floor/dive-life.js > /tmp/ozark-parent-dive-life.js
# Install package-lock dependencies in an appropriate environment (Three 0.170.0).
DIVE_LIFE_SOURCE=/tmp/ozark-parent-dive-life.js node --test test-dive-caudal.mjs # expected 3 failures
node --test test-dive-caudal.mjs # 4/4
node --input-type=module --check < axiom0-casino/floor/dive-life.js
node diving/test/verify-pack.mjs # 21 PASS
(cd axiom0-casino && npm test && npm run demo) # 51/51; tampered sandbox payout rejected
BASELINE_DIVE_LIFE=/tmp/ozark-parent-dive-life.js CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-ozark-caudal-browser.mjs
```

Browser requires Playwright (optionally point PLAYWRIGHT_MODULE at local installed module), Chromium with software WebGL, and complete root Truth Ave episode files; exact game modules served locally without account/API operations. Nested casino tests and demo are local sandbox only; no payout/payment/ledger/account changes. Pack verification and syntax check passed. Full build, continuous dive to cave and back, high/medium rigs, hardware/mobile device, complete mission/state/audio/save playback, accessibility sweep and CI were not executed; release HOLD. Further realistic body/pectoral/dorsal anatomy, actual length envelopes, flexing multi-segment gait and biological swimming velocity still needed. No photorealism, hydrodynamic accuracy or release-readiness claim.

## Aerospace intake (parallel research, no code or asset import)

Candidate: Astronomy Engine 2.1.19 (MIT claimed by exact npm metadata), https://github.com/cosinekitty/astronomy and https://www.npmjs.com/package/astronomy-engine. npm dist integrity `sha512-8yWKNf7UeNbH458h3sAJ6ZgAjE5jTXp/mNNRFoC20j2SHwZIjAQeEsBB2Q3uCFRaTCCJRv33K2XhkhZQMXoX6w==`; shasum `41b9fd2afb7eba3485e3803cbd9033011f8557af`; gitHead `61dc07020aaa6885d2c7f688a4d82beaf6edb9ef`; unpacked 1,838,627 bytes. ESM/CJS/types and no declared runtime dependencies; author describes approximately arcminute ephemeris target. Candidate for civilian Sun/Moon/planet rendering, not rigid-body or spacecraft dynamics. Hold exact packaged license/notice, commercial redistribution/attribution audit, pin-to-artifact validation, dependency/security/maintenance review, browser performance, accuracy fixtures against authorized data, and adapter integration before any import. No code, SpaceX asset, model or data acquired/cleared, no spend. Prior GMAT/Basilisk/Satellite.js/NASA VTAD Cassini holds retained. No current reusable library expansion claim.

Next rotation: Sunken Town distinct scene and object contact, then Gulf Fleet after #163 coordination, education/new independent story titles, other presentation modes; maintain dedicated THE DON narration priority.
