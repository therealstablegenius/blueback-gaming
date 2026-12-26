/** Black Salt's nights of the drive, beside the trilogy. Written by reserve/black-salt/wire.mjs. */
import { NIGHT as n1 } from './salt-night-01.js';
import { scenes as s1 } from './salt-scene-01.js';
import { NIGHT as n2 } from './salt-night-02.js';
import { scenes as s2 } from './salt-scene-02.js';
export const NIGHTS = Object.freeze([{ ...n1, scenes: s1 }, { ...n2, scenes: s2 }]);
