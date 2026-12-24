# She Devil: the man you play and the two brothers (December 23, 2026 CST)

Top row is main (`a57d1df`), bottom row is this branch (later moved onto `99d017b`, which changes no She Devil file): same scripted keys, same random numbers, same step. Phone is 390 × 844, desktop 1280 × 720.

- Phone, normal camera: [run at night](phone-run-night.jpg) · [run by day](phone-run-day.jpg) · [fight at night](phone-fight-night.jpg) · [fight by day](phone-fight-day.jpg)
- [Phone close-ups](phone-close.jpg)
- Desktop: [run](desktop-run.jpg) · [run, enlarged from the normal camera](desktop-run-enlarged.jpg) · [fight](desktop-fight.jpg) · [close-ups](desktop-close.jpg)
- Motion: [run](motion-run.jpg), every tenth of a second · [fight](motion-fight.jpg) · [knockout](motion-knockout.jpg)
- [Phone riding poses and fallbacks](phone-riding-and-fallbacks.jpg): car, motorcycle, truck, boat, plane, `?quality=low`, body file blocked, motion file blocked. These were taken on the live clock, so the moments do not match exactly.
- [Numbers](results.json)

## What changed

1. **Phones:** he and both brothers had been made of separate blocks. They now have joined bodies with a real shirt, trousers, shoes and hair shape.
2. **Running, phone and desktop:** the captured run already used in Estates, with planted feet.
3. **The fight, phone and desktop:** a bladed stance, stepping feet, hands up, and a different shape for the jab, hook and haymaker. Each punch is fully out on the step the game lands it. Men rock back when hit and lie flat when knocked out; before, they folded up. The first brother stays on the ground instead of vanishing.
4. A soft shadow under each man, and a faint outline light at night.

## Gameplay is the same

Ten paired runs: on foot, a won fight (day and night each) and a lost fight (night), desktop and phone. Every step compares place, speed, health, move timers, gems, fights won and the number of random draws: identical on all 8,160 steps. Planted feet moved 0.06% of the distance travelled.

## Cost

| Whole frame, main → branch | Draw calls | Triangles |
|---|---|---|
| Phone, running | 122 → 89 | 26,640 → 31,820 |
| Phone, fight | 99 → 41 | 49,822 → 70,613 |
| Phone, second brother arrives | 101 → 50 | 50,254 → 81,046 |
| Phone, he is knocked out | 99 → 41 | 49,822 → 70,613 |
| Desktop, running | 79 → 80 | 32,224 → 32,226 |
| Desktop, fight | 39 → 41 | 105,358 → 105,362 |
| Desktop, second brother arrives | 39 → 50 | 105,358 → 115,795 |
| Desktop, he is knocked out | 39 → 41 | 105,358 → 140,111 |

The phone's triangles rise by up to 61%, while its draw calls fall by more than half in the fight. The desktop knockout costs more because he falls nearer the camera, which brings in his closest detail level.

Download for the page in this test: phone 2.19 MB → 2.63 MB on foot, 2.78 MB once the brothers appear. Desktop 4.24 → 4.33 MB on foot, 5.08 → 5.09 MB in the fight. Phones on data saver or `?quality=low` download no bodies.

## What still looks fake

- On desktop, his run from the normal camera is only slightly better. That body was already there. The new parts are planted feet, a calmer arm swing and a soft shadow. At night his trousers are still almost as dark as the road, and the outline light is hard to see.
- On the motorcycle he stands up through the seat with his arms hanging instead of sitting. Main does the same; this branch does not fix it.
- The fists are open hands squashed shut, because the hands have no finger bones. Up close they look like mittens.
- The bag is a plain box, and its strap stands off his back from the side.
- In a clinch, arms and fists pass through each other. A punch goes to where the head is, not to the surface of the face.
- Knockouts are one stiff fall each way, like a plank. A man lying down does not bend over the kerb, and on a phone he can lie partly out of the picture.
- The first brother is still falling when the second appears, so three bodies overlap for a moment.
- Shadows are soft round patches, not real shadows, and do not follow the street lights.
- Faces do not react beyond a jaw movement. Clothes do not fold or swing.
- Stepping backwards uses the old motion, so feet can slide there. The slide figure does not cover it.
- Delilah is unchanged.

Not tested: physical phones, real graphics cards, frame rate, and rain or snow. The riding missions were looked at on a phone screen size only, and not compared step by step.
