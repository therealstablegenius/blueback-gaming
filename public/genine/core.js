import { readMemory, consequence } from './memory.js';
import { getChapter, CHAPTERS } from './catalog.js';
import { routeFor, routeOptions, isRouteKey } from './routes.js';
export const LANES=[-3.2,0,3.2];
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const SAVE_KEY='blueback.genine.v1';
export function sanitizeSave(raw){
 const done=Array.isArray(raw?.done)?[...new Set(raw.done.filter(x=>Number.isInteger(x)&&getChapter(x)))].sort((a,b)=>a-b):[];
 const last=getChapter(raw?.last)?.id??1;
 const routeDone=Array.isArray(raw?.routeDone)?[...new Set(raw.routeDone.filter(k=>typeof k==='string'&&isRouteKey(k)))].sort():[];
 const lastRoute=Number.isInteger(raw?.lastRoute)&&routeOptions(getChapter(last)).some(r=>r.routeNumber===raw.lastRoute)?raw.lastRoute:1;
 const memory=readMemory(raw?.memory);
 return {done,routeDone,last,lastRoute,muted:raw?.muted===true,...(memory?{memory}:{})};
}
export function markComplete(save,id,number=1){ const s=sanitizeSave(save),ch=getChapter(id);if(!ch)return s;const route=routeOptions(ch).find(r=>r.routeNumber===number);if(!route)return s;if(!s.done.includes(id))s.done.push(id);s.done.sort((a,b)=>a-b);if(!s.routeDone.includes(route.key))s.routeDone.push(route.key);s.last=id===81?81:id+1;s.lastRoute=1;return sanitizeSave(s); }
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export function makeRun(id,number=1){
 const chapter=getChapter(id);if(!chapter)throw Error('Unknown chapter');
 const route=routeFor(chapter,410+chapter.chapter*31+chapter.series*16,number),r=rng(id*18791+3419*(route.routeNumber-1)),length=route.length;
 const objects=[];
 for(let i=0;i<3;i++){const z=Math.round(length*(.19+i*.24));objects.push({id:'clue'+i,kind:'clue',z,lane:Math.floor(r()*3),name:chapter.clues[i],done:false});}
 // Use distance-aware placement, with enough separation to steer even on the shortest streets.
 const count=Math.min(4+Math.floor(id/18),Math.max(2,Math.floor(length/60)));
 for(let i=0;i<count;i++){
   const preferred=length*(.10+.80*(i+.5)/count);
   const positions=[preferred,preferred+22,preferred-22,preferred+44,preferred-44];
   const z=positions.find(v=>v>18&&v<length-20&&!objects.some(o=>Math.abs(o.z-v)<18));
   if(z===undefined)continue;
   objects.push({id:'hazard'+i,kind:'hazard',z,lane:Math.floor(r()*3),done:false});
 }
 objects.sort((a,b)=>a.z-b.z);
 return {chapter,route,length,objects,z:0,x:0,lane:1,speed:0,health:100,clues:[],phase:'ready',time:0,notice:'',choice:null};
}
export function steer(run,delta){
 if(run.phase!=='drive')return;
 run.lane=clamp(run.lane+Math.sign(delta),0,2);
}
export function start(run){if(run.phase==='ready'||run.phase==='paused')run.phase='drive';}
export function pause(run){if(run.phase==='drive')run.phase='paused';}
export function step(run,dt,{brake=false}={}){
 if(run.phase!=='drive')return [];
 dt=Number.isFinite(dt)?clamp(dt,0,.075):0;
 run.time+=dt;
 const target=brake?5:19+run.chapter.series*.65;
 run.speed+=clamp(target-run.speed,-27*dt,10*dt);
 run.x+=(LANES[run.lane]-run.x)*Math.min(1,dt*8);
 const before=run.z;run.z=Math.min(run.length,run.z+run.speed*dt);
 const events=[];
 for(const o of run.objects){
   if(o.done||o.z>run.z||o.z<before)continue;
   o.done=true;
   const aligned=Math.abs(run.x-LANES[o.lane])<1.45;
   if(o.kind==='clue'){
     if(aligned){run.clues.push(o.name);events.push({type:'clue',name:o.name});}
     else events.push({type:'miss',name:o.name});
   } else if(aligned){run.health=Math.max(0,run.health-26);events.push({type:'hit'});}
 }
 if(run.health===0){run.phase='failed';run.notice='Your hands lift off the wheel. In the mirror they keep driving. You lost control. Avoid the red figures.';}
 else if(run.z>=run.length){
   if(run.clues.length<2){run.phase='failed';run.notice='The Passenger remembers making this trip alone. Recover at least two amber fragments to prove you were here.';}
   else{run.phase='choice';run.notice='The Passenger offers a bargain. Choose what you carry forward.';}
 }
 return events;
}
export function choose(run,choice){
 if(run.phase!=='choice'||!['remember','release'].includes(choice))return false;
 run.choice=choice;run.phase='complete';
 run.notice=consequence(run,choice);
 return true;
}
export function nextId(id){return id<CHAPTERS.length?id+1:null;}
