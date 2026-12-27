import {ZONES,engineInspectionView} from './simkit-engine-inspection-view.js';
const $=id=>document.getElementById(id),canvas=$('engine'),viewport=$('viewport'),state=$('render-state'),fallback=$('fallback');
const buttons=[...document.querySelectorAll('[data-zone]')],views=[...document.querySelectorAll('[data-view]')];
let active=null,view='overview',scenery=null,draw=()=>{},destroy=()=>{},gone=false;
const audio=!!window.speechSynthesis&&'SpeechSynthesisUtterance' in window;
function choose(id){
 const region=ZONES.find(z=>z.id===id);active=region?.id??null;
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.zone===active));
 $('region-name').textContent=region?.label??'Select a region';
 $('region-note').textContent=region?.note??'Compare the exhibit and any fictional record. No part is preselected.';
 $('listen').disabled=!audio||!region;
 if(audio)window.speechSynthesis.cancel();
 scenery?.select(active);draw();
}
function selectView(id){view=id;for(const b of views)b.setAttribute('aria-pressed',String(b.dataset.view===view));draw();}
for(const b of buttons)b.addEventListener('click',()=>choose(b.dataset.zone));
for(const b of views)b.addEventListener('click',()=>selectView(b.dataset.view));
$('reset').addEventListener('click',()=>{choose(null);selectView('overview');});
$('listen').addEventListener('click',()=>{
 if(!audio||!active)return;
 window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance($('region-note').textContent);
 u.lang='en-US';u.onstart=()=>$('audio-state').textContent='Reading prompt…';
 u.onend=()=>$('audio-state').textContent='Prompt finished.';
 u.onerror=()=>$('audio-state').textContent='Voice unavailable. Use the written prompt.';
 try{window.speechSynthesis.speak(u);}catch{$('audio-state').textContent='Voice unavailable. Use the written prompt.';}
});
function unavailable(text){
 state.textContent=text;canvas.hidden=true;fallback.hidden=false;
 for(const b of views)b.disabled=true;
}
if(!audio)$('audio-state').textContent='Voice unavailable. All prompts are written.';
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
 const clean=()=>{if(tornDown)return;tornDown=true;observer?.disconnect();model?.dispose();floor?.geometry.dispose();floor?.material.dispose();env?.dispose();renderer?.dispose();scenery=null;draw=()=>{};destroy=()=>{};};
 try{
  const THREE=await import('../three.module.js');if(gone)return;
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
  model=engineInspectionView(THREE,{low});scenery=model;scene.add(model.root);model.select(active);
  const target=new THREE.Vector3(.20,-.22,0);
  const vectors={overview:new THREE.Vector3(-.65,.35,1),front:new THREE.Vector3(-1,.22,.32),side:new THREE.Vector3(0,.25,1)};
  draw=()=>{
   if(tornDown||gone||renderer.getContext().isContextLost())return;
   const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);camera.aspect=w/h;
   renderer.setSize(w,h,false);camera.updateProjectionMatrix();
   const d=5.9*Math.max(1,1.45/camera.aspect);
   camera.position.copy(vectors[view].clone().normalize().multiplyScalar(d).add(target));camera.lookAt(target);
   renderer.render(scene,camera);
   canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);
  };
  destroy=clean;observer=new ResizeObserver(draw);observer.observe(viewport);
  canvas.hidden=false;fallback.hidden=true;for(const b of views)b.disabled=false;
  state.textContent=low?'3D ready · low detail':'3D ready · standard detail';draw();
 }catch{clean();unavailable('Written mode · 3D unavailable');}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable('Written mode · graphics interrupted');});
canvas.addEventListener('webglcontextrestored',()=>{if(!gone){destroy();init();}});
window.addEventListener('pagehide',e=>{if(e.persisted)return;gone=true;destroy();if(audio)window.speechSynthesis.cancel();});
init();
