// River Run — art loader. Web builds: title/backdrop plates from PHOTO_ASSETS
// (.webp). Text-only hosts: import the embedded modules (data: URIs).
export const PHOTO_ASSETS = {
  launch:     { src: 'assets/kc-speedboat-launch.webp',    use: 'title screen, KC departure' },
  houseboat:  { src: 'assets/houseboat-marina-dusk.webp', use: 'houseboat dock screen, every city' },
  confluence: { src: 'assets/confluence-mississippi.webp', use: 'finale approach plate, win screen' },
  howard:     { src: 'assets/howard-patrol-night.webp',    use: 'Howard pursuit / warning plate, game over' },
};
export function preloadRiverArt(base = '') {
  return Promise.all(Object.values(PHOTO_ASSETS).map(a => new Promise((res) => {
    const img = new Image(); img.onload = () => res({ ...a, ok: true }); img.onerror = () => res({ ...a, ok: false }); img.src = base + a.src;
  })));
}
