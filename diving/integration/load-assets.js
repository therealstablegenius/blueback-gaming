// Ozark Deep asset pack: id → URL of each render, for title, loading and mission screens.
// The game itself is live at /dive (axiom0-casino/floor/ozark-dive.html); these are its in-engine renders.
export const DIVING_ASSETS = Object.freeze({
  'lake-surface-ozarks': 'diving/assets/lake-surface-ozarks.webp',
  'drowned-town-main-street': 'diving/assets/drowned-town-main-street.webp',
  'cave-entrance-390ft': 'diving/assets/cave-entrance-390ft.webp',
  'cave-chamber-cipher': 'diving/assets/cave-chamber-cipher.webp',
  'cave-monster': 'diving/assets/cave-monster.webp',
  'paddlefish-and-timber': 'diving/assets/paddlefish-and-timber.webp',
});
export function divingAsset(id, base = '/') { const p = DIVING_ASSETS[id]; if (!p) throw new Error('unknown diving asset ' + id); return base + p; }
