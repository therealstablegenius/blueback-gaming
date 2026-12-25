# London – Midnight Barbecue Stand: original grounded undercarriage (2026-12-25 CST)

**Status: tested isolated candidate; HOLD release.** Scope: Nightmare 5's visual cart only. The fictional Camden/Aldwych stand is not a surveyed business or replica. Existing cart's red body and lighted canopy, vendor, signs, Nightmare rules, lights, audio, controls, city/road data, collision, progress, saves and all payment/auth/ledger systems remain unchanged. No release/deployment. Initial exact main `d8e8cceae0fbe40549083bb02ac601bd7b45b132`; branch parent `c8ae2be800f26ba76307af55a7008e259a03f568` added voice recordings while testing. Target source and core blobs on both heads matched. London facade PR #138 touches london-environment.js, not this prop. Prior graphics/london-nightmare-creature-20261223-0247 modifies the same file for different claw geometry; it remains isolated and must be reconciled by release owner, not overwritten here.

## Reproduced defect and design
At the actual low-quality local playable page, the red 3.0 x 1.6 m body had no running gear/frame and its underside was Y=0.400 m. Actual offline ground ray queries from each proposed wheel centre returned Y approximately zero (four actual mesh ray hits per profile). Screenshot pair shows the original visibly hovering. Added four original solid-rubber wheel geometries, two connected axles, four hubs, and two painted frame rails under the body. The existing cylinder/box buffers are reused. Four 0.60 m diameter, 0.14 m thick wheels on a 1.94 m wheelbase and 1.70 m tread-centre track; hubs seated on tire faces, axle ends overlap tire volumes and rails, rails overlap original body 0.015 m. No new physical obstruction; this is render geometry only. Original canopy footprint 3.4 x 2.0 m encloses wheels/frame including hubs.

Reference: [London Museum, object NN6126, coster barrow](https://www.londonmuseum.org.uk/collections/v/object-126722/barrow-coster-barrow/) records a period wooden/metal street-trader barrow (2.25 x 0.99 m). Used only its public factual scale and material context; image is licensed by museum and was **not** downloaded, copied or redistributed. Modern fictional BBQ cart is larger using the existing game envelope, not an exact museum cart. Original procedural geometry licensed as part of the Blueback project; no external model, photo, texture, recording or trademark asset. Existing London visual art retained. No additional textures, uniforms, collision geometry, lighting pass or animation.

| Param | Value |
|---|---|
| Rubber | original color 0x222126, metalness 0, roughness 0.88 |
| Axles/hubs metal | original color 0x969ba2, metalness 0.75, roughness 0.48 |
| Painted frame | original color 0x392e2b, metalness 0.25, roughness 0.72 |
| High/medium/mobile budget | same static 3 instance batches, 12 instances, 584 added triangles; no new texture bytes; no separate LOD needed for this bounded prop. Low desktop/touch tested, high/medium not played. |
| Runtime lifecycle | existing prewarm compiles London-only batches, disposes temporaries; clear disposes instance buffers (not shared geometry/material); new scene rebuilds batches. Other tour cities retain all prior cart shapes. |

## Exact evidence and executed tests
Local disk constrained; selected direct modules in older read-only `28e92326897556aa1b37850ecd899eb4f9d02d8d` built page matched inspected current main git blob hashes:
- truth-ave.js b1bff782fdd5c1befafeed98c90b625f324a750d
- truth-ave-atlas.js 88e6454a55730a85656d1636a69b2826b492dead
- truth-ave-city.js 4f99b02f63b4cf029c5f8906493480ab1af2696b
- london-nightmare-core.js ab997875f8eb9cc46d95cfcfc0244c8674ba8437
- london-nightmare.js before a28fceb3b37d3633857873cd1c67b92ff6f2113c; after fd74f7309ffad87bcf6b1946b683377284c4a49c.
- Three revision 170. Built HTML is generated and the whole old checkout is not claimed exact current main.

Run `node --check` on candidate; `deploy/test-london-cart-geometry.mjs` 1/4 baseline (3 expected failures), 4/4 candidate; each Dubai, Cape Town, Tokyo, Anchorage 4/4 (16 groups, checks that additions are absent); existing tour test 5/5; nested casino 51/51 + sandbox demo exit 0/tamper refusal, on read-only older checkout (test files hash-matched baseline; no casino change). These are scoped tests, not an exact full root build/CI. Tests and demo did not use real accounts or payment rails.

Local Chromium software WebGL, no external network, disposable browser contexts, reduced motion, quality=low, actual London page. Desktop 960x540 and portrait emulated touch 390x844, both versions. Real button/start + keyboard walk or touch joystick + pause/resume. Then explicit test-only selection of Nightmare 5 through existing run.start/build, not a claimed completed level or natural journey. Ray probes on actual visible ground and transformed wheel vertices, original transforms, encounter foe count, camera, health/task parity following movement, disposal/removal/rebuild. All four browser sessions passed without page errors. Manual direct-render frame samples (5, gl.finish, no compositor; uneven software noise):
| Profile | ground gap | scene draws | triangles | median synchronous frame sample |
|---|---|---:|---:|---:|
| desktop | no wheels / cart underside 0.400 m → all 4 within 0.001 m of ground | 37→40 | 130062→130646 | 7.3→16.0 ms |
| touch | no wheels / cart underside 0.400 m → all 4 within 0.001 m of ground | 33→36 | 130024→130608 | 9.0→7.9 ms |
Mobile walking 1.19/0.91 m; desktop 1.91/1.51 m on parent/candidate with actual input fixture. Not equal duration so no movement-speed comparison. Original nine meshes unchanged. No hardware FPS claim. Desktop timing regression in this tiny sample is a release hold requiring repeat warmed dense-scene/GPU and physical-phone checks. See raw results and all four identical-camera image pairs (portrait crop shows front side, desktop captures whole cart); visual review confirms contact improvement. Original vendor anatomy and simple roof/body remain highly stylized; no claim of photorealism.

![Before desktop](before-desktop.jpg)
![After desktop](after-desktop.jpg)
![Before touch](before-touch.jpg)
![After touch](after-touch.jpg)

### Reproduce
Use a built, local read-only dist-casino and candidate/parent source files:
```sh
BB_DIST=/path/dist-casino BB_AFTER=/path/after.js node --test deploy/test-london-cart-geometry.mjs
# repeat with CITY_ID=dxb,cpt,tyo,anc individually; baseline BB_AFTER=/path/before.js expected 3 failing London groups
BB_DIST=/path/dist-casino BB_BEFORE=/path/before.js BB_AFTER=/path/after.js CHROMIUM=/path/chrome EVIDENCE=/path/output python deploy/test-london-cart.py
```
Browser script blocks all external URLs and /api/; no real user accounts or game saves. Real hardware/touch latency, audio listening, exact new main build, full nine-nightmare progression, high/medium and all other playable-city regression are not verified. Hold release and reconcile pending claw/lighting/GIS branches first.

## Aerospace source review — candidate only
[Official Astronomy Engine v2.1.19 release](https://github.com/cosinekitty/astronomy/releases/tag/v2.1.19) (2023-12-14), annotated tag 03084ee684bdcc490273fe85f9df4f1c8fb66199, pinned commit [61dc07020aaa6885d2c7f688a4d82beaf6edb9ef](https://github.com/cosinekitty/astronomy/commit/61dc07020aaa6885d2c7f688a4d82beaf6edb9ef); tag is unsigned. [MIT license at pin](https://github.com/cosinekitty/astronomy/blob/61dc07020aaa6885d2c7f688a4d82beaf6edb9ef/LICENSE), preserve copyright/permission notice if redistributed. Source package metadata declares no runtime dependencies and supplies browser/Node distributions; no logo or endorsement rights inferred. Grabbed exact CommonJS source for isolated local review only (421280 bytes, SHA256 729c0ce37cc1a8096034a689039a5f04585ee8184177c638e8c74dec4fa3185a). No require/fetch/eval/new Function/process/WebSocket/XMLHttpRequest matches in scanned file, not a comprehensive security audit. Ran four numerical fixtures: total solar eclipse classification/time (2024-04-08 18:17:19.495 UTC, ~1.195 seconds vs [NASA Besselian published UT estimate](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2024Apr08Tbeselm.html); UTC/UT distinction and model errors apply), plausible Earth/Sun/Moon distances in AU, inverse precession rotation error 1.24e-16 AU, 500 bounded local horizon outputs in 21.05 ms in Node 24. This is a local CPU probe, not a browser/device benchmark. [Evaluation test](evaluate-astronomy.cjs) consumes a separately provided pinned source. Actual code imported into production repo: 0, third-party assets acquired for redistribution: 0. Exact npm tarball integrity, security advisories, maintenance, browser CSP/bundle behavior, dependency/vendor review, coordinate mapping to AXIOM, high-precision validation and release approval remain before adoption. Never substitute physical ephemeris for authored supernatural moon/mission progression; could be opt-in educational civilian sky/space simulation. Prior fixed-point sign issue remains separate engine-owner blocker.

Next game: BLUEBACK ESTATES horse/rider grounding and anatomy; coordinate existing graphics #149. Then HEAVELL: THE VEIL, then oldest unverified entry. THE DON stays on isolated the-don-production head 3c733e5f91278e55f8f64594b7575380b902d237 (29/230 original narration recordings; 201 outstanding).
