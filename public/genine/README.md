# GENINE — 81 Chapters of Darkness

Original story by Howard Rice, developed for Blueback Gaming. This first playable adaptation is one shared road-horror engine with nine series of nine distinct story chapters, evidence objectives and 100 route assignments, not eighty-one independently authored 3D games.

## Run

From the normal Blueback Gaming distribution, use /genine (or /genine/index.html?chapter=1). Keyboard: arrows or A/D change lanes, down/space brakes, Escape or P pauses; touch controls offer the same driving actions. Sound is opt-in and uses local browser speech synthesis and original non-musical cues. Captions and evidence remain visible without sound. Chapter archive is open for any chapter or either city’s complete 50-street catalog. All 81 chapters have one distinct primary street; 19 of those chapters also have a distinct alternate street. Use the route selector on those chapters or open /genine/index.html?chapter=1&route=2. Chapter completion, street completion, and the current chapter/route are stored locally when browser storage is available.

Collect at least two of three amber evidence markers, avoid red apparitions, and make the end-of-chapter choice. All stories and incidents are fictional.

## Shared assets and maps

- Existing `/casino-floor/three.module.js` r170; PBR road / brick / sidewalk textures already shipped under `/casino-floor/kc3d/`.
- Existing shared `/casino-floor/motor-pool.js` and its I-70 vehicle shop dependencies for parked background automobiles.
- Kansas City source road centerlines from `axiom0-casino/floor/kc-centerlines.js`; St. Louis centerlines from `axiom0-casino/floor/local-city-streets.js` (both US Census TIGER/Line 2025, public domain). `routes-data.js` is a selected extract of both sources at commit ff5d62153d535ad57cc99802b25d67c6933913dd.
- Route distance, centerline, source LINEARID, and GPS interpolation derive from those archived geographic vertices. Each of the 100 selectable routes is a continuous cropped segment of one actual named road. Exactly 50 source-named streets are used in each city; all original 30 retained, with no duplicated city-scoped road names. The 81 primary city assignments (38 KCMO / 43 STL) are preserved, with 12 additional KCMO routes and seven STL routes. Shorter source segments produce shorter challenges; this is a selection of street segments rather than a full municipal road network. The historical episodes are fictional evidence reconstructions on modern source maps, not verified 1965 maps.
- The 1965 Impala is represented by an original procedural vintage-inspired stand-in (not a licensed or photogrammetric Impala scan). Buildings, lane widths, props, weather and supernatural events are stylized; the route is not a real-world navigation tool. No fabricated street connections or actual building/individual claims.
- WebGL unavailable: a simplified accessible canvas road view and the same controls, story, route labels, progress and GPS.

## Validation

Run the new suite from the repository root:

    npm run test:genine

A draft integration should be reviewed before merging or deploying. Original games are untouched except the additive gallery entry and shared routing registration. No existing game asset is changed.

Executed for the 100-street expansion: eight node:test cases, including deterministic completion simulations of all 100 routes, route/catalog reachability, verification that 100 road geometries exactly match the two existing map modules, route/GPS bounds, controls, legacy save compatibility and street-specific progress, and additive routing. Initial Chromium 158 / software WebGL desktop and mobile-sized smoke tests verified 3/3 basecolor textures loaded, selecting KCMO and STL chapters, steering and live GPS. No physical iPhone or production deployment test; full-repository build/release suite remains a merge gate. Rebuild the route extraction with `node tools/genine/build-routes.mjs` against the pinned source data.

Expansion Chromium smoke check passed: direct alternate link, switching to the primary route, both 50-street archives, selecting Rutger Street, pause/resume, GPS readout, mobile-sized alternate route selection and touch steering. Zero JavaScript page errors.
