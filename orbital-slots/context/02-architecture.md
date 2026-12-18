# Architecture
- src/engine.js: pure UMD core (browser + Node). No DOM/timers/IO. Frozen state.
- src/index.template.html: UI shell. tools/build.mjs inlines the tested engine
  byte-for-byte into index.html (no drifting second copy).
- RNG: crypto.getRandomValues with rejection sampling live; seeded mulberry32 in tests.
## Invariants (never break)
1. Outcome drawn once at spin start; animation/stop can never change it.
2. Integer credits only; balance never negative; invalid input throws, no mutation.
3. Payout < bet is PARTIAL_RETURN (net loss), never celebrated as a win.
4. Published weights/paytable are the engine's own exported constants.
5. Limits cannot be raised mid-session; raising requires ending the session.
6. Bonus does not retrigger (keeps published RTP honest).
7. Every spin extends a tamper-evident hash-chained log.
