# Night Shift on the River — Cinematic Edition
Blueback Gaming / Howard Rice Media · Misfits Theatre

## Build boundary
Reserve-only work, based on release commit 77140c04d073cb49ef272640117b9d268ce79520. The existing Night Shift URL opens the new isolated 3D edition; Classic preserves the original HTML Canvas game and original game.js/game.css unchanged. No root catalog, Worker routing, deploy scripts, live city map, other titles, or shared assets changed.

The game uses the existing Blueback vendor modules, three original skinned actor assets (recast for this story), original player coupe, 15 material maps, and read-only KCMO scene snapshot from `public/what-the-mind-cannot-3d`. Streets and footprints contribute surrounding scenery. Local mission geometry, searchlight, barriers, station interior and dramatic set dressing are invented and intentionally excluded from any live or geographic mapping system. The source snapshot remains the dependency; this is not a continuously synced open-world city.

## Play
* WASD / arrow keys: movement or vehicle throttle/steering
* Shift: sprint; C: crouch and reduce exposure; Space: jump
* E: interact with the current amber marker; F: fictional game combat; V: enter/exit parked vehicle
* Q/R or drag: orbit the camera on foot; Escape: pause/resume
* On touch devices a directional pad and actions appear during play.
* A chapter-only checkpoint uses a distinct localStorage key. No cross-game save or multiplayer state.
* Original 16-second ambient cue loops under gameplay; local device effects are gated by user interaction. Story captions always work, with optional user-triggered device speech. No professional voice cast recording, microphone, account, remote TTS, or live service dependency.

## Test gate
```
node --test tests/night-shift-preview/*.test.mjs
CHROMIUM=/path/to/chromium python tests/night-shift-preview/browser-smoke.py
```
The Python smoke requires Playwright and Chromium. It serves the static assets locally under the same strict content security policy as the existing route. The core tests exercise all nine chapters through movement, jump, collection, ordered driving gates, boss and ending state. Production build, full browser campaign, real-device performance, mix audition, and physical-device audio remain release gates. Do not merge or deploy production without them and explicit release authorization.
