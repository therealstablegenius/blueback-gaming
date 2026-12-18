# Architecture
src/casino-engine.js pure multi-profile core; src/ezmerelda.js host +
guardrails + Ollama client + rate cap; src/index.template.html UI;
tools/build.mjs inlines tested sources into index.html.
Invariants: integer credits, outcome pre-drawn, partial return = net loss,
limits locked, bonus locks machine/bet, hash-chained evidence, no fake Ollama.
