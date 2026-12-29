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

// Gate opening is the inside face of the two 0.36 m wide rendered posts at ±6 m.
// Infinite plane outside that opening is an exercise scoring boundary, not a physical wall.
export const GATE_POST_X=6, GATE_POST_WIDTH=.36, GATE_HALF_OPENING=GATE_POST_X-GATE_POST_WIDTH/2;
function bounds(p){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),l=p.halfWidth;
 return {minX:p.x-Math.abs(c)*l+Math.min(-p.back*s,p.front*s),
 maxX:p.x+Math.abs(c)*l+Math.max(-p.back*s,p.front*s),
 minZ:p.z-Math.abs(s)*l+Math.min(-p.back*c,p.front*c),
 maxZ:p.z+Math.abs(s)*l+Math.max(-p.back*c,p.front*c)};
}
export function gateSection(p,z){
 const {minZ,maxZ}=bounds(p);
 if(z<minZ||z>maxZ)return null;
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),w=p.halfWidth;
 const corners=[[-w,-p.back],[-w,p.front],[w,p.front],[w,-p.back]].map(([x,l])=>[p.x+c*x+s*l,p.z-s*x+c*l]);
 let lo=Infinity,hi=-Infinity;
 const add=x=>{lo=Math.min(lo,x);hi=Math.max(hi,x);};
 for(let i=0;i<4;i++){
  const [x0,z0]=corners[i],[x1,z1]=corners[(i+1)%4];
  if(z0===z)add(x0);
  if((z0<z&&z1>z)||(z0>z&&z1<z))add(x0+(x1-x0)*(z-z0)/(z1-z0));
 }
 return lo<=hi?{minX:lo,maxX:hi}:null;
}
// Conservative screen of the existing linearly interpolated footprint + shortest yaw arc.
// Enclosing X projection is intentionally conservative near the opening: uncertainty holds.
export function sweepGateFootprint(a,b,z,half=GATE_HALF_OPENING,{maxDepth=12,maxVisits=127}={}){
 const hold=(reason,visits=0,interval=[0,1],pose=null,section=null)=>({state:'GATE_UNRESOLVED',reason,visits,interval,pose,section});
 const valid=p=>p&&[p.x,p.z,p.yaw,p.front,p.back,p.halfWidth].every(finite)&&p.front>=0&&p.back>=0&&p.halfWidth>0;
 if(!valid(a)||!valid(b)||!finite(z)||!finite(half)||half<=0||!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>12||!Number.isInteger(maxVisits)||maxVisits<1||maxVisits>127)return hold('invalid gate geometry or budget');
 if(['front','back','halfWidth'].some(k=>a[k]!==b[k]))return hold('changing dimensions');
 const dx=b.x-a.x,dz=b.z-a.z,dyaw=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
 const motion=Math.hypot(dx,dz)+Math.hypot(a.halfWidth,Math.max(a.front,a.back))*Math.abs(dyaw);
 if(!finite(motion)||Math.abs(Math.abs(dyaw)-Math.PI)<EPS)return hold('ambiguous rotation or motion');
 const at=t=>({...a,x:a.x+t*dx,z:a.z+t*dz,yaw:a.yaw+t*dyaw});
 const outside=(p,t,visits)=>{
  const section=gateSection(p,z);
  if(section&&(section.minX<=-half+EPS||section.maxX>=half-EPS))return {state:'GATE_MISS',sample:t,pose:p,section,visits};
  return null;
 };
 const endpoint=outside(a,0,0)||outside(b,1,0); if(endpoint)return endpoint;
 let visits=0;
 function visit(lo,hi,depth){
  if(visits>=maxVisits)return hold('visit budget',visits,[lo,hi]);
  visits++;
  const mid=(lo+hi)/2,p=at(mid),v=bounds(p),d=motion*(hi-lo)/2+EPS;
  if(!Object.values(v).every(finite))return hold('invalid projection',visits,[lo,hi]);
  // Every transformed rectangle point moves at most d on this interval.
  if(v.maxZ+d<z||v.minZ-d>z)return {state:'CLEAR',visits};
  if(v.minX-d>-half&&v.maxX+d<half)return {state:'CLEAR',visits};
  const miss=outside(p,mid,visits);if(miss)return miss;
  if(depth>=maxDepth)return hold('depth budget',visits,[lo,hi],p,gateSection(p,z));
  const left=visit(lo,mid,depth+1);if(left.state!=='CLEAR')return left;
  return visit(mid,hi,depth+1);
 }
 return visit(0,1,0);
}
