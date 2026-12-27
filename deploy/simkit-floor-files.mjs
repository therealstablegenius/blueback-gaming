// Shared SimKit browser modules required by the barber, court, truck,
// KC living city and airport consumers. Explicit allowlist: do not ship
// source-only, retired, or unapproved files with a wildcard.
export const SIMKIT_FLOOR_FILES = Object.freeze([
  'court-cases.js',
  'court-offences.js',
  'court-people.js',
  'kc3d-barber.js',
  'kc3d-citizen-link.js',
  'kc3d-court.js',
  'kc3d-report.js',
  'kc3d-simkit.js',
  'kc3d-standing.js',
  'kc3d-swim.js',
  'kc3d-tunnels.js',
  'kc3d-works.js',
  'kmkc-ambience.js',
  'kmkc-scenarios.js',
  'simkit-aviation.js',
  'simkit-barber.js',
  'simkit-dump.js',
  'simkit-dynamics.js',
  'simkit-rig.js',
  'simkit-swim.js',
]);

// Existing public route aliases already resolve to these entry pages. Include
// their runtime closure, but leave unreferenced experiments/source-only files out.
export const SIMKIT_ROUTE_FILES = Object.freeze([
  'court-3d.html',
  'court-3d.css',
  'court-3d.js',
  'court-3d-core.js',
  'dump-sim.html',
  'dump-sim-page.js',
  'dump-sim.js',
  'kc3d-tickets.js',
  'kc3d-tickets-catalog.js',
]);
