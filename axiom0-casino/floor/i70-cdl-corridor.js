import * as THREE from './three.module.js';
import {createDevCab} from './cab-devkit/cab.js';
import {I70_ROUTE, gamePointAtMile, gameTangentAtMile} from './i70-route.js';
import {EXITS, STOPS, I70_LENGTH_MI} from './i70-exits.js';
import {buildDistant} from './i70-fleet.js';
import {rigLayout} from './cdl-training-core.js';
import {buildInspectionRig,articulateInspectionRig,disposeInspectionRig} from './cdl-rig-view.js';
import {SCALE, CAMPUSES, COURSE_MILES, CHECKS, fleetFor,slotPose,frameAt,newTrip,inspect,ready,dispatch,targetOf,canPark,park,resumeRest,retryApproach,advance,nextExit,mapReadout,exportResult} from './i70-cdl-corridor-core.js';

const $=id=>document.getElementById(id),canvas=$('scene'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const query=new URLSearchParams(location.search),originQuery=query.get('origin'),kindQuery=query.get('configuration');if(['kc','stl'].includes(originQuery))$('origin').value=originQuery;if(['single','doubles','triples'].includes(kindQuery))$('rig').value=kindQuery;
let run=newTrip($('origin').value,$('rig').value),renderer,scene,camera,campus,road,rig,parts=[],cockpit,wheel,parked=0,paused=false,available=false,inspectionFocus='',last=performance.now(),lastHud=0,lastPhase='',lastExit='',sign,ground,dirty=true;
let devCab,lookYaw=0,lookPitch=0,lookPointer=null;
const pressed=new Set(),held=new Set();
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),mat=(color,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const asphalt=mat(0x424951),metal=mat(0x9ea9af,.43,.26),navy=mat(0x193f58,.47,.14);
function box(parent,x,y,z,w,h,d,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;}
function dispose(group){if(!group)return;group.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){m?.map?.dispose();m?.dispose();}});}
function signPlane(text,width=12,height=3,ink='#f4f6f6',background='#1b5b58'){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.fillStyle=background;g.fillRect(0,0,1024,256);g.strokeStyle='#f1eece';g.lineWidth=10;g.strokeRect(18,18,988,220);g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;g.font='bold 52px system-ui';g.fillText(text,512,128,940);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));return p;
}
function instance(parent,geometry,material,transforms){
 const m=new THREE.InstancedMesh(geometry,material,transforms.length),o=new THREE.Object3D();
 transforms.forEach((p,i)=>{o.position.set(p.x,p.y||0,p.z);o.rotation.set(0,p.yaw||0,0);o.scale.set(p.sx||1,p.sy||1,p.sz||1);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();parent.add(m);return m;
}
function dataGeometry(data,mapper=z=>z,paint=0x27567e){
 const color=new THREE.Color(paint),p=[],c=[];
 for(let i=0;i<data.position.length;i+=3){p.push(data.position[i],data.position[i+1],mapper(data.position[i+2]));const k=data.kind[i]||0;c.push(data.color[i]*(k?color.r:1),data.color[i+1]*(k?color.g:1),data.color[i+2]*(k?color.b:1));}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
}
const painted=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.13,side:THREE.DoubleSide});
function buildCampus(city){
 if(campus){scene.remove(campus);dispose(campus);}campus=new THREE.Group();scene.add(campus);const cfg=CAMPUSES[city],fleet=fleetFor(city);
 // The terminal is a fictional training scene, not a surveyed parcel or live fleet. Every parked unit is instanced original low-detail fleet geometry.
 const residents=fleet.filter(v=>!(city===run.origin&&v.slot===run.slot));parked=residents.length;
 const layout=rigLayout('triples'),tractors=[],trailers=[],dollies=[];
 for(const v of residents){const p=slotPose(v.slot);tractors.push(p);for(const tr of layout.trailers)trailers.push({x:p.x,z:p.z+tr.front-3.3});for(const d of layout.dollies)dollies.push({x:p.x,z:p.z+d.axle});}
 const tr=layout.trailers[0],mapper=z=>z<=-3.6?tr.rear+(z+6.85):z>=2.05?tr.front+(z-3.3):tr.rear+3.25+(z+3.6)*(tr.length-4.5)/5.65;
 // Local trailer data is remapped to the first trailer's relative coordinates, subsequent transforms translate it.
 instance(campus,dataGeometry(buildDistant('tractor')),painted(),tractors);
 instance(campus,dataGeometry(buildDistant('box'),mapper),painted(),trailers);
 if(dollies.length){instance(campus,new THREE.BoxGeometry(1.75,.38,1.4),metal,dollies.map(p=>({...p,y:.65})));const wheels=[];for(const p of dollies)for(const x of [-.95,.95])wheels.push({...p,x:p.x+x,y:.5});const geo=new THREE.CylinderGeometry(.5,.5,.30,8);geo.rotateZ(Math.PI/2);instance(campus,geo,mat(0x1a2128),wheels);}
 box(campus,0,-.17,36,212,.25,725,asphalt);box(campus,0,-.65,36,1500,.25,1500,mat(0x667d5e));
 const rowLines=[];for(let i=0;i<10;i++)rowLines.push({x:0,z:i*47-211.5+11,y:.025});instance(campus,new THREE.BoxGeometry(150,.025,.13),mat(0xe9be62),rowLines);
 const concrete=mat(0xa9b5b9),brick=mat(0x8c5144),glass=mat(0x365767,.22,.20);
 box(campus,-43,5,330,66,10,25,brick);box(campus,43,5,330,67,10,25,concrete);box(campus,-43,10.2,330,68,.4,27,navy);box(campus,43,10.2,330,69,.4,27,navy);
 for(let i=0;i<8;i++){box(campus,-70+i*7,5.8,317.3,5,2.4,.08,glass);box(campus,16+i*7,3.3,317.3,5.2,5.5,.13,mat(0x4d626a));}
 const school=signPlane('BLUEBACK UNIVERSITY • '+city.toUpperCase(),58,5),company=signPlane('TRUTH LOGISTICS • '+city.toUpperCase(),59,5);
 school.position.set(-43,10.8,316.5);school.rotation.y=Math.PI;company.position.set(43,10.8,316.5);company.rotation.y=Math.PI;campus.add(school,company);
 box(campus,0,.025,266,36,.04,44,mat(0x52646c));const pad=signPlane('TRAINING / DISPATCH',18,3);pad.position.set(0,4,294);pad.rotation.y=Math.PI;campus.add(pad);
 // The selected training rig is displayed separately in its inspection bay.
 if(rig)disposeInspectionRig(rig);rig=buildInspectionRig(run.kind,'blue');campus.add(rig);rig.position.set(0,0,270);parts=[];
 canvas.dataset.parked=parked;canvas.dataset.fleet=cfg.count;canvas.dataset.city=city;canvas.dataset.mode='campus';canvas.dataset.trailerCount=rigLayout(run.kind).trailers.length;
}
// Terrain/road chunks reuse the exact stored, eased Blueback centerline. 110 m/map mile; geometry is deliberately compressed.
let chunks=[];
function roadChunk(index){
 const a=index*2,b=Math.min(I70_LENGTH_MI+1,a+2),pos=[],colors=[],idx=[];
 const strip=(low,high,y,color,start,end,step=.035)=>{
  const col=new THREE.Color(color);let prev=-1;
  const add=m=>{const f=frameAt(m,1,0),k=pos.length/3;for(const d of [low,high]){pos.push(f.x+f.rx*d,y,f.z+f.rz*d);colors.push(col.r,col.g,col.b);}if(prev>=0)idx.push(prev,prev+1,k,prev+1,k+1,k);prev=k;};
  for(let m=start;m<end;m+=step)add(m);add(end);
 };
 for(const d of [-1,1]){
  strip(Math.min(d*6.5,d*17.5),Math.max(d*6.5,d*17.5),.015,0x343b40,a,b);
  for(const k of [6.85,17.10])strip(d*k-.065,d*k+.065,.033,k===6.85?0xe6c75e:0xdbe1df,a,b);
  for(let m=Math.ceil(a*SCALE/14)*14/SCALE;m<b;m+=14/SCALE)strip(d*11.2-.055,d*11.2+.055,.041,0xe8efed,m,Math.min(b,m+6/SCALE),.025);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
 const group=new THREE.Group();group.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.91})));
 const trees=[];for(let j=0;j<18;j++){const m=a+(j+.5)*(b-a)/18,side=j%2?1:-1,d=39+(j*47%67),f=frameAt(m,side,d);trees.push({x:f.x,z:f.z,y:4+(j%3),sx:.85+(j%4)*.15,sy:1+(j%3)*.2,sz:.85+(j%4)*.15});}
 instance(group,new THREE.ConeGeometry(3.6,7,7),mat(0x42684e),trees);instance(group,new THREE.CylinderGeometry(.28,.45,3.4,6),mat(0x665d47),trees.map(t=>({...t,y:1.7,sx:1,sy:1,sz:1})));
 road.add(group);return group;
}
function updateRoad(mile){const center=Math.floor(mile/2);for(let i=Math.max(0,center-4);i<=Math.min(125,center+4);i++)if(!chunks[i])chunks[i]=roadChunk(i);
 for(let i=0;i<chunks.length;i++)if(chunks[i]){if(Math.abs(i-center)>6){road.remove(chunks[i]);dispose(chunks[i]);chunks[i]=null;}else chunks[i].visible=Math.abs(i-center)<=4;}
}
function makeRoad(){
 if(devCab){devCab.dispose();devCab=null;}
 if(road){scene.remove(road);dispose(road);}road=new THREE.Group();scene.add(road);chunks=[];sign=null;lastExit='';
 ground=new THREE.Mesh(new THREE.PlaneGeometry(2300,2300),mat(0x6a815c));ground.rotation.x=-Math.PI/2;ground.position.y=-.68;road.add(ground);
 updateRoad(run.mile);
 if(rig)disposeInspectionRig(rig);rig=buildInspectionRig(run.kind,'blue');road.add(rig);parts=articulateInspectionRig(rig);
 // Original teaching cab interior. No OEM instrumentation or calibrated optical mirrors.
 cockpit=new THREE.Group();road.add(cockpit);
 const dark=mat(0x1b2731,.55),dash=mat(0x344552,.65),hood=navy;
 box(cockpit,0,1.48,4.90,1.72,.72,1.55,hood);box(cockpit,0,2.02,3.87,2.03,.20,.65,dash);box(cockpit,0,1.82,3.73,2.08,.43,.48,dark);
 for(const x of [-1.04,1.04]){box(cockpit,x*1.06,2.72,4.12,.085,1.45,.10,dark);box(cockpit,x,2.02,3.2,.13,.30,1.5,dark);}
 box(cockpit,0,3.36,4.12,2.2,.15,.2,dark);box(cockpit,.48,2.18,3.42,.17,.12,.12,metal);
 wheel=new THREE.Group();wheel.position.set(.48,2.26,3.34);const ring=new THREE.Mesh(new THREE.TorusGeometry(.28,.038,10,30),dark);wheel.add(ring);box(wheel,0,0,0,.49,.065,.06,dark);box(wheel,0,0,0,.13,.13,.08,metal);wheel.rotation.x=-.32;cockpit.add(wheel);
 const gaugeMat=mat(0x1b2a2c,.25);for(const x of [.21,.48,.75]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,.025,20),gaugeMat);m.rotation.x=Math.PI/2;m.position.set(x,2.12,3.63);cockpit.add(m);}
 devCab=createDevCab();devCab.group.visible=false;road.add(devCab.group);lookYaw=lookPitch=0;
 canvas.dataset.mode='drive';canvas.dataset.trailerCount=rigLayout(run.kind).trailers.length;
}
function setSceneForPhase(force=false){
 const inCampus=['campus','turnaround','complete'].includes(run.phase);
 if(inCampus){scene.fog.near=960;scene.fog.far=1800;if(force||!campus||canvas.dataset.city!==run.city||lastPhase!==run.phase){road?.remove(rig);buildCampus(run.city);}campus.visible=true;if(road)road.visible=false;$('view').value='campus';}
 else{scene.fog.near=570;scene.fog.far=1150;if(force||!road||canvas.dataset.mode!=='drive'){campus?.remove(rig);makeRoad();$('view').value=run.origin==='stl'?'devkit':'cab';}road.visible=true;if(campus)campus.visible=false;}
 lastPhase=run.phase;dirty=true;
}
function updateSign(){
 const ex=nextExit(run.mile,run.dir);if(!ex)return;const key=run.dir+':'+ex[1];
 if(key===lastExit)return;lastExit=key;
 if(sign){road.remove(sign);dispose(sign);}sign=new THREE.Group();const f=frameAt(ex[0],run.dir,23);sign.position.set(f.x,0,f.z);sign.rotation.y=f.yaw;
 box(sign,0,2.8,0,.18,5.6,.18,metal);
 const p=signPlane('EXIT '+ex[1]+'  •  '+ex[2].replace('·','/'),11,2.6);p.rotation.y=Math.PI;p.position.set(0,5.7,0);sign.add(p);road.add(sign);
}
function renderPose(){
 const isCampus=['campus','turnaround','complete'].includes(run.phase);
 if(isCampus){
  camera.fov=65;camera.updateProjectionMatrix();
  if(inspectionFocus==='terminal'){camera.position.set(95,48,235);camera.lookAt(0,6,330);}else if(inspectionFocus){const l=rigLayout(run.kind),local=inspectionFocus==='tractor'?5.5:inspectionFocus==='couplings'?(l.trailers[0].rear+1.2):l.rear;camera.position.set(11,6,270+local+9);camera.lookAt(0,1.7,270+local);}
  else{const wide=Math.max(1,.8/camera.aspect);camera.position.set(245*wide,295*wide,-330*wide);camera.lookAt(0,0,40);}
 }else{
  const lead=run.parts[0],f=frameAt(run.mile,run.dir,run.lat);ground.position.x=lead.x;ground.position.z=lead.z;updateRoad(run.mile);updateSign();
  run.parts.forEach((p,i)=>{parts[i].position.set(p.x,0,p.z);parts[i].rotation.y=p.yaw;});
  cockpit.position.set(lead.x,0,lead.z);cockpit.rotation.y=lead.yaw;wheel.rotation.z=-run.steer*.75;
  const view=$('view').value,cab=view==='cab',developer=view==='devkit';parts[0].visible=!(cab||developer);cockpit.visible=cab;
  devCab.group.visible=developer;devCab.group.position.set(lead.x,0,lead.z);devCab.group.rotation.y=lead.yaw;
  if(developer){devCab.update({...run,trailers:rigLayout(run.kind).trailers.length});canvas.dataset.telemetryMph=devCab.data.current.mph.toFixed(1);canvas.dataset.monitorCount='6';canvas.dataset.mirrorFrames=String(devCab.mirrorFrames);}
  if(developer){const p=V(camera.aspect<1.2?.07:.34,2.83,1.68).applyAxisAngle(V(0,1,0),lead.yaw).add(V(lead.x,0,lead.z));camera.position.copy(p);const y=lead.yaw+lookYaw;camera.lookAt(p.x+Math.sin(y)*30,p.y+Math.tan(-.11+lookPitch)*30,p.z+Math.cos(y)*30);camera.fov=camera.aspect<1.2?81:65;camera.updateProjectionMatrix();}
  else {camera.fov=65;camera.updateProjectionMatrix();}
  if(developer){}else if(cab){const p=V(.48,2.61,2.70).applyAxisAngle(V(0,1,0),lead.yaw).add(V(lead.x,0,lead.z));camera.position.copy(p);camera.lookAt(p.x+f.tx*42,.7,p.z+f.tz*42);}
  else{const back=reduce.matches?43:40;camera.position.set(lead.x-f.tx*back+f.rx*12,18,lead.z-f.tz*back+f.rz*12);camera.lookAt(lead.x-f.tx*8,2,lead.z-f.tz*8);}
 }
}
function mapDraw(){
 const c=$('map'),g=c.getContext('2d');if(!g)return;g.clearRect(0,0,c.width,c.height);
 const minX=-94.7,maxX=-90.1,minY=38.5,maxY=39.2;
 const xy=(lon,lat)=>[10+(lon-minX)/(maxX-minX)*(c.width-20),8+(maxY-lat)/(maxY-minY)*(c.height-16)];
 g.strokeStyle='#6ab9a3';g.lineWidth=3;g.beginPath();I70_ROUTE.forEach((r,i)=>{const [x,y]=xy(r[1],r[2]);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
 for(const city of ['kc','stl']){const r=mapReadout({mile:CAMPUSES[city].mile});const [x,y]=xy(r.longitude,r.latitude);g.fillStyle='#a9bcc9';g.fillRect(x-3,y-3,6,6);}
 const r=mapReadout(run),[x,y]=xy(r.longitude,r.latitude);g.fillStyle='#ffcc74';g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();
}
function status(){
 const campusPhase=['campus','turnaround'].includes(run.phase),t=targetOf(run),dir=run.dir>0?'EAST':'WEST',dist=t?Math.abs(t.mile-run.mile):0;
 const msg=run.phase==='campus'?'Complete the virtual walk-around and dispatch.':run.phase==='turnaround'?'Destination reached. Inspect rig at the receiving school, then dispatch the return.':run.phase==='rest'?'Columbia practice stop recorded. Continue when ready.':run.phase==='missed'?'Checkpoint missed. Retry the approach, slow down and park in the marked right lane.':run.phase==='complete'?'Round trip completed. Export the fictional training record.':paused?'Paused. Resume to continue.':canPark(run)?'Parked within checkpoint window. Record your stop.':dist<1?'Approaching required stop • slow and park in the right lane.':run.lat<7.9||run.lat>16.1?'Road edge warning • steer toward the right lane.':'I-70 '+dir+' • Drive to the next required stop.';if($('status').textContent!==msg)$('status').textContent=msg;
 $('campus-name').textContent=CAMPUSES[run.city].name;$('company').textContent=CAMPUSES[run.city].company;
 $('fleet').textContent=CAMPUSES[run.city].count+' virtual triple-ready tractors • '+run.rigId+' • '+rigLayout(run.kind).trailers.length+' active trailer(s)';
 $('inspection').hidden=!campusPhase;$('terminal-view').hidden=!['campus','turnaround','complete'].includes(run.phase);$('drive-readout').hidden=['campus','turnaround','complete'].includes(run.phase);$('hud-speed').textContent=Math.round(run.speed*2.23694)+' mph';$('hud-mile').textContent='Mile '+run.mile.toFixed(2)+' '+dir;$('hud-stop').textContent=t?'Stop '+dist.toFixed(1)+' mi':'Completed';document.querySelectorAll('[data-check]').forEach(b=>b.setAttribute('aria-pressed',String(run.inspected.includes(b.dataset.check))));
 for(const id of ['origin','rig','unit'])$(id).disabled=run.phase!=='campus';
 $('view').disabled=['campus','turnaround','complete'].includes(run.phase);$('reset-look').hidden=$('view').value!=='devkit'||$('view').disabled;
 $('advance').textContent=run.phase==='campus'?'Dispatch outbound':run.phase==='turnaround'?'Dispatch return':run.phase==='rest'?'Continue after stop':run.phase==='missed'?'Retry approach':run.phase==='complete'?'Round trip complete':'Record checkpoint stop';
 $('advance').disabled=!available||(campusPhase?!ready(run):run.phase==='drive'?!canPark(run):run.phase==='complete');
 $('pause').disabled=run.phase!=='drive';$('pause').textContent=paused?'Resume':'Pause';
 const ex=nextExit(run.mile,run.dir);$('exit').textContent=ex?ex[1]+' '+ex[2]:'—';$('speed').textContent=Math.round(run.speed*2.23694)+' mph';$('mile').textContent=run.mile.toFixed(2)+' · '+dir;$('target').textContent=t?t.label+' · '+dist.toFixed(1)+' mi':'Completed';$('progress').textContent=run.completed.length+' / 4 stops';$('angle').textContent=run.art.toFixed(1)+'°';$('distance').textContent=run.mapMiles.toFixed(2)+' / '+COURSE_MILES.toFixed(2);
 canvas.dataset.phase=run.phase;canvas.dataset.ticks=run.ticks;canvas.dataset.mile=run.mile.toFixed(4);canvas.dataset.parts=run.parts.length;mapDraw();
}
canvas.addEventListener('pointerdown',e=>{if($('view').value!=='devkit')return;lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus();});
canvas.addEventListener('pointermove',e=>{if(lookPointer?.id!==e.pointerId)return;lookYaw=THREE.MathUtils.clamp(lookYaw-(e.clientX-lookPointer.x)*.003,-1.05,1.05);lookPitch=THREE.MathUtils.clamp(lookPitch+(e.clientY-lookPointer.y)*.003,-.46,.46);lookPointer.x=e.clientX;lookPointer.y=e.clientY;dirty=true;});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{lookPointer=null;});
$('reset-look').onclick=()=>{lookYaw=lookPitch=0;dirty=true;canvas.focus();};
$('view').addEventListener('change',()=>{lookYaw=lookPitch=0;dirty=true;status();});
function clear(){lookPointer=null;held.clear();pressed.clear();document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'))}
function pause(){if(run.phase==='drive'){paused=true;clear();status();}}
function reset(){clear();paused=false;inspectionFocus='';populate();run=newTrip($('origin').value,$('rig').value,Number($('unit').value)||0);if(available)setSceneForPhase(true);status();}
function populate(){const city=$('origin').value,old=Number($('unit').value)||0;$('unit').replaceChildren(...fleetFor(city).map(v=>new Option(v.id,v.slot)));$('unit').value=String(Math.min(old,CAMPUSES[city].count-1));}
$('origin').onchange=()=>{$('unit').value='0';reset()};$('rig').onchange=reset;$('unit').onchange=reset;$('reset').onclick=reset;
$('terminal-view').onclick=()=>{inspectionFocus=inspectionFocus==='terminal'?'':'terminal';dirty=true;$('terminal-view').textContent=inspectionFocus==='terminal'?'View full fleet':'View terminal buildings';};
document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{if(!available)return;const id=b.dataset.check;if(inspect(run,id)){inspectionFocus=id;dirty=true;$('inspect-note').textContent=id==='tractor'?'Inspect model cab, hood and wheels.':id==='couplings'?'Inspect model connection areas; not a validated physical inspection.':'Inspect model rear lighting and trailer outline.';status();}});
$('advance').onclick=()=>{
 let ok=false;if(['campus','turnaround'].includes(run.phase))ok=dispatch(run);else if(run.phase==='drive')ok=park(run);else if(run.phase==='rest')ok=resumeRest(run);else if(run.phase==='missed')ok=retryApproach(run);
 if(ok){inspectionFocus='';paused=false;clear();last=performance.now();setSceneForPhase();status();if(run.phase==='drive')canvas.focus();}
};
$('pause').onclick=()=>{if(run.phase!=='drive')return;paused=!paused;clear();last=performance.now();status();if(!paused)canvas.focus();};
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key,down=()=>{if(run.phase==='drive'&&!paused){held.add(key);b.classList.add('active')}},up=()=>{held.delete(key);b.classList.remove('active')};b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down()};for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,up);b.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();down()}};b.onkeyup=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();up()}}});
const keymap={ArrowUp:'KeyW',ArrowDown:'KeyS',Space:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',KeyW:'KeyW',KeyA:'KeyA',KeyS:'KeyS',KeyD:'KeyD'};
addEventListener('keydown',e=>{if(document.activeElement===canvas&&e.code==='KeyR'){lookYaw=lookPitch=0;dirty=true;}if(document.activeElement===canvas&&keymap[e.code]){e.preventDefault();if(!paused&&run.phase==='drive')pressed.add(keymap[e.code]);}});
addEventListener('keyup',e=>pressed.delete(keymap[e.code]));canvas.onblur=()=>pressed.clear();addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('narrate').onclick=()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance($('status').textContent+' '+document.querySelector('.hint').textContent));}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(exportResult(run),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='blueback-i70-training.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
let audioCtx,osc,gain,soundOn=false;
$('sound').onclick=async()=>{try{if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();osc=audioCtx.createOscillator();osc.type='triangle';gain=audioCtx.createGain();gain.gain.value=0;osc.connect(gain);gain.connect(audioCtx.destination);osc.start();}soundOn=!soundOn;if(soundOn)await audioCtx.resume();$('sound').textContent='Engine sound '+(soundOn?'on':'off');$('sound').setAttribute('aria-pressed',String(soundOn));}catch{$('sound').textContent='Engine audio unavailable';}};
function resize(){if(available){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}}
populate();
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;scene=new THREE.Scene();scene.background=new THREE.Color(0xaccdde);scene.fog=new THREE.Fog(0xaccdde,570,1150);camera=new THREE.PerspectiveCamera(65,1,.12,2100);scene.add(new THREE.HemisphereLight(0xe5f2ff,0x687158,2));const sun=new THREE.DirectionalLight(0xffedd5,2.6);sun.position.set(-70,130,100);scene.add(sun);available=true;resize();new ResizeObserver(resize).observe(canvas);setSceneForPhase(true);$('graphics').textContent='3D renderer ready';
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();available=false;$('graphics').textContent='Graphics interrupted';status();});
 canvas.addEventListener('webglcontextrestored',()=>{available=true;paused=true;devCab?.resetMirrors();resize();$('graphics').textContent='3D renderer ready';status();});
}catch(e){available=false;$('graphics').textContent='3D unavailable — written instructions remain';console.warn('Training WebGL unavailable',e?.message);}
status();
function frame(now){
 const dt=(now-last)/1000;last=now;
 if(available){if(!paused&&run.phase==='drive'){const k=c=>pressed.has(c)||held.has(c);advance(run,{throttle:k('KeyW')?1:0,steer:Number(k('KeyD'))-Number(k('KeyA')),brake:k('KeyS')},dt);if(lastPhase!==run.phase){clear();setSceneForPhase();status();}}
 if(dirty||!['campus','turnaround','complete'].includes(run.phase)){renderPose();if(devCab?.group.visible&&$('view').value==='devkit'&&canvas.dataset.mode==='drive'){devCab.renderMirrors(renderer,scene,now,camera.aspect<1.2||reduce.matches);canvas.dataset.mirrorFrames=String(devCab.mirrorFrames);}renderer.render(scene,camera);canvas.dataset.drawCalls=renderer.info.render.calls;canvas.dataset.triangles=renderer.info.render.triangles;dirty=false;}}
 if(audioCtx&&gain){const active=soundOn&&available&&!paused&&run.phase==='drive';gain.gain.setTargetAtTime(active?.018:0,audioCtx.currentTime,.07);osc.frequency.setTargetAtTime(35+run.speed*2.4,audioCtx.currentTime,.10);}
 if(now-lastHud>150){lastHud=now;status();}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
