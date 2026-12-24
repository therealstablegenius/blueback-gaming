# She Devil: seating him on the motorcycle, car, truck, boat and plane (December 23, 2026 CST)

Top row is main (`d273e07`), bottom row is this branch: same scripted keys, same random numbers, same step. Phone is 390 × 844, desktop 1280 × 720. The campaign boards in the street pick their picture on their own timer, so they can differ.

- Phone, motorcycle, normal camera: [day](phone-motorcycle-day.jpg) · [night](phone-motorcycle-night.jpg). Close: [day](phone-motorcycle-close-day.jpg) · [night](phone-motorcycle-close-night.jpg)
- Phone, car, truck, boat, plane, normal camera and close: [day](phone-car-truck-boat-plane-day.jpg) · [night](phone-car-truck-boat-plane-night.jpg)
- Desktop: motorcycle [day](desktop-motorcycle-day.jpg) · [night](desktop-motorcycle-night.jpg) · [close](desktop-motorcycle-close-day.jpg); the other four [day](desktop-car-truck-boat-plane-day.jpg) · [night](desktop-car-truck-boat-plane-night.jpg)
- [Night outline on his trousers](phone-night-trousers.jpg)
- [Hands, shoulder and feet, very close](phone-hands-and-feet.jpg) (this branch only)
- [Light figure](phone-light-figure.jpg): motorcycle on main, then this branch on each vehicle with `?quality=low`, then with the body file blocked. Live clock, so not step-matched
- [Numbers](results.json)

## The fault

He was seated once, when the vehicle was built. The idle motion then ran every frame and stood him up again. On the motorcycle he was also fixed to the part that stays upright, so the machine leaned away from under him: his hips moved up to 0.72 m sideways off it. On the boat he stood through the deck, and in the car, truck and plane his feet came out underneath.

## What changed

1. **Motorcycle:** hips on the saddle, knees bent, feet on the pegs, hands at the bars. He leans with the machine, his hands follow the bars, and he crouches when you duck instead of sinking through the seat.
2. **Boat:** seated at the helm on the centre seat, hands at the wheel.
3. **Car, truck, plane:** seated inside, on the left, with no feet through the floor.
4. **No jump:** the seated pose is set as he is placed, before the first picture, and the detailed body takes the same seat when it arrives.
5. **Night outline:** slightly stronger on him and the two brothers. A brighter version was tried and dropped because he seemed to glow.

## Gameplay is the same

24 paired runs, desktop and phone: each vehicle day and night (throttle, both turns, ducking, brakes), plus running and a won fight at night. Every step compares place, speed, height, ducking, health, move timers, gems, fights won and the number of random draws: identical on all 15,360 steps. In the riding runs his hips stay within 0.055 m of the saddle and his feet do not move off their places.

After those runs one number changed: the light figure sits 11 cm lower in the car, to keep his hair under the roof. The phone car run was repeated on the final build and matches.

## The shared seat helper

`seated()` in `kc-vehicles.js` is used by two games: She Devil and Paseo. It is not edited. The built `kc-vehicles.js`, `paseo.js`, `aero-vehicles.js` and `truth-ave-humans.js` are byte for byte the same as main's, so Paseo's poses cannot change. A test fails if a third game starts using it.

## Cost

Draw calls and triangles are the same as main in every measured frame, except the desktop boat while ducking: 71 → 69 draws and 26,360 → 18,325 triangles: his new seat puts him in the next, simpler detail level at that moment. About 5 KB more code to download, no new files.

## What still looks fake

- **Hands do not close.** They lie palm down on the grips, because the hands have no finger bones. Close up, the fingers are open and the wrists sit slightly behind the bar.
- Close up, a patch of skin about the size of a coin shows through the shirt at his left shoulder when his arms reach forward. It cannot be made out from the normal camera. (Correction, later the same day: it can, in day fights. Fixed in the [hands round](../2026-12-23-hands/README.md).)
- At a standstill he keeps both feet on the pegs; nobody holds the motorcycle up.
- The night outline is a small help. His trousers are still dark on a dark road, most of all on the motorcycle, away from the street lamps.
- **The car, truck and plane look almost the same in normal play:** the camera is behind them and the windows are dark. The change there is that no legs hang out underneath.
- The car, truck and plane have no steering wheel model, so his hands hold nothing.
- The bag is a plain box. Its strap now follows his back, but still stands off it a little from the side.
- The two brothers still use the old shared seat pose, and their pickup is driven from the right-hand side. Not touched.
- Getting on is not animated: each mission starts with him already seated.

Not tested: physical phones, real graphics cards, frame rate, rain or snow. The light figure was looked at, not compared step by step.
