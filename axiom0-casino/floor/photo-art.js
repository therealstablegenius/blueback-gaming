'use strict';
/**
 * Photorealistic art layer (specs/10-photoreal-assets.md).
 * Additive and fail-safe: finds <img data-photo="./photo-*.js"> tags, loads the
 * embedded data-URI module for each, and only then unhides the image. If a
 * module fails to load, the image stays hidden and the page is exactly as it
 * was before this layer existed. No game state, no game logic, no records.
 * Disable per page with ?photo=off.
 */
(async () => {
  try {
    if (new URLSearchParams(location.search).get('photo') === 'off') return;
    const imgs = document.querySelectorAll('img[data-photo]');
    await Promise.all([...imgs].map(async (img) => {
      try {
        const mod = await import(img.dataset.photo);
        if (typeof mod.default === 'string' && mod.default.startsWith('data:image/')) {
          img.src = mod.default;
          img.hidden = false;
        }
      } catch { /* art is decoration; a missing module must never break the page */ }
    }));
  } catch { /* same fail-safe rule */ }
})();
