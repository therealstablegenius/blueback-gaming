# The Holler — grounded original stray paws (reserve only)
Baseline: `3be3b59f5f2dd58678b4255958af1a94ae36e1b4`. Original exact art blob `542c1c025504dea2e879bda8d29e3a3516c24878`, bundled Three r170 blob `282d1087068fab752a7e59b65aaa61c8b0a4be8c`. Existing game art, not a third-party model or real-world animal scan.

Two of 54 authored scenes use the stray dog centerpiece: 4 The Shack and 41 The Dog at the Crossing. In the original static prop all four cylindrical shins terminate at y=.03 above the nominal flat play plane. This leaves the figure apparently floating and feet visually missing. A small round coat-colored upper joins each shin; a dark, flat pad ends at y=0. The existing dog head, tail, ears, body, leg positions, rest stance, materials and all 10 original meshes are unchanged. New paw upper is .136 × .090 × .196 authored units, pad .100 × .024 × .145, with 0.035 forward offset relative to the shin; these are original model-relative artistic choices, not measured biological anatomy. No textures or external assets. Both new parts use the existing shared geometry and material objects (MIT bundled Three, original Blueback palette). No rig or animation claim; the dog remains a static story prop. Existing renderer quality profiles remain unchanged (same geometry in both tiers). Nominal y=0 contact only, not terrain surface sampling, collision changes or canine biomechanical realism.

| Exact actual Three geometry | Baseline | Candidate |
|---|---:|---:|
| Original mesh count | 10 | 10 |
| Total meshes | 10 | 18 |
| Triangles | 1,112 | 2,168 |
| Floating shin-end samples (2 scenes × 12 yaw poses × 4) | 96/96 | 0/96 grounded pad endpoints |
| Actual pad minimum y | absent; 0.030 shin gap | 0 |
| Original material/mesh transforms | retained | retained |

The rendering cost is bounded +8 meshes and +1,056 triangles per existing dog prop, no additional textures, geometry buffers, or per-frame work. Because the dog is small and present once in each of only two independent fictional scenes, no change to shared renderer, actual mapped Westport scene, navigation, terrain, collisions, map boundaries, story, user controls, audio or saves is intended. Exact test of source story, paired mesh signatures including all existing transforms and material colors, geometric bounds from actual transformed vertices, analytic ellipsoid/checkpoint overlap with original shin and pad, 24 yaw-pose pairs and shared resource identities. 4/4 native groups in current candidate; when the same suite runs against original as candidate, 2/4 pass and 2/4 fail as intended. No claim about actual hardware frame rate or a calibrated dog's dimensions.

## Reproduction
From checkout with pinned parent available:
```sh
mkdir -p /tmp/holler-baseline/public
cp -a public/the-holler /tmp/holler-baseline/public/
git show 3be3b59f5f2dd58678b4255958af1a94ae36e1b4:public/the-holler/art.js >/tmp/holler-baseline/public/the-holler/art.js
HOLLER_BASELINE=/tmp/holler-baseline node --test tests/realism/holler-stray-native.mjs
npm ci --prefix engine/axiom --no-audit --no-fund
engine/axiom/node_modules/.bin/playwright install --with-deps chromium
node tests/realism/holler-stray-browser.mjs
```
Exact local native results in [native.json](native.json). Local Chromium executable is absent, so the matched WebGL fixed-camera and UI desktop/touch tests are staged as an exact-head read-only hosted PR gate. The exact-head hosted workflow subsequently passed; see [hosted evidence](hosted-evidence.md) for measured paired results and visually inspected captures. QA setup uses existing scoped QA helpers to enter only the two scenes and to position the player near the existing interaction; actual keyboard/touch movement, choice and outcome are tested, not the full campaign. Audio disabled in QA; no audible playback claim. Browser code only accesses loopback. No new recording, map asset or geographic acquisition. Full build, shared map boot/context recovery, real device, performance and full release gates remain open.

## Reservation
All 25 exact-main workflow definitions reviewed. Existing deployment push patterns are main, azure-**, specific release or voices refs; independent schedule/dispatch workflows not invoked. Isolated feature name has no production push match. New QA workflow is exact head PR-only, content read, no credentials persisted, only native and local browser checks and artifact upload. No automatic rollback, merge, main edit, map expansion, new geography, production change or release. Preserve #370 and #539. Dedicated Don unchanged; see [coverage](coverage.md).
