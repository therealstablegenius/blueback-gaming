// All eight scheduled evenings are in Central Standard Time (UTC−06).
// Act I is live on deployment. Act II opens Dec 24 at 19:00 in Kansas City.
const second = Date.parse('2026-12-24T19:00:00-06:00');
const day = 86_400_000;
export function actWindow(now = Date.now()) {
  const open = Math.max(1, Math.min(9, 2 + Math.floor((now - second) / day)));
  return { open, next: open < 9 ? second + (open - 1) * day : null, now };
}

// The clock and the module requests use the same decision.
export function sh9Release(path: string, now = Date.now()) {
  if (!path.startsWith('/slaughterhouse9/')) return null;
  const info = actWindow(now);
  if (path === '/slaughterhouse9/release.json') return { status: 200, body: JSON.stringify(info) };
  const file = path.slice('/slaughterhouse9/'.length);
  const act = /^act-([1-9])\.js$/.exec(file) || /^blueback-([1-9])\.json$/.exec(file) || /^questions-([1-9])\.json$/.exec(file);
  const first: Record<string,number> = {
    'index.html': 1, 'player.js': 1, 'sound.js': 1, 'screen.css': 1,'crew.js':1,'crew.css':1,
    'geo.js':1, 'corridor.js':1, 'kc-data.json':1, 'atlas.js':1, 'radio.js':1,
    'fight.js':1,'infected.js':1,'people.js':1,'pool.js':1,'people.json':1,
    'estate-ledger.js':9,'manor.js':9,'manor-world.js':9,'manor-tv.js':9,'manor-lineup.js':9,'manor-program.mp4':9,'manor-roads.js':9,'manor.css':9,
    'estate.js':9,'estate.css':9,'wildlife.js':1,'wildlife.json':1,'fauna.js':1,'blueback.js':1,'cinema.js':1,
    'street.js': 1, 'run.js': 1, 'cave-kit.js': 2, 'hangar-kit.js': 1, 'hangar-flight.js': 9
  };
  const required = act ? Number(act[1]) : Object.hasOwn(first,file) ? first[file] : Infinity;
  if (required <= info.open) return null;
  return { status: 404, body: '{"error":"Unavailable"}' };
}
