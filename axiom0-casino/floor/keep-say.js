/** THE THINGS WE KEEP, read out loud: Howard's tales, every card and every call in the house.
 * The station narrator (narrator.js) plays the recorded voice for any line it has (deploy/narrate-lines.mjs records ALL);
 * any line without a recording yet is read by the browser's own voice, so the game is always narrated. */
import { TALES, FINALE, ENDINGS } from './keep-book.js';
import { sentences } from './keep-levels.js';
import { PRESENCE_LINES } from './keep-presence.js';
export const WELCOME = ['The Things We Keep', '13 Tales of Disaster, Death, and Unnatural Appetites.'];
export const WARNING = ['This game is seriously disturbing.', 'People. Animals. Gore. The dead in these houses are shown as the thing in the house left them \u2014 mauled and eaten, faces half eaten, bodies fed on completely, in some houses digested. The damage is specific to each creature and it is not looked away from.', 'In some houses the killing replays in real time inside Chestnut\u2019s head \u2014 striking, feeding, bone-crunching sound, blood as it was. The things in the rooms are aware. They watch back.', 'Sound is part of it: crunches, impacts, a room that breathes — and the sudden silence when something is standing behind you. There is no comedy in here and nothing jumps out for fun. Death in these rooms has weight.', 'Fiction. The people are invented; the streets are real Kansas City and St. Louis. If you go in, you go in knowing.'];
export const INTRO = ['Some things should never have been brought home.', 'East Side, Kansas City. When the fire is out, when the family is gone, when the landlord gives up \u2014 they call Chestnut Morris. Janitor. Disaster-cleanup specialist. Working-class philosopher.', 'Chestnut believes what people leave behind reveals who they really were. Every home he cleans tells a story \u2014 exotic animals, secret obsessions, family dysfunction, human cruelty.'];
export const CONTROLS = ['Arrows or A and D walk.', 'Space or W jumps.', 'Shift or H holds steady: stand still, breathe, let it look. Hold steady when it strikes and it misses.', 'F works: scrub, document, take. Hold it down.', 'One, two and three use a battery, coffee or a sedative.', 'P pauses.'];
export const GOAL = 'Find the three truths. Clean the house to one hundred percent. Then the thing is yours to decide.';
export const CHOICE = ['What do you do with it?', 'Keep it.', 'Leave it.', 'Destroy it.'];
export const FINALE_THING = 'Your own house. Your own table. Everything you kept, waiting in the warm.';
export const FINALE_LINE = 'Chestnut: \u201cA man is the sum of what he couldn\u2019t leave behind.\u201d';
/** What the house says while he works. Short, so they never talk over the tale. */
export const LINES = {
  tell: ['It\u2019s coming. Hold steady.', 'Hold steady. Now.', 'Don\u2019t run. Hold steady.'],
  dodged: ['It missed. Stone, and it missed.', 'You held. It recalibrates around a man who did not run.'],
  struck: ['It hit you.', 'Too loud, too fast, too close.'],
  stalk: ['It\u2019s coming out.', 'It knows where you are.'],
  dark: ['The light\u2019s gone. Dark work is slow work.'],
  notyet: ['Not yet. Three truths and a clean house first.'],
  fled: ['He breaks.'], left: ['He banks what the room will give up.'],
  swarm: ['Get off me.'], drop: ['Look out above.'], fell: ['The floor gave.'],
};
export const RESULTS = { decided: 'House complete', left: 'Left early', fled: 'House failed: he fled' };
export const FLED = 'He breaks. The bucket drops, the door takes him, and the house keeps everything it was keeping \u2014 including, this time, the fee.';
export const LEFT = 'He banks what the room will give up and leaves the rest to its owner. Partial clean. Partial pay. A working man knows when a house is done being worth it.';
const tales = [...TALES.flatMap((t) => [t.title, t.thing, t.item, t.line, t.keep, t.leave, t.destroy]), FINALE.title, ...Object.values(ENDINGS).flatMap((e) => [e.title, e.body])];
const story = Array.from({ length: 13 }, (_, i) => sentences(i + 1)).flat();
export const ALL = [...new Set([...WELCOME, ...WARNING, ...INTRO, ...PRESENCE_LINES, ...CONTROLS, GOAL, ...CHOICE, FINALE_THING, FINALE_LINE, ...Object.values(LINES).flat(), ...Object.values(RESULTS), FLED, LEFT, ...tales, ...story])];

/* ---- the voice ---- */
const voice = () => globalThis.speechSynthesis;
let on = true;
export const mute = (off) => { on = !off; if (off) voice()?.cancel(); };
function utter(t) { const s = voice(); if (!s || !on || globalThis.document?.hidden) return; const u = new SpeechSynthesisUtterance(t); u.rate = 0.94; u.pitch = 0.92; s.speak(u); }
/** Say these, one after another, instead of whatever was being said. Nothing: be quiet. */
export function speak(lines = []) { voice()?.cancel(); globalThis.BBNarrator?.cancel?.(true); append(lines); }
export function append(lines=[]) { for (const t of lines) if(t)utter(t); }
/** During a run: add to what's being said; drop calls if the tale is still being read. */
export function call(t, urgent = false) { const s = voice(); if (!s) return; if (s.speaking || s.pending) return; utter(t); }
/** The tale itself: always queued, never dropped. */
export const tell = (t) => utter(t);
export const talking = () => !!voice()?.speaking;
