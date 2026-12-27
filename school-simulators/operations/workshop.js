import * as THREE from './three.module.js';
import {box,model,environment} from './practice3d-models.js';
import * as C from './workshop-core.js';
const $=id=>document.getElementById(id),canvas=$('view'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const ids=['A','B','C','bay0','bay1','repair','pause','resume'];
const instructions='Select A or B and dispatch to an available bay. Wait for the shared carriage before dispatching another pallet. Install the reserved cartridge when a bay fails. C can start only when A and B have been delivered.';
let s=C.create(),renderer,scene,camera,ready=false,dirty=true,last=0,acc=0,frame=0,visible=!document.hidden;
const pallets={},keys={},hits=[],lights=[],tools=[],displays=[];
const base=[-3.25,1.43,-.02],reserve=[3.25,1.43,-.02],toolPos=i=>[C.positions.bays[i]+.70,1.43,-.35];
function textPlate(g,title,x,y,z,w=1,h=.28){
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));mesh.position.set(x,y,z);g.add(mesh);
 setPlate(mesh,title);return mesh;
}
function setPlate(mesh,text){if(mesh.userData.text===text)return;mesh.userData.text=text;const t=mesh.material.map,c=t.image,ctx=c.getContext('2d');ctx.fillStyle='#132b36';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#789aa8';ctx.lineWidth=5;ctx.strokeRect(3,3,506,122);ctx.fillStyle='#e6f5f6';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 37px system-ui';ctx.fillText(text,256,64,476);t.needsUpdate=true}
function metal(g,w,h,d,x,y,z,col=0x929fa3){let o=box(g,w,h,d,x,y,z,col);o.material.metalness=.52;o.material.roughness=.34;return o}
function key(id,label,x,z){const b=box(scene,.66,.13,.42,x,1.465,z,0x375866);b.userData.action=id;hits.push(b);keys[id]=b;textPlate(scene,label,x,1.70,z+.20,.65,.19)}
function cartridge(color){let g=new THREE.Group();metal(g,.34,.38,.29,0,.19,0,color);metal(g,.23,.075,.35,0,.42,0,0x314653);box(g,.27,.05,.24,0,.045,0,0xe1a049);scene.add(g);return g}
function make(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x263947);camera=new THREE.PerspectiveCamera(40,1,.1,80);scene.add(environment('reasoning'));scene.add(new THREE.HemisphereLight(0xe6f2ff,0x625549,1.2));
 const sun=new THREE.DirectionalLight(0xffeacb,2.2);sun.position.set(-3,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:.5,far:20});sun.shadow.normalBias=.018;scene.add(sun);
 const table=model({model:'table'});table.scale.x=3.15;table.scale.z=2.8;scene.add(table);
 for(const [id,x] of Object.entries({A:-2.4,B:0,C:2.4})){
  box(scene,.92,.03,.84,x,1.385,1.22,0x596b75);box(scene,.92,.03,.84,x,1.385,-1.38,0x40796b);
  const g=new THREE.Group();metal(g,.81,.105,.67,0,.053,0,0x596e79);const old=model({model:'cube'});old.scale.set(.62,.46,.54);old.position.y=.105;g.add(old);textPlate(g,id,0,.41,.30,.47,.18);
  const selectMesh=box(g,.48,.065,.13,0,.54,.015,{A:0x86a6ba,B:0xc7a06a,C:0x7ba78c}[id]);selectMesh.userData.action=id;hits.push(selectMesh);pallets[id]=g;scene.add(g);key(id,id,x,1.76);
 }
 for(let i=0;i<2;i++){const x=C.positions.bays[i];box(scene,1.0,.03,.86,x,1.385,-.08,0x3f5862);
  for(const d of [-.42,.42])metal(scene,.04,.06,.8,x+d,1.43,-.08);
  metal(scene,1.13,.45,.08,x,1.82,-.61,0x405660);displays[i]=textPlate(scene,'BAY '+(i+1),x,1.86,-.558,1.08,.27);
  lights[i]=box(scene,.13,.13,.13,x-.54,2.08,-.60,0x8fafa3);lights[i].material.emissive=new THREE.Color(0x264b40);tools[i]=cartridge(0x809dab);
  key('bay'+i,'BAY '+(i+1),x,.60);
 }
 const spare=cartridge(0xd0aa69);tools.push(spare);box(scene,.62,.03,.58,base[0],1.385,base[2],0x693d32);box(scene,.62,.03,.58,reserve[0],1.385,reserve[2],0x5b7151);
 textPlate(scene,'QUARANTINE',base[0],1.89,-.32,.97,.23);textPlate(scene,'RESERVE',reserve[0],1.89,-.32,.85,.23);key('repair','REPAIR',reserve[0],.60);
 textPlate(scene,'COMPLETED PALLETS',0,2.23,-1.80,2.3,.32);textPlate(scene,'ONE SHARED LIFT · TWO BAYS',0,2.65,-1.80,3.1,.32);
 scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}});
 new ResizeObserver(()=>{dirty=true;draw()}).observe(canvas);
}
function draw(){if(!ready||!dirty)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;const k=Math.max(1,1.45/camera.aspect);camera.position.set(0,5.8*k,8.5*k);camera.lookAt(0,1.45,0);camera.updateProjectionMatrix();renderer.render(scene,camera);dirty=false;}
function lift(a,b,p){if(p<.25)return[a[0],a[1]+p*3.8,a[2]];if(p>.75)return[b[0],b[1]+(1-p)*3.8,b[2]];const q=(p-.25)*2;return[a[0]+(b[0]-a[0])*q,a[1]+.95,a[2]+(b[2]-a[2])*q]}
function allowed(id){if(['A','B','C'].includes(id))return C.eligible(s,id);if(id==='bay0'||id==='bay1')return C.canDispatch(s,Number(id.at(-1)));if(id==='repair')return C.canRecover(s);if(id==='pause')return C.active(s)&&!s.paused;if(id==='resume')return s.paused;return false}
function visuals(){
 if(!ready)return;
 for(const id of ['A','B','C'])pallets[id].position.set(...C.palletPosition(s,id));
 for(let i=0;i<2;i++){const b=s.bays[i],bad=['fault','repair'].includes(b.phase);const col=bad?0xef835c:b.phase==='idle'?0x8ba4a0:0x58dfab;lights[i].material.color.setHex(col);lights[i].material.emissive.setHex(bad?0x9b3421:b.phase==='idle'?0x15332c:0x1b654b);setPlate(displays[i],b.phase==='idle'?'BAY '+(i+1)+' / READY':b.job+' / '+b.phase.toUpperCase());tools[i].position.set(...toolPos(i));}
 tools[2].position.set(...reserve);
 if(s.spare==='reserved'){
  const t=s.transfer,p=t.elapsed/t.duration,idx=s.repairBay;
  tools[idx].position.set(...(p<.5?lift(toolPos(idx),base,p*2):base));
  tools[2].position.set(...(p<.5?reserve:lift(reserve,toolPos(idx),(p-.5)*2)));
 }else if(s.spare==='used'){tools[s.repairBay].position.set(...base);tools[2].position.set(...toolPos(s.repairBay));}
 for(const [id,k] of Object.entries(keys)){const on=allowed(id),sel=s.selected===id;k.material.color.setHex(sel?0xe4b768:on?0x4ca594:0x364651);k.material.emissive.setHex(sel?0x6b451a:on?0x12372b:0);}
 dirty=true;
}
function sync(){const count=Object.values(s.jobs).filter(j=>j.phase==='done').length,inventory=C.tools(s);
 for(let i=0;i<2;i++){const b=s.bays[i];$('b'+i).textContent=b.job?b.job+' · '+b.phase+' · '+s.jobs[b.job].remaining+' work ticks':'Ready';}
 $('carriage').textContent=s.transfer?s.transfer.kind+' · '+s.transfer.elapsed+'/'+s.transfer.duration:'Available';$('ticks').textContent=String(s.tick);$('reserve').textContent=s.spare;$('completed').textContent=count+' / 3';$('tools').textContent=inventory.online+' online · '+inventory.faulted+' faulted · '+inventory.quarantined+' quarantined';
 const prompt=C.finished(s)?'All three pallets delivered. Export the verified fictional run.':s.paused?'Simulation paused.':s.bays.some(b=>b.phase==='fault')?'Equipment fault: wait for carriage, then install reserve.':s.selected?'Pallet '+s.selected+' selected. Dispatch to an available bay.':C.eligible(s,'C')?'Dependencies complete. Select pallet C.':'Select A or B. C requires both deliveries.';
 if($('feedback').textContent!==prompt)$('feedback').textContent=prompt;
 for(const id of ids)$(id).disabled=!ready||!allowed(id);$('export').disabled=!ready||!C.finished(s);$('reset').disabled=!ready;$('scenario').disabled=!ready;}
function perform(id){if(!ready||!allowed(id))return;let ok=false;if(['A','B','C'].includes(id))ok=C.select(s,id);else if(id.startsWith('bay'))ok=C.dispatch(s,Number(id.at(-1)));else if(id==='repair')ok=C.recover(s);else if(id==='pause')ok=C.pause(s);else if(id==='resume')ok=C.resume(s);if(ok){visuals();sync();draw()}}
function loop(t){frame=0;if(!ready||!visible)return;if(!last)last=t;acc=Math.min(acc+Math.max(0,t-last),100);last=t;let moved=false,phase=s.transfer?.kind;
 for(let n=0;acc>=1000/60&&n<6;n++){acc-=1000/60;moved=C.tick(s)||moved}
 if(moved){sync();if(!reduce.matches||phase!==s.transfer?.kind||!s.transfer){visuals();draw()}}
 frame=requestAnimationFrame(loop)}
function fail(){ready=false;cancelAnimationFrame(frame);frame=0;$('graphics').textContent='3D unavailable — exercise disabled. Reload to recover.';sync()}
for(const id of ids)$(id).addEventListener('click',()=>perform(id));$('reset').addEventListener('click',()=>{if(!ready)return;s=C.create($('scenario').value==='fault');acc=0;visuals();sync();draw()});
$('export').addEventListener('click',()=>{if(!ready)return;const result=C.outcome(s);if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='blueback-fictional-workshop.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('narrate').addEventListener('click',()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instructions))}else $('feedback').textContent=instructions;});
canvas.addEventListener('pointerup',e=>{if(!ready)return;const r=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);const h=ray.intersectObjects(hits,false)[0];if(h)perform(h.object.userData.action)});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(!visible){cancelAnimationFrame(frame);frame=0;last=0;acc=0}else if(ready&&!frame){last=0;frame=requestAnimationFrame(loop)}});window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);if('speechSynthesis'in window)speechSynthesis.cancel()});
try{make();ready=true;$('graphics').textContent='3D workspace ready';visuals();sync();draw();frame=requestAnimationFrame(loop)}catch(e){console.warn(e.message);fail()}
