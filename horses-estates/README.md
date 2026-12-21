# Blueback Gaming — Horses, Stables & Estates

Photorealistic horse / stable / livestock asset pack for Blueback Gaming player estates, plus the **Horseback Police Chase — Across Missouri** mode.

Status: **concept assets ready for integration** (v0.1.0, 2026-12-20). These are photorealistic reference/scene assets (2048×1152 WebP) for selection screens, estate and stable scenes, mission and loading screens, and as reference for future rigged 3D models in the Blueback 3D Engine. They are not rigged 3D models yet.

## Assets

| File | Subject | In-game use |
|---|---|---|
| `assets/stallion-black-hero.webp` | Black stallion, full body | Horse selection, hero mount, chase reference |
| `assets/clydesdale-pair-stable.webp` | Clydesdale pair at luxury stable | Stable scene, draft-horse selection |
| `assets/player-estate-stable-livestock.webp` | Estate, stable, Angus cattle, goats, chickens, pond, Ozarks | Estate overview, map node, loading screen |
| `assets/missouri-horseback-police-chase.webp` | Missouri Highway Patrol mounted chase, Missouri River | Chase mode key art, mission screen |

Hashes and dimensions: `ASSET_MANIFEST.json` (verify with `node test/verify-pack.mjs`).

## Game data

- `data/horses.json` — breeds and stats: Black Stallion (speed/chase), Clydesdale (strength/estate work), Missouri Fox Trotter (stamina, state breed — art pending), Patrol Mount (pursuer AI); plus estate livestock (Black Angus, goats, chickens).
- `data/chase-missions-missouri.json` — 8-stage chase across Missouri: Kansas City → Hermann/Missouri River → Columbia → Ozarks/Branson → Springfield → Hannibal → St. Joseph → St. Louis, heat 1–5, stamina/swap-mount rule at stable nodes.

## Integration (web build)

```js
import { preloadPack, sceneArt } from './horses-estates/integration/load-assets.js';
await preloadPack();
document.querySelector('#estate').src = sceneArt('estate');
document.querySelector('#chase').src  = sceneArt('chase-missouri');
```

## Git

Pushed to `therealstablegenius/blueback-gaming` as top-level `horses-estates/` (Howard approved 2026-12-20). Feeds the existing Blueback Estates world (`axiom0-casino/floor/estates-data.js`, `estate-world.js`) — art and game data only, no changes to working game code. Committed from a clean worktree at origin/main so no unrelated working-tree changes were included.

## Git form

GitHub carries each asset as an embedded data-URI module (`assets/<id>.js`, the repo's portrait pattern) because the connector push is UTF-8 only — import it and use it as an `<img>` src or a Three.js texture source. The full-size `.webp` files stay in the local pack and match the same SHA-256 hashes in the manifest.
