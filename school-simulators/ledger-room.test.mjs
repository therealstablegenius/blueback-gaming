import test from 'node:test';import assert from 'node:assert/strict';
import * as C from '../dist-school-preview/casino-floor/ledger-room-core.js';
import {sha256Hex,validateChain} from '../dist-school-preview/casino-floor/simkit-blockchain.js';
const move=(s,id)=>{assert(C.transfer(s,id));let count=0;while(s.active&&count++<200)C.step(s);assert(C.docked(s,id));return count};
const dock=async scenario=>{const s=await C.create(scenario);move(s,'A');move(s,'B');return s};
const finish=async scenario=>{const s=await dock(scenario);assert(await C.audit(s));if(scenario==='tampered'){assert(C.quarantine(s));assert(C.restore(s));assert(await C.audit(s));}assert(C.record(s));return C.report(s)};
test('SHA-256 known-answer check, fail closed if unavailable or wrong',async()=>{assert.equal(await sha256Hex('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');await assert.rejects(()=>C.create('longer',null),/SHA-256/);await assert.rejects(()=>C.create('longer',{digest:async()=>new ArrayBuffer(32)}),/SHA-256/);await assert.rejects(()=>C.create('bad'),/Unknown/)});
test('bounded two-leg transfer and exact 60 Hz tick count; no path overlap',async()=>{const s=await C.create('longer');const a=C.position('A',0),b=C.position('B',0);assert.equal(a.x,2.15);assert.equal(b.x,-2.15);assert.equal(a.z,.12);assert(C.MODEL.y-.18/2>1.075+.055/2);assert.equal(C.position('A',C.distance+10).x,.65);assert.equal(C.position('B',-1).z,.12);assert.throws(()=>C.position('A',NaN));const stride=C.MODEL.speed*C.MODEL.dt;for(let i=0;i<=Math.ceil(C.distance/stride);i++){const p=C.position('A',i*stride),q=C.position('B',i*stride);assert(p.x-q.x>=2*C.MODEL.dockX-1e-9);assert(p.x-q.x>C.MODEL.cartridgeWidth)}assert.equal(move(s,'A'),114);assert.equal(move(s,'B'),114);assert.equal(s.ticks,228)});
test('movement and audit gates, cannot teleport or use second cartridge while moving',async()=>{const s=await C.create();assert(!await C.audit(s));assert(!C.record(s));assert.equal(C.report(s),null);assert(C.transfer(s,'A'));assert(!C.transfer(s,'B'));C.step(s);assert(C.pause(s));const at=s.rail.A;for(let i=0;i<10;i++)assert(!C.step(s));assert.equal(at,s.rail.A);assert(C.resume(s));while(s.active)C.step(s);assert(!C.transfer(s,'A'));assert(!await C.audit(s));assert(!C.restore(s))});
test('honest longer branch selects B and reconstructs balances',async()=>{const s=await dock('longer');assert(await C.audit(s));assert.equal(s.audited.winner,'B');assert(s.audited.peers.A.valid&&s.audited.peers.B.valid);assert.deepEqual([s.audited.peers.A.height,s.audited.peers.B.height],[2,3]);assert.deepEqual(s.audited.peers.B.balance,(await validateChain(s.branches.B)).balance);assert(C.record(s));assert(C.report(s).trainingOnly)});
test('altered longer B rejects, no false balance or early record',async()=>{const s=await dock('tampered');assert(!C.quarantine(s));assert(await C.audit(s));assert.equal(s.audited.winner,'A');assert(!s.audited.peers.B.valid);assert.equal(s.audited.peers.B.balance,null);assert(s.audited.peers.B.errors.some(e=>e.reason==='Recomputed SHA-256 mismatch'));assert(!C.record(s));assert.equal(C.report(s),null);assert(!C.restore(s));assert(C.quarantine(s));assert(C.restore(s));assert.equal(s.audited,null);assert(!C.record(s));assert(await C.audit(s));assert.equal(s.audited.winner,'B');assert(C.record(s));const r=C.report(s);assert.equal(r.initialAudit.winner,'A');assert(!r.initialAudit.peers.B.valid);assert(r.finalAudit.peers.B.valid);assert(r.restored)});
test('equal-height valid branches do not select a winner',async()=>{const s=await dock('tie');assert(await C.audit(s));assert.equal(s.audited.winner,null);assert(s.audited.peers.A.valid&&s.audited.peers.B.valid);assert.equal(s.audited.peers.A.height,s.audited.peers.B.height);assert(C.record(s));assert.equal(C.report(s).events.at(-1).result,'HOLD')});
test('async audit serialized, no record until it completes',async()=>{const s=await dock('longer');const work=C.audit(s);assert(s.busy);assert(!await C.audit(s));assert(!C.record(s));assert(!C.transfer(s,'A'));assert(await work);assert(!s.busy);assert(C.record(s));assert(!C.record(s))});
test('replays identical; journal stays bounded under repeated pause/resume',async()=>{assert.deepEqual(await finish('tampered'),await finish('tampered'));const s=await C.create();assert(C.transfer(s,'A'));for(let i=0;i<150;i++){assert(C.pause(s));assert(C.resume(s))}assert.equal(s.log.length,128);assert(s.droppedEvents>0);assert.equal(s.ticks,0)});

test('audit cannot be invalidated by nested public transaction edits',async()=>{
 const s=await dock('longer');assert(await C.audit(s));const original=s.branches.B[1].txs[0].quantity;
 assert.equal(Reflect.set(s.branches.B[1].txs[0],'quantity',original+1),false);
 assert.equal(s.branches.B[1].txs[0].quantity,original);
 assert((await validateChain(s.branches.B)).valid);assert(C.record(s));
 assert.equal(C.report(s).finalAudit.peers.B.valid,true);
});
test('branch arrays and containing pair are immutable; replacement prohibited',async()=>{
 const s=await dock('longer');assert(await C.audit(s));const branches=s.branches;
 assert.equal(Reflect.set(s.branches.B,'1',s.branches.A[1]),false);
 assert.equal(Reflect.set(s.branches,'B',s.branches.A),false);
 assert.equal(Reflect.set(s,'branches',{A:[],B:[]}),false);
 assert.equal(s.branches,branches);assert(C.record(s));
});
test('audit and its nested balance, errors and winner cannot be forged',async()=>{
 const s=await dock('longer');assert(await C.audit(s));const before=s.audited.peers.B.balance.cash;
 assert.equal(Reflect.set(s.audited,'winner','A'),false);
 assert.equal(Reflect.set(s.audited.peers.B,'valid',false),false);
 assert.equal(Reflect.set(s.audited.peers.B.balance,'cash',1),false);
 assert.equal(Reflect.set(s,'audited',{winner:'A'}),false);
 assert.equal(s.audited.peers.B.balance.cash,before);assert(C.record(s));
 assert.equal(C.report(s).finalAudit.winner,'B');
});
test('public completion flags and scenario cannot bypass physical audit',async()=>{
 const s=await C.create('tampered');assert.equal(Reflect.set(s,'recorded',true),false);
 assert.equal(Reflect.set(s,'restored',true),false);assert.equal(Reflect.set(s,'scenario','longer'),false);
 assert.equal(Reflect.set(s,'quarantined',true),false);
 assert.equal(C.report(s),null);assert(!C.record(s));assert(!C.restore(s));
});
test('checkpoint and first negative audit survive physical recovery',async()=>{
 const s=await dock('tampered');const checkpoint=s.checkpoint;const original=checkpoint.B[1].txs[0].quantity;
 assert.equal(Reflect.set(checkpoint.B[1].txs[0],'quantity',original+1),false);
 assert(await C.audit(s));const bad=s.initialAudit;const altered=s.branches;
 assert.equal(Reflect.set(bad.peers.B,'valid',true),false);
 assert.equal(Reflect.set(s,'initialAudit',null),false);
 assert(C.quarantine(s));assert(C.restore(s));assert.equal(s.audited,null);
 assert.equal(s.branches.B,checkpoint.B);assert.equal(s.branches.A,altered.A);
 assert(!C.record(s));assert(await C.audit(s));assert.equal(s.initialAudit,bad);
 assert.equal(s.audited.winner,'B');assert(C.record(s));const r=C.report(s);
 assert(!r.initialAudit.peers.B.valid);assert(r.finalAudit.peers.B.valid);
});
test('receipt is stable after record; exported copies cannot change saved evidence',async()=>{
 const s=await dock('tie');assert(await C.audit(s));assert(C.record(s));
 const recorded=C.report(s),expected=JSON.stringify(recorded);recorded.finalAudit.winner='B';
 recorded.events[0].type='edited';s.ticks=999;s.log.length=0;s.droppedEvents=999;
 assert.equal(JSON.stringify(C.report(s)),expected);assert(!C.record(s));
});
test('in-flight asynchronous audit cannot unlock, replace snapshot or submit',async()=>{
 const native=globalThis.crypto.subtle;let hold=false,release;
 const gate=new Promise(r=>release=r);
 const wrapped={digest:async(...args)=>{if(hold)await gate;return native.digest(...args)}};
 const s=await C.create('longer',wrapped);move(s,'A');move(s,'B');hold=true;
 const pending=C.audit(s);try{
  assert(s.busy);assert.equal(Reflect.set(s,'busy',false),false);
  assert.equal(Reflect.set(s.branches.B[1].txs[0],'quantity',999),false);
  assert(!C.record(s));assert(!await C.audit(s));
 }finally{release();}assert(await pending);assert(C.record(s));
});
test('failed digest leaves no report and unlocks a clean retry',async()=>{
 const native=globalThis.crypto.subtle;let fail=false;
 const wrapped={digest:async(...args)=>{if(fail)throw Error('synthetic failure');return native.digest(...args)}};
 const s=await C.create('longer',wrapped);move(s,'A');move(s,'B');fail=true;
 await assert.rejects(()=>C.audit(s),/synthetic failure/);assert.equal(s.busy,false);
 assert.equal(s.audited,null);assert.equal(C.report(s),null);assert(!C.record(s));
 fail=false;assert(await C.audit(s));assert(C.record(s));
});
test('unregistered fabricated audit object cannot record or export',()=>{
 const forged={busy:false,recorded:false,active:null,audited:{winner:'B',peers:{A:{valid:true},B:{valid:true}}},scenario:'longer'};
 assert(!C.canRecord(forged));assert(!C.record(forged));assert.equal(C.report({...forged,recorded:true}),null);
});
