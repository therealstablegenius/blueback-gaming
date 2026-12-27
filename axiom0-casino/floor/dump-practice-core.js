// Isolated action-based classroom room. Reuse the existing illustrative dump model.
import {dumpStart,dumpStep,dumpClearance,dumpVerify,dumpSetParking,inDumpZone} from './simkit-dump.js';
export const DT=1/60;
export function createPractice(obstructed=false){
 return {truck:dumpStart(),overhead:!!obstructed,initialObstruction:!!obstructed,tick:0,events:[],holds:0,peak:0,previousHold:'',discharged:0};
}
function record(p,type){p.events.push({tick:p.tick,type});if(p.events.length>128)p.events.shift();}
export function command(p,action){
 const s=p.truck;if(s.completed)return false;
 if(action==='parking'){if(s.parking&&p.discharged>0){s.hold='Complete the virtual discharge cycle before moving.';record(p,'parking-blocked');return false;}const ok=dumpSetParking(s,!s.parking);record(p,ok?'parking':'parking-blocked');return ok;}
 if(action==='clear'){
  if(!p.overhead||!dumpClearance(s)){s.hold='Clear the obstruction only after the virtual truck is stopped and secured at the bay.';return false;}
  p.overhead=false;s.clearance=false;s.hold='Virtual obstruction removed by the site controller.';record(p,'obstruction-cleared');return true;
 }
 if(action==='verify'){
  if(p.overhead){s.clearance=false;s.hold='Virtual overhead obstruction: hoist locked.';record(p,'clearance-blocked');return false;}
  const ok=dumpVerify(s);record(p,ok?'bay-verified':'clearance-blocked');return ok;
 }
 return false;
}
export function stepPractice(p,input={}){
 const s=p.truck;if(s.completed)return p;
 p.tick++;
 const old=s.payload;
 // The site obstruction is an independent fail-closed interlock, even if
 // a stale verification was somehow retained. No movement of suspended loads.
 if(p.overhead)s.clearance=false;
 dumpStep(s,input,DT);
 if(input.raise&&p.overhead&&inDumpZone(s))s.hold='Virtual overhead obstruction: hoist locked.';
 if(s.payload<old)p.discharged=1-s.payload;
 p.peak=Math.max(p.peak,s.bed);
 if(s.hold&&s.hold!==p.previousHold){if(/blocked|locked|boundary/.test(s.hold))p.holds++;record(p,'hold:'+s.hold);}
 p.previousHold=s.hold;
 if(s.completed)record(p,'cycle-complete');
 return p;
}
export function objective(p){
 const s=p.truck;
 if(s.completed)return 'Cycle complete · virtual truck secured';
 if(s.bed>0&&s.payload<=.001)return 'Lower the empty virtual body';
 if(s.bed>0||s.clearance)return 'Raise and unload in the fictional marked bay';
 if(!inDumpZone(s))return s.parking?'Release parking hold to move in the virtual yard':'Drive to the marked bay';
 if(!s.parking)return 'Stop and secure the truck in the marked bay';
 if(p.overhead)return 'Request virtual site clearance to remove the modeled obstruction';
 return 'Verify the virtual bay before raising the body';
}
