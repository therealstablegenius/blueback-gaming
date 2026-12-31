# The Gay Area — Kansas City story build

Original story by Howard Steven Rice Sr. · Misfits Theater Company / Blueback Theater

Run `node --test tests/the-gay-area.mjs` under Node 24 after installing dependencies. Build with `npm run build:casino`. Open `/casino-floor/the-gay-area.html` on the preview server. No changes to lobby links, existing saves or shared city modules.

## Play

Follow the gold ring or explore. Use WASD or arrows, Shift to sprint, Space to guard or brake, F to enter or leave, E to interact and P for the phone. Touch controls support simultaneous movement and steering. The phone cycles the shared garage, recalls the vehicle, toggles speech and skips the ward capture vignette. The blue markers hold three optional keepsakes. Checkpoints and choices stay in browser storage. Clearing browser data clears progress.

The nine chapters use the existing book. Dialogue is captioned with optional device speech. The scripted separation in chapter three remains part of the story. Captures preserve progress and offer help or a boundary choice. There is no reward for harming a bystander. After the hearing, free roam remains available.

## Map and verification

LiveCity streams the flat version of the KC 3D street and building tiles through /api/kc/tile, with KCLife street signs, traffic, people, shops and billboards. The garage and character rigs come from KC 3D and Truth Ave. Street sources are Census TIGER, building sources FEMA / ORNL USA Structures (CC BY 4.0), address source DOT NAD. Story locations and encounters are fictional. Markers indicate a bearing, not turn-by-turn routes.

When the initial tile cannot load, compact mode uses packaged KC TIGER roads with fictional building scenery. Outlying scenes are restaged inside that footprint. Each map has independent checkpoints. The ward, swim basin and cave are separate simplified sets. Pursuits, escorts, investigation and flight are arcade prototypes. Several story actions are handled through a marker and dialogue. Transitions between chapters reposition Jordan.

Local Chromium checks covered foot movement, entering a vehicle, driving and phone-sized rendering. An instrumented test simulated arrivals at 32 objectives, capture recovery, testimony and the ending. Both compact mode and HTTP fixtures from the packaged roads were exercised. The local harness lacked the optional campaign pack. Pending checks include production tiles, route-by-route traversal, full deployment build, physical mobile performance and audible narration.
