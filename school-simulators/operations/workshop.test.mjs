import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as C from './workshop-core.js';
const step=(s,n)=>{for(let i=0;i<n;i++){assert(C.tick(s));assert.equal(Object.values(C.tools(s)).reduce((a,b)=>a+b),3);assert.equal(new Set(s.bays.filter(b=>b.job).map(b=>b.job)).size,s.bays.filter(b=>b.job).length)}};
const put=(s,id,b)=>{assert(C.select(s,id));assert(C.dispatch(s,b))};
const until=(s,p)=>{for(let i=0;i<1000&&!p();i++)step(s,1);assert(p())};
function run(fault=true,reverse=false){let s=C.create(fault);put(s,'A',reverse?1:0);step(s,45);put(s,'B',reverse?0:1);if(fault){until(s,()=>C.canRecover(s));assert(C.recover(s));}until(s,()=>C.eligible(s,'C'));put(s,'C',0);until(s,()=>C.finished(s));return s}
test('dependency is locked until both deliveries',()=>{let s=C.create();assert(!C.select(s,'C'));put(s,'A',0);step(s,210);assert(!C.eligible(s,'C'));assert.equal(s.jobs.A.phase,'done')});
test('mutual exclusion on carriage and bay',()=>{let s=C.create();put(s,'A',0);assert(C.select(s,'B'));assert(!C.dispatch(s,1));step(s,45);assert(!C.dispatch(s,0));assert(C.dispatch(s,1))});
test('fault halts B, reserve is conserved and repair resumes remaining work',()=>{let s=C.create();put(s,'B',0);step(s,90);assert.equal(s.jobs.B.remaining,115);assert(!C.active(s));assert(!C.tick(s));assert(C.recover(s));step(s,60);assert.equal(s.jobs.B.remaining,115);assert(!C.canRecover(s));assert.equal(C.tools(s).quarantined,1)});
test('deterministic complete operation 545 ticks, replay exact',()=>{let s=run();assert.equal(s.tick,545);assert.deepEqual(C.outcome(s),C.outcome(run()));assert.equal(s.repairCount,1)});
test('alternate bay assignments conserve inventory',()=>{let s=run(true,true);assert.equal(s.tick,545);assert.equal(C.tools(s).quarantined,1)});
test('no-fault scenario uses no spare',()=>{let s=run(false);assert.equal(s.repairCount,0);assert.equal(C.tools(s).spare,1);assert(!s.faultSeen);assert(s.tick<545)});
test('pause freezes state and prevents progress',()=>{let s=C.create();put(s,'A',0);step(s,10);assert(C.pause(s));let before=structuredClone(s);assert(!C.tick(s));assert.deepEqual(s,before);assert(C.resume(s));step(s,1)});
test('pallet lift path keeps authored clearance and docks',()=>{let s=C.create();put(s,'A',0);step(s,12);assert(Math.abs(C.palletPosition(s,'A')[1]-2.35)<1e-9);step(s,33);assert.deepEqual(C.palletPosition(s,'A'),[-1.35,1.4,-.08])});
test('bounded trace and export only after finish',()=>{let s=C.create();for(let i=0;i<80;i++)assert(C.select(s,'A'));assert.equal(s.events.length,64);assert.equal(s.dropped,16);assert.equal(C.outcome(s),null);assert(!C.select(s,'unknown'));assert(!C.dispatch(s,3))});
