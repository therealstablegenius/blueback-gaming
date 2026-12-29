import * as THREE from './three.module.js';
import {model,box,environment} from './practice3d-models.js';
import * as C from './accountability-core.js';
const $=id=>document.getElementById(id),canvas=$('view'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const actions=['toReview','inspect','returnPacket','repair','sendSummary','ack','pause','resume','record'];
const instruction='At intake, transfer the sealed fictional request. Review it independently. Return an incomplete packet, attach the missing marker, and review again. Send only the separate summary, then acknowledge receipt and record the outcome.';
const xPos=C.MODEL.positions,buttons={},hits=[],stationPress=C.createStationPress();
let renderer,scene,camera,observer,packet,summary,receipt,s=null,ready=false,dirty=true,last=0,acc=0,frame=0,active=!document.hidden;
function label(g,title,x,y,z,w=1.74,h=.38){
 const c=document.createElement('canvas');c.width=512;c.height=112;const ctx=c.getContext('2d');
 ctx.fillStyle='#152d3b';ctx.fillRect(0,0,512,112);ctx.strokeStyle='#769daa';ctx.lineWidth=5;ctx.strokeRect(3,3,506,106);ctx.fillStyle='#e6f3f5';ctx.font='bold 39px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,256,56,470);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));mesh.position.set(x,y,z);g.add(mesh);return mesh;
}
function key(station,x,z){
 const g=new THREE.Group();g.position.set(x,1.49,z);const b=box(g,.85,.12,.36,0,0,0,0x3c716a);
 b.userData.station=station;hits.push(b);buttons[station]=b;scene.add(g);
}
function make(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x243644);
 camera=new THREE.PerspectiveCamera(41,1,.1,80);scene.add(environment('court'));
 scene.add(new THREE.HemisphereLight(0xe6f2ff,0x5c5344,1.15));const lamp=new THREE.DirectionalLight(0xffebcf,2.1);lamp.position.set(-3,7,5);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);Object.assign(lamp.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:18});lamp.shadow.normalBias=.018;scene.add(lamp);
 for(const [station,x] of Object.entries(xPos)){
  const table=model({model:'table'});table.position.x=x;table.scale.x=.8;scene.add(table);
  box(scene,1.66,.065,.84,x,1.41,-.22,0x405d69);
  box(scene,1.66,.065,.47,x,1.41,.36,0x58747b);
  for(const dz of [-.64,.20])box(scene,1.66,.07,.035,x,1.46,dz,0x2b424e);
  const title={intake:'INTAKE',review:'PRIVATE REVIEW',response:'SUMMARY RECEIPT'}[station];
  label(scene,title,x,1.86,-.83);
  key(station,x,.73);
 }
 // Separate rear request path and front summary path, not a security boundary.
 for(const z of [-.22,.36])box(scene,6.25,.035,.052,0,1.45,z,0x708a91);
 const away=box(scene,.045,.55,.70,1.08,1.72,-.48,0x315263);away.material.roughness=.85;
 packet=model({model:'folder'});packet.scale.setScalar(.66);scene.add(packet);
 box(packet,1.18,.045,.77,0,.265,0,0x9b745a);const seal=box(packet,.25,.04,.19,.38,.31,.08,0x4e9d89);seal.userData.marker=true;
 summary=new THREE.Group();box(summary,.74,.07,.40,0,.045,0,0xe6e5d4);box(summary,.48,.025,.035,0,.09,-.09,0x4b827a);box(summary,.36,.025,.035,-.05,.09,.03,0x4b827a);receipt=new THREE.Group();receipt.name='receipt-tab';receipt.position.set(.304,.08,-.10);
 // The local hinge is at the lower rear edge. The .18 unit tab rests on
 // the paper when pressed and stays clear of both printed strips.
 box(receipt,.105,.024,.18,0,.012,.09,0xd88a26);
 summary.add(receipt);scene.add(summary);scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.receiveShadow=true;o.castShadow=true}});
 observer=new ResizeObserver(()=>{dirty=true;draw()});observer.observe(canvas);
}
function stationAction(station){
 const opts={intake:['repair','toReview'],review:['inspect','returnPacket','sendSummary'],response:['ack']}[station];
 return opts.find(a=>C.allowed(s,a));
}
function draw(){
 if(!ready||!dirty)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h,false);camera.aspect=w/h;const k=Math.max(1,1.35/camera.aspect);camera.position.set(0,4.35*k,7.4*k);camera.lookAt(0,1.36,-.1);camera.updateProjectionMatrix();
 renderer.render(scene,camera);dirty=false;
}
function visuals(){
 if(!s)return;
 const x=C.position(s,'packet'),y=C.position(s,'summary');
 packet.position.set(x,1.45,-.22);packet.children.find(o=>o.userData.marker).visible=s.complete;
 receipt.rotation.x=C.receiptAngle(s);summary.visible=y!==null;summary.position.set(y??0,1.47,.36);
 for(const [st,key] of Object.entries(buttons)){const ok=!!stationAction(st);key.material.color.setHex(ok?0x4ca594:0x364651);key.material.emissive.setHex(ok?(stationPress.station===st?0x346454:0x12372b):0);}
 dirty=true;
}
function sync(){
 for(const a of actions)$(a).disabled=!ready||!C.allowed(s,a);
 $('reset').disabled=!ready||!!s?.active;$('scenario').disabled=!ready||!!s?.active;
 $('export').disabled=!ready||!s?.recorded;
 if(!s)return;
 $('packet').textContent=s.active?.item==='packet'?(s.paused?'PAUSED':'IN TRANSIT'):('Sealed request at '+s.packet);
 $('review').textContent=({pending:'Awaiting inspection',rejected:'INCOMPLETE · return for correction',verified:'VERIFIED · request remains private'})[s.review];
 $('summary').textContent=s.acknowledged?'RECEIPT ACKNOWLEDGED':s.active?.item==='summary'?(s.paused?'PAUSED':'IN TRANSIT'):s.summary?'Summary at '+s.summary:'Not created';
 $('ticks').textContent=String(s.ticks);$('progress').textContent=s.active?Math.floor(100*s.active.step/C.MODEL.ticksPerMove)+'%':'—';
}
function load(){stationPress.cancel();if(!ready||s?.active)return;s=C.create($('scenario').value);acc=0;last=0;$('feedback').textContent=instruction;sync();visuals();draw();}
function run(a){
 stationPress.cancel();
 if(!ready||!s)return;
 if(!C.act(s,a)){$('feedback').textContent='That action is not available at this stage.';visuals();draw();return;}
 const messages={toReview:'Request moving to independent review.',inspect:s.review==='rejected'?'Incomplete marker detected. Return the sealed request and correct it.':'Verified. A separate summary has been created.',returnPacket:'Returning the request to intake.',repair:'Marker attached. Transfer the packet for a fresh review.',sendSummary:'Summary moving; sealed request stays at review.',ack:'Receipt acknowledged. The amber tab is folded down.',record:'Verified synthetic outcome ready to export.',pause:'Transfer paused.',resume:'Transfer resumed.'};
 $('feedback').textContent=messages[a];sync();visuals();draw();
}
function loop(t){
 if(!ready)return;
 if(!active){last=0;acc=0;frame=requestAnimationFrame(loop);return}
 if(s?.active&&!s.paused){if(last)acc+=Math.min((t-last)/1000,.10);let n=0,ended=false;while(acc>=C.MODEL.dt&&n++<6&&s.active){acc-=C.MODEL.dt;C.tick(s);ended=!s.active}
 if(n){sync();if(!reduce.matches||ended){visuals();draw();}if(ended){acc=0;$('feedback').textContent='Transfer docked. Continue with the highlighted station.';}}
 }else{acc=0;if(dirty)draw()}
 last=t;frame=requestAnimationFrame(loop);
}
function fail(){
 stationPress.cancel();ready=false;cancelAnimationFrame(frame);observer?.disconnect();$('graphics').textContent='3D workspace unavailable';$('feedback').textContent='Reload to restore the classroom workspace. No outcome can be exported.';sync();
}
for(const a of actions)$(a).addEventListener('click',()=>run(a));$('reset').addEventListener('click',load);
$('export').addEventListener('click',()=>{if(!ready)return;const r=C.report(s);if(!r)return;const url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='synthetic-accountability.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('narrate').addEventListener('click',()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instruction))}else $('feedback').textContent=instruction});
// Raycast only active gestures; a release by itself never changes the model.
function stationAt(e){
 if(!ready||!active||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return null;
 const r=canvas.getBoundingClientRect();
 if(r.width<=0||r.height<=0||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return null;
 const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
 return ray.intersectObjects(hits,false)[0]?.object.userData.station??null;
}
function refreshPress(){if(ready){visuals();draw()}}
function cancelPress(){const wasHeld=stationPress.station;stationPress.cancel();if(wasHeld)refreshPress()}
canvas.addEventListener('pointerdown',e=>{
 const station=stationAt(e);
 if(stationPress.begin(e,station,station?stationAction(station):null)){
  try{canvas.setPointerCapture(e.pointerId)}catch{} // leave/cancel also clear ownership
 }
 refreshPress();
});
canvas.addEventListener('pointermove',e=>{
 if(!stationPress.station)return;
 const wasHeld=stationPress.station;stationPress.move(e,stationAt(e));if(wasHeld!==stationPress.station)refreshPress();
});
canvas.addEventListener('pointerup',e=>{
 if(!stationPress.station)return;
 const wasHeld=stationPress.station,station=stationAt(e),action=stationPress.finish(e,station,station?stationAction(station):null);
 if(action)run(action);else if(wasHeld!==stationPress.station)refreshPress();
});
for(const type of ['pointercancel','lostpointercapture','pointerleave'])canvas.addEventListener(type,e=>{
 const wasHeld=stationPress.station;stationPress.interrupt(e);if(wasHeld!==stationPress.station)refreshPress();
});
window.addEventListener('blur',cancelPress);
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 if(s?.active&&!s.paused)C.act(s,'pause');
 fail();
});
canvas.addEventListener('webglcontextrestored',()=>{
 if(ready||!s||!renderer||!observer)return;
 try{
  last=acc=0;ready=true;observer.observe(canvas);visuals();draw();sync();
  $('graphics').textContent='3D workspace ready';
  $('feedback').textContent=s.paused?'Workspace restored. Resume the paused transfer.':'Workspace restored. Review the station indicators.';
  frame=requestAnimationFrame(loop);
 }catch{fail();}
});
document.addEventListener('visibilitychange',()=>{active=!document.hidden;last=0;acc=0;cancelPress();});
try{make();ready=true;load();$('graphics').textContent='3D workspace ready';frame=requestAnimationFrame(loop)}catch{fail()}
