# THE DON — visible ground contact for existing actor rigs

**RESERVE ONLY — no release authorization, main push, deployment, rollback, geographic data, financial systems or map expansion.** Howard's December 29 map-expansion pause/stability stop and December 26 release freeze remain in force.

Exact isolated parent: [#753 / 8a0dc89d](https://github.com/therealstablegenius/blueback-gaming/commit/8a0dc89de919e2eb95487ba86b141392b8509596), stacked on the dedicated DON line. Before work, all 137 title, narration, test and package files were copied from a previous authorized title-specific fixture only after verifying each exact remote Git blob; see `verified-parent-files.txt`. The exact shared game-input source has Git blob 4b86115c18a3ec456b8ac33fc3445f1d6ce1d881; existing build uses pinned Three.js r170. AXIOM engine documentation reviewed; the DON renderer already imports the shared Three.js package and owns its own rig. No shared engine, rig mesh/material, dependency, route or map asset is modified.

## Defect and bounded repair

The existing fictional arena floor is at -0.06 arena units and the top of the existing raised road is +0.045. Original data pickups already sample these surfaces, but all three kinds of human actor rendered at root Y=0: the lower footwear hovered over sand and penetrated the road. Because the survivor interaction ring is attached to the actor root, its fixed +0.03 offset sat under the roadway and disappeared from view. Reuse the exact same existing arena surface function after the player, companion and civilian rig updates. Existing X/Z, pose, timing, starting state, heading, camera logic, collisions, rescue logic, scoring, save, audio, geometry and all geographic data remain unchanged. The interaction ring now follows its existing root; no ring material or geometry is changed.

## Measured evidence (fictional arena units, not surveyed metres)

| Check | Exact parent | Final |
|---|---:|---:|
| Sand render-root offset from surface | +0.060 | 0 |
| Road render-root offset from surface | -0.045 | 0 |
| Settled lowest boot gap, 48 actual rig cases | sand +0.068 to +0.079; road -0.033 to -0.026 | sand +0.008 to +0.019; road +0.012 to +0.019 |
| Civilian interaction ring clearance | sand +0.090; road -0.015 | +0.030 on both |
| Paired fixed-camera lowest boot gap (desktop + mobile-emulated) | road -0.025762; sand +0.079238 | +0.019238 both |
| Native title-wide tests | 175/175 existing; 0/2 new expected negative | 177/177, including 2/2 new |
| Original MP3 decoded signal/timing/envelopes | 29 retained | 29/29 verified, untouched |

The new tests traverse 48 actual rig/surface/role cases, check 16 marker clearance readings, and 120 timed positioning samples across an existing road edge, plus the downed companion state. Existing three tests replaced hard-coded renderer Y=0 assumptions with precise existing floor values and kept their X/Z, motion, gaze/pose, core-state, ring and visual framing assertions. Rig-only tests retain their original zero-relative-plane assertions. No tests removed. The negative baseline fails the two new cases as intended.

## Actual browser evidence

Four loopback Chromium 158.0.8127.0 software-WebGL sessions: parent/candidate, 1100×700 desktop and 390×844 mobile-emulated touch. Each used the actual menus, selected episode 7, deployed into its original fictional scene, interacted with one existing survivor, moved at least 6 units by real keyboard or CDP touch input, paused, and retained identical save/character-memory strings; only test initial survivor placement and suppression of unrelated adversaries were injected. The installed original survivor cue-0215.mp3 played with advancing clock and nonzero PCM (RMS peaks 0.119–0.217). No page errors or failed requests.

The paused fixed-camera fixtures then positioned the same three existing actors over the road and sand, using a dedicated test fixture without changing its core data. Four paired views (8 before/after images) and 4 playable snapshots inspected. Actual draws/triangles held exactly on both tiers and identical cameras:

| Scene | Desktop draws / triangles (before→after) | Touch draws / triangles (before→after) |
|---|---:|---:|
| Road | 500 / 55,274 → 500 / 55,274 | 210 / 51,794 → 210 / 51,794 |
| Sand | 493 / 55,190 → 493 / 55,190 | 186 / 51,506 → 186 / 51,506 |

The original gold ring is visibly restored over the road, and the small actor height shift is visible. The fixed camera and scene coordinates are identical per profile/surface; ordinary playable HUD values can differ because the real control tests run on wall-clock time. No hardware frame-rate measurement. Captures also reveal remaining stylized meshes, soft/detached shadows, some actor overlap, and the existing touch HUD overlays part of the third actor's face at this artificial close camera; no claim of photorealism/full-body IK/physical-device verification. The sampler is root-centered, not dual-foot terrain IK: at a surface boundary the original abrupt 0.105 step is represented, not smoothed or measured as real-world terrain; painted line relief is unchanged. Full campaign, hardware graphics, full repo build, and live map recovery remain untested and release HOLD.

Reproduce with the exact title fixture, Node 24, pinned Three.js r170 browser module at public/casino-floor/three.module.js, unchanged game-input.js source at public/casino-floor/game-input.js, and installed title audio:
- `node --test the-don-tests/*.test.mjs`
- `python the-don-tests/verify_reconciled_audio.py` (FFmpeg)
- `python the-don-tests/actor_surface_contact_browser.py --before <parent> --after <candidate> --out <evidence-dir> --chromium <executable>` (Playwright plus working Chromium/SwiftShader and fonts).

## Freeze and coordination

Main separately inspected at 6129cce9, with current gallery, explicit registered routes and 60 universe source doors (not a verified live playable count). Map worker verified disabled manually; current main Cloudflare workflow is manual reviewed-SHA only. Parent workflows and current main workflows reviewed; none of their production triggers matches this feature branch or stacked draft PR. A fresh read-only GET of /health, /kc-3d, Truth Ave, /the-don and the lobby returned HTTP 200; this is availability only, not a map boot test. GitHub Actions reported prior main Azure deployment failure; no dispatch or repair made here. No production writes or deployment. The verified previous HHA reserve #759 and orbital classroom #757 remain untouched. Main narration manifest contains zero files; no new approved original recordings identified, 201 text-only cue recordings still outstanding per the existing 230-cue catalog.

See [rotation ledger](coverage.md), [provenance](asset-provenance.json), raw browser/test logs, and paired JPEGs. 
