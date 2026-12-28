import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,M,createRun,command,insertBarrier,canInsert,step,eligible,record,gap,report,dropSignal,sensorAge,sensorStatus} from './construction-core.js';
const $=s=>document.querySelector(s),canvas=$('#view'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const controls=['advance','reverse','brake','fault','dropSignal','record','reset','export','overview','detail'].map(x=>$('#'+x));
const instruction='Advance, brake and stop in the marked bay. Record only when stationary. Try the virtual barrier or sensor signal dropout in a separate run.';
let s=createRun(),scene,camera,renderer,cart,barrier,marker,sensorLens,sensorBeam,observer,detail=false,ready=false,active=!document.hidden,raf=0,last=0,acc=0,lastUI=0,dirty=true,wheels=[];
const msg=v=>{const e=$('#feedback');if(e.textContent!==v)e.textContent=v;};
function ui(){
 $('#position').textContent=s.x.toFixed(3);$('#velocity').textContent=s.v.toFixed(3);$('#command').textContent=['Reverse','Brake','Advance'][s.command+1];$('#gap').textContent=s.barrier?gap(s).toFixed(3):'—';
 $('#barrierState').textContent=s.contact?'Guard contact':s.interlock?'Latched stop':s.barrier?'Barrier inserted':'Clear';$('#barrierState').classList.toggle('danger',s.interlock);
 $('#bay').textContent=s.x>=M.bayMin&&s.x<=M.bayMax?(s.v===0?'Stopped in bay':'Moving in bay'):'Outside bay';
 for(const id of ['advance','reverse','brake'])$('#'+id).disabled=!ready||s.interlock||s.complete||(!s.sensor.connected&&id!=='brake');
 $('#sensorState').textContent=sensorStatus(s);$('#sensorState').classList.toggle('danger',!s.sensor.connected);
 $('#sampleSequence').textContent=String(s.sensor.sequence);$('#sampleAge').textContent=sensorAge(s).toFixed(3);
 $('#sampleGap').textContent=s.sensor.gap===null?'—':s.sensor.gap.toFixed(3);
 $('#dropSignal').disabled=!ready||s.complete||s.interlock||!s.sensor.connected;
 $('#fault').disabled=!ready||!canInsert(s);$('#record').disabled=!ready||!eligible(s);
 for(const id of ['reset','export','overview','detail'])$('#'+id).disabled=!ready;
 $('#objective').textContent=s.complete?'Observation recorded — exercise complete.':s.interlock?(s.faultReason==='sensor-stale'?'Synthetic measurement stale. Brake latched; reset to retry.':'Interlock latched. Reset for a new run.'):!s.sensor.connected?'Signal interrupted; watch simulated sample age and braking.':s.barrier?'Barrier inserted. Advance to observe the model stop.':instruction;
}
const mat=(color,roughness=.65,metalness=.12)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(parent,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
function cyl(parent,r,len,x,y,z,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,20),m);o.position.set(x,y,z);o.rotation.x=Math.PI/2;parent.add(o);return o;}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xb0c0c2);camera=new THREE.PerspectiveCamera(40,1,.05,80);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 scene.add(new THREE.HemisphereLight(0xe6f5ff,0x5d594d,2));const key=new THREE.DirectionalLight(0xffe6c0,2.6);key.position.set(-4,7,4);scene.add(key);const fill=new THREE.DirectionalLight(0xb9defb,1);fill.position.set(4,3,-4);scene.add(fill);
 const base=mat(0x758282,.88),rail=mat(0x64747b,.36,.56),black=mat(0x253039,.65,.26),deck=mat(0x386e79,.45,.27),orange=mat(0xb97332,.55),green=mat(0x357854,.78);
 box(scene,8,.22,4.8,0,-.11,0,base);box(scene,M.bayMax-M.bayMin+.9,.012,1.42,(M.bayMin+M.bayMax)/2,.007,0,green);
 for(let i=0;i<12;i++){const x=M.bayMin-.43+i*.13;if(x>M.bayMax+.43)break;for(let z of [-.64,.64])box(scene,.075,.018,.055,x,.021,z,mat(0xc5dfbf));}
 for(let z of [-.34,.34]){box(scene,7.12,.06,.085,-.05,.06,z,rail);for(let x=-3.4;x<=3.4;x+=.4)box(scene,.065,.035,.18,x,.025,z,black);}
 for(let x=-3;x<=3;x+=.25)box(scene,.015,.015,.15,x,.014,.84,black);
 for(let x of [-3.54,3.44])box(scene,.12,.36,.96,x,.18,0,orange);
 cart=new THREE.Group();scene.add(cart);cart.position.x=s.x;
 box(cart,.90,.105,.79,0,.35,0,deck);box(cart,.83,.035,.7,0,.42,0,rail);
 for(let x of [-.395,.395])box(cart,.11,.14,.80,x,.37,0,orange);
 for(let x of [-.28,.28]){
  cyl(cart,.055,.80,x,.23,0,rail);
  for(let z of [-.34,.34]){const pivot=new THREE.Group();pivot.position.set(x,.23,z);cart.add(pivot);
   cyl(pivot,M.wheelR,.11,0,0,0,black);cyl(pivot,.085,.12,0,0,0,rail);box(pivot,.022,.19,.128,0,0,0,orange);wheels.push(pivot);}
 }
 // Original simplified sensor pod; beam is a symbolic signal, not measured range.
 box(cart,.105,.15,.22,.43,.48,0,black);box(cart,.036,.105,.15,.492,.48,0,rail);
 sensorLens=mat(0x65d7ac,.24,.2);sensorLens.emissive.setHex(0x258c62);sensorLens.emissiveIntensity=.55;
 box(cart,.022,.062,.105,.515,.48,0,sensorLens);
 sensorBeam=box(cart,.52,.026,.032,.78,.48,0,new THREE.MeshBasicMaterial({color:0x6ae1b7,transparent:true,opacity:.7,depthWrite:false}));
 // Original assets retained as non-interactive site context and obstacle.
 const scaffold=model({model:'scaffold'});scaffold.scale.setScalar(.54);scaffold.position.set(-2.2,0,-1.5);scene.add(scaffold);
 const crate=model({model:'crate'});crate.scale.setScalar(.5);crate.position.set(2.7,0,-1.5);scene.add(crate);
 const sign=model({model:'sign'});sign.scale.setScalar(.56);sign.position.set(.7,0,-1.55);scene.add(sign);
 barrier=model({model:'barrier'});barrier.rotation.y=Math.PI/2;barrier.scale.set(.58,1,.48/.49);barrier.position.set(M.barrierX,0,0);scene.add(barrier);
 marker=mat(0x556b66,.6);box(scene,.26,.38,.25,3.5,.19,-.9,black);box(scene,.21,.12,.26,3.5,.38,-.9,marker);
 observer=new ResizeObserver(()=>{if(ready)resize();});observer.observe(canvas);resize();
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function draw(){
 cart.position.x=s.x;for(const wheel of wheels)wheel.rotation.z=-s.travel/M.wheelR;
 sensorBeam.visible=s.sensor.connected&&!s.interlock;
 sensorLens.color.setHex(s.sensor.connected?0x65d7ac:s.sensor.latchTime===null?0xeca74b:0x9b3131);
 sensorLens.emissive.setHex(s.sensor.connected?0x258c62:s.sensor.latchTime===null?0x885a1a:0x5a1a1a);
 barrier.visible=s.barrier;marker.color.setHex(s.interlock?0xbd493b:s.barrier?0xe7ab40:0x449b6d);
 const p=camera.aspect<.9?1.45:1;
 if(detail){camera.position.set(s.x+2.5*p,2.8*p,4.6*p);camera.lookAt(s.x+.35,.25,0);}
 else{camera.position.set(3.9*p,6.4*p,9.5*p);camera.lookAt(0,.2,-.25);}
 renderer.render(scene,camera);dirty=false;
}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 const moving=s.v!==0||s.command!==0;
 const aging=!s.sensor.connected&&s.sensor.latchTime===null;
 if(active&&!s.complete&&(moving||aging)){
  acc+=elapsed;let count=0;
  while(acc>=DT&&count++<6){
   const was=s.interlock;
   if(!step(s)){unavailable('Simulation state invalid — practice credit disabled. Reload to retry.');return;}
   if(!was&&s.interlock)msg(s.contact?'Travel guard engaged — no credit.':s.faultReason==='sensor-stale'?'Synthetic measurement expired; braking.':'Virtual barrier interlock engaged; braking.');
   acc-=DT;
  }
  if(!reduced.matches||s.v===0)dirty=true;
 }else acc=0;
 if(t-lastUI>100){ui();if(s.interlock&&s.v===0&&!s.complete)msg(s.contact?'Travel guard stopped trolley — no credit.':s.faultReason==='sensor-stale'?'Stale synthetic signal stopped trolley — reset to retry.':'Interlock stopped trolley; reset to retry.');lastUI=t;if(reduced.matches&&active&&(moving||aging))dirty=true;}if(dirty)draw();
}
function unavailable(reason='Practice credit is disabled without a working 3D scene. Reload to retry.'){ready=false;cancelAnimationFrame(raf);observer?.disconnect();controls.forEach(b=>b.disabled=true);$('#graphics').textContent='3D workspace unavailable';msg(reason);}
try{build();ready=true;resize();draw();$('#graphics').textContent='3D workspace ready';ui();raf=requestAnimationFrame(loop);}catch{unavailable();}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
function pause(){active=false;if(!s.interlock)command(s,0);last=acc=0;}
window.addEventListener('blur',pause);const resume=()=>{active=!document.hidden&&document.hasFocus();last=acc=0;};window.addEventListener('focus',resume);document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());reduced.addEventListener('change',()=>dirty=true);
function drive(d){if(ready&&command(s,d)){msg(d===0?'Braking miniature trolley.':d===1?'Advancing miniature trolley.':'Reversing miniature trolley.');dirty=true;ui();}}
$('#advance').onclick=()=>drive(1);$('#reverse').onclick=()=>drive(-1);$('#brake').onclick=()=>drive(0);
$('#fault').onclick=()=>{if(ready&&insertBarrier(s)){dirty=true;ui();msg('Virtual barrier inserted; interlock will latch on approach.');}};
$('#dropSignal').onclick=()=>{if(ready&&dropSignal(s)){dirty=true;ui();msg('Synthetic signal interrupted. Last measurement retained.');}};
$('#record').onclick=()=>{if(ready&&record(s)){dirty=true;ui();msg('Completed classroom observation. Not a professional qualification.');}};
$('#reset').onclick=()=>{if(ready){s=createRun();last=acc=0;dirty=true;ui();msg('New miniature workspace.');}};
$('#overview').onclick=()=>{detail=false;dirty=true;};$('#detail').onclick=()=>{detail=true;dirty=true;};
$('#narrate').onclick=()=>{msg(instruction);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instruction));}};
$('#export').onclick=()=>{if(!ready)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report(s),null,2)],{type:'application/json'}));a.href=url;a.download='construction-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
