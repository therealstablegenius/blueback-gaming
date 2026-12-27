// Fictional tabletop motion model, not human swimming or fluid dynamics.
export const DT=1/60;
export const M=Object.freeze({lane:8,half:4,margin:1.4,maxX:2.6,drive:2.4,drag:2,scale:.8,arm1:.48,arm2:.46,leg1:.42,leg2:.43});
export function createRun(){return {x:-M.maxX,v:0,t:0,distance:0,dir:1,lengths:0,phase:'ready',drive:true,recorded:false,fault:null};}
export function start(s){if(s.phase!=='ready'&&s.phase!=='paused')return false;s.phase='travel';return true;}
export function pause(s){if(s.phase!=='travel')return false;s.phase='paused';return true;}
export function throttle(s,on){if(!['travel','paused','ready'].includes(s.phase)||typeof on!=='boolean')return false;s.drive=on;return true;}
export function turn(s){if(s.phase!=='turn'||s.lengths!==1)return false;s.dir=-1;s.phase='ready';return true;}
export function record(s){if(s.phase!=='review'||s.lengths!==2)return false;s.recorded=true;s.phase='complete';return true;}
export function step(s,dt=DT){
 if(s.phase!=='travel')return false;
 if(!Number.isFinite(dt)||dt<=0||dt>.1||![s.x,s.v,s.t,s.distance].every(Number.isFinite)||Math.abs(s.x)>M.maxX+1e-8||s.v<0||s.v>M.drive/M.drag+1e-8||![1,-1].includes(s.dir)){s.phase='fault';s.fault='invalid state or tick';return false;}
 const target=s.drive?M.drive/M.drag:0, e=Math.exp(-M.drag*dt);
 const v=target+(s.v-target)*e, dx=target*dt+(s.v-target)*(1-e)/M.drag;
 const remaining=Math.max(0,M.maxX-s.x*s.dir);
 const moved=Math.min(remaining,Math.max(0,dx));s.x+=s.dir*moved;s.distance+=moved;s.t+=dt;s.v=v;
 if(dx>=remaining){s.x=M.maxX*s.dir;s.v=0;s.lengths++;s.phase=s.lengths===1?'turn':'review';}
 return true;
}
// Local-space joint chains. Vary joint angles, never segment length.
export function limbPose(distance,side,leg=false){
 const phase=2*Math.PI*distance/1.0+(side===1?Math.PI:0);
 const a=leg?.15*Math.sin(phase):.65*Math.sin(phase), b=leg?.23+.14*Math.cos(phase):.45+.32*Math.cos(phase);
 const root=leg?[side*.17,.17,.55]:[side*.25,.24,-.3], l1=leg?M.leg1:M.arm1,l2=leg?M.leg2:M.arm2,sign=leg?1:-1;
 const joint=[root[0],root[1]+l1*Math.sin(a),root[2]+sign*l1*Math.cos(a)];
 const end=[joint[0],joint[1]+l2*Math.sin(a+b),joint[2]+sign*l2*Math.cos(a+b)];
 return {root,joint,end};
}
export const clearance=s=>M.half-M.margin-Math.abs(s.x);
export function report(s){return {trainingOnly:true,model:'fictional tabletop linear resistance',laneM:M.lane,centerTravelM:s.distance,modelSeconds:s.t,completedLengths:s.lengths,roundTrip:s.lengths===2,recorded:s.recorded,phase:s.phase,fault:s.fault};}
