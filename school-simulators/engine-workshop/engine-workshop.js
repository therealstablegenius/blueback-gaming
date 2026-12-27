import {engineWorkshopView} from './engine-workshop-model.js';
import {initialState,step,setFault,reading,angles} from './engine-workshop-core.js';
const $=id=>document.getElementById(id),canvas=$('view'),viewport=$('viewport');
const buttons=[...document.querySelectorAll('[data-spool]'),$('fault'),$('reset')];
let s=initialState(),ready=false,draw=()=>{},destroy=()=>{},gone=false;
const enable=on=>{ready=on;for(const b of buttons)b.disabled=!on;$('camera').disabled=!on;};
function update(){const r=reading(s);$('fan').value=r.fanDegree+'°';$('core').value=r.coreDegree+'°';$('indicator').value=r.coreIndicatorDegree+'°';$('fault').setAttribute('aria-pressed',String(s.fault));$('fault').textContent=s.fault?'Clear indicator offset':'Inject indicator offset';$('comparison').textContent=s.fault?'Synthetic offset: 30° from physical witness.':'Aligned with physical witness.';draw();}
function index(spool,dir){if(ready){s=step(s,spool,dir);update();}}
for(const b of document.querySelectorAll('[data-spool]'))b.addEventListener('click',()=>index(b.dataset.spool,Number(b.dataset.dir)));
$('fault').addEventListener('click',()=>{if(ready){s=setFault(s,!s.fault);update();}});
$('reset').addEventListener('click',()=>{if(ready){s=initialState();update();}});
$('camera').addEventListener('change',()=>draw());
canvas.addEventListener('keydown',e=>{const k={KeyA:['fan',-1],KeyD:['fan',1],KeyJ:['core',-1],KeyL:['core',1]}[e.code];if(k){e.preventDefault();if(!e.repeat)index(...k);}});
const audio=!!window.speechSynthesis&&'SpeechSynthesisUtterance' in window;
$('listen').disabled=!audio;
$('listen').addEventListener('click',()=>{if(!audio)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance('This is a fictional unpowered exhibit. Index the orange fan and cyan core independently. Compare the physical core witness with the synthetic indicator. The white reference stays fixed.');u.onend=()=>$('audio-status').textContent='Reading finished.';u.onerror=()=>$('audio-status').textContent='Voice unavailable. Use the written instructions.';try{speechSynthesis.speak(u);}catch{$('audio-status').textContent='Voice unavailable.';}});
function unavailable(text){enable(false);$('graphics').textContent=text;canvas.hidden=true;$('fallback').hidden=false;}
function environment(THREE,renderer){
 // Original synthetic studio reflection field. No external HDR asset.
 const w=64,h=32,a=new Float32Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,k=(y*w+x)*4,sky=.18+.34*Math.sin(v*Math.PI);
  const key=3.2*Math.exp(-((u-.19)**2/.008+(v-.23)**2/.014));
  const fill=1.9*Math.exp(-((u-.67)**2/.018+(v-.32)**2/.009));
  a[k]=sky+key+fill*.55;a[k+1]=sky+key*.93+fill*.78;a[k+2]=sky*1.2+key*.78+fill;a[k+3]=1;
 }
 const texture=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);texture.colorSpace=THREE.LinearSRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;texture.needsUpdate=true;
 const pmrem=new THREE.PMREMGenerator(renderer);let target;
 try{target=pmrem.fromEquirectangular(texture);return target;}finally{texture.dispose();pmrem.dispose();}
}
async function init(){
 let renderer,model,env,scene,floor,observer;let tornDown=false;
 const clean=()=>{if(tornDown)return;tornDown=true;observer?.disconnect();model?.dispose();floor?.geometry.dispose();floor?.material.dispose();env?.dispose();renderer?.dispose();draw=()=>{};destroy=()=>{};};
 try{
  const THREE=await import('./three.module.js');if(gone)return;
  const low=matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:760px)').matches||new URLSearchParams(location.search).get('quality')==='low';
  renderer=new THREE.WebGLRenderer({canvas,antialias:!low,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.5));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x192635);
  const camera=new THREE.PerspectiveCamera(38,1,.08,80);
  scene.add(new THREE.HemisphereLight(0xdceaff,0x545e69,1.7));
  const key=new THREE.DirectionalLight(0xffe6c9,3.3);key.position.set(-3,6,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0x9bceff,2.2);rim.position.set(4,2,-4);scene.add(rim);
  if(!low){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;key.castShadow=true;key.shadow.mapSize.set(512,512);Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:18});key.shadow.bias=-.0005;key.shadow.normalBias=.02;}
  env=environment(THREE,renderer);scene.environment=env.texture;
  floor=new THREE.Mesh(new THREE.PlaneGeometry(35,35),new THREE.MeshStandardMaterial({color:0x303943,roughness:.9,metalness:0}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.35;floor.receiveShadow=true;scene.add(floor);
  model=engineWorkshopView(THREE,{low});scene.add(model.root);
  const target=new THREE.Vector3(.20,-.22,0);const vectors={overview:new THREE.Vector3(-.65,.35,1),front:new THREE.Vector3(-1,.22,.32),side:new THREE.Vector3(0,.25,1)};
  let w0=0,h0=0;
  draw=()=>{if(tornDown||gone||renderer.getContext().isContextLost())return;const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);if(w!==w0||h!==h0){camera.aspect=w/h;renderer.setSize(w,h,false);camera.updateProjectionMatrix();w0=w;h0=h;}const d=5.9*Math.max(1,1.45/camera.aspect);camera.position.copy(vectors[$('camera').value].clone().normalize().multiplyScalar(d).add(target));camera.lookAt(target);const a=angles(s);model.setAngles(a.fan,a.core);const t=performance.now();renderer.render(scene,camera);canvas.dataset.submitMs=String(performance.now()-t);canvas.dataset.fanAngle=String(model.fan.rotation.x);canvas.dataset.coreAngle=String(model.core.rotation.x);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);};
  destroy=clean;observer=new ResizeObserver(draw);observer.observe(viewport);canvas.hidden=false;$('fallback').hidden=true;enable(true);$('graphics').textContent='3D ready · '+(low?'low':'standard')+' detail';update();
 }catch{clean();unavailable('3D unavailable · exercise paused');}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable('3D interrupted · exercise paused');});
canvas.addEventListener('webglcontextrestored',()=>{if(!gone){destroy();init();}});
window.addEventListener('pagehide',e=>{if(e.persisted)return;gone=true;destroy();if(audio)speechSynthesis.cancel();});
enable(false);init();
