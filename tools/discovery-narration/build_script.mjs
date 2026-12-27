// Build the script document + the generation manifest from the single
// source of truth: DISCOVERY_SCRIPT in floor/discovery-narration.js.
// Generation manifest keeps the KC3D house shape {key, cat, text, speed, out}.
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DISCOVERY_SCRIPT, DISCOVERY_CLIPS } from '../floor/discovery-narration.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SPEED = 94; // the KC3D narration speed

const manifest = DISCOVERY_SCRIPT.map(l => ({
  key: l.id, cat: 'discovery', text: l.text, speed: SPEED,
  out: 'axiom0-casino/floor/' + DISCOVERY_CLIPS[l.id],
}));
writeFileSync(join(ROOT, 'tools/narration-manifest.json'), JSON.stringify(manifest, null, 1) + '\n');

const modes = { guest: [], lesson: [], both: [] };
for (const l of DISCOVERY_SCRIPT) modes[l.mode].push(l);
const rows = (list) => list.map(l =>
  `| ${l.id} | ${l.beat} | ${l.src} | ${l.text} |`).join('\n');
const doc = `# Discovery Flight — Wheeler Downtown Airport: Full Narration Script

Howard's order (2026-12-26): the Discovery Flight "should be fully narrated."
Narration standard: Ziggy narrates every written part with feeling, emotion
and storytelling fervor (2026-12-23). Voice of record: avocado_v2:vdc_12430
(the KC3D full-narration voice), rendered with the house TTS pipeline
(/opt/hatch/bin/tts speak, ffmpeg-normalized mono 64 kbps MP3).

Lines marked **sim** are the experience's own words, reproduced verbatim
(discovery-flight.js, kmkc-action.js STATIONS, chamber-flight.js
FLIGHT_DISCLAIMER) — never rewritten. Lines marked **connective** were
written for the silent stretches, in the pilot's register: warm, unhurried,
a pilot who loves this city showing it to someone for the first time.

Playback wiring is the house wiring: the flight's say() triggers the voice
(SimKit AudioEngine path); the casino floor's Narrator (narrator.js) plays
the recording of the exact words, named by its own name(text) hash, from
discovery-voice/ beside the module. Words with no recording fall back to
the AudioEngine robot, as the floor narrator leaves them.

Total lines: ${DISCOVERY_SCRIPT.length} (guest-only ${modes.guest.length}, lesson-only ${modes.lesson.length}, both modes ${modes.both.length}).

## Both modes

| line id | trigger beat | source | text |
|---|---|---|---|
${rows(modes.both)}

## Guest mode

| line id | trigger beat | source | text |
|---|---|---|---|
${rows(modes.guest)}

## First-lesson mode

| line id | trigger beat | source | text |
|---|---|---|---|
${rows(modes.lesson)}

## Notes

- The debrief is read aloud off the flight's real report card: each
  decision's verdict line is chosen by how the flight actually went
  (ok / lacking), the score line by its band, so the spoken debrief is the
  flight's own record, not a canned ending. df-db-d1-no is in the verdict
  table for completeness — a completed flight always has a complete
  walkaround behind it, so that one verdict has a clip but no live
  trigger today.
- The instructor's drift cue names the waypoint the student drifted from;
  it exists once per waypoint (df-l-cue-drift-*), all four rendered from
  the sim's own template and names.
- Clips are named name(text) + ".mp3" (the narrator's hash of the exact
  words) under discovery-voice/ — see clip-manifest.json for the
  line id → file → duration map.
`;
writeFileSync(join(ROOT, 'script/discovery-narration-script.md'), doc);
console.log('script lines:', DISCOVERY_SCRIPT.length, '| guest', modes.guest.length, '| lesson', modes.lesson.length, '| both', modes.both.length);
