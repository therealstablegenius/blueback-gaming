# GENINE — 81 Chapters of Darkness

Original story by Howard Rice, developed for Blueback Gaming. This first playable adaptation is one shared road-horror engine with nine series of nine distinct story chapters, evidence objectives and 100 route assignments, not eighty-one independently authored 3D games.

## Run

Start at /genine (or /genine/index.html?chapter=1). Each new visit begins at the mature content warning. The preview link plays a 23-second cut of the actual opening with a simplified HUD. Continue starts the saved chapter or the requested deep link in motion. The first chapter opens at the auction on Prospect Avenue. The player can move the lead using left/right, A/D or the two touch arrows during the scene. The scene cuts straight to a moving Impala. Press S or use Drive now to skip the performance.

Use left/right or A/D to change lanes and hold Down or Space to brake. Escape or P pauses. Pause also opens access to alternate routes, chapter archive, the car viewer, scene replay and reduced effects. Choosing another route restarts the scene. There are 81 primary streets and 19 alternates. Completion, route and memory state are stored locally when available.

Sound starts off. Select Play with sound before continuing to hear all four recorded lines in the auction. Three AI voices perform the opening. Other scenes use device speech synthesis, with voice availability and timing dependent on the browser. Captions are always on. The game uses 12 original articulated character designs, 13 settings and 293 scripted cues. Animated gestures and speech movements are procedural. The WebGL fallback uses animated canvas characters. Camera drift, particles and the road distortions are reduced when the player selects Reduce visual effects. Character motion and driving remain.

Follow amber evidence markers and avoid the red figures. Recover two of three pieces of evidence to reach the testimony scene. One answer was collected during the current drive, the other was never on this road. Either answer progresses the story. Choose to keep the truth or release the grief. Each chapter has one omen and two distinct consequences. The last completed drive contributes the first recovered item, a possible false memory and a choice to the following chapter, including after a reload. This is fictional, local game state. All people, events and incidents in the game are fictional.

## Shared assets and maps

- Existing `/casino-floor/three.module.js` r170; PBR road / brick / sidewalk textures already shipped under `/casino-floor/kc3d/`.
- Existing shared `/casino-floor/motor-pool.js` and its I-70 vehicle shop dependencies for parked background automobiles.
- Kansas City source road centerlines from `axiom0-casino/floor/kc-centerlines.js`; St. Louis centerlines from `axiom0-casino/floor/local-city-streets.js` (US Census TIGER/Line 2025, public domain, and two St. Louis ways credited to © OpenStreetMap contributors under the [ODbL](https://www.openstreetmap.org/copyright)). `routes-data.js` is a selected extract of both sources at commit ff5d62153d535ad57cc99802b25d67c6933913dd.
- Route distance, centerline, source LINEARID, and GPS interpolation derive from those archived geographic vertices. Each of the 100 selectable routes is a continuous cropped segment of one actual named road. Exactly 50 source-named streets are used in each city; all original 30 retained, with no duplicated city-scoped road names. The 81 primary city assignments (38 KCMO / 43 STL) are preserved, with 12 additional KCMO routes and seven STL routes. Shorter source segments produce shorter challenges; this is a selection of street segments rather than a full municipal road network. The historical episodes are fictional evidence reconstructions on modern source maps, not verified 1965 maps.
- An original, stylized 1965 Impala SS hardtop is built in impala.js from body sections, custom materials, five-spoke rolling wheels and six rear lamps. View it from every side with the rotate control on WebGL devices. This is an artistic interpretation. The separately generated title illustration is not a game render or an official manufacturer asset. Buildings, lane widths, props, weather and supernatural events are stylized; the route is not a real-world navigation tool. No fabricated street connections or actual building/individual claims.
- WebGL unavailable: a simplified canvas road view without the 3D car viewer and the same controls, story, route labels, progress and GPS.

## Validation

Run the new suite from the repository root:

    npm run test:genine

The suite covers all 100 streets, exact map-source matches, 81 omens, 162 consequences, the four combinations of testimony and bargain on each route, save validation, the gated entry and retry, and additive routing. Rebuild the route extraction with `node tools/genine/build-routes.mjs` against the pinned source data. Browser checks use Chromium with desktop and phone-size viewports. Physical iPhone performance and speech availability require device testing.

## Dec 24 — live route review

Genine used the centerline coordinate in the HUD while the car moved between rendered lanes. The HUD now projects the same simulated lateral position as the renderer. Chouteau Avenue and North Jefferson Avenue used OSM centerlines while the HUD attributed every route to the Census. Active route and gallery credits now identify the source. The direct source-geometry reproduction showed a 6.4 m separation between opposite rendered lanes and zero WGS84 separation before the correction. The projection regression now measures 6.4 m between those coordinates. Disposable desktop and touch Chromium drives switched between all three lanes on Chouteau Avenue and North Jefferson Avenue. The six displayed fixes were within 0.984 m of the expected simulated lane after accounting for HUD rounding, and each drive showed the OSM credit.
