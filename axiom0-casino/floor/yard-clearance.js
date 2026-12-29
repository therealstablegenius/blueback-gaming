import * as THREE from './three.module.js';
import {buildInspectionRig,articulateInspectionRig} from './cdl-rig-view.js';
import {createYard,advanceYard,footprint,backmostZ,LABELS,GATE_Z,GATE_POST_X,GATE_POST_WIDTH,GATE_HALF_OPENING} from './yard-clearance-core.js';
const $=id=>document.getElementById(id), canvas=$('scene'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let run=createYard(),ready=false,renderer,scene,camera,rig,parts=[],yard,coneSet=[],outlines=[],witness=null,gateStripe,paused=true,last=performance.now(),lastText=-1;
const keys=new Set(),held=new Set();
const mat=(color,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(parent,w,h,d,x,y,z,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);parent.add(m);return m;}
function dispose(root){root?.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();});}
function instanceBoxes(w,h,d,color,positions){
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(w,h,d),mat(color),positions.length),matrix=new THREE.Matrix4();
 positions.forEach(([x,y,z],i)=>{matrix.makeTranslation(x,y,z);mesh.setMatrixAt(i,matrix);});
 mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);
}
function setupStatic(){
 box(scene,120,.20,145,0,-.15,13,0x596869);
 box(scene,55,.025,132,0,-.035,13,0x46545a);
 for(const x of [-6,6])box(scene,.14,.02,110,x,.015,13,0xbec7c6);
 const dashPositions=[];for(let z=-48;z<65;z+=5)dashPositions.push([0,.016,z]);instanceBoxes(.10,.022,2,0xacb8ba,dashPositions);
 gateStripe=box(scene,2*GATE_HALF_OPENING,.03,.2,0,.028,GATE_Z,0xffdf80);
 for(const x of [-GATE_POST_X,GATE_POST_X])box(scene,GATE_POST_WIDTH,1.4,GATE_POST_WIDTH,x,.7,GATE_Z,0xe4b94b);
 const sheds=Array.from({length:4},(_,i)=>[-20,3,-35+i*21]);instanceBoxes(10,6,17,0x70858c,sheds);instanceBoxes(10.3,.17,17.3,0x445963,sheds.map(([x,,z])=>[x,6.1,z]));
}
function ring(radius,color){
 const g=new THREE.RingGeometry(radius-.035,radius,36),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthTest:false}));
 m.rotation.x=-Math.PI/2;m.position.y=.04;m.renderOrder=4;return m;
}
function buildYard(){
 if(yard){scene.remove(yard);dispose(yard);} yard=new THREE.Group();scene.add(yard);
 rig=buildInspectionRig('triples','blue');yard.add(rig);parts=articulateInspectionRig(rig);outlines=[];coneSet=[];
 for(const p of run.rig.parts){
  const f=footprint(p),w=f.halfWidth;
  const geo=new THREE.BufferGeometry().setFromPoints([[-w,-f.back],[-w,f.front],[w,f.front],[w,-f.back]].map(([x,z])=>new THREE.Vector3(x,.05,z)));
  const line=new THREE.LineLoop(geo,new THREE.LineBasicMaterial({color:0x90e5d6,depthTest:false}));line.renderOrder=5;yard.add(line);outlines.push(line);
 }
 witness=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length:4},()=>new THREE.Vector3())),new THREE.LineBasicMaterial({color:0xf15b54,depthTest:false}));
 witness.renderOrder=6;witness.visible=false;yard.add(witness);
 for(const c of run.cones){
  const g=new THREE.Group(),base=box(g,.85,.075,.85,0,.038,0,0x1c2b30);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(.42,.80,16),mat(0xf28d3d));cone.position.y=.46;g.add(cone);
  const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.17,.25,.08,16),mat(0xe3e5ce));stripe.position.y=.49;g.add(stripe);
  const bound=ring(c.r,0xf9c46f);g.add(bound);g.position.set(c.x,0,c.z);yard.add(g);coneSet.push({g,base,bound});
 }
}
function pose(){
 if(!ready)return;
 run.rig.parts.forEach((p,i)=>{for(const o of [parts[i],outlines[i]]){o.position.set(p.x,0,p.z);o.rotation.y=p.yaw;}
  outlines[i].visible=$('envelopes').checked;outlines[i].material.color.setHex(run.nearest.part===i?(run.nearest.contact?0xf15b54:0xffd475):0x90e5d6);
 });
 const diagnostic=(run.gateScreen||run.sweep)?.pose;
 gateStripe.material.color.setHex(run.status==='GATE_MISS'?0xf15b54:run.status==='GATE_UNRESOLVED'?0xffb447:0xffdf80);
 witness.visible=!!diagnostic&&$('envelopes').checked;
 if(witness.visible){
  const f=diagnostic,w=f.halfWidth,pos=witness.geometry.attributes.position;
  [[-w,-f.back],[-w,f.front],[w,f.front],[w,-f.back]].forEach(([x,z],i)=>pos.setXYZ(i,x,.08,z));
  pos.needsUpdate=true;witness.geometry.computeBoundingSphere();
  witness.position.set(f.x,0,f.z);witness.rotation.y=f.yaw;
  witness.material.color.setHex(['CONTACT','GATE_MISS'].includes(run.status)?0xf15b54:0xffb447);
 }
 canvas.dataset.witness=String(witness.visible);
 coneSet.forEach(({bound},i)=>{bound.visible=$('envelopes').checked;bound.material.color.setHex(run.hit?.cone===i?(run.status==='CONTACT'?0xf15b54:0xffb447):0xf9c46f);});
 const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/Math.max(1,h),front=run.rig.parts[0],rear=run.rig.parts.at(-1);
 const cx=reduced.matches?0:(front.x+rear.x)*.5,cz=reduced.matches?12:(front.z+rear.z)*.5;
 const size=reduced.matches?Math.max(120,58/aspect):Math.max(51,40/aspect);
 camera.left=-size*aspect/2;camera.right=size*aspect/2;camera.top=size/2;camera.bottom=-size/2;
 camera.position.set(cx+36,58,cz-42);camera.lookAt(cx,0,cz);camera.updateProjectionMatrix();
}
function clear(){keys.clear();held.clear();document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));}
function metric(force=false){
 if(!force&&run.ticks===lastText)return;lastText=run.ticks;
 $('speed').textContent=run.rig.speed.toFixed(1)+' m/s';$('closest').textContent=LABELS[run.nearest.part];$('margin').textContent=run.nearest.contact?'Contact':Math.max(0,run.nearest.margin).toFixed(2)+' m';
 $('rear').textContent=(Math.min(...run.rig.parts.map(backmostZ))-GATE_Z).toFixed(1)+' m relative to gate';
 $('angle').textContent=(run.rig.art||0).toFixed(1)+'°';$('tick').textContent=run.ticks;$('screen').textContent=run.gateScreen?(run.gateScreen.state==='GATE_MISS'?'Gate opening missed; previous pose held':'Gate clearance unresolved; previous pose held'):run.sweep?run.sweep.state==='CONTACT'?'Overlap sampled; previous pose held':'Unresolved; previous pose held':'No blocked sweep';canvas.dataset.ticks=run.ticks;canvas.dataset.state=run.status;
}
function stopText(){
 if(run.status==='CONTACT')$('status').textContent='Contact in attempted motion: '+LABELS[run.hit.part]+'. Previous pose held. Red outline marks the sampled overlap.';
 else if(run.status==='POTENTIAL')$('status').textContent='Unresolved clearance: '+LABELS[run.hit.part]+'. Previous pose held. Reset to try again.';
 else if(run.status==='GATE_MISS')$('status').textContent='Gate opening missed: '+LABELS[run.gateScreen.part]+'. Previous pose held. Reset to try again.';
 else if(run.status==='GATE_UNRESOLVED')$('status').textContent='Gate clearance unresolved: '+LABELS[run.gateScreen.part]+'. Previous pose held. Reset to try again.';
 else if(run.status==='CLEAR')$('status').textContent='All six footprints passed through the gate opening. Exercise complete.';
 else if(run.status==='LIMIT')$('status').textContent='Virtual yard limit reached. Reset to continue.';
 if(['CONTACT','POTENTIAL','GATE_MISS','GATE_UNRESOLVED','CLEAR','LIMIT'].includes(run.status)){paused=true;clear();$('pause').disabled=true;}
}
function reset(){
 run=createYard($('scenario').value);paused=true;clear();last=performance.now();lastText=-1;
 $('status').textContent=ready?'Ready. Inspect all six footprint boundaries.':'3D unavailable. Written instructions remain available; exercise cannot start.';
 $('start').disabled=!ready;$('pause').disabled=true;$('pause').textContent='Pause';$('scenario').disabled=false;
 if(ready){buildYard();pose();}metric(true);
}
function pause(){
 if(run.status!=='RUNNING')return;paused=true;clear();$('pause').textContent='Resume';$('status').textContent='Paused. Resume when ready.';
}
$('start').onclick=()=>{if(!ready||run.status!=='READY')return;run.status='RUNNING';paused=false;last=performance.now();$('start').disabled=true;$('pause').disabled=false;$('pause').textContent='Pause';$('scenario').disabled=true;$('status').textContent='Drive through the gate. Watch the closest footprint.';canvas.focus();};
$('pause').onclick=()=>{if(!ready||run.status!=='RUNNING')return;if(paused){paused=false;last=performance.now();$('pause').textContent='Pause';$('status').textContent='Driving';canvas.focus();}else pause();};
$('reset').onclick=reset;$('scenario').onchange=reset;
for(const b of document.querySelectorAll('[data-key]')){
 const k=b.dataset.key,down=()=>{if(!paused){held.add(k);b.classList.add('active');}},up=()=>{held.delete(k);b.classList.remove('active');};
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down();};
 for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,up);
 b.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();down();}};
 b.onkeyup=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();up();}};
}
addEventListener('keydown',e=>{if(document.activeElement===canvas&&['KeyW','KeyA','KeyD','Space'].includes(e.code)){e.preventDefault();if(!paused)keys.add(e.code);}});
addEventListener('keyup',e=>keys.delete(e.code));canvas.addEventListener('blur',()=>keys.clear());addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
$('narrate').onclick=()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(document.querySelector('.lead').textContent+' '+document.querySelector('.hint').textContent));}};
$('export').onclick=()=>{const data={trainingOnly:true,scenario:run.scenario,status:run.status,ticks:run.ticks,minMargin:Number.isFinite(run.minMargin)?run.minMargin:null,hit:run.hit,sweep:run.sweep,sweepVisits:run.sweepVisits,maxSweepVisits:run.maxSweepVisits,gateScreen:run.gateScreen,gateVisits:run.gateVisits,maxGateVisits:run.maxGateVisits};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='blueback-yard-result.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function resize(){if(ready)renderer.setSize(Math.max(1,canvas.clientWidth),Math.max(1,canvas.clientHeight),false);}
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();scene.background=new THREE.Color(0xb6c8ce);camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,250);
 scene.add(new THREE.HemisphereLight(0xe6f5ff,0x6d8077,2.0));const sun=new THREE.DirectionalLight(0xffefd4,2.5);sun.position.set(-30,65,20);scene.add(sun);setupStatic();
 ready=true;$('graphics').textContent='3D renderer ready';new ResizeObserver(resize).observe(canvas);resize();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();ready=false;$('graphics').textContent='Graphics interrupted';$('start').disabled=true;$('pause').disabled=true;});
 canvas.addEventListener('webglcontextrestored',()=>{ready=true;last=performance.now();resize();$('graphics').textContent='3D renderer ready';$('start').disabled=run.status!=='READY';$('pause').disabled=run.status!=='RUNNING';});
}catch{$('graphics').textContent='3D unavailable on this device';}
reset();
function frame(now){
 const d=(now-last)/1000;last=now;
 if(ready){
  if(!paused&&run.status==='RUNNING'){const k=c=>keys.has(c)||held.has(c);advanceYard(run,{throttle:k('KeyW')?1:0,steer:Number(k('KeyD'))-Number(k('KeyA')),brake:k('Space')},d);metric();stopText();}
  pose();renderer.render(scene,camera);canvas.dataset.drawCalls=renderer.info.render.calls;canvas.dataset.triangles=renderer.info.render.triangles;
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
