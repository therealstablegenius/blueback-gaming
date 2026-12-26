# She Devil: shopfronts, sidewalk furniture and trees

December 24, 2026 CST. Compared with main at `43b0de7b`, which already has the new daylight, sky and snow (#123). She Devil's own game files are the same on `aa1f5e8e`, merged in on December 25: same mission, spot, seed and inputs, normal play camera.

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

**Software renderer on a shared machine. It says which picture is more work; it is not a frame rate.** The two versions drew in turn, 12 draws each. Time is the median of each; "extra" is the median of the 12 pairs. "First version" is this kit as first posted (`c159cdd1`), timed the same way against the main of that hour on a busier machine. "CPU time" is a second method: processor time used by the browser's drawing process, which other jobs hardly disturb. Draw and triangle counts include shadow passes, which vary a little from frame to frame.

| View | Draws | Triangles | Time | Extra, first version | Extra, now | Extra, CPU time |
|---|---|---|---|---|---|---|
| Phone, day, on foot | 91 → 113 | 47,622 → 57,394 | 128 → 149 ms | +35% | **+17%** | +22% |
| Phone, day, car | 37 → 62 | 53,968 → 45,228 | 124 → 145 ms | +50% | **+17%** | +14% |
| Phone, day, motorcycle | 121 → 143 | 66,686 → 68,658 | 143 → 166 ms | +13% | **+15%** | +17% |
| Phone, day, truck | 115 → 129 | 57,798 → 55,880 | 168 → 184 ms | +11% | **+8%** | +7% |
| Phone, night, on foot | 81 → 99 | 36,112 → 43,644 | 119 → 146 ms | +35% | **+23%** | +23% |
| Phone, night, car | 27 → 47 | 43,795 → 34,381 | 120 → 144 ms | +57% | **+19%** | +16% |
| Phone, night, motorcycle | 89 → 108 | 54,115 → 55,377 | 141 → 163 ms | +26% | **+13%** | +16% |
| Phone, night, truck | 74 → 87 | 42,407 → 41,299 | 156 → 175 ms | +16% | **+11%** | +5% |
| Desktop, day, on foot | 76 → 102 | 113,044 → 150,472 | 385 → 605 ms | +63% | **+52%** | +65% |
| Desktop, day, car | 67 → 96 | 71,410 → 102,412 | 362 → 555 ms | +71% | **+56%** | +51% |
| Desktop, day, motorcycle | 144 → 171 | 81,762 → 126,868 | 382 → 552 ms | +69% | **+42%** | +51% |
| Desktop, day, truck | 137 → 162 | 72,862 → 104,610 | 369 → 528 ms | +40% | **+42%** | +43% |
| Desktop, night, on foot | 66 → 84 | 68,159 → 91,059 | 366 → 566 ms | +60% | **+57%** | +62% |
| Desktop, night, car | 56 → 76 | 53,886 → 68,586 | 351 → 509 ms | +61% | **+45%** | +50% |
| Desktop, night, motorcycle | 111 → 130 | 61,840 → 91,752 | 360 → 516 ms | +58% | **+45%** | +45% |
| Desktop, night, truck | 95 → 112 | 50,120 → 70,726 | 359 → 490 ms | +59% | **+37%** | +40% |

Phone CPU time was measured again on December 25 after merging main `aa1f5e8e` and agrees to within a few points. Day: on foot +20%, car +17%, motorcycle +14%, truck +9%. Night: on foot +21%, car +19%, motorcycle +13%, truck +12%.

Download: 650,270 bytes of maps on desktop or 132,266 on phones, plus 49 KB of code (about 17 KB compressed). All numbers: [results.json](results.json).

### What drove the phone cost

First version, phone, car, day, with parts switched off one at a time. Share of the frame's CPU time:

| Part | Share |
|---|---|
| Plain (far) fronts | 6% |
| Near fronts | 5% |
| Far trees | 4% |
| Props | 4% |
| Near trees | 2% |
| Sidewalk map | 1% |
| Cast shadows | 1% |
| Ground marks | 0% |
| **Whole kit** | **25%** |

These are single runs and good to a point or two. No one part stood out. Taking the normal maps away saved nothing, and neither did using plain fronts everywhere. The cost was lighting maths on every pixel, twig cards drawn over each other, and pieces outside the picture that were still sent to be drawn.

### What was cut

- **All screens:** pieces the camera cannot see are skipped. That covers the kit and the street's own sidewalks, walls and lamp posts. In 72 daytime views, some with the wheel hard over, the picture is identical with and without the skipping.
- **Phones, all missions:** simpler matte lighting on distant pieces and the sidewalk; distant trees are three crossed cards; distant pieces no longer receive shadows; simpler lamp globes beyond 60 m.
- **Phones, driving:** matte lighting for the whole kit, plain fronts from 28 m ahead instead of 42 m, and props out to 70 m.
- Near storefronts and props on foot keep their full shapes and maps.

## Checks

- 24 paired scripted runs, 6,240 steps, all six missions, both screen sizes, day and night: position, speed, hex, phase, gems, health and random-number count match main exactly. Drawing was skipped in these runs.
- Real keyboard and touch move and steer the player.
- All six missions start; no page or shader errors in the picture, control or scripted runs.
- Tests in `test-character-motion.mjs` cover placement, clear zones, random numbers and what the camera can see.
- After merging main `a6cb5a3a`: `npm test` 365, `test:release` 200, `test:azure` 5, `test:saas` 5 and `test-character-motion.mjs` 31, all pass.
- The live-games picture gate compares a June midday, so its two She Devil baselines show trees in leaf. Both were replaced with the gate's own new pictures after looking at them.

## The dark billboard

The first set of desktop pictures showed the board on the right lit before and black after. **The kit does not cause it.** That board is a video screen, in shared code the kit never touches. When playback starts, that code swaps the still poster for the video, and the board is black until the first video frame is copied to it. Sampled 70 times per version while clips played, main and the kit behave the same: black in the first sample, before any frame was copied, and following the clip in the other 69. The desktop day pair here was retaken after the first frame arrived. A player can see a short black moment on either version; that is for whoever owns the billboard code.

## Limits

- Desktop still takes 37 to 57% longer per frame in this renderer. It has not been measured on a real graphics card or phone.
- On phones, sun glints and fine relief are gone from the kit while driving, and distant trees are simpler if you look closely.
- Above the ground floor, every building is still the same brick block.
- Snow whitens awnings, ledges, tree pits and branches, but it is flat paint with no thickness.
- Fronts switch to a plain version 60 m ahead on desktop, 42 m on phones on foot and 28 m on phones when driving.
- From the opening camera, standing on the sidewalk, a tree in summer leaf hides one far billboard. Trees are kept back from the approach to every billboard in play.
- The gain is smaller on the narrow phone screen, and smallest in the truck.
- Bare trees look rather dense.
- In fights, props between the camera and the fighters are hidden.
- Nothing new can be bumped into; the player never reaches it.

Not tested: physical phones, real graphics cards, frame rate, Safari or Firefox. Summer leaves appear only in the two gate pictures.
