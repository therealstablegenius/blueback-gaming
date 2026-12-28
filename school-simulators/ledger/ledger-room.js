import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import * as C from './ledger-room-core.js';
const $=id=>document.getElementById(id),canvas=$('view'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const ids=['scenario','reset','transferA','transferB','pause','resume','audit','quarantine','restore','record','export'];
const peers=['A','B'],rack={},cartridge={},slots={},buttons={},hits=[];
const scenarioNames={tampered:'Altered longer replica',longer:'Two honest replicas',tie:'Equal-height tie'};
let renderer,scene,camera,observer,screen,s=null,available=false,initializing=false,actionBusy=false,frame=0,last=0,acc=0,dirty=true,active=!document.hidden;
const instruction='Move each fictional data cartridge into its reader. Verify both sets of records. In the altered scenario isolate replica B, restore its exercise checkpoint, then verify again. Record the successful reconciliation or the equal-height hold.';
const msg=t=>{if($('feedback').textContent!==t)$('feedback').textContent=t};
function mat(color,roughness=.55,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return{c,ctx:c.getContext('2d'),t}}
function label(txt,bg='#102c3e',fg='#f5fbff'){const o=surface(256,96);o.ctx.fillStyle=bg;o.ctx.fillRect(0,0,256,96);o.ctx.fillStyle=fg;o.ctx.font='bold 35px system-ui';o.ctx.textAlign='center';o.ctx.fillText(txt,128,60);o.t.needsUpdate=true;return o.t}
function plate(g,w,h,x,y,z,txt,horizontal=false){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:label(txt),side:THREE.DoubleSide}));o.position.set(x,y,z);if(horizontal)o.rotation.set(-Math.PI/2,0,Math.PI);else o.rotation.y=Math.PI;g.add(o);return o}
function actionKey(g,id,txt,x,z){const o=box(g,.43,.11,.25,x,.98,z,mat(0x547f83,.42,.3));plate(o,.415,.23,0,.057,0,txt,true);o.userData.action=id;hits.push(o);buttons[id]=o}
function build(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x142536);camera=new THREE.PerspectiveCamera(41,1,.1,60);
 scene.add(new THREE.HemisphereLight(0xe7f5ff,0x72818a,2.5));const lamp=new THREE.DirectionalLight(0xfff0d9,2.6);lamp.position.set(4,6,-5);scene.add(lamp);
 const floor=mat(0x405467,.88),wall=mat(0x8b9ba5,.85),metal=mat(0x8197a4,.34,.62),dark=mat(0x202d3a,.56,.18),rail=mat(0x657a87,.34,.66),accent=mat(0x376e7a,.6,.25);
 box(scene,8.6,.12,7.3,0,-.06,0,floor);box(scene,8.6,3.5,.15,0,1.75,2.7,wall);box(scene,.15,3.5,7.3,4.3,1.75,0,wall);
 for(let x=-3;x<=3;x+=2)box(scene,1.5,.05,.03,x,2.93,2.61,metal);
 for(const id of peers){
  const p=C.position(id,0),d=C.position(id,C.distance),x=p.x;
  const r=model({model:'server'});r.position.set(x,0,.70);scene.add(r);rack[id]=r;
  // Replace the model's decorative seven LEDs with actual per-block status lamps.
  r.children.forEach(o=>{if(o.geometry?.parameters?.width===.15&&o.geometry?.parameters?.height===.07)o.visible=false});
  plate(scene,.75,.27,x,2.25,.25,'REPLICA '+id);
  slots[id]=[];
  for(let i=0;i<4;i++){const led=box(scene,.16,.09,.035,x-.36,.38+i*.29,.225,mat(0x556770,.4,.16));slots[id].push(led)}
  // Geometry is a classroom rail model, centered exactly on the documented path.
  box(scene,.53,.10,C.MODEL.rackZ-C.MODEL.dockZ+.30,x,1.00,(p.z+d.z)/2,dark);
  box(scene,.10,.055,C.MODEL.rackZ-C.MODEL.dockZ+.30,x,1.075,(p.z+d.z)/2,rail);
  box(scene,Math.abs(p.x-d.x)+.30,.10,.53,(p.x+d.x)/2,1.00,d.z,dark);
  box(scene,Math.abs(p.x-d.x)+.30,.055,.10,(p.x+d.x)/2,1.075,d.z,rail);
  box(scene,.45,1.00,.31,x,.50,d.z,accent);
  box(scene,.60,.10,.48,d.x,1.00,d.z,metal);
  const item=new THREE.Group();item.position.set(p.x,p.y,p.z);
  const body=box(item,C.MODEL.cartridgeWidth,.18,C.MODEL.cartridgeDepth,0,0,0,mat(id==='A'?0x3d8ea0:0xc89d56,.42,.35));
  body.userData.action='transfer'+id;plate(body,.455,.24,0,.092,0,id,true);
  for(let j=-1;j<=1;j++)box(item,.05,.035,.09,j*.10,.091,.11,metal);
  scene.add(item);cartridge[id]=item;hits.push(body);
 }
 // Reuse the original console mesh, with a generated audit display rather than its mock bars.
 const consoleModel=model({model:'console'});consoleModel.position.set(0,0,.83);scene.add(consoleModel);
 consoleModel.children.forEach(o=>{if(o.geometry?.parameters?.width===.15&&o.geometry?.parameters?.height===.03)o.visible=false});
 screen=surface(768,480);const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.33,.81),new THREE.MeshBasicMaterial({map:screen.t}));panel.position.set(0,1.75,.853);panel.rotation.y=Math.PI;scene.add(panel);
 box(scene,2.15,.86,.65,0,.43,-1.77,dark);box(scene,2.15,.10,.67,0,.89,-1.77,metal);
 for(const [i,k] of [['audit','VERIFY'],['quarantine','ISOLATE'],['restore','RESTORE'],['record','RECORD']].entries())actionKey(scene,k[0],k[1],.79-i*.53,-1.81);
 plate(scene,.8,.24,0,.72,-2.11,'AUDIT DESK');
 // Dock outlines with physical stops, no false LED states.
 for(const id of peers){const p=C.position(id,C.distance);box(scene,.57,.06,.05,p.x,1.085,p.z-.19,accent)}
 observer=new ResizeObserver(()=>{dirty=true;draw()});observer.observe(canvas);
}
function fit(w,h){camera.aspect=w/h;camera.updateProjectionMatrix();const k=Math.max(1,1.18/(w/h));camera.position.set(.10,3.9*k,-7.1*k);camera.lookAt(0,1.16,-.15)}
function draw(){
 if(!available||!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const pr=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*pr)||canvas.height!==Math.floor(h*pr))renderer.setSize(w,h,false);fit(w,h);
 if(s)for(const id of peers){const p=C.position(id,s.rail[id]);cartridge[id].position.set(p.x,p.y,p.z)}
 renderer.render(scene,camera);dirty=false;
}
function stateText(id){
 if(!s)return 'Loading';
 if(s.audited?.peers[id])return id==='B'&&s.quarantined?'QUARANTINED':s.audited.peers[id].valid?'VALID':'INVALID';
 if(s.active===id)return s.paused?'PAUSED':'IN TRANSIT';
 return C.docked(s,id)?'DOCKED / UNVERIFIED':'AT RACK / UNVERIFIED';
}
function allowed(){
 const usable=available&&!initializing&&!actionBusy&&!!s;
 return {scenario:available&&!initializing&&!actionBusy&&!s?.active,reset:available&&!initializing&&!actionBusy&&!s?.active,
 transferA:usable&&C.canTransfer(s,'A'),transferB:usable&&C.canTransfer(s,'B'),pause:usable&&!!s.active&&!s.paused,resume:usable&&!!s.active&&s.paused,
 audit:usable&&C.canAudit(s),quarantine:usable&&C.canQuarantine(s),restore:usable&&C.canRestore(s),record:usable&&C.canRecord(s),export:usable&&s.recorded};
}
function display(){
 const {ctx,c,t}=screen;ctx.fillStyle='#081a27';ctx.fillRect(0,0,c.width,c.height);ctx.font='bold 36px system-ui';ctx.fillStyle='#e7f5ff';ctx.fillText('LOCAL REPLICA AUDIT',30,55);
 if(s)for(const [i,id] of peers.entries()){
  const x=40+i*370;ctx.fillStyle='#b7c8d7';ctx.font='bold 28px system-ui';ctx.fillText('REPLICA '+id,x,120);
  const status=s.audited?.peers[id];ctx.fillStyle=status?(status.valid?'#8be6bd':'#f4a49b'):'#e8c16d';ctx.font='bold 25px system-ui';ctx.fillText(stateText(id).split(' / ')[0],x,159);
  for(let j=0;j<4;j++){const present=j<s.branches[id].length;ctx.fillStyle=present?(status?(status.valid?'#397a64':status.errors.some(e=>e.index===j)?'#a44b4c':'#68504d'):'#385e73'):'#253642';ctx.fillRect(x+j*75,196,57,65);if(present){ctx.fillStyle='#eff7ff';ctx.font='25px monospace';ctx.fillText(String(j),x+j*75+18,236)}}
  ctx.fillStyle='#a7bbcd';ctx.font='22px monospace';ctx.fillText('BLOCKS '+s.branches[id].length,x,303);
 }
 ctx.fillStyle='#dcebf4';ctx.font='bold 30px system-ui';ctx.fillText(s?.audited?'DECISION: '+(s.audited.winner?'REPLICA '+s.audited.winner:'HOLD'):'AWAITING AUDIT',30,380);ctx.fillStyle='#9db5c8';ctx.font='22px monospace';ctx.fillText('FICTIONAL LAB  /  NO LIVE NETWORK',30,445);t.needsUpdate=true;
}
function update(){
 const a=allowed();ids.forEach(id=>$(id).disabled=!a[id]);
 const scenarioText=s?'Loaded: '+scenarioNames[s.scenario]:'No exercise loaded';
 if($('activeScenario').textContent!==scenarioText)$('activeScenario').textContent=scenarioText;
 for(const [id,key] of Object.entries(buttons))key.material.color.setHex(a[id]?0x468a7d:0x37434b);
 if(!s)return;
 for(const id of peers){const verify=s.audited?.peers[id],pos=s.rail[id];$('state'+id).textContent=stateText(id);$('blocks'+id).textContent=(s.branches[id].length-1)+' record blocks after genesis';$('tip'+id).textContent='Tip: '+s.branches[id].at(-1).hash;
 $('balance'+id).textContent=verify?.valid?'Verified virtual cents '+verify.balance.cash+' · units '+verify.balance.units+' · fees '+verify.balance.fees:verify?'No verified balance · '+verify.errors.map(e=>'block '+e.index+': '+e.reason).join('; '):'No verified balance';
 $('rail'+id).textContent=(100*pos/C.distance).toFixed(0)+'%';
 slots[id].forEach((m,j)=>{const color=j>=s.branches[id].length?0x29343d:verify?(verify.valid?0x51b98f:verify.errors.some(e=>e.index===j)?0xd15f57:0x8e655b):0xb6a163;m.material.color.setHex(color);m.material.emissive.setHex(color);m.material.emissiveIntensity=.21;});
 }
 $('ticks').textContent=s.ticks;$('decision').textContent=s.audited?(s.audited.winner?'Replica '+s.audited.winner:'Hold tie'):'Not yet audited';
 $('auditNote').textContent=s.audited?.reason??'The comparison stays locked until both cartridges are seated.';
 display();dirty=true;draw();
}
async function load(){
 if(!available||initializing||actionBusy||s?.active)return;initializing=true;s=null;update();msg('Preparing bounded SHA-256 exercise…');
 try{s=await C.create($('scenario').value);if(available){msg(instruction);$('graphics').textContent='3D workspace ready'}}
 catch(e){msg(e.message);$('graphics').textContent='SHA-256 workspace unavailable';}
 finally{initializing=false;update()}
}
async function run(id){
 if(!allowed()[id])return;actionBusy=true;update();
 let ok=false,t='';
 try{
  if(id==='transferA'||id==='transferB'){ok=C.transfer(s,id.at(-1));t='Cartridge moving on the classroom rail.'}
  if(id==='pause'){ok=C.pause(s);t='Transfer paused.'}
  if(id==='resume'){ok=C.resume(s);t='Transfer resumed.'}
  if(id==='audit'){msg('Recomputing SHA-256 payloads and account journal…');ok=await C.audit(s);t=s.audited?.reason??'Audit blocked.'}
  if(id==='quarantine'){ok=C.quarantine(s);t='Invalid replica B isolated. Restore its exercise checkpoint.'}
  if(id==='restore'){ok=C.restore(s);t='Checkpoint restored. Verify both replicas again.'}
  if(id==='record'){ok=C.record(s);t='Reconciliation recorded. Local export enabled.'}
  if(available)msg(ok?t:'Action blocked by classroom gate.');
 }catch(e){if(available)msg('Action stopped: '+e.message)}
 finally{actionBusy=false;acc=0;last=0;update()}
}
function loop(t){
 if(!available)return;frame=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 if(active&&s?.active&&!s.paused&&!actionBusy){acc+=elapsed;let count=0;const prior=s.active;while(acc>=C.MODEL.dt&&count++<6){C.step(s);acc-=C.MODEL.dt;if(!s.active){msg('Cartridge '+prior+' seated in the reader.');update();break}}
 if(!reduce.matches&&count)dirty=true;if(s.ticks%6< count){$('ticks').textContent=s.ticks;$('rail'+prior).textContent=(100*s.rail[prior]/C.distance).toFixed(0)+'%';}}
 else acc=0;if(dirty)draw();
}
function unavailable(){available=false;cancelAnimationFrame(frame);observer?.disconnect();ids.forEach(id=>$(id).disabled=true);$('graphics').textContent='3D workspace unavailable';msg('Movement, verification and export disabled. Reload to restore the workspace.')}
for(const id of ids)if(!['scenario','export','reset'].includes(id))$(id).onclick=()=>run(id);
$('reset').onclick=load;
$('export').onclick=()=>{if(!allowed().export)return;const record=C.report(s);if(!record)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));a.href=url;a.download='fictional-ledger-reconciliation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('narrate').onclick=()=>{msg(instruction);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instruction))}};
canvas.addEventListener('pointerup',e=>{if(!available||!s)return;const b=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);const hit=ray.intersectObjects(hits,true)[0];if(hit){let o=hit.object;while(o&&!o.userData.action)o=o.parent;if(o)run(o.userData.action)}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable()});
function suspend(){active=false;last=acc=0;}function resume(){active=!document.hidden;last=acc=0;}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());window.addEventListener('blur',suspend);window.addEventListener('focus',resume);
window.addEventListener('pagehide',()=>{available=false;cancelAnimationFrame(frame);observer?.disconnect();renderer?.dispose();if('speechSynthesis'in window)speechSynthesis.cancel()});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
try{build();available=true;draw();load();frame=requestAnimationFrame(loop)}catch(e){unavailable();console.error(e)}
