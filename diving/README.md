# Blueback Gaming — 3D Diving: Ozark Deep

The **3D diving asset pack** and the game it belongs to: **Ozark Deep**, live at `/dive` (also `/diving`, `/ozarks`, `/ozark-deep`).

Status: **v0.1.0, 2026-12-20. Playable and in the game.** The 3D world is built in code (Blueback 3D Engine on three.js) with real PBR limestone and brick scans, so it renders live in the browser. The images in `assets/` are **in-engine renders** of the game (2048×1152 WebP), not photographs. Use them for title, loading and mission screens.

## The game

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
| `assets/*.webp` | In-engine renders: lake surface, drowned town, cave mouth, cipher chamber, cave monster, paddlefish |
| `data/ozark-deep.json` | Town, treasure, cave graph, ciphers, monsters, physiology settings, payouts |
| `data/missouri-wildlife.json` | Species, sizes, depth bands, counts |
| `integration/load-assets.js` | id → URL map for the renders |
| `ASSET_MANIFEST.json` | Render hashes plus the engine source files |
| `test/verify-pack.mjs` | `node diving/test/verify-pack.mjs` |

Engine source: `axiom0-casino/floor/ozark-dive.{html,js,css}`, `dive-physics.js`, `dive-world.js`, `dive-life.js`.
