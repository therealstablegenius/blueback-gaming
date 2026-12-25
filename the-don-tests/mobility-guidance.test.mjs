import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,createMobility,begin,stepMobility,toggleMobilityPause,checkpointGuidance} from '../public/the-don/mobility-core.js';

test('all 540 vehicle, episode and role combinations expose five read-only checkpoint views',()=>{
 for(const c of FLEET)for(const role of ['ally','don'])for(let ep=1;ep<=9;ep++){
  const s=begin(createMobility(c.id,role,ep));
  for(let i=0;i<s.gates.length;i++){
   s.gate=i;const g=s.gates[i];Object.assign(s.player,{x:g.x,y:g.y,z:g.z+17.4});
   const before=JSON.stringify(s),view=checkpointGuidance(s);
   assert.equal(view.rangeLabel,'Ring '+(i+1)+' / 5 · 17 units');
   assert.equal(view.alignmentLabel,'Inside radius · Centered');
   assert.equal(view.aligned,true);assert.equal(view.markerX,50);assert.equal(view.markerY,50);
   assert.equal(JSON.stringify(s),before);
  }
  s.gate=s.gates.length;assert.equal(checkpointGuidance(s),null);
 }
});

test('flight, dive and flat-route corrections match actual game directions',()=>{
 for(const id of ['zephyr','petal','deepwatch','dustkart','cairn','silt']){
  const s=begin(createMobility(id)),g=s.gates[0],vertical=['air','personal','sub'].includes(s.craft.kind);
  s.player.x=g.x+5;s.player.y=g.y-(vertical?4:0);
  let view=checkpointGuidance(s);
  assert.ok(view.markerX<50);assert.ok(view.alignmentLabel.includes('Left 5'));assert.ok(view.aligned);
  if(vertical){
   assert.ok(view.markerY<50);assert.ok(view.alignmentLabel.includes(id==='deepwatch'?'Ascend 4':'Climb 4'));
   s.player.y=g.y+4;view=checkpointGuidance(s);
   assert.ok(view.markerY>50);assert.ok(view.alignmentLabel.includes(id==='deepwatch'?'Dive 4':'Descend 4'));
  }else{
   assert.equal(view.markerY,50);assert.equal(view.alignmentLabel,'Inside radius · Left 5');
  }
  s.player.x=g.x-5;view=checkpointGuidance(s);assert.ok(view.markerX>50);assert.ok(view.alignmentLabel.includes('Right 5'));
 }
});

test('the two-dimensional ring and its exact boundary agree with actual clearance',()=>{
 for(const c of FLEET)for(const role of ['don','ally'])for(const offset of [0,1,1.001]){
  const s=begin(createMobility(c.id,role)),g=s.gates[0];
  Object.assign(s.player,{x:g.x+g.r*offset,y:g.y,z:g.z+.1});
  const view=checkpointGuidance(s);assert.equal(view.aligned,offset<=1);
  if(offset===1){assert.equal(view.markerX,20);assert.equal(view.markerY,50)}
  stepMobility(s,.06);
  assert.equal(s.gate,1);assert.equal(s.cleared,Number(view.aligned));assert.equal(s.missed,Number(!view.aligned));
  assert.ok(checkpointGuidance(s).rangeLabel.startsWith('Ring 2 / 5'));
 }
 for(const id of ['zephyr','petal','deepwatch']){
  const s=begin(createMobility(id)),g=s.gates[0];
  Object.assign(s.player,{x:g.x+.8*g.r,y:g.y+.8*g.r,z:g.z+.1});
  const view=checkpointGuidance(s);
  assert.equal(view.aligned,false);assert.ok(view.alignmentLabel.startsWith('Outside radius'));
  stepMobility(s,.06);assert.equal(s.missed,1);
 }
});

test('large offsets retain the target bearing on screen and paused guidance remains frozen',()=>{
 const s=begin(createMobility('zephyr')),g=s.gates[0];
 Object.assign(s.player,{x:g.x-60,y:g.y-30,z:g.z+50});
 let view=checkpointGuidance(s);
 assert.equal(view.aligned,false);assert.ok(view.markerX>50&&view.markerY<50);
 assert.ok(view.markerX<=90.5&&view.markerY>=9.5);
 assert.ok(Math.abs((view.markerX-50)/(50-view.markerY)-2)<.02);
 toggleMobilityPause(s);stepMobility(s,.06,{x:1,y:1});
 assert.deepEqual(checkpointGuidance(s),view);
 toggleMobilityPause(s);
 s.player.z=g.z-1;assert.ok(checkpointGuidance(s).rangeLabel.endsWith('0 units'));
});
