# GENINE — 81 Chapters of Darkness

Original story by Howard Rice, developed for Blueback Gaming. This first playable adaptation is one shared road-horror engine with nine series of nine distinct story chapters, evidence objectives and route assignments, not eighty-one independently authored 3D games.

## Run

From the normal Blueback Gaming distribution, use /genine (or /genine/index.html?chapter=1). Keyboard: arrows or A/D change lanes, down/space brakes, Escape or P pauses; touch controls offer the same driving actions. Sound is opt-in and uses local browser speech synthesis and original non-musical cues. Captions and evidence remain visible without sound. Chapter archive is open for any chapter; completed chapters and current chapter are stored locally when browser storage is available.

Collect at least two of three amber evidence markers, avoid red apparitions, and make the end-of-chapter choice. All stories and incidents are fictional.

## Shared assets and maps

- Existing `/casino-floor/three.module.js` r170; PBR road / brick / sidewalk textures already shipped under `/casino-floor/kc3d/`.
- Existing shared `/casino-floor/motor-pool.js` and its I-70 vehicle shop dependencies for parked background automobiles.
- Kansas City source road centerlines from `axiom0-casino/floor/kc-centerlines.js`; St. Louis centerlines from `axiom0-casino/floor/local-city-streets.js` (both US Census TIGER/Line 2025, public domain). `routes-data.js` is a selected extract of both sources at commit ff5d62153d535ad57cc99802b25d67c6933913dd.
- Route distance, centerline, source LINEARID, and GPS interpolation derive from those archived geographic vertices. Each chapter is a continuous cropped segment of one actual named road. The historical episodes are fictional evidence reconstructions on modern source maps, not verified 1965 maps.
- The 1965 Impala is represented by an original procedural vintage-inspired stand-in (not a licensed or photogrammetric Impala scan). Buildings, lane widths, props, weather and supernatural events are stylized; the route is not a real-world navigation tool. No fabricated street connections or actual building/individual claims.
- WebGL unavailable: a simplified accessible canvas road view and the same controls, story, route labels, progress and GPS.

## Validation

Run the new suite from the repository root:

    npm run test:genine

A draft integration should be reviewed before merging or deploying. Original games are untouched except the additive gallery entry and shared routing registration. No existing game asset is changed.

Executed during initial assembly: seven node:test cases, including deterministic completion simulations of all 81 chapters, verification that the 30 road geometries are exact subsets of the two source map modules, route/GPS bounds, controls, save validation, and additive routing. Chromium 158 / software WebGL: desktop 1280×800 and mobile-sized 390×844 smoke tests verified all three basecolor textures loaded, selecting KCMO and STL chapters, touch or keyboard steering, pause/resume, and live GPS. No page errors observed. Not tested on a physical iPhone or production deployment; full-repository build/release suite remains a merge gate. Rebuild the route extraction with `node tools/genine/build-routes.mjs` against the pinned source data.
