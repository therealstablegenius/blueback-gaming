# ALONE — Level 3 medical room realism, reserve only

**HOLD — December 26 release freeze.** No merge, main push, live publish, production service, or deployment. Scope: prop realism in an authored fictional interior, not a new game, an assistive-technology implementation, or medical-device advice/design.

## Baseline and approach

Pinned main: `6489e4ca4993f1bf9f62402b1e8b378f189de66c`. The actual title is registered at `/alone` (HTML, book, wrapper, build, gallery and universe door). Level 3 follows the fictional basement with “INT. MEDICAL ROOM — LATER.” The stock story-engine clinic bed was a 2.0 × 0.6 × 0.9 m untextured white box at y=.5: the bottom visibly floats 0.20 m above the floor. This room is central to Marcus's story.

Original static silhouette only: grounded wheels, steel-painted carriage, platform, endboards, rounded mattress and pillow, blanket with locally generated color and normal weave. The two other existing clinic fixtures and lighting stay untouched. Scene dispatch explicitly requires `config.id === 'alone'` and `P === 'clinic'`; all other stories retain the original prop. Packaging is a single additional floorFiles entry; no new dependency. Original book/script, audio, choices, saves, controls, camera logic, and room boundaries unchanged. No claim of true one-finger/gaze/switch implementation: baseline objective text uses the common walk-and-USE mechanic. Existing furniture has no volumetric collision; this is not changed. No patient, medical procedure, or mechanical operation is represented by the asset.

## Reference, provenance and measured scale

See [asset manifest](asset-provenance.json). The scale check uses factual dimensions only: [Curbell Medical mattress catalog, p.13](https://www.curbellmedical.com/wp-content/uploads/2022/06/map1618f_bed_and_stretcher_mattress_catalog.pdf#page=15) gives a nominal 2.032 × 0.914 × 0.152 m bed mattress; [Agiliti Posey brochure, p.7](https://myagilitiimg.agilitihealth.com/userGuides/prod546_Posey-Bed-Family-Brochure.pdf#page=7) lists a 127 mm caster diameter. These are dimensional references, not product geometry or clinical specifications. The in-game mattress 1.86 × .86 × .15 m intentionally approximates the existing compact story-room footprint (8.5% shorter and 5.9% narrower than reference, ~1.4% thinner), 125 mm wheel diameter. No copied model, logo, photos, textures or protected music; no third-party source code imported.

| Check (actual geometry / paired browser) | Before | Candidate |
|---|---:|---:|
| Lowest prop Y (floor=0) | 0.200 m | 0 m |
| Wheel contact positions | 0 | 4 |
| Width × length horizontal footprint | 0.900 × 2.000 m | 0.890 × 1.995 m |
| Mattress surface Y | generic block top .800 m | .800 m (pillow/blanket on surface) |
| Prop mesh batches | 1 | 8 |
| Prop triangles, mobile / medium / high | 12 / 12 / 12 | 912 / 1,616 / 3,276 |
| Desktop scene draws / triangles | 9 / 46,452 | 16 / 48,056 |
| Emulated touch scene draws / triangles | 9 / 17,652 | 16 / 18,552 |

Visual detail costs seven draws and 1,604 desktop or 900 touch triangles (3.45% and 5.10% total triangles respectively in this paired view). These are renderer counters, not frame time. Existing story-kit selects medium on desktop, mobile for coarse touch or quality=low, high on non-coarse explicit quality=high. Each tier uses two original RGBA textures (albedo sRGB plus normal linear; 32², 64², 128²; 8,192 / 32,768 / 131,072 base texture bytes, before mipmaps). No new downloaded asset, GLB, compressed texture, displacement, shadow system, streaming asset or real equipment reconstruction. Existing AXIOM GLB/KTX2 library is opt-in; it isn't switched on by this patch. Lighting is as in baseline (no scene shadows), so this does not demonstrate photorealism. Mesh geometry is instantiated per room to match stage disposal; tier materials are reused. Static prop, not collision/animation/medical simulation.

## Paired evidence

- [Desktop before](desktop-before.jpg) → [desktop after](desktop-after.jpg).
- [Touch before](touch-before.jpg) → [touch after](touch-after.jpg).
- [Browser results](browser-results.json): **six passed case runs** (four ALONE baseline/candidate desktop/touch; two DooBeFlunkin classroom scope checks). Software WebGL, same camera (0,1.65,-1.65) toward (-3,.55,-4.4), same viewport within each pair; 390×844 touch, 960×540 desktop. Synthetic local resume chapter 2 (zero-index), accelerated existing story waits, explicit dialogue progression, muted sound, authored body kit off, offline APIs/campaign pack return 404; no external requests. Actual browser keyboard/touch forward events, perimeter check, original objective-marker positioning followed by real E/USE transition and chapter persistence checked. The objective marker and camera positioning are scripted fixture steps, not a complete user journey. DooBeFlunkin's six classroom material batches/instance counts matched; no ALONE bed in either classroom. No unexpected page/console errors, expected offline 404s.
- [Node output](node.txt) 3/3 new metric/LOD/material/scope unit groups, [anthology output](misfits.txt) 8/8 (unchanged scripts, routes, saga and objective checks). Node v24.24.0; syntax checks for new module, build entry and Python harness passed. Browser harness initially could not launch the broken system Chromium wrapper; retry used existing `/tmp/chromium` executable, passed. Final six-case strict paired assertions passed.
- Reproduction on a clean checkout: `npm install --ignore-scripts` with project-pinned three 0.170.0, copy its `node_modules/three/build/three.module.js` into `axiom0-casino/floor/` for sparse test only. Set up `before/floor/` from exact pinned main's floor path with that same library, preserving module paths. Run `node --test tests/realism/alone-bed.test.mjs test-misfits.mjs`; run `CHROMIUM_PATH=/path/to/chromium python tests/realism/alone-bed-browser.py` with Python Playwright installed. The harness intercepts all requests and requires no network, external input or production tokens. See [baseline fixture hashes](baseline-fixture.json), [workflow check](workflow-check.json) and [evidence.sha256](evidence.sha256).

## Limits and coordination

Full assembled site build, full regression, physical GPU/mobile, accessibility tech, actual speech/audio and complete story/CI results not run in this sparse pass. Root package's full release gates remain required; draft cannot be treated as release-ready. No production requests. Clinical assistive controls, physically grounded character pose, furniture collision, room lighting/shadow/contact and later bedroom remain separate potential ALONE work. No claim of measured FPS.

Other developers' scopes: #299 Slaughterhaus limestone targets the same shared story source at its cave hunk; kept separate, build addition is its own line away from original giant array. #198 Crossroads cue and current DooBeFlunkin graphics work untouched. Reconcile shared changes before any later authorized integration and rerun anthology and full release gates. Dedicated THE DON unchanged (29 original recordings, 201 cue recordings outstanding; no new approved source found). Prior aerospace SDK reserve #292 remains separate. The NASA LRO-A official [asset page](https://science.nasa.gov/3d-resources/lunar-reconnaissance-orbiter-a/) names NASA/Christopher R. Meaney; [current NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) allow factual/educational uses subject to exclusions, marks and commercial non-endorsement rules. Individual asset's embedded material/texture/marks and product reuse still need review, so no LRO binary or aerospace library imported here.

Next rotation: MAGIC GIRL BLACK; aerospace: independently qualify LRO asset exact version and terms, no automatic integration. See [coverage ledger](coverage.md).
