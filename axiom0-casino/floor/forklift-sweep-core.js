// Original model-space teaching collision screen. No physical truck calibration.
// Model coordinates: +X right, +Y up, vehicle forward -Z, yaw around +Y.
const EPS=1e-9,MAX_DEPTH=12,MAX_VISITS=127;
const finite=(...a)=>a.every(Number.isFinite);
const freezeBox=o=>Object.freeze(o);
export const LIFT_REACH=1.70;
// Original lift-only visual geometry: deck bottom equals tine top at the floor datum.
export const PALLET_DIM=Object.freeze({hx:.75,hz:.675,deckY:.22,deckThickness:.06,runnerX:.70,runnerWidth:.10,centerWidth:.16});
export const TINE_DIM=Object.freeze({x:.50,hx:.05,z:-1.33,hz:.70,y:.18,hy:.04});
export const PARTS=Object.freeze([
 freezeBox({id:'chassis',label:'Chassis / mast',x:0,z:.035,hx:.69,hz:1.015,y0:-.01,y1:2.425,lift:false}),
 freezeBox({id:'carriage',label:'Fork carriage',x:0,z:TINE_DIM.z,hx:.56,hz:TINE_DIM.hz,y0:.14,y1:.485,lift:true})
]);
export const LOAD=freezeBox({id:'cargo',label:'Attached pallet',x:0,z:-LIFT_REACH,hx:PALLET_DIM.hx,hz:PALLET_DIM.hz,y0:0,y1:1.12,lift:true});
const FIXTURES=Object.freeze({barrier:freezeBox({hx:1,hz:.245,y0:0,y1:.555}),rack:freezeBox({hx:1.4,hz:.6,y0:0,y1:3})});
export function fixedFixtures(objects){
 return Object.values(objects).filter(o=>Object.hasOwn(FIXTURES,o.model)).map(o=>{
  const b=FIXTURES[o.model];return {id:o.id,label:o.label,x:o.x,z:o.z,hx:b.hx,hz:b.hz,y0:o.y+b.y0,y1:o.y+b.y1};
 });
}
const validPose=p=>p&&finite(p.x,p.z,p.heading,p.height);
const validPart=p=>p&&finite(p.x,p.z,p.hx,p.hz,p.y0,p.y1)&&p.hx>0&&p.hz>0&&p.y1>=p.y0;
const validFixed=p=>validPart(p);
export function worldBox(pose,part){
 const c=Math.cos(pose.heading),s=Math.sin(pose.heading),dy=part.lift?pose.height:0;
 return {x:pose.x+c*part.x+s*part.z,z:pose.z-s*part.x+c*part.z,y0:part.y0+dy,y1:part.y1+dy,hx:part.hx,hz:part.hz,heading:pose.heading};
}
// The four SAT axes are fixed in space for this sample. Positive gap is separated.
export function separation(box,obstacle){
 const c=Math.cos(box.heading),s=Math.sin(box.heading),dx=obstacle.x-box.x,dz=obstacle.z-box.z;
 const horizontal=Math.max(
  Math.abs(dx)-box.hx*Math.abs(c)-box.hz*Math.abs(s)-obstacle.hx,
  Math.abs(dz)-box.hx*Math.abs(s)-box.hz*Math.abs(c)-obstacle.hz,
  Math.abs(dx*c-dz*s)-box.hx-obstacle.hx*Math.abs(c)-obstacle.hz*Math.abs(s),
  Math.abs(dx*s+dz*c)-box.hz-obstacle.hx*Math.abs(s)-obstacle.hz*Math.abs(c));
 return {horizontal,vertical:Math.max(obstacle.y0-box.y1,box.y0-obstacle.y1)};
}
const witness=(state,visits,t,box,obstacle,reason)=>({state,visits,t,box,obstacle,reason});
export function sweepBox(from,to,part,obstacle,{maxDepth=MAX_DEPTH,maxVisits=MAX_VISITS}={}){
 if(!validPose(from)||!validPose(to)||!validPart(part)||!validFixed(obstacle)||
  !Number.isInteger(maxDepth)||maxDepth<0||maxDepth>MAX_DEPTH||!Number.isInteger(maxVisits)||maxVisits<1||maxVisits>MAX_VISITS)
  return witness('POTENTIAL',0,null,null,null,'invalid geometry or budget');
 const dyaw=Math.atan2(Math.sin(to.heading-from.heading),Math.cos(to.heading-from.heading));
 if(Math.abs(Math.abs(dyaw)-Math.PI)<EPS)return witness('POTENTIAL',0,null,null,null,'ambiguous half turn');
 const dx=to.x-from.x,dz=to.z-from.z,dh=to.height-from.height;
 const radius=Math.hypot(Math.abs(part.x)+part.hx,Math.abs(part.z)+part.hz);
 const horizontalMotion=Math.hypot(dx,dz)+radius*Math.abs(dyaw),verticalMotion=part.lift?Math.abs(dh):0;
 if(!finite(horizontalMotion,verticalMotion))return witness('POTENTIAL',0,null,null,null,'nonfinite motion');
 const at=t=>worldBox({x:from.x+dx*t,z:from.z+dz*t,heading:from.heading+dyaw*t,height:from.height+dh*t},part);
 let visits=0;
 const overlaps=g=>g.horizontal<=EPS&&g.vertical<=EPS;
 for(const t of [0,1]){
  const b=at(t),g=separation(b,obstacle);
  if(!finite(g.horizontal,g.vertical))return witness('POTENTIAL',visits,t,b,obstacle,'nonfinite gap');
  if(overlaps(g))return witness('CONTACT',visits,t,b,obstacle,'sampled overlap or touching');
 }
 function interval(a,b,depth){
  const t=(a+b)/2,box=at(t),gap=separation(box,obstacle),half=(b-a)/2;
  if(visits>=maxVisits)return witness('POTENTIAL',visits,t,box,obstacle,'visit budget');
  visits++;
  if(!finite(gap.horizontal,gap.vertical))return witness('POTENTIAL',visits,t,box,obstacle,'nonfinite gap');
  if(overlaps(gap))return witness('CONTACT',visits,t,box,obstacle,'sampled overlap or touching');
  if(gap.horizontal>horizontalMotion*half+EPS||gap.vertical>verticalMotion*half+EPS)return null;
  if(depth>=maxDepth)return witness('POTENTIAL',visits,t,box,obstacle,'subdivision budget');
  return interval(a,t,depth+1)||interval(t,b,depth+1);
 }
 const result=interval(0,1,0);
 return result||{state:'CLEAR',visits};
}
// Fixed fixtures only; the training load can intentionally engage with the forks.
// Rack is a conservative occupied volume, not a model of open shelf slots.
export function sweepLift(from,to,loaded,fixtures,loadPart=LOAD){
 let visits=0;
 if(!validPose(from)||!validPose(to)||!Array.isArray(fixtures)||fixtures.length>8)return {state:'POTENTIAL',visits,reason:'invalid fixture roster'};
 for(const part of loaded?[...PARTS,loadPart]:PARTS)for(const fixture of fixtures){
  const r=sweepBox(from,to,part,fixture);visits+=r.visits;
  if(r.state!=='CLEAR')return {...r,visits,part:part.id,partLabel:part.label,fixture:fixture.id,fixtureLabel:fixture.label};
 }
 return {state:'CLEAR',visits};
}

// Express a stationary pallet as an AABB in its own rotated frame, preserving its true
// orientation rather than inflating its world AABB. Chassis only: the tines must enter the channels.
// This is a conservative model-space screen, not a pallet deformation or contact-force model.
export function sweepDetachedPallet(from,to,pallet){
 if(!validPose(from)||!validPose(to)||!pallet||!finite(pallet.x,pallet.y,pallet.z,pallet.heading))
  return {state:'POTENTIAL',visits:0,reason:'invalid detached pallet pose'};
 const c=Math.cos(pallet.heading),s=Math.sin(pallet.heading);
 const local=p=>{const dx=p.x-pallet.x,dz=p.z-pallet.z;return {x:c*dx-s*dz,z:s*dx+c*dz,heading:p.heading-pallet.heading,height:p.height};};
 const obstacle={id:pallet.id,label:pallet.label,x:0,z:0,hx:LOAD.hx,hz:LOAD.hz,y0:pallet.y,y1:pallet.y+LOAD.y1};
 const r=sweepBox(local(from),local(to),PARTS[0],obstacle);
 if(r.state==='CLEAR')return r;
 const world=b=>b&&({...b,x:pallet.x+c*b.x+s*b.z,z:pallet.z-s*b.x+c*b.z,heading:(b.heading||0)+pallet.heading});
 return {...r,box:world(r.box),obstacle:world(r.obstacle),part:PARTS[0].id,partLabel:PARTS[0].label,fixture:pallet.id,fixtureLabel:pallet.label};
}

// Relative pallet pose at engagement; no teleport to the nominal fork center.
// Keep a small modeled clearance between runner sides and tine sides. Bounds are deliberately
// conservative: the entire tine width/length fits laterally and a shared projected depth supports
// the deck. This is geometric compatibility only (no load capacity or operating qualification).
export function liftAttachment(vehicle,pallet){
 if(!vehicle||!pallet||!finite(vehicle.x,vehicle.z,vehicle.heading,pallet.x,pallet.z,pallet.heading,pallet.y)||Math.abs(pallet.y)>EPS)return null;
 const c=Math.cos(vehicle.heading),s=Math.sin(vehicle.heading),dx=pallet.x-vehicle.x,dz=pallet.z-vehicle.z;
 const a={x:c*dx-s*dz,z:s*dx+c*dz,heading:Math.atan2(Math.sin(pallet.heading-vehicle.heading),Math.cos(pallet.heading-vehicle.heading))};
 const h=Math.cos(a.heading),j=Math.sin(a.heading),gap=.005,inner=PALLET_DIM.centerWidth/2+gap,outer=PALLET_DIM.runnerX-PALLET_DIM.runnerWidth/2-gap;
 const part=attachedLoadPart(a);
 // Require the full conservative attached load to be beyond the chassis front.
 if(!part||part.z+part.hz>=PARTS[0].z-PARTS[0].hz-EPS)return null;
 for(const sign of [-1,1]){
  const edges=[];
  for(const x of [sign*TINE_DIM.x-TINE_DIM.hx,sign*TINE_DIM.x+TINE_DIM.hx]){
   const pair=[];
   for(const z of [TINE_DIM.z-TINE_DIM.hz,TINE_DIM.z+TINE_DIM.hz]){
    const u=x-a.x,v=z-a.z;pair.push({x:h*u-j*v,z:j*u+h*v});
   }edges.push(pair);
  }
  const pts=edges.flat(),lo=Math.min(...pts.map(p=>p.x)),hi=Math.max(...pts.map(p=>p.x));
  if(!((lo>=inner&&hi<=outer)||(lo>=-outer&&hi<=-inner)))return null;
  const depthLo=Math.max(-PALLET_DIM.hz,...edges.map(e=>Math.min(e[0].z,e[1].z)));
  const depthHi=Math.min(PALLET_DIM.hz,...edges.map(e=>Math.max(e[0].z,e[1].z)));
  if(depthHi-depthLo<.70)return null;
 }
 return a;
}
// Enclose the actual relatively rotated pallet in the vehicle frame. The resulting OBB
// may be conservative during a turn; it is never smaller than the mesh-aligned envelope.
export function attachedLoadPart(a){
 if(!a||!finite(a.x,a.z,a.heading))return null;
 const c=Math.abs(Math.cos(a.heading)),s=Math.abs(Math.sin(a.heading));
 return {...LOAD,x:a.x,z:a.z,hx:c*LOAD.hx+s*LOAD.hz,hz:s*LOAD.hx+c*LOAD.hz};
}
export function attachedPalletPose(vehicle,a,height){
 const c=Math.cos(vehicle.heading),s=Math.sin(vehicle.heading);
 return {x:vehicle.x+c*a.x+s*a.z,z:vehicle.z-s*a.x+c*a.z,y:height,heading:vehicle.heading+a.heading};
}
