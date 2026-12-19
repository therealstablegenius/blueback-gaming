# 06 — Progress Tracker

Source of truth. Update at every milestone.

## Current phase / active unit

Phase: 777 play mode declutter (Howard 2026-12-18 03:49 CST: standard 777 slot, remove everything else while playing, same wall, game is the attraction). Math unchanged (classic seven/bell/bar/cherry/lemon already; exact RTP 93.74% enumerated), presentation reskinned; play mode hides masthead/host/graph/dealer/evidence/math/nav, proof behind menu, Oriole mini indicator stays, exit to hallway obvious. **Active unit: specs/03-rack-slots.md
(Unit 03: Rack Slot Highlights & Liveblocks Presence Sync) — In
Progress.** Local transport now; Liveblocks adapter stub pending
Howard's key/go-ahead. Unit 04 (3D asset pipeline, spec truncated as
received) queued, not active. Dealer/Ezmerelda presence built;
Howard phone acceptance pending.
Reconciliation: LOD/offscreen animation pausing is out of scope for
Unit 03 per Howard's spec; it stays a recorded guardrail in
03-code-standards for a later unit, not Unit 03 acceptance.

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
  room; Howard dealer presence via generated portrait from his non-campaign
  profile reference (Howard confirmed 2026-12-18; campaign photos never
  used — Blueback/campaign wall stands).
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
  Tests: **40/40 passing** (21 core + 19 floor/TV/rooms/rack/presence). Blueback TV Casino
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

## Architectural decisions log

- 2026-12-18 — Not playing for cash, permanently (Howard).
- 2026-12-18 — Browser floor runs the real gate via pure-JS crypto
  port; sandbox ephemeral verdict key labeled everywhere.
- 2026-12-18 — Dealer portrait: non-campaign reference, generated
  portrait; campaign photos excluded by the Blueback/campaign wall.
- 2026-12-18 — Context set aligned to Howard's canonical 6-file
  template naming (03-code-standards, 04-ai-workflow-rules,
  05-ui-context) + specs/ unit files; content merged, not replaced.

- 2026-12-18 — Rack + signal edges integrated from Howard's pasted
  spec (RackSlot, RackRoomNode, RackSignalEdge; references in
  specs/reference/). Guardrails adopted as binding standards.

- 2026-12-18 — Unit 04 scaffold landed (canonical spec
  specs/04-alien-3d-asset.md + manifest schema/sample +
  scripts/validate-asset.py); queued, Unit 03 active. Sample manifest
  validates against schema; validator UNTESTED (no Blender in VM).
- 2026-12-18 — Architecture principles (four pillars) recorded in
  02-architecture with build mapping; staged, tooling-tax caution noted.

- 2026-12-18 (Unit 05): Howard deterministic-core scaffold reconstructed,
  chmod +x, executed — specs/05-deterministic-core.md,
  src/engine/causal-ring.ts + tests/causal-ring.test.ts (vitest
  reference), setup-deterministic-core-monolith.sh ships in repo.
  JS equivalent src/causal-ring.js runs in this build; his two vitest
  cases ported to node runner (convergence + overflow) — green.
  Unit 05 queued/scaffold landed; Unit 03 remains active. Invariants:
  fixed topological fold, explicit overflow=false, no silent drops;
  settlement stays on the evidence chain.
- 2026-12-18 (deploy): Howard directed "Ok push this to git deploy."
  Floor deploys to bluebackgaming.com (Worker; email routing
  untouched). Bio + developer bio live.

- 2026-12-18 (Unit 06): HRM logo video opening (Sean Icyroc
  Raspberry credit), first-person hallway with signed doors to
  Casino Floor / TV Lounge / ELI Studio, room hyperlinks pinned at
  top, deep-link hash routes. Spec specs/06-opening-hallway.md.

- 2026-12-18 — Cabinet upgrade: In Progress; bounded to presentation, honest last-settled receipts, mobile accessibility and regression verification. Existing math and settlement invariants unchanged.
- 2026-12-18 — Cabinet upgrade complete locally for review. 44/45 existing tests passed; sole failure is the pre-existing missing floor/hrm-opening.mp4 in the source tree. Deterministic demo verified (valid evidence SINGS, tampered evidence SILENT). Receipt now uses signed settlement bet, wager controls lock during settlement; reduced-motion reveal honors preference. Pending release approval.

- 2026-12-18 — Unit 08 premium room integration: In Progress. Reuse existing
  premium room artwork and walkthrough; connect the existing two-seat server.
  Preserve all mathematics and signed settlement. No cash or wallet activation.
- 2026-12-18 — Unit 08 premium release staged: original room atlas reused in
  Grand Lobby, floor gallery and 3D walk portals; dominoes route corrected.
  Full Worker build serves existing seven-game backend and all cabinets.
  Tests: 45/45 AXIOM0; 13/13 root; 22/22 simulated Peer Pay; 3/3 release
  checks. CLI: Oriole SINGS genuine evidence / SILENT tampered. Original
  newer floor video absent from Git; existing checked-in lobby MP4 used
  in stage when separate files unavailable. No runtime phone/WebGL check.
  Cloudflare deployment not confirmed.
- 2026-12-18 — Ezmerelda audit (specs/AUDIT-EZMERELDA-2026-12-18.md):
  verified local hosting mechanism, but forged SETTLE payload and factual
  hallucination probes reproduced; model-driven verified narration and
  voice acceptance held pending remediation. No live Ollama connection
  or ledger compromise shown.

- 2026-12-18 — SaaS dev/pilot preparation: In Progress → staged and tested,
  exact-host tenant isolation, distinct per-tenant DB, admin and Oracle
  namespace, primary DO name preserved, public media cache only. Separate
  Cloudflare and AWS targets, AWS non-root container + encrypted retained
  single-writer EBS pilot template; no live infrastructure creation. Managed
  Ollama disabled pending audit; cabinet announcement gated by browser proof.
  Tests: AXIOM0 45/45, root 13/13, mocked Peer Pay 22/22, release 3/3, SaaS
  5/5. Valid export sings; tampered export silent. Cloudflare/Wrangler
  deployment and AWS Docker/CloudFormation live validation remain pending.
  Play credits only. Do not claim unlimited nodes, tenant billing, or HA.

- 2026-12-18 — Howard directed: stop/pause/restart on every casino game (slots exempt); bigger 3D space with walls, floors, paint and carpet; Howard as dealer from his photo; Ezmerelda asks "need a drink / how are you feeling / how's your night" and says "keep winning". Done locally: Pause/Restart/Stop on all nine table rooms + floor dominoes; walkthrough rebuilt as a ~60×68 m walled hall (marble foyer, carpeted floor and Table Pit, wood-floor Blueback Bar, painted damask walls, coffered ceiling, chandeliers) with Howard dealing at six tables; Ezmerelda check-ins on a timer, at the bar and when you walk up to her; "keep winning" only after a settled win. Drinks virtual and free. Settlement and math untouched. Tests: AXIOM0 44/45 (pre-existing "Demo pads only" failure), root 18/18, release 4/4; demo SINGS/SILENT unchanged. Push pending Howard's go-ahead.
