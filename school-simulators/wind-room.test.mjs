import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./wind-turbine/wind-core.js',import.meta.url),'utf8');
const {MODEL,DT,createRun,setWind,connect,injectFault,record,step,kinetic,residual,availableWindPower,report}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const steps=(r,n,dt=DT)=>{for(let i=0;i<n;i++)assert(step(r,dt));return r;};
function flight(dt=DT){const s=createRun();setWind(s,6);connect(s,true);steps(s,Math.round(5/dt),dt);injectFault(s);steps(s,Math.round(20/dt),dt);assert(record(s));return s;}
test('calm and load connected cannot fabricate electrical energy',()=>{const s=createRun();connect(s,true);steps(s,600);assert.equal(s.omega,0);assert.equal(s.electric,0);assert(!record(s));});
test('cubic ideal available wind power; rotor extraction bounded under declared model',()=>{assert.equal(availableWindPower(4)/availableWindPower(2),8);const s=createRun();connect(s,true);setWind(s,6);for(let i=0;i<600;i++){step(s);assert(s.netRotorPower<=availableWindPower(6)*.22+1e-9);assert(s.electricPower>=0);}});
test('load reduces equilibrium speed and generates energy; disconnected does not',()=>{const unloaded=createRun(),loaded=createRun();setWind(unloaded,6);setWind(loaded,6);connect(loaded,true);steps(unloaded,600);steps(loaded,600);assert(loaded.omega<unloaded.omega);assert.equal(unloaded.electric,0);assert(loaded.electric>15);});
test('isolated fault immediately inhibits drive/load, speed decays, energy stops changing, credit gated',()=>{const s=createRun();setWind(s,6);connect(s,true);steps(s,300);assert(!record(s));assert(injectFault(s));assert.equal(s.electricPower,0);assert(!setWind(s,8));assert(!connect(s,true));assert(!record(s));const energy=s.electric;for(let i=0;i<1200;i++){const old=s.omega;step(s);assert(s.omega<=old);assert.equal(s.electric,energy);assert.equal(s.electricPower,0);}assert(record(s));assert(!record(s));assert(!step(s));});
test('fault without energy never earns credit even stopped',()=>{const s=createRun();injectFault(s);steps(s,300);assert(!record(s));});
test('energy accounting independent of display: residual near floating point zero',()=>{const s=flight();assert(Math.abs(residual(s))<1e-8);assert.equal(report(s).trainingOnly,true);assert(s.loss>=0);assert(kinetic(s)>=0);});
test('same input log determinism and timestep convergence',()=>{assert.deepEqual(flight(),flight());const a=flight(),b=flight(DT/2);assert(Math.abs(a.electric-b.electric)<.03);assert(Math.abs(a.omega-b.omega)<1e-5);});
test('invalid input fails closed and no state changes',()=>{const s=createRun(),before=structuredClone(s);for(const v of [-1,9,NaN,Infinity,'6'])assert(!setWind(s,v));assert(!connect(s,1));for(const dt of [0,-1,NaN,Infinity,.1])assert(!step(s,dt));assert.deepEqual(s,before);});
test('long bounded run remains finite, dissipative under wind drop',()=>{const s=createRun();setWind(s,8);steps(s,6000);const start=s.omega;setWind(s,0);steps(s,600);assert(s.omega<start);assert(Object.values(s).filter(x=>typeof x==='number').every(Number.isFinite));assert(Math.abs(residual(s))<1e-6);});
