# Project Overview
## Summary
Orbital Slots: a 5x3, 10-line video slot for play credits, built from Howard's
100 data points on slot reinforcement psychology — keeping every mechanic that
makes a slot fun and inverting every mechanic designed to extract money.
Single self-contained index.html; pure tested engine in src/engine.js.
## Measurable Goals
1. RTP 94.8% (300k-spin seeded simulation), hit rate 31.6%, bonus ~1/28 spins.
2. Zero engineered near-misses, zero loss-disguised-as-win celebrations.
3. Session loss/time limits set before play, locked during play, enforced by engine.
4. Engine: 12/12 tests, integer credits, deterministic under seed, crypto RNG live.
## Core User Flow
1. Set limits -> 2. Start session (limits lock) -> 3. Spin / capped auto ->
4. Bonus free spins -> 5. Reality check every 50 paid spins -> 6. End + summary + log export.
## Explicitly Out of Scope
Real money, purchasable credits, prizes, accounts, loyalty points, targeted offers.
