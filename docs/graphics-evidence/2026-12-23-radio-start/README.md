# Sexchun 8 Radio: the first touch reaches the button, and the box stays off the controls

Phone 390×844, touch emulation, real touch taps (`page.touchscreen.tap`) on every page that shows the radio, with the
clock set 30 s into a radio slot so the video box opens at once. Regression test: `deploy/test-radio-start.mjs`.

- Before (main a57d1df): 20 of 36 pages fail. The tap is lost or lands on the radio (She Devil, Paseo, Truth Ave, Bullet Train, Heist, KC 3D, Causeway), or the open box covers start buttons and touch controls (Black Salt's arrows, She Devil's ← → DUCK, Underground, Howard Mall...).
- After: 36 of 36 pass. Known limit: on the casino hall (index), buttons cover the whole phone screen, so no spot is big enough for the box with YouTube's minimum 200×200 player. The box still covers 3 of those buttons there, and the page scrolls them out from under it.
- She Devil, START THE NIGHT, 2 runs each across slot time (5 s = Sexchun 8's intro, 30 s = mid-song) × scroll (button centred / at the bottom) × YouTube (blocked / allowed): before 12 of 16 taps lost and 16 of 16 left the box over ← → DUCK; after 16 of 16 pass.

Files: `before-*.jpg` / `after-*.jpg`, `report-before.json` / `report-after.json`, `she-devil-matrix-*.txt`.

## Rebased onto main e734252 (narrator)

Main added a "Narrator on/off" button inside the radio box. On a phone it became a fourth full-width row, so the playing box was about 350 px tall, and on Killa City no spot was left clear of the callsign input. On phones the narrator button now shares the volume row with Move, so the box is about 310 px tall. In landscape it sits under the controls beside the player. Every page was retested after the rebase: 36 of 36 pass, and She Devil's matrix passes 16 of 16 again.

How the test behaves:

- Before tapping, the test waits until the box has stopped sliding, up to 3 s. A player looks before tapping. One run under parallel load tapped Queen while the box was still in its 0.2 s slide away from the button.
- On the casino hall (index), the box's spot varies between runs. Each run covers two to four menu or door buttons, and never the Enter button. On that page, the "next control" check skips the buttons it has already listed as covered.
