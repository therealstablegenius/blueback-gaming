// Fictional classroom ship models. Local model units, seconds, radians; not ship data.
// Forward is -Z at yaw 0. No real navigation, feed or hydrodynamic calibration.
export const DT=1/60;
export const SHIPS=Object.freeze({
 cargo:Object.freeze({name:'Cargo',x:-6,length:6.8,beam:2.4,thrust:1.05,drag:.52,yawDrive:.92,yawDrag:2.3,max:2.3}),
 cruise:Object.freeze({name:'Cruise',x:6,length:8.4,beam:2.8,thrust:.78,drag:.40,yawDrive:.67,yawDrag:2.0,max:2.1})
});
export const BASIN=Object.freeze({left:-15,right:15,near:18,far:-16,berthZ:-10});
// Match the rendered stripe boxes. Clearance is measured to their inner edges,
// not the stripe centerlines; all geometry is in the classroom model's units.
export const BERTH_GUIDE=Object.freeze(Object.fromEntries(Object.entries(SHIPS).map(([id,s])=>[id,Object.freeze({
 x:s.x,z:BASIN.berthZ,width:s.beam+1.3,length:s.length+4,stripe:.095
})])));
export const BUOYS=Object.freeze([[-10,3],[-2,1],[2,1],[10,3],[-10,-7],[10,-7]].map(([x,z],i)=>Object.freeze({x,z,r:.46,name:'Marker '+(i+1)})));
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const approach=(value,target,rate,dt)=>target+(value-target)*Math.exp(-rate*dt);
const normalize=a=>Math.atan2(Math.sin(a),Math.cos(a));
const axes=p=>[[Math.cos(p.yaw),-Math.sin(p.yaw)],[Math.sin(p.yaw),Math.cos(p.yaw)]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function extent(p,s,a,pad=0){const [u,v]=axes(p);return (s.beam/2+pad)*Math.abs(dot(u,a))+(s.length/2+pad)*Math.abs(dot(v,a));}
function overlaps(a,sa,b,sb,pad=0){
 const d=[b.x-a.x,b.z-a.z];
 return [...axes(a),...axes(b)].every(axis=>Math.abs(dot(d,axis))<=extent(a,sa,axis,pad)+extent(b,sb,axis));
}
function circleOverlap(p,s,c,pad){
 const [u,v]=axes(p),d=[c.x-p.x,c.z-p.z];
 const x=Math.max(0,Math.abs(dot(d,u))-s.beam/2-pad);
 const z=Math.max(0,Math.abs(dot(d,v))-s.length/2-pad);
 return x*x+z*z<=c.r*c.r;
}
export function obstruction(p,id,other,pad=0){
 const s=SHIPS[id];if(!s||!p||!other||!Number.isFinite(pad)||pad<0||![p.x,p.z,p.yaw,other.x,other.z,other.yaw].every(Number.isFinite))return 'Invalid pose';
 const ex=extent(p,s,[1,0],pad),ez=extent(p,s,[0,1],pad);
 if(p.x-ex<=BASIN.left||p.x+ex>=BASIN.right||p.z-ez<=BASIN.far||p.z+ez>=BASIN.near)return 'Quay';
 const hit=BUOYS.find(b=>circleOverlap(p,s,b,pad));if(hit)return hit.name;
 const otherId=id==='cargo'?'cruise':'cargo';
 if(overlaps(p,s,other,SHIPS[otherId],pad))return SHIPS[otherId].name+' hull';
 return null;
}
const init=id=>({id,x:SHIPS[id].x,z:12,yaw:0,speed:0,yawRate:0,docked:false,distance:0});
export function createRun(){return {ships:{cargo:init('cargo'),cruise:init('cruise')},active:'cargo',tick:0,contacts:0,lastContact:null,completed:false,events:[]};}
function event(r,type,detail){r.events.push({tick:r.tick,type,detail});if(r.events.length>128)r.events.shift();}
export function selectShip(r,id){
 if(!SHIPS[id]||r.ships[id].docked)return false;
 const old=r.ships[r.active];if(Math.abs(old.speed)>.12||Math.abs(old.yawRate)>.08)return false;
 if(id!==r.active){old.speed=0;old.yawRate=0;r.active=id;event(r,'bridge-selected',id);}
 return true;
}
export function berthStatus(r,id=r?.active){
 if(!r?.ships||id!==r.active||!Object.hasOwn(SHIPS,id)||!r.ships[id]||r.ships[id].docked)return {ready:false,reason:'Inactive or secured'};
 const p=r.ships[id],s=SHIPS[id],g=BERTH_GUIDE[id],other=r.ships[id==='cargo'?'cruise':'cargo'];
 if(![p.x,p.z,p.yaw,p.speed,p.yawRate].every(Number.isFinite))return {ready:false,reason:'Invalid pose'};
 // The visible rectangle is the same conservative OBB used by obstruction.
 // For a convex rectangle, projections exactly bound all four corners.
 const heading=normalize(p.yaw),ex=extent(p,s,[1,0]),ez=extent(p,s,[0,1]);
 const edgeX=(g.width-g.stripe)/2-Math.abs(p.x-g.x)-ex;
 const edgeZ=(g.length-g.stripe)/2-Math.abs(p.z-g.z)-ez;
 const clearance=Math.min(edgeX,edgeZ);
 let reason='Ready';
 if(Math.abs(p.x-g.x)>.65||Math.abs(p.z-g.z)>2)reason='Center outside berth target';
 else if(Math.abs(heading)>.20)reason='Align hull with berth';
 else if(Math.abs(p.speed)>.12||Math.abs(p.yawRate)>.08)reason='Stop vessel motion';
 else if(clearance<=1e-9)reason='Hull envelope crosses inner guide';
 else if(obstruction(p,id,other))reason='Hull contact';
 return {ready:reason==='Ready',reason,clearance,edgeX,edgeZ,heading};
}
export function canDock(r,id=r?.active){return berthStatus(r,id).ready;}
export function dock(r){
 const status=berthStatus(r);if(!status.ready)return false;
 const p=r.ships[r.active];p.docked=true;p.speed=0;p.yawRate=0;event(r,'berthed',r.active);
 r.events[r.events.length-1].berth={clearance:status.clearance,edgeX:status.edgeX,edgeZ:status.edgeZ,heading:status.heading};
 r.completed=Object.values(r.ships).every(s=>s.docked);return true;
}
function axis(n){return Number.isFinite(n)?clamp(n,-1,1):0;}
export function step(r,input={},dt=DT){
 if(!Number.isFinite(dt)||dt<=0||dt>DT||r.completed)return false;
 const id=r.active,p=r.ships[id],s=SHIPS[id],other=r.ships[id==='cargo'?'cruise':'cargo'];
 if(!s||p.docked)return false;
 r.tick++;
 const brake=input.brake===true,t=axis(input.thrust),steer=axis(input.steer);
 const damping=brake?3.5:s.drag;
 const speed=clamp(approach(p.speed,brake?0:t*s.thrust/damping,damping,dt),-s.max*.55,s.max);
 const yawRate=approach(p.yawRate,brake?0:steer*s.yawDrive/s.yawDrag,s.yawDrag+(brake?2:0),dt);
 const turn=(p.yawRate+yawRate)*dt/2,dist=(p.speed+speed)*dt/2,mid=p.yaw+turn/2;
 const next={...p,x:p.x-dist*Math.sin(mid),z:p.z-dist*Math.cos(mid),yaw:normalize(p.yaw+turn),speed:Math.abs(speed)<1e-4?0:speed,yawRate:Math.abs(yawRate)<1e-4?0:yawRate};
 // Conservative envelope around midpoint translation and heading change.
 const padding=(Math.abs(dist)+Math.hypot(s.length,s.beam)/2*Math.abs(turn))/2;
 const blocked=obstruction(next,id,other,padding)||obstruction(p,id,other,padding);
 if(blocked){p.speed=0;p.yawRate=0;if(r.lastContact!==blocked){r.contacts++;event(r,'contact-rejected',blocked);}r.lastContact=blocked;return false;}
 next.distance=p.distance+Math.abs(dist);Object.assign(p,next);r.lastContact=null;return true;
}
export function exportRun(r){return {schema:'blueback-maritime-duo-1',trainingOnly:true,source:'fictional',tick:r.tick,contacts:r.contacts,completed:r.completed,ships:JSON.parse(JSON.stringify(r.ships)),events:r.events.slice()};}
