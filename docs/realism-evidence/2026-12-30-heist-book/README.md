# Blueback Heist — original display-book contact and binding

**Reserve only. December 30, 2026, 17:47 CST engineering pass.** Exact parent `c03f56fcc8f6fb823c441367560754b3be5655e6`; branch `realism/heist-display-book-20261230-1747`. A fictional decorative book on its already-authored pedestal is not a real location, facility, payment record or accounting system. No geographic/map additions, layout changes, interactions, real accounts, user saves, mission state, network writes, audio changes, new dependencies or production actions. Preserve the independent earlier pallet reserve `91b75a65f7a6ae3c8c96d5b09034ec03ac049e12`; this change neither includes nor overwrites it. Combined revision needs fresh tests.

## Before and after

The original oversized authored book was a single solid oxblood block floating 10 mm over its display. It now rests on the unchanged pedestal and depicts two rigid cover boards (18 mm each), a 104 mm inset text block and spine, all inside the same 0.9 × 0.14 × 0.65 m original prop bounds. Page setbacks are 19 mm at the fore-edge and 22 mm at both ends; four component solids meet without positive contact gaps. The scale is inherited theatrical game art, not a claim about typical book dimensions. Color-only original vertex data distinguishes dark red covers, dark spine and warm paper. Shared nonmetal roughness .78; no texture, text, copied design, embossing or actual bound-book scan. Reference: Library of Congress preservation explanation [Why We Bind](https://blogs.loc.gov/preservation/2023/06/binding/) (2023), consulted only for the general construction of boards, spine and text block. No third-party imagery/model/code acquired.

| Measured metric | Before | Candidate |
|---|---:|---:|
| Bottom gap | 10 mm | below 0.001 mm rounding |
| Separately modeled binding solids | 1 | 4 |
| Book triangles | 12 | 48 |
| CPU attribute/index bytes | 840 | 4,512 |
| Book mesh, geometry, material objects | 1 each | 1 each |
| Texture uploads / extra draw calls | 0 / 0 | 0 / 0 |
| Math.random calls (actual paired two-prop allocation) | 24 | 24 |
| Desktop book-camera draws / triangles | 8 / 66 | 8 / 102 |
| Touch book-camera draws / triangles | 6 / 52 | 6 / 88 |

Same asset for all quality tiers: +36 triangles and +3,672 CPU bytes, no added texture or material allocation. Existing shadow flags, camera, bounds, location, original pedestal transform, PBR pipeline and game RNG retained. No extra AXIOM 3D engine adaptation or asset library integration. Existing casino build explicitly ships heist-surfaces.js; no build-manifest or shared runtime edit. Book is still large, dark, low-poly with nonvarying roughness and no individual page lines; visual review does not establish photorealism. No measured hardware FPS, dense-scene frame pacing or real device optimization.

## Executed evidence

- 27 pinned fixture source blobs verified against Git, including repository-bundled Three revision 170. `source-manifest.json` documents exact source and candidate hashes. Direct node syntax checks passed. [5/5 paired native tests](native.log) verify exact allocated prop before/after, all contacts, bounds, material, RNG calls, whole-source inverse-diff guard, 32 game-rule subsets × five sizes, and 5,940 unchanged navigation samples. No actual user save writes (native fixtures only).
- [Original surface group before](original-before.log) and [after](original-after.log): exact test body extracted from the original test-truth-ave.mjs (lines 1169–1198) with only a fixture import wrapper, 1/1 each. Not the full root suite or the full co-op test.
- [4/4 browser sessions](browser.log), Chromium 158.0.8127.0, actual local software WebGL2, real keyboard and emulated CDP touch movement. 1.14 m input-controlled movement and stop each, unchanged practice state, health, ammo, guard count, seed, RNG count (18,148), no loot or local save; position within 1e-12 m, otherwise equal across paired modes. Paired identical-view rendering shows exposed paper edge and seated binding. [Desktop before](desktop-before.png), [desktop after](desktop-after.png), [touch before](touch-before.png), [touch after](touch-after.png) visually inspected. Raw [browser JSON](browser-results.json). Diagnostic camera is test-only (not a gameplay teleport); actual practice input separately executed. Both profiles use low-quality procedural body mode, fixed step requestAnimationFrame test driver, same muted audio; external video blocked and account/campaign responded locally with empty fixtures. Zero page errors and unexpected HTTP errors. Initial wrapper missing a cosmetic CSS file and overly exact floating-point comparison were corrected before final pass; no runtime gate relaxed beyond 1e-12 m position tolerance. Initial Chromium wrapper not installed but available local /tmp/chromium worked.
- No physical device, hardware GPU, full source build, full campaign, online co-op, full CI, full release, media, audio or map recovery qualification. This is not a release candidate. All gates and Howard's pause/freeze remain binding.

Reproduce: in a disposable checkout, extract the baseline source paths named in source-manifest.json to heist-before/ (including vendor Three copied to three.module.js), verify with git hash-object, copy to heist-after/, replace only the two candidate source files from this branch. Run `node --test docs/realism-evidence/2026-12-30-heist-book/book.test.mjs` then `CHROMIUM=/path/to/chromium python docs/realism-evidence/2026-12-30-heist-book/browser.py`. Browser test temporarily appends then removes a local diagnostic suffix. Do not use real accounts or point this harness at production. The full build and all release gates need separate execution before any authorization.
