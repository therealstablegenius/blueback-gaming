# River Run — KC to the Mississippi

Photorealistic asset pack for a river boat game: **a top-of-the-line speedboat from
Kansas City down the Missouri River to the Mississippi.** A lavish houseboat waits
docked at every major city. You start with **$5,000** and one instruction: stay on
budget. And **avoid Howard** — he runs the river patrol in a black boat with a
spotlight and an unlimited fine book, and three unpaid fines end your run.

## The art (2048×1152 WebP, photorealistic)
| Asset | Scene |
|---|---|
| `assets/kc-speedboat-launch.webp` | The Runner launching out of KC at dawn |
| `assets/houseboat-marina-dusk.webp` | Your houseboat at a river-city marina, dusk |
| `assets/confluence-mississippi.webp` | The confluence — barges, the Arch in the distance |
| `assets/howard-patrol-night.webp` | Howard's patrol boat at night. The spotlight. |

## The game — riverboat/game/ (playable)
`game/index.html` — **River Run**, the full nautical game built on this pack.
HELM VIEW edition: the game is played inside these photoreal plates (helm
cockpit, crossfading legs, interior docks, the Captain for fines) with the
natural chart map on the GPS chartplotter inset. Channel buoys + depth sounder,
barge & pleasure traffic, fuel/dock/repair economics at all 9 cities, delivery
jobs, fog + night legs, no-wake zones, and Howard on patrol (pay or RUN; three
strikes = impound). Plates from this pack dress every situation: helm, launch,
marina, interior (docks), barge (traffic), confluence (the last leg), patrol
night, and the Captain himself when he writes you up.

## High-level set (added same night)
| Asset | Scene |
|---|---|
| `assets/helm-gps-run.webp` | First-person helm, GPS chartplotter, throttles up |
| `assets/houseboat-interior.webp` | Inside the houseboat — the dock screen |
| `assets/barge-encounter-dusk.webp` | Fifteen-barge tow at dusk, giving way |
| `assets/howard-the-captain.webp` | Howard himself: dawn, coffee, fine book |

Each `.webp` also ships as an embedded data-URI JS module (`assets/<id>.js`,
decode-verified, identical SHA-256). Hashes in `ASSET_MANIFEST.json`.

## The game data
- `data/river-route.json` — 9 stops by real river mile, KC (365) to the confluence (0):
  Lexington, Glasgow, Boonville, Jefferson City, Hermann, Washington, St. Charles,
  the Arch Slip. Every city has its named houseboat, dock fee, and fuel price.
- `data/budget-and-howard.json` — the budget system (fuel burn at cruise vs full send,
  dock fees, repairs, delivery income) and Howard: patrol AI, detection, the fine
  schedule, and how to escape him.
- `data/boats.json` — the Blueback Runner, the houseboat network, river hazards.
- `integration/load-assets.js` — web loader mapping each plate to its in-game use.

## Verify
`node test/verify-pack.mjs`

## Honest scope
Photorealistic plates + complete design data — not a built boat sim yet.
