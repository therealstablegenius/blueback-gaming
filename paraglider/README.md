# Slider Run — Paraglider: KC to St. Louis and Back

Photorealistic asset pack for a paraglider game with a Missouri appetite:
**fly KCMO → St. Louis for White Castle sliders** (Kansas City doesn't have one),
**then fly St. Louis → KCMO for barbecue.** GPS-tracked cross-country over the real
I-70 corridor, with a full trick book.

## The art (2048×1152 WebP, photorealistic)
| Asset | Scene |
|---|---|
| `assets/kc-launch-golden-hour.webp` | Launch over the KC bluffs, skyline + Missouri River |
| `assets/cockpit-i70-gps.webp` | First-person cockpit: vario + GPS deck, I-70 far below |
| `assets/stl-arch-whitecastle.webp` | The Arch arrival, White Castle landing target below |
| `assets/kc-return-bbq-dusk.webp` | Dusk return into KC, barbecue smoke over the city |

Each `.webp` also ships as an embedded data-URI JS module (`assets/<id>.js`,
decode-verified to the identical SHA-256) — the blueback-gaming text-host pattern.
Hashes in `ASSET_MANIFEST.json`.

## The game data
- `data/route-gps.json` — both legs with 11 real GPS waypoints down the I-70 corridor
  (KC bluffs → Independence → Odessa → Boonville river crossing → Columbia → Kingdom
  City → Warrenton → Wentzville → St. Charles → the White Castle by the Arch), GPS
  breadcrumb tracking, track-quality scoring, ghost replays.
- `data/tricks.json` — the full trick book, 14 moves from Big Ears to Infinity
  Tumbling, with difficulty and points.
- `data/flight-model.json` — wing numbers, thermal/ridge/wind model (westerlies help
  you east and fight you home), controls, scoring.
- `integration/load-assets.js` — web loader mapping each plate to its in-game use.

## Verify
`node test/verify-pack.mjs`

## Honest scope
Photorealistic scene plates + complete game design data — not a built flight sim yet.
The wing, terrain and sky get modeled/flown from these plates and this data.
