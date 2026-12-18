# 🎰 The Blueback Casino
Traditional casino floor, five slot variations, hosted by Ezmerelda on the
AXIOM0 → Ollama → Ezmerelda stack. Play credits only — no real money,
no prizes, no accounts. Open `index.html` in any browser.

## The five cabinets (simulated RTP incl. bonus + progressive)
| Machine | Volatility | Bonus | RTP |
|---|---|---|---|
| Lucky Sevens | High | 6 free @3× | ≈94.5% |
| Fruit Fortune | Low | 10 free @2× | ≈94.6% |
| Pirate's Gold | Medium | 12 free @2× | ≈94.9% |
| Neon Nights | Medium-High | 8 free @4× | ≈94.7% |
| Royal Emerald | Very High | 5 free @5× | ≈95.1% |

## Ezmerelda + AXIOM0 + Ollama
- Ezmerelda hosts from a local brain by default (honest lines, guardrailed:
  never "due", never "hot", never chase).
- Ollama connector in-page: endpoint + model + connection test. When your
  Ollama answers, she speaks through it — rate-capped 1 call/10s, 200/day
  (Blueback Radio rules), every line guardrail-checked, local fallback.
- AXIOM0 audit layer checks invariants live, reconciles the ledger, reports
  session RTP with its sample size (partial evidence, never overclaimed),
  and exports a hash-chained evidence log.

## Honest-machine rules (from Howard's 100 data points)
No engineered near-misses, partial returns labeled net losses, published
weights/paytables from engine constants, locked session loss/time limits,
reality check every 50 paid spins, auto-play capped at 10.

## Build & test
```
node --test test/casino.test.js   # 13/13 incl. per-machine RTP simulation
node tools/build.mjs              # inlines tested engine + Ezmerelda into index.html
```
