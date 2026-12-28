// Original model-space teaching collision screen. No physical truck calibration.
// Model coordinates: +X right, +Y up, vehicle forward -Z, yaw around +Y.
const EPS=1e-9,MAX_DEPTH=12,MAX_VISITS=127;
const finite=(...a)=>a.every(Number.isFinite);
const freezeBox=o=>Object.freeze(o);
export const PARTS=Object.freeze([
 freezeBox({id:'chassis',label:'Chassis / mast',x:0,z:.035,hx:.69,hz:1.015,y0:-.01,y1:2.425,lift:false}),
 freezeBox({id:'carriage',label:'Fork carriage',x:0,z:-1.13,hx:.56,hz:.50,y0:.14,y1:.485,lift:true})
]);
export const LOAD=freezeBox({id:'cargo',label:'Attached pallet',x:0,z:-1.38,hx:.635,hz:.675,y0:0,y1:1.12,lift:true});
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
export function sweepLift(from,to,loaded,fixtures){
 let visits=0;
 if(!validPose(from)||!validPose(to)||!Array.isArray(fixtures)||fixtures.length>8)return {state:'POTENTIAL',visits,reason:'invalid fixture roster'};
 for(const part of loaded?[...PARTS,LOAD]:PARTS)for(const fixture of fixtures){
  const r=sweepBox(from,to,part,fixture);visits+=r.visits;
  if(r.state!=='CLEAR')return {...r,visits,part:part.id,partLabel:part.label,fixture:fixture.id,fixtureLabel:fixture.label};
 }
 return {state:'CLEAR',visits};
}
