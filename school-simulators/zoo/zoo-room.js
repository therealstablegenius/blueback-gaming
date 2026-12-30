import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,M,createRun,configure,chooseProfile,canStart,start,step,clearance,canRecord,record,report,LEG,legPose} from './zoo-core.js';
const $=s=>document.querySelector(s),canvas=$('#view'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ids=['left','right','obstacle','profile-left','profile-right','profile-rest','start','record','reset','export','overview','detail'];
const instructions='Place both fictional fixtures and keep the aisle clear. Select a scripted choice scenario, observe the animal from the separated viewing deck, and record after the observation ends. Both exploration and refuge are valid.';
let s=createRun(),scene,camera,renderer,animal,fixtureL,fixtureR,obstacle,indicator,observer,detail=false,ready=false,active=!document.hidden,raf=0,last=0,acc=0,lastUI=0,dirty=true,legs=[];
const mat=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(g,w,h,d,x,y,z,m){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);g.add(a);return a;}
function cylinder(g,r,h,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),m);g.add(o);return o;}
// Seat existing props once against the highest overlapping support mesh.
// All are direct children of the identity classroom scene; no dynamic contact solver.
function seatFixture(o,supports){
 o.updateWorldMatrix(true,true);
 const bounds=new THREE.Box3().setFromObject(o,true);let top=-Infinity;
 for(const support of supports){
  support.updateWorldMatrix(true,true);
  const b=new THREE.Box3().setFromObject(support,true);
  if(bounds.min.x<b.max.x&&bounds.max.x>b.min.x&&bounds.min.z<b.max.z&&bounds.max.z>b.min.z)top=Math.max(top,b.max.y);
 }
 if(!Number.isFinite(top)||!Number.isFinite(bounds.min.y))throw new Error('Invalid classroom fixture support');
 o.position.y+=top-bounds.min.y;
}
function buildFixtures(scene,aisle,refuge,accent,metal){
 const platforms=[];
 for(let x of [-M.fixtureX,M.fixtureX]){platforms.push(box(scene,.79,.035,1.0,x,.04,M.animalZ,accent));for(let z of [-2.1,-1.1])box(scene,.8,.016,.04,x,.06,z,metal);}
 const fixtureL=model({model:'crate'});fixtureL.scale.setScalar(.45);fixtureL.position.set(-M.fixtureX,.07,M.animalZ);scene.add(fixtureL);seatFixture(fixtureL,[platforms[0]]);
 const fixtureR=model({model:'bucket'});fixtureR.scale.setScalar(.55);fixtureR.position.set(M.fixtureX,.07,M.animalZ);scene.add(fixtureR);seatFixture(fixtureR,[platforms[1]]);
 const obstacle=model({model:'barrier'});obstacle.scale.setScalar(.6);obstacle.position.set(.9,.02,M.animalZ);obstacle.rotation.y=Math.PI/2;scene.add(obstacle);seatFixture(obstacle,[aisle,refuge]);
 return {fixtureL,fixtureR,obstacle};
}
// Exact dimensions/materials preserved: three static fence batches, no per-instance mutation.
function fenceBatch(w,h,d,positions,m){
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(w,h,d),m,positions.length),matrix=new THREE.Matrix4();
 positions.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();scene.add(mesh);
}
const up=new THREE.Vector3(0,1,0),delta=new THREE.Vector3();
function connect(o,a,b){delta.subVectors(b,a);o.position.copy(a).addScaledVector(delta,.5);o.quaternion.setFromUnitVectors(up,delta.normalize());}
const msg=v=>{if($('#feedback').textContent!==v)$('#feedback').textContent=v;};
function ui(){
 $('#time').textContent=s.t.toFixed(2);$('#position').textContent=s.x.toFixed(3);$('#choice').textContent=s.choice??'Not observed';
 $('#speed').textContent=Math.abs(s.velocity).toFixed(3);$('#clearance').textContent=s.minClearance.toFixed(3);$('#aisle').textContent=s.obstacle?'Blocked — start disabled':'Clear';$('#aisle').classList.toggle('danger',s.obstacle);$('#phase').textContent=s.phase;
 for(const id of ['left','right','obstacle']){$('#'+id).disabled=!ready||s.phase!=='setup';$('#'+id).setAttribute('aria-pressed',String(s[id]));}
 $('#left').textContent=s.left?'Remove left fixture':'Place left fixture';$('#right').textContent=s.right?'Remove right fixture':'Place right fixture';$('#obstacle').textContent=s.obstacle?'Remove test obstruction':'Insert test obstruction';
 for(const p of ['left','right','rest']){$('#profile-'+p).disabled=!ready||s.phase!=='setup';$('#profile-'+p).setAttribute('aria-pressed',String(s.profile===p));}
 $('#start').disabled=!ready||!canStart(s);$('#record').disabled=!ready||!canRecord(s);
 for(const id of ['reset','export','overview','detail'])$('#'+id).disabled=!ready;
 $('#objective').textContent=s.phase==='complete'?'Observation recorded — exercise complete.':s.phase==='review'?'Observation ended. Record the scripted choice, including refuge.':s.phase==='observe'?'Observe the scripted choice without intervening.':s.phase==='fault'?'Model guard stopped the observation. Reset to retry.':s.obstacle?'Remove the test obstruction before observing.':'Enable both fixtures and leave the aisle clear before observing.';
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xafc7bb);camera=new THREE.PerspectiveCamera(45,1,.1,90);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene.add(new THREE.HemisphereLight(0xecfff5,0x596451,2.1));const sun=new THREE.DirectionalLight(0xffe4b9,2.3);sun.position.set(-5,8,4);scene.add(sun);const fill=new THREE.DirectionalLight(0xbad3f3,.9);fill.position.set(5,4,-5);scene.add(fill);
 const grass=mat(0x738961),earth=mat(0xa29475),wood=mat(0x77664c),metal=mat(0x3a5350,.48,.32),stone=mat(0x9aaca6),accent=mat(0xc5d2a9);
 box(scene,9.5,.18,6.3,0,-.09,-.1,earth);box(scene,9.2,.025,4.1,0,.013,-1.24,grass);box(scene,9.2,.032,1.7,0,.016,1.91,stone);
 const aisle=box(scene,6.2,.025,1.12,0,M.groundY-.0135,M.animalZ,earth);
 for(let x of [-M.sideWall,M.sideWall])box(scene,.15,.44,4.1,x,.22,-1.24,wood);
 box(scene,9.2,.44,.15,0,.22,-3.28,wood);
 // Continuous viewing barrier, no opening or user-controlled gate.
 const posts=[],rails=[],bars=[];
 for(let x=-4.5;x<=4.5;x+=.75)posts.push([x,.62,M.fenceZ]);
 for(let y of [.26,.63,1.19])rails.push([0,y,M.fenceZ]);
 for(let x=-4.35;x<4.5;x+=.3)bars.push([x,.69,M.fenceZ]);
 fenceBatch(.075,1.24,.12,posts,metal);fenceBatch(9.2,.07,.12,rails,metal);fenceBatch(.018,.9,.025,bars,metal);
 // Refuge canopy stands behind the aisle so its posts are outside travel envelope.
 for(let x of [-1.05,1.05])box(scene,.12,1.72,.12,x,.86,-3.02,wood);
 box(scene,2.55,.14,1.05,0,1.77,-2.85,wood);box(scene,2.3,.09,.94,0,1.86,-2.85,accent);
 const refuge=box(scene,1.95,.018,1.18,0,M.groundY-.009,M.animalZ,mat(0x5a7353));
 ({fixtureL,fixtureR,obstacle}=buildFixtures(scene,aisle,refuge,accent,metal));
 indicator=mat(0x78b579);box(scene,.2,.3,.2,4.2,.15,1.8,metal);box(scene,.23,.14,.23,4.2,.36,1.8,indicator);
 // Reuse original Blueback animal torso/head/ears and leg material. Replace
 // the four straight rigid rods with original two-segment visual articulation.
 animal=model({model:'animal'});const old=animal.children.slice(2,6);old.forEach(o=>animal.remove(o));
 const legMat=old[0].material,hoofMat=mat(0x534637);
 // Small original face and tail geometry within the conservative model envelope.
 const ell=(x,y,z,rx,ry,rz,m)=>{const a=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),m);a.position.set(x,y,z);a.scale.set(rx,ry,rz);animal.add(a);return a;};
 const faceMat=mat(0x8a694d),eyeMat=mat(0x2d261d,.38);
 ell(0,1.34,-1.49,.27,.18,.16,faceMat);
 for(const x of [-.31,.31])ell(x,1.60,-1.29,.075,.085,.07,eyeMat);
 const tail=ell(0,1.14,1.29,.10,.13,.26,legMat);tail.rotation.x=.3;
 let i=0;for(let x of [-.45,.45])for(let z of [-.65,.68]){
  const upper=cylinder(animal,.115,LEG.upper,legMat),lower=cylinder(animal,.087,LEG.lower,legMat),hoof=box(animal,.22,.13,.22,x,.065,z,hoofMat);
  legs.push({x,z,upper,lower,hoof,hip:new THREE.Vector3(x,LEG.hipY,z),knee:new THREE.Vector3(),foot:new THREE.Vector3(),pose:{},i:i++});
 }
 animal.scale.setScalar(.55);scene.add(animal);
 observer=new ResizeObserver(()=>{if(ready)resize();});observer.observe(canvas);resize();
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function draw(){
 animal.position.set(s.x,M.groundY,M.animalZ);animal.rotation.y=s.profile==='left'&&s.choice?Math.PI/2:s.profile==='right'&&s.choice?-Math.PI/2:0;
 for(const l of legs){
  const pose=legPose(s.travel/animal.scale.x,l.i,s.phase==='fault'?0:s.velocity,l.pose);
  l.foot.set(l.x,pose.footY,l.z+pose.footZ);l.knee.set(l.x,pose.kneeY,l.z+pose.kneeZ);
  connect(l.upper,l.hip,l.knee);connect(l.lower,l.knee,l.foot);l.hoof.position.set(l.x,.065+pose.lift,l.z+pose.footZ);
 }
 fixtureL.visible=s.left;fixtureR.visible=s.right;obstacle.visible=s.obstacle;indicator.color.setHex(s.obstacle?0xb95b37:0x75b579);
 const p=camera.aspect<.9?1.4:1;
 if(detail){camera.position.set(s.x+2.5*p,4.15*p,2.7*p);camera.lookAt(s.x,.65,M.animalZ);}
 else{camera.position.set(4.5*p,7.5*p,10.5*p);camera.lookAt(0,.15,-.45);}
 renderer.render(scene,camera);dirty=false;
}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 if(active&&s.phase==='observe'){acc+=elapsed;let n=0;const x=s.x,v=s.velocity;
  while(acc>=DT&&n++<6){step(s);acc-=DT;if(s.phase!=='observe'){dirty=true;break;}}
  if(!reduced.matches&&(x!==s.x||v!==s.velocity))dirty=true;
  // Force the final stationary pose even if the reduced-motion UI cadence
  // misses the arrival step; idle/refuge frames do not redraw unchanged meshes.
  if(v!==0&&s.velocity===0)dirty=true;
 }else acc=0;
 if(t-lastUI>100){ui();lastUI=t;if(reduced.matches&&active&&s.phase==='observe'&&s.velocity!==0)dirty=true;
  if(s.phase==='review')msg('Observation complete. The scripted choice is not a welfare score.');if(s.phase==='fault')msg('Model guard stopped the observation.');}
 if(dirty)draw();
}
function unavailable(){ready=false;cancelAnimationFrame(raf);observer?.disconnect();ids.forEach(id=>$('#'+id).disabled=true);$('#graphics').textContent='3D workspace unavailable';msg('Practice and export disabled without working 3D graphics. Reload to retry.');}
try{build();ready=true;resize();draw();$('#graphics').textContent='3D workspace ready';ui();raf=requestAnimationFrame(loop);}catch{unavailable();}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
function pause(){active=false;last=acc=0;}const resume=()=>{active=!document.hidden&&document.hasFocus();last=acc=0;};
window.addEventListener('blur',pause);window.addEventListener('focus',resume);document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());reduced.addEventListener('change',()=>dirty=true);
for(const id of ['left','right','obstacle'])$('#'+id).onclick=()=>{if(ready&&configure(s,id)){dirty=true;ui();msg(s.obstacle?'Test obstruction blocks the model observation.':'Layout updated; no animal contact.');}};
for(const p of ['left','right','rest'])$('#profile-'+p).onclick=()=>{if(ready&&chooseProfile(s,p)){dirty=true;ui();}};
$('#start').onclick=()=>{if(ready&&start(s)){last=acc=0;dirty=true;ui();msg('Observe the scripted behavior. No animal control is provided.');}};
$('#record').onclick=()=>{if(ready&&record(s)){dirty=true;ui();msg('Recorded a fictional model observation, not a qualification.');}};
$('#reset').onclick=()=>{if(ready){s=createRun();detail=false;last=acc=0;dirty=true;ui();msg('New miniature layout.');}};
$('#overview').onclick=()=>{detail=false;dirty=true;};$('#detail').onclick=()=>{detail=true;dirty=true;};
$('#narrate').onclick=()=>{msg(instructions);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instructions));}};
$('#export').onclick=()=>{if(!ready)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report(s),null,2)],{type:'application/json'}));a.href=url;a.download='habitat-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
