import test from 'node:test';
import assert from 'node:assert/strict';
import {M,createRun,dock,take,drive,pause,step,review,storePacket,record,report} from './law/law-core.js';
function travel(s,target){assert.ok(drive(s,target));let count=0;while(s.direction&&count++<1000)step(s);assert.ok(count<1000);assert.equal(dock(s),target);}
function cycle(s,id){assert.ok(take(s,id));travel(s,'review');assert.ok(review(s));travel(s,'archive');assert.ok(storePacket(s));}
test('folder custody is unique and wrong/duplicate/early actions fail',()=>{const s=createRun();assert.equal(dock(s),'archive');assert.equal(record(s),false);assert.equal(review(s),false);assert.equal(drive(s,'review'),false);assert.equal(take(s,'unknown'),false);assert.ok(take(s,'A'));assert.equal(take(s,'A'),false);assert.equal(take(s,'B'),false);assert.equal(storePacket(s),false);assert.equal(drive(s,'archive'),false);assert.equal(s.carried,'A');});
test('moves progressively, bounded path and stops precisely at dock',()=>{const s=createRun();take(s,'A');drive(s,'review');let z=s.z;while(s.direction){step(s);assert.ok(s.z<=z&&s.z>=M.reviewZ);assert.ok(z-s.z<=M.maxSpeed*M.dt+1e-9);z=s.z;}assert.equal(s.z,M.reviewZ);assert.equal(s.direction,0);assert.equal(dock(s),'review');assert.ok(Math.abs(s.distance-5)<1e-9);});
test('mid-aisle pause/resume never allows review, unload, pick or record',()=>{const s=createRun();take(s,'A');drive(s,'review');for(let i=0;i<40;i++)step(s);assert.ok(pause(s));const z=s.z;assert.equal(dock(s),null);assert.equal(step(s),false);assert.equal(s.z,z);assert.equal(review(s),false);assert.equal(storePacket(s),false);assert.equal(take(s,'B'),false);assert.equal(record(s),false);travel(s,'review');assert.equal(s.z,M.reviewZ);});
test('review precedes return; only a reviewed packet unloads at archive',()=>{const s=createRun();take(s,'A');travel(s,'review');assert.equal(drive(s,'archive'),false);assert.equal(storePacket(s),false);assert.ok(review(s));assert.equal(review(s),false);assert.equal(drive(s,'review'),false);travel(s,'archive');assert.ok(storePacket(s));assert.equal(take(s,'A'),false);assert.equal(s.packets.A,'returned');assert.equal(s.carried,null);assert.equal(record(s),false);});
test('two distinct packets, either order, exactly four legs and one completion',()=>{for(const sequence of [['A','B'],['B','A']]){const s=createRun();sequence.forEach(id=>cycle(s,id));assert.ok(record(s));assert.equal(record(s),false);assert.equal(s.carried,null);assert.deepEqual(s.packets,{A:'returned',B:'returned'});assert.ok(Math.abs(s.distance-20)<1e-8);assert.equal(drive(s,'review'),false);assert.ok(report(s).trainingOnly);}});
test('deterministic fixed ticks and fresh reset',()=>{let a=createRun(),b=createRun();for(const s of [a,b]){cycle(s,'A');cycle(s,'B');record(s);}assert.deepEqual(report(a),report(b));assert.deepEqual(createRun(),{z:2,direction:0,ticks:0,distance:0,carried:null,packets:{A:'archived',B:'archived'},recorded:false,fault:false});});
test('exact dock and nonfinite / invalid motion fail closed',()=>{const s=createRun();s.z=M.archiveZ-.0125;assert.equal(dock(s),null);s.z=M.archiveZ;assert.equal(dock(s),'archive');s.z=NaN;assert.equal(dock(s),null);s.direction=-1;assert.equal(step(s),false);assert.equal(s.fault,true);assert.equal(take(s,'A'),false);assert.equal(record(s),false);});
test('clearance envelope documented; model uses explicit local metres and no dynamic steering',()=>{assert.equal(M.archiveZ-M.reviewZ,5);assert.ok(M.aisleHalfX-M.cartHalfX>=1);assert.equal(M.dt,1/60);assert.equal(report(createRun()).cartWidthM,1.04);});
test('fixed-step traversal agrees with constant-speed analytic time within one tick per leg',()=>{const s=createRun();take(s,'A');travel(s,'review');const exact=5/M.maxSpeed;assert.ok(s.ticks*M.dt>=exact&&s.ticks*M.dt-exact<=M.dt+1e-10);assert.ok(Math.abs(s.distance-5)<1e-9);});

test('pause inside former review tolerance cannot earn review credit; resume one tick',()=>{
 const s=createRun();assert.ok(take(s,'A'));assert.ok(drive(s,'review'));for(let i=0;i<166;i++)assert.ok(step(s));assert.ok(pause(s));
 assert.ok(s.z>M.reviewZ&&s.z-M.reviewZ<.025);assert.equal(dock(s),null);assert.equal(review(s),false);assert.equal(record(s),false);
 assert.ok(drive(s,'review'));assert.ok(step(s));assert.equal(s.z,M.reviewZ);assert.equal(dock(s),'review');assert.ok(review(s));
});
test('pause inside former archive tolerance cannot unload; resume one tick',()=>{
 const s=createRun();assert.ok(take(s,'A'));travel(s,'review');assert.ok(review(s));assert.ok(drive(s,'archive'));for(let i=0;i<166;i++)assert.ok(step(s));assert.ok(pause(s));
 assert.ok(s.z<M.archiveZ&&M.archiveZ-s.z<.025);assert.equal(dock(s),null);assert.equal(storePacket(s),false);assert.equal(take(s,'B'),false);assert.equal(record(s),false);
 assert.ok(drive(s,'archive'));assert.ok(step(s));assert.equal(s.z,M.archiveZ);assert.equal(dock(s),'archive');assert.ok(storePacket(s));
});
test('four near-dock pauses still require twenty model metres and 668 ticks',()=>{
 for(const order of [['A','B'],['B','A']]){
 const s=createRun();for(const id of order){assert.ok(take(s,id));for(const target of ['review','archive']){
 assert.ok(drive(s,target));for(let i=0;i<166;i++)assert.ok(step(s));assert.ok(pause(s));assert.equal(dock(s),null);
 assert.equal(target==='review'?review(s):storePacket(s),false);assert.ok(drive(s,target));assert.ok(step(s));assert.equal(dock(s),target);
 assert.ok(target==='review'?review(s):storePacket(s));}}assert.ok(record(s));assert.ok(Math.abs(report(s).distanceM-20)<1e-8);assert.equal(s.ticks,668);}
});
test('finite nonendpoint within old drive epsilon can still finish and only endpoint enables review',()=>{
 const s=createRun();assert.ok(take(s,'A'));s.z=M.reviewZ+1e-10;assert.equal(dock(s),null);assert.equal(review(s),false);assert.ok(drive(s,'review'));assert.ok(step(s));assert.equal(s.z,M.reviewZ);assert.ok(review(s));
});
