# Music player position in Estates, Heist, Paseo, She Devil and Truck It Up (December 23, 2026 CST)

Main (`d5a3fcb`) against this branch. The player was switched on in each scene and every visible label, button and gauge under it was listed. Pictures use a blank video, because nothing was loaded from the internet. Moving scenes are not frame-matched; only positions are compared.

- [Estates flight, 1280 × 720, main and branch](estates-flight-1280x720.jpg)
- [Narrow window, 390 × 844, no phone menu, main and branch](narrow-window-390x844.jpg)
- [Not changed at 1280 × 720](unchanged-1280x720.jpg) · [Phones, 390 × 844](phone-390x844.jpg)

| Game | 1280 × 720 | 390 × 844, phone | 390 × 844, narrow desktop window |
|---|---|---|---|
| Estates, flight, outside view | Covered 178 × 67 px of the attitude display. Now at the right, above the position line: clear. | In the phone menu, never on the picture | Covered gauges, four flight buttons and the position line. Now clear. |
| Estates, flight, cockpit view | Clear, not moved | Same | Now at the right, clear of the buttons |
| Estates, on foot | Clear, not moved | Same | Covered help and weather text. Now clear. |
| Heist | Clear, not moved | Same | Covered health and ammo. Now clear. |
| Paseo, drive, fight, mansion | Clear, not moved | Same | Covered speed and help text. Now clear. |
| She Devil | No music player on this page | None | None |
| Truck It Up | No music player on this page | None | None |

Only `estates.css`, `heist.css` and `paseo.css` changed: seven lines. The player's code, sound and shared style are untouched, and nothing is drawn or downloaded extra.

Still imperfect: in a 390 px desktop window the other labels already crowd each other (Paseo's map, title and co-pilot card; Estates' help and position lines). This branch only moves the player. In Paseo's narrow window the player covers part of the car.

Not tested: real phones, tablets (which have touch buttons but no phone menu), a real playing video, other window sizes.
