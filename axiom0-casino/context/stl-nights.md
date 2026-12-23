# St. Louis: Eight Nights

Howard, 2026-12-23: "make a new mission every hour for St. Louis make each mission darker add skills from this mission and from Kansas City new episodes pull from stl news for stories use real streets push a new game every hour for 8 hours" and "Push to main branch deploy all new games to gaming". That is his go-ahead to push each night to `main` once it passes its tests. It covers these nights only.

`/stl-nights`, or `/stl-nights#night-N` for one night. Same page code as HEAVELL (`heavell.js`, picked by `data-saga="stl"`).

- `stl-nights.js`: story, words and layout for each night. Add an entry to `NIGHTS` and its name to `NAMES`.
- `stl-core.js`: rules (`Night extends Veil`). `stl-kit.js`: looks, one method per set name. New sets go in `SETS` with `own: true`.
- `deploy/stl-lines.mjs`: the words to record. `node deploy/stl-lines.mjs > /tmp/sl.json && python3 deploy/tour-voice.py /tmp/sl.json /tmp/kk stl-voice am_onyx`
- `test-stl-nights.mjs`: a player that finishes every night. `deploy/test-stl-visual.mjs`: pictures (`ONLY=n2,play`).

## Each night
Check St. Louis news first, choose one story, a real street from `local-city-streets.js` (US Census TIGER/Line 2025, `stl`), keep its real block lengths and cross streets, one new rule, darker than the night before, everything voiced, tests, pictures, merge `main`, push, check the live page, tell Howard with a picture and the link.

| Night | Skill it adds | Story |
|---|---|---|
| 1 Closing Time | sword, parry, climb; wax that moves when unseen | Railway Exchange Building, vacant since 2013, bought by the city, letters fallen off. N 6th St |
| 2 | the chain (grapple) | a bridge or rail-yard closure (Compton Bridge closed Dec 14 2026) |
| 3 | wall run, second jump | |
| 4 | shadow step, and a cold meter | Code Blue, the snow |
| 5 | Blood-Edge | |
| 6 | falling floors | demolitions |
| 7 | hiding, guns | |
| 8 | all of it, and a boss | |

## Limits
Places, weather, buildings and money from the news only. Never a real victim, resident or private person, and never the dead of the May 16 2025 tornado or where they died (Fountain Park, Centennial Christian Church). No real official or company is accused of anything. People in the story are invented. No names or passages from novels.

## News used
- Night 1: stlmag.com, firstalert4.com, fox2now.com and stlpr.org, December 2026: the city buying the Railway Exchange (615 Olive, 21 stories), vacant over a decade, its lettering falling away, once known for Christmas displays.
