import * as THREE from '../three.module.js';
import {createDevCab} from './cab.js';
const canvas=document.querySelector('#scene'),state=document.querySelector('#state'),held=new Set();
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let renderer,scene,camera,cab,paused=false,ready=false,yaw=0,pitch=0,pointer,last=performance.now(),carry=0,lastHud=0;
const run={ticks:0,speed:18,steer:0,lat:13.05,art:0,mile:0,dir:1,trailers:1,phase:'drive'},moving=[];
const reset=()=>{yaw=pitch=0;};const clear=()=>held.clear();const stop=()=>{paused=true;clear();document.querySelector('#pause').textContent='Resume';};
const map={KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d',KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s'};
addEventListener('keydown',e=>{if(document.activeElement!==canvas)return;if(e.code==='KeyR')reset();if(map[e.code]){e.preventDefault();if(!paused)held.add(map[e.code]);}});addEventListener('keyup',e=>held.delete(map[e.code]));canvas.addEventListener('blur',clear);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key,down=()=>{if(!paused&&ready)held.add(k)},up=()=>held.delete(k);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down()};for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(ev,up);b.onkeydown=e=>{if(['Enter','Space'].includes(e.code)){e.preventDefault();down()}};b.onkeyup=e=>{if(['Enter','Space'].includes(e.code))up()};});
canvas.onpointerdown=e=>{pointer={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);canvas.focus()};canvas.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;yaw=THREE.MathUtils.clamp(yaw-(e.clientX-pointer.x)*.003,-1.05,1.05);pitch=THREE.MathUtils.clamp(pitch+(e.clientY-pointer.y)*.003,-.46,.46);pointer.x=e.clientX;pointer.y=e.clientY};for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>pointer=null);
document.querySelector('#pause').onclick=()=>{paused=!paused;clear();document.querySelector('#pause').textContent=paused?'Resume':'Pause'};document.querySelector('#reset').onclick=()=>{reset();canvas.focus()};addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function resize(){if(!ready)return;renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.fov=camera.aspect<1.2?81:65;camera.updateProjectionMatrix();}
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene=new THREE.Scene();scene.background=new THREE.Color(0xa7cce0);scene.fog=new THREE.Fog(0xa7cce0,100,500);scene.add(new THREE.HemisphereLight(0xdfecfc,0x617d57,2));const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(20,30,15);scene.add(sun);
 const box=(x,y,z,w,h,d,color)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.85}));m.position.set(x,y,z);scene.add(m);return m;};
 box(0,-.12,0,18,.24,840,0x343e44);box(0,-.5,0,840,.5,840,0x66845d);
 for(let z=-200;z<220;z+=14){for(const x of [-3.5,3.5])moving.push(box(x,.02,z,.11,.035,4.7,0xf3f4e8));for(const x of [-11,11]){moving.push(box(x,.65,z,.16,1.3,.16,0x879da8));moving.push(box(x,.98,z,.12,.16,13.6,0x7a8e92));}}
 // Original schematic trailer behind and one lead vehicle ahead, no real traffic.
 box(0,2.4,-7,2.5,3.7,12,0xb3c1c6);box(-3.5,2.3,61,2.6,3.8,12,0xe3e5dc);
 cab=createDevCab();scene.add(cab.group);camera=new THREE.PerspectiveCamera(65,1,.05,650);ready=true;resize();new ResizeObserver(resize).observe(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;stop();state.textContent='Graphics interrupted';});canvas.addEventListener('webglcontextrestored',()=>{ready=true;cab.resetMirrors();resize();stop();});
}catch(e){state.textContent='3D unavailable. Use a WebGL-capable browser.';for(const b of document.querySelectorAll('button'))b.disabled=true;}
function frame(now){let dt=Math.min(.2,Math.max(0,(now-last)/1000));last=now;
 if(ready){if(!paused){carry=Math.min(.2,carry+dt);while(carry>=1/60){carry-=1/60;const h=1/60,acc=held.has('s')?-5.4:held.has('w')?2.1:-.14;run.speed=THREE.MathUtils.clamp(run.speed+acc*h,0,26.8);run.steer+=(Number(held.has('d'))-Number(held.has('a'))-run.steer)*Math.min(1,h*7);run.lat=THREE.MathUtils.clamp(run.lat+run.steer*run.speed*h*.11,7.9,16.1);run.mile+=run.speed*h/1609.344;run.ticks++;for(const m of moving){m.position.z-=run.speed*h;if(m.position.z<-210)m.position.z+=420;}}}
 cab.group.position.x=(run.lat-13.05);cab.update(run);camera.position.set(cab.group.position.x+(camera.aspect<1.2?.07:.34),2.83,1.68);camera.lookAt(camera.position.x+Math.sin(yaw)*30,camera.position.y+Math.tan(-.11+pitch)*30,camera.position.z+Math.cos(yaw)*30);
 cab.renderMirrors(renderer,scene,now,reduce.matches||camera.aspect<1.2);renderer.render(scene,camera);canvas.dataset.ticks=run.ticks;canvas.dataset.mirrorFrames=cab.mirrorFrames;canvas.dataset.monitorCount=6;canvas.dataset.telemetryMph=cab.data.current.mph.toFixed(1);
 if(now-lastHud>150){lastHud=now;state.textContent=(paused?'Paused':'3D ready')+' · '+Math.round(run.speed*2.236936)+' mph · simulated telemetry';}}
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
