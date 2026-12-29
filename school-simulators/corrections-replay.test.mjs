import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './corrections/accountability-core.js';
const completed=(scenario,cycles)=>{
 const s=C.create(scenario);
 let attempted=0;
 function action(a){assert.equal(C.act(s,a),true);attempted++}
 function travel(a){
  action(a);
  for(let i=0;i<120;i++){
   if(i===0||i===119)for(let k=0;k<cycles;k++){
    action('pause');assert.equal(C.tick(s),false);action('resume');
   }
   assert(C.tick(s));assert(s.events.length<=64);
  }
  attempted++; // dock
 }
 travel('toReview');action('inspect');
 if(scenario==='missing'){travel('returnPacket');action('repair');travel('toReview');action('inspect');}
 travel('sendSummary');assert.equal(C.receiptAngle(s),-Math.PI/2);
 assert.equal(C.act(s,'record'),false);action('ack');assert.equal(C.receiptAngle(s),0);
 action('record');
 assert.equal(s.events.length+s.dropped,attempted);
 return C.report(s);
};
for(const scenario of ['complete','missing'])test('bounded exact-tick replay for '+scenario,()=>{
 const canonical=completed(scenario,0);
 for(const n of [1,7,14,15,16,27,28,29,30,31,32,33,40,120,1000]){
  const r=completed(scenario,n);
  assert.deepEqual(r,completed(scenario,n));
  if(n>=40)assert(r.droppedEvents>0);
  assert.equal(r.events.at(-1).action,'record');
  assert.deepEqual(r.events.filter(e=>!['pause','resume'].includes(e.action)),canonical.events);
  const replay=C.create(scenario);
  for(const {tick,action} of r.events){
   while(replay.ticks<tick)assert(C.tick(replay));
   assert.equal(replay.ticks,tick);
   if(action.endsWith('Docked'))assert.equal(replay.events.at(-1).action,action);
   else assert(C.act(replay,action));
  }
  assert.deepEqual(C.report(replay),{...r,droppedEvents:0});
 }
});
test('folding tab stays on or above sheet throughout rotation',()=>{
 for(let n=0;n<=90;n++){
  const angle=-Math.PI*n/180;
  for(const z of [0,.18])for(const y of [0,.024]){
   const minY=y*Math.cos(angle)-z*Math.sin(angle);
   assert(minY>=-1e-12);
   const sheetZ=-.1+y*Math.sin(angle)+z*Math.cos(angle);
   assert(sheetZ>=-.2&&sheetZ<=.2);
  }
 }
});