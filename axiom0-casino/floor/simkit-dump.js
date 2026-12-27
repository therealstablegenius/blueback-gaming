// Generic heavy-equipment classroom module; no military/OEM specification claims.
// Source: NIOSH 2023-137 and OSHA SHIB 09-18-2006; use manufacturer instructions in reality.
// v2 adds the working week around the yard cycle: load planning with weight
// distribution, route order across named fictional sites with their own
// rules, and equipment condition that degrades with use and is restored only
// by maintenance the schedule has to make room for. A defect found on
// Monday's inspection is still there on Thursday if nobody booked the fix —
// the week remembers, which is the lesson.
const S=(id,name,pos,lesson,question,choices,answer=0)=>({id,name,pos,lesson,question,choices,answer});
export const DUMP_STEPS=Object.freeze([
 S('secure','Staging and safety controls',[0,2,5.8],'Review vehicle status, site traffic plan, inspection area and securing procedure before inspection. Do not approach moving equipment.','A worker is within the intended moving path.',['Hold until the area is confirmed clear.','Proceed slowly.']),
 S('cab','Cab, visibility and body-up alarm',[-1.2,2.5,5.5],'Check driver restraints, mirrors, instruments, warning indicators and body-up alarm using the actual vehicle procedure.','The body-up alarm does not operate.',['Continue with no warning.','Hold and report the alarm defect.'],1),
 S('engine','Leaks and engine compartment',[-1.2,1.6,7.1],'Look for leaks, damaged components and loose or abnormal conditions from a safe position.','Fluid is pooling under the vehicle.',['Hold and report the leak.','Ignore the fluid.']),
 S('steer','Steering axle and tires',[-1.25,.7,6.98],'Inspect wheels, tires, fasteners, steering components and applicable tire-inflation equipment.','A wheel fastener is missing.',['Move slowly to test it.','Hold and report the defect.'],1),
 S('ctis','Rear axles and tire-inflation lines',[-1.25,.75,-1.1],'Inspect all tires, rims, lines and connections. Use OEM-specific inflation guidance, not simulator pressure settings.','The inflation system has an obvious damaged hose.',['Hold and report; verify the actual equipment instructions.','Select road mode and continue.']),
 S('brakes','Air and service brake condition',[-1.2,.7,-2.5],'Brake-system inspection must follow the actual vehicle procedure. Review hoses, reservoirs and warning condition.','Brake warning is active and unresolved.',['Use the parking brake to compensate.','Hold for qualified inspection.'],1),
 S('hoist','Hydraulic hoist and seals',[-1.1,1.35,.2],'Check visible hoses, cylinder and mount for damage from a safe position. Do not go beneath a raised dump body.','A hoist seal shows an active leak.',['Hold, isolate per site procedure, and report.','Raise the load to see whether it holds.']),
 S('prop','Body support and lock',[1.08,1.35,-1.0],'Learn the purpose of the manufacturer-approved positive body support. Never rely on hydraulic pressure alone when work under a raised body is required.','The support is missing and work requires access beneath the body.',['Crawl underneath while the hydraulics hold.','Stop and arrange approved support and qualified maintenance.'],1),
 S('gate','Tailgate latches and hinges',[0,2,-3.7],'Inspect visible latch, hinge and retaining hardware from a safe location, keeping clear of the moving gate and discharge area.','A tailgate latch is damaged.',['Hold and report before unloading.','Raise the body and let it open.']),
 S('load','Dump body and load condition',[0,2.5,-.3],'Review the body, load stability, distribution and actual rated capacity. Never use this simulation as a payload or lifting limit.','Material is stuck unevenly in the body.',['Raise farther to shake it loose.','Hold and have the condition addressed safely.'],1),
 S('site','Dump site and overhead clearance',[0,3,0],'Verify the designated dump area is clear of people and overhead hazards, with stable suitable ground. Consult site and vehicle procedures.','An overhead obstruction crosses the planned dump area.',['Do not raise the body there; hold and relocate only as authorized.','Raise slowly and hope to clear it.']),
 S('release','Final release and body-down check',[0,2.3,4.9],'Complete the required walkaround and resolve defects. Before movement, verify body-down status and a clear travel path.','An unresolved safety defect remains.',['Start driving to evaluate the fault.','Keep the vehicle on hold.'],1)
]);
export const DUMP_FAULTS=Object.freeze([
 {id:'fault-hoist',name:'Hoist inspection',pos:[-1.1,1.35,.2],lesson:'Classify the visible training defect. An active leak is grounds for a safety hold.',question:'The simulated hoist seal is leaking.',choices:['Hold and report.','Release.'],answer:0,fault:true},
 {id:'fault-gate',name:'Tailgate latch',pos:[0,2,-3.7],lesson:'Classify the modeled latch condition. Correctly identifying a safety hold is not a mechanical repair.',question:'The simulated retaining pin is damaged.',choices:['Release.','Hold and report.'],answer:1,fault:true},
 {id:'fault-tires',name:'Tire and wheel observation',pos:[-1.25,.75,-1.1],lesson:'The fictional observation states all visible wheel fasteners are present and there is no visible tire damage. This does not establish whole-vehicle readiness.',question:'What is the appropriate finding for this observation?',choices:['No modeled defect seen; continue checking.','Declare the entire vehicle safe.'],answer:0,fault:false}
]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const DUMP_ZONE=Object.freeze({x:0,z:38,halfX:5,halfZ:7});
export function dumpStart(){return{x:0,z:0,yaw:0,speed:0,steer:0,bed:0,payload:1,parking:true,profile:'road',hydraulic:'ready',clearance:false,gate:false,hold:'',distance:0,completed:false,blocked:0,bedMax:0};}
export function inDumpZone(s){return Math.abs(s.x-DUMP_ZONE.x)<=DUMP_ZONE.halfX&&Math.abs(s.z-DUMP_ZONE.z)<=DUMP_ZONE.halfZ}
export function dumpClearance(s){return inDumpZone(s)&&s.parking&&Math.abs(s.speed)<.08&&s.bed<.01}
export function dumpSetParking(s,on){if(!on&&(s.bed>.01||s.gate)){s.hold='Lower and secure the body before releasing parking hold.';return false;}if(on&&Math.abs(s.speed)>.15){s.hold='Bring the simulated truck to rest first.';return false;}s.parking=on;s.clearance=false;s.hold='';return true}
export function dumpProfile(s,profile){if(!['road','soft'].includes(profile)||Math.abs(s.speed)>.08||!s.parking||s.bed>.01)return false;s.profile=profile;return true}
export function dumpVerify(s){if(!dumpClearance(s)){s.hold='Stop in the marked dump area, apply parking hold, and keep the body down.';return false;}s.clearance=true;s.hold='Site verified for this virtual exercise only.';return true}
export function dumpStep(s,input,dt){
 if(s.completed)return s; const throttle=clamp(Number(input.throttle)||0,-1,1),brake=!!input.brake,raise=!!input.raise,lower=!!input.lower;
 s.hold='';const canRaise=inDumpZone(s)&&s.clearance&&s.parking&&Math.abs(s.speed)<.08;
 if(raise&&!lower){if(canRaise){s.bed=clamp(s.bed+dt*.25,0,.78);s.hydraulic='lifting';}else{s.hold='Hoist blocked: verify a stationary, secured truck in the designated zone.';}}
 else if(lower){s.bed=Math.max(0,s.bed-dt*.32);s.hydraulic=s.bed>.01?'lowering':'ready';}
 else s.hydraulic=s.bed>.01?'holding':'ready';
 if(s.bed>.52&&canRaise){s.gate=true;s.payload=Math.max(0,s.payload-dt*.30);}
 if(s.bed<=.01){s.bed=0;s.gate=false;if(s.payload<=.001&&s.parking&&inDumpZone(s)){s.completed=true;s.hydraulic='ready';s.hold='Virtual dump cycle complete. Review your practice report.';}}
 s.bedMax=Math.max(s.bedMax,s.bed);
 if(s.parking||s.bed>.01||s.gate){if(throttle){s.hold='Motion blocked: secure body down and release parking hold only when safe.';}s.speed=0;}
 else{
  if(throttle||Math.abs(s.speed)>.08)s.clearance=false;
  s.steer+=(clamp(Number(input.steer)||0,-1,1)*.38-s.steer)*Math.min(1,dt*6);
  s.speed+=throttle*2.2*dt;if(brake)s.speed=Math.sign(s.speed)*Math.max(0,Math.abs(s.speed)-5*dt);s.speed*=Math.exp(-dt*.18);s.speed=clamp(s.speed,-2.3,s.profile==='soft'?4.8:7.2);
  if(Math.abs(s.speed)<.06&&!throttle)s.speed=0;s.yaw+=Math.tan(s.steer)*s.speed/5.5*dt;s.x+=Math.sin(s.yaw)*s.speed*dt;s.z+=Math.cos(s.yaw)*s.speed*dt;s.distance+=Math.abs(s.speed*dt);
  if(Math.abs(s.x)>38||s.z<-24||s.z>65){s.x=clamp(s.x,-38,38);s.z=clamp(s.z,-24,65);s.speed=0;s.parking=true;s.hold='Yard boundary reached; reposition safely.';}
 }
 return s;
}

// ---------------------------------------------------------------------------
// v2 — the working week. Five fictional days of runs. Planning is graded
// before a wheel turns: load distribution across the body, route order
// against site windows, and each site's own rules. Condition is a budget
// the week spends: every run wears tyres, brakes, hoist and gate; defects
// seeded by wear appear in later inspections; maintenance restores
// condition but consumes a day's runs. All quantities are classroom
// abstractions — no real payload, capacity, or maintenance values.
// ---------------------------------------------------------------------------
export const SITES=Object.freeze([
 {id:'north-yard',name:'North Yard (fictional)',window:[7,11],ground:'firm',rules:['Spotter required for every raise.','No queuing on the public lane.']},
 {id:'river-pad',name:'River Pad (fictional)',window:[9,15],ground:'soft after rain',rules:['Soft-ground profile only.','Overhead lines on the east edge — raise on the west mark only.']},
 {id:'depot',name:'Central Depot (fictional)',window:[6,18],ground:'firm',rules:['Body-down check at the gate, both directions.']}
]);
export const MATERIALS=Object.freeze([
 {id:'gravel',name:'Fictional gravel',density:1.0},{id:'soil',name:'Fictional wet soil',density:1.25},{id:'rubble',name:'Fictional rubble',density:1.1},{id:'sand',name:'Fictional sand',density:0.9}
]);
// Plan a load: units placed front/middle/rear of the body. Returns balance
// metrics; a rear-heavy or grossly uneven plan is flagged, not forbidden —
// the week will demonstrate why at the hoist.
export function planLoad(materialId,units){
 const m=MATERIALS.find(x=>x.id===materialId);if(!m)return{ok:false,note:'Unknown fictional material.'};
 if(!Array.isArray(units)||units.length!==3||units.some(u=>!Number.isFinite(u)||u<0))return{ok:false,note:'Give front, middle and rear units.'};
 const total=units.reduce((a,b)=>a+b,0),weighted=total*m.density;
 const centre=total?(units[0]*0+units[1]*1+units[2]*2)/total:1; // 0 front … 2 rear
 const balance=Math.abs(centre-1); // 0 = perfectly centred
 return {ok:true,material:m.id,total,weighted:Math.round(weighted*100)/100,centre:Math.round(centre*100)/100,balance:Math.round(balance*100)/100,
  verdict:balance<=0.18?'Centred — the hoist will lift it evenly.':balance<=0.4?'Off-centre — expect a list and a slower, watched raise.':'Badly distributed — the week will charge for this at the hoist, or at the gate.'};
}
export class DumpWeek{
 constructor({days=5}={}){this.days=days;this.day=0;this.condition={tyres:100,brakes:100,hoist:100,gate:100};this.defects=[];this.runs=[];this.earnings=0;this.holds=0}
 inspect(){
  // Wear becomes findings: any system under 45 shows up in the walkaround.
  const found=Object.entries(this.condition).filter(([,v])=>v<45).map(([k])=>({system:k,note:`Fictional ${k} wear is now visible on inspection — book maintenance or accept a hold.`}));
  for(const f of found)if(!this.defects.some(d=>d.system===f.system))this.defects.push(f);
  return found;
 }
 // Run one job: plan (load + site + arrival hour) against the week's state.
 run({siteId,materialId,units,arriveHour=8,spotter=true}={}){
  const site=SITES.find(s=>s.id===siteId);if(!site)return{ok:false,note:'Unknown fictional site.'};
  const plan=planLoad(materialId,units);if(!plan.ok)return plan;
  const day=this.day+1;
  if(this.defects.length){this.holds++;const rec={day,site:siteId,result:'hold',reason:'Open defect(s): '+this.defects.map(d=>d.system).join(', ')+'. The truck does not roll on a known defect in this classroom.'};this.runs.push(rec);this.day++;return{ok:true,...rec}}
  const problems=[];
  if(arriveHour<site.window[0]||arriveHour>site.window[1])problems.push(`Arrived outside the site window (${site.window[0]}:00–${site.window[1]}:00) — turned away at the gate.`);
  if(site.id==='north-yard'&&!spotter)problems.push('North Yard rule: no spotter, no raise. The load came back.');
  if(site.id==='river-pad'&&plan.balance>0.4)problems.push('River Pad soft ground plus a badly distributed load: the truck settled and the raise was aborted by the spotter.');
  const wear={tyres:4+plan.weighted*.4,brakes:3+plan.weighted*.3,hoist:2+plan.balance*14,gate:2};
  for(const k of Object.keys(this.condition))this.condition[k]=Math.max(0,Math.round((this.condition[k]-wear[k])*10)/10);
  const completed=problems.length===0;
  const pay=completed?Math.round(42000*plan.weighted/10):0; // fictional play-money cents
  this.earnings+=pay;
  const rec={day,site:siteId,result:completed?'completed':'failed',problems,plan,pay,condition:{...this.condition}};
  this.runs.push(rec);this.day++;
  return {ok:true,...rec};
 }
 maintain(systems=[]){
  // A maintenance day: no runs, chosen systems restored, defects cleared.
  for(const k of systems)if(k in this.condition)this.condition[k]=100;
  this.defects=this.defects.filter(d=>!systems.includes(d.system));
  const rec={day:this.day+1,result:'maintenance',systems,condition:{...this.condition}};
  this.runs.push(rec);this.day++;return rec;
 }
 report(){
  const completed=this.runs.filter(r=>r.result==='completed').length,failed=this.runs.filter(r=>r.result==='failed').length;
  return {schema:'blueback-dump-week-2',educationalOnly:true,days:this.runs.length,completed,failed,holds:this.holds,earningsCents:this.earnings,finalCondition:{...this.condition},openDefects:this.defects,
   band:this.holds===0&&failed===0?'clean-week':completed>=3?'working-week':'hard-week',
   history:this.runs,
   note:'Fictional working week. Loads, rates, wear and site rules are classroom abstractions; earnings are play money. No real payload, capacity, or maintenance guidance is given or implied.'};
 }
}
