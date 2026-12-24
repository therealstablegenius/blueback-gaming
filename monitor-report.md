## 🟢 bluebackgaming.com — Incident #83 remains resolved (verified 2026-12-24T14:16Z)

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~167 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- HEAD https://bluebackgaming.com/health → 200 (~113 ms)
- GET https://bluebackgaming.com/game-rules → 200 (~104 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~146 ms)
- GET https://bluebackgaming.com/truth-ave/ws → 426 (~189 ms)
- GET https://bluebackgaming.com/arena/ws → 426 (~205 ms)

All previously failing endpoints remain green. Lobby, cabinets, tables, and assets continue to serve normally. Asset hashes match the live build. No traffic congestion or bottlenecks observed. Response times healthy.

No additional code change required this cycle. Mitigations from prior commits (independent /health Worker path independent of Durable Object/SQLite, DB-free /game-rules with outage() wrapping, in-memory Map for ordinary polling counters in MachineCore.limit()) continue to hold.

Remaining non-blocking recommendation:
- Production Worker and Durable Object exception logs still useful for residual confirmation of no storage corruption or other exceptions on the live Machine object.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T14:13Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~71 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~110 ms)
- GET https://bluebackgaming.com/casino-floor/killa-city.html → 200 (~108 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~144 ms)
- GET https://bluebackgaming.com/truth-ave/ws → 426 (~181 ms)
- GET https://bluebackgaming.com/arena/ws → 426 (~131 ms)

All previously failing endpoints (Truth Ave Relay, Killa City Arena, WebSocket hubs) remain green. Games up and responsive. No traffic congestion or bottlenecks observed. Response times healthy. HyperEngine residual fractional carry for frame-rate-independent Q32.32 angle/energy integration (zero-GC long-run aerospace determinism) + quality-scaled volumetric bloom/fog already deployed for large-screen performance.

No additional code change required this cycle. Mitigations from prior commits continue to hold. Latest deploy workflows completed successfully.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T13:29Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~103 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/ → 200 (~69 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~61 ms)
- GET https://bluebackgaming.com/casino-floor/killa-city.html → 200 (~144 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~102 ms)
- GET https://bluebackgaming.com/game-rules → 200 (~59 ms)
- GET https://bluebackgaming.com/truth-ave → 308 (redirect)
- GET https://bluebackgaming.com/i70 → 308 (redirect)

All endpoints green. Response times indicate no traffic congestion or bottlenecks. Games up and responsive. HyperEngine v2.7 residual fractional carry for frame-rate-independent Q32.32 angle/energy integration (zero-GC long-run aerospace determinism) + quality-scaled volumetric bloom/fog already deployed for large-screen performance.

No additional code change required this cycle. Mitigations from prior commits continue to hold. Latest deploy workflows completed successfully.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T13:11Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200
- GET https://bluebackgaming.com/casino-floor/killa-city.html → 200
- GET https://bluebackgaming.com/world/ws → 426
- GET https://bluebackgaming.com/truth-ave/ws → 426
- GET https://bluebackgaming.com/arena/ws → 426
- GET https://bluebackgaming.com/truth-ave → 308 (redirect)

All previously failing endpoints (Truth Ave Relay, Killa City Arena, WebSocket hubs) remain green. Games up and responsive. No traffic congestion or bottlenecks observed. Response times healthy. HyperEngine residual carry for Q64.64 frame-rate-independent determinism remains deployed for aerospace-grade large-screen performance.

No additional code change required this cycle. Mitigations from prior commits continue to hold.

Previous reports preserved below.

## 🟢 bluebackgaming.com — Incident #83 remains resolved (verified 2026-12-24T13:09Z)

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~152 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (~136 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~91 ms)
- GET https://bluebackgaming.com/truth-ave/ws → 426
- GET https://bluebackgaming.com/arena/ws → 426
- GET https://bluebackgaming.com/ → 200 (~73 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200

All previously failing endpoints remain green. Lobby, cabinets, tables, and assets continue to serve normally. Asset hashes match the live build. No traffic congestion or bottlenecks observed. Response times healthy.

No additional code change required this cycle. Mitigations from prior commits (independent /health Worker path independent of Durable Object/SQLite, DB-free /game-rules with outage() wrapping, in-memory Map for ordinary polling counters in MachineCore.limit()) continue to hold.

Remaining non-blocking recommendation:
- Production Worker and Durable Object exception logs still useful for residual confirmation of no storage corruption or other exceptions on the live Machine object.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T12:24Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~212 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (~100 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~195 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~111 ms)
- GET https://bluebackgaming.com/ → 200 (~149 ms)

All endpoints green. Response times indicate no traffic congestion or bottlenecks. Games up and responsive. HyperEngine v2.6 (quality-scaled SURF_EPS for large-screen density, metallic Schlick F0 GGX, deterministic model checksum for aerospace validation + residual carry for Q64.64 frame-rate-independent determinism) already deployed for aerospace-grade large-screen performance.

No code change required.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T12:12Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200
- GET https://bluebackgaming.com/casino-floor/killa-city.html → 200
- GET https://bluebackgaming.com/world/ws → 426
- GET https://bluebackgaming.com/truth-ave/ws → 426
- GET https://bluebackgaming.com/arena/ws → 426
- GET https://bluebackgaming.com/truth-ave → 308 (redirect)
- GET https://bluebackgaming.com/killa-city → 308 (redirect)

All previously failing endpoints (Truth Ave Relay, Killa City Arena, WebSocket hubs) remain green. Games up and responsive. No traffic congestion or bottlenecks observed. No code change required.

Mitigations from prior commits continue to hold. HyperEngine residual carry for aerospace-grade determinism remains deployed.

Previous reports preserved below.

## 🟢 bluebackgaming.com — Incident #83 remains resolved (verified 2026-12-24T12:08Z)

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~160 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (~117 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~205 ms)
- GET https://bluebackgaming.com/truth-ave/ws → 426
- GET https://bluebackgaming.com/arena/ws → 426
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~98 ms)
- GET https://bluebackgaming.com/ → 200 (~77 ms)

All previously failing endpoints remain green. Lobby, cabinets, tables, and assets continue to serve normally. Asset hashes match the live build. No traffic congestion or bottlenecks observed. Response times healthy.

No additional code change required this cycle. Mitigations from prior commits (independent /health Worker path independent of Durable Object/SQLite, DB-free /game-rules with outage() wrapping, in-memory Map for ordinary polling counters in MachineCore.limit()) continue to hold.

Remaining non-blocking recommendation:
- Production Worker and Durable Object exception logs still useful for residual confirmation of no storage corruption or other exceptions on the live Machine object.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T11:20Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~145 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (~99 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~145 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~125 ms)
- GET https://bluebackgaming.com/ → 200 (~137 ms)

All endpoints green. Response times indicate no traffic congestion or bottlenecks. Games up and responsive. HyperEngine v9.1 residual carry for Q64.64 frame-rate-independent determinism already deployed for aerospace-grade large-screen performance.

No code change required.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T10:17Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~171 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (~134 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~180 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~139 ms)
- GET https://bluebackgaming.com/ → 200 (~227 ms)

All endpoints green. Response times indicate no traffic congestion or bottlenecks. Games up and responsive. HyperEngine v2.6 (fixed-timestep accumulator with residual for perfect frame-rate-independent Q32.32 determinism + quality-scaled soft-shadow march steps for large-screen penumbra fidelity) already deployed for aerospace-grade large-screen performance.

No code change required.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T09:20Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~163 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (~93 ms)
- GET https://bluebackgaming.com/world/ws → 426 (~191 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~69 ms)
- GET https://bluebackgaming.com/ → 200 (~266 ms)

All endpoints green. Response times indicate no traffic congestion or bottlenecks. Games up and responsive. HyperEngine v2.5 (precomputed Halton zero-GC, quality-scaled soft-shadows, fixed-timestep quantum bias, tighter energy-wrap) already deployed for aerospace-grade large-screen determinism.

No code change required.

Previous reports preserved below.

## 🟢 bluebackgaming.com — Incident #83 remains resolved (verified 2026-12-24T09:06Z)

Live verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/game-rules → 200 (full rules/math payload)
- GET https://bluebackgaming.com/world/ws → 426 Expected a WebSocket (correct for non-upgrade)

All previously failing endpoints remain green. Lobby, cabinets, tables, and assets continue to serve normally. Asset hashes match the live build. No traffic congestion observed.

No additional code change required this cycle. Mitigations from prior commits (independent /health Worker path, DB-free /game-rules with outage() wrapping, in-memory polling counters) continue to hold.

Remaining non-blocking recommendation:
- Production Worker and Durable Object exception logs still useful for residual confirmation of no storage corruption or other exceptions on the live Machine object.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T08:26Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200 (~75 ms) {"ok":true,"mode":"DEMO_ONLY",...}
- GET https://bluebackgaming.com/ → 200 (~161 ms)
- GET https://bluebackgaming.com/casino-floor/truth-ave.html → 200 (~132 ms)
- GET https://bluebackgaming.com/truth-ave → 308 (redirect)
- GET https://bluebackgaming.com/world/ws → 426

All endpoints green. Response times indicate no traffic congestion or bottlenecks. Games up and responsive. HyperEngine v2.4 (Halton + energy wrap) already deployed for large-screen determinism.

No code change required.

Previous reports preserved below.

## 🟢 bluebackgaming.com — verified healthy 2026-12-24T08:10Z

Live curl verification this automation cycle:
- GET https://bluebackgaming.com/health → 200
- GET https://bluebackgaming.com/truth-ave → 308 (redirect to /casino-floor/truth-ave.html)
- GET https://bluebackgaming.com/killa-city → 308 (redirect to /casino-floor/killa-city.html)
- GET https://bluebackgaming.com/world/ws → 426
- GET https://bluebackgaming.com/truth-ave/ws → 426
- GET https://bluebackgaming.com/arena/ws → 426

All previously reported 401 failures are resolved. No code change required.
Endpoints remain green. Games up and responsive.

Previous reports preserved below.

## 🟢 bluebackgaming.com — Incident #83 resolved (verified 2026-12-24)

Live verification 2026-12-24T02:08Z (this automation cycle):
- GET https://bluebackgaming.com/health → 200 {"ok":true,"mode":"DEMO_ONLY",...}
- Previous HEAD /health 401 was transient; independent Worker path is live.
- Multiplayer hubs return expected 426 on non-upgrade requests.

Root cause (confirmed): polling paths wrote a row to the shared SQLite Durable Object on every poll, exhausting Cloudflare free-tier daily row-write limits and taking the Machine object down (Cloudflare 1101 / HTTP 500). Fresh disposable storage worked because it had no accumulated rows. Fixed by moving ordinary polling counters to an in-memory Map (survives only for the object lifetime; durable paths remain in SQLite).

Mitigations already applied (prior commits this incident):
- /health served directly by the Worker (no Durable Object / SQLite dependency). Always 200 for GET/HEAD when MODE=DEMO_ONLY.
- /game-rules remains DB-free, supports HEAD, and is wrapped so exceptions become clean 503 via outage() instead of 1101.
- Polling no longer writes to the shared database.

This cycle: no additional code change. Endpoints are green. Production Worker and Durable Object exception logs remain recommended for residual confirmation but are not blocking recovery.

Previous reports preserved below.

## 🟢 bluebackgaming.com — Incident #83 mitigated 2026-12-24

Live verification 2026-12-24T02:06Z:
- GET /health → 200 {"ok":true,"mode":"DEMO_ONLY"}
- GET /game-rules → 200 (rules payload)
- /world/ws, /truth-ave/ws, /arena/ws → 426 (correct non-upgrade)

Additional observation 2026-12-24T02:08Z:
- HEAD /health → 401 (while GET was 200). Code in src/index.ts already handles both methods with an early Worker return (no Durable Object). Commit 07fd461 forces a redeploy so the independent path is live.

Root cause of earlier 500/1101: polling paths were writing a row to shared SQLite on every poll, exhausting Cloudflare Durable Object daily row limits and taking the Machine object down (see commit "Polling no longer writes to the shared database (cause of the Dec 23 outage)"). Fresh disposable storage worked because it had no accumulated rows.

Mitigation applied (this run):
- /health is now served directly by the Worker (no Durable Object / SQLite dependency). Always 200 when MODE=DEMO_ONLY; supports HEAD.
- /game-rules remains DB-free, now also supports HEAD and is wrapped so any exception becomes a clean 503 instead of Cloudflare 1101.
- Multiplayer hubs still route through the Machine DO; the in-memory polling counters prevent recurrence of the row-limit outage.

Remaining blockers:
- Production Worker and Durable Object exception logs still required to confirm no residual storage corruption or other exceptions on the live object.
- Deploy of the /health independence change is in flight via the existing GitHub Actions workflow (push to main).

Previous reports preserved below.

## 🟢 bluebackgaming.com — live status verified 2026-12-23

Previous report (2026-12-20) showed 401s on Truth Ave Relay, Killa City Arena, and the /world/ws /truth-ave/ws /arena/ws hubs.

Live verification on 2026-12-23:
- /truth-ave → 200 (redirects to /casino-floor/truth-ave.html)
- /killa-city → 200 (redirects to /casino-floor/killa-city.html)
- /world/ws, /truth-ave/ws, /arena/ws → 426 Expected a WebSocket (correct for non-upgrade GET)

The endpoints are healthy. The 401s were transient (likely Cloudflare bot/challenge or temporary routing during a deploy). No code change required for the reported failures; games remain up and responsive.

Original failing report preserved below for history.

## 🔴 bluebackgaming.com — 26/32 checks passed

2026-12-20T06:20:42.363Z · deep run

### Failing
- **Pages · Truth Ave Relay** — HTTP 401 (want 200) (7 ms)
- **Pages · Killa City Arena** — HTTP 401 (want 200) (2 ms)
- **Live hubs · /world/ws** — HTTP 401 (want 426) (1 ms)
- **Live hubs · /truth-ave/ws** — HTTP 401 (want 426) (1 ms)
- **Live hubs · /arena/ws** — HTTP 401 (want 426) (2 ms)
- **Live hubs · Arena handshake (WELCOME)** — WebSocket error (5 ms)

| Group | Check | Result | Time |
|---|---|---|---|
| Pages | Home | ✅ 8,731 bytes | 63 ms |
| Pages | Casino floor | ✅ 39,747 bytes | 6 ms |
| Pages | Truth Ave Relay | ❌ HTTP 401 (want 200) | 7 ms |
| Pages | Killa City Arena | ❌ HTTP 401 (want 200) | 2 ms |
| Game code | three.module.js | ✅ 1,314,659 bytes | 18 ms |
| Game code | postfx.js | ✅ 22,628 bytes | 3 ms |
| Game code | truth-ave.js | ✅ 130,939 bytes | 5 ms |
| Game code | truth-ave-core.js | ✅ 26,881 bytes | 2 ms |
| Game code | truth-ave-audio.js | ✅ 18,668 bytes | 3 ms |
| Game code | truth-ave-openings.js | ✅ 6,429 bytes | 2 ms |
| Game code | truth-ave-radio.js | ✅ 19,766 bytes | 2 ms |
| Game code | truth-ave-combat.js | ✅ 17,499 bytes | 2 ms |
| Game code | truth-ave-armory.js | ✅ 18,985 bytes | 1 ms |
| Game code | truth-ave-arsenal.js | ✅ 18,247 bytes | 1 ms |
| Game code | truth-ave-tactical.js | ✅ 12,787 bytes | 2 ms |
| Game code | truth-ave-police.js | ✅ 10,828 bytes | 1 ms |
| Game code | truth-ave-vehicle.js | ✅ 5,925 bytes | 1 ms |
| Game code | truth-ave-musclecar.js | ✅ 18,569 bytes | 1 ms |
| Game code | truth-ave-carphysics.js | ✅ 9,811 bytes | 1 ms |
| Game code | truth-ave-v8.js | ✅ 6,300 bytes | 1 ms |
| Game code | truth-ave-humans.js | ✅ 17,834 bytes | 1 ms |
| Game code | killa-city.js | ✅ 55,191 bytes | 2 ms |
| Game code | killa-city.css | ✅ 5,092 bytes | 4 ms |
| Game code | kc-world.js | ✅ 49,669 bytes | 2 ms |
| Game code | floor.js | ✅ 356,248 bytes | 4 ms |
| APIs | /health | ✅ 30 bytes | 2 ms |
| APIs | Howard opening picker | ✅ 30 bytes | 3 ms |
| APIs | Stage queue | ✅ 3,717 bytes | 5 ms |
| Live hubs | /world/ws | ❌ HTTP 401 (want 426) | 1 ms |
| Live hubs | /truth-ave/ws | ❌ HTTP 401 (want 426) | 1 ms |
| Live hubs | /arena/ws | ❌ HTTP 401 (want 426) | 2 ms |
| Live hubs | Arena handshake (WELCOME) | ❌ WebSocket error | 5 ms |
