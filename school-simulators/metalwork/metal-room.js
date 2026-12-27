import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,MODEL,createRun,setTarget,injectFault,eligible,record,step,residual,report} from './metal-core.js';
const $=s=>document.querySelector(s),canvas=$('#view'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const controls=['gap','touch','separate','fault','record','reset','export','overview','detail'].map(x=>$('#'+x));
const instruction='Slide the receiving sample into contact. Observe at least 2.5 model energy units, then fully separate and record. A virtual sensor fault invalidates the run.';
let state=createRun(),scene,camera,renderer,receiver,sourceStrip,receiverStrip,marker,observer,detail=false,ready=false,active=!document.hidden,raf=0,last=0,acc=0,lastUI=0,dirty=true;
const msg=s=>$('#feedback').textContent=s;
function ui(){
 $('#target').textContent=state.target.toFixed(2);$('#gap').value=state.target;$('#actual').textContent=state.gap.toFixed(2);
 $('#contact').textContent=state.fault?'Virtual fault':state.gap===0?'Contact':'Separated';
 $('#a').textContent=state.a.toFixed(3);$('#b').textContent=state.b.toFixed(3);$('#energy').textContent=state.transfer.toFixed(3);$('#balance').textContent=residual(state).toExponential(1);$('#progress').value=state.transfer;
 for(const id of ['gap','touch','separate','fault'])$('#'+id).disabled=!ready||state.fault||state.complete;
 $('#record').disabled=!ready||!eligible(state);
 for(const id of ['reset','export','overview','detail'])$('#'+id).disabled=!ready;
 $('#objective').textContent=state.complete?'Observation recorded — exercise complete.':state.fault?'Virtual fault: transfer inhibited, retracting. Reset to retry.':instruction;
}
const mat=(color,roughness=.55,metalness=.16)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(parent,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
const cold=new THREE.Color(0x347cb2),warm=new THREE.Color(0xd9a14c),color=new THREE.Color();
function bevelBlock(parent,w,h,d,x,y,z,material){
 const b=.025,sh=new THREE.Shape();sh.moveTo(-w/2+b,-d/2+b);sh.lineTo(w/2-b,-d/2+b);sh.lineTo(w/2-b,d/2-b);sh.lineTo(-w/2+b,d/2-b);sh.closePath();
 const geo=new THREE.ExtrudeGeometry(sh,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,steps:1});
 geo.center();geo.rotateX(-Math.PI/2);geo.computeBoundingBox();const size=geo.boundingBox.getSize(new THREE.Vector3());geo.scale(w/size.x,h/size.y,d/size.z);
 const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o;
}
function sample(parent,x,steel,strip,rail){
 const g=new THREE.Group();g.position.set(x,0,0);parent.add(g);
 bevelBlock(g,.9,.26,.72,0,.55,0,steel);
 box(g,.70,.045,.52,0,.70,0,mat(0xabb6b7,.39,.4));
 // Original nonweapon decorative motif: shallow rounded disc and four corner studs.
 const disk=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.025,32),mat(0x4c656a,.48,.4));disk.position.set(0,.74,0);g.add(disk);
 for(const x of [-.27,.27])for(const z of [-.21,.21]){const n=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.025,12),rail);n.position.set(x,.74,z);g.add(n);}
 box(g,.64,.11,.022,0,.56,.372,strip);return g;
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xa7b8bc);camera=new THREE.PerspectiveCamera(39,1,.05,70);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 scene.add(new THREE.HemisphereLight(0xe8f6ff,0x626159,2.0));const key=new THREE.DirectionalLight(0xffe7c6,2.8);key.position.set(-4,6,4);scene.add(key);const fill=new THREE.DirectionalLight(0xc1e0ef,1.0);fill.position.set(4,3,-3);scene.add(fill);
 const dark=mat(0x293c47,.65,.35),steel=mat(0x849198,.37,.40),rail=mat(0x586c74,.38,.65);
 box(scene,5.0,.24,3.6,0,0,0,mat(0x667170,.85));box(scene,4.1,.20,1.28,0,.22,0,dark);
 for(const z of [-.46,.46]){
  box(scene,3.75,.065,.12,0,.36,z,rail);
  for(const x of [-1.75,-1.15,-.55,.05,.65,1.25,1.75]){const bolt=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.025,8),mat(0xb0b9ba,.52,.5));bolt.position.set(x,.405,z);scene.add(bolt);}
 }
 // Rail spacing and sample centers correspond to solid contact faces; no intersection.
 box(scene,.98,.055,.82,-.55,.39,0,rail);box(scene,.96,.04,.77,-.55,.42,0,dark);
 sourceStrip=mat(0xb1b1b1,.58,.02);receiverStrip=mat(0xb1b1b1,.58,.02);
 sample(scene,-.55,steel,sourceStrip,rail);receiver=sample(scene,.35+state.gap,steel,receiverStrip,rail);
 box(receiver,.96,.065,.79,0,.39,0,rail);
 // Existing Blueback anvil, retained as cold workshop display. No strike tool.
 const anvil=model({model:'anvil'});anvil.scale.setScalar(.66);anvil.position.set(-1.5,.12,-1.12);scene.add(anvil);
 box(scene,.72,.38,.46,1.55,.32,-1.05,dark);marker=mat(0x6f8d88,.48,.02);box(scene,.43,.20,.035,1.55,.41,-.806,marker);
 for(let x=-1.8;x<=1.8;x+=.3)box(scene,.012,.012,.10,x,.329,.64,rail);
 observer=new ResizeObserver(()=>{if(ready)resize();});observer.observe(canvas);resize();
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function draw(){
 receiver.position.x=.35+state.gap;sourceStrip.color.copy(color.copy(cold).lerp(warm,state.a));receiverStrip.color.copy(color.copy(cold).lerp(warm,state.b));marker.color.setHex(state.fault?0xa9433a:state.gap===0?0x2f916c:0x6f8d88);
 const p=camera.aspect<.85?1.38:1;camera.zoom=detail?1.03:1.19;camera.updateProjectionMatrix();
 if(detail){camera.position.set(1.6*p,2.5*p,4.4*p);camera.lookAt(.25,.5,0);}else{camera.position.set(5.0*p,3.8*p,6.8*p);camera.lookAt(0,.35,0);}
 renderer.render(scene,camera);dirty=false;
}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 const moving=state.gap!==state.target,flow=state.gap===0&&state.target===0&&!state.fault&&state.a-state.b>1e-8;
 if(active&&!state.complete&&(moving||flow)){acc+=elapsed;let count=0;while(acc>=DT&&count++<6){step(state);acc-=DT;}if(!reduced.matches||state.gap===state.target&&state.gap!==0)dirty=true;}else acc=0;
 if(t-lastUI>100){ui();lastUI=t;if(reduced.matches&&active&&!state.complete&&(moving||flow))dirty=true;}
 if(dirty)draw();
}
function unavailable(){ready=false;cancelAnimationFrame(raf);observer?.disconnect();controls.forEach(b=>b.disabled=true);$('#graphics').textContent='3D workspace unavailable';msg('Practice credit is disabled without a working 3D scene. Reload to retry.');}
try{build();ready=true;resize();draw();$('#graphics').textContent='3D workspace ready';ui();raf=requestAnimationFrame(loop);}catch{unavailable();}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
function changeVisibility(){active=!document.hidden&&document.hasFocus();last=acc=0;}
window.addEventListener('blur',()=>{active=false;last=acc=0;});window.addEventListener('focus',changeVisibility);document.addEventListener('visibilitychange',changeVisibility);reduced.addEventListener('change',()=>dirty=true);
function target(value){if(ready&&setTarget(state,value)){dirty=true;ui();}}
$('#gap').oninput=e=>target(Number(e.target.value));$('#touch').onclick=()=>{target(0);msg('Receiver moving toward contact.');};$('#separate').onclick=()=>{target(MODEL.maxGap);msg('Receiver retracting.');};
$('#fault').onclick=()=>{if(ready&&injectFault(state)){last=acc=0;msg('Fictional sensor fault — no credit; no further transfer.');dirty=true;ui();}};
$('#record').onclick=()=>{if(ready&&record(state)){msg('Completed classroom observation. Not a professional qualification.');dirty=true;ui();}};
$('#reset').onclick=()=>{if(ready){state=createRun();last=acc=0;dirty=true;ui();msg('New cold-prop observation.');}};
$('#overview').onclick=()=>{detail=false;dirty=true;};$('#detail').onclick=()=>{detail=true;dirty=true;};
$('#narrate').onclick=()=>{msg(instruction);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instruction));}};
$('#export').onclick=()=>{if(!ready)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report(state),null,2)],{type:'application/json'}));a.href=url;a.download='metalwork-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
