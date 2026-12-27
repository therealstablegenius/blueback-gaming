// Fictional isolated replica comparison. No network, wallet, payment, signers or user data.
import {runForkExercise,compareToyBranches,validateChain,sha256Hex} from './simkit-blockchain.js';
export const MODEL=Object.freeze({dt:1/60,speed:1.5,rackX:2.15,dockX:.65,rackZ:.12,dockZ:-1.23,y:1.20,cartridgeWidth:.48,cartridgeDepth:.30});
export const CASES=Object.freeze(['longer','tampered','tie']);
const peers=['A','B'],sign=id=>id==='A'?1:-1;
export const distance=MODEL.rackZ-MODEL.dockZ+MODEL.rackX-MODEL.dockX;
const clone=v=>JSON.parse(JSON.stringify(v));
export function position(id,d){
 if(!peers.includes(id)||!Number.isFinite(d))throw Error('Invalid rail position.');
 const leg=MODEL.rackZ-MODEL.dockZ,p=Math.min(distance,Math.max(0,d)),q=Math.min(p,leg);
 return {x:sign(id)*(p===distance?MODEL.dockX:MODEL.rackX-Math.max(0,p-leg)),y:MODEL.y,z:p>=leg?MODEL.dockZ:MODEL.rackZ-q};
}
export async function create(scenario='tampered',subtle=globalThis.crypto?.subtle){
 if(!CASES.includes(scenario))throw Error('Unknown classroom scenario.');
 if(!subtle||await sha256Hex('abc',subtle)!=='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')throw Error('SHA-256 self-check failed.');
 const original=await runForkExercise(scenario==='tie'?'tie':'longer',{subtle});
 const checkpoint=clone(original.branches),branches=clone(checkpoint);
 if(scenario==='tampered')branches.B[1].txs[0].quantity++;
 return {scenario,checkpoint,branches,subtle,rail:{A:0,B:0},active:null,paused:false,busy:false,ticks:0,
  audited:null,initialAudit:null,quarantined:false,restored:false,recorded:false,log:[],droppedEvents:0};
}
function event(s,type,detail={}){if(s.log.length>=128){s.log.shift();s.droppedEvents++}s.log.push({tick:s.ticks,type,...detail});}
const idle=s=>!s.busy&&!s.recorded&&!s.active;
export function docked(s,id){return peers.includes(id)&&s.rail[id]===distance}
export function canTransfer(s,id){return idle(s)&&peers.includes(id)&&!docked(s,id)}
export function transfer(s,id){if(!canTransfer(s,id))return false;s.active=id;s.paused=false;event(s,'transfer',{peer:id});return true}
export function pause(s){if(!s.active||s.busy||s.paused)return false;s.paused=true;event(s,'pause');return true}
export function resume(s){if(!s.active||s.busy||!s.paused)return false;s.paused=false;event(s,'resume');return true}
export function step(s){
 if(!s.active||s.paused||s.busy)return false;
 const id=s.active;s.ticks++;const next=s.rail[id]+MODEL.speed*MODEL.dt;
 s.rail[id]=next>=distance-1e-10?distance:next;
 if(docked(s,id)){s.active=null;event(s,'docked',{peer:id})}return true;
}
export function canAudit(s){return idle(s)&&docked(s,'A')&&docked(s,'B')&&!s.audited}
export async function audit(s){
 if(!canAudit(s))return false;s.busy=true;
 try{
  // Existing toy rule checks proof, hashes, links, transaction sequence and common genesis.
  const result=await compareToyBranches(s.branches.A,s.branches.B,s.subtle);
  const results={};
  for(const p of result.peers){
   results[p.label]={...clone(p),balance:null};
   if(p.valid){const report=await validateChain(s.branches[p.label],s.subtle);if(!report.valid)throw Error('Replica changed during verification.');results[p.label].balance=report.balance}
  }
  s.audited={winner:result.winner,reason:result.reason,peers:results};
  if(!s.initialAudit)s.initialAudit=clone(s.audited);
  event(s,'audit',{winner:result.winner,validA:results.A.valid,validB:results.B.valid});return true
 }finally{s.busy=false}
}
export function canQuarantine(s){return idle(s)&&s.scenario==='tampered'&&!s.quarantined&&!s.restored&&s.audited?.peers.B.valid===false}
export function quarantine(s){if(!canQuarantine(s))return false;s.quarantined=true;event(s,'quarantine',{peer:'B'});return true}
export function canRestore(s){return idle(s)&&s.quarantined&&!s.restored&&s.scenario==='tampered'}
export function restore(s){if(!canRestore(s))return false;s.branches.B=clone(s.checkpoint.B);s.restored=true;s.quarantined=false;s.audited=null;event(s,'restore',{peer:'B'});return true}
export function canRecord(s){
 if(!idle(s)||!s.audited)return false;
 const a=s.audited;
 if(!a.peers.A.valid||!a.peers.B.valid)return false;
 if(s.scenario==='tie')return a.winner===null&&a.peers.A.height===a.peers.B.height&&a.peers.A.tip!==a.peers.B.tip&&s.branches.A[0].hash===s.branches.B[0].hash;
 if(s.scenario==='tampered'&&(!s.restored||s.initialAudit?.winner!=='A'||s.initialAudit?.peers.B.valid!==false))return false;
 return a.winner==='B'
}
export function record(s){if(!canRecord(s))return false;s.recorded=true;event(s,'record',{result:s.audited.winner??'HOLD'});return true}
export function report(s){return s.recorded?{trainingOnly:true,synthetic:true,scenario:s.scenario,model:{stepSeconds:MODEL.dt,transferModelUnitsPerSecond:MODEL.speed,railLengthModelUnits:distance},ticks:s.ticks,initialAudit:clone(s.initialAudit),finalAudit:clone(s.audited),restored:s.restored,droppedEvents:s.droppedEvents,events:clone(s.log)}:null}
