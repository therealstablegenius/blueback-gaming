# 🎰 The Blueback Casino
Traditional casino floor, five slot variations, hosted by Ezmerelda.
Play credits only — no real money, no prizes, no accounts.
Open `index.html` in any browser.

## The five cabinets (simulated RTP incl. bonus + progressive)
Labels are generated from the engine by `tools/sim-rtp.mjs`
(seed 1234, 120k paid spins/machine; provenance in `src/rtp.generated.js`)
and the test suite fails if the live engine drifts >1pt from them.

| Machine | Volatility | Bonus | RTP |
|---|---|---|---|
| Lucky Sevens | High | 6 free @3× | ≈94.9% |
| Fruit Fortune | Low | 10 free @2× | ≈94.4% |
| Pirate's Gold | Medium | 12 free @2× | ≈94.9% |
| Neon Nights | Medium-High | 8 free @4× | ≈95.3% |
| Royal Emerald | Very High | 5 free @5× | ≈95.8% |

## Ezmerelda + Ollama + evidence chain
- Ezmerelda hosts from a local brain by default (honest lines, guardrailed:
  never "due", never "hot", never chase, never urge a bigger bet or
  another spin; adversarial bypass strings are in the test suite).
- Ollama connector in-page: endpoint + model + connection test, endpoint
  validated (http/https only, warning on non-loopback), timeout aborts the
  fetch. When your Ollama answers, she speaks through it — per-browser
  rate cap 1 call/10s, 200/day enforced inside the connector module and
  persisted in localStorage. That cap is resettable and is **not** the
  server-enforced Blueback Radio cap. Every line guardrail-checked,
  local fallback, never faked.
- In-page invariant audit checks the session live, reconciles the ledger,
  and reports session RTP with its sample size (partial evidence, never
  overclaimed). This is **not** Howard's AXIOM0 service: no data leaves
  the page and no external verdict is consumed.
- Every spin extends a SHA-256 evidence chain. The JSON export carries
  every field the chain commits to (bet, cost, grid, payout, balance) and
  the page can verify it in place. That proves the exported record is
  untampered since export — not external attestation of the session.

## Honest-machine rules (from Howard's 100 data points)
No engineered near-misses, partial returns labeled net losses, published
weights/paytables from engine constants, locked session loss/time limits,
reality check every 50 paid spins, auto-play capped at 10.

## Build & test
```
node --test test/casino.test.js   # 17/17 incl. per-machine RTP simulation
node tools/sim-rtp.mjs            # regenerate RTP labels after math changes
node tools/build.mjs              # inlines engine + Ezmerelda + RTP labels
```
