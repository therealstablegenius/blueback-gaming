import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createOrbit,toSceneUnits,SYNTHETIC_PARAMS,SAMPLE_TIERS,MAX_CYCLES} from './orbit.mjs';
import {kepler3,radius} from './vendor/astronomia-kepler.mjs';
const norm=v=>Math.hypot(...v), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const diff=(a,b)=>a.map((v,i)=>v-b[i]), TAU=2*Math.PI;
const rel=(actual,expected,tol)=>assert.ok(Math.abs(actual-expected)<=tol*Math.abs(expected),`${actual} != ${expected}`);
test('pinned solver residual, all eccentricities and signed phases',()=>{
 let max=0,count=0;
 for(const e of [0,.01,.1,.38,.7,.9,.95])for(let k=-256;k<=256;k++){
  const m=k*Math.PI/256, E=kepler3(e,m);
  const err=Math.abs(Math.atan2(Math.sin(E-e*Math.sin(E)-m),Math.cos(E-e*Math.sin(E)-m)));
  max=Math.max(max,err);count++;
  assert.ok(err<3e-15);
 }
 console.log(JSON.stringify({solverCases:count,maxResidualRadians:max}));
});
test('circular vs eccentric synthetic apses, speed, and reference radius',()=>{
 const o=createOrbit(SYNTHETIC_PARAMS),c=createOrbit({...SYNTHETIC_PARAMS,eccentricity:0});
 const first=o.stateAtSeconds(0),last=o.stateAtSeconds(o.periodSeconds/2);
 rel(norm(first.positionMeters),6.2e8,1e-14);
 rel(norm(last.positionMeters),1.38e9,1e-14);
 rel(norm(first.velocityMetersPerSecond)/norm(last.velocityMetersPerSecond),1.38/.62,1e-14);
 assert.ok(Math.abs(dot(first.positionMeters,first.velocityMetersPerSecond))/(norm(first.positionMeters)*norm(first.velocityMetersPerSecond))<1e-14);
 rel(c.stateAtSeconds(0).radiusMeters,1e9,1e-14);
 rel(c.stateAtSeconds(c.periodSeconds/2).radiusMeters,1e9,1e-14);
 rel(first.radiusMeters,radius(first.eccentricAnomalyRad,.38,1e9),1e-14);
 console.log(JSON.stringify({circleRadiusMeters:1e9,ellipsePeriapsisMeters:o.periapsisMeters,ellipseApoapsisMeters:o.apoapsisMeters,
  periodSeconds:o.periodSeconds,periapsisSpeed:norm(first.velocityMetersPerSecond),apoapsisSpeed:norm(last.velocityMetersPerSecond)}));
});
test('conserved specific energy and angular momentum over 1500 states',()=>{
 let maxE=0,maxH=0,count=0;
 for(const e of [0,.1,.38,.7,.95])for(const i of [0,.29,Math.PI]){
  const o=createOrbit({...SYNTHETIC_PARAMS,eccentricity:e,inclinationRad:i});
  const E0=-o.muMeters3PerSecond2/(2*o.semimajorMeters), H0=Math.sqrt(o.muMeters3PerSecond2*o.semimajorMeters*(1-e*e));
  for(let k=0;k<100;k++){
   const {positionMeters:p,velocityMetersPerSecond:v,radiusMeters:r}=o.stateAtSeconds(o.periodSeconds*k/100);
   rel(norm(p),r,2e-13);
   const er=Math.abs((dot(v,v)/2-o.muMeters3PerSecond2/norm(p))/E0-1);
   const hr=Math.abs(norm(cross(p,v))/H0-1);
   maxE=Math.max(maxE,er);maxH=Math.max(maxH,hr);count++;
   assert.ok(er<1e-12 && hr<1e-12);
  }
 }
 console.log(JSON.stringify({conservationCases:count,maxRelativeEnergyError:maxE,maxRelativeMomentumError:maxH}));
});
test('independent RK4 two-body integration agrees at quarter-orbit checkpoints',()=>{
 const orbit=createOrbit(SYNTHETIC_PARAMS), initial=orbit.stateAtSeconds(0), N=16000, h=orbit.periodSeconds/N;
 const mu=orbit.muMeters3PerSecond2;
 let y=[...initial.positionMeters,...initial.velocityMetersPerSecond], max=0;
 const deriv=x=>{const r=norm(x.slice(0,3));return [...x.slice(3),...x.slice(0,3).map(v=>-mu*v/r**3)]};
 const add=(a,b,f)=>a.map((v,i)=>v+f*b[i]);
 for(let k=1;k<=N;k++){
  const a=deriv(y),b=deriv(add(y,a,h/2)),c=deriv(add(y,b,h/2)),d=deriv(add(y,c,h));
  y=y.map((v,i)=>v+h*(a[i]+2*b[i]+2*c[i]+d[i])/6);
  if(k%(N/4)===0){
   const expected=orbit.stateAtSeconds(k*h),d=norm(diff(y.slice(0,3),expected.positionMeters));
   max=Math.max(max,d);assert.ok(d<10,`position error ${d} m`);
  }
 }
 console.log(JSON.stringify({rk4Steps:N,checkpoints:4,maxPositionDifferenceMeters:max}));
});
test('deterministic signed time, bounded large cycle count and period closure',()=>{
 const o=createOrbit(SYNTHETIC_PARAMS);
 const s=o.stateAtSeconds(o.periodSeconds*.25);
 assert.deepEqual(s,o.stateAtSeconds(o.periodSeconds*.25));
 for(const t of [-.75,1.25,1000.25]){
  assert.ok(norm(diff(o.stateAtSeconds(t*o.periodSeconds).positionMeters,s.positionMeters))<.001);
 }
 assert.throws(()=>o.stateAtSeconds((MAX_CYCLES+1)*o.periodSeconds),RangeError);
});
test('tier budgets, closed trajectory and right-handed meter mapping',()=>{
 const o=createOrbit(SYNTHETIC_PARAMS);
 for(const [tier,count] of Object.entries(SAMPLE_TIERS)){
  const line=o.sampleOrbit(count);
  assert.equal(line.length,count+1,tier);
  assert.deepEqual(line[0],line.at(-1));
  assert.ok(line.every(p=>norm(p)>=o.periapsisMeters-1e-5&&norm(p)<=o.apoapsisMeters+1e-5));
 }
 assert.deepEqual(toSceneUnits([100,200,300],100),[1,3,-2]);
 assert.equal(norm(diff(cross(toSceneUnits([1,0,0],1),toSceneUnits([0,1,0],1)),toSceneUnits([0,0,1],1))),0);
});
test('invalid data fails before propagation or allocation',()=>{
 const o=createOrbit(SYNTHETIC_PARAMS);
 for(const v of [NaN,Infinity,-Infinity,undefined,'0'])assert.throws(()=>o.stateAtSeconds(v),RangeError);
 for(const p of [{eccentricity:1},{eccentricity:-.1},{semimajorMeters:0},{muMeters3PerSecond2:0},{inclinationRad:4},{ascendingNodeRad:99},{eccentricity:'0'}])
  assert.throws(()=>createOrbit({...SYNTHETIC_PARAMS,...p}),RangeError);
 for(const n of [0,513,16.1,NaN])assert.throws(()=>o.sampleOrbit(n),RangeError);
 assert.throws(()=>toSceneUnits([1,2,Infinity],1),TypeError);
 assert.throws(()=>toSceneUnits([1,2,3],0),RangeError);
});
