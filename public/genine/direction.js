// The same timeline drives acting, subtitles, and the transition to the road.
import { SCENES } from './scenes.js';
import { clamp, start } from './core.js';

const names={alex:'Alex Carson',emily:'Emily Carson',david:'David Brooks',genine:'Genine Holloway',
  elder:'Woman at the auction',auctioneer:'Auctioneer',passenger:'The Passenger',samuel:'Samuel',
  father:'David’s father',child:'Child',nurse:'Nurse',witness:'Witness'};
const witness={10:'Foreman',17:'Traveler',18:'Dealer',19:'Preacher',20:'Undertaker',21:'Detective',22:'Taxi driver',
  24:'Collector',25:'Patient',26:'Husband',57:'Memory dealer',81:'Curator'};
export function characterName(id,role){
 if(role==='elder'&&id!==1)return id===26?'Widow':id===20?'Mourner':'Woman';
 if(role==='nurse'&&id===25)return 'Night doctor';
 if(role==='nurse'&&id===47)return 'Dispatcher';
 return role==='witness'&&witness[id]||names[role];
}
export const recordings=['warning','bid','sold','name'];
// Actual pauses in the opening audio track, in seconds from each shot's head.
const mouth=[[0,.47,.78,2.95,3.68,4.19,4.36,4.85],
 [0,.43,1.22,2.64,3.57,4.72],[0,.84,1.25,2.41,2.84,4.62],[.13,1.16,1.87,2.87]];
function activeAt(i,t){
 const ranges=mouth[i];
 for(let k=0;k<ranges.length;k+=2)if(t>=ranges[k]&&t<ranges[k+1])return true;
 return false;
}
export function beginScene(r){
 r.scene=SCENES[r.chapter.id-1];r.stageTime=0;r.stageX=0;r.stageTarget=0;
 r.line=0;r.elapsed=0;r.phase='scene';r.suspended=null;
 r.sequence=r.scene.beats.map((b,index)=>{
  const duration=r.chapter.id===1?[5.2,5.2,4.95,3.55][index]:
    clamp(Math.max(b.text.length/13.1,b.text.split(/\s+/).length*.405)+.69,3.35,7.6);
  return {...b,index,duration,speaker:characterName(r.chapter.id,b.role)};
 });
 return currentBeat(r);
}
export function currentBeat(r){
 const b=r.sequence[r.line],t=r.elapsed;
 return {...b,t,progress:clamp(t/b.duration,0,1),speaking:r.chapter.id===1?activeAt(b.index,t):t>.07&&t<b.duration-.27};
}
export function shiftActor(r,delta){
 if(r.phase==='scene')r.stageTarget=clamp(r.stageTarget+Math.sign(delta),-1,1);
}
export function cutToRoad(r){
 if(r.phase!=='scene')return false;
 r.phase='ready';start(r);r.speed=9;
 return true;
}
export function playScene(r,seconds){
 if(r.phase!=='scene')return null;
 const dt=Number.isFinite(seconds)?clamp(seconds,0,.5):0;
 r.stageX+=(r.stageTarget-r.stageX)*(1-Math.exp(-8*dt));
 r.stageTime+=dt;r.elapsed+=dt;
 const length=r.sequence[r.line].duration;
 if(r.elapsed>=length){
  if(r.line===r.sequence.length-1){cutToRoad(r);return null;}
  // A dropped frame must never seek into a new performance or clip its first word.
  r.elapsed=0;r.line++;
 }
 return currentBeat(r);
}
export function freezeFrame(r){
 if(!['drive','scene'].includes(r.phase))return;
 r.suspended=r.phase;r.phase='paused';r.braking=false;
}
export function resumeFrame(r){
 if(r.phase!=='paused')return;
 r.phase=r.suspended||'drive';r.suspended=null;
}
export function tableau(r,seconds){
 r.stageTime+=seconds;
 const b=r.sequence.at(-1);
 let action=r.phase==='failed'?'mourn':r.phase==='complete'?(r.choice==='release'?'wave':'listen'):r.statement?'reach':'plead';
 return {...b,action,t:r.stageTime,progress:.8,speaking:false,tableau:true};
}
