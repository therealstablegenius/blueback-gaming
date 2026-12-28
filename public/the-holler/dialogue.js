// User-authored cue bank. Delivery metadata is suitable for FMOD/Wwise import;
// Web Speech exposes prosody but not direct stereo panning or granular FX.
import {cueBank} from './assets/cue-bank.js';
const groups=[
 ['THRESHOLD_ENTRY','SIBLING_HOOK'],
 ['SIN_GREED','SIN_ENVY'],
 ['SIN_GLUTTONY','SIN_SLOTH'],
 ['SIN_PRIDE','SIN_LUST_OBS'],
 ['SIN_SLOTH','SIN_ENVY'],
 ['SIN_WRATH','THRONE_SATIN'],
 ['THRESHOLD_ENTRY','SIBLING_HOOK'],
 ['SIN_PRIDE','SIN_GREED','THRONE_SATIN'],
 ['THRONE_SATIN','SIN_WRATH','SIN_LUST_OBS']
];
export function pickCue(scene,ordinal,dread,seen=new Set(),distance=0){
 const categories=scene.mode==='boss'?['THRONE_SATIN','SIN_WRATH']:groups[scene.c-1]||groups[0];
 let eligible=cueBank.filter(c=>categories.includes(c.trigger)&&c.min_dread<=dread&&!seen.has(c.base));
 if(!eligible.length)eligible=cueBank.filter(c=>categories.includes(c.trigger)&&c.min_dread<=dread);
 let n=Math.imul(scene.seed+Math.floor(Math.max(0,distance)/3)*101+Math.imul(ordinal+1,0x9e3779b9),1664525)+1013904223>>>0;let c=eligible[n%eligible.length];if(c)seen.add(c.base);return c;
}
export const cueStats={total:cueBank.length,base:new Set(cueBank.map(c=>c.base)).size,tags:new Set(cueBank.map(c=>c.tag)).size};
