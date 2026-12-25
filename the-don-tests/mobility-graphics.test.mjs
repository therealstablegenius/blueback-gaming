import test from 'node:test';
import assert from 'node:assert/strict';
import {watchMobilityGraphics,suspendMobilityForGraphics} from '../public/the-don/mobility-graphics.js';
import {MobilityInput,MobilityMotion} from '../public/the-don/mobility-input.js';
import {FLEET,begin,createMobility,stepMobility,toggleMobilityPause,useAux} from '../public/the-don/mobility-core.js';

function contextFixture(notify=()=>{}){
 const canvas=new EventTarget(),changes=[];
 let lost=false;
 const gate=watchMobilityGraphics(canvas,()=>({isContextLost:()=>lost}),phase=>{changes.push(phase);notify(phase)});
 const emit=type=>{const event=new Event(type,{cancelable:true});canvas.dispatchEvent(event);return event};
 return {gate,changes,flag:value=>{lost=value},lose:()=>emit('webglcontextlost'),restore:()=>emit('webglcontextrestored')};
}
const pad=(buttons=[],x=0)=>[{index:0,id:'virtual',connected:true,mapping:'standard',axes:[x,0],buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}))}];

test('graphics loss is observable before dispatch, idempotent, and restoration requires both event and healthy GL',()=>{
 const f=contextFixture();
 assert.equal(f.gate.ready(),true);
 f.flag(true);
 assert.equal(f.gate.ready(),false);
 assert.deepEqual(f.changes,['lost']);
 assert.equal(f.lose().defaultPrevented,true);
 assert.equal(f.restore().defaultPrevented,false); // spurious restoration while GL is still lost
 assert.equal(f.gate.ready(),false);
 f.flag(false);
 assert.equal(f.gate.ready(),false); // flag alone must not resume while Three.js restoration is pending
 f.restore();
 assert.equal(f.gate.ready(),true);
 f.restore();
 assert.deepEqual(f.changes,['lost','ready']);
 f.flag(true);f.lose();assert.equal(f.gate.ready(),false);
 f.flag(false);f.restore();
 assert.deepEqual(f.changes,['lost','ready','lost','ready']);
});

test('closing a renderer detaches both graphics handlers before forceContextLoss',()=>{
 const f=contextFixture();f.gate.close();f.gate.close();
 f.flag(true);assert.equal(f.lose().defaultPrevented,false);
 f.flag(false);f.restore();
 assert.equal(f.gate.ready(),false);
 assert.deepEqual(f.changes,[]);
 const g=contextFixture();g.flag(true);g.lose();g.gate.close();g.flag(false);g.restore();
 assert.deepEqual(g.changes,['lost']);assert.equal(g.gate.ready(),false);
});

test('all 522 role/episode/craft courses retain complete state across repeated loss and explicit recovery',()=>{
 let checked=0;
 for(const craft of FLEET)for(const role of ['ally','don'])for(let episode=1;episode<=9;episode++){
  const state=begin(createMobility(craft.id,role,episode));
  const motion=new MobilityMotion(),input=new MobilityInput();
  stepMobility(state,.06,{x:.5,y:.5,power:.5});
  useAux(state);
  const before=structuredClone(state);before.status='paused';
  motion.keydown('KeyW');motion.pointerdown(1,'right');input.poll(pad());input.poll(pad([0],1));
  const f=contextFixture(()=>suspendMobilityForGraphics(state,motion,input));
  // Flag-only interruption must pause even before WebGL dispatch.
  f.flag(true);assert.equal(f.gate.ready(),false);
  assert.deepEqual(state,before);assert.equal(motion.has('up'),false);assert.equal(motion.has('right'),false);
  assert.deepEqual(input.poll(pad([0],1)).edges,[]);
  assert.equal(input.armed,false);
  for(let i=0;i<5;i++)stepMobility(state,.06,{x:1,y:1,power:1,aux:true});
  assert.equal(useAux(state),false);assert.deepEqual(state,before);
  f.lose();f.flag(false);f.restore();
  assert.equal(f.gate.ready(),true);assert.deepEqual(state,before);
  // No latent motion, reserve spend or automatic resume; pad has to become neutral.
  assert.equal(input.poll(pad([9],1)).armed,false);
  assert.equal(input.poll(pad()).armed,true);
  assert.deepEqual(input.poll(pad([9])).edges,[9]);
  toggleMobilityPause(state);stepMobility(state,.06);
  assert.equal(state.status,'playing');assert.ok(state.time>before.time);
  assert.equal(state.auxUses,before.auxUses);assert.equal(state.gate,before.gate);
  f.gate.close();checked++;
 }
 assert.equal(checked,522);
});

test('graphics recovery preserves a manual pause, completed debrief, and absence of a course',()=>{
 const motion=new MobilityMotion(),padInput=new MobilityInput();
 for(const status of ['ready','paused','complete']){
  const state=createMobility('deepwatch','don',9);state.status=status;
  const before=structuredClone(state);
  suspendMobilityForGraphics(state,motion,padInput);
  assert.deepEqual(state,before);
 }
 assert.doesNotThrow(()=>suspendMobilityForGraphics(null,motion,padInput));
});
