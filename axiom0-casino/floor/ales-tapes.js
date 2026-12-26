/** The tapes Marcus mailed, beside the eight chapters. Written by reserve/ales-circle/wire.mjs. */
import { TAPE as t1 } from './ales-tape-01.js';
import { scenes as s1 } from './ales-tape-scene-01.js';
import { TAPE as t2 } from './ales-tape-02.js';
import { scenes as s2 } from './ales-tape-scene-02.js';
export const TAPES = Object.freeze([{ ...t1, scenes: s1 }, { ...t2, scenes: s2 }]);
