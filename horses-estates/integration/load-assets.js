// Blueback Gaming — Horses & Estates asset loader (web build)
// Drop the `horses-estates/` folder into the repo, then:
//   import { HORSES_PACK, preloadPack, sceneArt } from './horses-estates/integration/load-assets.js';
// Paths are relative to this file so the pack can live at any route.

export const HORSES_PACK_BASE = new URL('../', import.meta.url);

export const HORSES_PACK = {
  stallionBlackHero: 'assets/stallion-black-hero.webp',
  clydesdalePairStable: 'assets/clydesdale-pair-stable.webp',
  playerEstate: 'assets/player-estate-stable-livestock.webp',
  missouriChase: 'assets/missouri-horseback-police-chase.webp',
};

export function assetUrl(key) {
  const rel = HORSES_PACK[key];
  if (!rel) throw new Error(`Unknown horses pack asset: ${key}`);
  return new URL(rel, HORSES_PACK_BASE).href;
}

// Preload key art (selection + loading screens). Call once at boot, non-blocking.
export function preloadPack(keys = Object.keys(HORSES_PACK)) {
  return Promise.all(keys.map((key) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ key, ok: true });
    img.onerror = () => resolve({ key, ok: false });
    img.src = assetUrl(key);
  })));
}

// Map a game scene to its art, for the estate / stable / chase screens.
export function sceneArt(scene) {
  return assetUrl({
    'horse-selection': 'stallionBlackHero',
    'stable': 'clydesdalePairStable',
    'estate': 'playerEstate',
    'chase-missouri': 'missouriChase',
  }[scene] ?? 'playerEstate');
}
