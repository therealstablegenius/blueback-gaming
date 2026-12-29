import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

// Exercise the production event bindings in isolation. No DOM, network or student data.
function replay(controller, core, specs) {
  const {LABS, createRun, moveTo, completeGoal, validateSpec} = Function(
    (core + '\n' + specs).replaceAll('export ', '') +
    '\nreturn {LABS,createRun,moveTo,completeGoal,validateSpec}'
  )();
  const start = controller.indexOf('function pointerAt(');
  const end = controller.indexOf("$('object').onchange", start);
  if (start < 0 || end < 0) throw Error('Controller input bindings missing');
  const bind = Function('canvas','spec','run','moveTo','document','addEventListener', `
    let ready=true,busy=false,angle=0,drag=null,held=new Set(),keys=new Set();
    const inputEnabled=()=>ready;
    let picked,point={},plane={},pointer={set(){}},camera={},models={};
    const choose=key=>run.selected=key, render=()=>{};
    const ray={setFromCamera(){},intersectObjects:()=>picked?[{object:{userData:{id:picked}}}]:[],
      ray:{intersectPlane:()=>true}};
    ${controller.slice(start,end)}
    return {pick:id=>picked=id, target:(x,z)=>point={x,z}, angle:()=>angle};
  `);
  const failures=[];
  let checks=0, rooms=0;
  function check(ok, message) { checks++; if(!ok) failures.push(message); }
  for (const [id,spec] of Object.entries(LABS)) {
    validateSpec(spec);
    const first=spec.objects.find(o=>o.movable&&!o.vehicle);
    if(!first)continue;
    rooms++;
    const run=createRun(spec), obj=run.objects[first.id], listeners={}, captures=[];
    const listen=(k,fn)=>listeners[k]=fn;
    const canvas={getBoundingClientRect:()=>({left:0,top:0,width:360,height:600}),
      setPointerCapture:k=>captures.push(k)};
    const doc={querySelectorAll:()=>[],addEventListener:listen,hidden:true};
    const input=bind(canvas,spec,run,moveTo,doc,listen);
    const send=(type,pointerId=1,clientX=30)=>canvas['on'+type]?.({pointerId,clientX,clientY:60});
    input.pick(first.id);
    send('pointerdown');
    input.target(2,3);
    send('pointermove',2);
    check(run.distance===0,id+' foreign movement');
    send('pointerdown',2);
    check(captures.join(',')==='1',id+' second capture');
    send('pointerup',2);
    input.target(4,5);
    send('pointermove');
    check(obj.x===4&&obj.z===5,id+' owner continued');
    send('pointerup');
    for(const cancel of ['pointerup','pointercancel','lostpointercapture','blur','visibilitychange']){
      send('pointerdown');
      if(cancel==='blur'||cancel==='visibilitychange')listeners[cancel]?.();else send(cancel);
      const before=run.distance;
      input.target(obj.x===1?2:1,0);
      send('pointermove');
      check(run.distance===before,id+' '+cancel);
      send('pointerup');
    }
    input.pick(null);
    send('pointerdown',9);
    send('pointermove',7,50);
    check(input.angle()===0,id+' foreign orbit');
    send('pointercancel',7);
    send('pointermove',9,55);
    check(Math.abs(input.angle()-.225)<1e-9,id+' owner orbit');
    send('pointerup',9);
    check(!run.completed && run.actions.length===0,id+' unearned credit');
  }
  const spec=LABS.atc,run=createRun(spec);
  for(const goal of spec.goals){
    const target=run.objects[goal.target];
    run.selected=goal.object;
    check(moveTo(run,goal.object,target.x,target.z,spec).ok && completeGoal(run,spec).ok,'ATC placement');
  }
  check(run.completed&&run.actions.length===3,'ATC completion');
  if(!rooms)throw Error('No movable practice rooms');
  return {rooms,checks,failures};
}

test('practice rooms keep the original drag owner and end stale gestures', () => {
  const read = file => readFileSync(new URL('../axiom0-casino/floor/'+file, import.meta.url), 'utf8');
  const result = replay(read('practice3d.js'),read('practice3d-core.js'),read('practice3d-specs.js'));
  assert.deepEqual(result.failures, []);
  assert.ok(result.rooms >= 12);
});
