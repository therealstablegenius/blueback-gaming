import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,begin,createMobility,auxiliaryAvailability,auxiliaryControl,useAux,stepMobility,supportStatus,toggleMobilityPause} from '../public/the-don/mobility-core.js';
import {MobilityMotion} from '../public/the-don/mobility-input.js';

test('vehicle auxiliary controls and the common activation guard agree across all 594 craft/role/episode combinations',()=>{
 for(const craft of FLEET)for(const role of ['don','ally'])for(let ep=1;ep<=9;ep++){
  const s=createMobility(craft.id,role,ep),mode=craft.kind==='sub'?'rescue':'primary';
  const controls=()=>[auxiliaryControl(s),...(craft.kind==='sub'?[auxiliaryControl(s,'rescue')]:[])];
  assert.equal(auxiliaryAvailability(s).code,'inactive');
  assert.ok(controls().every(c=>c.disabled));
  assert.equal(useAux(s,mode),false);
  begin(s);
  s.energy=9.5;s.auxCooldown=0;
  assert.equal(auxiliaryAvailability(s).code,'reserve');
  assert.equal(auxiliaryAvailability(s).seconds,1);
  assert.ok(controls().every(c=>c.disabled&&c.label.includes('Reserve')));
  const before=s.energy;
  assert.equal(useAux(s,mode),false);
  assert.equal(s.energy,before);assert.equal(s.auxUses,0);
  s.energy=10;
  assert.equal(auxiliaryAvailability(s).available,true);
  assert.ok(controls().every(c=>!c.disabled));
  assert.ok(useAux(s,mode));
  assert.equal(s.energy,0);assert.equal(s.auxUses,1);
  assert.equal(s.auxMode,mode);
  assert.equal(auxiliaryAvailability(s).seconds,4);
  assert.equal(useAux(s,mode),false);
  s.energy=100;
  assert.equal(auxiliaryAvailability(s).code,'cooldown');
  assert.ok(controls().every(c=>c.disabled&&c.label.includes('2s')));
  s.auxCooldown=0;
  toggleMobilityPause(s);
  assert.equal(auxiliaryAvailability(s).code,'paused');
  assert.ok(controls().every(c=>c.disabled&&c.label.includes('Paused')));
  assert.equal(useAux(s,mode),false);
  if(s.support)assert.equal(supportStatus(s).phase,'paused');
  toggleMobilityPause(s);
  assert.ok(controls().every(c=>!c.disabled));
  s.status='complete';
  assert.ok(controls().every(c=>c.disabled));
  assert.equal(useAux(s,mode),false);
 }
});
test('relief auxiliary hold does not spend a second charge merely by pausing and resuming',()=>{
 for(const id of ['cairn','silt','mosaic']){
  const s=begin(createMobility(id));
  for(let i=0;i<45;i++)stepMobility(s,.06,{aux:true});
  assert.equal(s.auxUses,1);
  assert.equal(s.auxCooldown,0);
  toggleMobilityPause(s);assert.equal(supportStatus(s).phase,'paused');
  stepMobility(s,.06,{aux:true});
  toggleMobilityPause(s);
  stepMobility(s,.06,{aux:true});
  assert.equal(s.auxUses,1);
  stepMobility(s,.06,{aux:false});
  stepMobility(s,.06,{aux:true});
  assert.equal(s.auxUses,2);
 }
});
test('physical key aliases and touch pointers release independently',()=>{
 const m=new MobilityMotion();
 assert.equal(m.keydown('KeyX'),false);
 assert.equal(m.keydown('KeyW'),true);m.keydown('ArrowUp');
 m.keyup('KeyW');assert.ok(m.has('up'));
 m.pointerdown(11,'up');m.pointerdown(12,'up');m.keyup('ArrowUp');assert.ok(m.has('up'));
 m.pointerup(11);assert.ok(m.has('up'));
 m.pointerup(12);assert.equal(m.has('up'),false);
 m.keydown('KeyA');m.pointerdown(1,'left');m.pointerdown(2,'right');
 m.pointerup(1);assert.ok(m.has('left'));assert.ok(m.has('right'));
 m.keyup('KeyA');assert.equal(m.has('left'),false);
 m.pointerup(2);assert.equal(m.has('right'),false);
});
test('focus/pause clearing rejects stale repeats and ignored paused pointer/key input',()=>{
 const m=new MobilityMotion();
 m.keydown('Space');assert.ok(m.has('aux'));
 m.pointerdown(1,'more');assert.ok(m.has('more'));
 m.clear();
 assert.equal(m.has('aux'),false);assert.equal(m.has('more'),false);
 assert.equal(m.keydown('Space',true,true),true);assert.equal(m.has('aux'),false);
 m.keydown('KeyW',false,false);m.pointerdown(4,'right',false);
 assert.equal(m.has('up'),false);assert.equal(m.has('right'),false);
 m.keyup('Space');m.keydown('Space',false,true);assert.ok(m.has('aux'));
 m.pointerdown(4,'right',true);assert.ok(m.has('right'));m.pointerup(4);assert.equal(m.has('right'),false);
});
