import {REGIONS,observation,cameraPose,smoothStep,createPreflightView} from './simkit-preflight-study-view.js';
const $=id=>document.getElementById(id),canvas=$('airframe'),viewport=$('viewport'),renderState=$('render-state'),fallback=$('fallback');
const byId=id=>REGIONS.find(r=>r.id===id);
const modeButtons=[...document.querySelectorAll('[data-mode]')],answers=[...document.querySelectorAll('[data-answer]')];
const regionButtons=REGIONS.map(r=>{const b=document.createElement('button');b.type='button';b.dataset.region=r.id;b.textContent=r.label;b.addEventListener('click',()=>selectRegion(r.id));$('views').append(b);return b;});
const motion=matchMedia('(prefers-reduced-motion:reduce)'),audio=!!window.speechSynthesis&&'SpeechSynthesisUtterance' in window;
let active='overview',mode='reference',scenery=null,draw=()=>{},focus=()=>{},destroy=()=>{},gone=false;
const seen=new Map(),records=new Map();
function stopSpeech(){if(audio)window.speechSynthesis.cancel();$('audio-state').textContent=audio?'Optional local voice. No audio starts automatically.':'Voice unavailable. All descriptions are written.';}
function updateText(){
 const r=byId(active),v=observation(active,mode);
 if(active!=='overview'){if(!seen.has(active))seen.set(active,new Set());seen.get(active).add(mode);}
 const ready=(seen.get(active)?.size??0)===2;
 for(const b of regionButtons)b.setAttribute('aria-pressed',String(b.dataset.region===active));
 for(const b of modeButtons){b.setAttribute('aria-pressed',String(b.dataset.mode===mode));b.disabled=active==='overview';}
 for(const b of answers){b.disabled=!ready;b.setAttribute('aria-pressed',String(records.get(active)===b.dataset.answer));}
 $('region-name').textContent=r.label;$('region-note').textContent=r.note;$('evidence').textContent=v.description;
 $('record-note').textContent=active==='overview'?'Choose an exterior region.':
 !ready?'View both reference and sample before recording.':records.has(active)?'Observation recorded for this session only; no pass, score or clearance.':'No observation recorded.';
 $('listen').disabled=!audio;
 scenery?.set(active,mode);
}
function selectRegion(id){if(!byId(id))return;active=id;mode='reference';stopSpeech();updateText();focus(true);}
function selectMode(id){if(active==='overview'||!observation(active,id))return;mode=id;stopSpeech();updateText();draw();}
for(const b of modeButtons)b.addEventListener('click',()=>selectMode(b.dataset.mode));
for(const b of answers)b.addEventListener('click',()=>{if(b.disabled)return;records.set(active,b.dataset.answer);updateText();draw();});
$('reset').addEventListener('click',()=>{seen.clear();records.clear();selectRegion('overview');});
$('listen').addEventListener('click',()=>{if(!audio)return;try{
 stopSpeech();const u=new SpeechSynthesisUtterance($('region-note').textContent+' '+$('evidence').textContent);u.lang='en-US';
 u.onstart=()=>$('audio-state').textContent='Reading description…';u.onend=()=>$('audio-state').textContent='Description finished.';
 u.onerror=()=>$('audio-state').textContent='Voice unavailable. Use the written description.';window.speechSynthesis.speak(u);
 }catch{$('audio-state').textContent='Voice unavailable. Use the written description.';}});
function unavailable(msg){renderState.textContent=msg;canvas.hidden=true;fallback.hidden=false;$('profile').textContent='Written mode';}
function environment(THREE,renderer){
 // Original synthetic HDR studio reflection field, not a photograph or light probe capture.
 const w=64,h=32,a=new Float32Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,k=(y*w+x)*4,sky=.20+.32*Math.sin(v*Math.PI);
  const key=3.2*Math.exp(-((u-.19)**2/.008+(v-.23)**2/.014)),fill=1.9*Math.exp(-((u-.67)**2/.018+(v-.32)**2/.009));
  a[k]=sky+key+fill*.55;a[k+1]=sky+key*.93+fill*.78;a[k+2]=sky*1.2+key*.78+fill;a[k+3]=1;
 }
 const texture=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);texture.colorSpace=THREE.LinearSRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;texture.needsUpdate=true;
 const pmrem=new THREE.PMREMGenerator(renderer);try{return pmrem.fromEquirectangular(texture);}finally{texture.dispose();pmrem.dispose();}
}
async function init(){
 let renderer,model,env,scene,floor,observer,raf=0,frame=0;let tornDown=false;
 const clean=()=>{if(tornDown)return;tornDown=true;cancelAnimationFrame(raf);observer?.disconnect();model?.dispose();floor?.geometry.dispose();floor?.material.dispose();env?.dispose();renderer?.dispose();scenery=null;draw=()=>{};focus=()=>{};destroy=()=>{};};
 try{
  const THREE=await import('../three.module.js'),{solo}=await import('../motor-pool.js');if(gone)return;
  const low=matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:760px)').matches||new URLSearchParams(location.search).get('quality')==='low';
  renderer=new THREE.WebGLRenderer({canvas,antialias:!low,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.5));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x243446);const camera=new THREE.PerspectiveCamera(40,1,.06,95);
  scene.add(new THREE.HemisphereLight(0xdbeaff,0x525965,1.6));
  const key=new THREE.DirectionalLight(0xffe5c8,3.1);key.position.set(-7,11,8);scene.add(key);
  const rim=new THREE.DirectionalLight(0xaed8ff,2);rim.position.set(6,5,-7);scene.add(rim);
  if(!low){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:32});key.shadow.bias=-.0003;key.shadow.normalBias=.035;}
  env=environment(THREE,renderer);scene.environment=env.texture;
  floor=new THREE.Mesh(new THREE.PlaneGeometry(55,55),new THREE.MeshStandardMaterial({color:0x485360,roughness:.92,metalness:.02}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.receiveShadow=true;scene.add(floor);
  model=createPreflightView(THREE,solo,{low});scenery=model;scene.add(model.root);model.set(active,mode);
  draw=()=>{
   if(tornDown||gone||renderer.getContext().isContextLost())return;
   model.face(camera);renderer.render(scene,camera);frame++;
   canvas.dataset.frames=String(frame);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);
  };
  focus=animate=>{
   cancelAnimationFrame(raf);raf=0;
   if(tornDown||renderer.getContext().isContextLost())return;
   const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);camera.aspect=w/h;renderer.setSize(w,h,false);camera.updateProjectionMatrix();
   const pose=cameraPose(THREE,active,camera.aspect);
   const useMotion=animate&&!motion.matches;canvas.dataset.animating=String(useMotion);
   // Snap to a safe exterior preset first, then settle a modest 8% inward zoom.
   // No interpolation across the aircraft or physical motion. Stop at rest.
   if(!useMotion){camera.position.copy(pose.position);camera.lookAt(pose.target);draw();return;}
   const origin=pose.position.clone().sub(pose.target).multiplyScalar(1.08).add(pose.target),start=performance.now();
   const tick=now=>{if(tornDown)return;let t=motion.matches?1:Math.min(1,(now-start)/220);
    camera.position.copy(origin).lerp(pose.position,smoothStep(t));camera.lookAt(pose.target);draw();
    if(t<1)raf=requestAnimationFrame(tick);else{raf=0;canvas.dataset.animating='false';}
   };
   raf=requestAnimationFrame(tick);
  };
  destroy=clean;observer=new ResizeObserver(()=>focus(false));observer.observe(viewport);
  canvas.hidden=false;fallback.hidden=true;renderState.textContent='3D ready';$('profile').textContent=low?'Low detail · stationary':'Standard detail · stationary';focus(false);
 }catch{clean();unavailable('Written mode · 3D unavailable');}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable('Written mode · graphics interrupted');});
canvas.addEventListener('webglcontextrestored',()=>{if(!gone){destroy();init();}});
window.addEventListener('pagehide',e=>{if(e.persisted)return;gone=true;destroy();if(audio)window.speechSynthesis.cancel();});
stopSpeech();updateText();init();
