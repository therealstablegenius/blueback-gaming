import test from 'node:test';
import assert from 'node:assert/strict';
import {FRAME,WIND_FRAME,MAX_SAMPLE_AGE_TICKS,deriveMotion,motionRows} from './kc-cockpit-motion.mjs';
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const clock=(tick=100,epoch=7,paused=false)=>({tick,epoch,paused});
function snapshot({e=0,u=0,n=0,heading=0,pitch=0,roll=0,at=100,epoch=7,source='SIM',frame=FRAME}={}){
 const s=new Float64Array(48);s[3]=e;s[4]=u;s[5]=-n;
 // Exact convention of current KC KernelTrack.attitude: YXZ with negative heading.
 const a=pitch/2,b=-heading/2,c=roll/2,C=Math.cos(a),S=Math.sin(a),D=Math.cos(b),T=Math.sin(b),E=Math.cos(c),F=Math.sin(c);
 s[6]=C*D*E+S*T*F;s[7]=S*D*E+C*T*F;s[8]=C*T*E-S*D*F;s[9]=C*D*F-S*T*E;
 s[14]=Math.hypot(e,u,n);s[40]=at/60;s[41]=at;
 return {source,frame,epoch,slots:s};
}
const wind=(patch={})=>({source:'SIM',frame:WIND_FRAME,epoch:7,atTick:90,validThroughTick:110,eastMS:0,northMS:0,upMS:0,...patch});
test('3D world speed is not horizontal ground speed; track differs from heading',()=>{
 const s=snapshot({e:30,n:40,u:12,heading:Math.PI/2});const r=deriveMotion(s,clock());
 near(r.groundMS,50);near(r.verticalMS,12);near(r.worldMS,Math.sqrt(2644));near(r.headingDeg,90);
 near(r.trackDeg,Math.atan2(30,40)*180/Math.PI);assert.equal(r.airRelativeMS,null);assert.equal(r.windStatus,'UNAVAILABLE');
 near(s.slots[14],r.worldMS);assert.notEqual(s.slots[14],r.groundMS);
});
test('wind TOWARD ENU vector subtraction distinguishes tailwind, headwind, crosswind, rising air',()=>{
 const s=snapshot({n:50,u:5});
 near(deriveMotion(s,clock(),wind({northMS:10,upMS:5})).airRelativeMS,40);
 near(deriveMotion(s,clock(),wind({northMS:-10,upMS:5})).airRelativeMS,60);
 near(deriveMotion(s,clock(),wind({eastMS:30,upMS:5})).airRelativeMS,Math.hypot(30,50));
 near(deriveMotion(s,clock(),wind()).airRelativeMS,Math.hypot(50,5));
 assert.equal(deriveMotion(s,clock(),null).airRelativeMS,null);
});
test('cardinal and diagonal heading and track respect KC south-positive z',()=>{
 for(let i=0;i<360;i+=5){const a=i*Math.PI/180;const s=snapshot({e:50*Math.sin(a),n:50*Math.cos(a),heading:a,pitch:.2,roll:-.35});const r=deriveMotion(s,clock());
  near(((r.trackDeg-i+540)%360)-180,0);near(((r.headingDeg-i+540)%360)-180,0);
 }
});
test('stationary and near-vertical nose do not invent a bearing',()=>{
 const r=deriveMotion(snapshot({pitch:Math.PI/2,u:10}),clock());assert.equal(r.trackDeg,null);assert.equal(r.headingDeg,null);assert.equal(r.groundMS,0);
 const scaled=snapshot({pitch:Math.PI/2});for(let i=6;i<=9;i++)scaled.slots[i]*=1+8e-7;
 assert.equal(deriveMotion(scaled,clock()).headingDeg,null);
 assert.equal(deriveMotion(snapshot({e:.049}),clock()).trackDeg,null);assert.equal(deriveMotion(snapshot({e:.05}),clock()).trackDeg,90);
});
test('tick bounds, pause and epoch mismatch fail closed; no previous reading held',()=>{
 const s=snapshot({n:12});assert.equal(deriveMotion(s,clock(103)).status,'CURRENT');
 for(const [c,expected] of [[clock(104),'STALE'],[clock(99),'FUTURE'],[clock(100,8),'EPOCH_MISMATCH'],[clock(100,7,true),'PAUSED'],[{tick:100,epoch:7},'CLOCK_INVALID'],[clock(100.5),'CLOCK_INVALID']]){
  const r=deriveMotion(s,c,wind());assert.equal(r.status,expected);assert.equal(r.groundMS,null);assert.equal(r.airRelativeMS,null);assert.equal(r.headingDeg,null);
 }
});
test('does not consume observed, forecast, scheduled, replay or unspecified source',()=>{
 for(const source of ['LIVE','OBSERVED','FORECAST','SCHEDULED','REPLAY','GTFS_SIM',null])assert.equal(deriveMotion(snapshot({source}),clock()).status,'SOURCE_REJECTED');
 assert.equal(deriveMotion(snapshot({frame:'ENU'}),clock()).status,'SOURCE_REJECTED');
});
test('malformed exact snapshot and nonunit attitude rejected',()=>{
 for(const [i,val] of [[3,NaN],[4,Infinity],[5,1001],[6,0],[7,2],[40,-1],[40,NaN],[41,1.1],[41,-1],[41,Number.MAX_SAFE_INTEGER+1]]){
  const s=snapshot();s.slots[i]=val;assert.equal(deriveMotion(s,clock()).status,'SAMPLE_INVALID');
 }
 const s=snapshot();assert.equal(deriveMotion({...s,slots:Array.from(s.slots)},clock()).status,'SAMPLE_INVALID');
 assert.equal(deriveMotion({...s,slots:new Float64Array(47)},clock()).status,'SAMPLE_INVALID');
 const wrongBuffer=snapshot();Object.defineProperty(wrongBuffer.slots,'buffer',{value:{}});assert.equal(deriveMotion(wrongBuffer,clock()).status,'SAMPLE_INVALID');
 if(typeof SharedArrayBuffer!=='undefined'){const shared=new Float64Array(new SharedArrayBuffer(48*8));shared.set(s.slots);assert.equal(deriveMotion({...s,slots:shared},clock()).status,'SAMPLE_INVALID');}
});
test('wind lineage: reject unsupported sources, axis, age, epoch, future, invalid and excessive lifetime',()=>{
 const s=snapshot({n:50});for(const [patch,status] of [[{source:'OBSERVED'},'SOURCE_REJECTED'],[{source:'FORECAST'},'SOURCE_REJECTED'],[{frame:'FROM_DEG'},'SOURCE_REJECTED'],[{epoch:6},'EPOCH_MISMATCH'],[{atTick:101},'FUTURE'],[{validThroughTick:99},'STALE'],[{eastMS:NaN},'INVALID'],[{upMS:101},'INVALID'],[{atTick:100,validThroughTick:99},'INVALID'],[{validThroughTick:3691},'INVALID']]){
  const r=deriveMotion(s,clock(),wind(patch));assert.equal(r.status,'CURRENT');assert.equal(r.windStatus,status);assert.equal(r.airRelativeMS,null);near(r.groundMS,50);
 }
 assert.equal(deriveMotion(s,clock(101),wind({validThroughTick:100})).windStatus,'STALE');
});
test('freshness boundaries and age labels use original local wind tick; no wall-time claims',()=>{
 const s=snapshot({at:100});const r=deriveMotion(s,clock(103),wind({atTick:99,validThroughTick:103}));assert.equal(r.ageTicks,MAX_SAMPLE_AGE_TICKS);assert.equal(r.windAgeTicks,4);
 assert.equal(deriveMotion(s,clock(103),wind({validThroughTick:102})).windStatus,'STALE');
 assert.equal(motionRows(r).find(x=>x.label==='Fictional wind').value,'SIM · 4 ticks old');
});
test('no 360-degree display, no fabricated zero when unavailable, no source/clock confusion',()=>{
 const r=deriveMotion(snapshot({heading:359.9*Math.PI/180,n:1,e:-.001}),clock());const rows=motionRows(r);
 assert.equal(rows.find(x=>x.label.startsWith('Model heading')).value,'000°');assert.equal(rows.find(x=>x.label.startsWith('Ground track')).value,'000°');
 assert.equal(rows.find(x=>x.label.includes('not IAS')).value,'—');
 assert.ok(motionRows(deriveMotion(null,clock())).every(x=>!x.value.includes('NaN')&&!x.value.includes('Infinity')));
});
test('deterministic replay, no input mutation; changes only in derived display',()=>{
 const s=snapshot({e:12,n:-20,u:6,heading:-1}),w=Object.freeze(wind({northMS:7,eastMS:-5})),c=Object.freeze(clock());const before=Array.from(s.slots);
 const a=deriveMotion(s,c,w);for(let i=0;i<500;i++)assert.deepEqual(deriveMotion(s,c,w),a);
 assert.deepEqual(Array.from(s.slots),before);
});
test('bounded analytic vector sweep across headings, wind, climb and descent',()=>{
 let count=0;for(let a=0;a<360;a+=10)for(const speed of [0,1,50,160])for(const u of [-15,0,12])for(const we of [-10,0,10])for(const wn of [-20,0,20]){
  const rad=a*Math.PI/180,e=Math.sin(rad)*speed,n=Math.cos(rad)*speed,s=snapshot({e,n,u,heading:rad});
  const r=deriveMotion(s,clock(),wind({eastMS:we,northMS:wn,upMS:2}));near(r.groundMS,speed);
  near(r.airRelativeMS,Math.sqrt((e-we)**2+(n-wn)**2+(u-2)**2));assert.equal(r.status,'CURRENT');count++;
 }assert.equal(count,3888);
});
