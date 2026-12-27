# No One Can Hear You Scream — The Descent (v3 — The Examination)
Original Blueback Gaming third-person survival adventure. Nine original KCMO-inspired locations, now linked into a playable campaign. Original screenplay preserved in docs/script.md; see docs/adaptation.md for the updated game story.

## Launch (offline-capable)
Extract the ZIP, enter the `no-one-can-hear-you-scream` folder, and run:
```
python3 -m http.server 8080
```
Open http://localhost:8080. All 3D dependencies and chapter voice MP3s are included. Requires a WebGL 2 browser. Do not open index.html directly from the file system.

## Play
- W/A/S/D move relative to the camera; drag the world or use left/right arrows to orbit.
- Space jump over low barriers; Shift sprint; C hold to crouch; Q evade; F defensive strike (costs stamina).
- E interacts with objectives within two meters; R uses one of two spare filters. Find both objectives before exiting. On designated ladders, Use activates a climb animation and unlocks the passage.
- Gallery, chapel and foundry have interactive symbol locks. The clue inscription supplies the pattern.
- Rescue Marcus in the final chapter: find the release marker, reach him, survive The Choker’s timed anatomy examination, release Tanya and Marcus, then escort him to the exit. Six questions, at least four correct and fewer than three mistakes; each answer explains the organ’s role.
- Select **Surgical practice lab** from the main or pause menu to practice non-clinical precision tasks on a 3D synthetic phantom. Use the arrow controls to align the virtual tool with each target.
- On touch screens, use the movement and action buttons and drag the environment to orbit.
- Pause or lose window focus to suspend gameplay. Use the chapter menu to practice. The last chapter checkpoint is saved locally in the browser, not player personal data.

## Audio & accessibility
Ten original locally generated synthetic narration tracks, subtitles on chapter entry, repeat voice control, sound mute, reduced-motion setting, quality setting, touch controls. The new examination reads each question and explanation using browser speech synthesis when enabled; all narration text is visible. Voice availability varies by device. Effects and nonmusical air ambience use Web Audio. Audio starts only after a player gesture. Physical iPhone audio and touch testing remain outstanding.

## Implementation
- `src/main.js` — third-person controller, mission loop, AI, UI, checkpoint and audio integration
- `src/world.js` — nine procedural environments, actor meshes, collision geometry, atmospheric props
- `src/systems/Adventure.js` — rules, obstacle movement, objective gates, symbol ciphers
- `src/systems/SurgicalSimulation.js` — timed anatomy examination, scoring, escalating fictional threat and separate synthetic training checks
- `src/systems/SurgicalPanel.js` and `SurgicalView.js` — accessible controls, narrated question/answer text, 3D observation table and synthetic precision lab
- `src/systems/MedicalEscape.js` — retained legacy four-press system for compatibility tests, no longer invoked by the campaign
- `src/systems/AirSimulation.js` — abstract game resource mechanic
- `assets/voice` — narration files and transcripts
- `vendor` — Three.js r170 under MIT license
- `tests` — unit tests and headless browser smoke

Run `npm test` for deterministic tests. Browser smoke: install Python Playwright and Chromium, then `BROWSER_PATH=/path/to/chromium python tests/browser_smoke.py`. No external network is needed for the game at runtime.

## Reserve status
This is a prototype-quality procedural 3D build, not a finished AAA game. Character art, movement animations, collision, climbing, sound performance and enemy navigation will need further production polish. The existing separate Blueback surgery simulator was not contained in the supplied ZIP; no external surgery simulator code was integrated. The observation-room scene and separate synthetic phantom lab are independently implemented for future authorized asset/room integration. The story depicts captivity and implied consequences of coercion, not graphic injury or actual surgical steps. The practice lab is fictional and does not provide clinical training. No real surgical steps are simulated. No main push or deployment was performed.
