# Blueback Living City multiplayer — first development sandbox (#231)
**HOLD — not production, no merge or deployment.** Roadmap #228. First scoped increment, 2026-12-26. Original code, no imported assets or real information. Node 24/Linux; no dependencies beyond Node's built-in HTTP, cryptography and SQLite.

## Capability ledger
| # | Capability | Status / boundary |
|---|---|---|
| 1 | Shared server-authoritative persistent city | Tested local slice: two simultaneous native HTTP clients; one bounded fictional 8×8 cell; durable server checkpoint, not the KC real-geometry world. |
| 2 | Municipal applications, shifts and permissions | Planned. No municipal role issued. Next increment: explicit fictional role/shift state machine and permission matrix. |
| 3 | Player-managed shops employing NPCs and consenting humans | Planned. No jobs, shop ownership or account ledger in this branch. Coordinate #230 and #229/#234 before any integration. |
| 4 | Opt-in proximity voice, mute, block, report and moderation | Tested local **block and structured report** slice only; no microphone, voice, mute, moderator interface or enforcement. |
| 5 | Game-only hearings, civic meetings and sports roles | Planned. Respect existing #225 municipality and #227 court capstone; no new authority or real case. |
| 6 | Durable inventories, roles, permissions and economic accounts | Planned. Only avatar state, block flags, command sequence/receipts and fictional reports persist; no inventory, permissions or balances yet. |

## Reproduce
From repository root with Node 24 on Linux:
```sh
node --test --test-timeout=15000 sim/multiplayer/sandbox.test.mjs
node sim/multiplayer/demo.mjs
```
The harness uses random ephemeral secrets, an OS-assigned loopback port and a separate private temporary directory. It cleans up after itself. Nothing is installed, no actual game identity or account is touched. The two clients' snapshots agree after concurrent moves, and the demo verifies byte-equivalent projected snapshot and idempotent receipt after restart (after both reauthenticate). 17/17 local focused tests passed on Node 24.24.0: auth, ownership, strict schema/bounds, concurrent/restarted retries, retired sequences, rate limits, privacy, per-seat report capacity, explicit disconnect/session rotation/expiry, malformed/missing checkpoints, host/origin/body guards, single storage owner, abrupt process loss after commit, and rejected durable write rollback/retry. PR-only focused CI requests the same test and demo; no deploy job.

## Authority and data contracts
- Only binds 127.0.0.1 on an ephemeral port. Native test client only, browser Origin/Sec-Fetch-Site and noncanonical Host refused. No CORS, no route wiring, no externally accessible service. HTTP plaintext is acceptable only inside this trusted local test host; it is NOT a secure public transport or identity system.
- Exactly two provisioned **synthetic** visitors. Caller generates distinct high-entropy 32-byte secrets (never commit them), passes in memory; server hashes credentials and session tokens. A successful POST /session with {seat,secret} rotates the seat's bearer token, expiry five minutes. GET /snapshot, POST /command and POST /disconnect require the current bearer token. No URL credentials, logging, cookies, real names, GPS, device IDs or real authority. Sessions never persist and reboot invalidates them. Explicit leave/rotation/expiry remove peers; HTTP transport loss without leave is detected only on expiry, not a realtime heartbeat. No raw media.
- Each command is strictly shaped, actor derived from authenticated session, bounded by a per-seat monotonic sequence. Move uses one cardinal grid step, block sets only actor's preference, report permits only three fixed fictional categories and the other seat. No arbitrary coordinates or actor override. Commands require exact next sequence; last 32 receipts have canonical fingerprint and replay unchanged, conflicting and retired sequences fail closed. Rejected mutations do not consume a sequence. Retry after ambiguous network failure with the same sequence and payload. Accepted receipt only after transactional commit.
- One private SQLite checkpoint transaction persists state, internal revision, receipts and reports atomically (FULL synchronous). Separate SQLite write lease prevents a second local authority; OS releases on process exit/crash. Missing/invalid existing rows fail closed rather than reset; use only an isolated mode-0700 directory on a trusted local filesystem. No real saves, network filesystem, replicating cluster, encryption-at-rest integration, backup/migration/recovery tool, or malicious-local-admin protection. Server-side internal revision is not exposed.
- Snapshots project only self and currently connected, mutually unblocked peers in fictional coordinates. View-version hash is based solely on the projected data, so hidden report or hidden peer movement does not advance the other player's view. This is a content version, not a global ordering number; clients discard older in-flight polls by request order. Blocking hides both peers' live presence, including positions. A player may infer blocking/disconnect from absence, but no private report payload/revision or peer block flag is returned. Report queue is restricted to eight fixed-category reports per seat, ensuring peer spam cannot consume the other seat's slots; no free text, public report endpoint, actual sanctions, moderator workflow or retention/deletion control. Do not collect real reports in this prototype.
- Fixed-window per-seat request budget (default 12/s), bounded login and invalid-auth budgets, bounded body/header/connection counts and timeouts. Not production DDoS defense: quotas are process-local, reset on restart and can burst at window edges. No client-supplied timestamps, real movement speed/geometry validation, avatar collision, prediction, push transport, or latency SLA. The synthetic grid is not an actual KC parcel and cannot map to GPS.
- All state is explicitly fictional. No actual dispatch, emergency response, professional authority, identity provider change, Broadcastify, purchases, real payment/wallet or regulated services.

## Integration and release blockers
Inspected main 347f046077d1: `axiom0-casino/floor/kc-3d.js` uses KC tiles/geodesic, existing CivicMap, NPC souls, shops, driving, living city and public-safety panels; `src/kc-tiles.ts` documents read-only public dataset origins (Census TIGERweb / DOT NAD public domain, FEMA/ORNL CC BY 4.0) and `maps/README.md` OSM ODbL / GeoNames CC BY 4.0. No data fetched, copied, GPS mappings or licenses changed. Keep later map integration under #232/#233, preserve required provenance and license attribution; verify source rights and privacy before any map/presence linkage. No new license dependency here. No edits to runtime or shared gates, only sim/multiplayer and its own PR workflow.

#244 life uses canonical focal resident IDs; #250 economy has an offline play-credit ledger; wait for agreed stable NPC/entity IDs with #229/#234 and one shop/wallet authority with #230. Don't duplicate employment, balances, or role state. #254 / #217 metadata reconciliation and municipal #225 are distinct. #225 earlier full run 51923639329 failed (module-loading/narrator backlog). Current GitHub metadata shows #225 merged and its newer exact-head 892ca0e0 municipal run 51976459403 and graphics 51976459387 succeeded; this supersedes the earlier run for that head only, not an approval or evidence of a current deployment. #227 remains development-only. The full current-main suite, relevant existing regressions, build/release/SaaS, graphics and paired visual/integration checks on this candidate are **not run locally**; focused CI is not a substitute. Reconcile latest main and check actual exact-head gates and Howard's express release approval before any merge or deployment. No production registration/analytics, TLS, shared tenant isolation, threat-model review, accessibility, real moderator/review workflow, consent/deletion, penetration/load tests, or multi-node failover evidence yet.

## Next experiment and economics
Next engineering pass: expand the tested server contract with a fictional role application/shift permission matrix, deny self-grant and cross-seat mutation, and validate restart/replay; coordinate role names/IDs before touching the existing city. Then a consent-gated invitation pilot only after security/accessibility/moderation gates: compare paired versus unpaired fictional civic onboarding with 100 pairs (200 potential visitors), record authorized aggregate concurrent users, invitations accepted, D7/D30 return, creator return and paid membership conversion only if approved. No real telemetry in the sandbox; actual values, operating cost, revenue and unit economics are unknown.

Illustrative sensitivity only, not forecast or authorization: 200 visitors × assumed +5 percentage-point conversion × assumed $15/month membership = 10 incremental members / $150 gross monthly. Against an assumed $50 incremental monthly hosting/moderation/test cost (excluding staff, fees, refunds, tax), contribution would be $100 before those omitted costs; at $15, four incremental memberships cover the illustrative $50. Do not charge or activate any payments. Measure actual cohort outcomes and safety reports before making decisions; no manipulative engagement. The $1M gross monthly objective is aspirational, not achieved sales.

## Purpose and communications extension
See [NPC Semi-Souls](SEMI-SOULS.md) for the new v2 development contract, contact consent, simulated calls/text, phone verification adapter and six-workstream handoff.

## Contact center and practice shifts
Run `node sim/multiplayer/contact-center-server.mjs` for the isolated local browser preview. It accepts only a fictional demo phone number; external delivery remains disabled. Role/shift/task and achievement authority is in `civic-roles.mjs`. See [Increment 2](SEMI-SOULS.md#increment-2--contact-center-role-shifts-and-achievements-dec-26) for reproduction, limitations and release gates.

## Dec 27 reserve increment — fictional shop employment consent

The latest local pilot supersedes the initial capability ledger above: all six capabilities have **limited tested development slices**, none production verified. Schema 4 adds an authenticated two-seat fictional shop (fixed owner and consenting applicant, no actual employment) with training/application/withdrawal/hire, timed on-site practice shift, conflict prevention with civic shifts, completion, resignation and release. No payroll, new NPC identity, canonical GPS, inventory money or real provider. See [Increment 3](SEMI-SOULS.md#increment-3--two-seat-shop-consent-and-shift-authority-dec-27) for API, 34-test evidence, privacy/trust limitations, #230 authority boundary and next experiment. Existing contact-center preview remains single-seat, not a shop UI. Full release/build/graphics/visual/integration gates and explicit approval are required; keep reserve.


## Dec 28 reserve increment — session-only human voice authorization

Adds a **policy-only**, default-off human-to-human voice eligibility contract; no actual media, microphone, provider, or transport. Unlike NPC speech rendering, this is a separate future live-person permission seam. See [Increment 4](SEMI-SOULS.md#increment-4--session-only-proximity-voice-policy-dec-28) for routes, safety and replay semantics, test evidence and gates. Both old voice/speech and all other game systems remain unchanged.

## Dec 29 reserve increment — private moderation review and retention

Schema 5 adds opaque report IDs and a seven-day **synthetic** logical retention window, optional independent loopback-only reviewer capability (default disabled), private bounded review and idempotent closure without sanctions, transactional legacy migration and retention/replay tests. No microphone, real reports, public auth/staff role, actual privacy compliance or media. No existing games/map/source data/runtime or shared workflows changed. 48/48 local focused tests and recovery demo passed; 3/3 separately selected pinned-main KC fixture tests passed, not live playability or full gates. [Increment 5 contract and limitations](SEMI-SOULS.md#increment-5--private-moderation-review-and-bounded-retention-dec-29). **HOLD** under map stability stop and release freeze.

## Dec 30 reserve increment — ephemeral fictional reviewer session

The independent optional synthetic reviewer bootstrap capability is no longer accepted as a review bearer. Native loopback `POST /moderation/session` with exactly `{"secret":"<synthetic bootstrap secret>"}` issues a fresh five-minute bearer for private list and close; subsequent successful login rotates the single lease, `POST /moderation/disconnect` revokes it, and restart, expiry or observed clock rollback invalidate it. Disconnect is allowed even with the normal review quota exhausted. Review credentials are not stored; no new schema, real identity, moderator staff role, sanctions, or media. The close path rechecks the same lease after reading its body, so an admitted delayed close cannot commit after rotation. Existing report retention and durable player receipts are unchanged. 53/53 focused local tests and two-client recovery demo passed. [Detailed contract](SEMI-SOULS.md#increment-6--ephemeral-reviewer-session-dec-30). **HOLD / reserve only** under the December 29 map-expansion pause/stability stop and December 26 release freeze.

## Dec 31 reserve increment — private decision audit

Schema 6 adds an independent reviewer-only, bounded closure audit: opaque report ID, server closure
time and fixed `closed-no-sanction` outcome only. Atomic closure/retry/recovery, separate seven-day
logical retention, 64-record fail-closed cap and lossless schema 5 migration preserve existing player
state. No real reports, sanctions, actual staff role, new credentials, media, outside source or
payments. Local exact-parent 53/53; candidate 60/60 focused tests and two-player recovery demo passed;
three selected unchanged pinned-main KC fixture checks passed separately. No full or live map/browser
gate claimed. [Contract and limits](SEMI-SOULS.md#increment-7--bounded-synthetic-reviewer-decision-audit-dec-31).
**HOLD / reserve only** under the December 29 map-expansion pause/stability stop and release freeze.
