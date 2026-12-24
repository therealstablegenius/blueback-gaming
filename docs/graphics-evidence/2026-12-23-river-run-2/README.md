# River Run round 2: THE LEDGER, tows, captain, towns (December 23, 2026 CST)

Left is main (`5a59fd3`), right is this branch: same boat position, speed, view and frozen clock.

- THE LEDGER: [full-size normal chase view](ledger-chase-full.jpg) · [chase, alongside, behind, ahead](ledger.jpg)
- [Barge tows, towboat and drift log](tows-logs.jpg) · [Captain](captain.jpg) · [Towns, marina, houseboat, Capitol, skylines, Arch](towns.jpg)
- [Desktop, day](desktop-day.jpg) · [Desktop, night](desktop-night.jpg) · [Weather](weather.jpg) · [Phone, day](phone-day.jpg) · [Phone, night](phone-night.jpg) · [Phone, close](phone-close.jpg)
- [Message card at 1280 × 720](message-card.jpg) · [End of a short wake, enlarged](wake-end.jpg) · [numbers](results.json)

## What changed

1. **THE LEDGER** is in red along both sides of Howard's hull and on a lit board above his roof that reads from behind and ahead. The old lettering on the stern, behind the engines, is gone.
2. **Tows** are six hopper barges, two rows of three, with sloped rakes, coamings, rolling covers, coal, an empty, winches and crossed wires, and a three-deck towboat with push knees, stacks, lamps and wheel wash. A barge is drawn at the standard [175 × 26 ft](https://publications.iowa.gov/45203/1/River_Transportation_in_Iowa_May_1978_OCR_.pdf). The whole tow is 126.7 × 24.2 m, centred on the game's hazard of ±70 × ±14 m. The old picture ran from 23 m behind that point to 180 m ahead of it, so the player could be charged for open water or pass through a drawn barge. The hazard did not move. **Drift logs** are 9 m, matching the 4.5 m radius, with roots and broken limbs.
3. **A captain** stands at the wheel in the chase and high views and is hidden from the helm. He is Blueback's own base human, posed with his hands on the rim.
4. **Towns** have brick main streets, a church, grain elevators, docks, covered slips, walkways and moored boats. Houseboats, the Capitol, both skylines and the Arch are redrawn. The Arch follows the [published curve and triangular section](https://www.ams.org/notices/201002/rtx100200220p.pdf). The green signs already read well; they stay.
5. **Winter trees** are bare grey twigs. **The wake** fades out however short it is. **The message card** no longer covers any River Run chip at the ten widths measured from 1024 to 1920 px, with autopilot on or off. Only River Run's own style sheet changed.

## Drawing cost, whole frame, mean of eleven fixed positions

| | Draw calls, main → branch | Triangles, main → branch | Dearest position, triangles |
|---|---|---|---|
| Desktop | 90 → 38 | 76,955 → 86,729 | 118,812 → 123,284 |
| Phone | 58 → 30 | 43,722 → 49,842 | 46,088 → 62,071 |
| `?quality=low` | 106 → 106 | 946,245 → 946,245 | same |

Beside a detailed tow, a phone frame costs about 10,000 triangles more than the mean. Draw calls fall because each tow and each town is now one object. Three more script files: 90 KB, about 47 KB compressed; no images or models. Building the look took 703 ms on desktop and 428 ms on the phone setting, on a shared machine with no graphics card (main: 483 and 314).

## Checks

`deploy/test-river-run-look.mjs`: the scripted 4,500-frame run gives the same run-record hash, boat state, costs, traffic, logs, Howard and next random number as main at all 450 samples. It hits a dike, a sandbar, a log, a tow and a no-wake fine. `?quality=low`, `?kit=off` and forced failures at the start and end of the build each give main's plain picture exactly. Keyboard and touch both move and turn the boat. No page, shader or security-policy errors. `test-truth-ave.mjs` now checks that every drawn tow and log fits its hazard. The I-70 trees are unchanged.

## What still looks fake

- The town buildings are invented blocks with painted windows. There are no people, cars or streets, and the skylines only suggest Kansas City and St. Louis. At night too many windows are lit.
- The Arch keeps the game's position and faces across the river; the real one runs along the bank. Before and after agree on this.
- Marina slips, moored boats and walkways can be driven through, as the old dock could. Only the game's own hazards stop the boat.
- A tow is one stiff piece: it does not flex or rock, and nobody is aboard. On a phone it drops to a plainer shape beyond 150 m. Coal is a smooth dark mound.
- The captain sways a little and turns his head, but his hands do not turn the wheel. A few small dark specks show on the back of his shirt close up. Howard's helm is still empty.
- The drift log is plain up close: straight facets, no bark relief.
- "THE LEDGER" on the hull side is foreshortened from straight behind, so in the chase view it is the roof board that reads. On a narrow phone screen the board can run off the edge.
- Distant trees are flat pictures, and the rows are still very even.
- Not touched, still as they were: the water surface never rises or falls, tows and towns have only a soft calculated reflection or none, rain and fog barely change the mood, rain does not mark the water, fields are flat, and boat lamps do not light the water.

Not checked: real graphics cards, physical phones, frame rate. Only winter was photographed. The captain was judged from still pictures, not in motion.
