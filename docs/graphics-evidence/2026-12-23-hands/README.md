# She Devil: closed hands and a clean shoulder (December 23, 2026 CST)

Top row is main (`53f4828`), bottom row is this branch: same scripted keys, same random numbers, same step. Phone is 390 × 844, desktop 1280 × 720. The campaign boards pick their picture on their own timer, so they can differ.

- Phone fights, normal camera: [day](phone-fight-day.jpg) · [day, the same pictures enlarged](phone-fight-day-enlarged.jpg) · [night](phone-fight-night.jpg). Close: [day](phone-fight-close-day.jpg) · [night](phone-fight-close-night.jpg)
- Phone knockouts: [the brothers go down](phone-knockout-day.jpg) · [he goes down](phone-knockout-night.jpg)
- Phone, motorcycle: [day](phone-motorcycle-day.jpg) · [night](phone-motorcycle-night.jpg)
- Phone, no real change: [running](phone-run-day.jpg) · [car, truck, boat, plane](phone-car-truck-boat-plane-day.jpg)
- Desktop: fight [day](desktop-fight-day.jpg) · [night](desktop-fight-night.jpg) · [close](desktop-fight-close-day.jpg); [motorcycle](desktop-motorcycle-day.jpg)
- [Hands, very close](phone-hands-very-close.jpg), and [the fallbacks](phone-fallbacks.jpg). "Old hands" is this branch with the new file blocked. Live clock, so not step-matched
- [Numbers](results.json)

## Is it better?

- **Fights:** yes. Clearly better close up. From the normal phone camera, modestly better: the punching hand reads as a fist, and the dark marks at the shoulders are gone.
- **Motorcycle:** better close up, hard to notice in normal play.
- **Running, car, truck, boat, plane:** no visible change.

## What changed

1. **Fists in the fights,** for him and both brothers. They open when a man is knocked out.
2. **Hands closed on the motorcycle bars.**
3. **Relaxed hands while running,** as before.
4. **Shoulder marks gone.** They were skin and undershirt breaking through the shirt when an arm came up, on the brothers as well as on him. The rider report said this could not be made out from the normal camera. That was wrong: it shows in day fights.
5. **Guard:** the guarding hand now moves with his head, and the block sits a little further forward. The hand used to sink into his neck during a jab.

## Shapes instead of finger bones

The body files have no finger bones. Adding them means rebuilding every body, and every game would download the larger files. Instead `kc3d/human-hands.js` works out a fist and a grip in the browser, from the fingers already in the mesh. No body file changes.

## Gameplay is the same

22 paired runs, desktop and phone: fights and motorcycle day and night, running day and night, a lost fight at night, and the car, truck, boat and plane by day. Every step compares place, speed, height, ducking, health, move timers, gems, fights won and the number of random draws: identical on all 15,360 steps, with no page errors.

## Other games are unchanged

20 pages can load these bodies: Ale's Circle, Badly Broken, Black Salt, Causeway, Drag, Estates, Gate 70, Heavell, Heist, Howard Mall, KC 3D, Killa City, Paramotor, Paseo, Prospect, Queen, Riverboat, She Devil, STL Nights and Truth Ave.

Both complete builds were compared file by file. All 37 GLB model files, including every body, are identical. Apart from build stamps (time, commit and the file list), the only differences are the new `kc3d/human-hands.js` and `she-devil-men.js`. Only She Devil loads either one, so the other 19 pages run the same files as main.

## Cost

| | Main → branch |
|---|---|
| Phone download, She Devil only | + 9.9 KB, or about 4 KB compressed; one more file |
| Draw calls | the same in all 120 measured pictures |
| Triangles, phone fight | 70,613 → 69,034 |
| Triangles, phone, second brother arrives | 81,046 → 78,976 |
| Triangles, phone, riding | 60,727 → 60,629 |
| Triangles, desktop fight | 105,362 → 103,035 |

Triangles drop because the covered skin at the shoulders is no longer drawn. Some totals in `results.json` differ by more than 9.9 KB, up or down: voice clips start on their own timer and may or may not fall inside the recording. The memory for the shapes and the time to work them out were not measured.

## What still looks fake

- From the normal phone camera a fist is only a few pixels wide. The change is easy to see in day fights, faint at night, and hard to see on a desktop screen without zooming in.
- On the motorcycle the camera is behind him, so the grip shows mostly close up. His sleeve covers most of the back of the hand.
- The car, truck, boat and plane look the same as before in normal play.
- Running hands are the same relaxed hands as before.
- Each hand has one fist and one grip shape. Fingers do not move separately, and hands do not press against what they touch.
- In a clinch, arms and fists still pass through each other, and a punch goes to where the head is, not to the surface of the face.
- Phones using the light figure (`?quality=low`, data saver, or a failed download) keep the old block hands.
- If only the new hands file fails to load, the old hands and the shoulder marks come back.
- The two brothers still hold nothing while driving their pickup. Delilah is unchanged.

Not tested: physical phones, real graphics cards, frame rate, rain or snow. The fallbacks were looked at on a phone-sized screen, not compared step by step.
