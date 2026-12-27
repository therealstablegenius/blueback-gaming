# THE DON — finite utility HUD and input verification (reserve)

Checkpoint: 2026-12-27. Feature parent `7c94e405b741891d2afbe03caffd362b103acdcb`. This is a review-only improvement under Howard's release freeze, not a release candidate or deployment.

## Player-facing change

Campaign equipment briefing and HUD now consistently distinguish finite charges per attempt from a cooldown between uses. The HUD reports the actual stock (`2/2 charges left`), the remaining cooldown, and `Depleted this attempt` when exhausted; no wording promises a refill. Caretaker and Storybox guidance and blocked-action messages use the same terminology. The Glyph Key's active puzzle remains usable during its separate next-start delay (`24s until next start`); after expiry the remaining delay is labeled cooldown; the final live sequence continues even with no spare charges. Retrying an attempt restores the existing inventory normally. No charge count, cooldown length, gameplay constraint, role, chapter, scoring, map, model, asset, or character rules changed.

Field Grid browser coverage previously timed out in a mixed keyboard/synthetic-controller case. Its isolated baseline retry passed. The strengthened regression now uses real keyboard input, emulated touchscreen taps, or the standard-layout synthetic gamepad B (shield) and X (utility) inputs consistently. It observes each shield meter decrement, permits actual controller polling frames for press/release instead of fixed-duration delays, and checks the finite charge/cooldown HUD, blocked early uses, shield restoration, no duplicate use, frozen pause state and saved selection after reload. The fixture does not inject inventory or simulation state.

## Test results

- Read the repository's `main` at `127a5cdd6cfeaf7d7ebcdef55ea1b9885a11e1a9`, `the-don-production` at `aecbccbda24260a2f3296b598fa829b47f1b0773`, and `the-don-arsenal` at the pinned parent above. Downloaded the scoped game JS/HTML/CSS/map and tests from the pinned ref; 92 unchanged source/test files matched Git blob identities. Shared game-input hash `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`, Three.js 0.170.0 fixture hash `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` (same as previous reserve evidence). No third-party model imports or new dependencies.
- Node 24.24.0: parent **214/214**, candidate **215/215** with `node --test the-don-tests/*.test.mjs`. New Glyph HUD regression covers all 18 chapter/role contexts, live puzzle vs cooldown, exhaustion, rejected extra use, and a fresh attempt. Negative control using original runtime fails on the old ambiguous stock display. Existing regression verifies all 58 preview entries, two quality tiers and eight view angles (928 combinations, measured normalized fill 0.604–0.840) and 594 craft/role/chapter combinations. Runtime text changes add just 81 bytes total; no new geometry, draw loop, assets, GPU allocation or network fetch. No measured FPS gain or hardware-rendering claim.
- Actual local Chromium 158 software-WebGL: **3/3** isolated Field Grid browser cases, episode 1. Each used the existing original 348/132-triangle detail/reduced preview; spent the in-game field reserve through 70, 40 and 10 points; rejected premature uses; restored the existing simulated shield; consumed exactly one charge, showed finite stock and cooldown, froze on pause, and retained the selected slot after reload. No uncaught page errors or HTTP errors on the three completed cases.

| Input | Role / viewport | Shield before / after | Result |
|---|---|---|---|
| Keyboard | Don / 1366 × 768 | 10.3 / 65.9 | Pass |
| Touch emulation | Ally / 390 × 844 | 10.6 / 66.7 | Pass |
| Synthetic standard controller | Ally / 1366 × 768 | 10.6 / 66.8 | Pass |

Reproduction: serve the scoped built fixture on loopback, set `THE_DON_BASE_URL` and `CHROMIUM_EXECUTABLE`, then run `python the-don-tests/arsenal_field_grid_browser.py`. `THE_DON_GRID_CASE=keyboard`, `touch` or `gamepad` selects one isolated case. Actual shield gain is tested precisely under Node; browser values include natural simulated regeneration between frames.

## Release and coordination

All 58 original inspectable catalog entries remain: 33 playable vehicle operations, 18 playable utilities, 2 standard-issue items, 5 inspection-only concepts in 12 domains. No new art is claimed. Main contains older shared arsenal/vehicle assets and newer aerospace work. Production has independently advanced character and narration; before this checkpoint the reserve was 104 commits ahead and 34 behind production (common base `1eb618f910fb102f66a0f7b66dd0f7a9237a9ce1`). A separately reviewed combined reserve integration is still needed; no character/facial/dialogue/narration files touched.

The six feature-branch and 23 main workflow definitions were read. No GitHub Actions production deployment push trigger matches `the-don-arsenal`; the prior head had zero push-triggered runs. Existing draft PR #266 targets `the-don-production` and remains review-only. Production deployment integrations outside the visible GitHub workflows were not independently verified. No main/production push, merge, manual workflow, production Worker upload, or live publication was performed. Physical mobile/gamepad, actual device-GPU performance, complete nine-episode browser campaign, integrated production narration/character and full shared-site/release gates remain unexecuted. Next: reconcile the two reserve streams under the existing gate, test physical/low-end device performance, and inspect remaining prototype-only gear for distinct fictional support roles without duplicating the catalog.
