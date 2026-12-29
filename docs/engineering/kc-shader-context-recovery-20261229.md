# KC-3D native WebGL context-loss render-loop freeze — reserve repair, 2026-12-29
**Do not merge or deploy.** No production write, rollback, activation, asset replacement, player data or boundary change. Exact parent candidate #602: 80ff21f224307468c5bf7c48474710b1d4e6b1bf (based on 979fb7b31d5e7e07381a2328abe96332a1ca4e1a). Current main at final control check 829736141031806d5b3200eb0d256484767776e1 (subsequent aerospace kernel change not evaluated here). Live manifest 99c7c2ab761716e2eb500532ba01c4ca1746db77; HTTP 200 KC-3D shell + runtime, runtime git blob 0a9a7073c0572e6a11e7886e40836d1ea34f988a equals exact parent source. HTTP reachability does not show live gameplay. Production failure history not attributed wholesale to this reproduced mechanism.
 
## Confirmed failure and isolated minimal correction
In real Chromium 158.0.8127.0 (SwiftShader) with disposable local server and deterministic map fixtures, desktop 1280×800 and mobile-emulated 390×844 successfully boot and render. Test-only unique shader mesh added after boot; native WEBGL_lose_context called inside getProgramInfoLog, native null returned while context lost. Both profiles threw TypeError: Cannot read properties of null (reading 'trim') at three.module.js:20324:54, via KC frame kc-3d.js:1257:35. Context restored event delivered but map remained at renderer frame=0 calls=0 for 15 seconds. This is a reproduced crash mechanism, not proof of the cause of every reported live crash.
 
Patch only kc-3d.js: when native context is lost, pause map frame, clear stale input, reset last-frame time and reschedule; catch render exceptions only while native context reports loss, otherwise rethrow. Three continues owning context restoration. No vendor edit, no new geometry, no altered paths/menus or content. Actual rebuilt asset matches modified source SHA-256 92ef3890f3cc1c0d8865e5a941291fc4a7496a02447bdc15fdb1f748fec763fa (git blob 0dd233e7478d87b096d4d81ed6af47eb995490ee). Parent asset SHA-256 8049eb245cedf35259fd8f8d2479c30c874b3a5d337b80d89899cf65459bc753. Vendor Three SHA-256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb. Build fingerprint alone did not change (810ed54b1e6b02b0fd1cc080708ec390f32be0f33b944ea831507dc6dfd9b2de); exact asset hash is necessary.
 
## Verification
Actual rebuilt candidate, portable test: 2/2 fault profiles passed; restored event plus subsequent nonzero draw (desktop 117 calls at frame 6; mobile 75 at frame 6); unchanged camera pose on restore, then actual desktop key and mobile touch movement; zero page/script/style/document errors, 25 local tile responses per profile. Earlier overlay runs also passed. Synthetic fixtures, software renderer, no physical mobile GPU/audio claim. Normal end-to-end map check: desktop complete (boot, movement, navigation, modal loss/restoration); mobile boot, controls movement, modal restore succeed, but Map button still inaccessible because Run overlaps it at 390×844. Existing independent paired packaging/mobile clearance branch #610 is testing that separately, not bundled or altered here. Full navigation gate fails.
 
Sequential root 638/646 (same 8 failing tests as exact parent), release 228/228, SaaS 5/5, build passes. Audio initially missing browser binary; retry using local Chromium fails the same pre-existing #sx8-boombox hidden expectation. Full gate remains red. No real hardware performance, public provider, or full alternate-world verification; hold in reserve. Do not release from this branch. 
   
## Reproduction and restore-ready evidence
From exact parent checkout install dependencies per project; build casino, then run:
```sh
node --experimental-strip-types deploy/check-kc-shader-context-recovery.mjs /tmp/kc-baseline baseline
# apply the one-file patch on isolated branch; rebuild:
node --experimental-strip-types deploy/check-kc-shader-context-recovery.mjs /tmp/kc-recovered reserve-context-guard
```
Optional PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE env variables select existing Playwright and Chromium. Test requires actual native context-loss extension and asserts baseline freeze versus guarded recovery. Archive contains original and corrected runtime, patch, portable harness, raw baseline/guard screenshots/results, sequential logs and normal browser evidence. Restoring original content is a manual authorized-only operation; do not automatically roll back production.

Verified restore-ready archive: https://chatgpt.com/library?file_id=libfile_fde3_f-d2c9dccd5f40819195b7d697fca8ea1c_5b02d22908b48191bfdd13f99fffdb44&account_id=personal .
