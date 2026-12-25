# The queue (Howard, 2026-12-23: "Put everything in Que")

One at a time, top to bottom. Finish, test, push and check each one live before starting the next. Mark it done here with the commit.

1. DONE Dec 23: exact live KC weather, what it leaves on the ground, and local news that sets the day's job (`src/kc-today.ts`, `floor/kc-ground.js`, `floor/kc-today.js`; look with `?wx=snow`, `?ground=ice`)
2. REMOVED Dec 25 (Howard: "Remove Mandingo wave from games just keep the standalone player"): Mandingo Wave Radio is only at `/mandingo-wave-radio`. Don't put it back on game pages. `floor/sexchun8.js` stays because that page reads its schedule and lineup from it
3. DONE Dec 23: vehicles that look real in every game: true sizes, original shapes, no real makes (`floor/motor-pool.js`: `solo()` for one, `Pool` for traffic; sizes held by `test-motor-pool.mjs`, pictures by `deploy/test-motor-pool-visual.mjs`)
4. DONE Dec 23: Show Me the Dark, Night 4: Code Blue
5. DONE Dec 23: Night 5: Water Main
5b. **Every game narrated, with feeling** (Howard, Dec 23: "all the written parts shoulld be spoken with ferver", "all games get the smae treatment every game should be narrated with feeling emotion and ferver"). Everything a player reads gets a recorded voice: story, signs, goals, choices, warnings, endings. Recorded with `fire` in `deploy/tour-voice.py` (the pitch climbs and falls further, strong words lean). The rule for anything new, too. Never his cloned voice. Order:
   - [x] Show Me the Dark, nights 1 to 5 (`stl-nights.js`, `SHOUTS`, `heavell.js`)
   - [x] HEAVELL, Infinite Queen, Badly Broken: recorded again with fire; HEAVELL also speaks its goals, signs, choices and ledger
   - [x] Every other game: the narrator (`floor/narrator.js`, on every page by `addNarrator`) reads any line on the screen that has a recording, and gives the recorded voice to a game that asks the browser to talk. Lines come from the games' own source (`deploy/narrate-lines.mjs`), the **Voice worker** on GitHub records new or changed ones nightly, or push to the branch `voices` to record before going live
   - [ ] Lines built from numbers or names as you play (Truth radio, diesel turns, patrons Underground) still use the browser's voice or stay text; the bullet train's 1,865 questions still use the browser's voice
6. DONE Dec 23: Night 6: Condemned
7. DONE Dec 23: Night 7: Nobody's Home
8. Night 8: Paid in Full
9. Dec 24 to 28, overnight: Show Me the Dark, seasons 2 to 6, eight a night (`stl-nights.md`)
10. From Dec 29, overnight, eight a day (`series-200.md`), in this order: In the Margin mountains 4 to 8; HEAVELL chapters 4 to 9; Infinite Queen episodes II and III; then the rest, until every game has 200

Waiting on Howard, so not in the line: Azure setup, voice chat, prices and payment for homes and ad space, draft pull requests 65 and 67 (merge only one).
