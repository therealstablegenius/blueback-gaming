# 🚀 Orbital Slots
A 5×3, 10-line video slot built from Howard's 100 data points on slot
reinforcement psychology — every fun mechanic kept, every extraction
mechanic inverted. Play credits only. No real money, no prizes, no accounts.

## Play
Open `index.html` in any browser (single self-contained file, phone-fitted).

## Verified numbers (seeded simulation, 300,000 paid spins)
- RTP **94.78%** incl. bonus + progressive · hit rate **31.6%**
- Partial returns (net losses) **12.0%**, labeled as such in-game
- Bonus (3+ scatters → 8 free spins at 2×) about **1 in 28** paid spins
- Progressive: seed 1,000, +1% of paid bets, five rockets/wilds on a line

## Build & test
```
node --test test/engine.test.js   # 12/12, incl. RTP simulation
node tools/build.mjs              # inlines tested engine into index.html
```
## Design record
- `specs/01-traceability-100-points.md` — every data point: KEEP / INVERT / REFUSE
- `context/01–06` — Howard's 6-file context methodology
