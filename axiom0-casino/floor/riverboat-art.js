// River Run — photorealistic plates for the running-boat game.
// Pure enhancement, fully defensive: any failure here leaves the game exactly as it was.
try {
  const [launch, interior, confluence, captain] = await Promise.all([
    import('./river-plate-launch.js').then(m => m.default),
    import('./river-plate-interior.js').then(m => m.default),
    import('./river-plate-confluence.js').then(m => m.default),
    import('./river-plate-captain.js').then(m => m.default),
  ]);
  const backdrop = document.createElement('img');
  backdrop.id = 'rr-backdrop';
  backdrop.alt = '';
  document.body.prepend(backdrop);
  const hb = document.getElementById('rr-hb');
  if (hb) hb.style.backgroundImage = "linear-gradient(rgba(8,18,22,.88), rgba(8,18,22,.94)), url('" + interior + "')";
  const howard = document.getElementById('rr-howard');
  if (howard) howard.style.backgroundImage = "linear-gradient(rgba(40,4,6,.88), rgba(40,4,6,.92)), url('" + captain + "')";
  const menu = document.getElementById('rr-menu');
  const end = document.getElementById('rr-end');
  let cur = '';
  function sync() {
    const want = (menu && !menu.hidden) ? launch : (end && !end.hidden) ? confluence : '';
    if (want !== cur) { cur = want; if (want) backdrop.src = want; backdrop.style.opacity = want ? '1' : '0'; }
  }
  sync();
  setInterval(sync, 800);
} catch { /* plates unavailable — game unchanged */ }
