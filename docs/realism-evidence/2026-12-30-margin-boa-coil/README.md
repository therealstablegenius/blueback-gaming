# In the Margin — connected original canopy boa coils

**RESERVE ONLY — do not merge or deploy.** Pinned parent main `8c12e0370bb4386c7794c6729fda1d08cd5fe56e`; source baseline blob `6dbf8f9f1700d31fe7287f06cde0415a67f5ace9`; candidate `07ba9efc25513f917b9e91d62ade1447ea945c86`. Branch `realism/margin-boa-coil-contact-20261230-1047`.

## Defect and smallest repair
Each of the ten original fictional giant emerald canopy boas had 28 independently instanced cylinder segments, each just 0.3575 m long regardless of distance along the varying-radius coil. Identical-camera real WebGL images show the body as disconnected floating pieces. The candidate fits those same cylinders between adjacent half-step samples of the original curve, adding 40 mm end overlap per side; uses the existing 0.65 m source cylinder height to compute axial scale. Head location/orientation, coil equations, taper, all 14 python transforms, terrain, player/mission behavior, input, saves, map and asset inventory are unchanged. Only `in-the-margin/game/js/range-serpents.js` runtime source changed. User-supplied source retained; no edits to the verbatim vendor source and no new geographic data or geometry.

Reference: [National Aquarium emerald tree boa](https://aqua.org/explore/animals/emerald-tree-boa) (accessed 2026-12-30) describes arboreal coiling and prehensile tails; authoritative general appearance reference only. The existing giant creature is supernatural/stylized, **not** to real animal scale. No reference image, scan or code was copied. Green PBR material remains the original roughness .35, metalness .15; no albedo/normal maps added. Existing Three.js r170 module exactly matched repository blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` (MIT). The repo AXIOM pipeline was inspected; existing standalone Three pipeline is preserved, not migrated.

## Actual native evidence
Node v24.24.0; 12 time samples × ten boas × 27 shared knots. The actual instanced matrices are inverted and measured against the conservative inscribed radius of the tapered 12-sided polygon. A witness is valid only if inside both neighboring cylinders. This confirms centerline continuity, **not** skin watertightness or exact surface contact everywhere.

| Metric | Baseline | Candidate |
|---|---:|---:|
| Failed shared-knot witnesses | 3,240/3,240 | 0/3,240 |
| Min conservative clearance, local shape units | -1.179084 | +0.014988 |
| Axial rendered segment lengths (m) | 0.3575 uniformly | 0.3176–1.7344 |
| Body/head instances | 280 / 10 | 280 / 10 |
| Boa submitted triangles | 13,580 | 13,580 |
| Boa mesh batches | 2 | 2 |

3/3 existing inherited native test files passed on parent; combined 6/6 candidate groups pass, including three new groups when BOA_BASELINE_ROOT is set. Exact parent and candidate head, python body/head/tongue transforms, python/player state, boa population and coil data are identical for the 12 paired samples. See native-before.txt and native-after.txt.

## Executed browser evidence
Chromium 141.0.7390.0, software WebGL SwiftShader, loopback only, fresh saved mute preference (audio deliberately not exercised). Exact module from each pinned tree with fixed camera and light in the fixture; no synthetic asset substitution. Same-camera pair per desktop and touch viewport. Real game first expedition loaded from nine-door library, input held/released via keyboard or CDP touch joystick, 60 fixed ticks at 1/30s then rendered, observed 10 boas and 14 pythons with all summit flags unchanged, quit to library with world disposed. **4/4** paired actual playable visits, zero page errors, HTTP failures or external requests. Eight images inspected; see browser.json.

| Profile | Before → after movement | Scene calls | Scene triangles |
|---|---:|---:|---:|
| Desktop 960×600 | 13.287 → 13.277 m | 808 → 808 | 820,874 → 820,874 |
| Emulated touch 390×844 | 9.127 → 9.126 m | 533 → 533 | 737,826 → 737,826 |
| Fixed-camera asset scene (both profiles) | not applicable | 5 → 5 | 42,028 → 42,028 |

Movement varies slightly because the existing game start clock is not frozen until first rendered frame. The touch fixture clips a small portion of the coil at extreme left/right; desktop shows the whole shape. Existing desktop HUD crowding is unchanged. Faceted joints and stylized cone head remain visible, real branch support/contact, skin textures and full soft-body motion are unverified/not in scope. No actual on-device FPS, frame timing, all-summit completion, audible narration, complete production build or WebGL context recovery claimed. No new quality tiers; both measured existing profiles retain their exact draw and triangle budgets. This is suitable for reserve review only, not full release qualification.

Reproduce: check out exact parent and candidate as sibling `baseline` and `candidate` directories. Run `BOA_BASELINE_ROOT="$PWD/baseline" node --test candidate/in-the-margin/tests/*.test.mjs`. Copy boa-pair.html into both `in-the-margin/game` folders. From their parent, set `CHROMIUM_EXECUTABLE` to the available binary and execute `python path/to/boa-browser.py` with Python Playwright. Browser evidence outputs to evidence/ by default. Existing muted game does not need narration assets for this path.

## Freeze and coordination
All 26 main workflow files reviewed: In the Margin and casino deployment push triggers are main only; Azure main/azure-**; map/monitor and other production workflows manual/schedule or main-linked. This reserve name matches none; the standalone path does not match a production pull_request workflow. No workflow added or dispatched. Prior #337 wildlife and #676 Don independently retained. No geographic expansion, acquisition, rollback, deployment, account, school, casino or financial changes. See coverage.md for independently observed main/monitor failures and portfolio ledger. No automatic recovery, no full release approval.
