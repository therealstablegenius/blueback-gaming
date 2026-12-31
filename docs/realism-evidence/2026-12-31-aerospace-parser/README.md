# Civilian aerospace — restore v6.20 module parsing (reserve only)

**December 31, 2026 Central.** Howard's map-expansion pause, Map Stability Stop and Release Freeze remain binding. This is a narrow restore-ready source prerequisite for existing flight simulations, not a new map, aircraft, geography, feature, license or deployment. Chosen because the current main source fails *before* any dependent flight module can execute.

## Exact defect

[Main 175f3af813c5e4e5353dbe2b97421af8528f63b5](https://github.com/therealstablegenius/blueback-gaming/commit/175f3af813c5e4e5353dbe2b97421af8528f63b5) has an invalid line 1: `** ` instead of `/* `. Existing source size is 25,232 UTF-8 bytes, SHA-1 Git blob `6f653f735c6f231c8d6808f289addef1bb39c35c`. The reserve source changes **only byte zero**, restoring the block comment; candidate blob `705a0a38cdd635634cdfce953c1d84111b387774`. All remaining bytes including v6.20 stall clamp/drag, gravity, physics equations, controls, telemetry, and existing public API are identically preserved. Do not roll back to older placeholder/duplicate-variable repairs #335, #372 or #677; these are distinct historical candidates. No geography, map geometry, city layer, runtime beyond this one syntax byte, accounts, settlement, audio, missions, saves, or production services changed.

Observed GitHub failures on exact main:
- [Worker run 52998771770](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52998771770): `casino-floor/aerospace-core.js: syntax error, or the file is cut off: Unexpected token (1:0)` in build/test/deploy, exit 1.
- [Azure run 52998771851](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52998771851): test failure `SyntaxError: Unexpected token '**'`; deployment job skipped.

## Evidence — local exact source fixtures

| Scoped evidence | Main broken bytes | Candidate | Previous v6.19 core with same current tests |
|---|---:|---:|---:|
| Node 24.24.0 syntax | fail at line 1 | pass | pass |
| New actual civilian adapter import/finite motion/determinism regression | 0/1 | 1/1 | not run |
| Existing 11 selected civilian kernel tests | module aborts before test bodies | 9 pass / 2 fail | 9 pass / 2 fail |
| Independent inherited civilian NPC suite | not run | 4/4 | not run |
| Chromium 158 desktop keyboard / emulated touch | 0/2 successful imports, rejected before controls | 2/2 actual input cases | not run |

All fixture Git blob IDs verified before edits; previous core blob `b7e2c9ac51f5437626a435b85f4fc4518f0dbef3` is exact immediate previous commit `8748b93d5248eb17123df8a45876e69d426ca57b`. The pinned Three.js 0.170 MIT byte-identical existing build-source module was retrieved only for local Estates regression, no new dependency or library import. See input-manifest.json. Candidate passes existing atmosphere, coordinate transforms, deterministic replay, subsystems, Estates/autoland, Sky Run, KC flight, ship manifest and wind/public API tests. The **same two physics tests fail before and after v6.20**: waypoint climb overshoot (distance 1946.2 in both); manual-force bound assertion (same expression in both). These remain independent release blockers; changing them would be beyond this confirmed parser repair. Two prior partially scoped passes (8/10) were superseded by 11 civilian tests after verifying the existing Three module.

The browser diagnostic is loopback-only, using the exact existing KC KernelTrack/DuctedCraft and Sky Run Paramotor source (no location, map layers, external requests or live services). One real Enter activation and one real emulated touchscreen tap advance both existing simulation classes 120 ticks each on a flat test fixture. Both profiles produce identical results: craft z 32.149771m, wing horizontal displacement approximately 23.23m, finite HUD telemetry and equal respective hashes 1848334233 and 2534351401. Baseline rejects the module in both profiles and disables the diagnostic button. Neither is a full playable environment, map boot or physical-device validation. No new geometry, PBR asset, light or visual scene to measure; image comparisons and GPU benchmarks do not apply to the syntax byte. No full game/campaign/CI, actual production map controls, WebGL context recovery or complete release gate tested.

## Read-only production and gate

GET /health, /kc-3d, /casino-floor/truthave.html, /the-don, and /casino-floor/aerospace-core.js returned 200. The live aerospace file was **v6.4**, distinct blob `057ac2138c8c656cc50e2c975dd70e3007c6ac0c`, and locally passed Node --check. Thus this is a main/build candidate defect, not evidence the currently served map is down; HTTP alone does not prove interactive boot. No production change or rollback performed. GitHub reports map-worker disabled_manually, no in-progress Actions runs at inspection. All 26 workflow triggers on exact main were read; main only Worker, main/azure-* Azure (deployment main-only), exact separate school/misfits/DON/voices branches; no production push trigger matches `reserve/aerospace-parser-20261231-1147`. Graphics-live PR workflow is validation-only. Unconditional test-full-casino placeholder and the two inherited physics failures prohibit release claims. Keep reserve; no deployment or merge.

## Repeat

From repo root with exact existing dependencies:
```sh
node --check axiom0-casino/floor/aerospace-core.js
node --test tests/aerospace-import/adapter-smoke.mjs test-npc-aerospace.mjs
node --test --test-name-pattern='1976|WGS-84|same flight|autopilot flies|subsystems:|floor ships|Sky Run|Kansas City in 3D|flight kernel exports|manual control|Blueback Estates' test-aerospace.mjs
git show 175f3af813c5e4e5353dbe2b97421af8528f63b5:axiom0-casino/floor/aerospace-core.js > /tmp/blueback-aerospace-baseline.js
python tests/aerospace-import/paired_browser.py --baseline /tmp/blueback-aerospace-baseline.js --chromium /path/to/chromium
```
Use the exact v6.19 core only in a disposable test copy to reproduce inherited failures. Baseline diagnostics and selected logs are recorded here. No actual scene images or unrelated assets imported. See coverage.md for rotation.
