/** The side expeditions, from the back of the Ledger. Written by reserve/in-the-margin/wire.mjs. */
import { EXPEDITION as e1 } from './margin-exp-01.js';
import { scene as s1 } from './margin-exp-scene-01.js';
import { EXPEDITION as e2 } from './margin-exp-02.js';
import { scene as s2 } from './margin-exp-scene-02.js';
export const EXPEDITIONS = Object.freeze([{ ...e1, scene: s1 }, { ...e2, scene: s2 }]);
