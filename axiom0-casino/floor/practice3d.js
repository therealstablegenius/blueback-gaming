import * as THREE from './three.module.js';
import {LABS} from './practice3d-specs.js';
import {createRun,moveObject,moveTo,completeGoal,validateSpec} from './practice3d-core.js';
import {model,environment,box} from './practice3d-models.js';
import {paperStart,paperNext,buy,sell,equity} from './simkit-broker.js';
import {LedgerLab} from './simkit-blockchain.js';
const $=id=>document.getElementById(id),canvas=$('view'),params=new URLSearchParams(location.search),id=Object.hasOwn(LABS,params.get('lab'))?params.get('lab'):'aircraft',spec=LABS[id];validateSpec(spec);
let run,scene,renderer,camera,world,models={},labels={},ring,paper,ledger,sysModel,ready=false,busy=false,angle=.55,dist=34,focus=new THREE.Vector3(0,0,0),drag=null,keys=new Set(),held=new Set(),last=performance.now(),lastMove=0;
let pausedForGraphics=false;
const inputEnabled=()=>ready&&!pausedForGraphics&&!renderer.getContext().isContextLost();
const viewControls=['orbit-left','orbit-right','zoom-in','zoom-out','focus'].map($);
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),point=new THREE.Vector3();
$('title').textContent=spec.title;$('brief').textContent=spec.brief;$('room').textContent=spec.room;document.title='Blueback · '+spec.title;
const goal=()=>spec.goals[run.step];
function release(o){o?.traverse(m=>{m.geometry?.dispose();if(Array.isArray(m.material))m.material.forEach(x=>x.dispose());else m.material?.dispose();});}
function choose(key,focusIt=false){if(!inputEnabled()||!run.objects[key])return;run.selected=key;$('object').value=key;if(focusIt){const o=run.objects[key];focus.set(o.x,o.y*.7,o.z);dist=14;}render();}
function updateSystem(){if(!spec.market&&!spec.ledger&&!spec.cardiac)return;$('system').hidden=false;if(spec.market){const q=paper.candles[paper.idx];$('system').textContent='Virtual price $'+(q.close/100).toFixed(2)+' · holdings '+paper.qty+'\nPaper equity $'+(equity(paper)/100).toFixed(2)+' · trades '+paper.trades.length;}
 else if(spec.ledger){$('system').textContent='Virtual blocks '+ledger.chain.length+' · pending '+ledger.pending.length+'\nHash: '+(ledger.chain.at(-1)?.hash.slice(0,16)||'initializing')+' · '+(ledger.fault?'Altered record':'Training chain');}
 else $('system').textContent='Synthetic cardiac rhythm display · measurements '+(run.counts[2]||0)+'/3';
 if(ready){if(sysModel){world.remove(sysModel);release(sysModel);}sysModel=new THREE.Group();world.add(sysModel);if(spec.market){let a=paper.candles.slice(Math.max(0,paper.idx-10),paper.idx+1),min=Math.min(...a.map(x=>x.low)),max=Math.max(...a.map(x=>x.high));for(let i=0;i<a.length;i++){let q=a[i],h=.22+2.2*(q.close-min)/Math.max(1,max-min);box(sysModel,.5,h,.5,-3.2+i*.65,h/2,-9,q.close>=q.open?0x62d9aa:0xe27067);}}else if(spec.ledger){for(let i=0;i<ledger.chain.length;i++){box(sysModel,1.15,1.15,1.15,-2+i*1.6,.6,-4,ledger.fault===i?0xd45b53:0x60b8be);if(i>0)box(sysModel,.55,.1,.1,-2+i*1.6-.8,.65,-4,0xd2dce1);}}else{for(let i=0;i<13;i++){let h=[.25,.3,.9,.25,1.6,.18,.48,.25,.25,.9,.25,1.6,.18][i];box(sysModel,.22,h,.13,-2.4+i*.37,1.3+h*.5,-6,0x59e6a4);}}}}
function render(){const g=goal(),o=run.objects[run.selected],active=inputEnabled();
 $('object').disabled=!active;
 $('reset').disabled=!active||busy;
 for(const button of viewControls)button.disabled=!active;
 $('resume').hidden=!ready||!pausedForGraphics;
 $('resume').disabled=!ready||!pausedForGraphics||busy;
 $('label-layer').hidden=!ready;
$('objective').textContent=run.completed?'Exercise complete':g.description;$('progress').max=spec.goals.length;$('progress').value=run.step;$('progress-text').textContent=run.step+' of '+spec.goals.length+' tasks complete';$('count').textContent=run.step+' / '+spec.goals.length;$('distance').textContent=run.distance.toFixed(1);$('contacts').textContent=run.collisions;$('details').textContent=o?o.label+' · '+(o.vehicle?'Drive using the controls.':o.movable?'Drag or move it with the controls.':o.inspected?o.condition||'Observed.':'Select to examine or operate the model.')+(o.reported?' Discrepancy reported.':''):'Select a model.';$('action').disabled=!active||busy||run.completed||!o;$('action').textContent=run.completed?'Complete':g.kind==='drive'?'Confirm checkpoint':g.kind==='place'?'Confirm placement':g.kind==='inspect'?'Inspect selected component':g.kind==='report'?'Record discrepancy':g.kind==='market'||g.kind==='ledger'?g.description:'Operate selected model';$('log').replaceChildren(...run.actions.slice(-12).map(a=>{let l=document.createElement('li');l.textContent=a.note||a.type;return l;}));for(let b of document.querySelectorAll('[data-move]'))b.disabled=!active||run.completed||!o?.movable||o.placed;for(let [key,m] of Object.entries(models)){const p=run.objects[key];m.position.set(p.x,p.y,p.z);m.rotation.y=p.heading;labels[key].classList.toggle('selected',key===run.selected);labels[key].classList.toggle('target',key===g?.target);m.visible=true;}if(ring&&o){ring.position.set(o.x,o.y+.055,o.z);ring.visible=true;} }
async function reset(){if(busy)return;busy=true;clearInputs();run=createRun(spec);paper=spec.market?paperStart():null;ledger=spec.ledger?new LedgerLab():null;if(ledger)await ledger.reset();run.selected=spec.goals[0].object;angle=.55;dist=34;focus.set(0,0,0);$('object').replaceChildren(...spec.objects.map(o=>new Option(o.label,o.id)));$('object').value=run.selected;$('feedback').textContent='Ready. Select and manipulate the 3D models.';if(ready){if(world){scene.remove(world);release(world);}world=environment(spec.room);scene.add(world);models={};labels={};$('label-layer').replaceChildren();for(let o of spec.objects){let m=model(o);m.userData.id=o.id;world.add(m);models[o.id]=m;let label=document.createElement('span');label.className='tag3d';label.textContent=o.label;$('label-layer').append(label);labels[o.id]=label;}ring=new THREE.Mesh(new THREE.RingGeometry(1.02,1.16,48),new THREE.MeshBasicMaterial({color:0x78f5dc,side:THREE.DoubleSide,transparent:true,opacity:.85}));ring.rotation.x=-Math.PI/2;world.add(ring);sysModel=null;}busy=false;updateSystem();render();}
function movement(dir,amount=.54){if(!inputEnabled()||!run||busy)return;const r=moveObject(run,run.selected,dir,dir.endsWith('Turn')?.16:amount,spec);if(!r.ok)$('feedback').textContent=r.note;render();}
async function perform(){if(!inputEnabled()||busy||run.completed)return;const g=goal();if(run.selected!==g.object){$('feedback').textContent='Select '+run.objects[g.object].label+' in the 3D workspace.';return;}busy=true;render();let external=null;try{if(g.kind==='market'){const op=g.operation;let ok=true,note='Virtual market updated.';if(op==='observe')note='Synthetic market price observed.';else if(op==='buy'){let r=buy(paper,2,paper.candles[paper.idx].close-100);ok=r.ok;note=ok?'Two virtual shares purchased.':r.note;}else if(op==='tick'){ok=paperNext(paper);note='Synthetic market advanced.';}else if(op==='reconcile'){ok=paper.qty?sell(paper,paper.qty):true;note='Virtual position reconciled.';}external={ok,note};}else if(g.kind==='ledger'){let op=g.operation,note='Virtual ledger updated.',ok=true;if(op==='queue'){ledger.queue('BUY',1);note='Transaction queued.';}else if(op==='commit'){let b=await ledger.commit(1);note='Block '+b.index+' committed.';}else if(op==='verify'||op==='verifyFault'){let report=await ledger.verify();ok=op==='verify'?report.valid:!report.valid;note=report.valid?'Hash chain verified.':'Altered block detected.';}else if(op==='tamper'){ledger.tamper();note='Classroom alteration introduced.';}else if(op==='restore'){ledger.restore();note='Original block restored.';}external={ok,note};}
 let result=completeGoal(run,spec,external);$('feedback').textContent=result.note;if(result.ok&&g.kind==='inspect'&&ready){const o=run.objects[g.object];focus.set(o.x,o.y+.3,o.z);dist=9;}if(result.ok&&g.kind==='operate'&&g.operation==='groom'){const h=models[g.object]?.userData.hair;if(h)h.scale.y*=.5;}if(result.ok&&g.kind==='operate'&&g.operation==='finish'){const h=models[g.object]?.userData.hair;if(h)h.scale.y*=.7;}if(result.ok&&goal())$('object').value=run.selected;updateSystem();}catch(e){$('feedback').textContent=e.message;}finally{busy=false;render();}}
function cameraPos(){camera.position.set(focus.x+Math.sin(angle)*dist*.78,focus.y+dist*.73,focus.z+Math.cos(angle)*dist*.78);camera.lookAt(focus.x,focus.y,focus.z);}
function resize(){if(!ready)return;let r=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix();$('label-layer').style.height=r.height+'px';}
function frames(now){let dt=Math.min((now-last)/1000,.06);last=now;if(inputEnabled()&&run&&!busy&&now-lastMove>85){lastMove=now;for(let dir of new Set([...keys,...held]))movement(dir,.35);}if(ready&&run&&!renderer.getContext().isContextLost()){cameraPos();for(let [key,m] of Object.entries(models)){const o=run.objects[key];if(m.userData.rotor)m.userData.rotor.rotation.y+=dt*(o.movable?9:.2);if(m.userData.fan)m.userData.fan.rotation.z+=dt*.3;if(m.userData.beat&&o.state==='beat'){m.scale.setScalar(1+Math.sin(now*.009)*.07);}let b=new THREE.Box3().setFromObject(m),p=new THREE.Vector3(o.x,b.max.y+.12,o.z).project(camera),label=labels[key];label.style.left=((p.x+1)*.5*canvas.clientWidth)+'px';label.style.top=((1-p.y)*.5*canvas.clientHeight)+'px';label.hidden=p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;}renderer.render(scene,camera);}requestAnimationFrame(frames);}
function pointerAt(e){let r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pointer,camera);}
function clearInputs() {
  drag = null;
  keys.clear();
  held.clear();
}
function finishDrag(event) {
  if (drag?.pointerId === event.pointerId) drag = null;
}
canvas.onpointerdown = e => {
  if (drag || !inputEnabled() || busy) return;
  pointerAt(e);
  const hit = ray.intersectObjects(Object.values(models), true)[0];
  let o = hit?.object;
  while (o && !o.userData.id) o = o.parent;
  const key = o?.userData.id;
  if (key) choose(key);
  canvas.setPointerCapture(e.pointerId);
  drag = {pointerId:e.pointerId, x:e.clientX, key,
    move:key && run.objects[key].movable && !run.objects[key].vehicle && !run.objects[key].placed};
};
canvas.onpointermove = e => {
  if (!drag || drag.pointerId !== e.pointerId || busy || !inputEnabled()) return;
  if (drag.move) {
    pointerAt(e);
    if (ray.ray.intersectPlane(plane, point)) {
      moveTo(run, drag.key, point.x, point.z, spec);
      render();
    }
  } else {
    angle += (e.clientX - drag.x) * .009;
    drag.x = e.clientX;
  }
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = finishDrag;
canvas.onwheel=e=>{if(!inputEnabled())return;e.preventDefault();dist=Math.max(6,Math.min(60,dist*Math.exp(e.deltaY*.001)));};
const keymap={ArrowUp:'north',ArrowDown:'south',ArrowLeft:'left',ArrowRight:'right',KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',KeyQ:'leftTurn',KeyE:'rightTurn',KeyR:'up',KeyF:'down'};addEventListener('keydown',e=>{if(!inputEnabled()||['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement?.tagName))return;if(keymap[e.code]){e.preventDefault();keys.add(keymap[e.code]);}else if(e.code==='Enter'){e.preventDefault();perform();}});addEventListener('keyup',e=>keys.delete(keymap[e.code]));addEventListener('blur',clearInputs);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs();});for(let b of document.querySelectorAll('[data-move]')){const dir=b.dataset.move;b.onpointerdown=e=>{if(!inputEnabled())return;e.preventDefault();b.setPointerCapture(e.pointerId);movement(dir);held.add(dir)};for(let name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>held.delete(dir));b.onclick=e=>{if(e.detail===0)movement(dir)}}
$('object').onchange=e=>choose(e.target.value);$('action').onclick=perform;$('reset').onclick=()=>{if(inputEnabled())return reset();};$('orbit-left').onclick=()=>angle-=.35;$('orbit-right').onclick=()=>angle+=.35;$('zoom-in').onclick=()=>dist=Math.max(6,dist*.8);$('zoom-out').onclick=()=>dist=Math.min(60,dist*1.25);$('focus').onclick=()=>choose(run.selected,true);$('narrate').onclick=()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance($('objective').textContent));}};$('export').onclick=()=>{let blob=new Blob([JSON.stringify({lab:id,trainingOnly:true,run,paper:paper?{qty:paper.qty,cash:paper.cash,trades:paper.trades}:null,ledger:ledger?.snapshot()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='blueback-'+id+'-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;scene=new THREE.Scene();scene.background=new THREE.Color(0x233f55);camera=new THREE.PerspectiveCamera(45,1,.1,180);scene.add(new THREE.HemisphereLight(0xf2faff,0x819aa0,2.35));let sun=new THREE.DirectionalLight(0xfff3df,2.3);sun.position.set(-12,18,10);scene.add(sun);ready=true;canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault();
 ready=false;
 pausedForGraphics=true;
 clearInputs();
 $('graphics').textContent='3D interrupted. Exercise paused.';
 if(run)render();
});
canvas.addEventListener('webglcontextrestored',()=>{
 ready=true;
 resize();
 $('graphics').textContent='3D restored. Resume when ready.';
 if(run)render();
});$('graphics').textContent='3D workspace ready';new ResizeObserver(resize).observe(canvas);resize();}catch(e){$('graphics').textContent='3D renderer unavailable on this device.';}
$('resume').onclick=()=>{
 if(!ready||!pausedForGraphics||busy||renderer.getContext().isContextLost())return;
 pausedForGraphics=false;
 $('graphics').textContent='3D workspace ready';
 render();
 canvas.focus();
};
await reset();requestAnimationFrame(frames);
