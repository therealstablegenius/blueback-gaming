// Fictional Blueback classroom logistics. No real transport operations or real-world legal clearance.
// Use the exact existing route mileposts and same logical tractor IDs (session-local copy).
import {STOPS} from '../i70-exits.js';
import {fleetFor, CAMPUSES} from '../i70-cdl-corridor-core.js';
const stop=(exit,name,id,school=false)=>{
 const p=STOPS.find(s=>s.exit===exit);if(!p)throw new Error('Missing existing route anchor '+exit);
 return Object.freeze({id,name,mile:p.mile,exit,school});
};
export const TERMINALS=Object.freeze([
 stop('4B','Kansas City','kc',true),stop('28','Oak Grove','oak'),stop('58','Concordia','concordia'),
 stop('101','Boonville','boonville'),stop('126','Columbia','columbia'),stop('148','Kingdom City','kingdom'),
 stop('193','Warrenton','warrenton'),stop('208','Wentzville','wentzville'),stop('249B','St. Louis','stl',true)
]);
const terminal=id=>TERMINALS.find(t=>t.id===id);
export const CONFIGS=Object.freeze({single:1,doubles:2,triples:3});
export const CARGO=Object.freeze(['General classroom freight','Training supplies','Empty reposition']);
export const MAX_JOBS=512;
export const VIRTUAL_MPH=55; // model assumption for classroom flow only
export function createCompany(){
 const vehicles=['kc','stl'].flatMap(city=>fleetFor(city).map(v=>({id:v.id,home:city,terminal:city,mile:terminal(city).mile,state:'available',configuration:'triples',job:null})));
 if(vehicles.length!==CAMPUSES.kc.count+CAMPUSES.stl.count)throw new Error('Fleet mismatch');
 return {schema:1,timeSeconds:0,vehicles,jobs:[],nextId:1,completed:0};
}
export function availableAt(c,id){return c.vehicles.filter(v=>v.terminal===id&&v.state==='available')}
export function getJob(c,id){if(typeof id!=='string'||!/^TL-\d+$/.test(id))return undefined;const j=c.jobs[Number(id.slice(3))-1];return j?.id===id?j:undefined;}
export function dispatch(c,request){
 const {unitId,from,to,configuration,cargo,inspected}=request||{},v=c.vehicles.find(v=>v.id===unitId),a=terminal(from),b=terminal(to);
 if(c.jobs.length>=MAX_JOBS||!v||!a||!b||a===b||v.state!=='available'||v.terminal!==from||!Object.hasOwn(CONFIGS,configuration)||!CARGO.includes(cargo)||inspected!==true)return null;
 // A job and its vehicle are a single atomic classroom record; no assignment if not available.
 const job={id:'TL-'+String(c.nextId++).padStart(4,'0'),unitId:v.id,from,to,configuration,cargo,startedAt:c.timeSeconds,endedAt:null,progressMiles:0,totalMiles:Math.abs(a.mile-b.mile),state:'enroute'};
 c.jobs.push(job);v.state='enroute';v.configuration=configuration;v.job=job.id;v.terminal=null;return job;
}
export function advance(c,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return 0;
 // bounded deterministic advance (large UI time advances are chunked in the caller; no clock/network drift)
 const dt=Math.min(seconds,3600);c.timeSeconds+=dt;
 for(const v of c.vehicles){if(v.state!=='enroute')continue;const j=getJob(c,v.job),a=terminal(j.from),b=terminal(j.to),left=j.totalMiles-j.progressMiles,move=Math.min(left,dt*VIRTUAL_MPH/3600);
  j.progressMiles+=move;v.mile=a.mile+Math.sign(b.mile-a.mile)*j.progressMiles;
  if(j.progressMiles>=j.totalMiles-1e-9){j.progressMiles=j.totalMiles;v.mile=b.mile;v.terminal=b.id;v.state='arrived';j.state='awaiting-unload';j.endedAt=c.timeSeconds-dt+left/VIRTUAL_MPH*3600;}
 }
 return dt;
}
export function unload(c,jobId){
 const j=getJob(c,jobId),v=j&&c.vehicles.find(v=>v.id===j.unitId);
 if(!j||j.state!=='awaiting-unload'||!v||v.state!=='arrived'||v.job!==j.id||v.terminal!==j.to)return false;
 j.state='complete';j.completedAt=c.timeSeconds;c.completed++;v.state='inspection';return true;
}
export function release(c,unitId){
 const v=c.vehicles.find(v=>v.id===unitId);if(!v||v.state!=='inspection'||!v.terminal)return false;
 v.state='available';v.job=null;return true;
}
export function counts(c){
 return {total:c.vehicles.length,available:c.vehicles.filter(v=>v.state==='available').length,enroute:c.vehicles.filter(v=>v.state==='enroute').length,unloading:c.vehicles.filter(v=>v.state==='arrived').length,inspection:c.vehicles.filter(v=>v.state==='inspection').length,completed:c.completed};
}
export function exportRecord(c){return {fictionalClassroom:true,scope:'Missouri I-70 corridor',clockSeconds:c.timeSeconds,counts:counts(c),jobs:c.jobs.map(j=>({...j})),noProfessionalQualification:true}}
