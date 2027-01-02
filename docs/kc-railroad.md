# The Railroad (KC living map)

Drivable trains on real track, with a live rail map. Opens from the Train button beside the travel modes; nothing loads until then.

- `src/kc-railroad.ts`: `GET /api/kc-railroad/:x/:y`, one cell of 10 x 10 map tiles, cached a week. Track, owners, subdivisions and junctions: FRA North American Rail Network (NTAD). Crossings, warning devices and timetable speeds: FRA Grade Crossing Inventory (NTAD). Both are U.S. government works. The defense-network field is not requested.
- `floor/kc-rail-core.js`: network, routes, switches, signals, train physics. No drawing. `floor/kc-rail-stock.js`: models. `floor/kc-rail-sound.js`: synthesized sound. `floor/kc-railroad.js`: the mode, controls, map, other trains.
- `floor/kc-rail-people.js`: the Blueback Grand's seating plans, 100 passengers (each with a seat or suite of their own) and 17 crew, their day, night and station stops. No drawing. `floor/kc-rail-luxury.js`: the furnished cars and the people, built from those same plans.
- Aboard view (5, or View): walk every car. The crew's engineer drives while you do (G, or More); touching power or brake takes the train back.
- Real: track layout, track count, junctions, crossings, terrain, and speeds where the inventory lists one (otherwise shown as "est."). Simulated: other trains, signal places, dispatching, platforms, train weights. Never real train positions.
- Limits: road traffic does not stop at crossings. Cuts, tunnels and big bridges follow smoothed terrain, not surveyed structures. Derailing ends the run; there is no wreck physics, coupling or yard work.
- Tests: `node --test test-kc-railroad.mjs`; in a browser after a build: `node deploy/test-railroad-visual.mjs`.
