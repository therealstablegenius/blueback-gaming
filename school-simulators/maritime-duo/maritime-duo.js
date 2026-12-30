import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,SHIPS,BASIN,BUOYS,createRun,step,selectShip,dock,exportRun} from './maritime-duo-core.js';
const $=s=>document.querySelector(s),view=$('#view');
const controls=[...document.querySelectorAll('[data-input],[data-ship]'),$('#dock'),$('#overview'),$('#follow'),$('#reset')];
let run=createRun(),renderer,scene,camera,ships={},dirty=true,follow=false,ready=false,recoveryPending=false,raf=0,last=0,acc=0,previousContactCount=0;
const keys=new Set(),pointers=new Map(),touchOn=n=>[...pointers.values()].includes(n);
const inputMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brake'};
const active=n=>[...keys].some(k=>inputMap[k]===n)||touchOn(n);
const clearInput=()=>{keys.clear();pointers.clear();acc=0;last=0;};
function msg(s){$('#feedback').textContent=s;}
function update(){
 const p=run.ships[run.active],s=SHIPS[run.active];
 $('#active').textContent=s.name;$('#speed').textContent=p.speed.toFixed(2);$('#heading').textContent=(p.yaw*180/Math.PI).toFixed(1);
 $('#distance').textContent=Math.hypot(p.x-s.x,p.z-BASIN.berthZ).toFixed(1);
 $('#count').textContent=Object.values(run.ships).filter(v=>v.docked).length+' / 2';
 $('#contacts').textContent=run.contacts;$('#objective').textContent=run.completed?'Both berths secured':'Berth both vessels';
 for(const b of document.querySelectorAll('[data-ship]')){b.setAttribute('aria-pressed',String(b.dataset.ship===run.active));b.disabled=!ready||run.ships[b.dataset.ship].docked;}
 for(const b of document.querySelectorAll('[data-input]'))b.disabled=!ready||p.docked||run.completed;
 $('#dock').disabled=!ready||p.docked||run.completed;
}
const mat=(color,roughness=.65,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
function vessel(id){
 const s=SHIPS[id],g=new THREE.Group(),l=s.length,b=s.beam;
 const hull=new THREE.Shape();const points=[[-b*.4,l*.5],[b*.4,l*.5],[b*.5,l*.30],[b*.5,-l*.22],[b*.30,-l*.39],[0,-l*.5],[-b*.30,-l*.39],[-b*.5,-l*.22],[-b*.5,l*.30]];
 points.forEach(([x,z],i)=>i===0?hull.moveTo(x,-z):hull.lineTo(x,-z));hull.closePath();
 const shell=new THREE.Mesh(new THREE.ExtrudeGeometry(hull,{depth:.65,bevelEnabled:false}),mat(id==='cargo'?0x203d55:0xf1e9dc,.5,.19));shell.rotation.x=-Math.PI/2;shell.position.y=-.10;g.add(shell);
 const deck=new THREE.Mesh(new THREE.ShapeGeometry(hull),mat(id==='cargo'?0x925a3b:0xa69e86,.78));deck.rotation.x=-Math.PI/2;deck.position.y=.56;g.add(deck);
 const white=mat(0xe5e8e4),glass=mat(0x163b54,.22,.20),steel=mat(0x808f97,.48,.5),dark=mat(0x253644);
 if(id==='cargo'){
  box(g,b*.76,.83,l*.24,0,.97,l*.23,white);box(g,b*.81,.36,l*.23,0,1.56,l*.21,glass);box(g,b*.78,.09,l*.24,0,1.79,l*.21,white);
  const colors=[mat(0xa94e37),mat(0x2f7380),mat(0xc3a66c),mat(0x344b65)];
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){const x=(i-.5)*b*.42,z=-l*.20+j*l*.14;box(g,b*.37,.47,l*.125,x,.8,z,colors[(j+i)%4]);for(let k=0;k<4;k++)box(g,.025,.43,l*.128,x-b*.15+k*b*.10,.8,z,steel);}
 }else{
  // Seat each original tier on its support; keep the side details at their tier-relative offsets.
  const tierHeight=.36;
  let supportY=deck.position.y;
  for(let j=0;j<3;j++){const w=b*(.80-j*.10),d=l*(.65-j*.11),y=supportY+tierHeight/2;box(g,w,tierHeight,d,0,y,l*.04,white);for(const sign of [-1,1]){box(g,.028,.15,d*.87,sign*w*.501,y+.04,l*.04,glass);for(let k=0;k<10;k++)box(g,.038,.16,.035,sign*w*.505,y+.04,l*.04-d*.39+k*d*.086,white);}supportY+=tierHeight;}
  const glassHeight=.24,stackHeight=.44;
  box(g,b*.56,glassHeight,l*.12,0,supportY+glassHeight/2,-l*.12,glass);box(g,b*.42,stackHeight,l*.13,0,supportY+stackHeight/2,l*.12,dark);
 }
 const stripe=mat(id==='cargo'?0xe5b559:0x5fbfbb);
 for(const x of [-1,1])box(g,.025,.10,l*.42,x*(b*.50-.015),.35,l*.03,stripe);
 const border=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b,.025,l)),new THREE.LineBasicMaterial({color:id==='cargo'?0xffce76:0x91f0e6}));border.position.y=.03;g.add(border);
 return g;
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xadc3cc);
 camera=new THREE.PerspectiveCamera(43,1,.1,180);
 renderer=new THREE.WebGLRenderer({canvas:view,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 scene.add(new THREE.HemisphereLight(0xe1f3ff,0x4f5d55,2.2));const sun=new THREE.DirectionalLight(0xffe5c1,2.0);sun.position.set(-12,30,12);scene.add(sun);
 const quay=mat(0x8a9495,.94),edge=mat(0x52636b,.78),water=mat(0x247b91,.32,.08),lane=mat(0xb7dfd9,.62),mark=mat(0xefc069,.7);
 box(scene,35,.08,40,0,-.1,1,water);
 for(const x of [-16.5,16.5]){box(scene,3,1,36,x,.25,1,quay);box(scene,.18,.24,34,x>0?15.09:-15.09,.20,1,edge);}
 box(scene,33,1,3,0,.25,-17.5,quay);box(scene,31,.23,.16,0,.2,-16.08,edge);box(scene,33,1,3,0,.25,19.5,quay);
 for(let i=-14;i<=14;i+=4){box(scene,.3,.42,.42,i,.93,-16.8,edge);box(scene,.3,.42,.42,i,.93,18.8,edge);}
 for(const [id,s] of Object.entries(SHIPS)){
  const z=BASIN.berthZ,d=s.length+4,w=s.beam+1.3,c=id==='cargo'?mark:lane;
  for(const sign of [-1,1]){box(scene,.095,.022,d,s.x+sign*w/2,.015,z,c);box(scene,w,.022,.095,s.x,.015,z+sign*d/2,c);}
  for(let zi=-5;zi<=12;zi+=3)box(scene,.045,.018,1.2,s.x,.009,zi,lane);
  ships[id]=vessel(id);scene.add(ships[id]);
 }
 for(const b of BUOYS){const buoy=model({model:'buoy'});buoy.position.set(b.x,0,b.z);scene.add(buoy);}
 const resize=()=>{const w=view.clientWidth,h=view.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}};
 new ResizeObserver(resize).observe(view);resize();
}
function render(){for(const id of Object.keys(ships)){const p=run.ships[id];ships[id].position.set(p.x,0,p.z);ships[id].rotation.y=p.yaw;}
 const p=run.ships[run.active];
 if(follow){camera.position.set(p.x+12,16,p.z+14);camera.lookAt(p.x,0,p.z-1);}else{const zoom=camera.aspect<.8?1.55:1;camera.position.set(18*zoom,43*zoom,28*zoom);camera.lookAt(0,0,0);}
 renderer.render(scene,camera);dirty=false;
}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.10,(t-last)/1000):0;last=t;
 const p=run.ships[run.active],thrust=Number(active('forward'))-Number(active('back')),steer=Number(active('left'))-Number(active('right')),brake=active('brake');
 if(!p.docked&&(thrust||steer||brake||p.speed||p.yawRate)){acc+=elapsed;let count=0;while(acc>=DT&&count++<6){step(run,{thrust,steer,brake});acc-=DT;dirty=true;}
 if(run.contacts!==previousContactCount){const hit=run.events.findLast(e=>e.type==='contact-rejected');if(hit)msg('Motion blocked: '+hit.detail+'. Steer or reverse away.');previousContactCount=run.contacts;}update();}else acc=0;
 if(dirty)render();
}
function unavailable(){ready=false;recoveryPending=false;cancelAnimationFrame(raf);clearInput();$('#resume').hidden=true;$('#resume').disabled=true;$('#graphics').textContent='3D workspace unavailable';controls.forEach(b=>b.disabled=true);msg('3D rendering is unavailable. No virtual task credit can be earned.');}
function restored(){
 if(ready||!renderer||!scene||!camera)return;
 try{
  if(renderer.getContext().isContextLost())return;
  dirty=true;render();
  clearInput();recoveryPending=true;
  $('#resume').hidden=false;$('#resume').disabled=false;
  $('#graphics').textContent='3D workspace restored — paused';
  msg('Graphics recovered. Vessel positions and progress are held. Select Resume to continue.');
 }catch{unavailable();}
}
function resume(){
 if(!recoveryPending||document.hidden)return;
 try{
  if(renderer.getContext().isContextLost()){unavailable();return;}
  clearInput();recoveryPending=false;ready=true;
  $('#resume').hidden=true;$('#resume').disabled=true;
  for(const b of controls)b.disabled=false;
  $('#graphics').textContent='3D workspace ready';msg('Resumed. Use new input to control the vessel.');
  update();dirty=true;raf=requestAnimationFrame(loop);
 }catch{unavailable();}
}
try{build();ready=true;$('#graphics').textContent='3D workspace ready';update();raf=requestAnimationFrame(loop);}catch(e){unavailable();}
view.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
view.addEventListener('webglcontextrestored',restored);$('#resume').addEventListener('click',resume);
view.addEventListener('keydown',e=>{if(inputMap[e.code]&&ready){e.preventDefault();keys.add(e.code);}});
window.addEventListener('keyup',e=>keys.delete(e.code));view.addEventListener('blur',clearInput);
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',clearInput);
for(const b of document.querySelectorAll('[data-input]')){
 b.addEventListener('pointerdown',e=>{if(!ready||b.disabled)return;e.preventDefault();pointers.set(e.pointerId,b.dataset.input);b.setPointerCapture(e.pointerId);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>pointers.delete(e.pointerId));
 b.addEventListener('keydown',e=>{if(ready&&!b.disabled&&['Space','Enter'].includes(e.code)&&!e.repeat){e.preventDefault();pointers.set('key-'+b.dataset.input,b.dataset.input);}});
 b.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();pointers.delete('key-'+b.dataset.input);}});b.addEventListener('blur',()=>pointers.delete('key-'+b.dataset.input));
}
for(const b of document.querySelectorAll('[data-ship]'))b.addEventListener('click',()=>{if(!ready)return;clearInput();if(selectShip(run,b.dataset.ship)){msg(SHIPS[run.active].name+' bridge selected.');dirty=true;update();}else msg('Stop the current vessel before switching.');});
$('#dock').addEventListener('click',()=>{if(!ready)return;if(dock(run)){clearInput();msg(run.completed?'Both vessels secured. Exercise complete.':'Berth secured. Switch to the other bridge.');dirty=true;}else msg('Move fully into the marked berth, align and stop before securing.');update();});
$('#reset').addEventListener('click',()=>{if(!ready)return;clearInput();run=createRun();previousContactCount=0;msg('Exercise restarted.');dirty=true;update();});
$('#overview').onclick=()=>{follow=false;dirty=true;};$('#follow').onclick=()=>{follow=true;dirty=true;};
$('#narrate').onclick=()=>{const text='Operate both fictional vessels. Align with each marked berth and stop to secure it. Avoid contact with markers, quays and the other vessel.';msg(text);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(text));}};
$('#export').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(exportRun(run),null,2)],{type:'application/json'}));a.href=u;a.download='maritime-duo-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
