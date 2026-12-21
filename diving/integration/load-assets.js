// 3D Diving Assets — The Sunken Town (390 ft). Loader for the photorealistic pack.
// In a web build, import this and feed scene backdrop / loading-screen / texture
// planes from PHOTO_ASSETS. The .webp files load directly; in hosts that only
// ship text (like the blueback-gaming GitHub flow), import the embedded module
// instead:  import sunkenTown from './photo-sunken-town.js'  (a data: URI).
export const PHOTO_ASSETS = {
  surface:  { src: 'assets/ozarks-lake-surface-descent.webp', use: 'title / loading screen, surface hub backdrop' },
  town:     { src: 'assets/sunken-town-390ft.webp',           use: 'the town at 390 ft — backdrop plate, level card' },
  cave:     { src: 'assets/cave-mouth-creatures.webp',        use: 'cave mouth approach plate, creature reveal' },
  chamber:  { src: 'assets/cipher-chamber-golden.webp',       use: 'cipher chamber plate, objective / victory screen' },
};
export function preloadDivingArt(base = '') {
  return Promise.all(Object.values(PHOTO_ASSETS).map(a => new Promise((res) => {
    const img = new Image(); img.onload = () => res({ ...a, ok: true }); img.onerror = () => res({ ...a, ok: false }); img.src = base + a.src;
  })));
}

// In-engine renders of the playable game, Ozark Deep (/dive): id → path in this pack.
export const ENGINE_RENDERS = Object.freeze({
  'lake-surface-ozarks': 'assets/lake-surface-ozarks.webp',
  'drowned-town-main-street': 'assets/drowned-town-main-street.webp',
  'cave-entrance-390ft': 'assets/cave-entrance-390ft.webp',
  'cave-chamber-cipher': 'assets/cave-chamber-cipher.webp',
  'cave-monster': 'assets/cave-monster.webp',
  'paddlefish-and-timber': 'assets/paddlefish-and-timber.webp',
});
