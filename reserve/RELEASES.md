# Reserve releases

Weekly special drops from the reserve (see `PLAN.md`). The release worker adds one section per drop: the date, the episodes released per game with their titles and links, the commit, and the test results.

## Special release 1: 2026-12-25

Twenty episodes across eight games. Each one is labelled "Special release" in its game's menu.

**Show Me the Dark** (https://bluebackgaming.com/stl-nights)
- Night 8, Paid in Full: Park Avenue, to Lafayette Park (https://bluebackgaming.com/stl-nights, last night of season one)
- Night 9, Come Up Slow: North Second Street, to the Eads Bridge (season two, night 1)
- Night 10, Soft Ground: Macklind Avenue, on the Hill (season two, night 2)

**Kansas City Werewolf** (https://bluebackgaming.com/werewolf)
- London night 2, The Bell With Your Name on It: https://bluebackgaming.com/casino-floor/truth-ave.html?city=ldn&night=2
- Dubai night 2, One Breath (Deira): https://bluebackgaming.com/casino-floor/truth-ave.html?city=dxb&night=2
- Cape Town night 2, House Call (the East City): https://bluebackgaming.com/casino-floor/truth-ave.html?city=cpt&night=2

**Infinite Queen** (https://bluebackgaming.com/infinite-queen, open after challenge 9)
- Challenge 10, The Last Drive: Genessee Street, the West Bottoms
- Challenge 11, Porch Light: The Paseo, Twelfth to Fourteenth
- Challenge 12, Please Hold: Oak Street, Sixteenth to Eighteenth

**HEAVELL** (https://bluebackgaming.com/heavell, Side chapters list, open after chapter 1)
- Side chapter 1, Two Bells: the old Eighth Street tunnel
- Side chapter 2, Row Nine: Union Cemetery
- Side chapter 3, Everybody Got Off: Woodswether Road, and a cornfield

**Black Salt**
- Night 1, Empty Pocket: South Broadway, Carondelet (https://bluebackgaming.com/casino-floor/black-salt.html?night=1)
- Night 2, Head Count: North 20th Street, Hyde Park and College Hill (https://bluebackgaming.com/casino-floor/black-salt.html?night=2)

**Badly Broken**
- Job 1, Green Wave: Westport Road (https://bluebackgaming.com/casino-floor/badly-broken.html?job=1)
- Job 2, Dead Weight: West 12th Street and the viaduct (https://bluebackgaming.com/casino-floor/badly-broken.html?job=2)

**Ales Circle**
- Tape 1, The Rope: California Street, San Francisco (https://bluebackgaming.com/casino-floor/ales-circle.html?tape=1)
- Tape 2, The Chair: the High Street, Edinburgh (https://bluebackgaming.com/casino-floor/ales-circle.html?tape=2)

**In the Margin** (https://inthemargin.bluebackgaming.com/, Side Expeditions shelf under the mission board)
- Expedition 1, The Lamplighter's Round: Prospect Avenue on Mt Prospect
- Expedition 2, The Stair at Ninth Street: West 9th Street and the incline stair on Mt Independence

**Held this week**
- Truth Ave (episodes 11 to 14): live already has different jobs numbered 11 to 16, and PLAN.md says Howard decides which keep the numbers before reserve 11 is released. Its share went to the other games.
- No headline. River Run, the main held game, is spread over four branches (the game, two graphics rounds, the captains) and none is marked as the finished one to release; other branches are fixes or marked hold, WIP, study or audit.

**Fixes made to release**
- Ales Circle tape 3's voice list named one recording the live game already has; it is dropped from the list (tape 3's words are unchanged).
- The Infinite Queen reserve test that checks a challenge's event names are new now only runs while that challenge is unreleased.

**Commit and tests**
- Release commit: d2cf333c, merged with main in 1f5db49f.
- `npm run build:casino` built; `npm test` 398 of 398 (412 of 412 after merging main); `npm run test:release` 209 of 209; `npm run test:saas` 5 of 5; `node --test reserve/test/` 164 of 164.
- In the Margin: its rules tests pass, and `in-the-margin/tests/play.mjs` passed all 19 checks (three mountains climbed, phone layout, no errors). Expeditions 1 and 2 played start to finish with `reserve/in-the-margin/play.mjs`.
- Play scripts: werewolf London, Dubai and Cape Town night 2 open, draw their streets and play their rules; Ales Circle tape 2 plays to its end. The other play scripts only carry poses for each game's newest built episode, so they were run there with this week's episodes installed alongside: Show Me the Dark night 11, Infinite Queen 13, HEAVELL side 4, Black Salt night 3, Badly Broken job 3 and Ales Circle tape 3 all play to the end.
- Headless Chrome (SwiftShader WebGL) on the built site: started Show Me the Dark night 8, Infinite Queen 10, HEAVELL side chapter 1, Black Salt night 1, Badly Broken job 1, Ales Circle tape 1 and Werewolf Dubai night 2, and looked at the pictures. Only errors were the local server's missing /api routes and outside hosts this test machine can't reach.
- Not tested: real phones, real graphics cards, real speakers.
