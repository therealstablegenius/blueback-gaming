// SPEECH VOICES — the voice-profile registry for Howard's AerospaceSpeech
// Engine v2 (companion module; his engine file is never edited).
//
// The package carries multiple voices because the flight is a conversation
// among people: the instructor in the right seat, the tower controller,
// ground, the student, and the radio persona. Each profile is an engine
// configuration (base pitch) plus persona metadata and the speaker roles
// it serves.
//
// HONEST MECHANISM NOTE (also in speech-package.md): profiles differ by
// base pitch and by which lines they are assigned. That is pitch-shifting
// of one synthesis core, not distinct vocal tracts. True formant-shifted
// voices would need a formant-scaling hook inside the engine's LUT/DSP —
// that is Howard's code to extend; it is recorded as the named next step,
// not improvised here.
//
// TIER ORDER (unchanged from the narration design): the recorded Ziggy
// narration clips are the primary voice tier. These engine voices are the
// deterministic tier beneath them — they speak when a line has no
// recording, and they give the non-pilot speakers (tower, ground, student)
// voices of their own even where a recording exists for the pilot's words.

export const VOICES = Object.freeze({
  INSTRUCTOR: Object.freeze({
    id: 'INSTRUCTOR', pitchHz: 110, radio: false,
    persona: 'The citizen pilot / flight instructor in the right seat. Default male voice, unhurried, standard phraseology.',
    roles: Object.freeze(['pilot', 'instructor']),
  }),
  TOWER: Object.freeze({
    id: 'TOWER', pitchHz: 185, radio: true,
    persona: 'Wheeler Tower controller. Female voice, clipped and precise, pure ATC phraseology.',
    roles: Object.freeze(['tower', 'atc']),
  }),
  GROUND: Object.freeze({
    id: 'GROUND', pitchHz: 95, radio: true,
    persona: 'Wheeler Ground controller. Deeper male voice, taxi-paced, unhurried.',
    roles: Object.freeze(['ground']),
  }),
  STUDENT: Object.freeze({
    id: 'STUDENT', pitchHz: 150, radio: false,
    persona: 'The first-lesson student. Younger voice, careful readbacks, learning out loud.',
    roles: Object.freeze(['student']),
  }),
  CAPCOM: Object.freeze({
    id: 'CAPCOM', pitchHz: 120, radio: true,
    persona: 'Capsule-communicator style radio persona for spaceflight-flavoured traffic and Chamber announcements. Radio discipline, mission cadence.',
    roles: Object.freeze(['capcom', 'radio']),
  }),
});

const ROLE_TO_VOICE = Object.freeze(Object.fromEntries(
  Object.values(VOICES).flatMap(v => v.roles.map(r => [r, v.id]))));

/** Voice profile id for a speaker role; unknown roles ride as INSTRUCTOR. */
export function voiceForRole(role) {
  return ROLE_TO_VOICE[String(role || '').toLowerCase()] || 'INSTRUCTOR';
}

export function voiceProfile(id) {
  return VOICES[id] || VOICES.INSTRUCTOR;
}
