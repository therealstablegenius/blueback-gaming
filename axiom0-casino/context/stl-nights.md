# Show Me the Dark (St. Louis, eight nights)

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
| 1 No Refunds | sword, parry, climb; wax that moves when unseen | Railway Exchange Building, vacant since 2013, bought by the city, letters fallen off. N 6th St |
| 2 Bridge Out | the chain (grapple); trains that hit everybody | Compton Avenue Bridge closed Dec 14 2026 for about three years. S Compton Ave from Market, over I-64 and Spruce (map `stl-midtown-compton`) |
| 3 Not Our Monkeys | second jump, wall run; a picture of him that repeats what he did | the January 2026 search for vervet monkeys near O'Fallon Park, called off among fake AI pictures. Carter Ave roofs, Peck to N Grand to Obear (map `stl-hyde-park`) |
| 4 Code Blue | shadow step through ice; a cold meter; orange fires warm, blue ones lie | Code Blue at Level 4 on Dec 23 2026. Cherokee St, S Jefferson to Ohio (map `stl-cherokee-street`), then a made-up beer cellar |
| 5 Water Main | Blood-Edge for the roots; a flood on a clock, so be up on something | North Broadway from Brooklyn to Howard Street (map `stl-old-north`), then inside the main |
| 6 Condemned | falling boards; wrecking balls to time | Virginia Ave, Haven to Loughborough, Carondelet (map `stl-carondelet`), then a made-up house |
| 7 Nobody's Home | hiding (porch roofs, C beside a car, closets), a pistol that everything hears | drones that nobody launched over Osage St, Louisiana to S Compton, Dutchtown (map `stl-dutchtown`), then a made-up house and a coat with nobody in it |
| 8 Paid in Full | all of it, and a boss | |

## Limits
Places, weather, buildings and money from the news only. Never a real victim, resident or private person, and never the dead of the May 16 2025 tornado or where they died (Fountain Park, Centennial Christian Church). No real official or company is accused of anything. People in the story are invented. No names or passages from novels.

## News used
- Night 1: stlmag.com, firstalert4.com, fox2now.com and stlpr.org, December 2026: the city buying the Railway Exchange (615 Olive, 21 stories), vacant over a decade, its lettering falling away, once known for Christmas displays.

- Night 2: stlouis-mo.gov (Dec 2026): the bridge closed, about three years, active rail lines beneath, 1911 footings reused in 1965. How far the demolition has got in the game is made up.

- Night 3: AP, First Alert 4, CBS, St. Louis Public Radio, January 2026: one credible sighting of one monkey, a flood of fake images, search ended Jan 13. The roofs, the boathouse inside and the billboard are made up.

- Night 4: stlouis-mo.gov, First Alert 4, Fox 2, December 2026: Code Blue runs Dec 1 to Mar 1, four levels, Level 4 for Dec 23 to 24, 2-1-1 for a bed. "Level 5", the shops and the cellar are made up. No real shelter is named, and nobody without a home is a monster in it. The menu gives 2-1-1.

- Night 5: St. Louis Public Radio, KSDK, June 2026: a 20-inch main about a hundred years old let go at North Broadway and Biddle, the street caved in, the hole was thirty feet deep. The second break, Howard Street's hole and the pipe are made up. Howard Street is its real name.

- Night 6: First Alert 4, August 2026: the land bank used pandemic relief money to take down about 500 abandoned properties in 18 months, and it has to be spent by the end of 2026. The street, away from the tornado's path, is real; the houses, the cranes and everybody on them are made up.

- Night 7: stlmag.com (Nov 23 2026), St. Louis Public Radio, November 2026: since Nov 4 police drones can go to a call ahead of an officer. The lights in the game say outright they aren't those; nobody launched them. The 911 calls, the houses and everybody on the street are made up.

**Everything written is spoken, with fire** (Howard, Dec 23). `LINES` holds story, blurb, goals, notes on walls, every choice, every ledger line, morning. `SHOUTS` are the warnings; they talk over everything. Each name in `CAST` has a `fire`: 1 is plain, 1.6 is preaching.

## Hooks found for later nights (checked 2026-12-23)
- Compton Avenue Bridge shut Dec 14 2026 for about three years, over live Union Pacific, Terminal Railroad and MetroLink tracks; built 1911 (stlouis-mo.gov, slu.edu, stlpr.org).
- The city searched for escaped monkeys that some people thought were AI; a year of water main breaks (stlpr.org news quiz, Dec 23 2026).
- Data center campuses across the region (stlmag.com, Dec 23 2026).
- Night 1 live as `21182bd`. Just after a push the page can say 404 for a few seconds; look again.

Names: Howard approved the series name, Night 1 and the seven working titles on 2026-12-23. The address stays `/stl-nights`. "Code Blue" is the city's cold-weather alert.

## Every day (Howard, 2026-12-23: "Release 8 episodes every day")
- From Dec 24 2026, one season a day, eight nights, one an hour. Season 1 is Dec 23. Ids keep counting: season 2 is nights 9 to 16. One run makes one night.
- First run of a season: check the news, choose eight stories and streets, add the eight names to `NAMES` and a table for the season here. Inside a season each night is darker than the last; a new season starts over quieter.
- If the night before isn't on `main`, make that one instead. If all eight of today's are live, stop. If a run can't make a good one, push nothing and say why.
- Don't repeat a street, a story, or a rule from the season before. Every night needs one new rule or one new place to look at, not only new words. When the news is thin, say so rather than inventing a fact.
- Real streets come from `local-city-streets.js` (`stl`, downtown and the near north and south sides, Census lines) or from `maps/streets/<id>.json` (everywhere else, OpenStreetMap lines).
- **The map worker** (Howard, 2026-12-23: "add a worker to update maps expansion should include earth") adds eight places every night at 10:41 PM Central: the rest of St. Louis, then Kansas City, then cities on every continent, then a city in every country, and on without end. `maps/README.md` lists what is mapped, `maps/places.json` what is coming. A season may only use a place that is already mapped. To need one sooner: `gh api -X POST repos/therealstablegenius/blueback-gaming/actions/workflows/map-worker.yml/dispatches -f ref=main -f 'inputs[only]=<id>'`, wait, pull.
- Any night that uses a `maps/` file must show "© OpenStreetMap contributors", linked to openstreetmap.org/copyright, on the game's menu, and say so in this file. Copy into `stl-nights.js` only the street it uses.
- Seasons stay in St. Louis while it has streets nobody has walked yet. After that they travel, and a season elsewhere uses that city's own news under the same limits.
- Room: Night 1's recordings are 1.8 MB in about 32 files. Eight a day is about 14 MB and 260 files a day. Record at 48 kbps (`kbps: 48` in `CAST`) from season 2. Cloudflare Workers allows 20,000 files on the free plan; the build had 2,395 on Dec 23. Tell Howard at 15,000 files or 1 GB of repository, before it breaks.
- Voice models for a fresh machine: `pip install --break-system-packages kokoro-onnx soundfile`, then `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases on GitHub. Needs ffmpeg.
