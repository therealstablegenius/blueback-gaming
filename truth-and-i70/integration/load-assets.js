// Blueback Gaming — Truth and I-70 realistic-highway asset loader (web build)
//   import { I70_PACK, preloadPack, sceneArt } from './truth-and-i70/integration/load-assets.js';

export const I70_PACK_BASE = new URL('../', import.meta.url);

export const I70_PACK = {
  i70KeyArt: 'assets/i70-missouri-key-art.webp',
  truthRig: 'assets/truth-logistics-rig-i70.webp',
  weighStation: 'assets/i70-weigh-station-missouri.webp',
  nightChaseColumbia: 'assets/i70-night-chase-columbia.webp',
};

export function assetUrl(key) {
  const rel = I70_PACK[key];
  if (!rel) throw new Error(`Unknown Truth and I-70 asset: ${key}`);
  return new URL(rel, I70_PACK_BASE).href;
}

export function preloadPack(keys = Object.keys(I70_PACK)) {
  return Promise.all(keys.map((key) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ key, ok: true });
    img.onerror = () => resolve({ key, ok: false });
    img.src = assetUrl(key);
  })));
}

export function sceneArt(scene) {
  return assetUrl({
    'title': 'i70KeyArt',
    'garage': 'truthRig',
    'weigh-station': 'weighStation',
    'chase-columbia': 'nightChaseColumbia',
  }[scene] ?? 'i70KeyArt');
}
