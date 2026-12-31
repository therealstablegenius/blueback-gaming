import {missions,cast} from './campaign.mjs';
export {missions,cast};
export const SAVE='blueback.wtmc.3d.reserve.chapter.v1';
export const LEGACY='blueback.wtmc.reserve.chapter.v1';
export function loadCheckpoint(storage){try{const v=storage.getItem(SAVE)??storage.getItem(LEGACY);const n=Number(v);return Number.isInteger(n)&&n>=0&&n<missions.length?n:0}catch{return 0}}
export function saveCheckpoint(storage,n){try{storage.setItem(SAVE,String(n))}catch{}}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function nodeCount(m){return ['survive','purge'].includes(m.kind)?0:m.goal}
export function createState(chapter=0){return {chapter,completed:chapter,progress:0,elapsed:0,resolve:100,carrying:false,driving:false,running:true,completedScene:false,failed:false,ended:false,visited:new Set(),distort:[5,8,10].includes(chapter)?.6:0}}
export function nextState(s){return createState(s.ended?0:s.chapter+1)}
function finish(s){if(s.progress>=missions[s.chapter].goal&&s.running){s.completedScene=true;s.running=false;s.completed=s.chapter+1;s.ended=s.chapter===12;return 'complete'}return 'progress'}
export function interact(s,index,{near=true,drop=false}={}){
 if(!s.running||!near||s.driving)return 'unavailable';const m=missions[s.chapter];
 if(m.kind==='carry'&&drop){if(!s.carrying)return 'nothing-carried';s.carrying=false;s.progress++;return finish(s)}
 if(index<0||index>=nodeCount(m)||s.visited.has(index)||m.kind==='drive')return 'unavailable';
 if(m.kind==='memory'&&index!==s.progress){s.distort=1;return 'out-of-order'}
 if(m.kind==='carry'){if(s.carrying)return 'already-carrying';s.visited.add(index);s.carrying=true;return 'picked-up'}
 s.visited.add(index);s.progress++;s.distort=Math.max(0,s.distort-.11);s.resolve=Math.min(100,s.resolve+8);return finish(s)
}
export function driveGate(s,index,near=true){if(!s.running||!s.driving||missions[s.chapter].kind!=='drive'||!near||index<0||index>=missions[s.chapter].goal||s.visited.has(index))return 'unavailable';s.visited.add(index);s.progress++;s.distort=Math.min(1,s.distort+.12);return finish(s)}
export function pulse(s){if(!s.running||s.driving)return 'unavailable';if(missions[s.chapter].kind==='purge'){s.progress++;return finish(s)}return 'dispersed'}
export function tick(s,dt){if(!s.running)return;if(missions[s.chapter].kind==='survive'){s.elapsed+=Math.max(0,dt);s.progress=Math.min(missions[s.chapter].goal,Math.floor(s.elapsed));return finish(s)}}
export function damage(s,value){if(!s.running)return;s.resolve=Math.max(0,s.resolve-value);if(s.resolve===0){s.running=false;s.failed=true}}
export function polySample(line,f){const lengths=line.slice(1).map((p,i)=>Math.hypot(p[0]-line[i][0],p[1]-line[i][1]));const total=lengths.reduce((a,b)=>a+b,0);let d=clamp(f,0,1)*total;for(let i=0;i<lengths.length;i++){const L=lengths[i];if(d<=L||i===lengths.length-1){let t=L?d/L:0;return {x:line[i][0]+(line[i+1][0]-line[i][0])*t,z:line[i][1]+(line[i+1][1]-line[i][1])*t}}d-=L}return {x:line[0][0],z:line[0][1]}}
export function pointInRing(x,z,ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
export function isBlocked(p,footprints,r=.32){if(p.x<-2000||p.x>1000||p.z<-1500||p.z>1500)return true;for(const f of footprints){const [a,b,c,d]=f.bbox;if(p.x+r<a||p.x-r>c||p.z+r<b||p.z-r>d)continue;for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(pointInRing(p.x+dx,p.z+dz,f.ring))return true}return false}
export function layout(anchor,m){const goal=nodeCount(m),spawn=polySample(anchor.line,.15),drop=polySample(anchor.line,.18),vehicle=polySample(anchor.line,.22);
 const points=Array.from({length:goal},(_,i)=>polySample(anchor.line,.38+(goal===1?.2:.56*i/(goal-1))));
 const forward=polySample(anchor.line,.35);return {spawn,drop,vehicle,points,yaw:Math.atan2(forward.x-spawn.x,forward.z-spawn.z)}}
