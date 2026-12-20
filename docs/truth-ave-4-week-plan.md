# Truth Ave — 4-week upgrade plan (scheduled agent)

Owner: Howard Rice. Started 2026-12-20. Scope: **Truth Ave only** (`axiom0-casino/floor/truth-ave*.js`, `truth-ave.html/.css`,
`kc-kit.js`, `kc-storefronts.js`, `game-input.js`, the Truth Ave relay in `src/`). Killa City, the casino, chess and the
hallway are out of scope except where a shared file must change, and then they must keep working.

A scheduled agent runs once a week. Each run reads this file, does the **first week whose status is not DONE**, tests,
deploys, and updates the status table at the bottom. When every week is DONE it does nothing but report.

## What already exists (don't rebuild it)

- Fixed-timestep physics in `truth-ave-core.js` (240 Hz accumulator), Howard as hunter, 9-task protocol, the Fold.
- Recoil, tracers, hit markers and FOV changes in `truth-ave.js` / `truth-ave-arsenal.js` / `truth-ave-armory.js`.
- Synthesized audio (`truth-ave-audio.js`, `truth-ave-v8.js`), car radio (`truth-ave-radio.js`).
- Controls: `game-input.js` (difficulty, remapping, gamepad, subtitles, touch).
- v2 photoreal kit: City Hall skyline, 7 KC storefronts, world-space brick/limestone/asphalt (`kc-kit.js`), URL
  switches `?kit=off`, `?kit-off=storefronts,skyline,pbr,fountain`, `?quality=low`. Full quality is on for every device.
- Vehicles: `truth-ave-vehicle.js`. Relay/multiplayer socket: `/truth-ave/ws`.

Audit what's there before each week and **upgrade** it; don't add a second system beside an existing one.

## Pinnacle additions (Howard, 2026-12-20 16:14) — folded into the weeks below
- **Fold crossroads:** finishing Tasks 1–8 opens a clean Truth Ave extraction with the run's AfroKoin. Entering the
  Fold for Task 9 locks the easy exits and starts a survival duel with Howard. Win → big multiplier + legendary status.
  Lose → the runner is "soul-bound" on the public ledger until another player breaks the chain or the runner pays
  redemption **in AfroKoin earned in play** (never real money, no timers or nag prompts pushing them to pay).
- **Active extraction holdout:** no passive countdown. Signal flares over Independence Ave and The Paseo alert nearby
  players and AI hunters that a high-value runner is escaping; the runner holds out at the beacon.
- **Engine core:** one clean extraction state machine module (`truth-ave-extraction.js`) that the physics, render,
  audio and HUD subscribe to. This is a new module with tests, **not** a rewrite of the working 240 Hz core.
- **Feel:** unlocked-refresh rendering with interpolation, directional hit-markers, chromatic aberration + FOV punch at
  high speed, acoustics that echo differently in alleys vs. open boulevards, vault off car hoods, shoot from vehicle
  windows, grapple onto moving cars (only if it stays stable; otherwise defer and say so).
- **Living KC:** golden hour / neon rain with wet-asphalt reflections / river fog per match; streetlights flicker when
  Howard enters a sector; headlights through volumetric mist; pirate-radio broadcasts and street speakers.
  **Music: only tracks Howard owns or has rights to (DJ Section8 / his records) — no other real KC tracks without a
  license.**
- **Social ledger:** in-game monument / leaderboard wall of top AfroKoin extractors, active soul-tether bounties and
  Fold escapees. Runner names only, never real names or emails.

## Week 1 — Core feel
- Procedural viewmodel: damped spring (F = −kx − cv) for sway, ADS transition and kickback; camera roll on strafe;
  FOV punch (e.g. 75°→82°) on heavy weapons and sprint, eased back.
- Client-side hit feedback on the same frame: tracer, muzzle-flash point light (pooled, respect the light budget),
  hit-marker tick + sound; headshot/kill variants.
- Web Audio gun layering: 60–120 Hz sine sub-drop + transient crack + distance-attenuated echo, per weapon class.
- Physics feel identical at 60 Hz and 240 Hz displays: render interpolates between fixed ticks (verify, don't rewrite
  the 240 Hz core if it already interpolates).
- Movement: momentum-preserving sprint → slide; speed-line overlay and wind-rush audio past a speed threshold.
  (Wall-run / grapple only if it fits Truth Ave's streets without breaking colliders — otherwise defer and say so.)
- Vehicle enter/exit: camera rig springs onto the vehicle with head-bob on suspension compression and tire slip.
- Pinnacle feel: directional hit-markers, chromatic aberration + FOV punch at high speed, alley-vs-boulevard echo,
  vault off car hoods, shoot from vehicle windows.

## Week 2 — AI Director & loop
- First: `truth-ave-extraction.js` state machine (Tasks 1–8 → clean extraction; Task 9 → Fold lock + Howard duel;
  win multiplier; soul-bound on loss) and the active flare holdout at extraction.
- Living KC: per-match weather/time mutators with wet reflections and river fog, streetlight flicker near Howard,
  headlights through mist.
- `truth-ave-director.js`: tracks AfroKoin carried, task progress (1–8 vs. 9 in the Fold), noise (shots, sprinting,
  sirens), time since last fight. Escalates patrols, spawns flankers, shifts the extraction beacon on high-reward runs,
  and gives quiet stretches after big fights (pacing, not just ramping).
- Howard telegraphs: distinct audio tell per phase, line-of-sight laser/shader telegraph before he strikes, escalating
  phase abilities once Task 9 starts. **Howard's mole on the right side of his face stays on every model and phase.**
- Seeded map mutators per run (seeded RNG, seed shown in the pause menu so a run can be replayed): time-of-day
  (golden hour / neon rain / dense fog), barricade placements, loot/armory cache spawns.
- Difficulty settings from `game-input.js` scale the Director.

## Week 3 — Netcode & economy
- Drop-in lobbies on `/truth-ave/ws`: deploy instantly into a bot-filled run; real players replace bots seamlessly.
- Server-side lag-compensated hit validation (rewind) for player-vs-player hits; client stays 0 ms perceived.
- AfroKoin, loadouts and leaderboards server-authoritative in the existing Durable Object SQLite ledger; reward drops
  provably fair (HMAC-SHA256 with a revealed seed), shown on a public verification page.
- Soul-bound ledger + rescue ("break the chain") + AfroKoin-only redemption; monument / leaderboard wall in the world.
- Stress test: simulated clients (Node) joining/leaving; report latency and bot-replacement behaviour.

## Week 4 — Distribution
- PWA: web manifest + service worker that caches Truth Ave for offline solo play; install prompt; must not cache the
  casino's API responses or break the existing CSP.
- Tauri (Windows + Mac) and Capacitor (iPhone + Android) wrappers of the same build, built by GitHub Actions
  (macOS/Windows/Ubuntu runners), uploaded as workflow artifacts. Unsigned builds only: **signing, notarization and
  store submission need Howard's Apple ($99/yr) and Google Play ($25) accounts — list exactly what he must provide;
  never claim store-readiness.**

## Rules every run must follow
- Read `axiom0-casino/AGENTS.md` and obey it: never weaken the settlement gate, the verdict contract or the Oriole's
  independence; Ezmerelda/Ollama never enter the settlement path; no extraction mechanics (near-misses, LDW
  celebrations, chase prompts); never fake an Ollama connection; never claim licensing/certification/real-money
  readiness; secrets via environment only. No paid randomized items — AfroKoin drops are earned in play only.
- Don't break anything. Truth Ave must start, run 180 physics ticks and finish a task as before.
- Tests: `npm test`, `npm run test:release`, `npm run test:saas`, `node --test test-truth-ave.mjs test-tables.mjs`,
  `cd axiom0-casino && npm test && node src/demo.js`. Report exact pass counts. (AXIOM0 #35 was already failing on
  2026-12-20; don't count it as yours, don't hide it.) Add tests for what you build.
- Browser check: build with `node deploy/build-casino.mjs`, serve with `CASINO_ASSETS_DIR=dist-casino node local.mjs`,
  run `deploy/smoke.mjs` (Playwright, `CHROME_PATH`), and screenshot what you changed.
- Commit as `-c user.name="Howard Rice" -c user.email="therealstablegenius@users.noreply.github.com"`. Never commit
  `package-lock.json`. Push to `main` only when every suite passes (auto-deploy is approved by Howard); then wait for
  the "Deploy casino" and "Monitor bluebackgaming.com" workflows and confirm both succeed. If they fail, fix or revert.
- If a week is too big for one run, ship the safe part, mark the week PARTIAL with what's left, and finish it next run.

## Status

| Week | Status | Date | Commit | Notes |
|---|---|---|---|---|
| 1 Core feel | TODO | | | |
| 2 Director & loop | TODO | | | |
| 3 Netcode & economy | TODO | | | |
| 4 Distribution | TODO | | | |
