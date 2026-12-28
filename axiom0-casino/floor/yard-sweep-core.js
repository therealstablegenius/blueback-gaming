// Conservative continuous screen of INTERPOLATED classroom footprints only.
// This is not a dynamics solver or exact time of impact.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=Number.isFinite;
const EPS=1e-9;
export function clearanceToCircle(p,c){
 if(![p.x,p.z,p.yaw,p.front,p.back,p.halfWidth,c.x,c.z,c.r].every(finite) ||
    p.front<0||p.back<0||p.halfWidth<=0||c.r<=0)throw new RangeError('Invalid footprint');
 const dx=c.x-p.x,dz=c.z-p.z,s=Math.sin(p.yaw),co=Math.cos(p.yaw);
 const x=co*dx-s*dz,z=s*dx+co*dz;
 const qx=clamp(x,-p.halfWidth,p.halfWidth),qz=clamp(z,-p.back,p.front);
 const margin=Math.hypot(x-qx,z-qz)-c.r;
 return {margin,contact:margin<=1e-9,closestX:p.x+co*qx+s*qz,closestZ:p.z-s*qx+co*qz};
}

export function sweepFootprint(a,b,c,{maxDepth=12,maxVisits=127}={}){
 const fail=(reason,visits=0,interval=[0,1],pose=null,margin=null)=>({state:'POTENTIAL',reason,visits,interval,pose,margin});
 if(!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>12||!Number.isInteger(maxVisits)||maxVisits<1||maxVisits>127)return fail('invalid budget');
 let m0,m1;
 try{m0=clearanceToCircle(a,c);m1=clearanceToCircle(b,c);}catch{return fail('invalid footprint');}
 if(['front','back','halfWidth'].some(k=>a[k]!==b[k]))return fail('changing dimensions');
 const dyaw=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
 const dx=b.x-a.x,dz=b.z-a.z,radius=Math.hypot(a.halfWidth,Math.max(a.front,a.back));
 const motion=Math.hypot(dx,dz)+radius*Math.abs(dyaw);
 if(!finite(motion)||Math.abs(Math.abs(dyaw)-Math.PI)<EPS)return fail('ambiguous rotation or motion');
 const at=t=>({...a,x:a.x+t*dx,z:a.z+t*dz,yaw:a.yaw+t*dyaw});
 const hit=(t,pose,margin,visits)=>({state:'CONTACT',sample:t,pose,margin,visits});
 if(m0.contact)return hit(0,at(0),m0.margin,0);
 if(m1.contact)return hit(1,at(1),m1.margin,0);
 let visits=0;
 function visit(lo,hi,depth){
  if(visits>=maxVisits)return fail('visit budget',visits,[lo,hi]);
  visits++;
  const mid=(lo+hi)/2,pose=at(mid),m=clearanceToCircle(pose,c);
  if(m.contact)return hit(mid,pose,m.margin,visits);
  // Distance to a closed rectangle is 1-Lipschitz in its Hausdorff motion.
  // Every point lies within radius of pivot. Rotation arc bounds chord motion.
  if(m.margin-motion*(hi-lo)/2>EPS)return {state:'CLEAR',visits};
  if(depth>=maxDepth)return fail('depth budget',visits,[lo,hi],pose,m.margin);
  const left=visit(lo,mid,depth+1);
  if(left.state!=='CLEAR')return left;
  return visit(mid,hi,depth+1);
 }
 return visit(0,1,0);
}
