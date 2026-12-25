import * as THREE from 'three';
import {gamePointAtMile, gameTangentAtMile} from '../../axiom0-casino/floor/i70-route.js';
import {createBanks} from '../../axiom0-casino/floor/i70-snowfall.js';
import {pathToFileURL} from 'node:url';
if(!process.argv[2])throw new Error('Pass the audited baseline i70-snowfall.js path');
const {createBanks:before}=await import(pathToFileURL(process.argv[2]).href);
const pos=(s,d,y,out)=>{const p=gamePointAtMile(s/55,55),t=gameTangentAtMile(s/55,55);return out.set(p.x-t.z*d,y,p.z+t.x*d)};
const tasks=[['before',before],['after',createBanks]];
const times={before:[],after:[]};
for(let trial=0;trial<5;trial++)for(const [name,fn] of trial%2?tasks.toReversed():tasks){
 const b=fn({THREE,scene:new THREE.Scene(),pos,bare:s=>Math.abs(s-6000)<64});
 b.update(5500,1,1);
 for(let j=1;j<=180;j++){
  const start=performance.now();b.update(5500+24*j,1,1);
  if(j>20)times[name].push(performance.now()-start);
 }
}
for(const [name,t] of Object.entries(times)){t.sort((a,b)=>a-b);console.log(JSON.stringify({name,samples:t.length,medianMs:t[Math.floor(t.length*.5)],p95Ms:t[Math.floor(t.length*.95)]}));}
