import {engineWorkshopView} from './engine-workshop-model.js';
import {initialState,step,setFault,comparison,dialAngles} from './engine-workshop-core.js';
const $=id=>document.getElementById(id),canvas=$('view'),viewport=$('viewport');
const buttons=[...document.querySelectorAll('[data-spool]'),$('fault'),$('reset')];
let s=initialState(),ready=false,draw=()=>false,destroy=()=>{},gone=false,graphicsAvailable=()=>false;
const enable=on=>{ready=on;for(const b of buttons)b.disabled=!on;$('camera').disabled=!on;};
function update(){const r=comparison(s);$('fan').value=r.fanDegree+'°';$('core').value=r.coreDegree+'°';$('indicator').value=r.coreIndicatorDegree+'°';$('fault').setAttribute('aria-pressed',String(s.fault));$('fault').textContent=s.fault?'Clear indicator offset':'Inject indicator offset';$('comparison').textContent=r.aligned?'Aligned with physical witness.':'Synthetic offset: '+(r.errorDegree>0?'+':'')+r.errorDegree+'° from physical witness.';}
function canAct(){if(!ready||gone)return false;if(!graphicsAvailable()){unavailable('3D interrupted · exercise paused');return false;}return true;}
// A command is credited only after a healthy CPU-side render submission.
// It does not prove that the GPU presented a frame.
function submit(proposed){
 try{
  if(graphicsAvailable()&&draw(proposed)===true&&graphicsAvailable())return true;
 }catch{/* Unexpected renderer failure: fail closed, preserve committed state. */}
 unavailable('3D interrupted · exercise paused');return false;
}
function commit(proposed){if(submit(proposed)){s=proposed;update();}}
function redraw(){if(ready&&!gone)submit(s);}
function index(spool,dir){if(canAct())commit(step(s,spool,dir));}
for(const b of document.querySelectorAll('[data-spool]'))b.addEventListener('click',()=>index(b.dataset.spool,Number(b.dataset.dir)));
$('fault').addEventListener('click',()=>{if(canAct())commit(setFault(s,!s.fault));});
$('reset').addEventListener('click',()=>{if(canAct())commit(initialState());});
$('camera').addEventListener('change',redraw);
canvas.addEventListener('keydown',e=>{const k={KeyA:['fan',-1],KeyD:['fan',1],KeyJ:['core',-1],KeyL:['core',1]}[e.code];if(k){e.preventDefault();if(!e.repeat)index(...k);}});
const audio=!!window.speechSynthesis&&'SpeechSynthesisUtterance' in window;
$('listen').disabled=!audio;
$('listen').addEventListener('click',()=>{if(!audio)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance('This is a fictional unpowered exhibit. Index the orange fan and cyan core independently. Compare the physical core witness with the synthetic indicator. The white reference stays fixed. In the comparison dial, the long outer cyan mark follows the core. The short inner amber mark follows the simulated reading.');u.onend=()=>$('audio-status').textContent='Reading finished.';u.onerror=()=>$('audio-status').textContent='Voice unavailable. Use the written instructions.';try{speechSynthesis.speak(u);}catch{$('audio-status').textContent='Voice unavailable.';}});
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
 const clean=()=>{if(tornDown)return;tornDown=true;observer?.disconnect();model?.dispose();floor?.geometry.dispose();floor?.material.dispose();env?.dispose();renderer?.dispose();draw=()=>false;destroy=()=>{};graphicsAvailable=()=>false;};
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
  draw=(proposed)=>{if(tornDown||gone||renderer.getContext().isContextLost())return false;const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);if(w!==w0||h!==h0){camera.aspect=w/h;renderer.setSize(w,h,false);camera.updateProjectionMatrix();w0=w;h0=h;}const view=$('camera').value,detail=view==='dial',focus=detail?model.gauge.position:target;const d=(detail?1.42:5.9)*Math.max(1,1.45/camera.aspect);const dir=detail?new THREE.Vector3(0,.10,1):vectors[view];camera.position.copy(dir.clone().normalize().multiplyScalar(d).add(focus));camera.lookAt(focus);const a=dialAngles(proposed);if(!model.setAngles(a.fan,a.core,a.indicator))return false;const t=performance.now();renderer.render(scene,camera);if(renderer.getContext().isContextLost())return false;canvas.dataset.submitMs=String(performance.now()-t);canvas.dataset.fanAngle=String(model.fan.rotation.x);canvas.dataset.coreAngle=String(model.core.rotation.x);canvas.dataset.coreDialAngle=String(model.coreDial.rotation.z);canvas.dataset.indicatorDialAngle=String(model.indicatorDial.rotation.z);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);return true;};
  graphicsAvailable=()=>!tornDown&&!renderer.getContext().isContextLost();destroy=clean;observer=new ResizeObserver(redraw);observer.observe(viewport);canvas.hidden=false;$('fallback').hidden=true;if(!submit(s))return;enable(true);$('graphics').textContent='3D ready · '+(low?'low':'standard')+' detail';update();
 }catch{clean();unavailable('3D unavailable · exercise paused');}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable('3D interrupted · exercise paused');});
canvas.addEventListener('webglcontextrestored',()=>{if(!gone){destroy();init();}});
window.addEventListener('pagehide',e=>{if(e.persisted)return;gone=true;destroy();if(audio)speechSynthesis.cancel();});
enable(false);init();
