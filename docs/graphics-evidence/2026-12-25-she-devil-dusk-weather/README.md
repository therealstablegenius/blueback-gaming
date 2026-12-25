# She Devil: dusk and dawn, soft rain and snow, wet streets

December 25, 2026 CST. Compared with main including the shopfronts (#119, `6b6001eb`): same mission, spot, clock, seed and inputs, normal play camera.

## The faults

- **Dusk and dawn:** the lamps and windows came on only when it was fully night, all at once. Just after sunset the street was flat and dark.
- **Rain and snow:** square dots, and one close to the camera could be about 40 pixels wide.
- **Rain on the road:** a wet road looked dry.

## What changed

- **Dusk:** lamps, lit windows, shop rooms, door lights and lamp shadows fade in as the daylight goes: about half at sunset, full about 15 minutes later. Dawn is the reverse. The horizon warms on the sun's side of the sky. The sun's shadow fades out before the lamps are full.
- **Rain and snow:** rain is thin streaks, slanted by the wind and by how fast you move. Snow is soft round flakes, at most about 8 pixels across at 1280 x 720. Both catch the light of nearby lamps.
- **Wet road:** puddles in the low spots, some sky in them, and a long reflection under each lamp ahead.

Clear nights look as before. Code: `she-devil-light.js`, `she-devil-sky.js`, a few lines each in `she-devil.js`, `she-devil-men.js` and `she-devil-street-kit.js`. No shared file changed, so no other game is affected. No assets; three.js unchanged.

## Pictures

Before on the left, after on the right.

| | Desktop, 1280 x 720 | Phone, 390 x 844 |
|---|---|---|
| Dusk, 5:11 PM | [desktop-dusk.jpg](desktop-dusk.jpg) | [phone-dusk.jpg](phone-dusk.jpg) |
| Dawn, 7:22 AM | [desktop-dawn.jpg](desktop-dawn.jpg) | [phone-dawn.jpg](phone-dawn.jpg) |
| Night, rain | [desktop-night-rain.jpg](desktop-night-rain.jpg) | [phone-night-rain.jpg](phone-night-rain.jpg) |
| Night, snow | [desktop-night-snow.jpg](desktop-night-snow.jpg) | [phone-night-snow.jpg](phone-night-snow.jpg) |
| Day, snow | [desktop-day-snow.jpg](desktop-day-snow.jpg) | [phone-day-snow.jpg](phone-day-snow.jpg) |
| Night, clear: no change | [desktop-night-clear.jpg](desktop-night-clear.jpg) | [phone-night-clear.jpg](phone-night-clear.jpg) |

After only: [5:00 PM, 5:40 PM, cloudy dusk, dusk rain, night rain on foot, day rain](desktop-other.jpg). Real input with the text and controls showing, in night rain: keyboard [driving](desktop-keyboard-night-rain-hud.jpg) and [fighting](desktop-keyboard-night-rain-fight.jpg), touch [driving](phone-touch-night-rain-hud.jpg) and [fighting](phone-touch-night-rain-fight.jpg).

## Cost

Both versions open together, drawing in turn, 48 timed draws each, **in a software renderer on a shared machine**. The time is the lower quartile. It says which picture is more work; it is not a frame rate. A version timed against itself came out within 3%.

| Scene | Draws | Triangles | Time |
|---|---|---|---|
| Phone, dusk, car | 83 → 69 | 51,154 → 39,833 | 180 → 183 ms (+1%) |
| Phone, dawn, on foot | 110 → 97 | 47,244 → 34,488 | 165 → 168 ms (+2%) |
| Phone, before sunset, car | 83 → 83 | 51,154 → 51,154 | 184 → 186 ms (+1%) |
| Phone, night clear, car | 68 → 68 | 39,473 → 39,473 | 172 → 179 ms (+4%) |
| Phone, day snow, car | 84 → 84 | 51,154 → 53,354 | 193 → 205 ms (+6%) |
| Phone, night snow, car | 69 → 69 | 39,473 → 41,673 | 183 → 197 ms (+8%) |
| Phone, night rain, on foot | 97 → 97 | 34,128 → 35,558 | 153 → 169 ms (+11%) |
| Phone, night rain, car | 69 → 69 | 39,473 → 40,903 | 173 → 193 ms (+11%) |
| Desktop, dusk, car | 119 → 100 | 103,982 → 74,020 | 555 → 555 ms (0%) |
| Desktop, night clear, car | 99 → 99 | 73,660 → 73,660 | 531 → 537 ms (+1%) |
| Desktop, night snow, car | 100 → 100 | 73,660 → 78,860 | 545 → 584 ms (+7%) |
| Desktop, night rain, car | 100 → 100 | 73,660 → 77,040 | 514 → 571 ms (+11%) |

Phone rain is slightly over the 10% target. Seven earlier phone rain runs, on slightly different versions of the wet road, gave 8 to 14%.

Dusk and dawn draw fewer pieces than before because the sun's shadow map stops once the lamps take over. The old dots were also moved one by one on the processor every frame; the new ones are not. That saving is not in these times.

Download: about 3.5 KB more, compressed. No pictures or models.

## Checks

- 12 paired scripted runs on the merged code match main exactly, 181 steps each: position, speed, hex, gems, health and every random number. 22 more pairs matched before #119 was merged in, covering all six missions, a fight, a storm and `?quality=low`.
- No page or shader errors.
- Real keyboard and touch in night rain: drives, steers, steps in and lands punches.
- Looked at dusk from 4:40 to 5:40 PM and dawn from 7:20 to 7:45 AM in steps: no jump. A new test in `test-character-motion.mjs` checks that no light value jumps across dusk or dawn in seven kinds of weather.
- The rain and snow are now made the first time they are needed, not at startup. Made at startup they shifted the random numbers that pick building heights, which failed the live picture check. After that change, six more pairs match main exactly, and the pictures are the same apart from where single drops fall.
- The rain pictures and rain timings were taken again after the last changes to the wet road (a straight line showed across puddles where the road switched lamps, and phone rain cost too much). The other pictures and timings are from just before it; that code runs only on a wet road.

## Limits

- The game checks the clock every 20 seconds, so the fade moves in small steps rather than continuously.
- All windows fade together, not one by one.
- Wet roads mirror lamps and sky colour only: not buildings, shop windows, vehicles or headlights.
- Puddles are painted. They have no splashes or ripples and nothing disturbs them. Sidewalks only get a little darker on phones, with a faint shine on desktop.
- Phones mirror two pairs of lamps ahead, desktop three, so far reflections are weaker on phones.
- Rain falls through awnings and everything else.
- Buildings throw no sun shadow, snow has no thickness, and the night sky is still one flat blue.

Not tested: physical phones, real graphics cards, frame rate, Safari or Firefox.
