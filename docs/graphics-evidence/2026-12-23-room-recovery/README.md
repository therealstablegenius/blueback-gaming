# Blueback graphics and game feel · December 23, 2026 · Central time

**Live entry recovered on an independent release. This graphics candidate is isolated.** The stability work [restored MachineCore and added file-type fallback](https://github.com/therealstablegenius/blueback-gaming/commit/3aa04a3b933480d57d0905934da4b0e914200faf). At 16:13 all [eight previously failing asset checks](public-types.txt) passed. At 16:16 the public manifest reported [46b1ba3](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51450733494). The [production monitor](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51450870641/job/158991813197) passed 35/35 checks and **5/5 browser journeys** by 16:17. Do not merge the duplicate 0542b8f static headers or the superseded 7b98f5c and bf71d64 client branches.

| Public smoke | Observed on the release monitor | Limit |
|---|---|---|
| Truth Ave | 84 physics ticks, 2,798 buildings and 11,663 walls | Asset counts cannot prove georeferenced accuracy or performance |
| Killa City | First solo wave with three hostiles | Later waves and online play U |
| Blackjack | Guest seated with Ezmerelda identified as AI | No wager or full hand evaluated in this audit |
| Hallway | 16 doors | All destinations and return trips U |
| Walk | 933 draw calls on the monitor | No frame-rate inference |

[Independent public launch trace](public-launches.jsonl) used separate 1280 × 720 Chromium contexts, reduced motion, software rendering, GET requests only, no credentials. The harness blocked writes, sockets, external assets, media and optional API calls. It crossed a deployment so its elapsed times cannot be a single-build benchmark. It saw the lobby, [Solitaire rules](solitaire.jpg), Blackjack entry, [16 hallway doors](hallway.jpg), walk renderer initialization and arena wave 1. Truth start timed out in this constrained run. Two Estates timeouts targeted a hidden Continue button. Using #es-deeds button instead verified four visible-choice elements on a fresh visit. No acquisition attempted. The full production monitor is independent of this restricted harness.

### Sync and release gate · 16:25 CST

This branch is based on [6e25fc9](https://github.com/therealstablegenius/blueback-gaming/commit/6e25fc990fe2e9931993be849fe412f62f6c5eae), also observed in [production](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51452161681) at 16:25. The [eight live type checks](public-types-1625.txt) passed. The last completed 5/5 browser report above belongs to 46b1ba3. See the [separate monitor for the newer build](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51452379484). The full build, tests, [17 local asset checks and six visible selector checks](local-launches.txt) passed on the synced candidate. The targeted interaction runs used 46b1ba3 with the same client modifications before the final sync. The intervening main changes were to the monitor, HyperEngine source, lobby HTML and an In the Margin redirect. They did not change the tested rider and room scripts. No new static override is included. The new delivery test is reusable with either build.

Hold the candidate for verification of the radio alongside the table controls in real use, client reconnects in multi-player sessions and a clean post-incident release window. Recheck the exact head and preserve concurrent work. Do not treat these local results as live deployment evidence.

### Evidence before the independent recovery

Initial local candidates used [5d6081a](https://github.com/therealstablegenius/blueback-gaming/commit/5d6081aba2c0b563822f2852836383e18d547bd5). [Portfolio and rotation](../../industry-benchmark-coverage.md) · [separate delivery candidate and HTTP records](https://github.com/therealstablegenius/blueback-gaming/blob/0542b8f04eca11812a5e136f51823c17130045fb/docs/browser-asset-delivery-2026-12-23.md) · [availability incident](https://github.com/therealstablegenius/blueback-gaming/issues/84).

At 15:45 the API reported a daily storage quota. The [15:50 check](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51446316486/job/158976270958) passed all 35 HTTP requests, yet all five browser journeys started downloads. Score R=0 for those attempted live launches alone. At 16:07 the demo health endpoint responded but the served build was 7c337f40f235 and HTML and JS were still labelled application/octet-stream. The served estate-world.js bytes matched the tested original. No other asset parity is inferred.

A sync at 16:08 found a placeholder in src/machine.ts at 94c1244. The later [7716675](https://github.com/therealstablegenius/blueback-gaming/commit/771667567c64bdef88a5c2eed0d47ba71d94c8c0) still contained 102 bytes of placeholder prose, failed syntax parsing and had a [failed deployment workflow](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51449824494). That blocker was resolved on main before the synchronized client tests below. This branch never edits server logic.

## Scorecards

[Rubric](../../graphics-quality-baseline.md) in order of materials, geometry, lighting, anatomy and motion, camera, input, UI, pacing and scalability, regression safety. Zero means unusable, 1 prototype, 2 coherent stylization, 3 production-quality for the specific task and 4 demonstrated leadership in a matched comparison. U means insufficient evidence and is excluded from scoring. Scores are engineering judgments for the tested slice. A successful automated check is not a player study.

| Local slice | Baseline | Candidate | Evidence and next deficit |
|---|---|---|---|
| Estates, flat riding | 2/2/1/1/1/2/2/U/2 | 2/2/1/1/2/2/3/U/2 | Visible horse and seated rider, separate touch actions and clear HUD. Simplified hands and anatomy, bright flat ground, weak physical contact and lighting remain. The optional player rig reported ready on desktop only. |
| Silver Solitaire, lost connection | U/U/U/U/U/2/1/U/1 | U/U/U/U/U/2/2/U/2 | Accessible rules, retry and recovery from lost acknowledgement. Board art, full match and long-session performance need separate testing. |
| Oracle / 3D walk | U/U/U/U/U/U/U/U/U | U/U/U/U/U/U/U/U/2 | Local hub hello, leave and rejoin. Real two-player interaction U. |
| Truth Ave | U/U/U/U/U/U/U/U/U | U/U/U/U/U/U/U/U/2 | Same admission checks using its own route. Characters, real streets and episode play U. |

### Estates · Quarter Horse

| Controlled view | Original | Candidate |
|---|---|---|
| Touch, mounted | [Before](before-mobile-mount.jpg) | [After](after-mobile-mount.jpg) |
| Touch, riding | [Before](before-mobile-hud.jpg) | [After](after-mobile-hud.jpg) |
| Desktop, mounted | [Before](before-desktop-mount.jpg) | [After](after-desktop-mount.jpg) |
| Desktop, riding | [Before](before-desktop-hud.jpg) | [After](after-desktop-hud.jpg) |

The 900 × 520 km fallback plane could draw over the rider on a portrait screen. Subdividing the same flat backdrop into 16 × 16 cells keeps its material, UV mapping, extent and single draw. The terrain-enabled path stays unchanged. Five intersecting desktop HUD pairs fell to zero in this pose. When the new radio arrived, a new collision appeared on [desktop](radio-overlap-desktop.jpg) and [phone](radio-overlap-phone.jpg). The final test includes the default radio position and finds zero intersections on both profiles. The screen inside the station can be blank because external video is blocked in these tests. Manually repositioned radio layouts and other devices remain U. The old screenshots predate radio injection. The quantitative occlusion measurement switches only the geometry within one unchanged scene. Gallop uses the existing speed input. Touch controls measured 116 × 46 CSS pixels, above the [44 × 44 enhanced size reference](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html). This is one criterion. Full accessibility, assistive technology and motion comfort remain U.

**Method.** Linux, AMD EPYC 9V74 reported by host, Node 24.24.0, Playwright Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software rendering. Desktop 960 × 540 and touch emulation 390 × 844, DPR 1, reduced motion. Test-only local estate and fixed Kansas City game start, no physical location, online imagery or ownership change. Move while mounted, freeze the pose and project a point 1.5 m above the horse origin. Compare a 24 × 24 region with the same scene rendered with only the distant plane hidden. Count pixels with summed absolute RGB differences over 24. Alternate old and new geometry with one warmup per variant and five measured pairs. See [raw results](riding.jsonl).

| Profile | Changed pixels per sample, before → after | Draws | Triangles | Median blocking render and readPixels, ms (range) | Candidate scene counters |
|---|---|---|---|---|---|
| Touch | 576 → 0 in all five | 101 → 101 | 13,054 → 13,564 | 109.0 (99.4–262.3) → 107.8 (101.0–139.8) | 1,131 geometries, 19 textures |
| Desktop | 0 → 0 in all five | 133 → 133 | 39,895 → 40,405 | 201.0 (170.3–229.8) → 198.8 (157.4–234.9) | 1,274 geometries, 46 textures |

Single navigation to the instrumented Estates object took 5,345 ms touch and 3,532 ms desktop locally. This does not time first playable input. The counters are object counts. Blocking readback, shared CPU scheduling and a small sample prevent claims of higher throughput, memory savings or stable 60 FPS.

[Exploratory sweep](grid-sweep.json) keys give plane elevation in metres and yaw index in 45° steps. Columns give 1, 4, 8, 16, 32 and 64 subdivisions per side. At −0.6 m, contamination occurred in 4/8, 1/8 and then 0/8 views respectively. At −420 m all were clear. The 16-cell choice adds 510 triangles and leaves some margin beyond the first passing grid. Survey accuracy, live terrain, other cameras and real phone GPUs remain U.

### Silver Solitaire · practice and recovery

**First touch after the radio update.** In a 390 × 844 test using the new radio, touchend reached Stock 24, the video expanded and the generated click hit the station. No stock action arrived. [Event trace](touch-events.txt). The candidate puts the station after the table in document flow and adds a keyboard-accessible Radio shortcut to the machine bar. The station's player, switch, volume and audio behavior are unchanged. Its saved placement now affects horizontal alignment in rooms. The action test requires exactly one initial move, an unobstructed radio panel below play and a working shortcut. The following error screenshots isolate the earlier connection change before radio integration.

| Failure injected locally | Desktop 1280 × 800 | Touch 390 × 844 |
|---|---|---|
| HTML error | [Before](1280-before.jpg) · [After](1280-after.jpg) | [Before](390-before.jpg) · [After](390-after.jpg) |
| Daily limit | [Before](limit-1280-before.jpg) · [After](limit-1280-after.jpg) | [Before](limit-390-before.jpg) · [After](limit-390-after.jpg) |

[Request trace](session-requests.txt) shows three startup calls, including a guest POST, dropping to one read on failed session lookup. The new message offers rules and uses server Date and Retry-After when present. The illustrated local time is a fixture, never a production recovery prediction. Practice, invitation and solo paths were exercised. No real receipt, transfer or wager was generated. Confirm receipt visibility, demo labels and audio end to end in a controlled practice session.

Simulated 60 s of failing room-list reads at 3.9 s each fell from 48 attempts and four concurrent requests to five attempts with a peak of one. At 15 s each, 48 and twelve became three and one. Healthy active and waiting tables still polled 48 times. An 8,089 s retry interval held automatic attempts to one in that minute. Those are client simulations, not live traffic, database usage or server capacity. Hidden, finished and closed tables stopped background reads. A locally applied stock move whose reply was lost was retried with the same key and remained applied only once on reload.

### Industry comparison · documentation and observed features only

| Game and released reference | Outperforming | Comparable scope | Below reference | Unverified |
|---|---|---|---|---|
| Estates vs [Star Stable Online](https://www.starstable.com/game/about), desktop and mobile | None established | Both expose [contextual mounted touch actions](https://help.starstable.com/hc/en-us/articles/5860250322450-How-do-I-perform-a-special-gait-or-move-on-mobile). Gallop does not provide the same special moves. | Estates Continue uses a device-local save. The reference documents [shared account and servers](https://help.starstable.com/hc/en-us/articles/360016643099-Can-PC-Mac-players-and-mobile-players-play-together). | Relative animation, camera, art, input latency, actual cross-play and all timing. |
| Silver Solitaire vs [Solitaired multiplayer](https://solitaired.com/solitaire-multiplayer) and [Klondike](https://solitaired.com/klondike-solitaire), browser | None established | Klondike racing and draw-one play exist. Blueback requires 52 foundation cards. The reference race prioritizes empty stock and revealed cards. | Reference offers hints and a separate draw-three option. The tested race lacks that breadth. Preserve its rules. | Match balance, network quality, latency and relative performance. |

No peer executable was timed on the same hardware. For both games, real input-to-display delay, frame-time percentiles, memory bytes, long-run stability, physical desktop/phone controls, listening quality, live save reliability, public network behavior and simultaneous multiplayer remain U. Controls and onboarding checks above cover sampled states only. No GPS collection. For a visual follow-up, use [Filament material, light and camera guidance](https://google.github.io/filament/main/filament.html) to assess tack roughness, skin and coat response, controlled exposure and ground contact under fixed day and night lighting. No HDR, global illumination, new model or photorealism claim. Work uses original code and existing Blueback assets only. Captures are from local tests.

## Reproduction

Use the original 5d6081a floor assets for the before run. Set CHROMIUM_EXECUTABLE_PATH if needed. Run individually, using an isolated output directory. The browser test selects the Quarter Horse at /casino-floor/estates.html?at=kc&flat&noimagery&sky=day&wx=clear with touch=1 on mobile. Check W and Shift, touch drag, Gallop pressed state and cancellation, blur, then E or tap to dismount.

```sh
npm ci
npm run build:casino
npm run verify:saas
node deploy/test-browser-assets.mjs --browser
node deploy/test-browser-assets.mjs --live
node --test deploy/test-room-polling.mjs
node deploy/test-room-recovery.mjs
node deploy/test-hub-reconnect.mjs
export BASELINE_ASSET_DIR="$(mktemp -d)"
export EVIDENCE_DIR="$(mktemp -d)"
git archive 5d6081a:axiom0-casino/floor | tar -x -C "$BASELINE_ASSET_DIR"
for PROFILE in desktop mobile
do
  export PROFILE
  RIDING_CONTROLS=1 node deploy/test-estates-equine-visual.mjs
done
```

[Regression output](regressions.txt). Build and verification passed on the isolated revision with 257 root, 22 mock payment adapter, 51 nested, demo, 152 release and 5 SaaS checks. Additional passes included four deterministic polling tests, three room profiles (1280 × 720, 390 × 844, 320 × 844), two hub profiles and two horse profiles. Room fixtures cover offline, malformed and quota-limited responses. The local hub tests use ephemeral SQLite and wait for admission before sending a profile. No automatic gameplay replay. No production change, account, purchase or backend edits.
