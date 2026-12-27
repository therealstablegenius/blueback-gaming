import * as THREE from '../vendor/three.module.js';
import {SITES,ROAD,LIMIT,dist,moveCity,stepCar,clamp} from './systems/CityMotion.js';
import {CHAPTERS} from './story.js';
import {makeActor,animateActor} from './world.js';
const $=id=>document.getElementById(id),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,220);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{ $('begin').disabled=true;$('missionDetail').textContent='WebGL is required';throw Error('WebGL unavailable');}
$('city').append(renderer.domElement);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
scene.background=new THREE.Color(0x17222e);scene.fog=new THREE.FogExp2(0x18232e,.011);scene.add(new THREE.HemisphereLight(0xc5d5eb,0x594332,2.1));const sun=new THREE.DirectionalLight(0xabb7c8,2);sun.position.set(-30,40,30);scene.add(sun);
const blocks=[],mat=(c,roughness=.86)=>new THREE.MeshStandardMaterial({color:c,roughness}),m={road:mat(0x303b40),base:mat(0x3b3b38),walk:mat(0x74736a),stripe:mat(0xd1b372),window:new THREE.MeshBasicMaterial({color:0xe0ae67}),glass:mat(0x283c48,.25),tires:mat(0x161a1d),car:mat(0x38696b,.34),red:new THREE.MeshBasicMaterial({color:0xe64d3b}),white:new THREE.MeshBasicMaterial({color:0xe7dfb8}),roof:mat(0x33383a),post:mat(0x4e5659)};
const unit=new THREE.BoxGeometry(1,1,1);
function box(w,h,d,x,y,z,material,parent=scene){const o=new THREE.Mesh(unit,material);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;}
let seed=8123;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
box(240,.2,240,0,-.13,0,m.base);
for(const r of ROAD){box(13,.03,240,r,.03,0,m.road);box(240,.035,13,0,.04,r,m.road);for(let t=-115;t<=115;t+=8){if(ROAD.some(v=>Math.abs(v-t)<8))continue;box(.17,.025,2.7,r,.065,t,m.stripe);box(2.7,.025,.17,t,.065,r,m.stripe);}}
const facades=[0x716053,0x53494d,0x7a6b5b,0x414f58,0x69554a].map(c=>mat(c));
for(const x of [-60,0,60])for(const z of [-60,0,60]){
 box(43,.24,43,x,.12,z,m.walk);
 for(const dx of [-10,10])for(const dz of [-10,10]){
  const h=6+Math.floor(rnd()*17),w=15,d=15,bx=x+dx,bz=z+dz;
  box(w,h,d,bx,h/2,bz,facades[Math.floor(rnd()*facades.length)]);blocks.push({x:bx,z:bz,w,d});box(w+.3,.35,d+.3,bx,h+.18,bz,m.roof);
  for(let y=2;y<h-1;y+=3.4){for(const offset of [-4,0,4]){if(rnd()>.34)box(1.6,1.25,.06,bx+offset,y,bz+d/2+.04,m.window);if(rnd()>.4)box(.06,1.25,1.6,bx-w/2-.04,y,bz+offset,m.window);}}
 }
}
for(const x of ROAD)for(const z of ROAD){const sx=x+7.5,sz=z+7.5;box(.18,5,.18,sx,2.5,sz,m.post);box(1.6,.2,.5,sx-.65,5,sz,m.window);}
const player=makeActor(),body={x:-28,z:12,y:0};scene.add(player.group);
const car={x:-25,z:10,heading:0,speed:0},vehicle=new THREE.Group();scene.add(vehicle);
box(2.05,.6,4.2,0,.6,0,m.car,vehicle);box(1.75,.72,2.15,0,1.13,.24,m.glass,vehicle);box(1.75,.13,1.45,0,1.55,.28,m.car,vehicle);
for(const s of [-1,1]){for(const z of [-1.35,1.35]){const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.35,12),m.tires);tire.rotation.z=Math.PI/2;tire.position.set(s*1.03,.42,z);vehicle.add(tire);}box(.6,.19,.03,s*.56,.76,-2.12,m.white,vehicle);box(.6,.19,.03,s*.56,.76,2.12,m.red,vehicle);}
const markerMat=new THREE.MeshBasicMaterial({color:0xe6ac79}),lockedMat=new THREE.MeshBasicMaterial({color:0x687b84});
const markers=SITES.map((p,i)=>{const g=new THREE.Group();g.position.set(p.x,.14,p.z);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.65,.12,8,28),markerMat);ring.rotation.x=Math.PI/2;g.add(ring);const top=new THREE.Mesh(new THREE.OctahedronGeometry(.7),markerMat);top.position.y=2.6;g.add(top);scene.add(g);return {g,ring,top,i};});
const walkers=Array.from({length:12},(_,i)=>{const actor=makeActor();scene.add(actor.group);const lane=ROAD[i%4]+(i%2?8:-8);return {actor,lane,z:-100+rnd()*200,dir:i%2?1:-1};});
let unlocked=0;try{unlocked=clamp(Number(localStorage.getItem('blueback-scream-city-progress'))||0,0,8);}catch{}
let yaw=0,driving=false,active=false,paused=false,last=performance.now(),time=0,drag=null,keys=new Set();
const key=k=>keys.has(k),nearest=()=>SITES.map((p,i)=>({i,d:dist(body,p)})).sort((a,b)=>a.d-b.d)[0];
function toggleCar(){if(!active||paused)return;if(driving){if(Math.abs(car.speed)>2){$('hint').textContent='Brake before exiting';return;}const choices=[{x:car.x+2.4,z:car.z},{x:car.x-2.4,z:car.z},{x:car.x,z:car.z+2.8}];const p=choices.find(p=>!blocks.some(b=>Math.abs(p.x-b.x)<b.w/2+.5&&Math.abs(p.z-b.z)<b.d/2+.5));if(!p)return;Object.assign(body,p);driving=false;player.group.visible=true;}else if(dist(body,car)<4){driving=true;player.group.visible=false;yaw=car.heading;}}
function enterMission(){if(!active||paused||driving)return;const n=nearest();if(n.d<4&&n.i<=unlocked)location.href='./index.html?action=1&chapter='+n.i;}
function pause(){if(!active)return;paused=!paused;keys.clear();$('pause').textContent=paused?'Resume':'Pause';}
$('pause').onclick=pause;$('enter').onclick=toggleCar;$('missionEnter').onclick=enterMission;$('begin').onclick=()=>{active=true;$('start').hidden=true;};
window.addEventListener('keydown',e=>{if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();const k=e.key.toLowerCase();keys.add(k);if(!e.repeat){if(k==='e')toggleCar();if(k==='f')enterMission();if(k==='escape')pause();}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();if(active&&!paused)pause();});
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,id:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){yaw-=(e.clientX-drag.x)*.009;drag.x=e.clientX;}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(ev,()=>drag=null);
document.querySelectorAll('[data-hold]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.hold);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.hold));});
const map=$('minimap'),ctx=map.getContext('2d'),mp=(n)=>(n+120)/240*200;
function hud(){const next=SITES[unlocked],n=nearest();$('mission').textContent=CHAPTERS[unlocked].title;$('missionDetail').textContent=next.label+' • '+Math.round(dist(body,next))+' m away';$('vehicleState').textContent=driving?'DRIVING':'ON FOOT';$('speed').textContent=driving?Math.round(Math.abs(car.speed)*3.6)+' km/h':'';let hint=paused?'Paused':driving?(Math.abs(car.speed)<2?'E · Exit vehicle':'Space · Brake'):n.d<4?(n.i<=unlocked?'F · Enter '+SITES[n.i].label:'Complete the previous chapter first'):dist(body,car)<4?'E · Enter vehicle':'';$('hint').textContent=hint;
 ctx.fillStyle='#17222b';ctx.fillRect(0,0,200,200);ctx.strokeStyle='#64727b';ctx.lineWidth=7;for(const r of ROAD){ctx.beginPath();ctx.moveTo(mp(r),0);ctx.lineTo(mp(r),200);ctx.moveTo(0,mp(r));ctx.lineTo(200,mp(r));ctx.stroke();}for(const [i,p] of SITES.entries()){ctx.fillStyle=i<=unlocked?'#e9b381':'#677985';ctx.beginPath();ctx.arc(mp(p.x),mp(p.z),i===unlocked?5:3,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#9adddd';ctx.beginPath();ctx.arc(mp(body.x),mp(body.z),4,0,Math.PI*2);ctx.fill();}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;if(active&&!paused){time+=dt;if(driving){stepCar(car,{forward:key('w')||key('arrowup'),reverse:key('s')||key('arrowdown'),left:key('a')||key('arrowleft'),right:key('d')||key('arrowright'),brake:key(' ')},dt,blocks);body.x=car.x;body.z=car.z;yaw=car.heading;}else{if(key('arrowleft'))yaw+=dt*1.8;if(key('arrowright'))yaw-=dt*1.8;let f=Number(key('w')||key('arrowup'))-Number(key('s')||key('arrowdown')),s=Number(key('d'))-Number(key('a')),l=Math.hypot(f,s)||1,spd=key('shift')?8:4.8;const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*spd*dt/l,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*spd*dt/l;moveCity(body,dx,dz,blocks);if(f||s)player.group.rotation.y=Math.atan2(dx,dz);animateActor(player,time,(f||s)?spd:0);}
 for(const p of walkers){p.z+=p.dir*1.3*dt;if(Math.abs(p.z)>112)p.dir*=-1;p.actor.group.position.set(p.lane,0,p.z);p.actor.group.rotation.y=p.dir>0?0:Math.PI;animateActor(p.actor,time,1.3);}
 }
 player.group.position.set(body.x,0,body.z);vehicle.position.set(car.x,0,car.z);vehicle.rotation.y=car.heading;for(const {top,ring,i} of markers){top.material=ring.material=i<=unlocked?markerMat:lockedMat;top.rotation.y=time;top.position.y=2.6+Math.sin(time*2+i)*.25;}
 const d=driving?8.5:5.6,target=new THREE.Vector3(body.x+Math.sin(yaw)*d,driving?4.3:3.3,body.z+Math.cos(yaw)*d);camera.position.lerp(target,Math.min(1,dt*8));camera.lookAt(body.x-Math.sin(yaw)*3,1.4,body.z-Math.cos(yaw)*3);hud();renderer.render(scene,camera);}
camera.position.set(body.x,3.3,body.z+5.6);window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});window.cityDiagnostics=()=>({body:{...body},car:{...car},driving,active,paused,unlocked,calls:renderer.info.render.calls,contextLost:renderer.getContext().isContextLost()});requestAnimationFrame(frame);
