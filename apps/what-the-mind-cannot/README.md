# WHAT THE MIND CANNOT — Let the Hands Do It

An original Blueback Gaming / Howard Rice Media cinematic psychological action thriller.  
**Reserve-only vertical slice. No production deployment, shared menu changes, or existing game changes.**

## Play
Open `index.html` in a modern browser using a local static server. No external packages needed. Click Enter Meridian to allow sound. Keyboard, pointer, touch buttons, subtitles, effects gain, optional browser speech, checkpoint, pause, and restart are included. Mobile browser/device audio has not been verified.

This is a schematic top-down prototype, not yet a realistic 3D or geographically verified Kansas City world. Vehicle mode is a movement state, not a finished driving physics system. The generic manifestations are fictional, non-human illusions. The game can be completed without hearing any cues. No assets from any other game are included. Every named human in the fictional cast is Black.

## Story and campaign
Source: Howard Rice Media manuscript, founded on December 28, 2026 line: "Let the hands do what the mind can not." The supplied text covers the Mending, Raising and Carrying. Later mission story beats and all dialogue not drawn directly from the manuscript are proposed original adaptation material, pending the remainder of the manuscript.

Meridian overlays fictionalized Kansas City. The city and the Reckoning claim that all failures can be solved through thought, but it is Ezra and the Hands who change their surroundings. Run-and-gun scenes are battles with non-human projections in an unreliable world. Real streets and civic locations are reserved for exploration and cinematic context; fictional combat spaces do not reproduce actual sites as targets.

| Sequence | Unique design beat | Initial mechanic |
| --- | --- | --- |
| The Sweeper | Recover the grandfather's hidden works | Find and interact |
| Cannot | The Reckoning creates an impossible pursuit | Timed survival |
| The Mending | The pump room is restored through embodied knowledge | Three repairs |
| Wrong Turn | The city falsely repeats its own streets | Four driving gates |
| The Raising | A team saves stranded workers | Rescue marks |
| The Other Kansas City | The mirror world attacks the player with memories | Disperse manifestations |
| The Carrying | Restore heat through cooperation | Pick up and deliver three supplies |
| Hands of the Forgotten | Find erased labor in the underworks | Four inspections |
| The False Memory | Put inherited memories in order | Ordered puzzle |
| The Reckoning | Survive the collapse of false certainty | Timed survival |
| The City That Never Was | Travel the inverted city | Five driving gates |
| The Last Calculation | Repair five cores while threatened by illusions | Active repairs |
| Let the Hands Do It | The final answer is construction, not force | Three final works |


## The Red Apple clue
An incidental, empty Red Apple cigarettes pack becomes evidence that Ezra's memories are being replayed, not a consumable, reward, advertisement, or gameplay benefit. The pack is described by its torn corner and a handwritten date inside; use generic folded-cardboard placeholder art and no reproduction of existing packaging, logos, or film assets. Story beats added at Howard's direction; exact scenes and dialogue are original adaptation proposals.

- **The Sweeper:** Ezra discovers the empty packet tucked inside the grandfather's canvas roll. A date is written in faded pencil.
- **Wrong Turn:** An identical, crushed pack materializes in the passenger seat during a repeating street loop. The tear and date have not changed.
- **The False Memory:** In three separate memories, the same packet appears. The markings establish a contradiction: the Reckoning has altered the scene, but unknowingly copied a persistent object.
- **The Last Calculation:** Ezra recognizes the date as a trace of the unaltered city. It lets him distinguish a real memory from a manufactured one.
- **Sound direction:** Dry paper rustle, a hollow cardboard tap, distant ticking, and a brief unnatural spatial repeat. No smoking or tobacco-use animation is needed.

## Audio architecture
Prototype effects: user-gesture initialization; master gain; per-event stereo panning; pulse, work, ghost, footstep, injury and success effects; quiet industrial rumble; voice synthesis optional with visual subtitles. Only effect sounds are procedural. No authored musical melody or imitation is synthesized. System speech is a temporary placeholder, not the cast's final performances.

Original Sound audio takes generated separately in this workstream: 60-second title composition and 36-second pump-house reality-shift ambience. The remote execution environment failed before packaging or listening review, so neither is shipped in this commit. Do not label them integrated, mastered or tested.

Planned production audio assets:
- assets/title-theme.wav (original score; reviewed and mastered)
- assets/pump-house-reality-shift.wav (non-musical soundscape)
- assets/dialogue/<character>/<sequence>/<cue>.wav (separately cast and recorded dry speech)
- assets/stems/<sequence>/<layer>.wav (original music stems)
- assets/sfx/<surface>/<event>.wav (licensed or original effects)
- assets/manifest.json (cue IDs, duration, priority, subtitle IDs, loudness and spatial behavior)

Production audio director: separate dialogue/music/ambience/foley/action/UI buses, duck music under dialogue, occlusion and material-specific footsteps, distance attenuation, stereo/HRTF where supported, reverberation by room, adaptive stem fades, low dynamic range accessibility option, mute-safe subtitles and no forced headphone requirement. Set loudness and transient targets after mastering tests, not as a claimed certification.

Signature motif: dry human knocks move through the environment; the musical score transforms the sound of working hands into a hopeful original theme. The Reckoning's voice drifts in space as its control weakens. Gameplay state changes alter sound without masking vital cues. Original score only.

## Cast (original proposals)
- Ezra (Black): reserved, resourceful, quietly defiant protagonist; dry, intimate narration.
- Imani (Black): rescue engineer; controlled confidence and precision.
- Malik (Black): organizer; grounded rhythm, warmth and urgency.
- Aunt Odessa (Black): keeper of community knowledge; deliberate, emotionally direct.
- Grandfather (Black): inherited memory; measured and humane.
- Reckoning (non-human learned institutional system): calm, unhurried, not a villainous caricature. A distinct original performance, with layered spatial processing applied after clean recording.

No celebrity impressions, borrowed melodies or existing game voice lines. Cast and approve distinct performances before export.

## Production path
1. Preserve the new namespace and original story; integrate behind an opt-in build flag only after approval.
2. Port prototype state machine to the current compatible Blueback/Hell's Half Acre engine after verifying interfaces, resource lifetimes and source-of-record map contracts.
3. Connect read-only verified KCMO streaming terrain/street data, add fictional encounter spaces, PBR art and appropriately rigged original Black characters.
4. Replace placeholder movement with full vehicle physics, animation, aim/cover, environmental repair interactions and varied cinematic sequences. Create authored mission locations and maintain persistent world changes.
5. Replace prototype effects with production assets and distinct approved voice performances; validate audio unlock/resume, headphones/mono compatibility, subtitle sync, mixing and CPU budget on real devices.
6. Test campaign, save/restart, touch, keyboard, gamepad, interrupted audio, WebGL context recovery, resource disposal, frame times and accessibility. Benchmark against defined criteria and verify external playtest results before any claim of industry leadership.
7. Keep all work in reserve; release only with explicit authorization after passing the checks.

## Validation
- In-memory JavaScript syntax compilation: passed.
- Stubbed DOM mission transition test: 13 / 13 pass.
- Reset state test: pass.
- All named humans explicit Black identity: pass.
- Browser rendering, production 3D, real-device audio, map coverage, cinematic voice files and native gamepad tests: **not executed / not yet implemented**.

Run the logic-only harness with Node:
```
node smoke.test.mjs
```
This intentionally does not certify browser, WebGL, audio or visual quality. No game has been released from this branch.
