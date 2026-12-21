// Slider Run — paraglider art loader. Web builds: feed title/backdrop/texture
// plates from PHOTO_ASSETS (.webp). Text-only hosts: import the embedded
// modules instead (data: URIs), e.g. import launch from './photo-launch.js'.
export const PHOTO_ASSETS = {
  launch:  { src: 'assets/kc-launch-golden-hour.webp',  use: 'title screen, Leg 1 briefing' },
  cockpit: { src: 'assets/cockpit-i70-gps.webp',       use: 'HUD reference plate, GPS/vario deck art' },
  stl:     { src: 'assets/stl-arch-whitecastle.webp',  use: 'St. Louis arrival plate, Leg 1 ending' },
  kcDusk:  { src: 'assets/kc-return-bbq-dusk.webp',     use: 'return leg briefing, Leg 2 ending' },
};
export function preloadFlightArt(base = '') {
  return Promise.all(Object.values(PHOTO_ASSETS).map(a => new Promise((res) => {
    const img = new Image(); img.onload = () => res({ ...a, ok: true }); img.onerror = () => res({ ...a, ok: false }); img.src = base + a.src;
  })));
}
