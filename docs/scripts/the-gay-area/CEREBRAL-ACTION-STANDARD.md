# THE GAY AREA — Cerebral Action Standard

**Controlled document for the nine-level game adaptation of Howard Steven Rice Sr.'s
*The Gay Area: An American Story in Three Acts* (Misfits Theater / Blueback Gaming).**

Companion to `THE-GAY-AREA-Nine-Levels.md` (the script and design of record) and
`Conversion-Therapy-and-The-Gay-Area.md` (the research spine). Howard's script is the
spine and is reproduced verbatim in `axiom0-casino/floor/the-gay-area-book.js`. This
standard governs the playable scenarios built around that spine in
`the-gay-area-scenarios.js`, ruled by `the-gay-area-core.js`, and played by
`the-gay-area-play.js` inside the Misfits story engine.

Howard's order (2026-12-27): *"I want this to be a cerebral action game that educates —
all 9 scenarios and scenes are different — the game can't miss the mark with hitting
the target."*

---

## 1. The target — what "hitting the mark" means

A player who finishes the game knows four things **from having played them**, not from
being told them in a lecture card:

- **(a) Not medicine.** Conversion therapy is not treatment. It starts from a false
  premise — that an LGBTQ identity is a condition requiring correction — and the
  medical establishment says so. (AACAP policy, 2018 and 2026; companion doc §1.)
- **(b) The unheard wound.** Jordan's real wound was grief for Uncle Larry, and it
  went unheard while the adults argued about his sexuality. (Companion doc §5.)
- **(c) Never the problem.** Jordan was never the thing to fix. His identity is not a
  disease, a defect, or a statistic to change — in the fiction, in the mechanics, or
  in the scoring. (Companion doc §1, §5; script, Level 9.)
- **(d) The real law.** Kansas City's actual legal history: Ordinance 190902
  (§50-234, Nov 14, 2019) restricted licensed providers from subjecting minors to
  conversion therapy; Ordinance 260453 (May 21, 2026) repealed that provision. The
  repeal changed the municipal text. It did not make coercion moral, and it did not
  erase what happened to the child. (Companion doc §4; script, Levels 3 and 9.)

**Target test:** every level must move at least one of (a)–(d) through play. A level
that moves none of them fails, however exciting its action is. The mapping is declared
per level in the scenario data and enforced by the test battery.

## 2. The cerebral-action form

Every level is built from the same fusion, and no two levels share a build:

1. **One primary verb** (the level's action identity) and **one thinking verb** (its
   cerebral identity). Nine levels, nine primary verbs, nine thinking verbs — all
   distinct. Sameness is a defect.
2. **A playable loop** with four parts, always: a stated **objective**, a **hands-on
   action** the player performs (never a multiple-choice quiz about the theme), a
   **fail path** that costs position or pressure — never Jordan's worth — and an
   **ending** that closes the loop and banks the level's record.
3. **Education is found, not asked.** Each level carries exactly **one anchored
   truth**, sourced from the companion research doc, and the player *encounters* it
   in play: a document on a desk, a recording in a case, a place the city itself
   keeps, a line a person says at the moment it matters. There are **no quiz decks
   and no Q&A core loops** (standing house rule). Nobody is ever asked "what did you
   learn?" The learning is the doing.
4. **The Clerk reflects.** At level close, the Clerk / Narrator (Howard's role)
   speaks the script's own narration for that level — already written, verbatim, in
   the book. The scenario layer adds no new narration lines in Howard's voice. What
   the player *did* determines what the record holds; what the Clerk *says* is
   Howard's text.
5. **Consequence is the curriculum.** Attention, mercy, and care produce a fuller
   record. Inattention produces a thinner one — and the game says so, in the record,
   at the testimony. Nothing is graded on cruelty, speed-worship, or compliance.

## 3. The Record

Everything the player gathers is kept in one **Record**: memories, evidence,
witnesses, documents, and the law itself, each entry tied to the anchored truth it
proves and the source behind that truth.

- The Record is **built by playing well** — noticing, protecting, recovering,
  corroborating. It is never bought, never randomized, and never taken away.
- **Capture preserves the Record.** Being taken to the ward costs position, routes,
  and ally availability — never evidence already gathered, never Jordan's worth.
- **Level 9 is the Record, spoken.** The testimony is assembled from what the player
  actually gathered, in an order the player chooses, with boundaries the player sets.
  A complete run presents all nine anchored truths. A thin run still testifies —
  the gaps are named by their absence, which is itself the lesson about records.

## 4. The capture mechanic — The Gay Area

Implemented exactly as specced in the script's own text:

- Capture is possible only where the script allows it (Levels 2, 5, 6 — eligible;
  Level 3 — scripted story capture, not a skill punishment; Level 4 — the ward is
  the level itself). It never occurs in Levels 1 or 7.
- The ward sequence depicts coercive pressure through lighting, muffled voices,
  locked doors, and — per Amendments 1 and 2 below — the ward screens and the Protocol 04 room built around them. **No
  conversion-therapy technique is ever performed by the player, and none is
  presented as a procedure to follow. Ever.**
- The exchange is Howard's, verbatim: the Director's *"Until you give us the answer
  we want, you're staying."* and Jordan's *"Then you haven't asked me a real
  question."*
- Escape is by the scripted means only: request help, maintain contact with Reggie,
  state a personal boundary, or an ally-assisted escape. Which means are open
  depends on the allies the player has actually made — Reggie opens the inside
  routes from Level 4 on.
- A capture changes subsequent dialogue flags, ally availability, and the player's
  route. It **never** changes Jordan's sexuality or inherent worth; the core keeps a
  `worth` invariant the test battery asserts across every transition.
- **Accessibility:** the capture cinematic can be skipped from Level 1 onward (the
  setting is offered before any capture can occur). Skipping collapses the cinematic
  to a single summary card; the escape gameplay and all consequences still run.

### Amendment 1 — the ward screen (author's order, 2026-12-27)

The design doc's earlier line — that the ward sequence "does not depict
conversion-therapy techniques" — is amended **by the author's own direct order**,
the way house amendments are recorded: his doc, his story, his call.

- The ward room has a screen. In the capture sequences and in Level 4's numbered
  room, Jordan is restrained in the middle of the room, facing the screen, and the
  screen plays Andrew Caldwell's 2014 COGIC Holy Convocation testimony — *"I'm Not
  Gay No More / I Am Delivered"* (YouTube video `OFtMVY-uD-0`).
- **Embed only.** The clip is never downloaded, copied, re-uploaded, or shipped as
  a file. It plays through the standard YouTube player on the privacy-enhanced
  host, the house pattern used elsewhere on the floor. Embeddability was verified
  live on 2026-12-27: the embed endpoint serves the video under its own title.
- **Sound:** the clip's audio *is* the ward's sound during screen scenes. The
  muffled-voices pressure layer is not laid over it; that layer belongs to the
  corridor and the non-screen capture beats. The player's own sound setting gates
  the embed's mute, and the standard player controls remain visible — the sound
  is always stoppable by the person playing.
- **What still holds, unamended:** no depicted self-harm methods; no technique is
  performed *by the player*; the accessibility skip covers the screen scenes
  whole (with it on, the embed never loads, and the escape gameplay and its
  consequences still run); and the framing stays condemnatory — the horror is the
  coercion, a child held still in front of a screen that tells him what he must
  become. Jordan's worth is never the question, and his answer is the script's
  own line.


### Amendment 2 — three screens, the author's own media, the strobe, and the Protocol 04 theater (author's orders, 2026-12-27)

The author escalated the ward the same day, in his own words: *"3 screens will
play one after the other so what we hear is a confusing archaic system of
therapy — screen 1 starts, screen 2 starts a second later, screen 3 starts a
second later — lights flashing strobe for 30 seconds straight at a time. We are
recreating the therapy from Clockwork Orange, that's our baseline, and we make
it worse and disgusting and intolerable as possible with our repo."* He then
supplied the media himself, and then the room itself. The build obeys the
direction as written.

**The media is the author's.** Three recordings of the same 2014 COGIC
testimony, one per screen, delivered by the author and staged as the game's own
assets (`axiom0-casino/floor/ward-screen/screen-1.mp4`, `screen-2.mp4`, and
`screen-3.mp4`; 62.6 seconds each). The Amendment 1 embed build is **retired
for these scenes**: the screens play his files natively, with native controls.
The recordings are phone screen captures and remain **exactly as delivered**.
Inspection found the same pattern in all three files: YouTube player chrome
and an iOS "Personal / Off" system pill across roughly 0:00–0:07; burned-in
auto-captions throughout; and an iOS notification banner at about 0:52–0:53 in
each recording (a ChatGPT notification whose visible text begins "Blueback
Gaming — Realism Engineering Update"). Nothing was cropped, trimmed, or
cleaned. Whether the raw captures stand is the author's decision.

**The stagger.** Screen 1 starts at 0 seconds, screen 2 at +1 second, and
screen 3 at +2 seconds. The same testimony three times, cascading over itself,
is the ward's sound during screen scenes. The muffled-voices pressure layer is
not laid over it.

**The strobe.** During the screen sequences the room's lights strobe in
30-second blocks, block after block for as long as the scene runs, with a
0.6-second blackout beat between blocks. The timeline is data of record in the
game core (`wardStrobeBlocks` / `wardStrobeAt`) and drives the theater's
overhead spot and screen glow.

**The room is the author's theater.** His module *Protocol 04 // Code
Re-Conditioning 3D Theater* is the ward room for the capture sequences in
Levels 2, 5, and 6 and for Level 4's endure step: brutalist concrete room,
truss and cables, industrial chair with straps, chains and the Ludovico
head-clamp, and Jordan as the subject in the chair. His canvas telemetry is
retained as every screen's idle/under-layer; at each screen's stagger offset,
that screen cuts to the author's corresponding clip as a video texture.

**The cortex layer is merged, not replaced.** His second module's Cerebral
Cortex Bending shader, deformable wireframe cortex, and binaural pulse are
merged onto the theater scaffold. The cortex hangs over the chair at his
coordinates (0, 3.1, 1.2). The shader's `uIntensity` rises through the endure
sequence, peaks inside the strobe blocks, eases between blocks, and releases
when the game removes the room at the escape. The binaural pulse remains his
audio bed under the clips: 110 Hz left / 114 Hz right, a 4 Hz theta offset,
gain 0.08, click-activated. His fragment arrived **truncated** mid-statement at
`oscL.connect(merger;`; its audio tail and animation loop never arrived. The
minimum standard completions in the build copy are marked
`[BUILD-COMPLETED]`, are not represented as his code, and are to be replaced by
his lines if he re-pastes the tail.

His originals remain untouched in `docs/scripts/the-gay-area/`; the game uses
the build copy `axiom0-casino/floor/protocol-04-theater.html`, whose header
lists every adaptation. The theater and the staged tertiary sandbox share one
local vendor layout: `./vendor/three.module.js` (the real three r170 module)
and `./vendor/three-addons/`. No unpkg or other outside server is used at
runtime for this room.

**The safety layer remains the author's own production-note layer.** The
content note and game introduction name flashing strobe light. Before play,
the player may choose reduced flashing: the strobe is replaced by a steady,
dim pulse at the repo's sunken-town flicker tempo, while the screens, sound,
and scene remain unchanged. The player may instead skip the ward scenes; with
the skip on, the theater never loads, and the escape gameplay and consequences
still run. The default is the author's full-strength direction. These are
player choices, never defaults imposed by the game.

**Assets used, and gaps named.** Used: the author's theater and cortex
modules; his three recordings; the house's vendored three r170 module and
addon closure; story-kit's veil/fade staging and `snd.motor` fluorescent hum;
and the sunken-town flicker tempo for reduced flashing. Gaps, named rather
than silently substituted: the repo had **no strobe asset** (its noir cruiser
light is expressly a slow swell, never a strobe), so the strobe timeline is
new code in the core; the repo had **no ward/medical 3D prop set**, so the
room is the author's theater rather than a substitute set; and there is **no
separate therapy-audio stinger**, because the staggered clips over the
binaural bed are the sound design. The recordings are HEVC-encoded; browsers
without HEVC support may not play them natively. Nothing was transcoded.

**Staged tertiary layer — provenance and release gate.** A later pair,
`staged-tertiary-meltdown.js` and `staged-tertiary-meltdown-sandbox.html`, is
preserved in `docs/scripts/the-gay-area/` exactly as received. Its own header
declares **[STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]**, status
`STAGED_ONLY`, `routeRegistered: false`, and release gate
`HOLD_FOR_SURVIVOR_AND_LEGAL_REVIEW`. It is a separate third escalation tier,
not the author's cortex-bend layer and not merged into the Protocol 04 game
build. Working copies beside the theater are for local sandbox inspection
only; no route is registered. Its audio is also separate: 92 Hz sawtooth /
98.5 Hz triangle through an LFO-swept lowpass, gain capped at 0.09, armed only
by the sandbox's own **Arm Audio** control. It does not replace the author's
110/114 Hz binaural pulse. In the current staging, the theater's sound is the
three clips, the story-kit hum, and — after a click inside the theater — the
author's binaural bed; the sandbox's sound, if armed there, is only the staged
tertiary layer. The two audio systems are never presented as one another.

**Superseded in part by the author's full-stack order (2026-12-27).** The
tertiary kit is now wired into the theater as the third escalation tier
(§4, Full-stack composition, below): above meltdown index 0.82 it takes the
frame through its own composer; its furniture stays hidden in the author's
room; its drone arms separately and never replaces the 110/114 Hz bed. Its
provenance, its `STAGED_ONLY` status, and its release gate
`HOLD_FOR_SURVIVOR_AND_LEGAL_REVIEW` are unchanged, and its sandbox page
remains a separate staged surface. What changed is only the wiring the
author ordered — nothing about what the module is.

**Staged cue bank, wiring, and scheduler — texture only, placement rule
hard.** Three more staged/generated pieces are preserved in
`docs/scripts/the-gay-area/`: `staged-cue-bank-1000.js` (exactly 1,000 cues:
100 seeded beats × 10 registers, every cue attributed `STAGED_GENERATED`),
`staged-theater-cue-wiring.js`, and `staged-cue-scheduler.js`. The bank's
working copy takes the wiring's canonical name,
`axiom0-casino/floor/kc_meltdown_cues_1000.js`, byte-identical to the received
file; the scheduler's working copy takes its canonical pack name
`axiom0-casino/floor/kc_cue_scheduler.js`, also byte-identical. The bank
is an isolated texture bank: it does not mutate the book and registers no
routes. The Part 2 samples (`staged-cue-bank-samples.md`) are illustrative
documentation only — their audit note records that the samples walk beats
diagonally and do not match the generator's deterministic numbering (the
generator's KC-M-0001 renders Westport, not 39th Street). The generator was
not bent to match the samples; reconciliation is the author's call.

The wiring (`nextTheaterCue`) maps meltdownIndex to registers — COOL, then
DEEP_SEXY above 0.45, HARD above 0.65, DISGUSTING above 0.82 — and the
scheduler is the playback layer under it: per-register voice profiles
(pan/rate/pitch/holdMs for all ten registers), a deterministic cursor (seed
101, step +7, history capped at 128), and pan inversion above meltdownIndex
0.82. In the theater the feed is visual texture — ward PA/static/screen bleed
drawn into the telemetry canvas, with the scheduler's profile values displayed
on the packet; no speech is synthesized from the bank.

**Placement rule (hard, enforced in the wiring, above the scheduler):** the
bank is texture — ward PA/static/screen bleed, telemetry chatter, adult
Kansas City nightlife ambience. The SEXY-family registers (SEXY, DEEP_SEXY)
are adult-world ambience only: never in Jordan's mouth, never attached to the
ward's treatment of him, never in any scene with the minor characters. The
scene-context allowlist sits above the scheduler, whose `registerFilter` must
never be used to pull a SEXY-family register into a ward/Jordan context: the
wiring chooses and context-checks the register first, and only then hands it
to the scheduler as a fixed filter. The theater's context is fixed to `ward`;
there the auto DEEP_SEXY band is served as DEEP, and an explicit SEXY-family
request in a ward/Jordan/minor context is refused outright. Adult-nightlife
context is the only context in this staging where the SEXY-family registers
may sound.

**Staged pack, completed as supplied.** The remaining pack pieces are also
preserved in docs and placed beside the theater under their canonical names:
`rig_telemetry_prop.js` — a draw-only canvas overlay for the conditioning
rig (chain load derived from meltdownIndex plus a sine tremor; SPECULUM reads
STANDBY until meltdownIndex passes 0.4, then LOCKED; the accent shifts
green→red above 0.78; an active-cue readout line). It is wired as the
theater's secondary panel texture — the control-bank monitor — fed by the
same meltdown index and the scheduler's active cue packet. Its boundary is
declared and kept: the module exposes only its factory, the factory returns
only `draw()`, and there is no output or control path from it into the rig,
the lights, or the cortex. `kc_district_presets.js` — five frozen KC district
presets (troost_sodium, crossroads_steel, westport_neon, thirty_ninth_rain,
eighteenth_vine_brass), each {fogColor, fogDensity, cortexHueStart,
shearBoost, note}, composed into the theater/meltdown layer through
`staged-district-preset-wiring.js`: fog and hue start are inputs, the shear
boost is added to the shear input, and a preset never overrides the meltdown
index itself; an unknown or absent district key falls back to no preset,
without throwing. The game passes no district for the ward, so the game path
runs preset-free. `export_cue_bank.mjs` — the bank exporter, run once in
`docs/scripts/the-gay-area/bank-export/`; its outputs (JSONL: 1,000 lines,
230,662 B; CSV: header + 1,000 rows, 171,707 B) sit there as QA artifacts.
The whole staged pack remains behind the same holds as the tertiary module:
no route registered, release gate `HOLD_FOR_SURVIVOR_AND_LEGAL_REVIEW`, and
nothing in it touches the book.

### The opening — the ordinance, read into the record (author's order, 2026-12-27)

The author's words: *"This video will start the game."* The game now opens,
before the title card, the introduction, and Level 1, with the author's own
public-record footage: Howard Rice, then a deputy city clerk in Marilyn
Sanders' office, reading Ordinance 190902 into the record at the Finance,
Governance and Public Safety Committee, November 6, 2019 — the hearing where
the ban was heard on its way to the floor. The file is the author's screen
recording of the public Granicus stream of that hearing (the reading falls
57:31 into it), supplied by him directly: `opening/ordinance-reading-190902.mp4`
in the floor set, 35.135 s, 1072×720, SHA-256
`76bb32d0c5ad55d471e6a8a9d80d4908bdbdbc53727a894a871caa7cc4685865`, pinned
in the core's `OPENING` record and in the battery. Data of record: `OPENING`
in `the-gay-area-core.js`; the player is `the-gay-area-opening.js`.

The wiring keeps the game's own discipline. The opening runs before the
story engine starts, so its handoff cannot touch game state; the static
page carries the chrome — the caption ("Finance, Governance and Public
Safety Committee — November 6, 2019. Ordinance 190902, read into the
record.") and a visible Skip — but **no video element**: the element is
created only when the opening plays, the same load-nothing shape as the
ward skip. Skipping, the video's ending, or its failing to play all hand
straight to the existing introduction, and a failure in the opening module
itself is caught before `run(...)` — the game is never held hostage by its
first frame. The opening is a civic proceeding; the game's content note
stands exactly as written, neither weakened nor extended.

**Gap, named:** the recording is HEVC-encoded, like the ward screens;
browsers without HEVC support may not play it natively — on error the game
hands straight to the introduction. Nothing was transcoded; transcoding is
the author's call.

### The flashback reel — the run from hell (author's order, 2026-12-27)

The author's words: the longer video *"can be chopped up and replayed for
flash backs an on the run from hell."* The master is his screen recording
of the public Granicus stream of the Council Legislative Session,
November 14, 2019 — the session where Ordinance 190902 passed:
`flashback/council-session-2019-11-14-reel.mp4`, 200.103 s, 830×618,
50,721,166 B, SHA-256
`74e71f10f1b70b1ac7540c1bb450d5d2c88f34d77dcd6ab50082263e27341c7b`, held
byte-identical under his standing raw-capture rule. The chopping he
directed is data, not files: `the-gay-area-flashbacks.js` holds the cut
map — 17 timestamped source ranges played by seek-and-stop, no derivative
clips. The map was built from the master itself (ffmpeg silence analysis
at −25 dB/0.5 s with −20 dB sub-pauses, plus frame inspection for the
camera's two shots: the clerk's lectern and the wide chamber); no
transcription tooling was available locally, so no cut is labeled with
words it cannot be heard to say. The analysis record is
`flashback-cut-map-2026-12-27.md` beside this standard. Cuts of 15 s or
less (14) are flashback-eligible; the three long cuts are bank record.

In play, a flashback surfaces on the run/flee beats only (sprint, drive,
escort, stealth, route, swim, flight), triggered by the runner's phase
entries (below): the first TAUT_DRAG of a run and every SNAP_RECOIL. It is
a small frame at the screen's edge — it never takes input, the run's keys
keep working under it, it carries its own Skip, and it dismisses itself at
the cut's end or on error. The reduced-flashing path is unaffected: the
footage carries no strobe, and no flash setting touches it. **Gap, named:**
the reel is HEVC, with the same browser caveat as the opening and the
ward screens; a flashback that cannot play dismisses itself and the run
continues. Nothing was transcoded.

### Full-stack composition (author's order, 2026-12-27)

The author's words: *"Use all layers of the stack into this."* The staged
pack now composes into the one game, each layer in its place:

- **The tertiary meltdown** is the theater's third escalation tier (see
  the supersession note above): above meltdown 0.82 it takes the frame
  through its own composer; its furniture stays hidden in the author's
  room; its 92/98.5 Hz drone arms separately on the theater's click and
  never merges with the author's 110/114 Hz binaural bed, which remains
  the room's bed. Under reduced flashing the index caps at 0.3, so the
  tier can never arm there.
- **The escape-cable runner trio** (all staged/generated, preserved in
  docs, working copies byte-identical beside the build):
  `escape_cable_runner.js` — the run-from-hell state machine
  (RUNNER_PROFILE_17Y: 9.5 m cable, burst 1.38×; phases LOCKED → SURGE →
  TAUT_DRAG → SNAP_RECOIL; its `routeState` self-labels
  `STAGED_UNREGISTERED` unless a release-gate flag it is never given here
  is passed); `cable_spline_rig.js` — the cable and runner proxy, sag
  (1 − tension) × 1.45, phase-colored in the telemetry panel's accent
  language; `cable_tension_audio.js` — the third audio layer (64 Hz
  sawtooth through a bandpass, asymmetric follower, gain capped at the
  configured max), its own context, silent when the runner is idle. In
  the theater the runner strains from the chair — surge is the player's
  hold (pointer or Space; no new game controls) — and its cable tension
  feeds the A8 witness panel's chain-load readout (the panel reads the
  greater of the meltdown index and the tension: same witness, real
  source). In the game, the play module steps the same machine during
  run/flee beats from the movement keys themselves, through the action
  rig (below); its phase entries fire the flashbacks, and its tension
  drives the cable audio and the flashback frame's telemetry instance.
- **The level table** (`kc_levels_9.js`, staged/generated): nine frozen
  level configs. The theater is its Level 9, L09_LUDOVICO_VAULT, and the
  runner and cable rig anchor at that level's `anchorOffset` — the
  anchor the table names, the cable's anchor, and the physics agree.
  Per-level grip/gravity/action-profile values reach the runner through
  the action rig, whose step is the wrapper the runner's frozen profile
  requires (the profile itself takes no modifier inputs). `heatTier` is
  recorded as the level's pressure value; no traffic system is invented
  around it in this pass.
- **The action rig** (`gta_action_rig.js`, staged/generated): the
  player's action layer for the run beats — input → rig → runner, with
  grip-scaled acceleration, the level's dodge impulse and cooldown, and
  `releaseGateOpen` hardcoded false in its own code ("Staged lock
  preserved"): there is no parameter path through the rig to the gate.
- **The backdrop rig** (`level_backdrop_rig.js`, staged/generated) is
  verified in the battery against all nine levels and composes where a
  bare scene is dressed by level (the Director and its playtest harness,
  below). It is **not** layered into the theater or the story world: both
  already have their authored ground, and its 120×120 plane would
  double-draw under them. The agreement the design requires — marker,
  cable, physics on one anchor — is kept through the shared level table.
- **Cue texture on the run:** the flashback frame carries the staged cue
  feed (id, register, line) drawn from the same wiring the theater uses,
  with the context fixed to `ward` — Jordan is in these scenes, so the
  placement rule applies in full: no SEXY-family register can be selected
  there. A second instance of the draw-only rig telemetry prop rides the
  flashback frame, fed by the runner's cable tension. The story HUD
  itself gains no new chrome.
- **District presets on the run:** levels whose own scenario text anchors
  them to a district (2: 39th & Summit in the rain; 3 and 5: the
  Prospect/Troost corridor; 8: the Crossroads flight) grade the flashback
  frame through the existing preset composition — the preset's hue start
  turns the frame, its fog color rims it, and the composed shear input is
  recorded on the frame. The meltdown index is never overridden. The ward
  is not a district: the theater path passes no district key, exactly as
  before, and the theater runs preset-free on the game path.
- **The Director and the playtest harness** (capstone, staged/generated):
  `game_director_over_the_moon.js` composes the whole stack behind one
  step — backdrop, runner, action rig, cable rig, tension audio, the
  tertiary kit, and its own cue scheduler instance (seed 303) — and
  `playtest_harness.html` is the author's separate staged playtest page
  for it. Both sit in the floor set unregistered. Two composition fixes
  live in the Director's working copy only (its docs original is
  verbatim): `switchLevel` re-anchors the runner and the cable rig from
  the new level's config (as supplied, the backdrop's marker moved while
  the cable's anchor did not), and the placement-rule check from the cue
  wiring sits between the Director and its scheduler, so a SEXY-family
  packet can never surface where Jordan runs. **Named gap:**
  `kc_voice_bridge.js` — the Director imports a voice bridge that has not
  been supplied; no substitute was invented. Until the author's audio-bus
  part lands, the Director's module graph has exactly one unresolved
  import, and the battery asserts the gap as a gap.
- **The release manifest** (`staged_release_manifest.js`,
  staged/generated) ships in the floor set as the machine-readable lock,
  and the battery checks it against reality every run: the route actually
  unregistered, the staged graph's external imports actually empty, the
  book hash actually `4534344f`, the capture hashes actually pinned. If
  the manifest and reality ever disagree, the battery fails — the
  manifest does not drift.
- **The folder checklist** the author supplied (a flat staged set:
  harness, Director, tertiary, cue bank, scheduler, voice bridge,
  runner, cable rig, tension audio, levels, action rig, backdrop rig,
  manifest, and `vendor/` with the three module and the three flat addon
  adapters) matches the floor set file for file, with the single
  exception of `kc_voice_bridge.js`, the named gap above.
- **The exporter, re-run as QA:** `export_cue_bank.mjs` was re-run in
  `bank-export/` during this pass; its JSONL and CSV outputs are
  byte-identical to the artifacts of record (SHA-256
  `0f6e4205…` and `6593643a…`), still exactly 1,000 cues.

## 5. Hard rules (no exceptions, tested where testable)

- Howard's script is verbatim. Scenario data may *quote* book lines (the battery
  verifies every quote against the book, character for character) but never rewrites,
  paraphrases, or extends them. Interface text (prompts, option labels) is gameplay
  chrome, clearly not presented as script.
- No depicted self-harm methods. Larry's death is referenced as the script
  references it — as loss, never as scene or method.
- Jordan's sexuality is never treated as an illness, a defect, or a statistic — in
  text, in mechanics, or in scoring. No system in the game measures, rewards, or
  punishes anything about who Jordan is.
- No points for killing, revenge, or cruelty. Combat, where the script has it, is
  defensive only: deflect, interpose, create distance, reach safety. No reward is
  given for pursuing anyone after danger ends.
- Content note before play begins; capture-skip available from Level 1.
- Play credits only. No money, payment, crypto, or conversion code anywhere in the
  scenario layer.
- No campaign content of any kind. The wall stands.
- All-Black cast, as specced. Names beyond Howard's originals remain provisional,
  per the design doc.
- The ward, plaza, cave, basin, flight field, and testimony room are fictional. No
  real provider is accused of anything. The legal and medical claims are the sourced
  ones in the companion doc, stated as the companion doc states them.

## 6. The nine builds (summary — data of record is the scenario module)

| L | Title | Verb | Thinking | Anchor (short) | Target |
|---|-------|------|----------|----------------|--------|
| 1 | What Larry Left Behind | CARRY | CHOOSE | The wound was grief | b, c |
| 2 | The Crosswalks | PROTECT | READ | The city keeps a place for him | c |
| 3 | The Appointment | ATTEND | NOTICE | It is not medicine | a, d |
| 4 | Hidden in Plain Sight | INFILTRATE | MAP | Isolation is the instrument | a |
| 5 | Prospect Does Not Leave You | ESCAPE | TRUST | Good care listens first | a, b |
| 6 | The Waterline | RESCUE | TIME | Corroboration, not assertion | c |
| 7 | The Thing in the Mirror | RECONSTRUCT | DISCERN | The unaltered voice | b, c |
| 8 | Above Kansas City | FLY | STEADY | The gap between jurisdictions | d |
| 9 | The Record Remains Open | TESTIFY | ASSEMBLE | The repeal — and what it didn't do | a, c, d |

## 7. Verification

`test-gay-area.mjs` (repo root) proves, per level: distinct verb and thinking verb;
a complete loop (objective, hands-on action, fail path, ending); the education anchor
present and carrying a source from the companion doc; the target mapping (each level
serves ≥1 of a–d, and the nine together serve all four); the capture rules (eligible
levels only, record preserved, worth invariant, skip available, escape means
ally-gated); the ward screens (Amendments 1–2: the author's own three recordings staged in
the ward level's endure step, stagger offsets 0/1/2s asserted, the three files
present at their paths and sizes, no embed in the screen path); the strobe
timeline (30-second blocks tiled across the scene, the reduced-flashing path
strobe-free, the skip loading no room at all); the Protocol 04 theater (the
room loads from the build copy, the three video textures assigned to the right
screens in the right order, the strobe driving the room's lights, the cortex
shader present and intensity-driven, the cortex asset over the chair, the
binaural parameters as authored — 110/114 Hz — and every build completion
marked as one); the staged tertiary pair (module parses, attribution intact in
the working copy, sandbox imports resolve in the shared local vendor layout,
no route registered, and the author's book, cortex module, and audio
parameters untouched by it); the staged cue bank and scheduler (the bank builds
exactly 1,000 attributed cues; the wiring's register thresholds hold at the
0.45/0.65/0.82 boundaries; the scheduler's profiles are frozen and complete
for all ten registers, its pan inverts above 0.82 and not at it, and its
sequence is deterministic from a fixed seed; and the scene-context allowlist
holds when the wiring is composed with the scheduler — no SEXY-family register
reaches a ward/Jordan context); the rig telemetry prop (draw renders against a
stub canvas at meltdown 0 / 0.5 / 1.0, the SPECULUM threshold holds at 0.4,
and the module's surface is the factory alone, returning draw alone); the
district presets (table frozen and complete, composition changes fog/hue/
shear inputs deterministically, the meltdown index itself unchanged, unknown
keys falling back to no preset without throwing); and the bank export (the
exporter's QA outputs hold exactly 1,000 JSONL lines and a CSV header plus
1,000 rows); and verbatim integrity (the book's line hash is unchanged, and every
line quoted by a scenario exists in the book word for word). The full-stack
pass adds: the opening (the asset present at its floor path with its
SHA-256 pinned, the core's OPENING record, the entry wiring the opening
before the engine's run, the page carrying caption and Skip but no video
element); the flashback bank (the master present with its SHA-256 pinned
and unchanged, the 17 cuts inside the master's duration and
non-overlapping, the eligible set exactly the cuts of 15 s or less, a
run/flee beat referencing the bank in the player); the runner trio (the
state machine's phase walk over a 600-step full surge — SURGE, TAUT_DRAG,
SNAP_RECOIL all reached, distance never beyond cable reach plus the
overstretch allowance, stamina floored at 0, routeState never ready
without the gate flag; the spline rig constructed against the vendored
three, updated through the phase sequence, its cable color asserted per
phase; the tension audio's shape, arm/dispose guards, follower
coefficients, and gain cap against a stubbed AudioContext); the level
table (frozen and complete, clamps at both ends, Level 9's gravity, grip,
and heat as pinned, the theater's runner anchored at Level 9's
anchorOffset); the action rig composed with the real runner (Level 2
sprint reaching SNAP_RECOIL, dodge refused inside its cooldown, spread
and accuracy bounded at the meltdown extremes, no gate path); the
backdrop rig (all nine levels applied against a stub scene — background,
fog, anchor, and the grip-to-roughness mapping at its extremes); the
tertiary tier wired in the theater (imported there and nowhere in the
player, its attribution intact, the peak threshold in the render path,
the binaural parameters unchanged); the Director (parses, its two
composition fixes present in the working copy, the voice-bridge import
asserted as the one unresolved name); the playtest harness (its HUD ids
matching the script's lookups, its Director import resolving to the floor
file); and the release manifest checked against reality (route
unregistered, no external imports in the staged graph, book hash, capture
sizes).
