// Original fictional classroom model; normalized charge, not actual vehicle pressure.
// Time: fixed 1/60 s; positions used only by the display; no real operating limits.
export const DT=1/60;
const clip=n=>Math.max(0,Math.min(1,n));
export function initial(){return {tick:0,charge:[.85,.85],travel:[0,0],spring:0.15,pedal:0,supply:false,fault:-1,loss:[0,0],source:[0,0],used:[0,0]};}
export function tick(s,cmd={}){
 const pedal=Number.isFinite(cmd.pedal)?clip(cmd.pedal):s.pedal;
 const supply=typeof cmd.supply==='boolean'?cmd.supply:s.supply;
 const fault=[-1,0,1].includes(cmd.fault)?cmd.fault:s.fault;
 const charge=[],travel=[],loss=[],source=[],used=[];
 for(let i=0;i<2;i++){
  // Bounded linear relaxation; increasing chamber volume consumes reserve once.
  const available=s.charge[i], addition=supply?Math.min(1-available,.22*DT):0;
  const leakage=fault===i?Math.min(available+addition,.12*DT):0;
  const remaining=available+addition-leakage;
  const goal=pedal*remaining;
  const movement=(goal-s.travel[i])*Math.min(1,8*DT);
  const consumption=Math.min(remaining,Math.max(0,movement)*.075);
  charge[i]=clip(remaining-consumption);
  travel[i]=clip(s.travel[i]+movement);
  source[i]=s.source[i]+addition;loss[i]=s.loss[i]+leakage;used[i]=s.used[i]+consumption;
 }
 return {tick:s.tick+1,charge,travel,spring:1-charge[1],pedal,supply,fault,loss,source,used};
}
export function advance(s,n,cmd){if(!Number.isSafeInteger(n)||n<0||n>36000)throw RangeError('bounded tick count');for(let i=0;i<n;i++)s=tick(s,cmd);return s;}
// Bounded accumulator. Excess wall time is discarded after tab/background stalls.
export function clock(){let remainder=0;return {step(seconds,fn){
 if(!Number.isFinite(seconds)||seconds<=0)return 0;
 remainder+=Math.min(seconds,.1);let n=0;
 while(remainder+1e-12>=DT&&n<6){remainder-=DT;n++;fn();}
 if(remainder<0)remainder=0;return n;
 },reset(){remainder=0;}};}
export function balance(s,i){return .85+s.source[i]-s.loss[i]-s.used[i]-s.charge[i];}

// Authored schematic local x/y units, not vehicle dimensions. Fixed rod and two
// rigid pinned bars; display only, no force/load or pneumatic feedback.
export const ACTUATOR=Object.freeze({
 housingCenter:-.45,housingLength:.55,flangeCenter:-.19,flangeLength:.08,
 rodLength:.90,rodTip0:.40,stroke:.24,pivotX:.54,pivotY:-.20,
 rockerLength:.20,couplerLength:.18
});
export function actuatorPose(travel,out={}){
 if(!Number.isFinite(travel)||travel<0||travel>1)throw RangeError('normalized actuator travel');
 const a=ACTUATOR,x=a.rodTip0+a.stroke*travel;
 const dx=x-a.pivotX,dy=-a.pivotY,d=Math.hypot(dx,dy);
 // Intersection of the pivot circle and slider-pin circle, same assembly
 // branch throughout the closed stroke. Never stretch either rigid bar.
 const q=(a.rockerLength**2-a.couplerLength**2+d*d)/(2*d);
 const h2=a.rockerLength**2-q*q;
 if(!(d>Math.abs(a.rockerLength-a.couplerLength)&&d<a.rockerLength+a.couplerLength&&h2>0))throw RangeError('unreachable schematic linkage');
 const h=Math.sqrt(h2),ux=dx/d,uy=dy/d;
 out.tipX=x;out.rearX=x-a.rodLength;out.rodX=x-a.rodLength/2;
 out.pivotX=a.pivotX;out.pivotY=a.pivotY;
 out.pinX=a.pivotX+q*ux+h*uy;out.pinY=a.pivotY+q*uy-h*ux;
 out.rockerAngle=Math.atan2(out.pinY-a.pivotY,out.pinX-a.pivotX);
 return out;
}

// Schematic static feed geometry, authored local scene units only.
// Each endpoint is physically seated in the original reservoir port/housing;
// this is visual continuity, not pneumatic routing or equipment engineering.
export const FEED=Object.freeze({
 radius:.044, collarRadius:.075, collarLength:.10,
 collarX:-.755, collarY:1.15, collarZ:.53,
 housingY:1.22, housingZ:.68
});
export function feedPath(x){
 if(!Number.isFinite(x))throw RangeError('finite circuit position');
 return [[x-.63,1.93,-.75],[x-.63,2.23,-.75],[x-1.12,2.15,-.4],
 [x-1.12,1.15,.2],[x-.9,FEED.collarY,FEED.collarZ],
 [x+ACTUATOR.housingCenter-ACTUATOR.housingLength/2+.020,FEED.collarY,FEED.collarZ]];
}
export function feedGeometry(THREE,x){
 const hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(feedPath(x).map(p=>new THREE.Vector3(...p))),48,FEED.radius,10,false);
 const collar=new THREE.CylinderGeometry(FEED.collarRadius,FEED.collarRadius,FEED.collarLength,32);
 return {hose,collar,collarPosition:[x+FEED.collarX,FEED.collarY,FEED.collarZ]};
}
// QA only: use actual transformed mesh vertices, not route constants, to
// witness seating in the closed original housing and the new connector.
export function feedWitness(THREE,hose,collar,housing){
 const v=new THREE.Vector3(),tmp=new THREE.Vector3();
 hose.updateWorldMatrix(true,false);collar.updateWorldMatrix(true,false);housing.updateWorldMatrix(true,false);
 function insideCylinder(mesh,point){
  tmp.copy(point);mesh.worldToLocal(tmp);
  const {height,radiusTop,radiusBottom}=mesh.geometry.parameters,r=Math.min(radiusTop,radiusBottom);
  return Math.abs(tmp.y)<=height/2+1e-7&&Math.hypot(tmp.x,tmp.z)<=r+1e-7;
 }
 function countInside(source,target,start=0){
  const pos=source.geometry.attributes.position;
  let inside=0;
  for(let i=start;i<pos.count;i++){v.fromBufferAttribute(pos,i);source.localToWorld(v);if(insideCylinder(target,v))inside++;}
  return inside;
 }
 const count=hose.geometry.attributes.position.count,ring=hose.geometry.parameters.radialSegments+1;
 return {vertices:count,terminalVertices:ring,terminalInHousing:countInside(hose,housing,count-ring),
  hoseInHousing:countInside(hose,housing),hoseInCollar:countInside(hose,collar),
  collarInHousing:countInside(collar,housing)};
}
