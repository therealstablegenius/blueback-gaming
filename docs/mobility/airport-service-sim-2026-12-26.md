# Fictional airport apron service and FAA source check

December 26, 2026. [Mobility #233](https://github.com/therealstablegenius/blueback-gaming/issues/233) and [master #228](https://github.com/therealstablegenius/blueback-gaming/issues/228).

## Ground-service prototype

The offline module uses caller-supplied origin and heading in local scene metres with X east, Y up and Z south. It samples one 67-second fictional cycle. The craft taxis to a stand, stops for 30 seconds of fictional fueling, moves to parking for 10 seconds, then taxis into a hangared state. Taxi motion has a 4 m/s horizontal speed cap and zero speed at each stand. The positions follow a straight synthetic apron profile with an optional grade, and the cycle remains parked on completion. These distances, duration and speed are prototype choices. They do not describe Wheeler Field's pavement or operations. Wheel radius, ground mesh, runway transitions, turns, surveyed ENU alignment, gameplay controls and accessibility still need scene integration and verification.

Run `node --test experiments/mobility/test-airport-service-sim.mjs`. Six tests passed with Node 24.24.0 using the live, main-matching aircraft buffer. Coverage includes phase order, stopped fueling, continuity, taxi speed and grade, deterministic out-of-order replay, invalid inputs, and rejection of SIM frames and tracks by the existing observed buffer. Seven prior offline radar qualifier tests also passed. The prototype is outside the live scene import graph. Browser interaction, a full build and regression suite, Graphics, actual wheel contact, desktop/mobile and reduced-motion checks remain outstanding. Release requires all applicable gates and explicit Howard approval.

## Source register entry

| Field | Dec 26 verification |
| --- | --- |
| Source and type | [FAA 28-day NASR cycle](https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/) and [December 24, 2026 landing-facilities catalog](https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/2026-12-24/). United States aeronautical reference, static publication cycle. Evaluate only public KMKC location, runway and elevation reference fields if rights and metadata are confirmed. |
| Access and freshness | Catalog GET at 20:04:21 UTC returned HTTP 200 and `no-cache`, without a CORS header. The listed [APT CSV archive](https://nfdc.faa.gov/webContent/28DaySub/extra/24_Dec_2026_APT_CSV.zip) returned HTTP 503 to a bounded HEAD at 20:04:36 UTC, with no CORS header. Payload, source coordinates, horizontal/vertical datum and archive integrity remain unverified. Cycle date is an effective date. No observation timestamp applies. |
| Rights, cost, key and limits | The catalog check required no key or fee. Product-specific data reuse, archive availability and any quota remain unverified. No credentials requested or costs incurred. Keep publisher attribution and document data lineage before reuse. |
| Integration status | Discovered. No downloaded archive, imported records, new feed or polling. A future offline check can pin an available cycle and verify datum, identifiers and tolerances alongside the assigned airport and map workers. |

## Production and ownership

Live manifest and GitHub main matched `d434c06cdcdd13ce69d5c6b589d072829bfd98d7`, built at 14:00:22 CST. Served airport core and regional feed client matched their main Git blob hashes. The canonical KC 3D, Truth Ave, I-70, Bullet Train, London mode, Sky Run redirect, Estates and River Run pages returned HTTP 200. These were HTTP checks. Aircraft and passenger-rail API envelopes both returned `NOT_CONFIGURED` and zero tracks.

- Aircraft telemetry and registration/type mapping remain with the authorized flight adapter owner and [airport #218](https://github.com/therealstablegenius/blueback-gaming/pull/218). The current public endpoint has no configured observations.
- Original cockpit surfaces remain open. Fictional class dynamics have prior scoped regression coverage. Weather-conditioned simulation and observation freshness remain partial.
- Ground-service behavior is tested as a standalone prototype. Geometry and wheel contact remain open for the airport and [street accuracy #214](https://github.com/therealstablegenius/blueback-gaming/pull/214) work. This increment avoids their files and the shared live-feed code in [road conditions #226](https://github.com/therealstablegenius/blueback-gaming/pull/226).
- Passenger rail configuration and authorized maritime feeds remain open. Fictional freight is a separate planned capability.

Engagement, completed simulation sessions, premium content interest and institutional leads are unmeasured on this pass. The monthly revenue figure remains an aspirational target. The draft has no production deployment.

## December 26, 16:05 CST — fictional wheel contact on graded pavement

The apron prototype now emits three original fictional wheel poses and a pavement-aligned pitch. The wheel contacts lie on the analytic apron plane. Each wheel center is offset by its radius along the plane normal, and roll uses distance along the slope. The existing sample point, taxi course, phase timings and source remain intact. The gear has a 3 m longitudinal separation between nose and main wheels, a 2.3 m main track, and 0.26/0.36 m wheel radii. These dimensions are design assumptions for the prototype.

Run `node --test experiments/mobility/test-airport-service-sim.mjs` on Node 24.24.0. Eight scoped tests passed. Coverage includes 120 samples covering signed grades and five headings, tangent contact and radius offsets, wheel roll and stopped fueling, deterministic replay, invalid inputs and observed-buffer exclusion. A temporary mutation replacing sloped travel with horizontal distance and removing grade from wheel contact failed both new cases. Seven existing radar qualifier tests also passed. Actual airport alignment, 3D wheel/mesh contact and full release checks are still open. No scene, feed adapter or graphics files modified by this increment.

Public Blueback manifest reported `e1307e145e1ef040dd1bf2ddab6a4890e3d99ff8` (14:10:32 CST). KC 3D, Truth Ave, I-70, Bullet Train, London, Estates and River Run returned HTTP 200 for their HTML. Both public aircraft and rail status envelopes reported `NOT_CONFIGURED` and zero tracks at 16:03:46 CST. The draft is based on main `328bd0c99f74f2af645b2398b2fe8f80528cdeb6`, which includes the incomplete shared aerospace source tracked in [#260](https://github.com/therealstablegenius/blueback-gaming/issues/260). The full build and visual/browser release gates remain pending upstream recovery. Roadmap release requires explicit Howard approval after those gates. Provider adapter ownership stays with the flight and rail workers. Scene and terrain alignment stays coordinated with [airport #218](https://github.com/therealstablegenius/blueback-gaming/pull/218), [street accuracy #214](https://github.com/therealstablegenius/blueback-gaming/pull/214) and [GeoTwin #262](https://github.com/therealstablegenius/blueback-gaming/pull/262). Airport cockpit, external provider/weather integration and rail/maritime work retain their existing statuses. Engagement and revenue remain unmeasured. No costs incurred.
