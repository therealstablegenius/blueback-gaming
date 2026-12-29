# Misfits Theatre — Ezmerelda Vox integration (reserve)
The December 29 new-release shelf covers six titles and nine pages. The exact existing Ezmerelda/Ziggy host, Stage and procedural AerospaceSpeechSuite are staged from their canonical repo sources; no third-party speech service or Ollama endpoint is enabled. The pair speaks one line at a time (including drain), after a trusted user gesture. Captions remain authoritative, local English device speech is a fallback if available, and existing recorded lines are primary when marked recorded. All clients may mute or stop narration. The feature uses exact-page isolation headers only; no city map asset or route is modified.

| Title | Entry points and coverage |
|---|---|
| Number One Fan | Chapter Edition: opening, authored mission and character captions. Carries the existing standalone Chapter Edition reserve forward to the central title folder. |
| The Holler | Existing story subtitles, named speaker labels, and chapter narration. |
| Hell's Half Acre | Authored story, prompts, outcomes and narration toggle. |
| Night Shift on the River | Cinematic and Classic: chapter cues and guidance. |
| What the Mind Cannot | 2D and 3D: authored captions and mission cues. |
| Hooligan KC | Both existing compiled web shells: welcome and introduction. Standalone source branch reserve/ezmerelda-vox-20261229 adds 13 chapter briefs, dialogue, failures and outcomes; compiled exports require separate regeneration from the appropriate source version. |

## Local gates
- `node --test tests/misfits-vox.test.mjs`: canonical imports, actual conversation layer + simulated suite, channel 3/4 serialization including ring drain, recorded-primary guard, mute, fallback, exact-route isolation.
- JavaScript syntax validation on modified runtime files.
- Godot 4.8 headless syntax check on Hooligan state script with its campaign source.
- Full production build, real browser AudioWorklet synthesis, existing audio balance, COEP compatibility of all game assets and a complete playthrough are **not validated**. No release authorized; hold in reserve. No edits to main, game map, global policies or production deployment configuration.

Run the three gates above plus exact-page browser checks before merging. Verify speech audibly, accessibility, muted/captions state, pause/retry, recorded audio priority, WebGL performance and all pre-existing routes. Verify Hooligan's distinct compiled editions are rebuilt from their correct sources rather than replaced by one another.
