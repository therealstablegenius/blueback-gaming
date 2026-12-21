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

---

# Playable now: Ozark Deep (`/dive`)

The game built from this pack is **live in Blueback**. Your photoreal art is in it: the surface key art is the title screen backdrop, the sunken-town plate appears when you reach main street, the cave-mouth plate when you enter the cave, and the golden-chamber plate when the gate opens and on the escape screen. The `.webp` files are restored from their embedded modules (same SHA-256), so `verify-pack.mjs` can check both.

**Where the game differs from the design docs above (so you can choose):** in the game the town sits at **150 ft** and the cave at **390 ft** below it, as you described in chat ("dive to the town… then 390 feet down you find an underwater cave"); `dive-profile.json` puts the town at 390 ft. All 8 ciphers are in the cave chambers; `golden-ciphers.json` places 5 in town and 3 in the cave. The monsters are giant blind cavefish that chase you; `creatures.json` has gentler fauna and the Warden. Say which version you want and I'll line them up.

## Ozark Deep — the game

Cipher Hollow Lake is a fictional lake in the real Missouri Ozarks. In 1931 it drowned the town of Cipher Hollow.

- **150 ft: the town.** Bank vault, store safe, church, schoolhouse, hotel and mill, each with treasure (E).
- **390 ft: the bluff and the cave.** A karst cave in Ozark limestone. The way in collapses behind you. Eight **golden ciphers** open the gate out.
- **The things in the dark.** Giant blind cavefish that hunt you and say *"When I get you, I'm gonna eat you."* Shine the dive light at them. Three bites and they get you.
- **Decompression.** A Bühlmann ZHL-16C nitrogen + helium model (gradient factor 85%). Gases switch automatically: travel air, trimix 10/50 and EAN50. The computer shows your ceiling, stops, time to surface and ascent rate. Break the ceiling or rise faster than 30 ft/min and you're bent. Simplified for play. Never use it to plan a real dive.
- **Missouri wildlife.** Ten fish species (largemouth and smallmouth bass, bluegill, black crappie, walleye, channel and flathead catfish, paddlefish, longnose gar, lake sturgeon). Also snapping turtles, sliders, Ozark hellbenders, crayfish and mussels; Ozark cavefish and grotto salamanders in the cave; deer, wild turkeys, a heron and a bald eagle on the shore.
- **Ezmerelda** is your dive buddy on comms. She calls you by your Blueback name and talks you through the town, the cave, the collapse and every deco stop.
- **Tied into Blueback.** Payouts go into the shared Blueback save as AfroKoin (AFK) play credits: up to 610 AFK of treasure, 480 for the ciphers and 200 for a clean decompression. The Ledger Run story in Blueback Estates ends by sending you here. The game is linked from the hallway, the estates menu and the manual.

## Files

| Path | What |
|---|---|
| `assets/<render>.webp` | In-engine renders (`engineRenders` in the manifest): lake surface, drowned town, cave mouth, cipher chamber, cave monster, paddlefish |
| `data/ozark-deep.json` | Town, treasure, cave graph, ciphers, monsters, physiology settings, payouts |
| `data/missouri-wildlife.json` | Species, sizes, depth bands, counts |
| `integration/load-assets.js` | `PHOTO_ASSETS` (the photoreal art) and `ENGINE_RENDERS` (in-engine renders) |
| `ASSET_MANIFEST.json` | Photoreal art hashes, in-engine render hashes, engine source files |
| `test/verify-pack.mjs` | `node diving/test/verify-pack.mjs` |

Engine source: `axiom0-casino/floor/ozark-dive.{html,js,css}`, `dive-physics.js`, `dive-world.js`, `dive-life.js`.
