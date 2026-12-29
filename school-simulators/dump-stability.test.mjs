import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {initial,evaluate,rotateBed,worldPoint,centroid,projectOnPlatform,supportMargin,relation,HINGE,HULL,CONTACTS,clock,advance,step,payloadGeometry,BED_FLOOR_Y} from './dump-stability/dump-stability-model.js';
const near=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const vec=(a,b,e)=>a.forEach((x,i)=>near(x,b[i],e));
test('flat centered geometry has projection directly below center',()=>{let a=evaluate(initial());near(a.center[0],0);vec(a.projection,[0,0,a.center[2]]);assert(a.margin>0);assert.equal(a.relation,'inside');});
test('existing articulated hinge transform matches Three axis rotation',()=>{for(const a of [0,.1,.35,.78])for(const p of [[0,.74,3.12],[.42,.50,3.05],[0,0,0]]){const q=new THREE.Vector3(...p).applyAxisAngle(new THREE.Vector3(1,0,0),-a).add(new THREE.Vector3(...HINGE));vec(rotateBed(p,a),q.toArray());}});
test('all six illustrative wheel centers lie in the contact hull or on edges',()=>{for(const p of CONTACTS)assert(supportMargin(p)>-1e-9);for(const p of HULL)near(supportMargin(p),0);});
test('weight average and empty payload have exact invariants',()=>{vec(centroid([{weight:1,point:[2,4,6]},{weight:3,point:[6,8,10]}]),[5,7,9]);let a=evaluate({...initial(),payload:0,offset:-1}),b=evaluate({...initial(),payload:0,offset:1});vec(a.center,b.center);});
test('raised body moves fictional mass center upward and rearward',()=>{const a=evaluate(initial()),b=evaluate({...initial(),bed:1});assert(b.center[1]>a.center[1]);assert(b.center[2]<a.center[2]);});
test('offset and slope sign reflect mirrored geometry',()=>{const a=evaluate({...initial(),bed:1,tilt:.7,offset:-.5}),b=evaluate({...initial(),bed:1,tilt:-.7,offset:.5});near(a.center[0],-b.center[0]);near(a.projection[0],-b.projection[0]);near(a.margin,b.margin);assert.equal(a.relation,b.relation);});
test('gravity line is vertical in world and projection intersects rolled plane',()=>{for(let j=0;j<=100;j++){const e=evaluate({bed:j/100,tilt:2*j/100-1,offset:Math.sin(j),payload:.6});near(e.worldCenter[0],e.worldProjection[0]);near(e.worldCenter[2],e.worldProjection[2]);assert(e.worldCenter[1]>=e.worldProjection[1]);const n=worldPoint([0,1,0],e.roll);near(n.reduce((sum,x,i)=>sum+x*e.worldProjection[i],0),0);}});
test('analytic downhill sign and geometric boundary at hull corner',()=>{assert(projectOnPlatform([0,2,2],.2)[0]<0);near(supportMargin(HULL[0]),0);assert.equal(relation(0),'boundary');assert.equal(relation(-1e-6),'outside');assert.equal(relation(1e-6),'inside');});
test('exaggerated fictional bench case produces outside geometry not dynamic rollover',()=>{let e=evaluate({...initial(),bed:1,tilt:1,offset:-1});assert.equal(e.relation,'outside');assert(e.margin<0);});
test('non-finite state, invalid projection and mass fail closed',()=>{for(const s of [null,{...initial(),tilt:NaN},{...initial(),payload:Infinity},{}])assert.throws(()=>evaluate(s));assert.throws(()=>projectOnPlatform([0,1,0],Math.PI/2));assert.throws(()=>projectOnPlatform([0,-1,0],.3));assert.throws(()=>centroid([{weight:0,point:[0,0,0]}]));assert.throws(()=>centroid([{weight:-1,point:[0,0,0]}]));});
test('finite controls clamp and mixed states remain bounded and finite',()=>{for(let i=0;i<1000;i++){const e=evaluate({bed:3*Math.sin(i),tilt:5*Math.cos(i),offset:-3*Math.sin(i),payload:Math.sin(i*.3)*2});assert(e.center.every(Number.isFinite)&&e.projection.every(Number.isFinite)&&Number.isFinite(e.margin));assert(e.controls.bed>=0&&e.controls.bed<=1&&Math.abs(e.controls.tilt)<=1);}});
test('fixed step clock produces identical states at 30/60/120 display Hz',()=>{const target={bed:1,tilt:-1,offset:1,payload:.4};const run=hz=>{let v=initial();const c=clock();for(let i=0;i<2*hz;i++)c.step(1/hz,()=>v=step(v,target));return v;};assert.deepEqual(run(30),run(60));assert.deepEqual(run(60),run(120));assert.deepEqual(advance(initial(),target,120),run(60));});
test('state settles at exact targets and does not accumulate mutation',()=>{const a=initial(),b={bed:1,tilt:-1,offset:1,payload:.2};assert.deepEqual(advance(a,b,500),b);assert.deepEqual(a,initial());assert.throws(()=>advance(a,b,36001));});
test('long stalls bounded, invalid elapsed ignored',()=>{let n=0,c=clock();assert.equal(c.step(20,()=>n++),6);assert.equal(n,6);assert.equal(c.step(NaN,()=>n++),0);c.step(.008,()=>n++);c.reset();assert.equal(c.step(.01,()=>n++),0);});

// Original buildDumpRig box/floor extents are independent reference inputs, not actual vehicle dimensions.
test('partial cargo stays seated on the original floor across all 101 control levels',()=>{
 const floor=.12+.23/2;near(BED_FLOOR_Y,floor);let last=-Infinity;
 for(let i=0;i<=100;i++){const g=payloadGeometry(i/100);near(g.translateY+(.50-.68/2)*g.scaleY,floor);near(g.centerY,g.translateY+.50*g.scaleY);near(g.topY,g.translateY+(.50+.68/2)*g.scaleY);assert(g.centerY>floor);assert(g.topY>g.centerY);assert(g.centerY>=last-1e-12);last=g.centerY;}
 near(payloadGeometry(.25).topY,.405);near(payloadGeometry(.25).centerY,.32);
 for(const p of [-.01,1.01,NaN,Infinity])assert.throws(()=>payloadGeometry(p));
});
test('cargo center and bottom match independent nested transforms over 10201 poses',()=>{
 for(let i=0;i<=100;i++)for(let j=0;j<=100;j++){
 const e=evaluate({bed:j/100,tilt:2*j/100-1,offset:Math.sin(j),payload:i/100});
 const yScale=Math.max(.02,i/100),yShift=.235-(.50-.34)*yScale;
 const toWorld=y=>{const x=.5*Math.sin(j),by=y*yScale+yShift,z=3.05,c=Math.cos(.78*j/100),s=Math.sin(.78*j/100);
 const yy=1.22+by*c+z*s,zz=-3.4-by*s+z*c,r=.70*(2*j/100-1);
 return [x*Math.cos(r)-yy*Math.sin(r),x*Math.sin(r)+yy*Math.cos(r),zz];};
 vec(e.worldCargoCenter,toWorld(.50));vec(e.worldCargoBottom,toWorld(.50-.34));
 const chassis=[0,1.15,2.7],body=rotateBed([0,.74,3.12],e.angle),w=4.5*i/100;
 vec(e.center,chassis.map((x,k)=>(4*x+1.3*body[k]+w*e.cargoCenter[k])/(5.3+w)));
 }
});
test('zero cargo has no center-of-gravity influence even at minimum visual scale',()=>{
 const a=evaluate({...initial(),payload:0,offset:-1}),b=evaluate({...initial(),payload:0,offset:1});vec(a.center,b.center);assert(a.worldCargoCenter[0]!==b.worldCargoCenter[0]);
});
