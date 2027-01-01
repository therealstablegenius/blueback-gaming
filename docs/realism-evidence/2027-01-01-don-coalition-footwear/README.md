# THE DON — coalition field boots and civilian low shoes
**January 1, 2027 | isolated reserve, not approved for release**

## Scope and provenance

On the exact stacked parent `52638d5eac450e7b47df35cb6dbb250ab7f5cb86` ([parent draft #765](https://github.com/therealstablegenius/blueback-gaming/pull/765)), every non-Don actor wore the same simple scaled sphere per ankle, regardless of role. The bottom was a single tangent rather than a flat sole; the earlier Don dress shoe already had a procedural support profile. Reuse that existing original ring/hull pipeline without changing the Don shoe output. Original fictional field boot and low shoe profiles are inspired only by generic everyday footwear anatomy and the project's existing character proportions, not by an identifiable brand, proprietary model or scanned reference. Source: project-owned procedural geometry/material parameters in `public/the-don/character-rig.js`. No external files, third-party shoe model, textures, recordings or geographic data ingested. No new dependency, map or environment geometry, mission, actor state, shared engine, save, or audio change. See [asset provenance](asset-provenance.json) and [rotation ledger](coverage.md).

Main was reviewed at `49719230d0f95686033ebca2dd096922c32c5711`; dedicated `the-don-production` at `1c87fde006311308057cfebc6186f38cb372e8e6`; original source-matched audio branch at `b29972b48883e69d31aa88e2a543b91ae6cc2338`. Candidate starts from the stacked reserve tip to preserve earlier tested character, narration and environment work without modifying another worker's branch. Verify all 143 local fixture files against parent Git blobs: [inventory](verified-parent-files.json). Production GET-only status and workflow selector review are separate evidence: [HTTP](live-readonly.txt), [workflows](workflow-review.json).

## Measured geometry/contact

| Per shoe (ankle-local game units) | Baseline both | Coalition boot | Civilian low shoe |
|---|---:|---:|---:|
| Vertices | 221 | 170 | 170 |
| Triangles | 352 | 336 | 336 |
| Planar sole area | 0 | 0.08037589 | 0.06504777 |
| Front-to-back length | 0.462 | 0.434 | 0.393 |
| Bottom height | -0.140 | -0.140 | -0.140 |
| Top height | 0.020 | 0.055 | 0.031 |
| Convex projected support points | 0 | 11 | 11 |
| Material roughness | existing sphere | 0.82 | 0.78 |

One original mesh per foot, seven rings and 24 segments, 336 closed outward triangles (no unmatched indexed edges or degenerate face). Sphere baseline had duplicate seam indices (84 unmatched indexed edges), not an assertion of a geometrically open mesh. The standing shoe datum remained 0.01125 world units in browser fixtures. Exact convex hull support versus all vertices across 481 angles, each role and both feet: maximum projection error 0. In gait/injury/recovery/stop sequences at 1/60, .04, .08 seconds, minimum bottom 0.008 and steady stride lower foot max 0.008; max standing lower foot 0.02025. Sampled support is scoped to existing level-plane rig, not general terrain collision or full IK. Don dress shoe position/index/normal/color/support combined SHA-256 unchanged (left `5b205ae096bc08da4040b8caab0bd30f50d28a0104ac813b041a7c0681bf1418`, right `60fbec51bc237596c5796419e2ff9675c70f1d04f8631dbb4704ee89953c1aa4`); its .66 roughness unchanged. No actual metric-world calibration: these are existing rig coordinates.

## Render and playable checks

Four local Chromium 158.0.8127.0 SwiftShader runs (baseline/candidate × desktop/emulated touch). Fixed role-by-role close-ups use the identical camera, lights and viewport for each before/after pair. Mobile fixture uses default 980×2121 CSS layout displayed at 390×844, while actual playable mobile scene uses 390×844. Some close-shot toe edges approach the crop. Actual render calls preserved (desktop 9 each, touch coalition 11 and civilian 12); fixed-scene render triangle count dropped 32 in each pair. These are geometry/draw-call measurements, not hardware performance budgets.

| Same camera/role | Baseline | Candidate |
|---|---|---|
| Desktop coalition | [before](images/baseline-desktop-coalition.jpg) | [after](images/candidate-desktop-coalition.jpg) |
| Desktop civilian | [before](images/baseline-desktop-civilian.jpg) | [after](images/candidate-desktop-civilian.jpg) |
| Touch coalition | [before](images/baseline-touch-coalition.jpg) | [after](images/candidate-touch-coalition.jpg) |
| Touch civilian | [before](images/baseline-touch-civilian.jpg) | [after](images/candidate-touch-civilian.jpg) |
| Episode 7 desktop | [before](images/baseline-desktop-playable.jpg) | [after](images/candidate-desktop-playable.jpg) |
| Episode 7 touch | [before](images/baseline-touch-playable.jpg) | [after](images/candidate-touch-playable.jpg) |

Actual gameplay boot, role selection (desktop ally, touch Don), interaction with one survivor, real keyboard or CDP touch hold through movement, survivor follow travel, and pause all succeeded on both versions. The test harness alone positions the survivor and suppresses unrelated enemy activity; it does not alter committed game logic. All four sessions verified unchanged serialized save and character memory, no page errors or failed asset requests, and playback of installed original `cue-0215.mp3` with advancing media time and nonzero PCM. Candidate desktop player/survivor travel 6.233/1.84, touch 7.7/3.36 world units (absolute values; timing varied between runs). [Raw browser results](browser-results.jsonl).

## Reproduction

Use Node 24, package-pinned Three.js r170 (or the verified shared build aliases), separate checkout of the exact parent and candidate, Python Playwright, Chromium executable. Reproduce the scoped tests with `node --test the-don-tests/*.test.mjs` in both checkouts. Copy the new coalition-footwear test to baseline for negative control; both tests fail before the repair and pass after. Browser harness from the candidate:

```sh
python the-don-tests/coalition_footwear_browser.py --before /path/to/parent --after /path/to/candidate --out /tmp/footwear-evidence --chromium /usr/bin/chromium
```

For loopback fixture builds, populate `public/casino-floor/three.module.js` and `game-input.js` from verified repo source aliases in the inventory (or existing build process), and Node use the same alias. No live traffic from test harness.

- [Parent suite](baseline-suite.log): 179/179 passed. [New tests on parent](baseline-new.log): 0/2 passed as expected. [Candidate suite](candidate-suite.log): 181/181 passed. [New tests](candidate-new.log): 2/2 passed. [Parent geometry metrics](baseline-footwear-metrics.jsonl).
- [Waveform checks](waveforms.log): 29/29 installed source-matched original MP3s passed nonzero signal checks. One recorded cue tested in both browser modes. No new audio licensed or acquired; 201 prepared cues unrecorded, main installed recording count zero.
- No other title was edited, no global release/CI suite, physical desktop/mobile hardware, dense-scene benchmarks, full nine-episode live playthrough, map boot/recovery, or production deploy performed. Retain existing mesh budget across current tiers; no new LOD, texture compression or quality-tier invention. The cartoon-style shoes do not have laces, tread, volumetric leather wrinkles or measured real-world dimensions; no photorealism or hardware FPS claim.

Next candidate: non-map original room/environment after checking concurrent reserve branches; continue approved original narration as it becomes available. No map expansion (including offline), map-affecting production writes, deployment, rollback, merge to main, or release. Dedicated branch and other workers' branches remain preserved.
