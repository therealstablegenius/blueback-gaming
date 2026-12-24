# River Run: water, boat, banks and trees (December 23, 2026 CST)

Left is main (`d13797c`), right is this branch: same boat position, speed, view and frozen clock.

- Day, desktop: [first set](desktop-day.jpg) · [second set](desktop-day-2.jpg)
- [Night, desktop](desktop-night.jpg) · [Dike, sandbar, barge tow and Howard](close.jpg) · [Cloudy, rain, snow, fog](weather.jpg)
- [Phone, day](phone-day.jpg) · [Phone, night](phone-night.jpg) · [numbers](results.json)

## What was wrong on main

- From the helm the windshield and console hid the whole river.
- In several places, on desktop and phone, the field plane covered the river and the boat drove over grass.
- The boat hung above the water, its deck had no surface, and the wake was white squares.
- Night water was brighter than the night sky.
- Wing dikes were drawn along the river, while the strip that wrecks a propeller runs across it. They are now drawn on that strip. The hazard itself has not moved.

## Drawing cost, whole frame, mean of eleven fixed positions

| | Draw calls, main → branch | Triangles, main → branch |
|---|---|---|
| Desktop | 106 → 90 | 946,245 → 76,969 |
| Phone | 72 → 58 | 944,880 → 43,722 |
| `?quality=low` | 106 → 106 | 946,245 → 946,245 |

Main submits every tree on the 491 km river every frame. This branch draws only those within reach. No position costs more draw calls or triangles than main. The water does more work per pixel than main's, and that was not measured on a real graphics card.

`?quality=low` is main's picture exactly, including its triangle count, so it is not the cheap choice here. The phone tier is chosen by touch screen and is the lighter one.

Two more script files: 60 KB, about 22 KB compressed. No image or model files. Built once while loading: about 0.3 to 0.5 s on a shared machine with no graphics card. The drawn stretch of river is rebuilt every 300 m, about 10 ms on that machine.

## Checks

`deploy/test-river-run-look.mjs`: a scripted 4,500-frame run (steering, all three views, autopilot at double time, a wing dike, a sandbar, a drift log, a barge tow, a no-wake fine and 1,500 frames with Howard) gives the same run-record hash, boat state, costs, traffic, logs, Howard and next random number as main at all 450 samples. `?quality=low`, `?kit=off`, and forced failures at the start and end of the build each give main's picture back exactly. Keyboard and touch throttle and steering move and turn the boat. No page, shader or security-policy errors.

The helm camera sits 0.95 m lower, at standing height on the new deck. Controls, handling and the other two cameras are unchanged.

## What still looks fake

- Nobody stands at the helm, on either boat.
- Reflections are calculated from a simplified sky and tree line, not a true mirror. The boat's reflection is a soft dark shape, and barges, bluffs, towns and the Arch do not reflect at all.
- The wake lies flat with shaded slopes. The river surface itself never rises or falls, and the bow spray is thin.
- Trees are the I-70 oak and cedar shapes standing in for cottonwoods and willows. In winter their brown twig clusters look like dead leaves, and the row is very even.
- Barge tows, drift logs, town buildings, marinas and the St. Louis skyline are still the old boxes. The blue block at Kansas City looks worse now that the bank around it is better.
- Bluffs have ledges, joints and a crumbled foot, but the stone pattern repeats and close up they look moulded.
- The banks are smooth mud strips: no roots, driftwood, cut faces or tracks. Reeds are flat crossed cards.
- Fields are flat and pale in winter, with no snow on the ground when it snows. Rain does not mark the water, and rain and fog look too much like a clear day.
- Night is dark away from the moon. The moon is always in the same place, and boat lamps do not light the water.

Not checked: real graphics cards, physical phones, frame rate. Only the winter trees were photographed; spring, summer and fall use the same code with the I-70 colours.
