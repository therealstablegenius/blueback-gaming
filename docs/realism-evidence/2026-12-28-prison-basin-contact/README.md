# Prison Block — grounded, recessed sanitary fixture
December 28, 2026 CST · reserve only · pinned main `992dfea289b87ef71f1d5c8d1f72a3321579e101` · branch `realism/prison-basin-contact-20261228`.

## Verified scope
Each of six wash basins was a solid steel box with a flat dark rectangle; the lowest bowl surface was at y=.715, 0.714 m above the rendered floor (y=.001), without a visible support. The replacement has a rounded four-ring closed bowl with sloped interior and 160 mm recess, solid drain-cover representation, grounded plinth and pedestal, and a connected existing faucet. The outer basin bounding footprint is unchanged at .68 × .78 nominal metres; the rim is at .945 m (old steel rim .945 m). The bowl opening is .46 × .54 and bottom area .34 × .41 m. The gap between stem and rim is removed. All parts remain decorative; no collision, navigation, input, simulation, roster, custody, store, account, gameplay, audio or map code changed. The existing shelf and other cell props are untouched. No real facility representation or civil/architectural compliance asserted.

## Provenance and quality
Original Blueback/Howard Rice Media geometry; no imported model, photograph, CAD, texture or third-party code. Generic lawful dimensional reference: Electrolux Professional [freestanding hand wash basin 132951](https://www.electroluxprofessional.com/commercial-kitchen-equipment/food-preparation/stainless-steel-fabrication/standard-preparation-freestanding-hand-wash-basin-132951/), consulted Dec 28, 2026, publishes a 950 mm overall height and 160 mm bowl depth. Only general dimensional context used; this is not that manufacturer's product, and no CAD, BIM, photo, design or trademark reproduced. The fictional game fixture preserves its inherited larger footprint.

Existing renderer: three r170 (MIT), existing scene zones and static material batching. Original steel procedural albedo reused (512² on normal/high, 256² low); high uses its existing linear height/roughness data, .018 bump strength, .65 metalness; normal/low keep inherited lit vertex-color approximation. No new raster maps, shaders, dependencies, global AXIOM integration or asset downloads. Rounded corners have 5/3/2 subdivisions (high/normal/low), and the temporary geometry is disposed after batching. Existing contact-shadow texture/instancing reused. No plumbing, fluid, navmesh, collision, true reflection or real-device frame-rate modeling added.

| Metric | Before | High | Normal | Low/touch |
|---|---:|---:|---:|---:|
| Basin ground gap (m) | .714 | 0 | 0 | 0 |
| Recess depth (m) | 0 | .16 | .16 | .16 |
| Footprint (m) | .68 × .78 | same | same | same |
| Bowl shell triangles | 12 | 192 | 128 | 96 |
| Changed fixture triangles, incl. support and contact (excluding retained tap) | 24 | 282 | 186 | 154 |
| Six fixture triangle budget | 144 | 1692 | 1116 | 924 |
| Fixed-camera actual renderer calls, desktop | 26 | 26 | — | — |
| Fixed-camera actual renderer triangles, desktop | 68328 | 69108 | — | — |
| Fixed-camera actual renderer calls, touch | 21 | — | — | 21 |
| Fixed-camera actual renderer triangles, touch | 2812 | — | — | 3208 |

Extra triangles are intentional; no additional batch/material submissions in paired closeups. High all-scene initial 67 calls retained; 75,200→76,748 triangles. Touch initial 65 calls retained; 17,844→18,624 triangles. Rendering is software WebGL, not GPU or hardware FPS. No frame timing benchmark; geometry and draw counts only. Normal/medium geometry tested in Node, not separately browser-played.

## Executed evidence
- Exact pinned source blob `8206422397ed8d60734c2ffeddedeb1e8fcab3d0`, candidate `26a3784289c7bf821056a1dadbf4010a9b90d8b3`. Ten exact pinned source/dependency blobs staged; original pinned tests and orbit-core also verified. Three r170 existing compatible installed file SHA-256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`.
- Node v24.24.0: syntax check, 6/6 candidate geometry/source tests (watertight oriented rings, nondegenerate triangles, vertical raycast recess, exact bounds, base/stem/rim/tap contacts, full original nonvisual source restored byte-for-byte and bounded tier budgets). Existing `test-underground.mjs` 21/21 before and after; [before log](rules-before.log), [after log](rules-after.log).
- Chromium 158.0.8127.0 with SwiftShader, loopback-only actual `prison-sim.html` with all exact dependencies and test-only inspection hook: four sessions (desktop high and emulated touch low, baseline and candidate), all movement, crouch and roster checks passed; 6 original cells and 9 original actor roots in every session. No JavaScript/console errors or network requests beyond loopback. Real wall-clock motion is not exactly matched; it was checked for responsiveness, not distance parity. Exact matching fixed-camera transforms per profile, no postprocessing. [Desktop before](before-desktop.jpg) / [desktop after](after-desktop.jpg), [touch before](before-touch.jpg) / [touch after](after-touch.jpg). Reviewed all four actual renders. See [raw paired browser results](browser-results.jsonl). Style remains deliberately stylized; drain may be obscured from this camera, adjacent shelf, anatomy, broader environments and contact limitations remain. No physical handset, full playthrough, alternate jail-mode integration, production CSP/full build, hardware or CI test executed here.
- Current main has actual routed Prison Block and merged #225 municipal integration. #176 open courtroom plaque is separate. Reviewed latest 60 open PRs, relevant branches and shared engine manifest; no overlap with changed visual function. Main's 24 workflow triggers inspected: dedicated reserve branch excluded from production push selectors; matching PR workflows are read-only graphics/municipal test gates, not deployments. No main changes, live publishing, deployment or shared renderer edits.

## Reproduce
Stage pinned before and candidate floor directories with the same ten source blobs and three r170 module. Use `PRISON_PARENT=before PRISON_CANDIDATE=after node --test docs/realism-evidence/2026-12-28-prison-basin-contact/prison-basin.test.mjs`. Execute the stock Node underground test from each stage with repository-layout core and orbit fixtures. Run `python docs/realism-evidence/2026-12-28-prison-basin-contact/prison_basin_browser.py --before before --after after --output /tmp/prison-pair --chromium /path/to/compatible/chromium`. The harness serves only localhost; it appends its inspection hook in the browser for comparison, not in deployed source. Full-release status **HOLD**.

[Rotating portfolio ledger](coverage.md)
