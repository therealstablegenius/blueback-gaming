// Blueback University: the human body in 3D.
// Models: BodyParts3D, © The Database Center for Life Science, CC BY 4.0,
// converted by tools/anatomy/build.mjs into one .glb per body system.
import * as THREE from '../casino-floor/three.module.js';
import { GLTFLoader, MeshoptDecoder, OrbitControls, RoomEnvironment } from '../casino-floor/anatomy-kit.js';

import { AnatomySimController, BODY_SYSTEMS, BLOODSTREAM_ROUTES } from './anatomy-controller.js';
import { AnatomyPicker } from './anatomy-pick.js';
import { BLIND_DRILLS, BlindAttempt, blindSummary } from './anatomy-blind-dissection.js';
import { LANDMARK_NOTES, MESH_MAP } from './anatomy-landmark-patch.js';
import { buildLabLinks } from './anatomy-bridge.js';
import { structureLesson,systemLesson } from './anatomy-lessons.js';
import {attachAnatomyAddon,attachYieldingOrbit,mountLedger,buildSuiteUrl} from './blueback-sim-addon.js';
import { liveVoice,radioDucker } from './lab-audio.js';
const $ = s => document.querySelector(s);
const BASE = '../casino-floor/anatomy/';
const FLIGHT = ['ascending aorta', 'arch of aorta', 'descending thoracic aorta', 'abdominal aorta', 'right common iliac artery', 'right external iliac artery', 'right femoral artery', 'right popliteal artery'];

const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
const lightMode=ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
renderer.setPixelRatio(lightMode ? Math.min(1,800/innerWidth) : Math.min(devicePixelRatio,1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070f);
scene.fog = new THREE.Fog(0x04070f, 8, 20);
if(!lightMode){const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;pmrem.dispose();}

const camera = new THREE.PerspectiveCamera(35, 1, 0.001, 50);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 0.025;
controls.maxDistance = 6;

scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a0f0a, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(1.5, 2.5, 2.2); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fb8ff, 1.2); rim.position.set(-2, 1.6, -2.4); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x0a1428, roughness: 0.9, metalness: 0 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.5 }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.001; scene.add(ring);

function look(target, dist) {
  const dir = new THREE.Vector3(0.3, 0.08, 1).normalize();
  controls.target.copy(target);
  camera.position.copy(target).addScaledVector(dir, dist);
  controls.update();
}

function material(sys) {
  const color = new THREE.Color().setRGB(...sys.color, THREE.SRGBColorSpace);
  if(lightMode)return new THREE.MeshLambertMaterial({color,transparent:true});
  const wet = sys.id === 'organs' || sys.id === 'muscles' || sys.id === 'arteries' || sys.id === 'veins';
  return new THREE.MeshPhysicalMaterial({
    color, roughness: sys.id === 'skeleton' ? 0.62 : 0.42, metalness: 0,
    clearcoat: wet ? 0.6 : 0.15, clearcoatRoughness: 0.35,
    sheen: sys.id === 'muscles' ? 0.4 : 0, sheenColor: new THREE.Color(0xffb0a0),
    transparent: true, opacity: 1, depthWrite: true, side: THREE.FrontSide,
  });
}

const voice=liveVoice($('#speak'),$('#announce'));
const state={parts:new Map(),systems:new Map(),groups:new Map(),selected:null,drill:null,home:null};
const groups=state.groups;
const controller=new AnatomySimController({THREE,scene,camera,controls,renderer,parts:state.parts,systemGroups:groups,
  announce:msg=>notify(msg),duckRadioFn:radioDucker()});
const picker=new AnatomyPicker({THREE,camera,systemGroups:groups,clipped:p=>controller.axis!=='none'&&controller.clipPlane.distanceToPoint(p)<0,onSelect:selection});
const $id=id=>document.getElementById(id);
const addon=attachAnatomyAddon(controller,picker);
mountLedger($('#transcript'));
attachYieldingOrbit(canvas,camera,controls.target,()=>controller.tourActive,controls);
const liveDrill=()=>state.drill&&!state.drill.done;
function notify(msg){$('#info').textContent=msg;voice.say(msg);}
function linkTo(id) {
  const l=buildLabLinks(id);
  const route=path=>{
    const u=new URL(path,'https://bluebackgaming.com');
    return buildSuiteUrl('./'+u.pathname.split('/').at(-1),{landmark:null,landmarkNote:null,proxy:null,track:null,procedure:null,proc:null,...Object.fromEntries(u.searchParams)},u.hash);
  };
  $('#monitor-link').href=route(l.ekgMonitorUrl);$('#leads-link').href=route(l.ekgLeadsUrl);
  const op=new URL(l.operatingRoomUrl,'https://bluebackgaming.com');
  for(const [k,v] of new URL(l.ekgMonitorUrl,'https://bluebackgaming.com').searchParams)op.searchParams.set(k,v);
  $('#or-link').href=route(op.href);
  $('#landmark').hidden=!LANDMARK_NOTES[id];$('#landmark').textContent=LANDMARK_NOTES[id]||'';
}
function describe(meta) {
  const part=state.parts.get(meta.object.name);
  $('#info').textContent=meta.name+' · '+state.systems.get(meta.system).name;
  linkTo(meta.id);
  return structureLesson(part,state.systems.get(meta.system).name);
}
function selection(meta) {
  state.selected=meta?.object||null;
  if(!meta){linkTo(null);$('#info').textContent='Tap a visible structure or search the atlas.';return;}
  if(liveDrill()){finishDrill(meta);return;}
  voice.say(describe(meta));
}
function focusOn(mesh){
  if(!mesh)return;
  const b=new THREE.Box3().setFromObject(mesh);
  look(b.getCenter(new THREE.Vector3()),Math.max(.07,b.getSize(new THREE.Vector3()).length*1.8));
}
function find(name){
  const q=name.trim().toLowerCase();
  if(!q||!state.manifest)return null;
  const key=Object.entries(MESH_MAP).find(([,s])=>s===q.replaceAll(' ','_'))?.[0];
  const parts=state.manifest.parts;
  const p=parts.find(p=>p.id===key||p.id.toLowerCase()===q||p.name.toLowerCase()===q)
    ||parts.find(p=>p.name.toLowerCase().includes(q))||parts.find(p=>p.within?.some(n=>n.toLowerCase()===q));
  return p&&scene.getObjectByName(p.id);
}
function showMesh(mesh){
  if(!mesh)return;
  const id=mesh.userData.system;
  setLayer(id,true,1);$('#isolate').value=id;controller.setSystemIsolation(id);
  $('#axis').value='none';clip();picker.select(mesh);focusOn(mesh);
}
function updateVisibility() {
  const selected=picker.selectedObject;
  picker.restoreAll();controller.paint();
  if(selected && groups.get(selected.userData.system).visible)picker.applyHighlight(selected,picker.dimActive);
  else if(selected)selection(null);
  state.drill?.observe(groups,controller.peel);
}
function setLayer(id,on,opacity) {
  const g=groups.get(id),sys=state.systems.get(id);
  Object.assign(g.userData,{on,opacity});
  sys.checkbox.checked=on;sys.slider.value=opacity;updateVisibility();
}
function buildPanel(){
  const list=$('#systems');
  for(const sys of state.manifest.systems) {
    const li=document.createElement('li'),label=document.createElement('label'),sw=document.createElement('span');
    const cb=document.createElement('input'),slide=document.createElement('input');
    sw.className='sw';sw.style.background='rgb('+sys.color.map(c=>Math.round(c*255)).join(',')+')';
    cb.type='checkbox';cb.checked=sys.id!=='skin';
    label.append(cb,sw,sys.name+' · '+sys.structures);Object.assign(slide,{type:'range',min:0,max:1,value:1,step:.05});
    slide.setAttribute('aria-label',sys.name+' opacity');li.append(label,slide);list.append(li);
    state.systems.set(sys.id,{...sys,checkbox:cb,slider:slide,group:groups.get(sys.id)});
    cb.onchange=()=>{if(controller.solo){$('#isolate').value='';controller.setSystemIsolation(null);}setLayer(sys.id,cb.checked,+slide.value);
      voice.say(sys.name+(cb.checked?' visible. ':' hidden. ')+systemLesson[sys.id]);};
    slide.oninput=()=>setLayer(sys.id,cb.checked,+slide.value);
    slide.onchange=()=>voice.say(sys.name+' opacity '+Math.round(100*slide.value)+' percent. '+systemLesson[sys.id]);
    $('#isolate').add(new Option(sys.name,sys.id));
  }
  for(const p of state.manifest.parts)$('#names').append(new Option(p.name,p.name));
  const names=FLIGHT.map(n=>state.manifest.parts.find(p=>p.name.toLowerCase()===n)?.id).filter(Boolean);
  if(names.length>3)BLOODSTREAM_ROUTES.leg={label:'Aorta to leg',distance:.22,points:names,
    lessons:['Start at the ascending aorta and follow the arch.','Continue through the abdominal aorta to the iliac vessels.','Follow the femoral artery into the thigh and toward the knee.']};
  else $('#leg').disabled=true;
  for(const [id,r] of Object.entries(BLOODSTREAM_ROUTES))if(id!=='leg')$('#route').add(new Option(r.label,id));
  for(const d of BLIND_DRILLS)$('#drill').add(new Option(d.id.split('_').join(' '),d.id));
  task();progress();
}
function reset(){
  land();picker.clearSelection();picker.setDimSurroundings(false);controller.setXray(false);controller.setSystemIsolation(null);
  for(const sys of state.systems.values())setLayer(sys.id,sys.id!=='skin',1);
  $('#isolate').value='';$('#q').value='';$('#axis').value='none';clip();$('#peel').value=0;peel();
  for(const id of ['dim','xray'])$id(id).setAttribute('aria-pressed','false');
  look(state.home.center,state.home.dist);$('#pin').hidden=true;
}
function peel(){
  controller.setExplodeFactor(+$('#peel').value);
  $('#percent').value=Math.round(controller.peel*100)+'%';
  state.drill?.observe(groups,controller.peel);
}
function clip(){
  const axis=$('#axis').value,slide=$('#constant');
  $('#slide').hidden=axis==='none';
  if(axis==='none'){controller.setClipPlane('none');return;}
  const box=state.bounds;
  slide.min=box.min[axis]-.1;slide.max=box.max[axis]+.48;
  slide.value=state.selected?new THREE.Box3().setFromObject(state.selected).getCenter(new THREE.Vector3())[axis]:
    liveDrill()?({x:.018,y:1.235,z:.145})[axis]:state.home.center[axis];
  plane();
}
function plane(){
  const v=+$('#constant').value;
  controller.setClipPlane($('#axis').value,v);$('#level').value=Math.round(v*1000)+' mm';
  if(liveDrill() && state.drill.drill.forbiddenHiddenSystems.some(id=>state.boundsBySystem.get(id).min[controller.axis]+groups.get(id).position[controller.axis]>v))
    state.drill.hidden.add(state.drill.drill.forbiddenHiddenSystems[0]);
}
function flight(key=$('#route').value){
  if(!controller.isReady||liveDrill()||controller.tourActive)return;
  picker.clearSelection();
  if(!controller.startBloodstreamTour(key)){notify('The selected path is unavailable for these meshes.');return;}
  $('#interactive').querySelectorAll('button,input,select').forEach(e=>{e.dataset.prev=String(e.disabled);e.disabled=e.id!=='fly';});
  $('#fly').textContent='Stop tour';$('#fly').classList.add('on');
}
controller.onLand=()=>{
  $('#interactive').querySelectorAll('[data-prev]').forEach(e=>{e.disabled=e.dataset.prev==='true';delete e.dataset.prev;});
  $('#fly').textContent='Fly the bloodstream';$('#fly').classList.remove('on');
  notify('Tour ended. Your inspection view and layer settings have been restored.');
};
function land(){controller.stopBloodstreamTour();}
function task(){
  const d=BLIND_DRILLS[$('#drill').selectedIndex];
  $('#task').textContent=d.prompt+' Peel limit '+Math.round(d.maxPeelFactor*100)+'%. Your first pin is graded.';
  return d;
}
function progress(){
  const s=blindSummary();
  $('#mastered').textContent='First-try mastery '+s.count+' / '+s.total+' · '+(s.ready?'80% target reached':'80% target')+' · Practice only';
}
function lockDrill(active){
  for(const k of ['drill','begin','q','fly','leg'])$id(k).disabled=active;
  for(const k of ['hint','answer'])$id(k).disabled=!active;
  $('.links').hidden=!!active;
}
function begin(){
  if(liveDrill())return;
  reset();const d=task();state.drill=new BlindAttempt(d);lockDrill(true);
  $('#report').textContent='';$('#landmark-note').textContent='';
  for(const id of BODY_SYSTEMS)setLayer(id,d.id==='thorax_landmarks'?id==='skeleton':id==='heart'||(id==='arteries'&&d.id==='lad_exposure'),1);
  look(new THREE.Vector3(.02,1.23,.135),d.id==='thorax_landmarks'?.70:.36);
  if(d.id==='av_region_landmark'){$('#axis').value='z';clip();}
  notify($('#task').textContent+' Rotate and zoom as needed. A hint or a revealed answer removes first-try credit.');
}
function finishDrill(meta,answer=false){
  if(!liveDrill())return;
  const d=state.drill.drill;
  const result=addon.gradeAndLog(d,meta,()=>state.drill.submit(meta,answer));lockDrill(false);
  const message='Howard · '+result.score+' / 100. '+result.feedback;
  $('#report').textContent=message;
  $('#landmark-note').textContent=result.landmarkNote||'';
  progress();
  if(answer){
    const target=find(d.targetStructureId);showMesh(target);
    notify(message+' '+describe(picker.extractMeta(target)));
  }else{
    const lesson=describe(meta);
    voice.say(message+' '+lesson+(!result.passed&&result.landmarkNote?' '+result.landmarkNote:''));
  }
  $('#panel').classList.remove('closed');$('#toggle').setAttribute('aria-expanded','true');
}
$('#begin').onclick=begin;$('#drill').onchange=task;
$('#hint').onclick=()=>{if(liveDrill())notify('Hint. '+state.drill.hint());};
$('#answer').onclick=()=>finishDrill(null,true);
$('#q').onchange=e=>{
  if(liveDrill())return;const m=find(e.target.value);
  if(m)showMesh(m);else notify('No matching structure. Try a shorter anatomical name.');
};
$('#peel').oninput=peel;$('#constant').oninput=plane;
$('#peel').onchange=()=>voice.say('Layer separation '+$('#percent').value+'. Return to zero to restore the original positions.');
$('#axis').onchange=()=>{clip();voice.say($('#axis').value==='none'?'Section cleared.':$('#axis').selectedOptions[0].text+' section. Move the plane to reveal structures beneath the surface.');};
$('#isolate').onchange=e=>{
  const id=e.target.value;
  if(id && !groups.get(id).userData.opacity)setLayer(id,true,1);
  controller.setSystemIsolation(id);updateVisibility();
  voice.say(id?state.systems.get(id).name+' isolated. '+systemLesson[id]:'Previous layer visibility restored.');
};
$('#xray').onclick=()=>{controller.setXray(!controller.xrayEnabled);updateVisibility();$('#xray').setAttribute('aria-pressed',controller.xrayEnabled);
  voice.say(controller.xrayEnabled?'X-ray view. Overlying tissues fade to emphasize the bones, heart and arteries. This is a teaching overlay.':'Original layer opacities restored.');};
$('#dim').onclick=()=>{picker.setDimSurroundings(!picker.dimActive);$('#dim').setAttribute('aria-pressed',picker.dimActive);
  voice.say(picker.dimActive?'The selected structure stays bright. Other structures are dimmed.':'Surrounding structures restored.');};
$('#reset').onclick=()=>{reset();notify('View reset. Rotate by dragging, zoom with the wheel or pinch. Tap an object to identify it.');};
$('#fly').onclick=()=>controller.tourActive?land():flight();$('#leg').onclick=()=>flight('leg');
$('#toggle').onclick=e=>{e.currentTarget.setAttribute('aria-expanded',String(!$('#panel').classList.toggle('closed')));};
let down=null;
canvas.addEventListener('pointerdown',e=>{down=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;});
canvas.addEventListener('pointercancel',()=>{down=null;});
canvas.addEventListener('pointerup',e=>{
  if(!controller.isReady||controller.tourActive||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  down=null;picker.pickFromClientCoords(e.clientX,e.clientY,canvas.getBoundingClientRect());
});
let px=.5,py=.5;
canvas.addEventListener('keydown',e=>{
  if(!controller.isReady||controller.tourActive)return;
  const r=canvas.getBoundingClientRect(),dx=(e.shiftKey?14:2)/r.width,dy=(e.shiftKey?14:2)/r.height;
  if(e.key==='ArrowLeft')px-=dx;else if(e.key==='ArrowRight')px+=dx;
  else if(e.key==='ArrowUp')py-=dy;else if(e.key==='ArrowDown')py+=dy;
  else if(e.key==='Enter')picker.pickFromClientCoords(r.left+px*r.width,r.top+py*r.height,r);
  else if(e.key==='Escape'){$('#pin').hidden=true;return;}else return;
  e.preventDefault();px=Math.max(0,Math.min(1,px));py=Math.max(0,Math.min(1,py));$('#pin').hidden=false;
  $('#pin').style.left=r.left+px*r.width+'px';$('#pin').style.top=r.top+py*r.height+'px';
});
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
const clock=new THREE.Clock();
let dirty=true;
function invalidate(){dirty=true;}
controls.addEventListener('change',invalidate);
for(const event of ['click','input','change','keyup','pointerup','resize'])addEventListener(event,invalidate);
function frame(){
  const dt=clock.getDelta();
  if(controller.tourActive)controller.update(Math.min(dt,.35));else controls.update();
  if(dirty||controller.tourActive){dirty=false;renderer.render(scene,camera);}requestAnimationFrame(frame);
}
async function start(){
  resize();
  try{
    const r=await fetch(BASE+'manifest.json');if(!r.ok)throw Error('Missing manifest');
    state.manifest=await r.json();
    if(state.manifest.systems.length!==8||!BODY_SYSTEMS.every(id=>state.manifest.systems.some(s=>s.id===id)))throw Error('Unexpected system list');
    for(const p of state.manifest.parts) state.parts.set(p.id,p);
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const results=await Promise.allSettled(state.manifest.systems.map(async s=>{
      const obj=await loader.loadAsync(BASE+s.file);const mat=material(s);let meshes=0;
      obj.scene.traverse(o=>{
        if(!o.isMesh)return;
        const part=state.parts.get(o.name);
        if(!part||part.system!==s.id)throw Error('Unmapped structure in '+s.id);
        if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();
        o.material=mat;
        Object.assign(o.userData,{label:part.name,structureId:MESH_MAP[o.name]||o.name,system:s.id});
        meshes++;
      });
      if(meshes!==s.structures)throw Error('Incomplete geometry in '+s.id);
      Object.assign(obj.scene.userData,{system:s.id,on:s.id!=='skin',opacity:1,base:mat});
      groups.set(s.id,obj.scene);scene.add(obj.scene);
      controller.reportChunkProgress(groups.size,8);
      $('#loaded').textContent=groups.size+' of 8';
      $('#loading').textContent='Loading the body · '+groups.size+' of 8';
    }));
    if(!controller.isReady || results.some(r=>r.status==='rejected'))throw Error('Incomplete body model');
    state.bounds=new THREE.Box3();state.boundsBySystem=new Map();
    for(const [id,g] of groups){const box=new THREE.Box3().setFromObject(g);state.bounds.union(box);state.boundsBySystem.set(id,box);}
    const height=state.bounds.getSize(new THREE.Vector3()).y;
    floor.position.y=ring.position.y=state.bounds.min.y-.002;
    floor.scale.setScalar(height*.32);ring.scale.copy(floor.scale);
    state.home={center:state.bounds.getCenter(new THREE.Vector3()),dist:height*1.10/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))};
    buildPanel();reset();$('#interactive').disabled=false;$('#loading').hidden=true;
    const count=state.parts.size;$('#loaded').textContent='8 of 8 · '+count.toLocaleString()+' structures';
    const name=new URLSearchParams(location.search).get('structure');
    if(name&&find(name))showMesh(find(name));else notify('All eight systems are ready. Drag to rotate, pinch or scroll to zoom, and tap any structure. Use arrow keys on the canvas and Enter to place a pin.');
    requestAnimationFrame(frame);
  }catch(error){
    $('#loading').textContent=groups.size+' of 8 systems loaded. Inspector paused. Reload to retry.';
    voice.say($('#loading').textContent);console.error(error);
  }
}
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden)land();});
addEventListener('pagehide',()=>{land();addon.clearSafely();});
globalThis.anatomy={state,scene,camera,find,select:o=>picker.select(o),focusOn,flight,land,controller,picker};
start();
