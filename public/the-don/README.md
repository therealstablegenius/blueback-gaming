# THE DON: Warrior in the Garden — development candidate
An original fictional nine-episode Blueback Gaming action campaign. All military activity and dialogue are invented. Actual geography is restricted to an offline regional atlas; playable arenas are fictional. No real-world target coordinates, location tracking, online account, payment or ledger changes.

## Implemented
* Nine scenarios with rescue, escort, timed defense, evidence collection and final machine boss mechanics. Both play-as-Don and play-alongside-Don modes, a persistent local campaign save, protective field, companion support, map and fictional dialogue.
* An original stylized procedural character and environment rendering using Blueback's locally bundled Three.js r170 and shared optional game-input settings/controller module. Character geometry is an early art prototype, not photorealistic and not a scan.
* Actual Natural Earth 1:50m cartography cropped to the wide regional extent: 39 country polygons, 31 river features, 15 lake features. Source: https://github.com/nvkelso/natural-earth-vector (public-domain terms https://www.naturalearthdata.com/about/terms-of-use/). Boundaries are generalized and do not constitute political claims. NASA Worldview is linked for regional satellite reference, not packaged high-resolution imagery.
* Nine original chapter narration scripts and historical notes; recorded audio is not included in this checkpoint. Narration manifest is an explicit install list. No synthesized replacement or background music was added.

## Run inside Blueback
The existing `deploy/build-casino.mjs` copies public/ and ships `/casino-floor/three.module.js` and `game-input.js`. After an authorized full build, visit `/the-don/index.html`. This branch has not been merged to main or deployed. Do not add a lobby door until the browser regression gate passes.

## Test
`node --test the-don-tests/core.test.mjs` — four test groups cover nine distinct episodes, both roles, movement, shield, companion, all completion modes, failure, and local save validation.
Browser test not executed successfully: Chromium executable is missing in the selected workspace. Desktop/mobile visual layout, frame timing, actual controller hardware, gameplay playthrough and recorded narration validation remain release requirements. Do not present these as passed.

## Credits and boundaries
Original Howard Rice Media / Blueback Gaming story and implementation. See campaign.js for factual biographical source links and separately labeled fictional dialogue. The titular public figure is not represented as actually having served in this fictional conflict. Enemies are machines in imaginary arenas. Existing games, backend and payment systems remain untouched.
