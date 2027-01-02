# Courtroom — original chair-back contact reserve

**Do not merge or deploy.** Parent: d4c045bf766241eda33f7eeb719efb189fb69fcb. Feature: realism/courtroom-chair-20261230-0147. The isolated existing fictional interior is not a geographic expansion; shared map sources, paths, save state, law/case/credibility rules, dialogue, audio and controls are unchanged.

## Verified defect and smallest repair
The authored chair constructor placed a walnut back panel 35–145 mm above its existing padded seat tops with no joining members (15 chairs: judge, 12 jurors, defendant and reporter). Existing four legs terminate in the seat rails. Two original 55 × 75 mm rectangular walnut stiles per chair now bridge the gap, connecting to the current rear legs, rails and back panel at the existing transforms. Rail engagement 95 mm vertically; back panel engagement 120 mm vertically; minimum rear-leg depth engagement 14.6 mm. This is geometric continuity, not a structural load certification. Authored furniture dimensions/poses and material pipeline are the reference; no real courthouse dimensions claimed. No imported art or third-party assets. Existing procedural walnut texture and high PBR/low vertex-color batched paths retained; no added material, shader, texture or new draw batch category.

| Metric | Before | After |
|---|---:|---:|
| Chairs with no back support | 15 | 0 |
| Attached support paths | 0 | 30 |
| Chair box pieces | 120 | 150 |
| Chair triangle count all tiers (12 per box) | 1,440 | 1,800 |
| Original footprint, seat height and 120 old boxes | retained | retained |

## Executed locally
- Exact extracted chair call/transforms validated 15/15, including rotations, bounds, rail/back/rear-leg overlap and unchanged source outside constructor; see native.json. Same code runs every quality tier, no new LOD or textures.
- Existing test-court.mjs: 7/7 baseline and 7/7 candidate, including 1,000 distinct simulated cases, objection rules, record checks and existing yard shot regression. JS syntax and Python compilation passed.
- Local Chromium wrapper present but missing actual executable; no local browser, hardware or performance certification. Scoped read-only hosted PR gate stages baseline/candidate with pinned Three r170, supported high procedural-body and low touch tiers, no remote requests, same camera screenshots and manual classic trial gameplay. Paired actual browser result below. General graphics and municipal CI checks are separate; no deployment.

## Remaining
Scoped actual browser checks passed; general graphics and municipal gates were still running at evidence collection. No structural strength test, full skinned-human mode, physical mobile device, frame time, all-game or full-map checks performed. Existing courtroom plaque/exhibit/cart work untouched. Keep all in reserve.

## Hosted scoped regression — verified 2026-12-30

Exact QA source commit [4dea961c](https://github.com/therealstablegenius/blueback-gaming/commit/4dea961cbca6fcc27dcbb830fde8719ce3f86a49); runtime source commit [6f67842c](https://github.com/therealstablegenius/blueback-gaming/commit/6f67842c16dd4b6644887605dd504f7a7f4aa742). [Successful hosted run 52707996400](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52707996400) with [actual full screenshots and evidence artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52707996400/artifacts/18222823536). Four actual Chromium 141 software WebGL2 cases passed (baseline/candidate × 1280×800 desktop high procedural-body/390×844 emulated touch low). All repeated six identical states through a sustained objection, credibility +1 and actual jury camera control; zero page, HTTP or external request errors. Matched camera position, quaternion and projection across each pair. Browser JSON committed here. Native geometry and existing rules also passed on runner.

| Matched camera metric | Desktop before → after | Touch before → after |
|---|---:|---:|
| Render calls | 912 → 912 | 41 → 41 |
| Render triangles | 127,906 → 128,266 | 38,450 → 38,810 |
| Static room mesh batches | 37 → 37 | 30 → 30 |
| Static room geometry triangles | 11,548 → 11,908 | 11,700 → 12,060 |

Inspected same-camera JPEG preview from the CI log: the two support strips bridge the small dark gap beneath the reporter's original wooden back at the existing playable camera distance. The effect is intentionally subtle, not a wholesale furniture redesign. Mobile portrait existing controls occupy substantial screen height and the reporter is partly cropped; no unrelated UI edits. Full-resolution screenshots are retained in the run artifact. First QA run [52707259438](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52707259438) reached gameplay but failed on a missing image in the loopback fixture; copied the identical existing repo face image in QA commit faae5a8c only. Second [52707558694](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52707558694) completed all four individual interactions and zero-error checks but failed aggregate draw-call equality. Final test seeded randomness, measured static meshes separately, checked full projection and bounded submitted geometry, then observed exact draw-call parity and +360 triangles in both modes. No runtime change after first commit.

Live stability (independent read-only check): main Worker and Azure push runs reported success, but [monitor 52706322699](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52706322699) had 22/34 checks and 0/5 browser smoke; Truth Ave and Arena URL timeout, 3D walking timeout, multiple HTTP 403s. All 200 sampled static files were present, action=ok, no restore triggered by that logged check. Our separate read-only GET home, KC 3D, Truth Ave, Courtroom, health all reached HTTP 200; those are page availability only. Different runner access results are unresolved, not proof of complete live boot or an outage. No production deployment or rollback from this reserve. Release remains HOLD.
