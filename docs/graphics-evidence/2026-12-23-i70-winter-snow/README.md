# I-70 bare winter trees and snow (December 23, 2026 CST)

Left is main (`2b532ff`), right is this branch: same place, view and traffic. Main has not changed any I-70 file since.

- Clear winter: [desktop day](clear-desktop-day.jpg) · [desktop night](clear-desktop-night.jpg) · [phone day](clear-phone-day.jpg) · [phone night](clear-phone-night.jpg)
- Snow: [desktop day](snow-desktop-day.jpg) · [desktop night](snow-desktop-night.jpg) · [phone day](snow-phone-day.jpg) · [phone night](snow-phone-night.jpg)
- [Trees and cast shadows, close](tree-close-ups.jpg) · [near and far trees, enlarged](distant-trees-clear.jpg) · [no antialiasing](no-antialias.jpg) · [half covered, and the detailed road failing mid-drive](snow-half-and-fallback.jpg) · [numbers](results.json)

## What changed

1. **Bare trees.** Winter oaks are fine grey twigs instead of brown clumps, with twig-shaped shadows. They keep less of the night glow, because pale wood looked frosted. Without antialiasing the twigs are blended; a hard edge turned them back into clumps.
2. **Snow** lies on verges, fields, roofs and limbs only while the live weather says snow. Lanes are wet with clear wheel tracks, streaks of salt and slush, and readable lane lines. The sky turns overcast. It is there on arrival if it is already snowing, and otherwise comes and goes over 45 seconds of driving. Temperature is never read, so cold, clear weather cannot turn anything white. `?wx=snow` forces it for tests.

## Cost

| Mean of 17 fixed spots, main → branch | Draw calls | Triangles |
|---|---:|---:|
| Desktop high, clear | 308 → 308 | 160,372 → 157,979 |
| Desktop low, clear | 225 → 225 | 65,126 → 65,126 |
| Phone, clear | 166 → 166 | 58,803 → 58,803 |
| Desktop high, snow | 309 → 309 | 160,372 → 157,979 |
| Desktop low, snow | 226 → 226 | 65,126 → 65,126 |
| Phone, snow | 167 → 167 | 58,803 → 58,803 |

No meshes, textures, images or lights are added. Snow makes each surface shader do more work per pixel, and the first snow of a visit rebuilds the materials once, which may cause a short hitch; neither was timed on real hardware. Scripts grow by 11,682 bytes (4,867 compressed).

## Checks

- Scripted and flat-out drives give exactly the same results as main in clear weather and in snow, including tickets and crashes.
- Spring, summer and fall match main. The colours, tree shapes and painted sheets come out identical. With a fixed camera, three views each, summer and fall in the detailed look are byte-identical to main by day and night, or as close as main is to itself on a second visit. Over every season picture (spring and fall plain look by day only), at most 35 of 230,400 pixels differ, by up to 4 brightness steps of 255 (main against itself: up to 8). For the detailed look the sky dome was pinned to the camera: it normally sits wherever the chase camera last stopped, so two visits to main differ too.
- Clear, cloudy, fog, rain, storm and "weather unavailable" leave every material untouched.
- `?quality=low`, phones, each road file blocked in turn, and the detailed road failing mid-drive all keep working, with snow on the plain road too. Keyboard and touch work. No page, shader or security-policy errors.

## What still looks fake

- Snow is a change of colour, not of shape: no depth, drifts, ploughed banks or footprints, and traffic never changes the wheel tracks. It looks the same in light flurries and a heavy fall.
- The falling flakes are the old hard-edged squares.
- Vehicles, signs, gantries and most of the guardrail carry almost no snow. Roof snow is hard to see from the driver's seat.
- The St. Louis river stays dark open water.
- At night in snow, desktop still shows a dark, slightly warm band at the horizon where a snowy sky would glow.
- Close up, the twigs are painted on flat cards and look faint beside the thick branches. The farthest crowns are a little pale at night.
- On phones the trees are few and small, so the new twigs make only a slight difference there. The snow is the clear gain on phones.
- The small gold and white status text at the top left has less contrast against the grey snow sky than against blue. I left the HUD alone.

Not tested: real graphics cards, physical phones, frame rate, and a real live snowfall (the weather report was replaced by a test one). I-70 has only a day look and a night look, which switch at 6:30 PM and 6:30 AM; there is no dusk look, so the 6:20 PM check shows the ordinary day picture.
