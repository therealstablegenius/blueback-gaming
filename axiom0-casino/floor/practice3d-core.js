export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function createRun(spec){
 return {step:0,objects:Object.fromEntries(spec.objects.map(o=>[o.id,{...o,y:o.y||0,heading:0,inspected:false,reported:false,placed:false,state:'idle'}])),selected:null,distance:0,collisions:0,actions:[],counts:{},cargo:null,completed:false};
}
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)<=r;
const record=(r,e)=>{r.actions.push({step:r.step,...e});if(r.actions.length>1000)r.actions.shift()};
// Opt-in physical evidence board. Units are classroom scene units, not meters.
// A rotated cube's conservative swept radius guards low horizontal movement;
// actual rotated extents determine whether every corner rests on the support.
// Operations blocks use conservative yaw-independent horizontal bounds.
function clearBlocks(r,o,next){
 if(!o.clearanceHeight)return true;
 for(const b of Object.values(r.objects)){
  if(b===o||!b.clearanceHeight)continue;
  const reach=(Math.hypot(...o.footprint)+Math.hypot(...b.footprint))/2;
  // Sweep relative origin through an expanded box. Exact face contact is allowed.
  let lo=0,hi=1;
  for(const [axis,min,max] of [['x',-reach,reach],['z',-reach,reach],['y',-o.clearanceHeight,b.clearanceHeight]]){
   const start=o[axis]-b[axis],d=next[axis]-o[axis];
   if(d===0){if(start<=min||start>=max){lo=1;hi=0;break;}continue;}
   const a=(min-start)/d,c=(max-start)/d;
   lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
  }
  if(lo<hi)return false;
 }
 return true;
}
function supportStep(r,o,next){
 if(!o.footprint)return true;
 const margin=Math.hypot(...o.footprint.map(n=>n/2));
 for(const t of Object.values(r.objects)){
  if(!t.support)continue;
  const top=t.y+t.support.top,hx=t.support.width/2+margin,hz=t.support.depth/2+margin;
  let lo=0,hi=1;
  for(const [axis,half] of [['x',hx],['z',hz]]){
   const delta=next[axis]-o[axis],start=o[axis]-t[axis];
   if(Math.abs(delta)<1e-12){if(Math.abs(start)>half){lo=2;break;}continue;}
   const a=(-half-start)/delta,b=(half-start)/delta;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  if(lo>hi)continue;
  // A vertical lowering control cannot carry a block through the solid board.
  if(o.x===next.x&&o.z===next.z&&o.y>=top&&next.y<top)next.y=top;
  if(Math.min(o.y,next.y)<top-1e-9)return false;
 }
 return true;
}
function dockSupported(o,t){
 const {top,width,depth}=t.support;
 const [w,d]=o.footprint,c=Math.abs(Math.cos(o.heading)),s=Math.abs(Math.sin(o.heading));
 const hx=(c*w+s*d)/2,hz=(s*w+c*d)/2,y=t.y+top;
 return Math.abs(o.x-t.x)+hx<=width/2+1e-9&&Math.abs(o.z-t.z)+hz<=depth/2+1e-9&&Math.abs(o.y-y)<=.08;
}
export function moveObject(r,id,direction,amount=.5,spec){
 const o=r.objects[id];if(!o?.movable||o.placed||r.completed)return {ok:false,note:'Select an unlocked movable object.'};
 if(direction==='leftTurn'||direction==='rightTurn'){o.heading+=amount*(direction==='leftTurn'?1:-1);return{ok:true}}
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
 if(!supportStep(r,o,next))return {ok:false,note:'Raise the block above the board before moving across it.'};
 if(!clearBlocks(r,o,next))return {ok:false,note:'Clear the other resource blocks before moving.'};
 if(o.vehicle&&Object.values(r.objects).some(x=>x.obstacle&&near(next,x,1.35))){
  r.collisions++;record(r,{type:'contact',id});return {ok:false,note:'Contact boundary. Change direction and try again.'};
 }
 const d=Math.hypot(next.x-o.x,next.z-o.z,next.y-o.y);r.distance+=d;Object.assign(o,next);
 if(r.cargo&&o.vehicle&&r.objects[r.cargo])Object.assign(r.objects[r.cargo],{x:o.x,y:o.y+.6,z:o.z,heading:o.heading});
 return {ok:true,note:d?'Moved '+o.label:'At practice boundary.'};
}
export function moveTo(r,id,x,z,spec){
 const o=r.objects[id];if(!o?.movable||o.vehicle||o.placed||r.completed)return{ok:false,note:'Use direction controls for a vehicle.'};
 if(!Number.isFinite(x)||!Number.isFinite(z))return{ok:false,note:'Invalid position.'};
 const next={x:clamp(x,-12,12),z:clamp(z,-12,12),y:o.y};
 if(!supportStep(r,o,next))return{ok:false,note:'Raise the block above the board before moving across it.'};
 if(!clearBlocks(r,o,next))return {ok:false,note:'Clear the other resource blocks before moving.'};
 r.distance+=Math.hypot(o.x-next.x,o.z-next.z);Object.assign(o,next);return{ok:true,note:'Positioned '+o.label};
}
export function completeGoal(r,spec,external){
 if(r.completed)return{ok:false,note:'Exercise complete. Reset to practice again.'};
 const goal=spec.goals[r.step],o=r.objects[r.selected];
 if(!o||o.id!==goal.object)return{ok:false,note:'Select '+r.objects[goal.object].label+' in the 3D scene.'};
 let note='',success=false;
 if(goal.kind==='drive'||goal.kind==='place'){
  const target=r.objects[goal.target];
  if(goal.kind==='place'&&target.support&&o.footprint){
   if(!dockSupported(o,target))return{ok:false,note:'Fit the whole block over '+target.label+' and lower it onto the surface.'};
   if(!clearBlocks(r,o,{x:o.x,y:target.y+target.support.top,z:o.z}))return{ok:false,note:'Clear the board before placing this block.'};
   // Keep actual player-controlled horizontal positioning; settle only the bounded vertical clearance.
   Object.assign(o,{y:target.y+target.support.top,placed:true,state:'placed'});
  }else{
   if(!near(o,target,goal.radius||1.5))return{ok:false,note:'Move '+o.label+' closer to '+target.label+'.'};
   if(goal.kind==='place'){Object.assign(o,{x:target.x,y:target.y+.35,z:target.z,placed:true,state:'placed'});}
  }
  target.state='complete';success=true;note=goal.kind==='drive'?'Checkpoint reached.':'Placement verified.';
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
  record(r,{type:goal.kind,id:o.id,target:goal.target,operation:goal.operation,x:o.x,y:o.y,z:o.z,note});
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
