// [BUILD-COMPLETED: boot watchdog — if the module itself never runs
//  (e.g. an esm.sh import failure), say so in the mission panel instead
//  of leaving "Loading regional survey..." up forever.]
setTimeout(() => {
  if (window.__africaBooted) return;
  const mt = document.getElementById('mission-text');
  if (!mt) return;
  if (window.__africaSceneLive) {
    mt.textContent = 'Scene is live — some systems are still starting. If this persists, reload.';
  } else {
    mt.textContent = 'Still loading — a network resource (esm.sh) may be unreachable. Check the connection and reload.';
  }
  console.error('[Africa] Boot watchdog: main loop not live after 15s (sceneLive=' + Boolean(window.__africaSceneLive) + ').');
}, 15000);
  
