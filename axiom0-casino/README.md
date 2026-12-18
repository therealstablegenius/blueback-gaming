# Blueback Gaming Casino (built on AXIOM0) — prototype core

A casino built on AXIOM0. Every spin is an evidence event: seed committed
before the bet, outcome revealed after, payout derived from published math,
settlement gated by a signed verdict. **Ezmerelda hosts. AXIOM0 proves.
The Oriole testifies.**

Play credits only. No real money, no deployment, no licensing or
certification claims. Sandbox mode uses an ephemeral verdict key and proves
the mechanism, nothing more.

## Run it

```bash
npm test                  # 40 tests (21 core + 19 floor/TV/rooms/rack)
node src/demo.js          # commit -> reveal -> verdict -> settle -> Oriole
node src/demo.js --spins 10 --bet 25 --export evidence.json
```

The demo ends by tampering with the exported evidence; the Oriole goes
silent and says why.

## The verdict contract

Checkpoint digest in → signed verdict out. The digest commits to the exact
evidence state; the verdict (Ed25519) binds SETTLE/REFUSE to that digest.
Live mode requires `AXIOM0_VERDICT_PRIVATE_KEY_PEM` in the environment and
refuses to issue verdicts without it. Sandbox is explicit opt-in only.

## Layout

- `context/` — Howard 6-file context set (01 overview, 02 architecture,
  03 code standards, 04 AI workflow rules, 05 UI context, 06 progress
  tracker) + `specs/` unit files. Start there.
- `src/axiom0-core.js` — evidence chain, checkpoint digest, verdicts.
- `src/machine.js` — Oriole Classic: published weights/paytable, exact
  RTP 93.74% by enumeration.
- `src/settlement.js` — the settlement gate. Invariants are gates.
- `src/oriole.js` — independent witness: SINGS / SILENT from the export alone.
- `src/ezmerelda.js` — narration from settled records; Ollama advisory
  behind the 1/10s + 200/day cap, guardrail-filtered, never faked.
- `test/core.test.js` — chain, tamper refusal, verdicts, Oriole both ways,
  guardrails, rate cap.
- `floor/` — phone-first floor page. Open `floor/index.html` in a browser:
  Oriole Classic through the real settlement gate, Oriole SINGS/SILENT,
  evidence export/witness/tamper demo, loss limit + reality checks.
  `floor/crypto-lite.js` is pure-JS SHA-256/HMAC/SHA-512/Ed25519
  (test-verified against node:crypto) so the browser runs the same
  verdict contract; sandbox ephemeral key, labeled everywhere.
  Includes Blueback TV — Casino Edition above the floor: custom
  controls, channel guide, tap-for-sound, Channel 2 live by default,
  verified Blueback sources, honest stream-pending slates. Connected
  rooms: Casino Floor, TV Lounge, ELI Studio (demo pads), and a
  first-person Walkthrough; Ezmerelda hosts every room, Howard deals.
- `test/floor.test.js` — crypto interop, gate semantics, page rules.

Zero dependencies. Node ≥ 18 built-ins only.
