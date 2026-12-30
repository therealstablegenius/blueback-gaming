// Stationary illustrative rig only: no real vehicle limits, roll dynamics or suitability assessment.
// All positions in existing mesh model units, masses dimensionless relative weights.
export const DT=1/60;
export const HINGE=Object.freeze([0,1.22,-3.4]);
export const CONTACTS=Object.freeze([[-.98,0,-1.87],[.98,0,-1.87],[-.98,0,-.8],[.98,0,-.8],[-1.05,0,6.98],[1.05,0,6.98]].map(Object.freeze));
export const HULL=Object.freeze([CONTACTS[0],CONTACTS[1],CONTACTS[5],CONTACTS[4]]);
export const EPS=1e-9;
// Original cargo box and floor extents from buildDumpRig, in bed-local mesh units.
export const BED_FLOOR_Y=.12+.23/2;
const CARGO_Y=.50,CARGO_HALF_HEIGHT=.68/2,CARGO_Z=3.05;
// Original unit-height inner cylinder must terminate at the bed anchor even
// when the fully lowered anchor is shorter than the nominal rod start.
export function seatShortHoist(rig){
 const {ramOuter,ramInner}=rig.userData,L=ramOuter.scale.y;
 if(L>=.68)return; // Original extended geometry remains byte-for-byte unchanged.
 const start=Math.min(.6,Math.max(0,L-.08));
 ramInner.position.y=(start+L)/2;
 ramInner.scale.y=L-start;
}
export function payloadGeometry(payload){
 if(!Number.isFinite(payload)||payload<0||payload>1)throw new RangeError('Relative payload must be in [0,1]');
 const scaleY=Math.max(.02,payload), translateY=BED_FLOOR_Y-(CARGO_Y-CARGO_HALF_HEIGHT)*scaleY;
 return {scaleY,translateY,bottomY:BED_FLOOR_Y,centerY:translateY+CARGO_Y*scaleY,topY:translateY+(CARGO_Y+CARGO_HALF_HEIGHT)*scaleY};
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function bounded(p){if(!p||!Object.keys(initial()).every(k=>Number.isFinite(p[k])))throw new RangeError('Finite illustrative controls required');return {bed:clamp(p.bed,0,1),tilt:clamp(p.tilt,-1,1),offset:clamp(p.offset,-1,1),payload:clamp(p.payload,0,1)};}
export function initial(){return {bed:0,tilt:0,offset:0,payload:1};}
export function rotateBed(v,a){const c=Math.cos(a),s=Math.sin(a);return [v[0]+HINGE[0],c*v[1]+s*v[2]+HINGE[1],-s*v[1]+c*v[2]+HINGE[2]];}
export function worldPoint(v,r){const c=Math.cos(r),s=Math.sin(r);return [c*v[0]-s*v[1],s*v[0]+c*v[1],v[2]];}
export function centroid(components){
 if(!Array.isArray(components)||!components.length)throw new RangeError('No components');
 let mass=0,c=[0,0,0];for(const {weight,point} of components){if(!Number.isFinite(weight)||weight<0||!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))throw new RangeError('Invalid component');mass+=weight;for(let i=0;i<3;i++)c[i]+=weight*point[i];}
 const result=c.map(x=>x/mass);if(!Number.isFinite(mass)||mass<=0||!result.every(Number.isFinite))throw new RangeError('Invalid total');return result;
}
export function projectOnPlatform(c,r){if(!Array.isArray(c)||c.length!==3||!c.every(Number.isFinite)||!Number.isFinite(r)||c[1]<0||Math.cos(r)<=EPS)throw new RangeError('Invalid projection');const p=[c[0]-Math.tan(r)*c[1],0,c[2]];if(!p.every(Number.isFinite))throw new RangeError('Invalid projection result');return p;}
export function supportMargin(p){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw new RangeError('Invalid point');return Math.min(...HULL.map((a,i)=>{const b=HULL[(i+1)%4],dx=b[0]-a[0],dz=b[2]-a[2];return (dx*(p[2]-a[2])-dz*(p[0]-a[0]))/Math.hypot(dx,dz);}));}
export function relation(m){if(!Number.isFinite(m))throw new RangeError('Invalid margin');return m>EPS?'inside':m< -EPS?'outside':'boundary';}
export function evaluate(input){
 const v=bounded(input),a=.78*v.bed,r=.70*v.tilt,x=.50*v.offset;
 const payloadShape=payloadGeometry(v.payload),cargoCenter=rotateBed([x,payloadShape.centerY,CARGO_Z],a),cargoBottom=rotateBed([x,payloadShape.bottomY,CARGO_Z],a);
 const components=[{weight:4,point:[0,1.15,2.7]},{weight:1.3,point:rotateBed([0,.74,3.12],a)},{weight:4.5*v.payload,point:cargoCenter}];
 const center=centroid(components),projection=projectOnPlatform(center,r),margin=supportMargin(projection);
 return {controls:v,angle:a,roll:r,loadX:x,payloadShape,cargoCenter,worldCargoCenter:worldPoint(cargoCenter,r),worldCargoBottom:worldPoint(cargoBottom,r),center,projection,worldCenter:worldPoint(center,r),worldProjection:worldPoint(projection,r),margin,relation:relation(margin)};
}
const rates={bed:.55,tilt:.8,offset:1.2,payload:1.1};
export function step(state,target){const s=bounded(state),t=bounded(target);for(const k of Object.keys(s)){const d=t[k]-s[k],n=rates[k]*DT;s[k]=Math.abs(d)<=n?t[k]:s[k]+Math.sign(d)*n;}return s;}
export function advance(state,target,n){if(!Number.isSafeInteger(n)||n<0||n>36000)throw new RangeError('Bounded steps only');for(let i=0;i<n;i++)state=step(state,target);return state;}
export function clock(){let remainder=0;return {step(seconds,fn){if(!Number.isFinite(seconds)||seconds<=0)return 0;remainder+=Math.min(seconds,.1);let n=0;while(remainder+1e-12>=DT&&n<6){remainder-=DT;n++;fn();}if(remainder<0)remainder=0;return n;},reset(){remainder=0;}};}
