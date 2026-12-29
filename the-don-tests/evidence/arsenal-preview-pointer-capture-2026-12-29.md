# THE DON — confirm capture before turntable drag (reserve only)

December 29, 2026, Kansas City. Parent arsenal
`75a1096b61220acc06ac67f46648d19078f6013d`; foundation
`1c87fde006311308057cfebc6186f38cb372e8e6`; read-only main
`979fb7b31d5e7e07381a2328abe96332a1ca4e1a`. Arsenal is 160 commits ahead
and 42 behind the foundation before this change. Draft PR #266 remains
open and not mergeable; no shared integration or release was attempted.

## Defect, repair and evidence

The shared **title-local** equipment/vehicle turntable recorded a drag
after calling setPointerCapture, even if the browser silently rejected
capture or could not confirm it. The rejected press might never send
pointerup/cancel, rotating the model unexpectedly and preventing a new
gesture until another action cleared the drag. The new regression against
the **exact parent** failed at Lumen Pulse / silent capture: 3 draws vs 2.

The turntable now requires both capture APIs and positive confirmation
before creating the drag state. A throwing capture or confirmation releases
any potentially acquired capture best-effort. A rejected press cannot
rotate, move the camera or occupy the drag. Normal gestures, cancel, pose
buttons, both LODs, context-loss handling and opener/focus behavior remain
unchanged. If native capture is unavailable, drag does not activate; the
explicit rotate buttons and keyboard controls remain available.

- Reconstructed 115 exact feature text files plus the existing Three.js
  r170 asset (`6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`) from GitHub;
  verified all 116 Git blob hashes before editing. No new external assets.
- Node v24.24.0; entire title-scoped Node suite: parent **352/352**;
  new regression fails on the parent and passes on the candidate;
  candidate **353/353**, no skips or failures (26.34s test runtime).
- New regression exercises all 58 catalog models × five capture-failure
  modes = 290 cases (throwing acquisition, silent rejection, missing set
  API, missing confirmation API, throwing confirmation). No unintended
  draw/camera/pose change or retained capture; a fresh successful gesture
  turns normally and cancels independently, retaining the same canvas.
- Existing suite verifies all 58 models through 928 quality/pose camera
  projections (618,088 inspected vertices, min fill 0.604, peak 0.840001
  tolerance), all 594 craft/role/episode course contexts, actual CPU PBR
  geometry/LOD and disposal, inventory and cooldown, record guards, and
  synthetic GL-loss handling. This is not physical GPU or browser proof.
- Catalog remains 58 originals across 12 domains: 33 playable vehicle
  courses, 20 utilities, 2 standard issue, 3 concepts; all nine episodes
  and both roles. No new geometry, textures, dependencies, render contexts
  or frame loop. Runtime code grows 562 raw bytes / 191 gzip -n bytes.
- Syntax checks passed. Candidate blobs:
  `2b70f4effdf4f2efc1bd8dc4dcde9e6586faf017` (runtime),
  `c5bb959bf31e1d694d66494348029d9848f9d829` (test).
- Reproduce using the pinned Three module present at its built path:
  `node --test --test-concurrency=1 the-don-tests/*.test.mjs`.
- Real browser gate **not executed**: Playwright launcher called
  /usr/bin/chromium, but /usr/lib/chromium/chromium is missing (exit 127).
  Desktop/mobile-emulated real pointer events, WebGL/GPU readback,
  combined foundation campaign build, full release suite and hardware
  controller/phone checks remain outstanding.

## Map stability: read only, separate blocker

Latest visible main Cloudflare deployment run
[52604640837](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52604640837)
failed before deploy: `casino-floor/kc-3d.js: imports ./kc-on-the-beat.js,
which is not in the build`. Azure run
[52604640747](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52604640747)
failed its test step (7 failures, deployment skipped).

Read the three exact main source blobs:
- `axiom0-casino/floor/kc-3d.js` (`0a9a7073c0572e6a11e7886e40836d1ea34f988a`),
  line 17 imports createOnTheBeat from the new file.
- `axiom0-casino/floor/kc-on-the-beat.js`
  (`d45cf4b168b391a418d4ea79a73ffa85855e5cd3`), line 109 exports it.
- `deploy/build-casino.mjs` (`6f64689196fce3af7e49acde3384037bed045295`),
  line 86 copies the floorFiles allowlist.

Executed the allowlist declarations in an isolated Node vm against these
three exact blobs (no production build or deploy): 696 entries,
kc-3d.js included, kc-on-the-beat.js omitted, and all four of the latter's
direct static imports already listed. Confirms the packaging omission,
not a demonstrated live WebGL crash. Candidate repair for the responsible
map owner: review a single additive allowlist entry in a dedicated reserve
branch, reproduce full packaging/checkModules, and pass complete map gates.
No map code or build file was modified.

[Latest main monitor 52605029809](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52605029809)
reported 22/36 endpoints and 0/5 actual browser smoke checks: 403 on
Truth Ave, home, /health, /world/ws and /truth-ave/ws; Truth Ave redirect
15s timeout and 3D world walk 90s timeout. In contrast, separate read-only
GETs from this workspace returned HTTP 200 for the KC 3D HTML, kc-3d.js,
kc-on-the-beat.js (JavaScript MIME), Truth Ave HTML and /health (JSON).
Therefore live delivery and runner checks differ; no verified live map
boot, movement or WebGL recovery, and no speculative restoration.
Provider deployment inventory could not be obtained via GitHub connector.

All 6 feature workflow definitions and 25 current main definitions read.
Production push triggers do not match the-don-arsenal (main, azure-**,
voices, specific separate release branches only); THE DON gate targets
the-don-release. No queued or in-progress main deployment visible on the
final precommit check. Existing draft PR is reserve only. No map
activation/boundary changes, shared runtime changes, character/dialogue
changes, main/production writes, merging, dispatch, rollback or deployment.

Next priority: the isolated map packaging regression and real desktop/
mobile map gates belong to the map owner; coordinate the five shared title
entry-file conflicts with the realism worker before combined validation.
Do not treat these scoped scores as release approval.
