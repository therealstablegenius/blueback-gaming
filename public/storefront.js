// Blueback Gaming — Storefront (2026-12-27): device auto-detection for the
// storefront section only. Touch devices get the touch note (every floor game
// carries a phone HUD); other devices get the keyboard/controller note.
(function () {
  var sf = document.getElementById('storefront');
  if (!sf) return;
  var touch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (touch) sf.classList.add('sf-touch');
})();
