// Fictional model-space berth geometry, not a navigational or real docking tolerance.
// Existing tug planar hull capsule: radius .8 and half-axis .7. Bow points local -Z.
export const TUG_BERTH = Object.freeze({
 heading: Math.PI/2, maxHeadingError: .22, maxAlong: .7, maxAcross: .5,
 halfLength: 2.2, halfWidth: 1.55, radius: .8, halfAxis: .7
});
const EPS=1e-9;
export function berthAlignment(pose,target){
 const b=TUG_BERTH;
 if(!pose||!target||![pose.x,pose.z,pose.y,pose.heading,target.x,target.z,target.y].every(Number.isFinite))
  return {ready:false,valid:false,reason:'Invalid berth pose.'};
 if(Math.abs(pose.y-target.y)>EPS)return {ready:false,valid:false,reason:'Vessel must remain on the model water plane.'};
 // Signed center offsets in target-local axes. Heading from -Z, positive rotates bow west.
 const dx=pose.x-target.x,dz=pose.z-target.z,s=Math.sin(b.heading),c=Math.cos(b.heading);
 const along=-s*dx-c*dz,across=c*dx-s*dz;
 const headingError=Math.atan2(Math.sin(pose.heading-b.heading),Math.cos(pose.heading-b.heading));
 const extentAlong=b.radius+b.halfAxis*Math.abs(Math.cos(headingError));
 const extentAcross=b.radius+b.halfAxis*Math.abs(Math.sin(headingError));
 const fits=Math.abs(along)+extentAlong<=b.halfLength+EPS && Math.abs(across)+extentAcross<=b.halfWidth+EPS;
 const centered=Math.abs(along)<=b.maxAlong+EPS&&Math.abs(across)<=b.maxAcross+EPS;
 const aligned=Math.abs(headingError)<=b.maxHeadingError+EPS;
 const ready=centered&&aligned&&fits;
 return {ready,valid:true,along,across,headingError,extentAlong,extentAcross,fits,centered,aligned,
  reason:ready?'Berth pose verified.':!centered?'Center the hull inside the berth guides.':!aligned?'Turn the bow toward the marked arrow.':'Keep the full hull inside the berth guides.'};
}

export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function createRun(spec){
 return {step:0,objects:Object.fromEntries(spec.objects.map(o=>[o.id,{...o,y:o.y||0,heading:0,inspected:false,reported:false,placed:false,state:'idle'}])),selected:null,distance:0,collisions:0,actions:[],counts:{},cargo:null,completed:false};
}
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)<=r;
const record=(r,e)=>{r.actions.push({step:r.step,...e});if(r.actions.length>1000)r.actions.shift()};
// Fictional harbor units match the original tug's 3.0 x 1.6 planar hull.
const TUG_RADIUS = TUG_BERTH.radius;
const TUG_HALF_SEGMENT = TUG_BERTH.halfAxis;
const BUOY_RADIUS = 0.46;
// Exact fictional harbor cylinders already drawn by practice3d-models.js.
// Heights overlap the waterline hull; use conservative plan-space disks only.
export const HARBOR_BOLLARDS = Object.freeze(
 [-11,-7,-3,1,5,9].map(z=>Object.freeze({x:10.5,z,radius:.17,height:.6,y:.3}))
);
const SWEEP_SPACING = 0.12;

function tugContact(objects, start, end) {
 const headingChange = end.heading - start.heading;
 const distance = Math.hypot(end.x - start.x, end.z - start.z);
 // Translation and endpoint arc length bound motion over each sample interval.
 const travel = distance + TUG_HALF_SEGMENT * Math.abs(headingChange);
 const intervals = Math.max(1, Math.ceil(travel / SWEEP_SPACING));
 const padding = travel / (2 * intervals) + 1e-9;
 const buoys = Object.values(objects).filter(object => object.obstacle && object.model === 'buoy');
 for (let i = 0; i < intervals; i++) {
  const fraction = (i + 0.5) / intervals;
  const centerX = start.x + (end.x - start.x) * fraction;
  const centerZ = start.z + (end.z - start.z) * fraction;
  const heading = start.heading + headingChange * fraction;
  const axisX = Math.sin(heading);
  const axisZ = Math.cos(heading);
  const hullRadius = TUG_RADIUS + padding;
  if (centerX + Math.abs(axisX) * TUG_HALF_SEGMENT + hullRadius >= 10.5) return 'East quay';
  if (centerZ - Math.abs(axisZ) * TUG_HALF_SEGMENT - hullRadius <= -11) return 'North quay';
  // The fixed quay cylinders protrude into the practice water surface; their
  // centers are not run objects, so they were absent from the old collision list.
  for (const bollard of HARBOR_BOLLARDS) {
   const dx = bollard.x - centerX;
   const dz = bollard.z - centerZ;
   const along = clamp(dx * axisX + dz * axisZ, -TUG_HALF_SEGMENT, TUG_HALF_SEGMENT);
   if (Math.hypot(dx - along * axisX, dz - along * axisZ) <= hullRadius + bollard.radius)
    return 'East quay bollard';
  }
  for (const buoy of buoys) {
   const dx = buoy.x - centerX;
   const dz = buoy.z - centerZ;
   const along = clamp(dx * axisX + dz * axisZ, -TUG_HALF_SEGMENT, TUG_HALF_SEGMENT);
   if (Math.hypot(dx - along * axisX, dz - along * axisZ) <= hullRadius + BUOY_RADIUS) return buoy.label;
  }
 }
 return null;
}

function checkTugMove(run, vessel, end) {
 const boundary = tugContact(run.objects, vessel, end);
 if (!boundary) return null;
 const note = 'Hull clearance blocked by ' + boundary + '.';
 run.collisions++;
 record(run, {type:'contact', id:vessel.id, boundary, note});
 return {ok:false, note};
}

export function moveObject(r,id,direction,amount=.5,spec){
 const o=r.objects[id];if(!o?.movable||o.placed||r.completed)return {ok:false,note:'Select an unlocked movable object.'};
 const tug = spec?.tugClearance === true && o.model === 'tug';
 const turning = direction === 'leftTurn' || direction === 'rightTurn';
 if (tug && (!Number.isFinite(amount) || amount < 0 || amount > (turning ? 2 * Math.PI : 36))) {
  return {ok:false, note:'Invalid harbor movement.'};
 }
 if (turning) {
  const heading = o.heading + amount * (direction === 'leftTurn' ? 1 : -1);
  if (tug) {
   const blocked = checkTugMove(r, o, {x:o.x, z:o.z, heading});
   if (blocked) return blocked;
  }
  o.heading = heading;
  return {ok:true};
 }
 let dx=0,dz=0,dy=0;
 if(direction==='forward'){dx=-Math.sin(o.heading)*amount;dz=-Math.cos(o.heading)*amount}
 else if(direction==='back'){dx=Math.sin(o.heading)*amount;dz=Math.cos(o.heading)*amount}
 else if(direction==='left')dx=-amount;
 else if(direction==='right')dx=amount;
 else if(direction==='north')dz=-amount;
 else if(direction==='south')dz=amount;
 else if(direction==='up')dy=amount;
 else if(direction==='down')dy=-amount;
 else return{ok:false,note:'Unknown movement.'};
 const next={x:clamp(o.x+dx,-12,12),z:clamp(o.z+dz,-12,12),y:clamp(o.y+dy,0,spec?.flight?9:o.vehicle?0:4)};
 if (tug) {
  const blocked = checkTugMove(r, o, {...next, heading:o.heading});
  if (blocked) return blocked;
 } else if(o.vehicle&&Object.values(r.objects).some(x=>x.obstacle&&near(next,x,1.35))){
  r.collisions++;record(r,{type:'contact',id});return {ok:false,note:'Contact boundary. Change direction and try again.'};
 }
 const d=Math.hypot(next.x-o.x,next.z-o.z,next.y-o.y);r.distance+=d;Object.assign(o,next);
 if(r.cargo&&o.vehicle&&r.objects[r.cargo])Object.assign(r.objects[r.cargo],{x:o.x,y:o.y+.6,z:o.z,heading:o.heading});
 return {ok:true,note:d?'Moved '+o.label:'At practice boundary.'};
}
export function moveTo(r,id,x,z,spec){
 const o=r.objects[id];if(!o?.movable||o.vehicle||o.placed||r.completed)return{ok:false,note:'Use direction controls for a vehicle.'};
 if(!Number.isFinite(x)||!Number.isFinite(z))return{ok:false,note:'Invalid position.'};
 const next={x:clamp(x,-12,12),z:clamp(z,-12,12)};r.distance+=Math.hypot(o.x-next.x,o.z-next.z);Object.assign(o,next);return{ok:true,note:'Positioned '+o.label};
}
export function completeGoal(r,spec,external){
 if(r.completed)return{ok:false,note:'Exercise complete. Reset to practice again.'};
 const goal=spec.goals[r.step],o=r.objects[r.selected];
 if(!o||o.id!==goal.object)return{ok:false,note:'Select '+r.objects[goal.object].label+' in the 3D scene.'};
 let note='',success=false;
 if(goal.kind==='drive'||goal.kind==='place'){
  const target=r.objects[goal.target];
  let berth=null;
  if(spec.tugClearance===true&&goal.berthPose===true){
   berth=berthAlignment(o,target);
   if(!berth.ready)return {ok:false,note:berth.reason};
   // Final pose must also satisfy the unchanged conservative hull contact oracle.
   const boundary=tugContact(r.objects,o,o);
   if(boundary)return {ok:false,note:'Berth hull clearance blocked by '+boundary+'.'};
  }
  if(!near(o,target,goal.radius||1.5))return{ok:false,note:'Move '+o.label+' closer to '+target.label+'.'};
  if(goal.kind==='place'){Object.assign(o,{x:target.x,y:target.y+.35,z:target.z,placed:true,state:'placed'});}
  target.state='complete';success=true;note=berth?'Berth pose verified.':goal.kind==='drive'?'Checkpoint reached.':'Placement verified.';
 }else if(goal.kind==='inspect'){
  o.inspected=true;o.state='inspected';success=true;note=o.condition||'Model observed.';
 }else if(goal.kind==='report'){
  if(!o.inspected||!o.fault)return{ok:false,note:'Inspect the simulated discrepancy first.'};
  o.reported=true;o.state='reported';success=true;note='Observed discrepancy recorded.';
 }else if(goal.kind==='operate'){
  if(goal.operation==='load'){r.cargo='material';Object.assign(r.objects.material,{x:o.x,y:1,z:o.z});}
  if(goal.operation==='attach'){r.cargo=goal.cargo;Object.assign(r.objects[goal.cargo],{x:o.x,y:.65,z:o.z});}
  if(goal.operation==='unload'||goal.operation==='release'){if(!r.cargo)return{ok:false,note:'No virtual cargo attached.'};Object.assign(r.objects[r.cargo],{x:o.x+1.8,y:0,z:o.z});r.cargo=null;}
  success=true;o.state=goal.operation;note='Virtual '+goal.operation+' operation recorded.';
 }else if(goal.kind==='market'||goal.kind==='ledger'){
  if(!external?.ok)return{ok:false,note:external?.note||'Complete the virtual system operation.'};
  success=true;o.state=goal.operation;note=external.note||'System operation verified.';
 }else return{ok:false,note:'Unsupported operation.'};
 if(success){
  const key=r.step;r.counts[key]=(r.counts[key]||0)+1;
  record(r,{type:goal.kind,id:o.id,target:goal.target,operation:goal.operation,x:o.x,y:o.y,z:o.z,...(spec.tugClearance===true&&goal.berthPose===true?{heading:o.heading,berth:berthAlignment(o,r.objects[goal.target])}:{}),note});
  if(r.counts[key]>=(goal.count||1))r.step++;
  r.completed=r.step===spec.goals.length;
  if(r.completed)note+=' Exercise complete.';
  return {ok:true,note};
 }
 return {ok:false,note:'Practice action blocked.'};
}
export function validateSpec(spec){
 const known=new Set(spec.objects.map(o=>o.id));
 if(known.size!==spec.objects.length||!spec.goals.length)throw Error('Invalid object roster');
 for(const g of spec.goals){
  if(!known.has(g.object)||g.target&&!known.has(g.target))throw Error('Missing world object');
  if(['drive','place'].includes(g.kind)&&!spec.objects.find(o=>o.id===g.object).movable)throw Error('Movement requires a movable object');
  if(g.kind==='report'&&!spec.objects.find(o=>o.id===g.object).fault)throw Error('Only report a modeled discrepancy');
 }
 return true;
}

// Tug-only classroom input clock. 100 ms preserves the original nominal
// 60 Hz hold rate (10 increments/s); at most two increments after a stall.
// Distances remain arbitrary model units, not validated vessel dynamics.
export class TugHoldClock {
 constructor(){this.sources=new Map();this.clock=null;this.carry=0;}
 directions(){return new Set(this.sources.values());}
 clear(){this.sources.clear();this.clock=null;this.carry=0;}
 rebase(now){this.clock=this.sources.size?now:null;this.carry=0;}
 press(source,dir,now){
  if(this.sources.has(source))return false;
  const already=this.directions().has(dir);this.sources.set(source,dir);
  if(!already)this.rebase(now);
  return true;
 }
 release(source,now){
  const dir=this.sources.get(source);if(!this.sources.delete(source))return;
  if(!this.directions().has(dir))this.rebase(now);
 }
 advance(now,step){
  if(!this.sources.size||!Number.isFinite(now)||this.clock===null||now<this.clock)return 0;
  this.carry=Math.min(200,this.carry+now-this.clock);this.clock=now;
  const ticks=Math.min(2,Math.floor((this.carry+1e-8)/100));
  this.carry=Math.max(0,this.carry-ticks*100);
  for(let i=0;i<ticks;i++)for(const dir of this.directions())step(dir);
  return ticks;
 }
}
