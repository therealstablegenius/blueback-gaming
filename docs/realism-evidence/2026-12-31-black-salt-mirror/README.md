# Black Salt trilogy — attached cabin mirror (reserve)

2026-12-31 / original authored fictional RV interior. One title-local runtime change, no geographic changes, external asset acquisition, new mapping data or production write.

## Baseline and defect

Parent `94d07b1f1764c08b67a4fa445c5c01f9d2b8b743` (existing steering grip reserve, `realism/black-salt-steering-grip-20261226-0147`); main inspected at `3ddebb9aebc5b0f38c6f265eb0fb9bd0cffb10e7`. All three gallery routes use the same `black-salt.html?part=N` source. The actual cab factory uses an existing functional rear-view mirror but its backing top is at 2.660 m and the headliner bottom is at 2.950 m: the visible mount was missing, leaving 290 mm of air. This pass uses the existing Three 0.170.0 renderer, cabin geometry, mirror callback and shared black roughness 0.65 material rather than changing a shared model or introducing an engine dependency. The separate Salt Crossing pavement (`74415032d80b849ac649ef5a6ad71514bb78104b`) and Salt Mile light (`8042a8d00f6c1f1b786d8e8efe226308b9ae54a9`) reserves remain separate and were not integrated. Dedicated THE DON reserve unchanged.

## Original asset and provenance

- Original title-local procedural geometry under the existing repository asset conventions: a 289 mm stem of radius 14 mm and 90 x 18 x 75 mm plate, positioned relative to the authored glass and headliner in metric game space. No imported meshes, textures, recordings, or code. Shared material unchanged; no texture resolution or compression/LOD addition required for two small primitives. No added collision because this is non-interactable cabin trim. Both quality tiers use two small opaque meshes.
- Conceptual physical reference (read only, no copied geometry/image/text): [Isuzu owner's manual, interior mirror](https://isuzulocphat.com/data/cv/maintenance/ENG/N_Series_Owner_Manual.pdf#page=94), [NHTSA vehicle report, figure 5.10](https://static.nhtsa.gov/odi/ctr/9999/TRTR-646379-2020-001.pdf#page=36). Generic interior mirror support concept only; dimensions are from the game's fictional cabin, not measured manufacturer specifications, compliance, or exact replication.
- Geometry before/after: 290 mm unsupported gap → 0; overlaps at backing/stem 7 mm, stem/plate 6 mm, plate/headliner 4 mm. Original glass, mirror render camera orientations and 320×100 target unchanged.
- Geometry budgets: standard 66→68 meshes, 3542→3586 tris; lab 97→99, 5870→5914. High/low identical mount budgets; no new materials, texture memory, shader, dependency, collision, controls or shared runtime changes.
- Prior source and candidate verified using Git blob hashes, scoped files listed in [input-manifest.json](input-manifest.json). Candidate source blob `5128e21bbe250aa4775eab7e5cd7ece30887271d`.

## Test evidence

- Node syntax check and existing `test-salt.mjs` 5/5 at both parent and candidate ([before](baseline-rules.log), [after](candidate-rules.log)). Native [high](native-high.log) and [low](native-low.log) each 2/2; across normal/lab and high/low, 924 tested viewing rays from three seat positions across the mirror glass, zero support interceptions. Exact removal of the new function and call reproduces the prior title file, and shared files byte-identical.
- Actual Chromium headless WebGL software rendering / SwiftShader (900x650 desktop; 390x650 emulated mobile/touch): 12/12 parent/candidate sessions, six matched pairs, three actual game parts. Part 1 resumed chapter 2 and reached Listen; Part 2 entered field cabin; Part 3 drove with keyboard A / dispatched CDP touch input and released it correctly. Part 3 x 1.600→−0.144 m, z −24.367→−29.956 m, wheel angle 0.678 radians; identical on both revisions and control modes. All six mirror-target SHA-256 pairs byte-identical; target showed 268–712 distinct RGB pixel colors. No console errors, failed requests, or context-loss events. Same matched local camera per pair. [Browser JSON](browser-results.json), [log](browser.log), [pair assertions](pairs.log).
- Actual renderer draw calls +2 and triangles +44 at all six paired frames:

| Scene | Desktop calls / triangles | Touch calls / triangles |
|---|---|---|
| Part I | 40→42 / 62000→62044 | 66→68 / 27466→27510 |
| Part II | 87→89 / 91888→91932 | 59→61 / 35626→35670 |
| Part III | 66→68 / 183780→183824 | 63→65 / 54324→54368 |

### Matched views

| Part / device | Parent | Candidate |
|---|---|---|
| I desktop | [image](baseline-part1-desktop.jpg) | [image](candidate-part1-desktop.jpg) |
| I touch | [image](baseline-part1-touch.jpg) | [image](candidate-part1-touch.jpg) |
| II desktop | [image](baseline-part2-desktop.jpg) | [image](candidate-part2-desktop.jpg) |
| II touch | [image](baseline-part2-touch.jpg) | [image](candidate-part2-touch.jpg) |
| III desktop | [image](baseline-part3-desktop.jpg) | [image](candidate-part3-desktop.jpg) |
| III touch | [image](baseline-part3-touch.jpg) | [image](candidate-part3-touch.jpg) |

All 12 final images checked visually. First capture harness was flawed: async hashing preceded canvas readback, showing black despite successful session/reflect target. Aborted that capture and corrected the harness to synchronously capture the canvas before yielding; two explicit reflection passes and a render before capture. Preserved [first attempt log](first-attempt/browser.log), screenshots and harness, not counted in 12/12.

## Reproduction and limitations

Obtain parent and candidate trees in separate `baseline` and `candidate` directories (or scoped snapshots from manifests). Use the existing installed/cached Three 0.170.0 build `three.module.js` in each `axiom0-casino/floor/` as normal serving build, tarball SHA256 in input manifest. Run:
- `node --check candidate/axiom0-casino/floor/black-salt.js`; `(cd baseline && node --test test-salt.mjs)` and same for candidate.
- `QUALITY=low node --test evidence/mirror-mount-native.mjs baseline candidate`; repeat with `QUALITY=high`.
- `CHROME_PATH=/path/to/chromium node evidence/mirror-mount-browser.cjs .` from directory holding snapshots, with Playwright available to Node; harness outputs screenshots and JSON next to script. `node evidence/verify-pairs.mjs`.
- Unchanged nested casino sandbox core 23/23, demo accepted genuine ephemeral export and rejected tampered export; no casino source, payout, payment, or ledger modifications. No real account or funds used.

Controlled RAF/fixture, original game scene and authored movement, `kit=off`, reduced motion, muted audio, simulated local storage progress, stub physical pointer lock, manually fixed screenshot camera, no webcam activation or live network. Not continuous uninstrumented play, full episodes/saves, physical touch/device/GPU, performance timings or hardware FPS, audio listening, real reflection ray tracing, WebGL context recovery or a full release gate. Scope omits full media, nested floor/full repository build and complete main CI. The main casino smoke test is an unconditional placeholder assertion and cannot substantiate runtime assurance. Main Worker run 52964502443 success, Azure 52964502472 failed; no production release. Current main report 12:27Z reports health/rules/home 200, KC3D/Truth Ave redirect→200, and plain HTTP WS 426. Separate read-only HTTP checks returned 200 (after redirects) for /health, /kc-3d, /truth-ave, /black-salt, /black-salt-2, /black-salt-3, /the-don. This is reachability only, not map boot or crash recovery; prior report recorded failures. No map expansion of any kind, no reserved activation, deploy, rollback, or production write.

Both parent and main workflow declarations reviewed before choosing reserve branch; no deployment trigger matches this branch or draft PR to the steering-grip reserve. Keep all changes in reserve until separately authorized after full gates. Do not merge unrelated reserves.
