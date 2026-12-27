import * as THREE from '../three.module.js';
import {solo} from '../motor-pool.js';
import {SCENARIOS,LAST,getFrame,cameraPose,createReplayScene} from './simkit-atc-replay-model.js';
const $=id=>document.getElementById(id),canvas=$('board'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const low=matchMedia('(max-width: 760px)').matches||motion.matches;
let scenario='complete',view='oblique',time=0,playing=false,raf=0,previous=0,frames=0,renderer=null,scene=null,camera=null,model=null,ready=false;
const records=new Map(),answers=[...document.querySelectorAll('[data-answer]')];
for(const s of SCENARIOS){const o=document.createElement('option');o.value=s.id;o.textContent=s.label;$('scenario').append(o);}
function sync(){
 const step=Math.floor(time),f=getFrame(scenario,step),key=scenario+':'+step;
 $('step-label').textContent=(step+1)+' / 7';$('seek').value=step;
 const evidence='Amber: '+(f.amber?'record present':'no record')+'. Azure: '+(f.azure?'record present':'no record')+'. '+(f.note||'');
 if($('evidence').textContent!==evidence)$('evidence').textContent=evidence;
 $('scenario-description').textContent=SCENARIOS.find(s=>s.id===scenario).description;
 $('prev').disabled=step===0;$('next').disabled=step===LAST;
 $('view').disabled=!ready;document.querySelector('.legend').hidden=!ready;$('play').disabled=!ready||motion.matches;$('play').textContent=playing?'Pause replay':time===LAST?'Replay':'Play replay';
 $('motion-note').textContent=motion.matches?'Reduced motion: use Previous, Next, or the sample slider.':!ready?'Written mode: use the sample controls.':'Playback illustrates transitions only. Markers vanish if either adjacent sample is missing; text describes the last recorded sample.';
 for(const b of answers){b.disabled=playing;b.setAttribute('aria-pressed',String(records.get(key)===b.dataset.answer));}
 $('record-note').textContent=records.has(key)?'Observation recorded locally. No score or clearance.':'Optional local practice; no score or clearance.';
}
function render(){
 if(!ready)return;
 const f=model.set(scenario,time,{reduced:motion.matches});
 renderer.render(scene,camera);frames++;
 Object.assign(canvas.dataset,{frames:String(frames),drawCalls:String(renderer.info.render.calls),triangles:String(renderer.info.render.triangles),visibleMarkers:String(Number(!!f.amber)+Number(!!f.azure)),cameraView:view});
}
function resize(){
 if(!ready)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1)return;
 renderer.setSize(w,h,false);
 const p=cameraPose(THREE,view,w/h);Object.assign(camera,{left:p.left,right:p.right,top:p.top,bottom:p.bottom});camera.position.copy(p.position);camera.lookAt(p.target);camera.updateProjectionMatrix();render();
}
function pause({snap=true}={}){
 playing=false;if(raf)cancelAnimationFrame(raf);raf=0;previous=0;
 if(snap)time=Math.floor(time);sync();render();
}
function tick(now){
 if(!playing||!ready)return;
 const old=Math.floor(time);if(previous)time=Math.min(LAST,time+Math.min(.1,(now-previous)/1000));previous=now;
 if(time===LAST){pause();return;}
 if(Math.floor(time)!==old)sync();
 render();raf=requestAnimationFrame(tick);
}
function seek(n){pause({snap:false});time=Math.min(LAST,Math.max(0,n));sync();render();}
function fallback(reason){
 ready=false;pause();canvas.hidden=true;$('fallback').hidden=false;$('render-state').textContent='Written mode · '+reason;sync();
}
function init(){
 try{
  if(renderer){model?.dispose();renderer.dispose();}
  renderer=new THREE.WebGLRenderer({canvas,antialias:!low,powerPreference:low?'low-power':'default'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0e1923);
  camera=new THREE.OrthographicCamera(-30,30,24,-24,.1,150);
  scene.add(new THREE.HemisphereLight(0xe4f4ff,0x575d65,2.15));
  const sun=new THREE.DirectionalLight(0xffe1c2,3);sun.position.set(-18,30,16);sun.castShadow=!low;
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:25,bottom:-25,near:1,far:80});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;scene.add(sun);
  const rim=new THREE.DirectionalLight(0x8dcfff,1.1);rim.position.set(18,12,-22);scene.add(rim);
  model=createReplayScene(THREE,solo,{low});scene.add(model.root);
  canvas.hidden=false;$('fallback').hidden=true;ready=true;resize();$('render-state').textContent='3D ready';sync();
 }catch(e){fallback('3D unavailable');}
}
$('prev').onclick=()=>seek(Math.floor(time)-1);$('next').onclick=()=>seek(Math.floor(time)+1);
$('seek').oninput=e=>seek(Number(e.target.value));
$('view').onchange=e=>{view=e.target.value;resize();};
$('scenario').onchange=e=>{scenario=e.target.value;seek(0);};
$('reset').onclick=()=>{records.clear();seek(0);};
$('play').onclick=()=>{if(!ready||motion.matches)return;if(playing){pause();return;}if(time===LAST)time=0;playing=true;previous=0;sync();raf=requestAnimationFrame(tick);};
for(const b of answers)b.onclick=()=>{if(!playing){records.set(scenario+':'+Math.floor(time),b.dataset.answer);sync();}};
const speech=window.speechSynthesis;
if(!speech||!window.SpeechSynthesisUtterance)$('narrate').disabled=true;
else $('narrate').onclick=()=>{speech.cancel();speech.speak(new SpeechSynthesisUtterance($('evidence').textContent));};
motion.addEventListener('change',()=>{pause();if(ready)resize();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('graphics interrupted');});
canvas.addEventListener('webglcontextrestored',init);
new ResizeObserver(resize).observe(canvas.parentElement);
window.addEventListener('pagehide',()=>{pause();speech?.cancel();model?.dispose();renderer?.dispose();ready=false;});
init();
window.addEventListener('pageshow',e=>{if(e.persisted)init();});
