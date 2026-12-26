# The Reserve: 1,000 episodes held for special releases

Howard's direction, 2026-12-23: "Have the new games in reserve and ready so let's have 1000 episodes in equal measure spread across all games evenly and we will release them as special releases."

His choices (2026-12-23):
- **Games:** the nine story and mission games below, evenly.
- **Stories:** evergreen. Each episode is built on each city's real history, legends, landmarks and streets, so it stays good whenever it is released. No news hooks in reserve episodes.
- **Release:** a weekly drop.
- **Quality:** the same bar as the live episodes today: real map-checked streets, a full story, every line voiced, tests.

## How the reserve works

1. **Building** (nightly worker): each episode is written in its game's own format but saved under `reserve/<game>/`, never in the live game folders. `deploy/build-casino.mjs` does not copy `reserve/`, so nothing here reaches the site or a player's browser until it is released.
2. **Releasing** (weekly worker): every Friday evening the release worker takes the next episodes in the queue (2 or 3 per game, about 20 a week), moves them into the live game, wires them in, runs every test and pushes to main, which deploys. It records the drop in `reserve/RELEASES.md`.
3. **Order:** within a game, episodes release in the number order they were built. Each game's episodes get darker as the numbers go up, as the live series do.

## The nine games and their share

| # | Game | Live folder and format | Reserve folder | Target | Built | Released |
|---|---|---|---|---|---|---|
| 1 | Truth Ave (Kansas City) | `truth-ave-episodes/episode-NNN-*.js`, wired in `axiom0-casino/floor/prospect-core.js` | `reserve/truth-ave/` | 112 | 4 | 0 |
| 2 | Show Me the Dark (St. Louis) | `NIGHTS` in `axiom0-casino/floor/stl-nights.js` (one `Night` entry each) | `reserve/show-me-the-dark/` | 111 | 4 | 3 |
| 3 | Kansas City Werewolf (London, Dubai, Cape Town, Tokyo, Anchorage) | A new night for one city: nine stages and nine nightmares in the shape of a city in `werewolf-tour.js`. Rotate the five cities evenly. | `reserve/werewolf/` | 111 | 4 | 3 |
| 4 | Infinite Queen Trilogy | `LEVELS` in `axiom0-casino/floor/queen-core.js` | `reserve/infinite-queen/` | 111 | 4 | 3 |
| 5 | HEAVELL | Side chapters (Soul Ledger trials) in the shape of `CHAPTERS` in `heavell-core.js`. They never change the 36-chapter canon or its four endings. | `reserve/heavell/` | 111 | 4 | 3 |
| 6 | Black Salt | New nights of the drive, in the shape of `salt-core.js` | `reserve/black-salt/` | 111 | 3 | 2 |
| 7 | Badly Broken | New chapters in the shape of `CHAPTERS` in `badly-core.js` | `reserve/badly-broken/` | 111 | 3 | 2 |
| 8 | Ales Circle | New chapters in the shape of `CHAPTERS` in `ales-core.js` | `reserve/ales-circle/` | 111 | 3 | 2 |
| 9 | In the Margin | New expeditions in the shape of `in-the-margin/game/js/` | `reserve/in-the-margin/` | 111 | 3 | 2 |
| | **Total** | | | **1,000** | **32** | **20** |

Build evenly: always build next for the game with the lowest Built count (ties go to the lower row number). Update this table in the same commit as each episode.

## Tools for builders and the release worker

- `node --test reserve/test/` checks every reserve episode (one test file per game).
- Truth Ave starts at episode 11 (live has 1 to 10). Since December 24 there are also live-side files numbered 11 to 16 in `truth-ave-episodes/`, with different stories and ids. They aren't on the mission board yet. The files don't collide, but two different jobs would carry the same number: Howard decides which keep it before reserve 11 is released. Release one: `node reserve/truth-ave/wire.mjs 11 --write`. **Held from the weekly drop until Howard decides the numbers** (special release 1, 2026-12-25, skipped Truth Ave for this reason and gave its share to the others). Built so far: 11 the West Bottoms (rule: it turns on you in the middle), 12 Westport (rule: run hot), 13 Film Row in the Crossroads (rule: they come twice), 14 Signboard Hill, around Pershing and Grand (rule: wanted before the first stop, and the last stars never come off).
- Show Me the Dark starts at night 8, the last of season one (live has 1 to 7). Each night is a rules file and a look file. Release one: `node reserve/show-me-the-dark/wire.mjs 8 --write`. Release nights in order. Night 9 begins season two (the page counts seasons by itself, and `wire.mjs` adds each new name to the menu from 9 on). Built so far: 8 Park Avenue, 9 North Second Street to the Eads Bridge (rule: the Bends), 10 Macklind Avenue on the Hill (rule: Soft Ground, he can't stand still), 11 Olive Street in Midtown (rule: Low Air, keep his head under the smoke). Look at one in a throwaway copy: `node reserve/show-me-the-dark/play.mjs 11` (each night needs its own poses in there).
- Werewolf nights are `werewolf-<city>-night-NN.js`, built in the order London, Dubai, Cape Town, Tokyo, Anchorage, then round again. Built so far: London night 2, Dubai night 2 (Deira), Cape Town night 2 (the East City), Tokyo night 2 (Shinjuku). Next: Anchorage night 2. After writing one, run `node reserve/werewolf/ways.mjs <file>` to cut its streets from the map. Release one: `node reserve/werewolf/wire.mjs ldn 2 --write`. The first release teaches the engine `?city=ldn&night=2`; night 1 of every city stays as it is. A night can bring its own rule. London 2 has the Toll. Any other rule is a class exported as `Rule` whose `update(dt, {stage, wolf, quiet, speed})` returns one of its `EVENTS`, and the engine does what the event says (Dubai 2 has the Rope: be still. Cape Town 2 has the House Call: keep moving, or be the wolf. Tokyo 2 has the Quick Change: be the other one before the clappers stop). Try one in a throwaway copy: `node reserve/werewolf/play.mjs tyo 2`. The engine wants five straight main roads, so in a city whose streets run at a slant, look for the few that don't: that is why Cape Town 2 is on the east side. Street names use the map's English name where it has one. If a city's map is too thin, add a line to `maps/places.json` and run the map worker for that id, as Deira was.
- Infinite Queen starts at challenge 10 (live has 1 to 9). Each is a rules file and a look file. Release one: `node reserve/infinite-queen/wire.mjs 10 --write`. Release them in order. Words and sounds that only one challenge needs go in `MORE` in `wire.mjs`. Built so far: 10 Genessee Street, 11 The Paseo from 12th to 14th (rule: the Dark), 12 Oak Street from 16th to 18th (rule: the Line), 13 Highland Avenue from 18th to its end (rule: the Echo; rotten boards hold once). See one in a browser, in a throwaway copy: `node reserve/infinite-queen/play.mjs 13` (each challenge needs its own poses in there).
- HEAVELL side chapters are `heavell-side-NN.js` and `heavell-side-look-NN.js`, numbered from 1 with ids `s1`, `s2` and so on. Release one: `node reserve/heavell/wire.mjs 1 --write`. The first release adds `heavell-sides.js` and a Side chapters list on the menu, open after chapter 1. Never give a side chapter a wish. Release in order. Event names and the names of new speakers must be new: check `heavell.js` and the earlier side chapters. See one in a browser, in a throwaway copy: `node reserve/heavell/play.mjs 4` (each chapter needs its own poses in there). Built so far: 1 the Eighth Street tunnel (rule: the Line), 2 Gillham Road and Union Cemetery (rule: the Unmarked), 3 Woodswether Road and the steamboat *Arabia*'s field (rule: the River), 4 Vine Street and the workhouse castle (rule: the Chain).
- Black Salt nights are `salt-night-NN.js` (rules and words) and `salt-scene-NN.js` (the scenes), numbered from 1. Release one: `node reserve/black-salt/wire.mjs 1 --write`. The first release adds `salt-nights.js` and teaches the page `?night=1`. Each night has its own save and never writes the trilogy's. Release in order. Built so far: 1 South Broadway in Carondelet (rule: Pockets), 2 North 20th Street and the Grand Avenue water tower (rule: the Count), 3 Gravois Avenue and Bevo Mill (rule: the Breath). Play one in a throwaway copy: `node reserve/black-salt/play.mjs 3`.
- Badly Broken side jobs are `badly-job-NN.js` (rules and words) and `badly-scene-NN.js` (the scenes), numbered from 1. They are the jobs from before chapter one, "the time before that": the RV always survives, and Ray always says one more. Release one: `node reserve/badly-broken/wire.mjs 1 --write`. The first release adds `badly-jobs.js` and `badly-job-scenes.js` and teaches the page `?job=1`. Each job has its own save. Release in order. Built so far: 1 Westport Road (rule: the Wave), 2 West 12th Street and the viaduct (rule: the Hill), 3 Pershing Road past Union Station (rule: the Chain). Play one in a throwaway copy: `node reserve/badly-broken/play.mjs 3` (the steps in it are for job 3).
- Ales Circle tapes are `ales-tape-NN.js` and `ales-tape-scene-NN.js`, numbered from 1. They are the tapes Marcus mailed before the voice memo: one real city and one vehicle each, with one rule ordinary vehicles don't have, and Marcus is still missing at the end. Release one: `node reserve/ales-circle/wire.mjs 1 --write`. The first release adds `ales-tapes.js` and teaches the page `?tape=1`. Each tape has its own save. Elena's lines are recorded as SIMONE. Every tape opens in the same editing room, which is in `ales-tape-scene-01.js` and takes a later tape's words. Play one in a throwaway copy: `node reserve/ales-circle/play.mjs 2`. Release in order. Built so far: 1 California Street, San Francisco (rule: the Rope), 2 the High Street, Edinburgh (rule: the Blind), 3 under Rosenthaler Straße, Berlin (rule: the Quiet; play it with `node reserve/ales-circle/play-03.mjs`). The page promises no flashing lights: lit things going by fast must be one steady band, not separate windows.
- In the Margin side expeditions are `margin-exp-NN.js` (rules and words) and `margin-exp-scene-NN.js` (the scenes), numbered from 1, with `margin-side.js` (voice, choices, ending, save, Library cards) shared by all of them. They are pages from the back of the Ledger: a real street laid over one of the three open mountains at its real block lengths. They stamp no mountain and never open the ninth. Play one in a throwaway copy: `node reserve/in-the-margin/play.mjs 1`. Release one: `node reserve/in-the-margin/wire.mjs 1 --write`. The first release adds `expeditions.js` and a shelf under the mission board. The push then plays and deploys In the Margin through its own worker, not the casino build. Release in order. Each expedition adds its own steps to `PLAYS` in `play.mjs`. Built so far: 1 Prospect Avenue on Mt Prospect (rule: the Flame), 2 West 9th Street and the incline stair on Mt Independence (rule: the Bell), 3 Main Street on Mt Truth (rule: the Chain). Before choosing where a street goes on a mountain, check the line against the trees and rocks in `range-ecosystem.js` (`colliders`), not only the slope. An expedition's `take` is what its start button says.
- Released episodes stay in `reserve/<game>/` as well as in the live game: the reserve tests, voice lists and `wire.mjs` read them from here (for example, every Ales tape opens in the editing room in `ales-tape-scene-01.js`), and each game's reserve test checks its released episodes against the live files. Each game's menu labels its reserve episodes "Special release".
- Each `wire.mjs` edits the live files, copies the episode and its recordings into place, and stops with a message if the live file has changed shape. Run the build and every test afterwards.
- Voices: `node reserve/lines.mjs > plan.json && python3 reserve/voice.py plan.json <Kokoro models>` records new lines into `reserve/<game>/voice/`, about 1 MB a night.
- Voices in Azure (Howard, 2026-12-25): the repository can't hold 1,000 episodes of recordings, so they are moving to Azure. `azure/voices.sh` sets it up (Howard runs it once) and `.github/workflows/reserve-voices.yml` uploads them. **Until this line says the move is finished, keep recording and committing the MP3s as before:** the tests and every `wire.mjs` still read them from here. Still to do after the first upload: teach the tests and `wire.mjs` to work without the MP3s, and play released episodes from Azure.

## What counts as one episode

One playable unit in that game's own sense: a Truth Ave job, a St. Louis night, a werewolf night, a Queen level, a HEAVELL side chapter, a Black Salt night, a Badly Broken or Ales Circle chapter, an In the Margin expedition. Each one has:

- a title and number, and a darkness level that rises within the game
- a new real place or street for that city, not used by an earlier episode of the same game, checked against `axiom0-casino/floor/local-city-streets.js` or `maps/streets/` (real block lengths and cross streets; show the OpenStreetMap credit when `maps/streets/` is used)
- one new rule, threat or skill use, so it plays differently from the last
- every line written to be voiced, and at least two Soul Ledger or story choices where the game has them
- a true, sourced history or landmark fact where the game shows facts, with the source in the file header
- a test in that game's test file proving it loads, starts and can be finished

Werewolf nights need the engine to choose a night per city (for example `?night=2`). The first reserve werewolf episode adds that, behind a test, without changing night 1 of any city.

## Rules for every reserve episode

- Evergreen only: real history, landmarks, legends and streets. No current news.
- Never a real victim, resident or private person. Accuse no real official or company. Never state an invented fact as history.
- No names or passages from published books, films or songs.
- Play credits only: no real money, crypto payment or extraction mechanics (no engineered near-misses, no loss-disguised-as-win celebration, no chase prompts).
- Howard's mole on the right side of his face stays in any picture of him.
- Keep each game's established story, rules and canon.
