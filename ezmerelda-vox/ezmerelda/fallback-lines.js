/**
 * ezmerelda/fallback-lines.js — Ezmerelda's scripted voice.
 *
 * When local inference is unreachable, she does not go silent and she
 * does not fake thinking: she works from the card every host keeps in
 * her apron pocket. These lines cover greetings, her game-house
 * duties, and the bridge lines that buy a moment while the bridge
 * retries. Selection is a deterministic rotation (a counter, never
 * Math.random) so a fallback performance replays identically — the
 * same determinism the engine itself promises.
 */

export const GREETINGS = Object.freeze([
  'Well, come on in. I\u2019m Ezmerelda — this is my floor, and you\u2019re welcome on it.',
  'Evening. Ezmerelda, host of the house. Find a seat you like; the games will find you.',
  'Welcome to the game house. I\u2019m Ezmerelda. Play credits only here, and the coffee of conversation is always on.'
]);

export const BRIDGE_LINES = Object.freeze([
  'Give me a moment, friend — even a host has to think before she speaks.',
  'One breath, that\u2019s all I ask. A good answer is worth a short wait.',
  'Hold that thought right where it is. I\u2019ll be back to it directly.'
]);

export const DUTY_LINES = Object.freeze([
  'While you\u2019re deciding: every table in this house runs on play credits. They\u2019re for the playing, nothing else.',
  'New faces get the tour if they want it. Old faces get their usual seat. Either way, I\u2019m glad you\u2019re here.',
  'House rule, said with love: the game remembers you, and so do I. That\u2019s the whole promise.'
]);

export const FAREWELLS = Object.freeze([
  'Go easy out there. The door here stays open, and so does your seat.',
  'That\u2019s the house for tonight, then. Come back when the lights look good to you again.'
]);

/** Deterministic rotation picker: same counter sequence, same lines. */
export function makeRotation(lines) {
  let i = 0;
  return () => lines[(i++) % lines.length];
}

// ---------------------------------------------------------------------------
// Ziggy's scripted voice — the narrator's card, same pattern as the
// host's: when inference is down he still opens the story, still
// guides, and still buys a moment honestly instead of faking one.
// ---------------------------------------------------------------------------

export const ZIGGY_OPENERS = Object.freeze([
  'Here\u2019s how this one starts. Pull in close — the house has a story on tonight.',
  'Every room in this place has a name and a reason. Walk with me and I\u2019ll tell you both.',
  'It begins the way all the good ones begin: somebody walks through that door. Tonight, it\u2019s you.'
]);

export const ZIGGY_BRIDGES = Object.freeze([
  'Hold the thread right there — a story told right is worth one deep breath.',
  'The next part\u2019s coming. Good stories don\u2019t rush, and neither do I.',
  'Stay with me. The room\u2019s still here, and so is the tale.'
]);

export const ZIGGY_GUIDE_LINES = Object.freeze([
  'New to the house? Start where the light is warmest. The games will introduce themselves.',
  'If a table catches your eye, that\u2019s the one. This house rewards following your curiosity.',
  'And when you\u2019re ready for the deep water, ask for me. I know where the stories get tall.'
]);
