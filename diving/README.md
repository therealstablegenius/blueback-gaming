# 3D Diving Assets — The Sunken Town (390 ft)

Photorealistic asset pack for a 3D diving game: **swim down 390 feet to the bottom of a
sunken town in the Ozarks, find the cave behind the church, and recover the 8 golden
ciphers — the gate only opens at 8/8.**

## The art (2048×1152 WebP, photorealistic)
| Asset | Scene |
|---|---|
| `assets/ozarks-lake-surface-descent.webp` | Key art — dawn on the reservoir, dive boat, buoy/descent line |
| `assets/sunken-town-390ft.webp` | The town on the bottom: church, Main Street, water tower, diver's beams |
| `assets/cave-mouth-creatures.webp` | The cave mouth — blind cavefish, grotto salamander, faint glow |
| `assets/cipher-chamber-golden.webp` | The cipher chamber — 8 golden cipher discs on the altar |

Each `.webp` also ships as an embedded data-URI JS module (`assets/<id>.js`,
decode-verified to the identical SHA-256) for hosts that only carry text files —
the pattern used by the blueback-gaming repo. Hashes live in `ASSET_MANIFEST.json`.

## The game data
- `data/dive-profile.json` — the 390 ft descent in 5 zones (Surface, Greenwater, Twilight
  Streets, The Town at 390, The Cave), with light/temperature/hazards per zone and the
  air/light/narcosis systems.
- `data/golden-ciphers.json` — all 8 ciphers: the Bell, the Vault, the Press, the School,
  the Depot in town; the Threshold, the Salamander, the Altar in the cave. Each with a
  location, a guardian, and a hint.
- `data/creatures.json` — 6 creatures built on real Ozark fauna (channel cat, white bass,
  blind cavefish, grotto salamander, cave crayfish) plus the Warden at the altar.
- `integration/load-assets.js` — web loader mapping each image to its in-game use.

## Verify
`node test/verify-pack.mjs` — checks every hash, the WebP format, the embedded modules,
the 390 ft profile, and that there are exactly 8 ciphers.

## Honest scope
These are photorealistic scene/plate assets (title, loading, level backdrops, texture
plates) — not rigged 3D models. The diver, town geometry, cave and creatures still need
modeling; this pack is the game's face and its design bible for the dive.
