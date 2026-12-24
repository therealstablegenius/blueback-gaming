# AXIOM0 Kansas City Digital Twin: civil simulation kernel V1

A small simulation base for Blueback Gaming's Kansas City 3D world. It handles map coordinates, directed roads, fixed-step vehicle motion and archived NASA POWER weather. It has no dependencies.

This is independent work. It uses public NASA POWER data and takes the idea of named, repeatable checks from NASA-STD-7009B. It is not NASA or SpaceX software. It is not affiliated with, endorsed by or certified by either, and it does not claim to comply with any standard. It is not calibrated to real traffic.

## Run it

Node 20 or later.

```
node --test tests/kernel.test.mjs
python3 -m http.server 8080     # then open http://localhost:8080/examples/demo.html
```

The demo's streets are synthetic and labelled so on screen. They are not Kansas City streets and the demo is not the game map.

## Use it

```js
import { LocalFrame, RoadNetwork, CitySimulation, terrainGrid, fetchPOWER, sceneEnvironment, applyVehicleTransforms } from './src/index.mjs';

const frame = new LocalFrame([-94.5786, 39.0997, 0]);              // longitude, latitude, ellipsoidal height in metres
const roads = new RoadNetwork(geojson, { frame, source, revision, terrain: terrainGrid(grid) });
const sim = new CitySimulation(roads, { hz: 60, scenarioEpochMs: Date.UTC(2025, 10, 1) });
sim.addVehicle({ id: 'npc-001', route: ['road-1', 'road-2'] });

const state = sim.advance(seconds);                                // once per frame
applyVehicleTransforms(sim.snapshot(state.alpha), meshes);         // Three.js objects, no renderer import

const weather = await fetchPOWER({ start: '20251101' });           // once, never per frame
sceneEnvironment(weather, Date.UTC(2025, 10, 1, 18));
```

## How it behaves

- **Coordinates:** X is east, Y is up, Z is south, in metres, from the WGS84 ellipsoid. A height that was not supplied stays `null`.
- **Terrain:** grid values must already be local metres (`LOCAL_ENU_METERS`). Outside the grid, or next to a missing value, the height is `null`.
- **Roads:** GeoJSON LineStrings, one direction each. Each needs a unique `id` and `properties.from`, `to` and `speedMps`. A turn is allowed only if the road lists the next road's id in `properties.next`. This field is an addition in this version, because sharing a node is not permission to turn. Source and revision are required.
- **Time:** 60 steps a second, whatever the frame rate. One call runs at most 15 steps (a quarter of a second). Time beyond that is dropped and reported in `droppedSeconds`.
- **Vehicles:** accelerate, follow their route, slow for lower limits, keep a gap behind the vehicle ahead on their own route, and stop at the end. There are no lane changes, tyre physics, cross traffic, pedestrians or signals.
- **Weather:** NASA values keep their original units. Each hourly value applies to its own hour only. Fill values, impossible values, unexpected units and times outside the record are `null`. `artistic` settings are display choices, not measured brightness. Sun position is computed, not NASA data.
- **Rendering:** a vehicle with unknown height is hidden unless you pass `preview: true`.
- **Worker:** `src/worker.mjs` can run the simulation in a Web Worker. Its message handling is tested in Node, and it has been started once in a Chromium worker.

## Tests

`TEST-RESULTS.txt` is the output of a real run.

| Gate | Checks |
| --- | --- |
| GEO-01 | WGS84 constants, known points, axis directions, round trips |
| GEO-02 | No default ground height |
| MAP-01 | Source and revision required; bad roads and connections rejected |
| SIM-01 | Same result at 15, 30, 60, 120 and 144 fps and with uneven frames |
| SIM-02 | Input checks, bounded catch-up, dropped time reported |
| TRA-01 | Two cars on one road keep their spacing for 40 s |
| ENV-01 | Archived NASA response: hash, UTC hours, units, values |
| ENV-02 | Bad readings stay unknown |
| REN-01 | Unknown-height objects hidden unless in preview |
| SUN-01 | Computed sun height against US Naval Observatory times for one day |
| ALN-01 | Game map conversion round trips |
| WRK-01 | Worker messages give the same simulation |

ENV-01 checks a response that was really downloaded on December 24, 2026 (UTC). The test itself runs offline.

## Fit with the Kansas City 3D map

The game map uses a flat projection about 39.1068, -94.5558, with y = 0 at 225 m elevation. The kernel uses a true tangent frame. Both have X east and Z south. The difference, measured at 12,994 points across the map grid with `node tools/measure-alignment.mjs`:

| Distance from the anchor | Largest horizontal difference | Largest drop below the map's flat y = 0 |
| --- | --- | --- |
| 1 km | 0.07 m | 0.07 m |
| 2 km | 0.31 m | 0.31 m |
| 5 km | 1.84 m | 1.96 m |
| 10 km | 7.37 m | 7.83 m |
| 20 km | 29.56 m | 31.44 m |
| Map corner, 38 km | 85.65 m | 113.67 m |

These are differences between two coordinate systems, not errors in where streets are drawn. The drop is the Earth's curvature. Do not mix the two systems without converting. `gameFrame()` converts both ways through longitude and latitude.

**The map's vertical datum is unverified.** Its terrain tiles do not state one. US source data is usually NAVD88. If that holds here, NOAA's GEOID18 value at the anchor is -32.535 m. You must pass that number in yourself; without it, converted heights stay `null`. One value is used for the whole map, though the real one varies.

With `?twin=1`, `/kc-3d` uses this kernel's clock and weather code only. It does not use kernel coordinates, so ground heights and street positions are the map's own.

## Not validated

- Coordinate accuracy across the city, or full terrain
- Intersection safety: vehicles on crossing or merging routes do not see each other
- Photorealism
- GPU or phone performance
- Multiplayer sync
- Calibration to real traffic
- Independent review

## Recommended next phase

1. Verified KCMO or MARC streets and USGS 3DEP terrain in a versioned, licensed atlas, with a confirmed vertical datum.
2. Measured buildings.
3. Intersection control and signals (labelled synthetic), pedestrians and transit.
4. Profiling on an iPhone and a PC.
5. Independent validation.
