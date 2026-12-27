import * as THREE from './three.module.js';
import {buildDumpRig,setDumpView} from './cdl-rig-view.js';
import {DUMP_ZONE,inDumpZone} from './simkit-dump.js';
import {createPractice,command,stepPractice,objective,DT} from './dump-practice-core.js';
const $=id=>document.getElementById(id),canvas=$('view');
const btns=[...document.querySelectorAll('[data-input]')],keys=new Set(),pointers=new Map(),pulses=new Map();
const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'reverse',ArrowDown:'reverse',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brake',KeyU:'raise',KeyJ:'lower'};
let p=createPractice(true),renderer,scene,camera,rig,obstruction,pile,angle=-2.1,paused=false,ready=false,acc=0,last=performance.now(),lastUI=0;
const prior=new Float64Array(9);prior.fill(NaN);
const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function box(w,h,d,x,y,z,color){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.86}));mesh.position.set(x,y,z);scene.add(mesh);return mesh;}
function init(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9cbacb);scene.fog=new THREE.Fog(0x9cbacb,85,180);camera=new THREE.PerspectiveCamera(49,1,.1,220);
 scene.add(new THREE.HemisphereLight(0xe2f1ff,0x746d58,2));const sun=new THREE.DirectionalLight(0xffecd5,2.5);sun.position.set(-22,34,12);scene.add(sun);
 box(110,.25,130,0,-.15,18,0x6f766a);box(18,.05,100,0,-.015,20,0x575b58);
 for(const x of [-8.5,8.5])box(.12,.025,86,x,.018,20,0xf0e0ab);
 for(let z=-15;z<30;z+=6)box(.14,.025,3,0,.025,z,0xf1e6cd);
 const {x,z,halfX,halfZ}=DUMP_ZONE;
 box(halfX*2,.05,halfZ*2,x,.035,z,0x597d6a);for(const dx of [-halfX,halfX])box(.24,.09,halfZ*2,x+dx,.08,z,0xe3c057);
 for(const dz of [-halfZ,halfZ])box(halfX*2,.09,.24,x,.08,z+dz,0xe3c057);
 for(let i=0;i<5;i++)box(.42,.045,.42,-2+i,.075,z-1,0xf1e6cd);
 // Fictional removable overhead training obstruction. No model of actual infrastructure.
 obstruction=box(12,.65,.74,0,5.3,z,0xd59142);for(const sx of [-1,1]){const pillar=box(.3,5.6,.3,sx*5.8,2.8,z,0x5f656b);scene.remove(pillar);obstruction.attach(pillar);}
 rig=buildDumpRig();scene.add(rig);
 pile=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:0x8c704d,roughness:.95});for(let i=0;i<21;i++){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(.54,0),mat);m.position.set(Math.sin(i*2.4)*(i%4)*.48,.22+(i%3)*.15,Math.cos(i*2.4)*(i%5)*.34);pile.add(m);}scene.add(pile);
 ready=true;$('graphics').textContent='3D workspace ready';new ResizeObserver(resize).observe(canvas);resize();
}
function resize(){if(!ready)return;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw(true);}
function clearInput(){keys.clear();pointers.clear();pulses.clear();for(const b of btns)b.setAttribute('aria-pressed','false');}
function input(){
 const pointerInputs=new Set(pointers.values());
 const active=k=>keys.has(k)||pointerInputs.has(k)||(pulses.get(k)||0)>p.tick;
 for(const b of btns){const pressed=String(active(b.dataset.input));if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);}
 return {throttle:(active('forward')?1:0)-(active('reverse')?1:0),steer:(active('left')?1:0)-(active('right')?1:0),brake:active('brake'),raise:active('raise'),lower:active('lower')};
}
function ui(){
 const s=p.truck;$('objective').textContent=objective(p);$('speed').textContent=Math.abs(s.speed).toFixed(1);$('bed').textContent=(s.bed*180/Math.PI).toFixed(1);$('payload').textContent=(s.payload*100).toFixed(0);
 $('state').textContent=(s.parking?'Parking secured':'Parking released')+' · '+(inDumpZone(s)?'Inside bay':'Outside bay')+'\n'+(p.overhead?'Overhead obstruction present':'Overhead clear')+' · '+(s.clearance?'Bay verified':'Not verified')+'\nDistance: '+s.distance.toFixed(1)+' model m';
 $('parking').textContent=s.parking?'Release parking hold':'Apply parking hold'; const locked=!ready||paused||s.completed;
 for(const b of [...btns,$('parking'),$('clear'),$('verify')])b.disabled=locked;
 $('pause').disabled=!ready||s.completed;
 if(s.hold&&$('feedback').textContent!==s.hold)$('feedback').textContent=s.hold;
}
function draw(force=false){
 if(!ready)return;const s=p.truck;
 // Idle/paused scenes need no extra GPU work. Preserve every actual model or camera change.
 const values=[s.x,s.z,s.yaw,s.bed,s.payload,+s.gate,+p.overhead,p.discharged,angle];
 if(!force&&values.every((v,i)=>v===prior[i]))return;
 prior.set(values);rig.position.set(s.x,0,s.z);rig.rotation.y=s.yaw;setDumpView(rig,s);obstruction.visible=p.overhead;pile.visible=p.discharged>0;pile.scale.setScalar(Math.max(.03,Math.cbrt(p.discharged)));pile.position.set(s.x-Math.sin(s.yaw)*4.2,0,s.z-Math.cos(s.yaw)*4.2);
 const a=angle+s.yaw,focusY=2.2+(motion?0:.6*s.bed);camera.position.set(s.x+Math.sin(a)*17,10.2,s.z+Math.cos(a)*17);camera.lookAt(s.x,focusY,s.z+2);renderer.render(scene,camera);
}
function reset(){clearInput();p=createPractice($('scenario').value==='blocked');acc=0;paused=false;$('pause').textContent='Pause';$('feedback').textContent='Ready.';ui();draw();}
function frame(now){const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(ready&&!paused&&!p.truck.completed){acc+=dt;let steps=0;while(acc>=DT&&steps++<6){stepPractice(p,input());acc-=DT;}if(p.truck.completed)clearInput();}if(now-lastUI>120){ui();lastUI=now;}draw();requestAnimationFrame(frame);}
function doCommand(c){if(!ready||paused)return;command(p,c);ui();draw();}
$('parking').onclick=()=>doCommand('parking');$('clear').onclick=()=>doCommand('clear');$('verify').onclick=()=>doCommand('verify');
$('reset').onclick=reset;$('pause').onclick=()=>{paused=!paused;acc=0;clearInput();$('pause').textContent=paused?'Resume':'Pause';$('feedback').textContent=paused?'Practice paused.':'Practice resumed.';ui();};
$('orbit-left').onclick=()=>{angle-=.4;draw()};$('orbit-right').onclick=()=>{angle+=.4;draw()};
$('narrate').onclick=()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(objective(p)));}else $('feedback').textContent='Narration unavailable; read the current task.';};
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({lab:'dump',trainingOnly:true,...p},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='blueback-dump-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
for(const b of btns){const k=b.dataset.input;b.setAttribute('aria-pressed','false');b.onpointerdown=e=>{if(b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k);};for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>pointers.delete(e.pointerId));b.onclick=e=>{if(e.detail===0&&!b.disabled)pulses.set(k,p.tick+15);};}
addEventListener('keydown',e=>{if(!ready||paused||!keyMap[e.code]||['SELECT','BUTTON','INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;e.preventDefault();keys.add(keyMap[e.code]);});
addEventListener('keyup',e=>keys.delete(keyMap[e.code]));
function suspend(){clearInput();paused=true;acc=0;$('pause').textContent='Resume';ui();}
addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
try{init();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;clearInput();$('graphics').textContent='3D interrupted — reload to resume';ui();});}catch(e){$('graphics').textContent='3D renderer unavailable on this device.';}
reset();requestAnimationFrame(frame);
