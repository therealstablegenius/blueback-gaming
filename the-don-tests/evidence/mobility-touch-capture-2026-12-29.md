# THE DON — capture before touch motion (reserve)
December 29, 2026, Kansas City

Parent feature `4749619f341ba139296ab9f9917cc4e352dfd198`; foundation `1c87fde006311308057cfebc6186f38cb372e8e6`; main `99c7c2ab761716e2eb500532ba01c4ca1746db77`. Feature was 159 commits ahead / 42 behind foundation; no foundation merge attempted. Existing draft PR #266 remains a reserve integration seam.

## Actual defect and narrow repair

The original title-specific touch handler latched motion before calling setPointerCapture. A rejected capture (for example a pointer no longer active), missing capture API, or a silently rejected request could leave motion armed without a guaranteed pointerup. The strengthened page-handler regression against the exact parent reproducibly failed with NotFoundError, "Pointer no longer active".

The candidate accepts primary-button/touch presses only during a visible, playing course with ready graphics. It requires both capture APIs and positively confirms capture before adding a motion; failure returns without latching. It retains independent pointer IDs and clears each on pointerup, pointercancel or lostpointercapture. No shared map or WebGL runtime, asset, game mechanic, episode, character, dialogue, save protocol, or control mapping is modified. On a browser without functional Pointer Events capture, hold-to-move touch buttons deliberately do not begin movement; native keyboard/controller controls are unchanged.

## Executed checks

- Reconstructed 113 scoped source/test files from the pinned branch, verified exact Git blob hashes for all 111 unchanged files and the two originals. Node 24.24.0.
- Exact parent: 120/120 scoped native test groups passed. Newly added test reproduces the unwanted capture exception on the parent. Candidate: 121/121 native test groups passed (11.97 seconds for test runner; not GPU performance).
- New actual page-handler regression uses a DOM/storage/renderer double, across all 594 craft × role × episode contexts: throwing, silent and unavailable pointer capture; ignored secondary button; simultaneous steer and power, independent cancel/lost capture; paused, graphics-unavailable and blurred input. Normal steering and throttle resume only after fresh accepted capture. Existing controller, records, loadout, replay, 216 relief cases, and graphics-loss gate tests remain passing.
- Syntax checks passed for mobility.js and mobility-resume-controls.test.mjs. Candidate blobs: `4211056323b3ee405ea6c21416e3d5a1424a3aaf` and `36519cff988c3feca5960b7a3b5b76f9ae49c281`.
- Imported inventories: 58 original catalog entries, 12 domains, 33 vehicles, 20 playable utilities, 2 standard entries, 3 concepts, nine episodes. No new geometry or textures: no claim of newly imported PBR assets or measured performance increase.
- Reproduce scoped suite: `node --test --test-concurrency=1 the-don-tests/{arsenal,garden,mobility-aux-parity,mobility-comparison,mobility-context,mobility-crossing,mobility-debrief,mobility-graphics,mobility-guidance,mobility-hangar-write-guard,mobility-hangar,mobility-input,mobility-progress,mobility-readiness,mobility-records,mobility-replay,mobility,mobility-resume-controls,relief-support}.test.mjs`.
- Actual browser / mobile-emulation checks remain outstanding: Chromium launcher exits 127 because /usr/lib/chromium/chromium is absent. Playwright is installed; no usable executable found. Physical devices, full production build, GPU telemetry and full map boot/controls/navigation/assets/context recovery were not executed.

## Read-only production observation & isolation

Current main and both feature heads rechecked immediately before preparing the commit. All six feature workflow definitions inspected: branch pushes select only main, azure-**, or voices; scheduled/manual/workflow-run entries are not activated by this push. No queued or in-progress GitHub runs visible. Latest visible main Cloudflare workflow [52600901885](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52600901885) reported success; Azure [52600901787](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52600901787) reported failure. Provider deployment inventory is unavailable via the connector.

The latest [main monitor 52601291889](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52601291889) at 1:55–1:58 p.m. Central reported **22/36** endpoint checks, **0/5** real-browser smoke: HTTP 403 for home, Truth Ave, /health, /world/ws and /truth-ave/ws, among others. Truth Ave short URL timed out after 15s; 3D world walk after 90s. Despite successful workflow conclusion, it did not prove playability. Existing file guard found all 200 sampled files published; no restore initiated by this work. Separate read-only HTTPS GETs followed redirects from this environment: KC 3D, standalone Living City, Truth Ave and /health each HTTP 200. This access-path discrepancy suggests a request/runner-specific access or redirect issue worth isolating, not a proven diagnosis of a map or WebGL crash. Existing incident #347. No production changes, restore/rollback, map activation, shared runtime change, main merge, or deployment performed by this work.

Next: separately reproduce current map boot/navigation from desktop and mobile browsers, reconcile the divergent title foundation in reserve, and verify real touch capture and full title build before any release consideration. Preserve all existing live map content.
