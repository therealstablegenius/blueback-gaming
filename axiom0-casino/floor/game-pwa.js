// Registers this page alone. If it fails, the game still plays online.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/casino-floor/game-sw.js', { scope: location.pathname }).catch(() => {});
