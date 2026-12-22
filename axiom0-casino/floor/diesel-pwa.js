// Installable, offline-capable Start Yo Diesel. If this fails the game still plays online.
if ('serviceWorker' in navigator) (async () => {
  try {
    await navigator.serviceWorker.register('/casino-floor/diesel-sw.js', { scope: '/casino-floor/diesel.html' });
    const reg = await navigator.serviceWorker.ready;
    setTimeout(() => {
      const urls = [location.pathname, ...performance.getEntriesByType('resource').map((r) => r.name)].filter((u) => new URL(u, location.href).pathname.startsWith('/casino-floor/'));
      reg.active?.postMessage({ t: 'keep', urls: [...new Set(urls)] });
    }, 4000);
  } catch { /* private mode or blocked: online play only */ }
})();
