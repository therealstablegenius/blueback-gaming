import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,MODEL,createRun,setWind,connect,injectFault,canRecord,record,step,kinetic,report,ledgerConsistent} from './wind-core.js';
const $=s=>document.querySelector(s),canvas=$('#view'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let run=createRun(),scene,camera,renderer,rotor,lamp,marker,detail=false,ready=false,active=!document.hidden,raf=0,last=0,acc=0,lastUI=0,dirty=true,observer;
const buttons=['wind','load','fault','record','reset','export','overview','detail'].map(x=>$('#'+x));
const words='Choose synthetic airflow, connect the lamp, and collect 15 joules in the virtual model. Inject the fictional fault and watch the rotor slow; latch the fictional model when it reaches the classroom near-stop threshold.';
const msg=s=>$('#feedback').textContent=s;
function ui(){
 const intact=ledgerConsistent(run);
 $('#windValue').textContent=run.wind;$('#wind').value=run.wind;
 $('#rpm').textContent=(run.omega*60/(2*Math.PI)).toFixed(2);$('#power').textContent=run.electricPower.toFixed(1);
 $('#energy').textContent=run.electric.toFixed(1);$('#kinetic').textContent=kinetic(run).toFixed(4);
 $('#holdLoss').textContent=run.holdLoss.toFixed(3);$('#latchLoss').textContent=run.latchLoss.toFixed(4);$('#holdState').textContent=!intact?'Model integrity hold':run.complete?'Latched at rest':run.fault?'Virtual hold slowing rotor':'Open';
 $('#progress').value=run.electric;$('#load').textContent=run.connected?'Disconnect lamp':'Connect lamp';$('#load').setAttribute('aria-pressed',String(run.connected));
 $('#wind').disabled=$('#load').disabled=$('#fault').disabled=!ready||!intact||run.fault||run.complete;
 $('#record').disabled=!ready||!canRecord(run);
 $('#reset').disabled=$('#export').disabled=$('#overview').disabled=$('#detail').disabled=!ready;
 $('#objective').textContent=!intact?'Model energy ledger does not close. No latch credit. Reset to retry.':run.complete?'Model latched at rest — exercise complete.':run.fault?(run.electric<MODEL.energyGoal?'Virtual hold active before energy goal. Reset to retry.':'Virtual hold active. Wait for the classroom near-stop threshold, then latch the model.'):words;
}
const mat=(color,roughness=.65,metalness=.08)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xa9c1cb);
 camera=new THREE.PerspectiveCamera(40,1,.05,80);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene.add(new THREE.HemisphereLight(0xe3f3ff,0x525d52,2.3));const key=new THREE.DirectionalLight(0xffe6c2,2.7);key.position.set(-4,9,-7);scene.add(key);
 const turbine=model({model:'turbine'});turbine.scale.setScalar(MODEL.radius/2.755);turbine.position.set(-.48,.12,0);scene.add(turbine);rotor=turbine.userData.fan;
 // Existing Blueback tower/nacelle/blades, original hub overlay and teaching pedestal.
 // Refine only this instance's three original blade meshes with an original
 // tapered teaching profile. Same nominal radial span and node transforms.
 for(const blade of [...rotor.children]){
  if(!blade.isMesh)continue;
  const sh=new THREE.Shape();sh.moveTo(-.14,-1.325);sh.lineTo(.14,-1.325);sh.lineTo(.23,-.56);sh.lineTo(.14,.72);sh.quadraticCurveTo(.08,1.325,.015,1.325);sh.lineTo(-.045,1.26);sh.lineTo(-.15,.45);sh.lineTo(-.19,-.5);sh.closePath();
  blade.geometry.dispose();blade.geometry=new THREE.ExtrudeGeometry(sh,{depth:.055,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,steps:1});blade.geometry.translate(0,0,-.0275);
  blade.material.roughness=.43;
 }
 const hub=new THREE.Mesh(new THREE.SphereGeometry(.30,24,16),mat(0xbbc6c8,.34,.3));hub.scale.z=.7;hub.position.z=-.10;rotor.add(hub);
 // Original miniature model linkage: roof/nacelle front lies +.12 along rotor-local z.
 // The hub ends at +.11; seat a rotating shaft in the existing hub and meet the
 // stationary face. An independent stationary collar has an open radial bore.
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.075,24),mat(0x65737b,.31,.55));
 shaft.name='wind-rotating-shaft';shaft.rotation.x=Math.PI/2;shaft.position.z=.0825;rotor.add(shaft);
 const collar=new THREE.Mesh(new THREE.TorusGeometry(.135,.012,10,28),mat(0x394b55,.43,.38));
 collar.name='wind-stationary-collar';collar.position.copy(rotor.position);collar.position.z+=.126;turbine.add(collar);
 box(5.6,.20,3.5,0,.0,0,mat(0x69777e,.85));
 box(1.35,.13,1.35,-.48,.13,0,mat(0x364b54,.52,.25));
 for(let x=-2.5;x<=2.5;x+=.5)box(.024,.014,3.1,x,.111,0,mat(0x9caeb0,.8));
 box(.88,.45,.64,1.75,.34,-.4,mat(0x253c4a,.4,.3));lamp=mat(0xf5d48f,.22);lamp.emissive.setHex(0xffc96d);lamp.emissiveIntensity=0;
 box(.62,.28,.12,1.75,.39,-.77,lamp);
 const cable=mat(0x29353a,.7);box(1.82,.042,.045,.61,.13,-.2,cable);
 marker=mat(0x7c9c94,.35);marker.emissive.setHex(0xbd453c);marker.emissiveIntensity=0;box(.26,.25,.09,1.75,.7,-.66,marker);
 observer=new ResizeObserver(()=>{if(!ready)return;resize();});observer.observe(canvas);resize();
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function draw(){
 rotor.rotation.z=reduced.matches?0:run.theta;
 lamp.color.setHex(run.electricPower>.1?0xf5d48f:0x464c43);lamp.emissiveIntensity=Math.min(2.5,run.electricPower/25);marker.emissive.setHex(run.complete?0x41a985:0xbd453c);marker.color.setHex(run.complete?0x93e7c2:0x7c9c94);marker.emissiveIntensity=run.fault?1.3:0;
 const portrait=camera.aspect<.85?1.5:1;
 if(detail){camera.position.set(3.5*portrait,3.0,-5.8*portrait);camera.lookAt(-.45,2.3,0);}else{camera.position.set(5.5*portrait,3.6,-7.5*portrait);camera.lookAt(0,1.52,0);}
 renderer.render(scene,camera);dirty=false;
}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 if(active&&!run.complete&&ledgerConsistent(run)&&(run.wind||run.omega)){acc+=elapsed;let count=0;while(acc>=DT&&count++<6){step(run);acc-=DT;}if(!reduced.matches)dirty=true;}else acc=0;
 if(t-lastUI>120){ui();lastUI=t;if(reduced.matches&&active&&!run.complete&&ledgerConsistent(run)&&(run.wind||run.omega))dirty=true;}if(dirty)draw();
}
function unavailable(){ready=false;cancelAnimationFrame(raf);observer?.disconnect();buttons.forEach(b=>b.disabled=true);$('#graphics').textContent='3D workspace unavailable';msg('No practice credit is available without the 3D scene. Reload to retry.');}
try{build();ready=true;resize();draw();$('#graphics').textContent='3D workspace ready';ui();raf=requestAnimationFrame(loop);}catch{unavailable();}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
function changeVisibility(){active=!document.hidden&&document.hasFocus();last=0;acc=0;}
window.addEventListener('blur',()=>{active=false;last=acc=0;});window.addEventListener('focus',changeVisibility);document.addEventListener('visibilitychange',changeVisibility);
reduced.addEventListener('change',()=>dirty=true);
$('#wind').oninput=e=>{if(ready&&setWind(run,Number(e.target.value))){dirty=true;ui();}};
$('#load').onclick=()=>{if(ready&&connect(run,!run.connected)){msg(run.connected?'Virtual lamp connected.':'Virtual lamp disconnected.');dirty=true;ui();}};
$('#fault').onclick=()=>{if(ready&&injectFault(run)){msg('Fictional HOLD: airflow and electrical load inhibited; rotor decays in the model.');dirty=true;ui();}};
$('#record').onclick=()=>{if(ready&&record(run)){msg('Virtual latch absorbed the remaining rotor energy. This is not a real clearance.');dirty=true;ui();}};
$('#reset').onclick=()=>{if(ready){run=createRun();last=acc=0;ui();dirty=true;msg('New virtual run.');}};
$('#overview').onclick=()=>{detail=false;dirty=true;};$('#detail').onclick=()=>{detail=true;dirty=true;};
$('#narrate').onclick=()=>{msg(words);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(words));}};
$('#export').onclick=()=>{if(!ready)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(report(run),null,2)],{type:'application/json'}));a.href=u;a.download='wind-room-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();});

window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
