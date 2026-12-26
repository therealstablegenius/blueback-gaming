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
