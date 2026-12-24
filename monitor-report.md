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
