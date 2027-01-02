# She Devil eases its resolution on slow devices; billboards never go black

Built December 25, 2026 and finished December 31, 2026 CST. Compared with main at `175f3af8`: same mission, spot, clock, seed and inputs, normal play camera.

## The faults

- **She Devil:** the storefronts, wet roads and dusk made each frame more work, and nothing helped a device that could not keep up.
- **Video billboards (every game that shows them):** the still picture was swapped for the film before any frame had been copied, so the board went [black](board-before-black.png). It could happen again when one clip followed another. One clip, `howard-final-cut-01.mp4`, also opens on a black frame.

## What changed

- **She Devil:** when frames stay slower than about 28 a second, the drawing resolution steps down: 100%, 88%, 77%, then 75% at the lowest. It climbs back when there is room. If fewer pixels hardly help, full resolution returns and it stops for that visit. `?quality=high`, `?quality=ultra` and the same stored choices are never eased.
- **What ships:** only the frame-time governor from `engine/axiom` (6 KB) and a small wrapper, `bb-pace.js` (3 KB). The full `axiom.webgl.js` is about 150 KB, too much for this one job.
- **Billboards:** the picture stays up until a real frame is there. Between clips, or if one stalls, the last good frame stays. If every clip fails, the picture comes back. Each clip's opening frame is skipped. Which clips play, their order and their picture are unchanged.

## Pictures

Before on the left; after, at the lowest step, on the right. Text and controls showing, driven with real keyboard (desktop) and touch (phone).

| | Desktop, 1280 x 720 | Phone, 390 x 844 |
|---|---|---|
| Day | [desktop-slow-day.jpg](desktop-slow-day.jpg) | [phone-slow-day.jpg](phone-slow-day.jpg) |
| Night, rain | [desktop-slow-night-rain.jpg](desktop-slow-night-rain.jpg) | [phone-slow-night-rain.jpg](phone-slow-night-rain.jpg) |
| Night, snow | [desktop-slow-night-snow.jpg](desktop-slow-night-snow.jpg) | [phone-slow-night-snow.jpg](phone-slow-night-snow.jpg) |
| Fight | [desktop-slow-fight.jpg](desktop-slow-fight.jpg) | [phone-slow-fight.jpg](phone-slow-fight.jpg) |

At the lowest step edges and far detail are softer. Text and buttons are the same.

## Cost

One draw at full and at the lowest resolution, in turn, lower quartile of 12, **in a software renderer on a shared machine**. It shows how much work is saved; it is not a frame rate, and a graphics card may save more or less.

| Scene | Full | Lowest step |
|---|---|---|
| Desktop, day | 872 ms | 532 ms (39% less) |
| Desktop, night rain | 530 ms | 358 ms (32% less) |
| Phone, day | 306 ms | 198 ms (35% less) |
| Phone, night rain | 303 ms | 192 ms (37% less) |

Download: 9 KB more before compression. No pictures or models.

## Checks

- `deploy/test-she-devil-pace-visual.mjs`: 16 cases, old page and new page fed the same frame times. In all 16, position, speed, hex, gems, health and the number of random draws match main, and every text and button box is the same size and place. Fast devices, high quality chosen by address or stored, and a device where fewer pixels do not help all end with the same game picture as main, pixel for pixel. A slow card screen does not count as slowness. Raw results: [she-devil-results.json](she-devil-results.json).
- `test-character-motion.mjs`: made-up devices from 30 to 120 frames a second, hitches, tab switches, slow mission starts, and 18 slow devices played for 30 minutes each. None pumps up and down.
- `deploy/test-campaign-film-visual.mjs`: a real board with normal, slow, black-opening, failing, unanswered, cut-short and out-of-sight clips, and a browser without per-frame video callbacks. The old board drew 1 to 5 black frames in six of the first eight cases. The new one drew none. Without per-frame callbacks the first version still drew two, so that path now waits a quarter of a second into each clip; four runs since then drew none. Raw results: [billboard-results.json](billboard-results.json).
- `test-campaign.mjs`: the same faults with a made-up clip. These tests fail on the old code.
- Live picture gate: 0.000% different for all ten pictures (I-70, Killa City, Ozark Deep, She Devil and the engine scene, desktop and phone).

## Limits

- Slow devices were simulated by feeding in frame times. No real slow phone was used, so the 28-a-second line and the 75% floor are untuned.
- A device running between about 28 and 60 frames a second is left alone.
- Frames longer than half a second are ignored, so a device that slow is never eased.
- It cannot help when the processor is the slow part.
- The billboard clips were tested as WebM copies, because the test browser cannot play H.264. The shipped MP4 files were not played.
- The black-frame check used one board on its own page. The games share that file; 21 game pages were opened and all their boards showed (`deploy/test-campaign-visual.mjs`), but without a playable film. Kansas City 3D itself was not opened.

Not tested: physical phones, real graphics cards, frame rate, Safari or Firefox.
