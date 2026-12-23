# I-70 snow, round two (December 23, 2026 CST)

Left is main (`b936a0e`), right is this branch: same place, view and traffic. The pictures and numbers were taken before main moved on; the combined code was then checked again (see Checks). The read-out pictures are newer and show main's new radio in both columns; in the clear 390 px pictures of this branch it is playing, with the video blocked by the test. Billboard artwork rotates and falling flakes move, so those differ between any two pictures.

- Snow: [desktop day](snow-desktop-day.jpg) · [desktop night](snow-desktop-night.jpg) · [phone day](snow-phone-day.jpg) · [phone night](snow-phone-night.jpg) · [close-ups](close-ups.jpg)
- Clear: [desktop day](clear-desktop-day.jpg) · [desktop night](clear-desktop-night.jpg) · [phone day](clear-phone-day.jpg) · [phone night](clear-phone-night.jpg)
- Read-out: [desktop](hud-desktop.jpg) · [390 px window and phone drawer](hud-390.jpg)
- [Half covered, detailed road failing mid-drive, no antialiasing](half-cover-fallback-no-antialias.jpg) · [numbers](results.json)

## What changed

1. **Flakes** are soft round dots, 2 to 7 cm across, sized by distance. They hang in the world, so you drive through them instead of carrying them along. A flake too close to be in focus fades out, and none is drawn larger than 1.25% of the picture's height, so the big square is gone. Other games keep their own flakes, and the snow shaders they borrow from this road are the same text as on main.
2. **Read-out.** The trip lines at top left have a dark backing, heavier 14 px text and a lighter gold. In a 390 px window the read-out, message and Ezmerelda now stack without covering each other, and the radar light no longer runs off the edge. The phone drawer keeps its own backing. No text was removed. Main's new radio box covered the LIVE button on this page; its top-right place now starts below it. On phones the drawer and messages sit in front of the radio, as on main. While the radio shows its video, it can cover the end of a message in a 900 px window and the clock in a 390 px one.
3. **Snow on things.** Roofs, bonnets and boot lids, guardrail edges, sign gantries and a thin strip along the top of sign faces, clear of the lettering. Road salt dulls the lower flanks of vehicles.
4. **Ploughed banks** about 15 to 50 cm high run along both shoulders and the median edges, dirty on the road side, with none on bridges. They are for looks only.
5. **First snow.** Its shaders are now built one at a time while the old look stays up, then everything changes together, 0.5 to 1.4 seconds later in the test.

## Cost

| Mean of 17 fixed spots at night, main → branch | Draw calls | Triangles |
|---|---:|---:|
| Desktop high, clear | 308 → 308 | 157,979 → 157,979 |
| Desktop low, clear | 225 → 225 | 65,126 → 65,126 |
| Phone, clear | 166 → 166 | 58,803 → 58,803 |
| Desktop high, snow | 309 → 310 | 157,979 → 161,819 |
| Desktop low, snow | 226 → 227 | 65,126 → 68,966 |
| Phone, snow | 167 → 168 | 58,803 → 62,643 |

Clear weather costs exactly what it did. Scripts and styles grow by 16,044 bytes (6,317 compressed). No images, models or lights are added.

| First snow in mid-drive, main → branch | Longest wait for shaders in one frame | Shader programs built in one frame, at most | Longest frame |
|---|---:|---:|---:|
| Desktop high, day | 93 → 56 ms | 8 → 1 | 117 → 83 ms |
| Desktop high, night | 86 → 68 ms | 9 → 1 | 133 → 100 ms |
| Phone, day | 42 → 9 ms | 6 → 1 | 117 → 33 ms |

Measured on a software renderer with drawing switched off, so the numbers show the wait for shaders and not a frame rate. An earlier run gave 100 → 20, 87 → 32 ms on desktop, so treat these as rough. The wait is spread out and smaller, not gone. The first drawing of a new shader can add a further wait on some drivers that this does not show.

## Checks

- Scripted and flat-out drives give exactly the same results as main in clear weather and in snow, including tickets and crashes.
- Clear weather, fixed camera, winter and summer, day and night, three views each: at most 0 of 230,400 pixels differ where main does not also differ from itself, by up to 0 of 255 steps (main against itself: up to 5 pixels).
- Clear, rain and "weather unavailable" leave every material untouched.
- `?quality=low`, phones, each road file blocked in turn, and the detailed road failing mid-drive all keep working. Keyboard and touch work. No page, shader or security-policy errors.
- After joining main at `5d6081a`: snow pictures, snow, input and both scripted drives were run again and passed. The later radio merge was followed by the read-out check, the snow check, the clear-weather drives and all four suites.

## What still looks fake

- The banks are a smooth low ridge with painted-on clods. The car and traffic pass through them without a mark, spray or bump, and they do not open at exits.
- Only the banks have depth. Snow everywhere else is still a change of colour, and traffic never changes the wheel tracks. Light flurries and a heavy fall look the same.
- Snow on vehicles is flat white paint on upward-facing panels: no thickness, none blowing off at speed, and every vehicle carries much the same. No spray behind trucks.
- Flakes do not streak at speed, and each is a plain soft dot. At night they are faint, most of all on a phone, so the fall looks lighter than the same weather by day. They catch the headlight beam only faintly.
- Snow on signs is a thin ragged line along the top edge, hard to see from a distance.
- The St. Louis river stays dark open water, and desktop still shows a dark, warm band at the night horizon where a snowy sky would glow.

Not tested: real graphics cards, physical phones, frame rate, a real live snowfall (the weather report was replaced by a test one), and the shader wait on real drivers, which can be much longer or shorter than here.

## Flakes brightened before release

At night the first version of the flakes was too faint, most of all on a phone. The smallest are now a little larger and the night colour is lighter. `flakes-night-phone.jpg` (left first version, right released) and `flakes-night-desktop.jpg` (top first version, bottom released). The other pictures and the figures above show the first version; the number of flakes and draw calls did not change.
