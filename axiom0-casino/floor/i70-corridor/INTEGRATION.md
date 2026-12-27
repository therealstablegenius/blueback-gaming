# KCMO–STL Corridor — Integration Note

Built 2026-12-27 by the KCMO–STL Expansion Agent; pushed to main in
six sequential groups under Howard's GO (2026-12-27 01:33 CST),
R8 pattern: one writer, no force-push, read-back verified.
Deployment to bluebackgaming.com runs separately as a release-pass
stage — this package is code + data, not a live deploy.

## What the corridor is

One shared dataset + one deterministic traffic population for the
whole Kansas City ↔ St. Louis run, built on the existing SimKit
standards library and the shared-maps conventions — no new dialects.

- `floor/i70-corridor/corridor-data.js` — THE dataset: length
  250.06 mi (MoDOT measured centerline via `floor/i70-route.js`),
  27 towns, 4 rest stops, speed zones, helpers. I-70 Run and the
  corridor both draw from it; the module should re-export
  `i70-route.js`/`i70-exits.js` values instead of the transcribed
  town table when the I-70 Run wiring pass lands (single source,
  noted in the file header).
- `floor/i70-corridor/corridor-landmarks.js` — 20 verified landmarks
  (14 STL, 6 corridor), each with source + 2026-12-27 check date.
- `floor/i70-corridor/corridor-traffic.js` — the 1,000-driver
  population (SoA typed arrays, fixed 1/60 step, seeded streams,
  IDM following, deterministic lane changes, endpoint-only
  recycling, dead-reckoning mapping). Citizens are statistical
  semi-souls, wake-on-talk at stops and endpoints only — never
  described as sentient or living anywhere in code or docs.
- `floor/i70-corridor/corridor-items.js` + `items-ledger-seed.json`
  — the item system: taxonomy (4 categories, 24 types), seeded
  placement engine, append-only ledger with dedupe keys and a
  category rotation for the separate daily +500 job. First batch:
  760 items (signs 480, animals 144, roadside 106, aircraft 30).
  No Mayor Lucas billboard exists in the taxonomy, in any
  category, ever (battery-asserted).
- `floor/i70-corridor/corridor-config.js` — frozen spec sheet
  v1.0.0, document hash `55c7a8f7`, tolerance table pinned by the
  battery (`tests/test-corridor.mjs`, 37 checks green; traffic
  determinism hash `7d911ec2`; measured step cost ≈0.41–0.43 ms
  per step for 1,000 drivers; dead-reckoning update cut 96.0%).
- `floor/i70-corridor/i70-run-upgrade.js` — the I-70 Run binding
  (dataset unification + traffic-car adapter). NOT wired into
  `floor/i70.js`; that is the I-70 Run owner's Release Cue pass.
  Grade, honestly: dataset binding Grade 2-ready; the game's core
  loop stays Grade 0 (variable-dt rAF, Math.random spawner —
  i70.js lines ~309–311, ~572–596) until that wiring pass lands.
- `floor/i70-corridor/cab-adapter.js` — SemiCabDevKit integration
  (Howard's dev-kit cab, hand-delivered 2026-12-27, source kept
  verbatim outside this package). Feeds cluster/telemetry/
  diagnostics/HUD from real Kenworth Triple Bottom rig state,
  replaces the telemetry Math.random jitter with a seeded source,
  and logs cab inputs for deterministic replay. Battery:
  `tests/test-cab-adapter.mjs`, 20 checks green against the real
  rig class. Screen truth table lives in the adapter
  (SCREEN_FEED_STATUS): cluster/telemetry/diagnostics/HUD real
  via adapter, center-nav adapter-ready but demo-drawn, LiDAR
  demo (no perception feed exists — named, not dressed up).
  BUILD REQUIREMENT from Howard's wiring notes: the cab source
  imports Three.js from the unpkg CDN; the casino build must
  vendor the Three.js module into the asset set.

SimKit landing note: `floor/simkit-replay.js` and
`floor/simkit-dead-reckoning.js` land flat in `floor/` with this
package (repo convention) and bind the existing
`floor/simkit-core.js` — the full corridor battery was re-run
green against the floor core bytes before pushing. No duplicate
core was landed.

## Docking — Kansas City end (exists today)

The shared-maps layer (`mandingo-wave/player-3d/shared-maps/`)
already defines the one ENU origin: downtown KC
(39.0997, −94.5786, ground 273.50 m NAVD88), and `packages/kc3d/`
carries the landmark anchor table. The corridor's mile 0
(39.10888, −94.60740, from the MoDOT route) sits ~2.9 km west of
that origin — inside the KC3D surface. Docking rule: corridor
vehicles hand off to KC3D at mile 0 as DWELL (city endpoint);
corridor state stays in corridor coordinates (metres along route)
and converts through the shared-maps `geo` module when a surface
needs ENU. No second origin, ever.

## Docking — St. Louis end (the integration point)

The STL map expansion has NOT landed on repo main as of this push
(main head `197af955` before the corridor groups). The apparent
expansion vehicle, `reserve/missouri-living-map-125k-20261227`,
is an ACTIVE branch: its tip moved from `b304f7c7` to `079cdd2f`
between checks on 2026-12-27 (~01:20 → ~01:27 CST). Its tree
contents were not inspected from this seat (a blobless clone
tripped an execution-risk block; no git commands were run inside
it) — no map data from it is invented or assumed here. Pre-existing
Dec 25 STL branches: `stl-nights` (`ff7a60a5`),
`live-feeds/stl-usgs-stage-20261225` (`3e3099fd`),
`realism/stl-sixth-canopy-20261225-2347` (`7e66a638`); sibling
reserve branch `reserve/i70-cdl-two-campus-20261227` (`1c1bd80f`).

The corridor therefore anchors STL at its own surveyed endpoint
(38.64583, −90.17852, the Arch riverfront, ENU z 138.0 m) and the
landmark table is keyed by stable ids (`stl-arch`, …) so the
expansion can bind its meshes to the same ids when it lands.
When it lands: (1) confirm its STL origin against `stlEnuOrigin`;
(2) bind landmark ids; (3) hand off corridor vehicles at mile
250.06 exactly as at the KC end.

## Two defects the battery caught (kept honest)

1. The first car-following model (threshold braking) deadlocked
   bumper-to-bumper below its own release gap — traffic froze near
   the KC endpoint. Replaced with IDM (Treiber), whose desired-gap
   term guarantees release; mean corridor speed then measured
   24.5 m/s with conservation intact.
2. The item ledger's first dedupe key collided on herd animals
   sharing a mile marker; offsetM joined the key (neighbours are
   legal, blind duplicates are not). Blind re-append is refused
   by name in `appendBatch`.

## Grade statement

Corridor dataset + traffic + items: Grade 2 (deterministic,
config-controlled, battery-proven; Grade 3 needs the live surfaces
wired and Howard's play verdict). Cab adapter: Grade 1 dev-kit
integration layer over Grade 2 rigs. I-70 Run core: Grade 0
before AND after this push — the binding is landed, the game's
loop is untouched (see i70-run-upgrade.js).
