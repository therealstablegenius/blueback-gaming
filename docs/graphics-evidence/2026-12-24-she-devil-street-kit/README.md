# She Devil: shopfronts, sidewalk furniture and trees

December 24, 2026 CST. Compared with main at `37b6c86e`: same mission, spot, seed and inputs, normal play camera.

## The fault

Every building was the same brick block with windows down to the ground. A bare grass strip ran along it, and the sidewalk held only lamp posts.

## What changed

- **Five ground-floor fronts,** 9 or 12 m wide and 4.6 m tall: awning shop, shop with top lights and gooseneck lamps, shuttered shop, flats with a stoop, warehouse with roll-up doors. Shop windows show a room with depth behind the glass; some are lit at night. The West Bottoms stretches get more warehouses.
- **Five sidewalk props:** hydrant, parking meter, trash can, bench, street tree in a pit. Trees are bare from November to March and in leaf otherwise.
- **Scored sidewalk** paved to the walls in place of the grass strip.
- Shop light spills on the sidewalk at night, and there is a dark patch under each prop. The existing street lamps light everything new.

All shapes are original and built in the game; the maps come from `tools/photoreal/gen_kc_street_kit.py`. The signs are invented trades with no business names. Looks only: everything stands behind the curb, where the player cannot go. Spots near billboards, landmarks, people and the mission end sign are kept clear. If the maps fail to load, the kit stays hidden.

Code: `axiom0-casino/floor/she-devil-street-kit.js`, used only by She Devil.

## Pictures

| Picture | Shows |
|---|---|
| [desktop-day.jpg](desktop-day.jpg), [desktop-night.jpg](desktop-night.jpg) | On foot, curbside, car, motorcycle, truck, fight |
| [phone-day.jpg](phone-day.jpg), [phone-night.jpg](phone-night.jpg) | The same on a phone-sized screen |
| [desktop-snow.jpg](desktop-snow.jpg), [phone-snow.jpg](phone-snow.jpg) | Snow |
| [desktop-rain-fog.jpg](desktop-rain-fog.jpg) | Rain and fog |
| [desktop-landmarks-low-boat-plane.jpg](desktop-landmarks-low-boat-plane.jpg) | Landmarks, `?quality=low`, and the boat and plane, which do not change |
| [desktop-keyboard-after.jpg](desktop-keyboard-after.jpg), [phone-touch-after.jpg](phone-touch-after.jpg) | Real keyboard and touch, controls showing, after only |

## Cost

**Software renderer on a busy shared machine. It says which picture is more work; it is not a frame rate.** The two versions drew in turn, 12 draws each. Time is the median of each; the last column is the median of the 12 pairs, so it can differ from the ratio of the two medians.

| View | Draws | Triangles | Time | Extra |
|---|---|---|---|---|
| Desktop, day, on foot | 67 → 95 | 68,079 → 122,479 | 537 → 895 ms | +63% |
| Desktop, day, car | 56 → 85 | 57,444 → 113,504 | 494 → 799 ms | +71% |
| Desktop, day, motorcycle | 131 → 158 | 67,668 → 120,772 | 460 → 722 ms | +69% |
| Desktop, day, truck | 122 → 147 | 59,984 → 96,972 | 498 → 733 ms | +40% |
| Desktop, night, on foot | 68 → 96 | 68,183 → 122,583 | 602 → 1059 ms | +60% |
| Desktop, night, car | 57 → 86 | 57,744 → 113,804 | 531 → 877 ms | +61% |
| Desktop, night, motorcycle | 132 → 159 | 67,964 → 121,068 | 541 → 869 ms | +58% |
| Desktop, night, truck | 123 → 148 | 60,164 → 97,152 | 520 → 832 ms | +59% |
| Phone, day, on foot | 82 → 105 | 36,032 → 67,056 | 232 → 273 ms | +35% |
| Phone, day, car | 27 → 52 | 47,353 → 77,925 | 159 → 247 ms | +50% |
| Phone, day, motorcycle | 109 → 132 | 59,943 → 87,723 | 291 → 321 ms | +13% |
| Phone, day, truck | 101 → 118 | 52,271 → 69,119 | 239 → 279 ms | +11% |
| Phone, night, on foot | 83 → 106 | 36,136 → 67,160 | 230 → 319 ms | +35% |
| Phone, night, car | 28 → 53 | 47,653 → 78,225 | 157 → 270 ms | +57% |
| Phone, night, motorcycle | 110 → 133 | 60,239 → 88,019 | 221 → 297 ms | +26% |
| Phone, night, truck | 102 → 119 | 52,451 → 69,299 | 339 → 379 ms | +16% |

This is a real added cost: 17 to 29 more draws and 17,000 to 56,000 more triangles. Download: 650,270 bytes of maps on desktop or 132,266 on phones, plus 43.6 KB of code (about 15 KB compressed). All numbers: [results.json](results.json).

## Checks

- 24 paired scripted runs, 6,240 steps, all six missions, both screen sizes, day and night: position, speed, hex, phase, gems, health and random-number count match main exactly. Drawing was skipped in these runs.
- Real keyboard and touch move and steer the player.
- All six missions start; no page or shader errors in the picture, control or scripted runs.
- New tests in `test-character-motion.mjs` cover placement, clear zones and random numbers.

## Limits

- Time per frame rose most on desktop. It has not been measured on a real graphics card or phone.
- By day the shaded side of the street is still dark. That is the existing light.
- Above the ground floor, every building is still the same brick block.
- Snow does not settle on awnings, ledges or tree pits yet. The kit is ready for a snow amount from the street light code, which main does not supply.
- Fronts switch to a plain version 60 m ahead on desktop and 42 m on phones.
- The gain is smaller on the narrow phone screen, and smallest in the truck.
- Bare trees look rather dense.
- In fights, props between the camera and the fighters are hidden.
- Nothing new can be bumped into; the player never reaches it.

Not tested: physical phones, real graphics cards, frame rate, Safari or Firefox. Summer leaves were not photographed.
