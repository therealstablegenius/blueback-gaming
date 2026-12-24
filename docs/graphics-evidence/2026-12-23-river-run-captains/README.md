# River Run captains (December 23, 2026 CST)

Left is main, right is this branch: same camera, boat position and frozen clock. The base was `c539be4`; the branch was then moved onto `9eefe20`, which changes no River Run file.

- Your captain: [day](captain-day.jpg) · [night](captain-night.jpg). Top to bottom: from behind, front, hands, face, feet.
- Howard on THE LEDGER: [day](howard-day.jpg) · [night](howard-night.jpg), same order.
- Normal play: [desktop, day](desktop-day.jpg) · [desktop, night](desktop-night.jpg). Cruise, turn, Howard alongside, helm view, THE LEDGER.
- [Phone, day](phone-day.jpg) · [Phone, night](phone-night.jpg), 390 × 844, in pairs.
- Motion: [frame strip](motion-strip.jpg) (captain above, Howard below) · [eight-second clip](motion.mp4), built from still frames, so it says nothing about frame rate. Both were made just before the captain's eyebrows were softened; they show him from behind.
- [Numbers](results.json)

## What was there

A captain already stood on your boat, but as one stiff piece: his hands never moved and the wheel never turned. Howard's helm was empty. No other boat in the game has a helm, so these two are the "rival captains".

## What changed

1. **The captain** is the same person, now jointed. He breathes, shifts his weight, looks along the river, leans into turns and with the throttle, and turns the wheel with both hands on it.
2. **Howard** is at the helm of THE LEDGER. His head, face photo and glasses are the approved ones already used in Truth Ave and Paseo. The body is Blueback's own base human in his obsidian suit with the gold seam. New: a plain dark roll-neck to close the collar, and a small step, because his boat is drawn at 1.25 scale. His ring and aura are left off because they would cut through the console.
3. **Both wheels** are rounder and turn with the steering.
4. **At night** the dash screens light both figures softly. No scene lamp was added.
5. **Reduced motion** is respected: less sway, no glances or bob; steering is still followed.
6. Rounding errors far down the river had been opening small gaps in the old captain, seen as dark specks on his shirt. Fixed.

## Cost

Mean of eleven fixed positions.

| Whole frame, main → branch | Draw calls | Triangles | Dearest position, triangles | With Howard alongside, draws / triangles |
|---|---|---|---|---|
| Desktop | 38 → 39 | 86,715 → 91,927 | 123,284 → 129,528 | 51 / 90,564 → 58 / 107,032 |
| Phone | 30 → 32 | 49,842 → 54,009 | 62,071 → 67,763 | 50 / 65,441 → 57 / 81,357 |
| `?quality=low` | 106 → 106 | 946,245 → 946,245 | same | same |

Captain 2,449 → 4,899 triangles; Howard 5,136. Download grows by about 98 KB compressed on both desktop and phone: figure and motion scripts, the shared Howard module (7 KB) and his photo (18 KB). Howard loads after the river is up. The large shared character models are not fetched. Build time showed no real change on this noisy shared machine: 677 → 645 ms on desktop, 445 → 438 ms on the phone setting.

## Checks

`deploy/test-river-run-look.mjs`, in the real page:

- Over 1,500 driven frames, with normal and reduced motion: palms stay within 0.06 mm of the rim, feet do not move, bodies stay at least 3.7 cm clear of the console and 56 cm clear of the seat.
- Keyboard and touch both steer. The wheel, hands and lean follow and return on release.
- A scripted 4,500-frame run matches main at all 450 samples, including the next random number.
- `?quality=low`, `?kit=off` and forced build failures give main's picture exactly. If Howard's model fails to load, his helm is empty and the rest works.

## What still looks fake

- From the normal chase view the figures are small, so the change is subtle there by day and barely visible at night. It shows in closer looks. In the helm view the captain is hidden: the wheel turns, but there are no hands on it.
- The wheel stops at about 46 degrees each way with both hands fixed on it. A real wheel goes further, hand over hand. The hands never reach for the throttle, and fingers do not move.
- No blinking, speech or facial movement. The captain's eyebrows are softer than before but still patchy, and his hair is a flat cap.
- Howard's face is a photograph on a smooth head and looks flat from the side. At night the dash screens turn his head strongly red.
- Clothes do not fold or flutter in the wind.
- His boat has no rudder in the game, so his wheel follows its change of heading. His boat can still pass through yours; that is the game's rule and is unchanged.
- Barge tows still have nobody aboard.

Not tested: real graphics cards, physical phones, frame rate. Only winter was photographed. Motion was judged from rendered frames, not from live play.
