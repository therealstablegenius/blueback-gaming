# NPC Semi-Souls — shared living-city identity, purpose, and communications

Howard's direction (Dec 26): NPCs should not stand indefinitely or walk aimlessly. They know who they are, where they work, what they are doing, speak to visitors and other residents, text, email and call after consent. The six multiplayer capabilities are the central integration surface. Semi-Souls are fictional simulated characters, not conscious people or real city officials.

## First tested increment (development only)

Three original synthetic residents, explicitly not canonical KC resident IDs, have stable names, occupations, workplaces and interests. A deterministic 24-hour synthetic schedule offers rest, meals, two bounded half-hour travel windows, work, community activities, and leisure. Idle status is not a failure if intentionally resting; purposeless standing or all-day wandering is. The module computes plans and bounded dialogue, not actual 3D motion or navigation. NPCs share short conversations during lunch/community/supper and send an in-world text after work (one per resident/day, deterministic event ID). These are projected scripted event fixtures, not stored autonomous relationship memories or actual texts to phone numbers. Plans are computed using a synthetic server-clock minute and do not claim local KC time, real workplaces or actual geolocation.

The existing authenticated two-seat sandbox gains `GET /semi-souls` and actor-owned sequenced commands on its existing `POST /command`:
- `npc-meet` (npc): bounded proximity to one of three synthetic encounter anchors. These anchors are fixtures, not live NPC navigation.
- `npc-opt-in` (npc, channel): only after meeting. Channels: inbox, call (in-game), email, sms, telephone. A deterministic NPC-authored follow-up is created; in-game inbox received and in-game call ringing. Real channels are **held-provider-unconfigured**, not delivered.
- `npc-call-answer` (npc, answer accepted/declined): own simulated call only. No actual media connection.
- `npc-revoke` (npc, channel): withdraw consent and remove corresponding pending item. Other player cannot see personal contact state.
- All existing sequence, ownership, quotas, SQLite atomic receipts, rollback, replay, lease and recovery guards remain. Schema 1 checkpoint migrates to schema 2 preserving existing fields and adding private contact state. No arbitrary text, number, email address, private location, recipient override or professional authority accepted in NPC commands.

A separate phone-enrollment module validates E.164 input, uses an injected verification adapter, supports a six-digit code, three attempts, five-minute expiry, revocation and opaque provider contact reference. Tested with a fictional number and fake verifier; **no SMS provider, real number, actual OTP transmission, real call, or email activated**. Process-local state only; no actual production registration endpoint or UI. NPCs must never see raw phone numbers, email addresses or verification credentials. A separate browser speech adapter queues local English system speech only after user activation/opt-in, keeps transcript and stops speech on disable; mocked tests only, no actual audio/device claim or live UI integration. No microphone, audio recording or remote voice clone.

## The visitor experience — production target, not shipped

1. Arrival: an NPC reacts to a validated shared-cell/venue encounter, greets only if visitor opted in to speech, introduces name/role/workplace/current purpose. A transcript always available, quiet mode and mute.
2. Conversation: visitor chooses a topic (what do you do, where do you work, what are your plans, community events, invitation). Future voice input requires independent explicit microphone permission; no recording by default. Keep NPC identity clearly fictional. Never solicit private details.
3. Contact card: visitor can choose **In-game inbox**, **Email**, **SMS**, **Phone call** separately. No preselected checkboxes. Number entry: international format, verify ownership by one-time code via authorized provider; email similar verified link. Do not ask for actual number in the game until approved provider, notice, secure vault, privacy controls and verified opt-in are complete.
4. Follow-up: NPC encounters, scheduled activity, invitation, requested reminder or agreed shift produce a bounded, server-approved fictional template. Contact authorization checked at send time, not just creation. Real external contact requires visitor consent for the particular NPC/channel, verified address/number, clear fictional sender identity, provider configured, age-appropriate eligibility and region rules. No unsolicited advertising or campaign messaging. No actual city-business or emergency claims.
5. Calls: in-game ringing and accept/decline, user-initiated real callback request only; caller label clearly Blueback fictional NPC, optional scheduled callback, never repeated after decline. Actual telephone provider and local/remote speech transport are separate gated work. No emergency dispatch or actual professional authority.
6. SMS: first consented welcome, requested activity reminder, replies to approved NPC-specific thread. Support STOP/START/HELP with provider compliance; STOP revokes external SMS, no automatic re-enable after subsequent encounter, no sending to real contacts from address book. Real opt-in must be verifiable by provider. Quiet hours, daily global/contact rate caps, deduped event IDs, retry limits, delivery receipts, dead-letter queue and abuse review needed before enabling.
7. Email: similar verified address, clear sender/reply handling, unsubscribe and user-specific consent. No scraped contact addresses. Real delivery providers (mail/SMS/voice) not selected or connected; cost, licensing and legal/compliance review outstanding.
8. NPC-to-NPC: local dialogue at shared venue, text message after mutually relevant activity, invitation/event acknowledgments and bounded memory updates. Internal NPC channels never call real-world phone/email/SMS endpoints.
9. User contact center: list contacts, channel-specific mute and unsubscribe, block NPC, delete/export personal consent and contact data, no communication after permanent revoke. Strong access checks, encrypted contact vault and retention/deletion policy, no sensitive data in logs, independent abuse/review workflow.

## Six central capability workstreams and acceptance

| Capability | Purpose and authoritative integration | Acceptance before production |
|---|---|---|
| Persistent multiplayer city (#231, #232) | Shared world/actor/version identity, presence and location. NPC work/home/venue assignments; route with destination instead of aimless behavior. | Multi-session agreement, reconnect, state/version migration, proximity validation, authoritative position, walking budget/path failures/fallback, no GPS disclosure, physical graphics/performance. |
| Municipal roles and shifts (#231/#229/#234) | Fictional skills/application/orientation, transition pending→qualified→assigned→on-shift→off-shift. Work tasks give daily purpose. | Authorization, role application and shift tests, deny cross-actor mutation, no legal/professional authority or actual dispatch, safe rest/fallback. |
| Player-managed businesses (#230/#231) | Shared shop ID, owner, vacancies, consented employment, schedules, stock and service demand. Existing economy owns conserved play-credit balances, not this module. | Single ledger, no duplicate account or NPC identity, inventory/receipts conservation and replay, employee consent, no real purchases or regulated product. |
| Proximity voice, texts, calls, email (#231/#234) | NPC introductions, conversation and opt-in contact profile. In-game voice/text first, verified external delivery separately. | Permission/consent, scoped moderation, per-recipient limits, no contact leak, phone/email verification, STOP/unsubscribe, provider status/no-delivery failure test, actual audio/browser/accessibility quality. |
| Court, civic and sport roles (#231/#234) | Fictional hearings, civic sessions, teams and events with schedule and participant permissions. No real legal process. | Preserve #225/#227; access/role checks, fictional scenarios, voluntary participation, accessibility and venue integration, never real arrests, actual professional advice, dispatch or claims. |
| Durable inventories and economic accounts (#230/#231) | Server-authoritative item ownership, role grants, receipts and single non-redeemable play-credit account mapping, not separate money. | Transaction atomicity, balance/stock reconciliation, permissions/revocation, concurrent/retry/reconnect and migration; no real payments, wallet, banking or token activation. |

## Workstream handoff

- #229 Life: stable numeric canonical NPC IDs; personal calendars, work/rest/family and social plans. Keep NPC household/age authority there. Test no extended unassigned idle/walk, not constant forced activity. 
- #230 Economy: own employment, shops, production, inventory and play-credit ledger; expose immutable fictional receipt/shift events. No new parallel accounts or competing wages.
- #231 Multiplayer: shared server state, authorization, verified contact references and private consent, moderation and idempotent communication intents.
- #232 GeoTwin: provenance-approved fictional anchors and venue IDs, collision/route validation without personal addresses. Keep reported positions fictional.
- #233 Mobility: route duration, transport and bounded arrival/fallback; no live responder coordinates or programmatic Broadcastify access.
- #234 Cognition: stable goals, needs, interests, social memory, event dedupe, dialogue and purposeful activity selection; NPC↔NPC internal messages only. Use bounded deterministic schedules for all 50k with detail on demand, not permanent model inference or claims of consciousness.
- #228 master: stagger development and deployment; owner approval after exact current head validated. No unapproved activation of provider, charges, real contact collection or deployment. Existing games and other drafts remain untouched.

## Tests / gaps
Node 24: existing 17 tests preserved; new tests cover finite walks and rest/work, stable introduction, deterministic NPC conversations and internal text, proximity and private consent, held outbound channels, simulated call, revoke and restart, v1→v2 migration, mock phone verification and local speech adapter. Total 24 tests. Browser/physical voice, actual RTC/SMS/call/email, live UI, canonical NPC route/state sync, actual work/business/court/sport/inventory mechanics, security/privacy review, full regression, graphics and visual gates remain outstanding. No real visitor or revenue measured. This development contract is not a real-world communications service.

## Next increments
A. Connect synthetic contacts to a dedicated development UI (masked phone input, verification result, per-channel consent, inbox, call controls, local speech/transcript) without real provider or game route.
B. Integrate role application/shift permissions and fictional task completion; export events to life and economy, validate no competing authority.
C. Integrate consented shop employment and invites, shared court/civic/sport roles and mapped purposeful routes. 
D. Expand safe NPC communication to canonical resident IDs only after contract approval. Add bounded event journal + replay, user consent deletion, moderation and rate limits.
E. Evaluate an authorized production contact-vault and verified external provider in a separate approved staging change; no actual transmission until verified consent, delivery cost/safety/region review, security tests and explicit release approval. 

## Increment 2 — contact center, role shifts and achievements (Dec 26)

Run **from this development branch only**, Node 24:
```sh
node sim/multiplayer/contact-center-server.mjs
```
Open the private localhost launch URL printed by the process. It uses an ephemeral loopback port, an unguessable fragment capability for the local preview APIs, and a separate temporary native sandbox. Stop with Ctrl+C; demo state and keys are removed. Do not expose, port-forward, deploy or use the launch capability as a production session mechanism. Browser refresh must reopen the printed launch URL. The native server still rejects browser-origin access; the limited preview bridge uses a single synthetic operator seat and keeps native credentials on its server. All API data requires the launch capability, and POST demands same origin. No real PII, phone/email provider, paid service or actual game route. The phone form accepts **only** the reserved fictional +12025550101 and demo code 123456; any other number is rejected locally and by the bridge. A verified demo number never enables external delivery. The in-game inbox, simulated calls and consent buttons use the existing authoritative sandbox commands and durable contact state, rather than UI-only mock status. Local speech requires a deliberate enable action and suitable installed device voices; no microphone.

Role application flow is now implemented in the original sandbox's schema 3:
- `GET /roles` self-private role catalog and state; `POST /command` types `role-apply` (role), `role-orient`, `role-shift-start`, `role-task` (task), `role-shift-end`, `role-resign`.
- Five fictional roles: library assistant, parks steward, civic meeting clerk, court observer and sports participant. Each owns a bounded task ID and synthetic destination cell. Application → practice orientation → qualified → at assigned synthetic venue → on shift → allowed task → finish shift; no self-issued role/authority/credit. Fixed synthetic game-clock start window 08:00–17:00, one 60-minute shift. Expired shift blocks tasks, wrong venue and cross-role task denied. Active shift must end before resignation. No real legal/professional authority, court proceedings or competition simulation.
- Completing a permitted task awards one durable, nontransferable practice achievement per role. No monetary balance, goods ledger, actual stock, wages or employment relationship. This is an inventory/permission slice only; #230 retains economy and real game shop authority.
- Schema 1/2 checkpoints migrate to schema 3 preserving positions, reports, consent, command receipts, sequences, and previous view contract. New role and contact mutations use existing atomic receipts, role ownership, reload/retry and per-actor privacy.
- Actual local Node checks: 28/28 tests, including previous 24 and 4 additional (role auth/orientation/shift/task, venue and expiry, HTTP contact center, schema 2 migration), two-client demo passed. Browser check script `node sim/multiplayer/contact-center-browser-check.mjs` is optional and requires Playwright plus working Chromium. Attempted local headless browser QA was blocked: Playwright installed, Chromium executable missing (the system wrapper points to missing /usr/lib/chromium/chromium). Browser visual layout, actual interaction/device/audio, accessibility, full exact-current build/regression/release/graphics/visual gates not yet verified. Do not claim these passed.
- Six capability status: persistent city local two-seat tested; municipal roles/shifts tested fictional slice; player-managed business still planned and dependent on single #230 ledger/IDs; communication consent/block/report, simulated inbox/call and demo number tested, real transport/delivery disabled; court/civic/sport permission/task slice tested (not full games/hearings/team systems); durable nonfinancial practice inventory tested, financial/economic accounts planned. NPC profiles still three synthetic identities and schedule projection; no canonical 50k integration, actual map navigation, real contact delivery or paid membership changes.

Next: integrate purpose scheduling with #229/#234 canonical residents and mapped fictional venue IDs from #232; then single-authority shop ownership/employment invitations/events with #230; implement full in-game voice transport, moderation and consent/privacy operations; real SMS/email/telephony provider selection and controlled verification pilot only after explicit scoped approval and full quality/security gates. No actual revenue or authorized player analytics claimed.

## Increment 3 — two-seat shop consent and shift authority (Dec 27)

**HOLD — local development only.** Native authenticated API, not an update to the contact center, existing KC renderer, or a live game. One explicitly synthetic shop ID `sim:corner-pilot` matches the economy #230 draft's fixture ID only; there is no canonical resident, parcel, business or account mapping. The server provisions visitor-a as its practice owner and visitor-b as its only potential human practice employee; neither can select, impersonate or grant another identity.

- `GET /shop` is authenticated and returns the relevant participant projection. Training is private to the applicant. Only the applicant can train/apply/withdraw/resign/start/complete/end a shift; only the owner can hire/release. A hire requires the applicant's current explicit application following practice training. Withdrawal wins if it precedes the hire in serialized server order; if hire commits first, resignation remains available. No unsolicited contact or forced employment.
- `POST /command` accepts the exact fields `{seq,type,shop:"sim:corner-pilot"}`; the only extra field is `task:"shelf-check"` for `shop-task`. Other types: `shop-train`, `shop-apply`, `shop-withdraw`, `shop-hire`, `shop-resign`, `shop-release`, `shop-shift-start`, `shop-shift-end`. No worker ID, wage, amount, item, authority, timestamp or arbitrary content is accepted.
- One shift at a time; server clock 08:00–17:00 start, 60 game minutes maximum. Worker must be within one Manhattan cell of synthetic anchor (5,1) at start and completion; at least two game minutes must elapse. One practice completion per synthetic day; no civic/shop shift interval overlap. Finishing clears the shift; resign/release cancels it. Expired/incomplete shifts do not earn completion. Location is evaluated only at start/task, not continuous supervision. Owner can be offline after hiring, not a live attendance system.
- Either block denies further collaborative actions and hides shift/completion details from the owner while blocked; existing shared application/employment status is visible to its two parties. Worker may withdraw/resign/end shift, owner may release regardless of block. Unblocking alone does not create employment; an existing consented practice relationship remains until resignation/release. No position, contact data, reports or receipt history in the shop projection. No actual moderation or sanctions.
- Atomic schema 4 checkpoint adds bounded shop state. Schema 1–3 fixtures migrate without resetting earlier consent, roles, reports, positions or command receipts; invalid shop invariants or overlapping stored shifts fail closed. Same authenticated actor/command sequence/strict receipt replay, durable write rollback, quotas, and restart invalidation of sessions as prior increments. Only latest practice completion is kept; no wage obligation, payroll event or transferable inventory.
- Economy #250 already owns synthetic payroll. Future integration must agree on canonical worker/shop IDs, one shared transaction authority, a durable idempotent completion event with ownership/consent and funded wages checked at execution time. Do not translate this practice completion into a payroll command yet. NPC hiring is explicitly held until #229/#234 canonical ID/availability handoff and #230 authority; no new NPC identities, official jobs, balance, money or payments. No imported data/assets/license claims.
- Reproduce with `node --test --test-timeout=15000 sim/multiplayer/sandbox.test.mjs` and `node sim/multiplayer/demo.mjs`. Baseline 28/28 on exact previous head; candidate **34/34** with six additional cases: actor/consent/strict schema, timed venue/date and restart, block/withdraw/release privacy, civic overlap and expiry, v3 migration/corrupt checkpoint, failed storage write and exact retry. No full suite, graphics, paired visual, release/build or integrated production tests run. No new UI/audio/transport. All full gates and Howard release approval outstanding.

Current checklist (tested development slices, zero production capabilities verified): (1) two-seat server snapshots; (2) fictional civic roles/tasks; (3) shop consent plus practice shift, NPC job/ledger/UI integration held; (4) consent and block/reports plus simulated calls/text and mocked local speech, actual voice/mute/moderation operations held; (5) practice civic/court/sports permissions, actual activities held; (6) badges and durable role/consent state, financial accounts held. Next: actor-specific proximity voice consent/mute/revocation policy, then approved transport and moderation review. No authorized metrics of concurrency, invitations, retention, creator conversion or actual revenue.

Suggested eventual approved opt-in pilot: 100 pairs, compare practice shift invitations vs independent activities; measure accepted invitations, D7/D30 return, safety reports and creator repeat activity alongside consent withdrawal. Illustrative only: 200 visitors × assumed +3 percentage-point conversion × assumed $15 membership = 6 additional members, $90 gross/month; at assumed $60/month extra hosting/moderation, $30 before staffing/fees/refunds/tax; four members cover $60 at $15. No cost incurred or measured conversion, no charge authorization. Existing $1M/month gross target remains aspirational.


## Increment 4 — session-only proximity voice policy (Dec 28)

**RESERVE / HOLD.** Synthetic two-seat native sandbox; not a working voice call, moderation staff interface or public service. No provider, microphone, WebRTC, audio-frame path, recording, real coordinates, real identity, analytics, spend, payment or actual professional authority. Existing durable schema stays at 4. No changes to KC renderer, map, existing narration, canonical NPC IDs, shop/economy ledger or other worker files.

### Authority and privacy
- `GET /voice` (current bearer) returns only `{fictional:true,transport:'disabled',seq,enabled,muted,canSend,canReceive}`. The two directional flags are diagnostic eligibility, **never a media capability/token**. The peer's raw preferences, reason for denial, location, reports, token and IP are not returned. Eligibility can indirectly reveal whether a nearby peer is available. A nonconsenting player sees the same denial whether a peer is present or not.
- `POST /voice` is exact JSON `{seq,enabled,muted}`; no actor/target or supplied position. Actor derives from the live bearer and is reauthenticated after the request body. Only current-session preference changes. Default is off; both peers must explicitly enable, be authenticated at evaluation, be within two Manhattan **synthetic tile units** (not metres), and be mutually unblocked. A listener's mute stops that direction only; opt-out stops both. Coordinates are read from the current server checkpoint, not client GPS. No authorization is retained or exported when either moves, blocks, mutes, opts out, disconnects, rotates credentials, expires or the server restarts.
- `seq` is a separate session revision starting at 0 (first valid client mutation >=1). A strictly greater safe integer supersedes the current preference, allowing newer revoke to win even if a delayed older opt-in arrives afterwards. Exact current-version retries do not mutate; conflicting and older revisions return 409. Preferences and mute are ephemeral, never persisted or reflected in the durable city sequence. Each new session requires fresh opt-in. Block/report behavior remains on the durable command path; no new moderation records or sanctions.
- The existing native-only host/origin checks, bounded JSON, authentication and per-seat budgets apply. If a control is rate-limited, a future client must stop capture/playback locally immediately, retry revocation and fail closed rather than treat a stale result as authorization. Current prototype has **no capture, playback or media endpoint at all**. Disconnect loss without a POST is detected at the existing five-minute session expiry; future realtime transport must use short heartbeat/lease expiration and immediate enforcement on both directions. A rate limit or stale poll must never leave a real microphone/stream open.
- Prior focused CI passed on `c6e180bb`. Local execution workspace unavailable (handshake failed); 16/16 pure-policy cases executed in an isolated JavaScript harness using the exact generated policy function bodies. Six new Node tests are committed for hardened native HTTP auth, strict schemas and owner scope, mutual consent/range, mute/block/report privacy, delayed revocation, disconnect/rotation/expiry/restart, request limits and malformed policy inputs. Existing 34 tests retained; targeted native HTTP suite and recovery demo require exact-head PR-only CI; no local Node/SQLite/browser execution claimed.

### Remaining gates and next experiment
Before any actual voice transport: explicit provider/license and privacy review, game-safe age/consent policy, transport threat model (short leases, TLS, no exposed connection metadata, server-side membership enforcement on **every** send/receive and immediate track stop), user-facing mute/block/report, staffed private moderation/review and retention/deletion design, accessibility/headset/mobile tests, abuse/load/reconnect simulation, current-main full/build/graphics/visual checks and Howard's separate approval. Do not add independent wallet or duplicate shop/NPC authorities. Real map integration remains #232/#233 dependent; synthetic fixtures are not real streets/people.

Next experiment after release gates: consent-only pair onboarding with and without a proximity-voice invitation; allow decline and leave with equal access, measure authorized aggregate invite acceptance, time-to-first voluntary collaboration, D7/D30 returns and safety reports, not forced listening or time spent. Example sensitivity only: 100 consenting paired visitors × assumed +3 percentage point incremental membership conversion × assumed $15 monthly = $45 hypothetical gross monthly; assumed $30 incremental hosting/moderation test cost leaves $15 before staff, fees, taxes and refunds. No actual metrics or costs measured, no purchase authorized. Current concurrent players, D7/D30, invited friends, creator retention, paid conversion and revenue remain unknown; $1M/month is aspirational.

## Increment 5 — private moderation review and bounded retention (Dec 29)

**HOLD — local synthetic prototype only; Howard's map stability stop and release freeze remain in effect.** This supersedes the older statement that reports lack a review/deletion path. The current branch is still not the playable KC world, nor a real moderation, identity, media or municipal system.

- Existing two-seat native report commands remain fixed-category (harassment, unsafe-conduct, spam), eight pending reports per seat. Schema 5 extends each private report with a randomly generated opaque 128-bit ID and server-side creation milliseconds; the existing immutable command receipt and internal revision remain intact. Schema 1–4 checkpoints migrate transactionally; legacy report age was not recorded, so the seven-day window starts at migration while preserving existing report categories, actors, receipts, roles, shop, and city projection. Invalid duplicate IDs fail closed. No player or contact-center route exposes review data.
- The optional in-memory `moderatorSecret` configuration must be a distinct 43-character high-entropy random base64url value (use `newSecret()`). Disabled by default; the loopback native endpoint returns 404 when disabled. It is **not** a third player, service account, real staff role or public auth system. It is hashed and compared in constant time; do not persist or distribute the capability. No credential change in existing applications. Start a new isolated process with a new secret for rotation. Moderator capability cannot log in as either visitor and does not authorize city commands. The existing native Host/Origin/body guards apply and separate reviewer/invalid-review-auth rate budgets prevent them taking player request capacity.
- GET `/moderation/reports` with the independent capability as a Bearer credential returns only `{fictional:true,reports:[{id,reporter,target,reason,createdAtMs}]}` (synthetic seats, category, time). No location, global revision, receipt, audio, contact details or other state. POST `/moderation/close` accepts exactly `{"id":"<opaque-id>"}`; a valid request returns `{accepted:true}` whether the report is present, already closed, expired or unknown. No automatic warnings, penalties, sanctions or ban/disconnect; no free text, case evidence or export. Closure is transactional, frees only the reporter's queue capacity, survives restart, and exact original player command retries cannot recreate records. Failed storage writes cannot acknowledge closure.
- Seven days is an illustrative **synthetic** retention policy, not a real compliance decision. Logical pruning runs at startup, before report submission, on reviewer list and close, through the same private SQLite checkpoint. Idle/stopped databases do not sweep on a timer; wall clock must be trusted (backwards drift delays expiry). SQLite secure_delete is enabled, but this is not proof of forensic erasure or a backup/export deletion guarantee; bounded command receipt fingerprints may remain until retired. Do not collect real reports or recordings. No production moderator sessions/RBAC/audit/appeal workflow, mandatory safety escalation, real staff access, public service transport, or legal/privacy assessment. Real case retention and evidence handling require separate approved policy. Reviewer close intentionally keeps no case outcome or sanction history.
- Voice remains opt-in eligibility only; no actual voice transport or media grants. Block and mute remain under the existing actor/session rules; reviewing an allegation cannot change them.

### Reproduce and evidence

On Node 24.24.0/Linux from repository root: `node --test --test-timeout=15000 sim/multiplayer/sandbox.test.mjs` — **48/48 local tests passed**, zero failures/skips; eight added moderation cases cover independent authorization/disabled default, bounded projection, invalid payloads, concurrent/durable close and retry privacy, per-seat capacity, exact seven-day boundary and restart, expiry when review is disabled, legacy migration, separate quotas, duplicate-ID fail-closed and durable write failure. The existing two-client demo `node sim/multiplayer/demo.mjs` passes with identical projected snapshot and exact receipt after restart. This is isolated local code only. No actual browser, map boot, production deployment, real moderator or staff workflow was tested here.

Main inspected at `2d167919707197df80b547dc2fb7d3bb19e955af`: KC 3D boot watchdog, route/imports, and three pinned current-main original fixture tests (shared grid boundaries, real-record address/corner fixture, exact tile clipping) were inspected/tested read-only; **3/3 selected fixture tests pass**, not a browser or live check. Main/branch workflow triggers inspected, no matching production trigger for this draft branch/diff. Existing main scheduled Map worker and restore-capable Monitor remain active; separately flag to release/map owner, do not trigger, change or restore. GitHub reported latest main Cloudflare job success and Azure job failure, not proof of live map health. No actual direct deployment inventory available through approved connector endpoint. #225 historical full suite module-loading/narrator failure retained; later merge does not clear this branch. #227 is development-only. Actual branch is behind current main, full build/graphics/audio/visual, desktop and mobile-emulated map boot/control/navigation/asset/context-recovery, full regression, security, integration and explicit Howard approval remain required before release. No shared code, source, geography, map, other worker branch, production route, purchase or deployment changed.

### Capability ledger and next experiment

Six limited tested development slices; zero production verified: persistent synthetic city/snapshots; role/shift permissions; two-seat shop opt-in & workforce (NPC employment and wages held for #230); voice consent/mute/block/report and now local review/retention (media and real moderator model held); civic/court/sport roles/task permissions only; nonfinancial practice inventory/permissions (economic ledger held for #230). #229/#234 NPC IDs and clocks, #232/#233 anchor and map contracts still need agreement. Next: moderator session expiry/rotation and audit-safe fictional review decisions as a separate development pass, then only approved short-lived transport enforcement after privacy/security review. No licensing dependency added; provider and actual content/map terms still outstanding.

After approval/gates, compare synthetic review workflow task completion and accidental exposure against a manual control; only then evaluate optional adoption (concurrent visitors, D7/D30, invites, creator return, paid membership conversion). Actual metrics, costs and revenue unknown. Example sensitivity **assumptions only**: 100 monthly fictional reviews × 3 minutes saved × $30/hour = $150/month equivalent review time, less assumed $50/month tooling = $100 equivalent value before training/overhead (not cash revenue or cost commitment). Measure actual safety and accuracy first; no monetization or provider charged.

## Increment 6 — ephemeral reviewer session (Dec 30)

**Reserve only — do not merge/deploy.** This supersedes Increment 5's direct bearer capability. Scope: independent local synthetic reviewer session lifecycle, not a staffing or real-world incident-review application. No geographical expansion, map assets, map runtime, production routes, canonical IDs, shop/payments, real data, outside services, credentials for existing systems or other workers' branches changed. The schema remains 5: the private bounded report queue, synthetic seven-day logical retention and transaction-based closure are unchanged.

- `moderatorSecret` is an optional synthetic bootstrap secret (distinct from the two seat secrets, default disabled). An explicitly native loopback `POST /moderation/session` request with strict JSON `{"secret":"<bootstrap>"}` returns `{token,expires}`; a fresh randomly minted 256-bit bearer is distinct from the bootstrap, stored in memory only as a hash. The bootstrap and seat credentials never authorize reviewer list/close. Login has a separate bounded quota; invalid attempts cannot replace an existing reviewer session. Response is no-store. No existing credentials are changed.
- One active reviewer lease per sandbox process, five-minute absolute lifetime, no refresh by access. New successful login rotates the old lease. Only the current reviewer bearer can disconnect; neither stale nor player tokens can revoke a newer lease. Reviewer disconnect is available even if the normal review quota is exhausted. Expiry, process restart and observed backwards/invalid clock revoke the reviewer; a later return to the former time does not revive a revoked token. This is a local trusted-clock proof, not a distributed clock or rollback-defense guarantee. Login may create a new lease using the independently provisioned synthetic secret.
- A reviewer bearer never grants player commands or access to other player state. The close route validates the exact same active lease again after its asynchronous request-body read, before the synchronous durable transaction; a rotation or revocation while the body is pending cannot close a report. No new case outcome, automatic penalty, or audit history is added. An idempotent retry after new authorized login remains safe, but this is not a real moderation case workflow.

### Reproducibility and next gates

Exact parent e57b9845: 48/48 focused baseline tests passed. Candidate, Node 24.24.0/Linux: `node --test --test-timeout=15000 sim/multiplayer/sandbox.test.mjs` passed 53/53, zero failures/skips, including strict bootstrap/in-memory-only credentials, expiry at the exact boundary, rotation/revocation/restart, observed backwards clock, isolated quotas and an admitted partial HTTP close deliberately rotated before its body completes. Existing 48 tests preserve prior semantics (review calls migrated to the new bearer). `node sim/multiplayer/demo.mjs` verified identical city snapshot and exact receipt after restart. No geographic data or map content acquired; no browser/live map playability, multi-node, actual staff identity, media transport, security review or full current-main graphics/build/audio/visual/integration gate is claimed. Single shared owner/clock/event-delivery contract remains pending with #229/#230/#234; practice completion is never payable. Current main 08e82d6c was inspected and both production deploys failed; #347 has contemporaneous conflicting observer availability and failed smokes, not a release authorization. Map worker disabled, monitor still restore-capable; no change made to either workflow. No dependencies or provider licensing obligations introduced; actual voice provider and data/media terms remain held.

Six capabilities each have a limited tested development slice; zero production verified. Next: design a bounded audit-safe synthetic review outcome without retaining report text or granting sanctions; agree real moderation/privacy, shared authority and transport lifecycle before integration. Actual concurrent users, D7/D30, invite acceptance, creator retention, conversion, and revenue remain unknown. Illustrative later experiment only: for 100 consenting paired visitors, an assumed +3 pp conversion at assumed $15/member yields $45 incremental gross per month; assuming $30 marginal monthly hosting/moderation test cost leaves $15 before staff, fees, refunds and tax. No telemetry, actual spend, sales, pricing or payment activation.

## Increment 7 — bounded synthetic reviewer-decision audit (Dec 31)

**HOLD, reserve only.** The local fictional sandbox now uses checkpoint schema 6. No changes outside
`sim/multiplayer/`, no production route or credentials, map runtime, geographic layer, asset,
NPC, economy or other workstream change. The review action remains *close without sanction* and
does not alter either visitor, any game permission, voice consent, shop, role, inventory, receipt
or city revision. It is not a legal finding, real moderation decision, or professional authority.

- An authorized independent reviewer lease can GET `/moderation/decisions`; the same native
  loopback restrictions, default-off switch, five-minute rotating session, no-store response and
  shared reviewer request quota apply. The private response is
  `{fictional:true,decisions:[{id,closedAtMs,outcome:"closed-no-sanction"}]}`.
  An opaque synthetic report ID is retained to correlate the closure, not a reporter or target ID.
  No category, original report time, location, text, media, evidence, credentials, global city
  revision or other player metadata is copied. The opaque ID is linkable by a reviewer who has
  previously seen the pending report; this is data minimization, not anonymization.
- The existing exact `POST /moderation/close` body and success shape are unchanged. For a present
  unexpired report, removal and one decision append commit together in the same SQLite transaction.
  The server records its own nonnegative clock time, refusing a clock earlier than report creation.
  Concurrent retries, unknown IDs, previously closed IDs and expired reports cannot fabricate a
  decision; success remains generic for those no-ops. No user-specified outcome or sanctions.
  An expired report is not treated as reviewed. A previously admitted close revalidates the
  original reviewer lease after body read, and rejected storage writes leave both queue and audit
  unchanged. Original player receipt retries remain immutable and cannot recreate a closed report.
- At most 64 unexpired decisions; once full, a new closure fails closed with 409
  `review_decisions_full` rather than evicting an unexpired decision or discarding a report without
  audit. No-op retries still succeed. The seven-day logical retention clock is independent for
  pending reports (from creation) and decisions (from closure); they prune on start, review, close
  and submission, even if reviewer access is disabled. A stopped/idle database does not actively
  erase, and backward wall-clock movement can delay expiry. This cap and retention are synthetic
  development choices, not a real privacy policy or production capacity recommendation. Production
  requires operational safe-capacity handling, real access-control/appeal policy, secure audit
  retention, clock review, durable authorization and threat modeling. The log is not tamper-proof.
- Existing schema 5 retains original unexpired report IDs and timestamps; schema 1–4 retain
  legacy migration semantics (timestamp from migration). All upgrade to an initially empty
  decision list; past closures are unknowable, not invented. Restore validation rejects duplicate
  decision IDs, mixed pending/closed IDs, malformed or foreign fields, non-fixed outcomes, and
  invalid time/count. No existing actual save or asset is opened or modified.

### Evidence and release hold

Exact parent `7071e2187e86bd7792f27967fa69be28f5454f25`: 53/53 focused tests and the two-player
restart/retry demo reproduced locally. Candidate: Node 24.24.0/Linux
`node --test --test-timeout=15000 sim/multiplayer/sandbox.test.mjs` — 60/60, zero failures/skips;
seven new cases for the private projection, idempotent concurrency/restart, independent expiry,
cap/backpressure/expiry recovery, v5 migration, invalid checkpoint detection and trusted-clock
rejection; existing rollback and stale-lease checks also assert no incorrect decision. The
two-client recovery demo again returned identical snapshot and exact receipt after restart.
Unchanged three selected map fixture tests from main `175f3af813c5e4e5353dbe2b97421af8528f63b5`
passed (grid, existing address records, tile-edge clipping); five mirrored input blobs matched.
No external data collection. Only existing fixture code was read. This does **not** prove live
map boot or playability. Exact current main had failed Cloudflare and Azure workflows; 12:37 CST
#347 monitor reported 22/34 checks and 0/5 browser smokes, while a separate observer reached
selected public routes. Existing release/map owner retains diagnosis; no restore, rollback,
map-expansion or deployment action here. The draft remains behind main. #225 historical failure
is not a waiver; #227 is development-only. Full current-main build, graphics, audio, visual,
desktop/mobile-emulated map boot, controls, navigation, assets/WebGL recovery, integration,
privacy/security checks and explicit approval remain HOLD.

Six limited tested development capabilities, zero production verified. Actual media and reviewer
identity/staff workflow, shared canonical actor/clock/event delivery and economy remain held.
#229/#230/#234 coordination: an opaque reviewer decision is internal synthetic moderation only,
not a payable receipt, cross-device checkpoint, real incident or external event. No new sources,
provider charges or licensing dependencies. Any voice transport requires separately approved
provider/media terms and default-deny enforcement.

Next experiment after gates: compare reviewer task success, duplicate closure, expiry and unintended
data exposure for consenting synthetic tests, without using real reports. Then measure concurrent
visitors, D7/D30 retention, invited friends, creator return and paid membership conversion using
authorized aggregate sources only. Illustrative sensitivity, **not forecast or actual revenue**:
1,000 eligible monthly paired visitors times an assumed one percentage-point incremental conversion
times assumed $15 membership = $150 incremental gross/month; assumed $50 monthly marginal test
operations leaves $100 before staff, fees, refunds and taxes. Actual volumes, adoption, operating
cost and revenue unknown; no pricing, telemetry, purchases or payment activation authorized.

## Increment 8 — detached synthetic authority / event-envelope review (Jan 1, 2027)

**HOLD — development only.** Proposed contract to coordinate with #229 (life), #230
(economy) and #234 (cognition); not an adopted canonical schema. This module is not
imported by the sandbox server or any game. No mapped world, shared runtime, state
migration, storage adapter, payment, actual actor identity, user data, media, provider,
network or production change. Existing checkpoints, maps and assets remain intact.

- A test-only independently supplied scope consists of fixture world, owner, actor and
  producer labels plus a trusted-*in-the-fixture* logical tick. All four labels must
  match independently on both the checkpoint and candidate. Fixture prefixes and
  bounded strings are mandatory; real user IDs, arbitrary metadata, report IDs, free
  text, coordinates, currencies and actual wage/authorization events are not part of
  this format. It is not authentication; the caller is trusted test code, not a player.
- One bounded synthetic stream, a strictly increasing sequence and nondecreasing
  fixture tick. The only kind is nonpayable practice observation, with a fixed
  activity allowlist. The event ID deterministically binds all four labels and sequence;
  the SHA-256 envelope digest binds the full fixed payload and prior digest.
  A versioned, replay-validated checkpoint starts at a scope-specific genesis.
  Hashes are ordinary integrity checks, not signatures or protection against an
  attacker who controls the whole log; do not infer tamper-proof identity.
- Read-only review rejects foreign context/checkpoint/envelope, mismatched IDs or
  payload, broken lineage, missing state, sequence gap/conflict, older/future clock,
  and stale expected digest. Exact retries after JSON round trip and later entries are
  no-ops. The 32-entry cap holds new observations without pruning existing entries.
  Both same-parent forks can be individually eligible; neither is selected, and
  reviewing one against a hypothetical projection of the other detects conflict.
- A valid review returns detached proposed checkpoint and expected revision/digest
  only. Every outcome explicitly denies write, delivery and payment authority.
  It does not create a real receipt, choose a winner, mutate the original checkpoint
  or apply a side effect. Actual identity/consent renewal, common world/clock/owner
  mapping, multi-producer conflict rules, cancellation/reissue, an authenticated atomic
  latest-checkpoint CAS and dedup/outbox/consumer permission remain joint gates.
  Economy journal #250 remains sole prospective economy authority; detached life
  review #244 chooses no winner; neither is consumed or imported here.

### Evidence / release status
Pinned parent 20ae59318bd77febd35f004978421656231823e0 (all 16 multiplayer input
blobs matched), native Node 24.24.0: 60/60 existing focused cases. Candidate:
71/71 via `node --test --test-timeout=15000 sim/multiplayer/sandbox.test.mjs`
(11 new contract tests; 0 failed/skipped); both parent and candidate
`node sim/multiplayer/demo.mjs` confirm identical snapshot and receipt after restart.
The separate exact-main a68684a05f08a8ff2098f665b4ab09910fb6d934 reference passed
3/3 selected existing KC grid/address/tile-edge fixture tests using five
byte-verified source files. No new map acquisition or offline expansion: existing
fixture only; not production playability. Main was 333 commits ahead of the draft
merge base at intake. Latest observed Azure push failed; #347 at 10:37 CST reports
22/34 services, 0/5 browser smokes, 31/200 sampled missing and no republish.
An earlier independent observer reached ten public endpoints; scope retains
read-only diagnosis and does not infer global outage or authorize a restore.
Map worker disabled; current main monitor report-only, shared production Worker
workflow manual reviewed-SHA only. Older draft's deploy/restore workflow definitions
remain unchanged and do not match this branch push or focused PR event.
Full current-main build, graphics, visual, audio, security/integration,
desktop/mobile map boot/movement/navigation/assets/WebGL recovery and separate
Howard approval remain HOLD. #225 historic failed full gate not waived; #227 dev-only.

All six capability slices remain limited development tests, none production verified.
Next: solicit compatible review status/identity/clock naming from #229/#230/#234;
do not integrate transport or delivery without an agreed contract and safeguards.
After approval, compare two-seat consented practice completion and disconnect recovery
against the original single-seat baseline; report only aggregate authorized CCU,
D7/D30, invites, creator retention and conversion. All actual values and operating
costs remain unknown; no collection or spend. Illustrative, not revenue or forecast:
if 500 eligible monthly paired visitors and an assumed 2 percentage-point incremental
conversion at assumed $15/month, gross increment is $150/month; hypothetical
$75 incremental ops leaves $75 before staff, fees, taxes and refunds.
No price, purchase, checkout, deployment or charge authorized.
