# Blueback Gaming — Truth and I-70

Photorealistic **realistic-highway** asset pack for **Truth and I-70**: haul I-70 across Missouri for Truth Logistics, Kansas City to St. Louis, where every weigh station checks your record against the truth (AXIOM0 evidence rules).

Status: **concept assets ready for integration** (v0.1.0, 2026-12-20). Photorealistic scene/reference assets (2048×1152 WebP) — title, garage, weigh-station and chase screens, and 3D environment reference. Not rigged 3D models yet.

## Assets

| File | Subject | In-game use |
|---|---|---|
| `assets/i70-missouri-key-art.webp` | I-70 East at sunset, mile 117, Arch on horizon | Title / key art / loading |
| `assets/truth-logistics-rig-i70.webp` | Truth Logistics black-and-gold semi, side profile | Player rig selection, livery reference |
| `assets/i70-weigh-station-missouri.webp` | Missouri I-70 weigh station, Highway Patrol CVE | Weigh-station / truth-checkpoint node |
| `assets/i70-night-chase-columbia.webp` | Night rain chase, I-70 Columbia Exits 126/127 | Chase stage key art, night/weather reference |

Hashes: `ASSET_MANIFEST.json` — verify with `node test/verify-pack.mjs`.
Route data (8 segments, KC → St. Louis, ~250 Missouri miles): `data/i70-route-missouri.json`.
Signage is clean: real carrier, truck stop and store names that came out of image generation were replaced on 2026-12-22 with Truth Logistics, Blueback Freight, Truth Ave and generic fuel / truck-stop signs. Missouri place names, highway signs and the Highway Patrol stay, since they are public places and agencies.

## Integration

```js
import { preloadPack, sceneArt } from './truth-and-i70/integration/load-assets.js';
await preloadPack();
document.querySelector('#title').src = sceneArt('title');
```

## Git

Pushed to `therealstablegenius/blueback-gaming` as top-level `truth-and-i70/`, alongside `horses-estates/`. Feeds the existing I-70 run (`axiom0-casino/floor/i70.js`, `i70-exits.js`) and Truth Ave stops — art and route data only, no changes to the working game code.

## Git form

GitHub carries each asset as an embedded data-URI module (`assets/<id>.js`, the repo's portrait pattern) because the connector push is UTF-8 only — import it and use it as an `<img>` src or a Three.js texture source. The full-size `.webp` files stay in the local pack and match the same SHA-256 hashes in the manifest.
