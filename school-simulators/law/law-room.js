import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {buildSchoolCourt} from './simkit-court-view.js';
import {M,createRun,dock,take,drive,pause,step,review,storePacket,record,report} from './law-core.js';
import {makeCartWheel,rollCartWheels,makeDockMarker} from './law-cart-view.js';
const $=id=>document.getElementById(id),canvas=$('view'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ids=['takeA','takeB','toReview','pause','review','toArchive','store','record','reset','overview','detail','export'];
const instructions='Load a fictional packet at archive, move to review, mark reviewed only at the dock, return to archive and unload. Repeat for the other packet. Record and export only after both are returned.';
let s=createRun(),ready=false,dirty=true,detail=false,active=!document.hidden,raf=0,last=0,acc=0,lastUI=0,scene,camera,renderer,observer,cart,packets={},seals={},packetY={},wheels=[];
const mat=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
function msg(t){if($('feedback').textContent!==t)$('feedback').textContent=t;}
function ui(){
 const where=dock(s),stage=s.carried?s.packets[s.carried]:null,stopped=s.direction===0;
 for(const [id,value] of Object.entries({packetA:s.packets.A,packetB:s.packets.B,position:s.z.toFixed(3),distance:s.distance.toFixed(3),dock:where||'in aisle',carried:s.carried||'none'}))if($(id).textContent!==value)$(id).textContent=value;
 for(const [id,allowed] of Object.entries({takeA:where==='archive'&&!s.carried&&s.packets.A==='archived',takeB:where==='archive'&&!s.carried&&s.packets.B==='archived',toReview:stopped&&stage==='in-transit'&&where!=='review',pause:!stopped,review:where==='review'&&stage==='in-transit',toArchive:stopped&&stage==='reviewed'&&where!=='archive',store:where==='archive'&&stage==='reviewed',record:!s.recorded&&where==='archive'&&!s.carried&&Object.values(s.packets).every(x=>x==='returned'),reset:true,overview:true,detail:true,export:s.recorded}))$(id).disabled=!ready||!allowed;
 $('objective').textContent=s.recorded?'Both items returned and recorded.':!stopped?'Cart moving. Pause or let it arrive at the marked dock.':!s.carried?Object.values(s.packets).every(x=>x==='returned')?'Record the completed run.':'Load an archived packet.':stage==='in-transit'?where==='review'?'Mark the packet reviewed at the dock.':'Move the packet toward review.':where==='archive'?'Unload the returned packet.':'Move the reviewed packet back to archive.';
}
// Original room's static boxes share materials; instance unit boxes with exact
// geometry dimensions and transforms instead of one draw call per panel.
function batchRoom(court){
 const byMaterial=new Map(),before=court.children.filter(c=>c.isMesh).length;
 for(const o of court.children.slice()){
  if(o.geometry?.type!=='BoxGeometry'||Array.isArray(o.material))continue;
  if(!byMaterial.has(o.material))byMaterial.set(o.material,[]);
  byMaterial.get(o.material).push(o);
 }
 const unit=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
 for(const [material,meshes] of byMaterial){
  const batch=new THREE.InstancedMesh(unit,material,meshes.length);
  meshes.forEach((o,i)=>{const {width,height,depth}=o.geometry.parameters;scale.set(width*o.scale.x,height*o.scale.y,depth*o.scale.z);matrix.compose(o.position,o.quaternion,scale);batch.setMatrixAt(i,matrix);court.remove(o);o.geometry.dispose();});
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();court.add(batch);
 }
 canvas.dataset.roomMeshesBefore=String(before);canvas.dataset.roomMeshesAfter=String(court.children.filter(c=>c.isMesh).length);
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x81929c);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;camera=new THREE.PerspectiveCamera(45,1,.1,100);
 scene.add(new THREE.HemisphereLight(0xfff9ed,0x525e74,2.2));const key=new THREE.DirectionalLight(0xffe8c9,2.5);key.position.set(5,12,7);scene.add(key);const fill=new THREE.DirectionalLight(0xcbdfff,.9);fill.position.set(-7,8,-8);scene.add(fill);
 const court=buildSchoolCourt();for(const c of court.children.slice())if(c.userData.role)court.remove(c);batchRoom(court);scene.add(court);
 const blue=mat(0x227ca7),gold=mat(0xc28b37),rail=mat(0xb8af92),metal=mat(0x718c97,.32,.55),wood=mat(0x805339),rubber=mat(0x20252b),teal=mat(0x3f8b85);
 for(const x of [-.74,.74])box(scene,.09,.026,5.94,x,.025,-.5,rail);
 for(const [z,m] of [[M.archiveZ,blue],[M.reviewZ,gold]]){scene.add(makeDockMarker(THREE,m,z));for(const x of [-.78,.78])box(scene,.07,.65,.07,x,.34,z,m);}
 cart=new THREE.Group();scene.add(cart);box(cart,.88,.11,.92,0,.30,0,metal);const cartDeck=box(cart,.88,.09,.92,0,.90,0,wood);for(const x of [-.39,.39])for(const z of [-.38,.38]){box(cart,.065,.62,.065,x,.60,z,metal);const w=makeCartWheel(THREE,rubber,gold,x,z);cart.add(w);wheels.push(w);}
 box(cart,.88,.07,.06,0,1.21,.42,metal);for(const x of [-.39,.39])box(cart,.05,.30,.05,x,1.05,.42,metal);
 // Archive shelf remains just outside the marked cart path, not a real court fixture.
 box(scene,.52,.85,1.55,1.07,.425,M.archiveZ,teal);const archiveDeck=box(scene,.60,.08,1.65,1.07,.89,M.archiveZ,wood);
 // At construction only: compute the actual support height and scaled folder underside.
 // All supports translate in Z only; cache each Y, preserving original packet geometry.
 const topY=o=>{o.updateWorldMatrix(true,false);return new THREE.Box3().setFromObject(o,true).max.y;};
 const deckY=topY(cartDeck),shelfY=topY(archiveDeck);
 for(const id of ['A','B']){const p=model({model:'folder'});p.scale.setScalar(.42);const top=p.children[0];top.material=mat(id==='A'?0x267cab:0xc18b38);const seal=box(p,.22,.035,.34,.32,.27,.04,mat(0x3aaf77));seal.visible=false;seals[id]=seal;p.updateMatrixWorld(true);const underside=new THREE.Box3().setFromObject(p,true).min.y;packetY[id]={cart:deckY-underside,archive:shelfY-underside};scene.add(p);packets[id]=p;}
 observer=new ResizeObserver(resize);observer.observe(canvas);resize();
}
function resize(){if(!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function draw(){cart.position.z=s.z;rollCartWheels(wheels,s.z);
 for(const [i,id] of ['A','B'].entries()){const p=packets[id];seals[id].visible=['reviewed','returned'].includes(s.packets[id]);if(s.carried===id)p.position.set(0,packetY[id].cart,s.z);else p.position.set(1.07,packetY[id].archive,M.archiveZ+(i===0?-.34:.34));}
 const k=camera.aspect<.95?1.5:1;if(detail){camera.position.set(2.5*k,3.4*k,s.z+3.6*k);camera.lookAt(0,.5,s.z);}else{camera.position.set(10*k,14*k,17*k);camera.lookAt(0,1,-3);}
 renderer.render(scene,camera);dirty=false;}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 if(active&&s.direction!==0){acc+=elapsed;let n=0;while(acc>=M.dt&&n++<6){step(s);acc-=M.dt;if(s.direction===0){dirty=true;break;}}if(!reduced.matches)dirty=true;}else acc=0;
 if(t-lastUI>=100){ui();lastUI=t;if(reduced.matches&&active&&s.direction!==0)dirty=true;}if(dirty)draw();}
function unavailable(){ready=false;cancelAnimationFrame(raf);observer?.disconnect();ids.forEach(id=>$(id).disabled=true);$('graphics').textContent='3D workspace unavailable';msg('Movement, recording and export disabled. Reload to retry.');}
try{build();ready=true;draw();$('graphics').textContent='3D workspace ready';ui();raf=requestAnimationFrame(loop);}catch{unavailable();}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
function act(fn,text){if(ready&&fn()){dirty=true;last=acc=0;ui();msg(text);}}
$('takeA').onclick=()=>act(()=>take(s,'A'),'Packet A loaded.');$('takeB').onclick=()=>act(()=>take(s,'B'),'Packet B loaded.');
$('toReview').onclick=()=>act(()=>drive(s,'review'),'Moving toward review.');$('pause').onclick=()=>act(()=>pause(s),'Paused in place.');
$('review').onclick=()=>act(()=>review(s),'Fictional review recorded.');$('toArchive').onclick=()=>act(()=>drive(s,'archive'),'Returning to archive.');
$('store').onclick=()=>act(()=>storePacket(s),'Packet returned.');$('record').onclick=()=>act(()=>record(s),'Both packets returned. Run recorded.');
$('reset').onclick=()=>act(()=>{s=createRun();detail=false;return true;},'Exercise reset.');
$('overview').onclick=()=>{if(ready){detail=false;dirty=true;}};$('detail').onclick=()=>{if(ready){detail=true;dirty=true;}};
$('narrate').onclick=()=>{msg(instructions);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instructions));}};
$('export').onclick=()=>{if(!ready||!s.recorded)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report(s),null,2)],{type:'application/json'}));a.href=url;a.download='courtroom-exhibit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function freeze(){active=false;last=acc=0;}function resume(){active=!document.hidden&&document.hasFocus();last=acc=0;}
window.addEventListener('blur',freeze);window.addEventListener('focus',resume);document.addEventListener('visibilitychange',()=>document.hidden?freeze():resume());reduced.addEventListener('change',()=>dirty=true);
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
