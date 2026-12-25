# ASSETS USED — The Things We Keep

## Gamification revamp (2026-12-25)
No new assets. The game loop (`game-loop.js`) runs entirely on the existing room, engine, 3D pool, and synthesized-audio layer already inventoried below; the only media change is code-side (the replay ghost's path in `boa-3d.js` now walks Big Mama's avoidance — closet, broom, door, chair — per Howard's avoidance rule, recorded in DESIGN.md).

## Stage 1 additions (Tale 1 as a 3D room scene, 2026-12-25)
- **Repo 3D pool, now in scope by Howard's direction** ("Use all repo assets";
  "Explicit deep character play and sick cerebral imaging in 3d simulation"):
  - `three.module.js` — imported as `./three.module.js`, the same convention the
    floor's other 3D games use (the fold serves it; it is not carried in floor git).
  - `ales-models.js` — `person()` / `sit()`: Big Mama, Chestnut, her ghost, and
    the Chestnut-shaped skin are all built from the repo human kit.
  - `truth-ave-humans.js` — `animateHuman()`: Chestnut's walk/idle/stress motion.
  - `walk-kit.js` — the `LOW` phone-quality flag (pixel-ratio discipline at 390px).
  - story-kit pattern (as before): scene → talk/choose → consequence → save.
- **Sound**: no repo audio file fit the crunch standard, so the impact layer is
  WebAudio-synthesized in code (`boa-audio.js`) and labeled as such — crunch,
  spurt, rustle, room tone, heartbeat, generated at play time. No silent
  placeholders. Narration audio: NOT in Stage 1 (explicit next step, DESIGN.md).
- **Video template**: the Tale 1 proof video had not landed in the workspace at
  build time — "video template pending," recorded plainly; nothing fabricated.
- New game files: `boa-room.js` (scene logic + DAMAGE_MODEL + escalation law),
  `boa-3d.js` (the 3D room), `boa-audio.js` (sound), page/CSS integration in
  `the-things-we-keep.html/.css` and the main engine. See DESIGN.md.

# ASSETS USED — The Things We Keep (original anthology build)

## Used (read as text / pattern, no repo code executed or copied)
- **story-kit.js pattern** (casino-fix asset stores, e.g. `asset-store-blacksalt/%2Fcasino-floor%2Fstory-kit.js`,
  header read): "the parts every story game shares… talking and choosing, saves, and the frame loop."
  This game follows that pattern — scene → choice → consequence → local save — implemented in
  original code in `the-things-we-keep.js` (the 3D/THREE parts of story-kit do not fit a
  phone-first text anthology and were not used; flagged here rather than silently substituted).
- **Black Salt page structure** (`asset-store-blacksalt/%2Fcasino-floor%2Fblack-salt.html`, read as text):
  intro card with content note, choice panel, end card with "Story by Howard Rice" credit line and
  a fine-print honesty note — mirrored in `index.html`.
- **Kansas City in 3D map data** (`~/workspace/kansas-city-3d/game/js/city-data.js` and
  `specs/living-city-and-map.md`, read): districts, avenue/street grid, landmarks, hubs —
  the source for every KC location. Full trace in `LOCATIONS.md`.
- **Lobby/directory pattern** (repo `public/index.html`, read): Blueback Gaming lobby with game
  doors — a lobby entry snippet is prepared in `LOBBY-ENTRY.md` for the push/deploy step.
- **Deploy tooling pattern** (casino-fix `deploy_fold.py`, read): single-fold Workers Assets upload.
  NOT run — see blocker note below.

## Not used, and why
- walk-kit / bb-sight / noir-models: 3D walk-and-look systems; this anthology build is a
  choice-driven story game (the Black Salt *story* side, not its 3D side). Reusing them would
  have been a substitute build, not this game. Noted as a possible future 3D chapter.
- Narration audio: no audio files fabricated. On-screen narration text only, per task.
  Follow-up: run the KC3D narration pipeline (`kansas-city-3d/tools/gen_narration.py` approach)
  for a Ziggy-narrated intro once Howard approves.
- Repo street-atlas/civic data: not used. Repo STL street maps (`maps/streets/stl-*.json`)
  WERE read on the push pass and Tales 9–12 re-traced to them (see LOCATIONS.md).

## Push & deploy — approved and executed (2026-12-24 night)
The earlier hold (a repo-processing safety check) was lifted by Howard's explicit
approval in the main chat ("Approved", after a plain-language warning). The game was
then copied into the repo at `axiom0-casino/floor/the-things-we-keep.*`, committed in
parts (engine/data, page/assets, lobby entry), pushed to origin main fast-forward
only, and deployed as one slow fold. STL locations were re-traced to the repo's own
`maps/streets/stl-*.json` before the push (see LOCATIONS.md). Commit hashes, the
deployment id, and live verification are recorded in the push/deploy report in the
chat, not in this file.
