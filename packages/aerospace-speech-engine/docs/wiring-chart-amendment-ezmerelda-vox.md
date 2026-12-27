# Wiring Chart Amendment — Ezmerelda Vox Integrations (The Pair)

| | |
|---|---|
| Document ID | HRM-SPEECH-WIRING-001-A1 |
| Revision | 1.1 (amendment to Rev 1.0, 2026-12-27) |
| Date | 2026-12-27 |
| Status | Controlled — claims only what the cited tests prove |
| Scope | Adds the Ezmerelda Vox stack (Ezmerelda persona + Ollama bridge + Vox Populi engine + SpeechArbitrator) to the surfaces below. Play credits only; no sales paths; no campaign content. Ezmerelda Prime's vehicle gates are untouched — this stack is voice/host, never vehicle command. |

## A. Standing rules added by this amendment

**A0. THE PAIRING RULE (Howard, 2026-12-27 02:05 CST — standing rule, not a per-surface choice).** Wherever the Ezmerelda Vox stack is added, Ziggy stands alongside Ezmerelda: Ezmerelda hosts, Ziggy narrates and guides. The stack never ships with Ezmerelda alone. This applies to every surface in this amendment and to every future surface the stack reaches; a surface row that names only one of them is incomplete by definition.

A1. **One stack entry point.** Every integration imports the stack through `floor/speech/ezmerelda/ezmerelda-stack.js`. The pairing-layer files beside it are deployment copies of the Ezmerelda Vox package's `ezmerelda/` files, byte-identical (hash-verified by the integration battery). The engine is referenced from the speech package's single source (`../engine/src/`), never copied. When the package takes its final repo home, this one file is the swap point.
A2. **Channels for the pair.** Ezmerelda: channel 3, her authored Voice DNA (196 Hz warm alto). Ziggy: channel 4, his package-authored Voice DNA (118 Hz narrator's baritone) — the package's own wiring for the pair (`DEFAULT_ZIGGY_VOICE_ID`). Both are pitch/timbre identities authored as data, not clones of anyone. Where a working voice already owns a channel (Tower ch 3 on flight surfaces, Crew Chief ch 3 on the heli, the KC3D crowd band 4–7), the pair does not take it — the per-surface rows state the resolution in each case.
A3. **One voice at a time, across the pair.** On an engine surface both speakers share the package's **Stage** (conversation.js): the floor is granted to one speaker at a time and changes hands only as utterances complete. Priority classes: SAFETY > HOST duties / NARRATION (one class — the pair interleaves line by line) > GUIDE / CHATTER > AMBIENT. At equal class, the host takes the moment (rank 0) and the narrator is next (rank 1). Off-engine, the fallback sequencer (`duo.js`) preserves the same order into the surface voice path. Recorded lines never enter either queue.
A4. **Ollama locality.** The bridge speaks only to a local Ollama (host seat / cabinet / local play), per speaker. On the public site no bridge answers by design; `ask()` resolves `{ mode: 'fallback' }` and that speaker's scripted lines carry the turn. No surface may claim live conversation beyond a health-checked bridge.
A5. **Isolation, scoped.** The engine tier activates only where the serving layer sends COOP `same-origin` + COEP `require-corp` for that page (chart §1.2). Activation headers are scoped to the speech paths and the wired speech pages ONLY — never sitewide (a global COEP would break the station's YouTube embeds and other cross-origin content). Every surface below still fails closed where isolation is absent.

## B. Surfaces — voices, channels, fallbacks

### B1. Casino floor / members — WIRED (flagship)
Modules: `casino-floor.js` over `ezmerelda-host-core.js`. Ezmerelda hosts her home surface: members greeted **by name** (the members system supplies it), floor announcements, duty lines, conversation where a local bridge exists. Ziggy narrates the house's written parts — game introductions, house stories — alongside her.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (host) | 3 | Engine under isolation, via EzmereldaConversation on the Stage | Floor voice path (AudioEngine / scripted) |
| Ziggy (narrator) | 4 | Recorded narration primary where clips exist; engine (ZiggyConversation) for the rest | Floor voice path |

### B2. Discovery Flight — WIRED, phase-gated (host layer only)
Module: `discovery-host.js`. Recorded Ziggy clips (the 1,000-line library) are PRIMARY in all phases — Ziggy is this surface's recorded voice. The flight channels (0 Ground / 1 Instructor / 2 Student / 3 Tower) are unchanged from chart §3.1. Ezmerelda hosts the briefing table and the debrief. **Phase gate:** her channel 3 is shared with TOWER by phase, never simultaneously — in FLIGHT phase her speak path returns 'recorded' and invokes nothing; BRIEFING/DEBRIEF she may speak. Ziggy's unrecorded guide lines are ground-phase only, same gate.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (host) | 3 (BRIEFING/DEBRIEF only) | Engine under isolation | Recorded clips + AudioEngine |
| Ziggy (narrator) | 4 | Recorded clips PRIMARY; engine for unrecorded guide lines, ground phases | Recorded clips + AudioEngine |

### B3. Chamber Flight / KMKC tower + Helicopter Afrosphere One — WIRED (arbitration seam; the pair alongside the working voices)
Module: `flight-callouts.js`, composed over the R8 wiring binding (§3.2 / §3.3 unchanged: TOWER ch 3, PILOT ch 1, GROUND ch 0; CREW_CHIEF ch 3 on heli). The stack adds one arbitrated callout seam (SAFETY jumps the queue as policy; preempt:false always). Ezmerelda's host lines ride the surface voice path at the door — she does not take the tower's or the chief's channel. Ziggy narrates the experience (intros, grading, the story of the flight) at the fallback/recorded tier on these surfaces — the working voices own this engine.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (host) | door (voice path) | Host lines only | Surface voice path |
| Ziggy (narrator) | 4 (recorded/fallback tier here) | Recorded primary; fallback tier for unrecorded narration | Surface voice path |
| Tower / Pilot / Crew Chief | per §3.2/§3.3 | Unchanged | Binding's own fallback |

### B4. I-70 corridor cab (dev-kit cab) — WIRED
Module: `corridor-cab.js`. Ezmerelda rides as the cab's voice: deterministic telemetry callouts from SimKit rig state (overspeed SAFETY, brake-line SAFETY, articulation HOST, companionship CHATTER) with per-alert cooldowns. Ziggy guides: landmark narration edge-triggered from corridor state (Boonville bridge, Columbia, the Arch, Union Station), GUIDE class, once per landmark. Same state sequence → same callouts from both voices (replay-proven). She reads state and speaks; the module issues **no vehicle commands**.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (cab voice) | 3 | Engine under isolation (cabinet/local) | Cab adapter audio path |
| Ziggy (guide) | 4 | Engine on his package DNA; fallback tier off-engine | Cab adapter audio path |

### B5. KC3D citizens wake-on-talk — WIRED (conversation layer)
Module: `kc3d-citizens.js`. Citizens are statistical semi-souls, wake-on-talk; the words "sentient"/"alive" are not used for them anywhere in this integration. Citizens speak on the crowd band (4–7, AMBIENT, dropIfBusy — a citizen line never competes with a real voice), scripted first, with an optional local-Ollama reply in the citizen's scripted frame where a bridge answers. Ezmerelda frames the city as its host; Ziggy guides the visitor through it. **Channel resolution:** the crowd band belongs to the citizens on this surface, so Ziggy's guide lines ride the city talk path here rather than his package-default channel 4 — the justified equivalent, recorded per A2.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (host frame) | 3 (host-seat surfaces) | Host core tier | City talk path |
| Ziggy (guide) | talk path (yields 4–7 to the citizens) | Guide narration lines | City talk path |
| Citizens | 4–7 | Scripted wake lines; optional local-Ollama reply | City talk path |

Note: this supersedes chart §4's "Candidate" row for KC3D citizens — the surface's talk seam is now in hand as this module; the KC3D page binding ships with the corridor/KC3D passes, and this module is what it binds to.

### B6. Yard Court — WIRED as fallback tier only (recorded primary enforced in code)
Module: `recorded-primary-layer.js` (`createYardCourtLayer`). The court's ~200 recorded MP3s stay primary BY RULE: a line with a clip returns 'recorded' and nothing in the stack is invoked (battery-proven). Ezmerelda hosts at the door — never the judge. Ziggy's recorded narration is likewise primary; his stack tier serves only narration lines that have no recording.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (door host) | 3 | Door lines only | Surface voice path |
| Ziggy (narrator) | 4 | Recorded PRIMARY; stack tier for unrecorded narration only | Surface voice path |
| Judge Howard / court voices | — | Recorded, primary, untouched | — |

### B7. Truth Ave — WIRED as fallback tier only (recorded primary enforced in code)
Module: `recorded-primary-layer.js` (`createTruthAveLayer`). Same enforcement as B6 for recorded episode/drill lines and Ziggy's recorded narration; the stack serves unrecorded overflow and Ezmerelda's door welcome only.

| Voice | Ch | Tier | Fallback |
|---|---|---|---|
| Ezmerelda (door host) | 3 | Door lines only | Surface voice path |
| Ziggy (narrator) | 4 | Recorded PRIMARY; stack tier for unrecorded narration only | Surface voice path |

## C. Open items (honest remainders)

C1. **Scoped COOP/COEP** — activation headers ride the same release as these modules, scoped to `/casino-floor/speech/*` and the dedicated Ezmerelda host page inside that prefix. The embed-carrying sim pages (chamber-sims, kc-3d, court-3d — they host the radio's YouTube embeds) are NOT isolated in this release: COEP `require-corp` on those documents would put their embeds at risk, so their engine tiers stay dark and their fallbacks carry them — by design, with no speech lost. Activating them is a per-page embed-compatibility pass, named here as the remainder. Per-surface isolation verdicts are reported from live verification, not assumed.
C2. **Ollama presence** — live conversation exists only where a local Ollama runs (cabinet, host seat, local play), for either speaker. The public site runs scripted by design.
C3. **Package home** — the pairing-layer deployment copies in `floor/speech/ezmerelda/` track the Ezmerelda Vox package; when the package takes its final repo home, `ezmerelda-stack.js` is the single file that changes (rule A1). Ziggy's persona/DNA arrived from the package during this amendment (persona.js, 2026-12-27) — no swap point remains open for the pair.
C4. **Neural tier** — unchanged from chart §6.2: opt-in per surface, unverified in-browser; nothing in this amendment claims it.

## D. Test evidence

| Battery | Location | Result (2026-12-27) |
|---|---|---|
| Ezmerelda Vox integration | tests/test-ezmerelda-vox-integration.mjs | **29/29** — package-copy hash identity (incl. ziggy.js); no-engine-duplication scan; fail-closed without isolation (fallback carries all, suite never constructed); member greeted by name; recorded invokes nothing; arbitrator dispatch preempt:false on every call + both DNAs set (her 196 Hz ch 3, his 118 Hz ch 4); SAFETY queue-jump; ask() fallback (bridge down / no bridge) and live (mock Ollama NDJSON, ordered utterances); casino flagship greeting + rotation; **the Stage: narration waits while she holds the floor, then takes ch 4; SAFETY initiative jumps queued narration; host precedes narrator at equal class; both voices ride the fallback in order off-engine**; Discovery phase gate + narration clip-primacy; flight callout roles/classes + narration tier; cab determinism replay + cooldowns + alert classes + landmark narration edges; citizen crowd-band + drop-when-busy + guide line; court/truth recorded-primary enforcement for both her lines and his narration |
| Package determinism (unchanged) | speech package tests | 9/9 (chart §5) |
| Wiring battery (unchanged) | test-speech-wiring.mjs | 6/6 (chart §5) |
