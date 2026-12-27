# I-70 Corridor — ASSETS-USED Inventory (register #90)

Every input this package is built from, where it came from, and where
it lands. Masters and source packages stay where they live; this
package consumes data and code by reference or transcription, named
below. Nothing here is a campaign asset; the package contains no
campaign content (battery §7 sweeps for it).

## Data sources
| Asset | Source | Lands in |
|---|---|---|
| I-70 measured centerline, 250.06 mi, EB/WB measures | MoDOT RoadsDynamic travelways, retrieved 2026-12-22, via `floor/i70-route.js` | corridor-data.js (length, mile frame) |
| Exit list (150+) + STOPS towns + RIVERS crossings | `floor/i70-exits.js` (casino floor, existing) | corridor-data.js (27 towns, 2 crossings) |
| STL landmark set pieces incl. true-catenary Arch geometry | `floor/stl-landmarks.js` (itch package source, Dec 2026) | corridor-landmarks.js anchors to the same ids/facts |
| Landmark verification (Arch 630 ft, Old Courthouse reopened May 2025, bridge facts, Rocheport/Deraps Bridge 2024) | NPS, FHWA, MoDOT, MLB, Wikipedia — checked 2026-12-27 | corridor-landmarks.js (source + sourceDate per entry) |
| Commercial traffic share (~24%) | MoDOT Rocheport crossing counts (~8,800 of ~37,000 veh/day) | corridor-traffic.js vehicle mix |
| KC ENU origin + KC landmark anchors | `mandingo-wave/player-3d/shared-maps/` + `packages/kc3d/` (existing) | corridor-data.js kcEnuOrigin (dock, not copy of the anchor table) |

## Code reused (no new dialects)
| Asset | Source | Use |
|---|---|---|
| seededRandom (mulberry32), stateHash, canonicalState | SimKit standards library (`simkit-replay.js`) | determinism everywhere; lands at `floor/simkit-replay.js` with this package |
| DeadReckoningSender/Receiver, DR_DEFAULTS | SimKit standards library (`simkit-dead-reckoning.js`) | corridor vehicle remote state; lands at `floor/simkit-dead-reckoning.js` |
| fixedStepper, CONFIG | existing `floor/simkit-core.js` (already on main) | replay's stepper dependency — battery re-run green against these exact bytes |
| KenworthTriples rig (loads, air, articulation, hash) | `floor/kenworth-triples.js` + simkit-dynamics/simkit-rig (already on main) | cab-adapter.js reads its state; cab battery runs against the real class |
| Config-sheet pattern (frozen spec + hash + changeLog) | `simkit-flight-config.js` pattern (standards library) | corridor-config.js |

## Howard's hand-delivered asset
| Asset | Source | Use |
|---|---|---|
| SemiCabDevKit (Three.js first-person cab, 5 canvas screens + HUD) | Howard, 2026-12-27 01:29 CST, saved verbatim outside the repo package (dev-kit) | cab-adapter.js is its integration layer; the source file is never edited by this package. Three.js must be vendored into the casino asset set at build time (CDN hot-link flagged in cab-adapter.js) |

## Explicitly NOT used
- No Mayor Lucas billboard asset, in any form (standing rule; battery-asserted absence).
- No campaign photography, names, or copy (profile photo is not a campaign photo and is not used here at all).
- No STL map-expansion data: the reserve branch's tree was not inspectable from this seat; the corridor invents none of it and docks at its own surveyed endpoint instead.
- No real-money, sales, or payment code paths (play credits only, and this package contains no economy code at all).
