import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleGeometric,sampleGeopotential,geometricToGeopotential,geopotentialToGeometric,CONSTANTS,LAYERS,MAX_GEOPOTENTIAL_M} from '../standard-atmosphere.mjs';
import {pdasRatios} from '../vendor/pdas-reference.mjs';
import {AtmosphereAeroSolver} from '../../../axiom0-casino/floor/aerospace-core.js';
const relative=(actual,expected)=>Math.abs(actual-expected)/expected;
// NASA/TM-2005-213659 table A1 (rounded pressures) and USSA 1976 constants.
const ref=[[0,288.15,101325],[11000,216.65,22632.06],[20000,216.65,5474.89],[32000,228.65,868.02],[47000,270.65,110.91],[51000,270.65,66.94],[71000,214.65,3.96]];
for(const [h,t,p] of ref)test(`NASA geopotential boundary ${h} m`,()=>{
 const [T,P,rho,a]=sampleGeopotential(h);assert.ok(Math.abs(T-t)<1e-9);assert.ok(relative(P,p)<.0015,`${P} vs ${p}`);assert.ok(rho>0&&a>0);
});
// Values independently published by PDAS in Table 1: geometric altitude.
const geometric=[[0,288.15,101325,1.225,340.3],[10000,223.3,26500,.4135,299.5],[20000,216.65,5529,.08891,295.1],[32000,228.5,889,.01355,303],[40000,250.4,287.1,.003995,317.2],[48000,270.65,102.3,.001317,329.8],[60000,247,21.96,.0003096,315.1],[72000,214.3,3.835,.00006236,293.4],[80000,198.6,1.052,.00001845,282.5]];
for(const [h,...r] of geometric)test(`independent PDAS geometric table at ${h} m`,()=>{const out=sampleGeometric(h);out.forEach((v,i)=>assert.ok(relative(v,r[i])<.003,`${h} field ${i}: ${v} vs ${r[i]}`));});
test('continuity at all six internal boundaries and changing upper-layer gradients',()=>{for(const {h} of LAYERS.slice(1)){const a=sampleGeopotential(h-.001),b=sampleGeopotential(h+.001);for(let i=0;i<4;i++)assert.ok(relative(a[i],b[i])<1e-6);}
 assert.ok(sampleGeopotential(47000)[0]-sampleGeopotential(32000)[0]>41.99);assert.equal(sampleGeopotential(47000)[0],sampleGeopotential(51000)[0]);assert.ok(sampleGeopotential(71000)[0]<sampleGeopotential(51000)[0]);});
test('8001 geometric samples: ordering, positivity, monotonic static pressure/density and PDAS comparison',()=>{
 let prev=[Infinity,Infinity,Infinity,Infinity];let worst=0;
 for(let z=0;z<=80000;z+=10){const a=sampleGeometric(z),[s,d,t]=pdasRatios(z/1000);a.forEach(x=>assert.ok(Number.isFinite(x)&&x>0));assert.ok(a[1]<=prev[1]&&a[2]<=prev[2]);assert.ok(Math.abs(geopotentialToGeometric(geometricToGeopotential(z))-z)<1e-9);const oracle=[t*288.15,d*101325,s*1.225];for(let i=0;i<3;i++)worst=Math.max(worst,relative(a[i],oracle[i]));prev=a;}
 assert.ok(worst<.001,`PDAS max relative delta ${worst}`);
});
test('explicit domain, output buffer and reproducibility',()=>{const out=new Float64Array(6).fill(99);assert.equal(sampleGeometric(40000,out),out);assert.deepEqual([...out.slice(0,4)],[...sampleGeometric(40000)]);assert.equal(out[4],99);assert.equal(out[5],99);assert.equal(geometricToGeopotential(80000),MAX_GEOPOTENTIAL_M);assert.ok(Math.abs(geopotentialToGeometric(MAX_GEOPOTENTIAL_M)-80000)<1e-9);
 for(const n of [-1,80001,NaN,Infinity,undefined,'1000'])assert.throws(()=>sampleGeometric(n),RangeError);assert.throws(()=>sampleGeopotential(MAX_GEOPOTENTIAL_M+1),RangeError);assert.throws(()=>sampleGeometric(0,[]),TypeError);assert.throws(()=>sampleGeometric(0,new Float64Array(3)),TypeError);
});
test('same tuple order, scoped measured legacy omissions, no mutation of existing solver',()=>{const legacy=new AtmosphereAeroSolver();assert.ok(relative(legacy.sampleAtmosphere(0)[0],sampleGeometric(0)[0])<1e-10);const a=[...legacy.sampleAtmosphere(47000)],b=[...legacy.sampleAtmosphere(80000)];assert.deepEqual(a,b);assert.ok(Math.abs(sampleGeopotential(47000)[0]-a[0])>=26.99);assert.ok(sampleGeometric(80000)[1]<2&&b[1]>90);assert.deepEqual([...legacy.sampleAtmosphere(47000)],a);});
