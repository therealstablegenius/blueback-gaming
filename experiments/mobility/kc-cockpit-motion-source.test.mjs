import test from 'node:test';
import assert from 'node:assert/strict';
import {KernelTrack} from '../../axiom0-casino/floor/kc-flight.js';
import {FRAME,WIND_FRAME,deriveMotion} from './kc-cockpit-motion.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('actual KC producer attitude and snapshot boundary: keep 3D speed apart from ground and model air-relative speed',()=>{
 const state=new Float64Array(13);state[3]=30;state[4]=12;state[5]=-40;state[1]=300;
 const receiver={core:{state,force:[0,0,0],mass:1000,simTime:2,tickCount:120n},speed:Math.hypot(30,12,40),mach:.1,qBar:100,hash:123};
 KernelTrack.prototype.attitude.call(receiver,Math.PI/2,.2,-.3);
 const slots=KernelTrack.prototype.snapshot.call(receiver,new Float64Array(48));
 const r=deriveMotion({source:'SIM',frame:FRAME,epoch:1,slots},{epoch:1,tick:121,paused:false},{source:'SIM',frame:WIND_FRAME,epoch:1,atTick:100,validThroughTick:125,eastMS:10,northMS:-5,upMS:2});
 close(r.worldMS,slots[14]);close(r.groundMS,50);close(r.headingDeg,90);close(r.airRelativeMS,Math.hypot(20,45,10));assert.equal(r.ageTicks,1);assert.equal(r.windAgeTicks,21);
 assert.notEqual(r.airRelativeMS,slots[14]);assert.notEqual(r.groundMS,slots[14]);
 assert.equal(deriveMotion({source:'LIVE',frame:FRAME,epoch:1,slots},{epoch:1,tick:121,paused:false}).status,'SOURCE_REJECTED');
});
