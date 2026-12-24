# She Devil: daylight, a real sky, and snow that reads as snow

December 24, 2026 CST. Compared with the live version (#112, `4168717`): same mission, spot, seed and inputs, normal play camera.

## The faults

- **Day:** brick in the shade was nearly black, the sky was one flat blue in all weather, and people threw no sun shadow.
- **Snow at night:** warm lamps turned the snow the colour of sand, and the hint text and gem counter washed out over it.

## What changed

- **Shaded walls** now get light from the sky above and the street below, less of it between buildings. Snow on the ground sends up more. Windows show some sky.
- **Sky:** deep blue overhead, haze at the rooftops in the same colour as the fog, and clouds that drift with the wind. How much of the sky they cover follows the real weather.
- **Sun shadows** for you, nearby people and vehicles, and lamp posts. Fainter under cloud. The sun now comes from one fixed direction.
- **Snow** on the road and sidewalks is worn where it would be: wheel tracks down to wet tarmac, thin grey snow between them, a trodden path on the sidewalk, white banks at the kerb. At night it is cool between lamps, and pale and dimmer under them.
- **Text:** a dark shadow behind the hint text, gem counter and stars. Nothing else on screen changed.

Clear nights keep the look of #112. Code: new `she-devil-sky.js`, changes in `she-devil-light.js`, five hook lines and one lamp-post shadow in `she-devil.js`, two rules in `she-devil.css`. No shared file changed (`kc-sky.js` and `kc-ground.js` are as they were), so no other game is affected. No assets; three.js unchanged.

## Pictures

| | Desktop, 1280 x 720 | Phone, 390 x 844 |
|---|---|---|
| Day, clear | [desktop-day-clear.jpg](desktop-day-clear.jpg) | [phone-day-clear.jpg](phone-day-clear.jpg) |
| Day, overcast | [desktop-day-cloudy.jpg](desktop-day-cloudy.jpg) | [phone-day-cloudy.jpg](phone-day-cloudy.jpg) |
| Day, snow | [desktop-day-snow.jpg](desktop-day-snow.jpg) | [phone-day-snow.jpg](phone-day-snow.jpg) |
| Night, snow | [desktop-night-snow.jpg](desktop-night-snow.jpg) | [phone-night-snow.jpg](phone-night-snow.jpg) |
| Night, clear: no change | [desktop-night-clear.jpg](desktop-night-clear.jpg) | [phone-night-clear.jpg](phone-night-clear.jpg) |

Also: [other missions, fights and weather](desktop-other.jpg), and real input with the text and controls showing over night snow, after only: [keyboard](desktop-keyboard-night-snow-after.jpg), [touch](phone-touch-night-snow-after.jpg).

Windows, signs and falling snow can differ a little between a pair: they do not follow the test clock.

## Cost

Both versions open together, drawing in turn, 24 draws each, **in a software renderer on a shared machine**. The time is the lower quartile. It says which picture is more work; it is not a frame rate.

| Scene | Draws | Triangles | Time |
|---|---|---|---|
| Phone, day, on foot | 80 → 90 | 32,556 → 44,158 | 116 → 131 ms (+13%) |
| Phone, day, car | 76 → 85 | 54,665 → 57,418 | 127 → 138 ms (+9%) |
| Phone, day snow, car | 52 → 61 | 55,691 → 58,444 | 180 → 201 ms (+12%) |
| Phone, night snow, car | 53 → 51 | 55,991 → 48,271 | 266 → 255 ms (-4%) |
| Phone, night clear, car | 77 → 75 | 54,965 → 47,245 | 183 → 178 ms (-3%) |
| Desktop, day, on foot | 85 → 95 | 32,198 → 43,800 | 482 → 494 ms (+3%) |
| Desktop, day, car | 69 → 79 | 61,806 → 71,910 | 340 → 385 ms (+13%) |
| Desktop, day snow, car | 81 → 91 | 65,782 → 75,886 | 469 → 529 ms (+13%) |
| Desktop, night snow, car | 82 → 80 | 66,082 → 58,362 | 529 → 496 ms (-6%) |
| Desktop, night clear, car | 70 → 68 | 62,106 → 54,386 | 466 → 448 ms (-4%) |

By day the sun shadows and the sky cost about a tenth more per frame. At night the shadow map, which showed almost nothing, is no longer drawn, so night is slightly cheaper. The first phone, on-foot run was too disturbed to use (it came out 10% faster) and was repeated; both are in [results.json](results.json).

Download: about 5.5 KB more, compressed. No pictures or models.

## Checks

- 35 paired scripted runs on all six missions, day and night, in every weather, plus two fights. 34 match main exactly on 7,594 steps: position, speed, hex, gems, health and every random number. The other is the storm: lightning runs on real time, and three storm runs of main alone gave two different answers.
- No page or shader errors, including `?quality=low`.
- Real keyboard and touch: drives, steers, steps in and lands punches. The radio box is on screen and covers no control.
- Changing between street, boat, plane and street missions, and reaching the ending: no errors. Looked at three moments of dusk; the light goes down smoothly. (After that the last of dusk was made slightly brighter; not looked at again.)
- Tried together with the shopfronts in #119 on desktop, in four scenes: they fit, with no errors, and its snow follows this one's.
- A new test in `test-character-motion.mjs`.

## Limits

- Buildings and signs throw no sun shadow, so the whole road is sunlit even between tall blocks.
- People and vehicles take no shadow from anything.
- Windows show one flat sky colour, not a reflection of the street, so by day a long wall of them looks repetitive.
- Wheel tracks are painted on the road. They do not follow what drives there, and you leave no tracks or footprints.
- Snow is flat: no depth at the kerb, none on roofs, lamp heads or window ledges.
- For the first few seconds of a mission the grass and kerbs can be bare while the road is already white. The shared snow code reaches them on a timer, as it does now for the whole street.
- In thick fog or snow the far blocks are still faint pale cut-outs against the sky.
- Falling snow and rain are still square dots. A wet road still has no reflections.
- No sun disc is easy to find: it sits behind the usual camera.
- The night sky is still one flat blue.

Not tested: physical phones, real graphics cards, frame rate, Safari or Firefox.
