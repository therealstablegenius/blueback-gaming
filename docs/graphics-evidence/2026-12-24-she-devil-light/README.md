# She Devil: streets lit by their own lamps at night

December 24, 2026 CST. Compared with main at `0e85a3a`: same mission, spot, seed and inputs, normal play camera.

## The fault

Every street lamp glowed, but only four of them gave light, and the game picked four that were mostly behind the player. The road, sidewalks and buildings ahead were black. Vehicles had no light on the road in front of them and no shadow under them at night.

## What changed

- **Every lamp lights the street,** however far ahead: road, sidewalks, lane paint and walls. No lights were added. The lamps stand every 28 m, so one stretch of lamplight is worked out once per mission into two tiny maps (64 × 48), and each surface looks up its own place.
- **Shadows from the lamps** for you and the people and vehicles nearest you, and a dark patch underneath. Phones follow two bodies, desktop four.
- **Headlights** on the road ahead of the car, pickup and motorcycle.
- **A soft glow** round each lamp head, one draw for the whole street.
- The four real lights now stay with the pair of lamps behind you and the pair ahead, and fade before they change over. They light people and vehicles.
- The night sky gives a little more fill, so people are less black.

Day, the boat and the plane get no lamplight. Code: `axiom0-casino/floor/she-devil-light.js`, used only by She Devil. No assets, no downloads beyond the code, three.js unchanged.

## Pictures

| Picture | Shows |
|---|---|
| [desktop-street-night.jpg](desktop-street-night.jpg) | On foot, car, motorcycle, pickup |
| [phone-night.jpg](phone-night.jpg) | The same on a phone-sized screen, and between two lamps |
| [desktop-between-lamps-and-fight-night.jpg](desktop-between-lamps-and-fight-night.jpg), [phone-fight-night.jpg](phone-fight-night.jpg) | Where the gain is small |
| [desktop-weather-night.jpg](desktop-weather-night.jpg) | Rain, snow, fog |
| [desktop-day.jpg](desktop-day.jpg), [phone-day.jpg](phone-day.jpg) | Day: no visible change |
| [desktop-boat-plane-night.jpg](desktop-boat-plane-night.jpg) | Boat and plane: almost no change |
| [desktop-low-quality-night-after.jpg](desktop-low-quality-night-after.jpg) | `?quality=low` on desktop, after only |
| [desktop-keyboard-night-after.jpg](desktop-keyboard-night-after.jpg), [phone-touch-controls-night-after.jpg](phone-touch-controls-night-after.jpg) | Real keyboard and touch, controls showing, after only. The fight was started by the test in the middle of a driving mission, so the parked car is in the way |

Windows, signs, rain and snow can differ a little between a pair: they do not follow the test clock.

## Cost

Middle of 12 draws **in a software renderer**. It says which picture is more work; it is not a frame rate.

| Night | Draws | Triangles | Time |
|---|---|---|---|
| Desktop, on foot | 85 → 86 | 32,198 → 32,302 | 302 → 338 ms |
| Desktop, car | 80 → 81 | 66,262 → 66,562 | 331 → 354 ms |
| Desktop, fight | 54 → 55 | 78,845 → 78,949 | 223 → 263 ms |
| Phone, on foot | 80 → 81 | 32,556 → 32,660 | 119 → 124 ms |
| Phone, car | 51 → 52 | 56,171 → 56,471 | 129 → 139 ms |
| Phone, motorcycle | 130 → 131 | 62,971 → 63,267 | 145 → 156 ms |
| Phone, fight | 45 → 46 | 44,780 → 44,884 | 103 → 113 ms |

Across all street scenes, night costs 4 to 10% more on the phone tier and 3 to 18% more on desktop (18% is the desktop fight). By day it measured 4 to 9% less, with the same draws and triangles. The first version worked out six lamps in every pixel and cost about 160% more; it was thrown away for the maps. One new 13 KB file and 1.4 KB more in `she-devil.js`: about 6 KB compressed.

All numbers: [results.json](results.json).

## Checks

- 19 paired scripted runs, 4,699 steps: position, speed, hex, gems, health and every random number match main exactly. No page or shader errors.
- Real keyboard and touch: drives, steers, steps in and lands punches. The radio box is on screen and covers no control.
- Changing between street, boat, plane and street missions, and reaching the ending: right lights each time, no errors.
- A new test in `test-character-motion.mjs`: nothing by day, the right lamps by night, no jump as you pass one, and the lamp spacing matches the game's.

## Limits

- Between two lamps the gain on the runner is small. His trousers are still dark on a dark road.
- In fights the change is small: a slightly brighter road and better shadows.
- Lamplight on the road has no shine, so a wet road at night looks dry.
- Shadows are soft upright shapes, not the real outline. They fall on road and sidewalk, not on walls, and buildings and lamp posts throw none.
- Lamplight ignores buildings, so it reaches a little way into the gaps between them.
- Other vehicles have no headlight spill.
- On a phone the radio box still covers part of the car, as it does on main.

Not tested: physical phones, real graphics cards, frame rate, Safari or Firefox.
