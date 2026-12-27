# Blueback Highway & Waterways — 3D infrastructure concept

**Status: reserve-only, interactive synthetic scene.** Adapted from Howard Rice's December 26, 2026 submitted Three.js example, which ended mid-barge function. The missing completion, viewport updates, playback, basic context-loss handling, and standalone tests are added here. Nothing is wired into the live site; this is not a federal agency map or representation of real infrastructure.

## What is included

A locally rendered conceptual terrain slab, riverbanks, straight water channel, generic highway, elevated bridge deck, bridge piers and upper rail, partial dam wall, and two moving cargo barges. The original spatial arrangement is retained; markings and playback/reset controls were added. It has orbit, zoom and pan (touch supported), reduced-motion respect, resize handling, and a scripted non-physical barge lane with bounds checking. The elevated bridge and highway are not an interconnected driving graph; the partial dam is not an operable lock. All dimensions are illustrative model units, with no geographic origin or assigned elevation datum. No API key, live feed, location collection, transaction, external runtime requests, or production routes.

## Proposed uses

| Use | What Blueback could build on this concept |
|---|---|
| 1. Highway driving | Road and river crossing scenarios for I-70 / Start Yo Diesel. |
| 2. Trucking and freight | Simulated cargo pickup, delivery, truck dispatch and freight transfer. |
| 3. Riverboat navigation | Steering, speed control, docking and channel navigation for River Run. |
| 4. Barge and towboat operations | Simulated cargo handling, towing, convoy movement and vessel scheduling. |
| 5. Intermodal logistics | Connections among trucking terminals, rail depots, river ports and warehouses. |
| 6. Bridge engineering education | Identify deck, supports, piers, truss members, and load-path concepts. |
| 7. Bridge inspection training | Virtual inspection checklists, defect identification and maintenance scenarios using synthetic examples. |
| 8. Dam and lock education | Illustrate dam and lock concepts; later add educational chamber and gate states using fictional infrastructure. |
| 9. Flood and river conditions | Demonstrate hypothetical high/low water, route closures and environmental changes in a clearly labeled exercise. |
| 10. Highway work zones | Practice simulated detours, signage, lane changes and construction coordination. |
| 11. Public works and maintenance | Virtual infrastructure inventories, inspection schedules, repair planning and municipal operations. |
| 12. Civil engineering and GIS | Teach 3D mapping, infrastructure layers, topology, grade separation and coordinate-system concepts. |
| 13. Transportation planning | Compare fictional traffic flows, freight demand, transit connections and alternative corridor layouts. |
| 14. Emergency-management education | Synthetic incident response, road closures and safe evacuation exercises; no real-time emergency guidance. |
| 15. Blueback University | Interactive civil-engineering, trucking, maritime, logistics and public administration lessons, with separate optional assessments. |
| 16. Living City NPC jobs | Fictional truck drivers, dockworkers, bridge inspectors, dispatchers, operators and maintenance crews. |
| 17. Geography and history tours | Future source-backed public tours of waterways, bridges and transportation corridors. |
| 18. Game-world integration | Reusable roads, bridges, vessels and stylized infrastructure for missions, exploration and training worlds. |

These are intended uses, not 18 completed simulations or a claim of professional accreditation.

## Future integration gates

- Use the existing Street Atlas source/coverage ledgers and city coordinate transforms; acquire authorized official centerlines, public waterways/terrain, generalized public bridge/port data with recorded source, CRS, datum, license, quality and coverage. No synthetic scene feature counts toward playable real streets.
- Preserve the existing I-70 and city route geometry and River Run behavior. Add optional isolated adapters only after topology, connectivity, clearance, collision and performance validation. No claim of navigability, bridge capacity, actual water depth, live traffic, or road conditions.
- For road/vehicle behavior evaluate the locked ASAM OpenDRIVE/OpenSCENARIO/OpenCRG roadmap; for maritime motion evaluate applicable ITTC guidance; apply WGS84/ECEF/ENU, reproducible tests, traceable limitations, and privacy. Research current specs/terms before claiming conformance. No real-person location, real-time aircraft tracks, sensitive infrastructure internals or operational instructions.
- Test desktop/mobile, WebGL restoration, offline local assets, accessibility, and game-specific gates. This is a reserve demo with no navigation, physics-based vessel dynamics, lock actuation, live GIS, playable-road additions or real-world training qualification. No production activation absent explicit authorization.
- Dependency: the repository's existing Three.js 0.170.0, MIT licensed; no unpkg runtime request. Check package installation and version before preview.

## Local preview

From the repository root, install existing locked project dependencies if needed, then start a loopback static server, for example `python3 -m http.server 8765 --bind 127.0.0.1`. Visit `http://127.0.0.1:8765/reserve/federal-highway-waterways/`. Never expose this development server publicly.

- `node --test reserve/federal-highway-waterways/model.test.mjs`: pure synthetic route/clock checks.
- With Playwright and Chromium locally installed: `CHROMIUM_PATH=/path/to/chromium node reserve/federal-highway-waterways/smoke.mjs`: local desktop and touch/mobile-emulated browser smoke.

## Verification — December 26, 2026

Local isolated preview with Node 24.24.0 and existing Three.js 0.170.0: 4/4 pure-model unit checks passed; syntax checks passed; desktop 1100×760 and touch/mobile emulation 390×844 Chromium both passed canvas creation, pause/play, reset, reduced-motion default, forced actual WebGL loss/restoration with control gating, no horizontal overflow, no page errors and zero external requests. Physical devices, real geography, full-repository build and live game integration were not tested for this standalone unlinked reserve sample. Existing production build gates remain separate.
