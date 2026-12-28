# Zoo habitat motion integrity and static rendering — December 28, 2026
**Reserve only. Do not merge/deploy.** 07:52–08:02 CST. Selected least-recent eligible public simulator zoo, based on the prior 27-row checkpoint and latest roster (27 IDs). Independent specialist independently ran all eight #321 tests and reproduced an inconsistent finite observation receiving credit; verified abrupt final hoof snap. Exact parent [draft #321](https://github.com/therealstablegenius/blueback-gaming/pull/321) 94c2e4c5e8691d0ea8cc1aa0f0c45de796903aae, school release 194eb8022aa24a0db9316f13481be3345e9e14d1. No changes to existing school menu, normal games, maps, audio, player data, feeds or worker configuration. The 27-workstream matrix and current navigation inventory are separately versioned.

## Bounded working improvement and traceability
- Z01: Preserve physically interactive fixture placement, obstruction guard, left/right scripted choice and stationary refuge/no animal control. **Fix** coherent state validation before each tick and final record: expected analytic displacement, signed velocity, travel, path min and choice; inconsistent finite and nonfinite values denied, no completion from injected inconsistent phase. This is internal invariant checking, not tamper-proof records.
- Z02: Replace discontinuous constant speed with analytic rest-to-rest trapezoid. Invented a=.8 model m/s², vmax=.8 model m/s, length 2.3 model m. Ramp times 1 s each, .4 m each ramp, 1.5 m cruise (1.875 s), arrival 3.875 s within same 6 s observation. Independent references t=.5,d=.1,v=.4; t=1,d=.4,v=.8; t=2.875,d=1.9,v=.8; t=3.375,d=2.2,v=.4; final d=2.3,v=0. Mirrored sign, refuge zero. Evaluates closed-form trajectory at completed time; no claim force/mass or species modeling. IEEE-754 tolerance 1e-9; compare dt=1/60, 1/120, non-dividing .013. Monotone straight aisle, conservative axis envelope, endpoint minimum over segment = tracked path min. Both endpoint min .17 model m. This only covers fixed geometry, obstacle independently gates; not a real enclosure clearance.
- Z03: Keep original Blueback generic herbivore and two-segment procedural non-biological gait. Smoothstep amplitude vs absolute model speed, zero at start/end. Final pre-arrival hoof offset in analytic test <.0002 model m instead of parent abrupt ~.107m snap (specialist source calculation). Stance lock exact only at full gait weight; transitional blend can slip, instantaneous yaw retained, no anatomical validation, no IK. Root .054 m, aisle top .053, refuge pad .054; nominal sole ground alignment 0–.001m modeled plane gap with no calibrated contact forces.
- Z04: Batch 13 posts, 3 rails, 30 bars into three same-geometry/material InstancedMesh objects. Same original positions/dimensions/materials, compute bounds after static transforms. Idle/refuge and arrived observation do not redraw unchanged pose; force final resting pose in reduced motion. Explicit speed and path minimum readouts. Keep existing camera, lighting and accessibility semantics. No imported assets or new library; Three 0.170.0 installed MIT notice checked. [InstancedMesh docs](https://threejs.org/docs/pages/InstancedMesh.html), [release r170](https://github.com/mrdoob/three.js/releases/tag/r170). [OpenStax College Physics 2e §2.5](https://openstax.org/books/college-physics-2e/pages/2-5-motion-equations-for-constant-acceleration-in-one-dimension) mathematics only; invented parameters. [NASA-STD-7009 B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) credibility principle only, not certification. No borrowed text, assets, new spend or external service.
- Z05: Preserve fail-closed no-WebGL/context loss, original local JSON and opt-in narration. Real software WebGL keyboard/touch exercised setup/obstruction/both directions/refuge/record/export/no horizontal overflow/loss. Audio not listened to; real devices and assistive tech unverified. No ordinary game docking.

## Comparable parent/candidate evidence
Exact parent source verified by Git blob hashes; parent and candidate school-only builds both pass. Node 24.24.0, parent 109 tests, candidate **117/117** incl 16 targeted (8 additional); five deliberate weakened variants detected. 28 school portfolio route action checks plus emulated mobile truck controls; no Q&A radio/answer widgets in checked rooms. Local browser Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software, AMD EPYC 9V74 virtual CPU, 9 logical CPUs, DPR1. No actual GPU/phone. 60 RAF intervals after 12 warmups, p50/p95/p99 ms, virtual-time interval noted in JSON. Setup draw calls counted from actual WebGL draw methods in same overview with both fixtures placed; measured at 760×480 desktop canvas and 364×315 emulated touch reduced-motion canvas, exact draw submissions not GPU time.

| Metric | Parent #321 | Candidate |
|---|---:|---:|
| Per-frame setup draw calls (both profiles) |96|53 (44.8% fewer)|
| Desktop idle RAF ms |16.7/16.8/16.8|16.7/16.7/16.8|
| Desktop active RAF ms |16.7/16.7/16.8|16.7/16.7/16.8|
| Mobile idle RAF ms |16.7/16.7/16.8|16.7/16.7/16.8|
| Mobile reduced-motion active RAF ms |16.7/16.8/33.3|16.7/16.8/33.3|
| Stationary observation draws during 250 ms (desktop) |1005|0|
| Stationary observation draws during 250 ms (mobile reduced-motion) |124|0|

One short matched sample; fewer submissions demonstrated but no statistically supported frame-time improvement, actual-device FPS, load/memory/input latency or AAA parity claim. Mobile still scrolls controls away from scene. Actual screenshots inspected: same enclosure and props, visible speed and path gap, stylized materials and anatomy; no clipping/horizontal overflow. No page errors/external requests in selected paired profiles. See [evidence](evidence/zoo-motion-20261228/) and [paired data](evidence/zoo-motion-20261228/browser-results.json).
Reproduce (parent321 contains exact #321 sparse school preview source):
```sh
node school-simulators/build.mjs
node --test school-simulators/{immersive,worker,doctor-academy,zoo-room}.test.mjs institute/test/*.test.mjs
# Build exact #321 separately at parent321/dist-school-preview
CHROMIUM_EXECUTABLE=/path/to/chromium python school-simulators/zoo-motion-browser.py
CHROMIUM_EXECUTABLE=/path/to/chromium node school-simulators/zoo-portfolio-browser.mjs
```
Full shared build attempted in sparse staging: missing locally unstaged media/afrotron-promo.mp4; not evidence missing upstream. No shared release regression claim.

## Dated benchmark scorecard
[Frontier Planet Zoo](https://store.steampowered.com/app/703080/Planet_Zoo/), released November 5, 2019, documents habitat construction, management and diverse living animal simulations. No purchase, no proprietary assets or identical interfaces, no matched PC title run. Scores: 0 absent; 1 basic; 2 evidenced classroom demo; 3 industry-comparable validated; U unverified. Parent→candidate:
| Dimension | Score | Industry relation |
|---|---|---|
| Photoreal/material |1→1|Below visual aspiration, cross-title fidelity U|
| Geometry/scale |2→2|Uncalibrated fixed miniature, no surveyed habitat|
| Lighting/GI/shadow/reflection |1→1|Basic lighting, no calibrated GI or reflections; U|
| Anatomy/rig/motion |1→2|Tapered fictional gait and velocity, actual species fidelity below target|
| Camera/staging |2→2|Overview/detail; cinematic comparison U|
| Game feel/input/depth |2→2|Correct and bounded scripted trajectory/record; below commercial feature depth, latency U|
| UI/navigation/accessibility |2→2|Physical fixture controls, keyboard/touch/reduced motion, status labels; screen reader U|
| Frame pacing/load/memory/scalability |U→U|Draw submission reduction internal only; no actual GPU/load/memory comparison|
| Polish/recovery/save |2→2|Reset/export/graphics-loss fail-closed; persistent save U|
| Audio/network/multiplayer |U|Local narration control retained; real listening/network U|
| Map fidelity / casino demo receipt |N/A|Not applicable|
No cross-title outperforming or comparable metric; Blueback is below documented feature breadth; rest unverified. No animal-welfare/professional score. 
Portfolio: current main homepage has 213 anchor occurrences, 121 unique destinations (not game count); actual live home has 214 anchors, including injected build audio verification. Added [navigation matrix](evidence/zoo-motion-20261228/portfolio-navigation.json) with aliases, groups, explicit unknowns. Prior #272 historical scorecards retained. New Hell's Half Acre route verified HTTP200; graphics, audio and playthrough not audited here. Next least-recent eligible public route swim; four private/restricted/nonpublic roster entries bodywork, consent, range, vault remain separately queued pending authorized safe isolated entrances, not removed from matrix.

## Read-only release checks
Main at start 635a5a156f66bee908bbd97c136a574e25e3496a, latest at 07:58 CST f85922c5a0c1d6efc2952a78633ff5979992b2e5, live manifest matches latter, built 13:56:58 UTC. Home, university, simulation lab, generic zoo, KC3D, Truth Ave, I70, Diesel, London, Train, River Run, casino floor, health and new Hell's Half Acre shell HTTP200; #321 dedicated room 404 expected in reserve. Latest other-worker [Cloudflare 52309505805](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52309505805) passed, [Azure 52309505758](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52309505758) failed, fictional court gate passed. School QA 52068503543 failed, prior school deploy 52068503539 passed. Workflow audit main vs previously reviewed baseline 212e496872b822cc247ef0f06e7030217cdaad50: 55 commits, 153 changed files, zero workflow changes. #321 base comparison one commit / 25 files, no workflows. Previously audited production triggers limited to main, release/Azure and exact school refs; verify parent/candidate diff and branch before push. No merge, main push, publish, deployment, costs or feed/secret changes.
