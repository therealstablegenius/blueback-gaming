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
    const params = new URLSearchParams(location.search);
    if (params.get('photo') === 'off') return;
    const imgs = document.querySelectorAll('img[data-photo]');
    await Promise.all([...imgs].map(async (img) => {
      try {
        // London uses its own locally served, compressed concept art. Never
        // fall back to the Missouri highway if the London asset fails.
        if ((params.get('city') || document.querySelector('meta[name="bb-store"]')?.content || '').toLowerCase() === 'ldn' && img.dataset.ldnPhoto) {
          img.alt = img.dataset.ldnAlt;
          img.src = img.dataset.ldnPhoto;
          await img.decode();
          img.hidden = false;
          const caption = document.getElementById(img.dataset.ldnCaption);
          if (caption) caption.hidden = false;
          return;
        }
        // The werewolf tour cities have no Missouri highway in them: no hero photo until each has its own art.
        if (['dxb', 'cpt', 'tyo', 'anc'].includes((params.get('city') || document.querySelector('meta[name="bb-store"]')?.content || '').toLowerCase())) return;
        const mod = await import(img.dataset.photo);
        if (typeof mod.default === 'string' && mod.default.startsWith('data:image/')) {
          img.src = mod.default;
          img.hidden = false;
        }
      } catch { /* art is decoration; a missing module must never break the page */ }
    }));
  } catch { /* same fail-safe rule */ }
})();
