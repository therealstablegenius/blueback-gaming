import * as THREE from './three.module.js';
import { createCathedralCave, sectionName } from './cave-world.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search), coarse = matchMedia('(pointer: coarse)').matches;
const low = params.get('quality') === 'low' || (coarse && !['high','ultra'].includes(params.get('quality')));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('touch',coarse);
const renderer = new THREE.WebGLRenderer({antialias:!low});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
function size(){const cap=low?1.15:1.5;renderer.setPixelRatio(Math.min(devicePixelRatio,cap,Math.sqrt(1920*1080/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight);}
size();document.body.appendChild(renderer.domElement);
const canvas=renderer.domElement;canvas.setAttribute('aria-label','Cave view. Drag or use arrow keys to look.');canvas.tabIndex=0;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030507); scene.fog = new THREE.FogExp2(0x050809,.005);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 900);
scene.add(new THREE.AmbientLight(0xb5c0cb,.40),new THREE.HemisphereLight(0xaac5d1,0x5c4936,.32));
const lamp = new THREE.PointLight(0xffe8c5,320,120,2);scene.add(lamp);
const cave = createCathedralCave(scene,{seed:7,low,reducedMotion});
const place=$('place'),modeEl=$('mode'),clickEl=$('click');
const keys=Object.create(null), touchKeys=new Map();
let yaw=0,pitch=0,hint=-1,walking=false,vy=0,drag=null,entered=false;
function orient(t){const s=cave.samples[Math.min(cave.rings,Math.floor(t*cave.rings))];yaw=Math.atan2(-s.T.x,-s.T.z);pitch=0;camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);}
camera.position.copy(cave.teleport(.01));orient(.01);
const STOPS = [['Entry', .02],['First cathedral', .20],['Low gallery', .38],['Deep lake cathedral', .55],['Sump gallery', .75],['The great cathedral', .86]];
const tele=$('tele');if(coarse||innerWidth<=650)tele.removeAttribute('open');
function go(n){const stop=STOPS[n-1];if(!stop)return;const [,t]=stop;camera.position.copy(cave.teleport(t));hint=-1;vy=0;orient(t);}
STOPS.forEach(([name],i)=>{const b=document.createElement('button');b.type='button';b.textContent=(i+1)+' · '+name;b.onclick=()=>{go(i+1);if(coarse)tele.removeAttribute('open');};$('stops').appendChild(b);});
function toggleWalk(){walking=!walking;vy=0;modeEl.textContent=walking?'WALKING':'FLYING';$('walk-toggle').setAttribute('aria-pressed',String(walking));}
$('walk-toggle').onclick=toggleWalk;
const MOVE=new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyC','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
function clearInputs(){for(const k of Object.keys(keys))keys[k]=false;touchKeys.clear();drag=null;}
addEventListener('keydown',e=>{
  if(e.target?.closest?.('button,summary,a,input,textarea,select')&&(e.code==='Space'||e.code==='Enter'))return;
  if(MOVE.has(e.code)){e.preventDefault();keys[e.code]=true;}if(!e.repeat){if(e.code==='KeyG')toggleWalk();const n=Number(e.key);if(n>=1&&n<=6)go(n);}
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',clearInputs);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs();});
function enter(lock=false){entered=true;clickEl.hidden=true;canvas.focus({preventScroll:true});if(lock&&!coarse){try{const pending=canvas.requestPointerLock?.();pending?.catch?.(()=>{});}catch{/* drag fallback */}}}
clickEl.addEventListener('click',()=>enter(false));
canvas.addEventListener('click',()=>{if(!entered)enter(false);});
$('lock-look').addEventListener('click',()=>enter(true));
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas)clearInputs();});
function look(dx,dy){yaw-=dx*.0028;pitch=Math.max(-1.5,Math.min(1.5,pitch-dy*.0028));}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});
addEventListener('pointermove',e=>{
  if(document.pointerLockElement===canvas){look(e.movementX||0,e.movementY||0);return;}
  if(drag?.id!==e.pointerId)return;
  look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
for(const button of document.querySelectorAll('[data-key]')){
  const key=button.dataset.key;
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);touchKeys.set(e.pointerId,key);keys[key]=true;});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{if(touchKeys.get(e.pointerId)===key){touchKeys.delete(e.pointerId);keys[key]=[...touchKeys.values()].includes(key);}});
}
const clock=new THREE.Clock(),fwd=new THREE.Vector3(),rgt=new THREE.Vector3(),tmp=new THREE.Vector3();
function frame(){
  requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);
  if(keys.ArrowLeft)yaw+=1.6*dt;if(keys.ArrowRight)yaw-=1.6*dt;if(keys.ArrowUp)pitch=Math.min(1.5,pitch+1.6*dt);if(keys.ArrowDown)pitch=Math.max(-1.5,pitch-1.6*dt);
  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  fwd.set(-Math.sin(yaw),0,-Math.cos(yaw));if(!walking)fwd.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));rgt.set(Math.cos(yaw),0,-Math.sin(yaw));
  const sp=(keys.ShiftLeft||keys.ShiftRight?38:11)*(walking?.45:1);tmp.set(0,0,0);
  if(keys.KeyW)tmp.add(fwd);if(keys.KeyS)tmp.sub(fwd);if(keys.KeyD)tmp.add(rgt);if(keys.KeyA)tmp.sub(rgt);if(tmp.lengthSq())tmp.normalize().multiplyScalar(sp*dt);
  camera.position.add(tmp);if(!walking){if(keys.Space)camera.position.y+=sp*dt;if(keys.KeyC)camera.position.y-=sp*dt;}
  const res=cave.constrain(camera.position,hint);camera.position.copy(res.p);hint=res.i;
  if(walking){const floor=cave.floorAt(camera.position,hint),wl=cave.waterLevelAt(hint),ground=Math.max(floor,wl-.9)+1.7;vy-=22*dt;camera.position.y+=vy*dt;if(keys.Space&&camera.position.y<=ground+.05)vy=8;if(camera.position.y<=ground){camera.position.y=ground;vy=0;}}
  lamp.position.copy(camera.position);cave.prepareView(camera.position);cave.update(dt);
  const nm=sectionName(hint/cave.rings);if(place.textContent!==nm)place.textContent=nm;
  renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();size();});
window.CAVE={cave,camera,go,setView:(y,p)=>{yaw=y;pitch=p;},get hint(){return hint;}};frame();
