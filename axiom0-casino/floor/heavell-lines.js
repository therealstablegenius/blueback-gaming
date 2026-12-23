/** Everything HEAVELL says out loud, and in whose voice. Recordings in heavell-voice/, named by their words: deploy/heavell-lines.mjs, deploy/tour-voice.py. */
import { CHAPTERS, TOLLS, TURNS, WRONG, KNIT, LIT, NAVE, SEA, SATAN, WHEEL, SPARED } from './heavell-core.js';
import { WORDS } from './heavell-ending.js';
export const CAST = Object.freeze({ Howard: { voice: 'am_eric', speed: 0.9 }, Ezmerelda: { voice: 'af_heart', speed: 0.88 }, Deacon: { voice: 'am_adam', speed: 0.94, radio: true }, Satan: { voice: 'bm_george', speed: 0.8 }, Wheels: { voice: 'bm_lewis', speed: 0.72 }, '': { voice: 'am_onyx', speed: 0.9 } });
export const NUM = ['One', 'Two', 'Three'], title = (c) => !c.id ? `${c.name}.` : `Chapter ${NUM[c.id - 1]}. ${c.name}.`;
export const PROLOGUE = 'Eternity is the consequence.', AFTER = 'Chapter four is not written yet. The ledger is keeping your place.';
const opts = (a) => (a ? [['', a.text], ...a.options.flatMap((o) => o.lines || [])] : []);
export const LINES = Object.freeze([['', PROLOGUE], ['', AFTER], ...CHAPTERS.flatMap((c) => [['', title(c)], ...c.outro, ...c.stages.flatMap((s) => [...(s.intro || []), ...(s.spots || []).flatMap((q) => [...q.lines, ...(q.after || []), ...opts(q.ask)])])]), ...Object.values(TOLLS).flatMap((t) => t.call), ...TURNS.map((t) => t.said), ...WRONG, ...WORDS.map((w) => ['', w]), ...SPARED, KNIT, LIT, ...NAVE.stages[0].intro, ...SEA.stages[0].intro, ['', title(SEA)], ...Object.values(WHEEL).flat(), ...Object.entries(SATAN).flatMap(([k, v]) => k === 'deal' ? [['Satan', v.text], ...v.options.flatMap((o) => o.lines)] : v), ['', title(NAVE)]]);
export const VOICED = new Map(LINES.map(([who, text]) => [text, who]));
