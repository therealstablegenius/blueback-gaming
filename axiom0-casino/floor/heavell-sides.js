/** HEAVELL's side chapters: trials of the Soul Ledger, outside the 36. Written by reserve/heavell/wire.mjs. */
import * as s1 from './heavell-side-01.js';
import * as s2 from './heavell-side-02.js';
import * as s3 from './heavell-side-03.js';
const ALL = [s1, s2, s3];
export const SIDES = Object.freeze(ALL.map((s) => s.CHAPTER)), SIDE_CAST = Object.assign({}, ...ALL.map((s) => s.CAST)), SIDE_SHOUTS = ALL.flatMap((s) => [...s.SHOUTS]), SIDE_EVENTS = Object.assign({}, ...ALL.map((s) => s.EVENTS));
