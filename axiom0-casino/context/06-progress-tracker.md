# 06 — Progress Tracker

Source of truth. Update at every milestone.

## Done

- [x] 2026-12-18 — Vision set by Howard: casino built on AXIOM0, with an Oriole.
- [x] 2026-12-18 — 6-file context set drafted (this folder) + README + AGENTS.
- [x] 2026-12-18 — Prototype core built locally at `~/workspace/axiom0-casino/`:
  - `src/axiom0-core.js` — evidence chain (SHA-256, full-field export,
    verifier), checkpoint digest, Ed25519 verdicts, live fail-closed /
    explicit sandbox modes.
  - `src/machine.js` — Oriole Classic 3-reel, exact RTP 93.74% by
    enumeration, deterministic commit/reveal derivation, honest net labels.
  - `src/settlement.js` — commit → reveal → verdict → settle/refuse gate;
    claim-mismatch refusal with escrow refund; broken-chain floor freeze.
  - `src/oriole.js` — independent witness from export + public key only;
    SINGS / SILENT with reasons.
  - `src/ezmerelda.js` — settled-record narration, expanded guardrails,
    Ollama advisory behind 1/10s + 200/day cap, local fallback, never faked.
  - `src/demo.js` — CLI end-to-end incl. tamper → Oriole silent.
  - Tests: **21/21 passing** (`npm test`), demo verified.
- [x] 2026-12-18 — Connected rooms built: Casino Floor + Blueback TV
  Lounge + ELI Studio (demo pads, tap-for-sound) + first-person
  Walkthrough (Three.js 0.160.0 pinned, pointer lock/WASD desktop,
  drag-look + move buttons phone). Ezmerelda animated host in every
  room; Howard dealer presence via portrait placeholder (campaign
  photos held pending Howard's confirmation re Blueback/campaign wall).
- [x] 2026-12-18 — Phone-first floor built (`floor/`): Oriole Classic wired
  through the real settlement gate in the page (commit hash shown before
  reveal, verdict + settle/refuse in the open), Oriole SINGS/SILENT presence,
  Ezmerelda from settled records only, evidence export + witness + tamper
  demo, exact RTP 93.74% on the cabinet, honest partial-return labels,
  loss limit + reality check every 20 spins, leave always one tap, CSP,
  textContent-only. Browser crypto is pure-JS (`floor/crypto-lite.js`:
  SHA-256/HMAC/SHA-512/Ed25519, constants derived, signatures interoperable
  with node:crypto) so the gate does not weaken to fit the browser.
  Sandbox ephemeral verdict key, labeled in UI and every export.
  Tests: **33/33 passing** (21 core + 12 floor/TV/rooms). Blueback TV Casino
  Edition integrated above the floor (custom controls, guide, tap-for-
  sound, Channel 2 default, verified sources, pending slates). Page JS executed
  end-to-end in a DOM harness (spin → settle → Oriole sings → tamper
  silent → re-witness sings → leave); phone-width fit enforced by CSS
  rules + tests (fluid ≤520px container, no fixed width >390px, ≥48px
  targets, 360px breakpoint). No headless browser on the build VM, so
  no screenshot claim; Howard's phone is the acceptance test.

## Deliberately not claimed

- No real money, no license, no RNG certification, no security audit.
- Sandbox verdicts (ephemeral key) prove mechanism only.
- Ollama live path untested against a real endpoint from the build VM;
  advisory tested with injected fetch (safe/unsafe/unreachable/capped).
- Single cabinet, single session, in-memory chain. No persistence,
  no accounts, no multiplayer, no PeerPay wiring yet.

## Next gates — Howard's calls

1. **Verdict contract ownership:** AXIOM0 service issues verdicts (core as
   client) vs this module as reference implementation. Key custody follows.
2. **Persistence:** durable evidence store (floor is in-memory per session).
3. **Deploy:** hosting for the floor page, only on Howard's word.

## Decided

- **Not playing for cash (Howard, 2026-12-18).** Play credits permanently;
  no cash prizes, no PeerPay payout wiring, no licensing path. The value is
  the proven floor, the Oriole, and the audience — monetization, if any, is
  entertainment/brand, never wagering.
