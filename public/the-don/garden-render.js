import * as T from '../casino-floor/three.module.js';
import {STATIONS,MENU} from './garden-core.js';
import {aircraft} from './mobility-render.js';
import {fleetFor} from './mobility-core.js';
const mat=(c,r=.7,m=.15,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:e?.75:0});
const mesh=(g,geo,m,x=0,y=0,z=0)=>{const a=new T.Mesh(geo,m);a.position.set(x,y,z);g.add(a);return a};
const box=(g,m,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const orb=(g,m,x,y,z,r)=>mesh(g,new T.SphereGeometry(r,12,8),m,x,y,z);
const cyl=(g,m,x,y,z,r,h,n=16)=>mesh(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
function ring(g,m,x,y,z,r,w=.1){const a=mesh(g,new T.TorusGeometry(r,w,6,40),m,x,y,z);a.rotation.x=-Math.PI/2;return a}
function sign(g,label,x,y,z){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#143034';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#a9e7d0';ctx.lineWidth=6;ctx.strokeRect(4,4,504,120);ctx.fillStyle='#f0ecda';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label.toUpperCase(),256,64,480);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return mesh(g,new T.PlaneGeometry(7,1.75),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z);
}
function person(c){const g=new T.Group(),cloth=mat(c),dark=mat(0x283735),skin=mat(0xb98b68),tag=mat(0xdce0d5,.3,.4),legs=[];
 mesh(g,new T.CapsuleGeometry(.32,.75,3,8),cloth,0,1.15,0);orb(g,skin,0,1.98,0,.28);box(g,tag,0,1.41,.34,.17,.16,.07);
 for(const i of [-1,1]){legs.push(box(g,dark,i*.18,.42,0,.25,.72,.27));box(g,cloth,i*.44,1.12,0,.17,.65,.18)}
 g.userData.legs=legs;return g;
}
function tent(g,x,z,color,label){
 const cloth=mat(color,.92),beam=mat(0x4c5653,.48,.35),floor=mat(0x566760,.8);
 box(g,floor,x,.1,z,12,.2,10);
 for(const dx of [-6,6])for(const dz of [-5,5])box(g,beam,x+dx,2.1,z+dz,.22,4.2,.22);
 // Open-sided fictional marquee, high cutaway eaves keep the interior visible.
 const back=box(g,cloth,x,2.1,z-5,12,4.2,.18);box(g,cloth,x-6,1.6,z,0.18,3.2,10);
 const left=box(g,cloth,x-3.1,4.6,z-2.4,6.55,.18,5.2);left.rotation.z=.22;const right=box(g,cloth,x+3.1,4.6,z-2.4,6.55,.18,5.2);right.rotation.z=-.22;
 sign(g,label,x,4.7,z+5.05);return back;
}
export class GardenRenderer{
 constructor(host){
  this.host=host;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.35;host.append(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','The Living Garden interactive 3D headquarters');
  this.scene=new T.Scene();this.scene.background=new T.Color(0x172e39);this.scene.fog=new T.Fog(0x172e39,75,160);this.camera=new T.PerspectiveCamera(54,1,.1,220);this.world=new T.Group();this.scene.add(this.world);this.scene.add(new T.HemisphereLight(0xb4d8eb,0x564f40,2.4));const sun=new T.DirectionalLight(0xffd5a1,2.4);sun.position.set(-27,40,22);this.scene.add(sun);
  const rock=mat(0x526773,.96),ground=mat(0x3e5353,.9),trim=mat(0x4d696b,.48,.55),gold=mat(0xd1b47d,.5,.55),light=mat(0x9ce8d4,.4,.2,0x48bca2),water=mat(0x4b8799,.25,.4),plant=mat(0x5d9671,.92),pot=mat(0x7e826f,.8),wood=mat(0x906d48,.67);
  box(this.world,ground,0,-.25,0,110,.5,108);box(this.world,trim,0,.035,0,76,.07,8);box(this.world,trim,0,.035,0,8,.07,76);
  for(let i=0;i<24;i++){const a=i*Math.PI/12,x=Math.cos(a)*51,z=Math.sin(a)*50;const r=mesh(this.world,new T.DodecahedronGeometry(6+i%4,0),rock,x,7,z);r.scale.y=2.5;box(this.world,trim,Math.cos(a)*43,4,Math.sin(a)*43,.65,8,.65);box(this.world,light,Math.cos(a)*43,8.1,Math.sin(a)*43,1.2,.2,1.2)}
  // Luminous central pavilion, rotating abstract sphere and landscaped water troughs.
  cyl(this.world,trim,0,.2,0,6,.4);ring(this.world,gold,0,.45,0,5.5,.22);
  this.globe=new T.Group();this.globe.position.set(0,4.8,0);this.world.add(this.globe);
  mesh(this.globe,new T.SphereGeometry(3.2,24,16),new T.MeshStandardMaterial({color:0x68acb9,transparent:true,opacity:.28,metalness:.35,roughness:.25,wireframe:true,emissive:0x317b8f}));
  for(let i=0;i<5;i++){const a=ring(this.globe,light,0,(i-2)*.8,0,Math.sqrt(3.2**2-((i-2)*.8)**2),.025)}
  for(let i=0;i<85;i++){const a=i*2.39996,y=1-2*i/85,r=Math.sqrt(1-y*y);if(i%4!==0)orb(this.globe,light,Math.cos(a)*3.23*r,y*3.23,Math.sin(a)*3.23*r,.052)}
  const orbit=ring(this.world,gold,0,8.6,0,5.8,.13);for(const x of [-6,6])for(const z of [-4,4])box(this.world,trim,x,4.1,z,.4,8.2,.4);
  for(const side of [-1,1]){box(this.world,water,side*9,.12,0,3,.23,16);for(let i=0;i<6;i++){cyl(this.world,pot,side*12,.25,-7+i*3,.52,.5);orb(this.world,plant,side*12,1.1,-7+i*3,.65)}}
  tent(this.world,-18,18,0xc8a77a,'Orchard Mess');tent(this.world,18,18,0x8c87b3,'Blueback Cinema');
  // Walk inside the mess; tables, benches, plates, food and seating are actual geometry.
  box(this.world,wood,-18,1.08,18,2.6,.16,4);for(const x of [-19,-17])for(const z of [16.6,19.4])box(this.world,trim,x,.52,z,.18,1.05,.18);
  for(const x of [-19.8,-16.2]){box(this.world,wood,x,.55,18,.76,.18,3.6);box(this.world,trim,x,.29,18,.18,.55,3.2);cyl(this.world,mat(0xe5e3ca),x< -18?-18.8:-17.2,1.22,18,.51,.055)}
  this.food=new T.Group();this.food.position.set(-18.8,1.33,18);this.world.add(this.food);this.food.visible=false;
  for(let i=0;i<7;i++){const a=orb(this.food,mat(0xaebf66),Math.sin(i*2.4)*.28,0,Math.cos(i*2.4)*.28,.11);a.scale.y=.58;}
  box(this.world,trim,-18,.55,14.2,8,1.1,.8);for(let j=0;j<6;j++)cyl(this.world,gold,-21+j*1.1,1.25,14.2,.2,.25);
  box(this.world,mat(0x0c2832,.35,.3,0x16495a),18,2.7,13.3,9.6,4,.24);
  this.bulletinCanvas=document.createElement('canvas');this.bulletinCanvas.width=1024;this.bulletinCanvas.height=512;this.bulletinMap=new T.CanvasTexture(this.bulletinCanvas);this.bulletinMap.colorSpace=T.SRGBColorSpace;
  mesh(this.world,new T.PlaneGeometry(8.9,3.4),new T.MeshBasicMaterial({map:this.bulletinMap,side:T.DoubleSide}),18,2.7,13.44);this.setBulletin('GARDEN BULLETIN');
  for(let row=0;row<3;row++)for(let i=0;i<4;i++){const x=15+i*2,z=16+row*1.6;box(this.world,trim,x,.45,z,1.2,.22,.9);box(this.world,trim,x,.93,z+.4,1.2,.7,.22)}
  // Large bays with reused original fleet geometry.
  for(const a of STATIONS.filter(s=>!['globe','mess','entertainment','conservatory'].includes(s.id))){
   box(this.world,trim,a.x,.16,a.z,10,.32,8);for(const dx of [-5,5])box(this.world,trim,a.x+dx,2.5,a.z-3.4,.28,5,.28);
   box(this.world,trim,a.x,5,a.z-3.4,10,.28,.5);sign(this.world,a.name,a.x,4.25,a.z-3.08);ring(this.world,light,a.x,.4,a.z,3.4,.075);
   if(a.id==='hangar'||a.id==='marine'||a.id==='transit'){const v=aircraft(fleetFor(a.id==='hangar'?'zephyr':a.id==='marine'?'deepwatch':'dustkart'));v.position.set(a.x,.95,a.z);v.scale.setScalar(.92);this.world.add(v)}
   else for(let j=-1;j<=1;j++){box(this.world,trim,a.x+j*2.2,1.1,a.z-1.6,1.75,1.9,.7);box(this.world,light,a.x+j*2.2,1.65,a.z-1.19,1.3,.42,.1)}
  }
  for(let i=0;i<12;i++){const x=-33+Math.sin(i*2.4)*4,z=12+Math.cos(i*2.4)*4;cyl(this.world,pot,x,.3,z,.5,.6);orb(this.world,plant,x,.95,z,.69)}
  sign(this.world,'Remembrance Garden',-33,3,8);this.player=person(0x73978d);this.partner=person(0xc6ac76);this.people=Array.from({length:24},(_,i)=>person([0x769087,0x8a8670,0x6586a5,0xa6a69a][i%4]));this.world.add(this.player,this.partner,...this.people);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
 }
 setBulletin(message){
  if(this.bulletinText===message)return;this.bulletinText=message;const c=this.bulletinCanvas.getContext('2d');c.fillStyle='#0b2430';c.fillRect(0,0,1024,512);c.strokeStyle='#62b6a8';c.lineWidth=6;c.strokeRect(16,16,992,480);c.fillStyle='#a9f0db';c.font='bold 42px sans-serif';c.fillText('BLUEBACK // GARDEN NEWS',46,80);c.fillStyle='#e7f3e9';c.font='bold 55px sans-serif';let line='',y=180;for(const word of message.split(' ')){if(c.measureText(line+' '+word).width>900){c.fillText(line,46,y);line=word;y+=68}else line+=(line?' ':'')+word}c.fillText(line,46,y);c.fillStyle='#d9bb84';c.font='30px sans-serif';c.fillText('FICTIONAL INTERNAL BULLETIN • CONTINUOUS LOOP',46,458);this.bulletinMap.needsUpdate=true;
 }
 resize(){const w=this.host.clientWidth||1,h=this.host.clientHeight||1;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 pose(obj,p,t,seated=false){obj.position.set(p.x,seated?-.12:0,p.z);obj.rotation.y=p.heading??Math.sin(t*.3);for(const [i,l] of obj.userData.legs.entries())l.rotation.x=seated?-.85:Math.sin(t*5+i*Math.PI)*.25}
 render(s){this.globe.rotation.y=s.time*.14;this.pose(this.player,s.player,s.time,s.seated);this.pose(this.partner,s.partner,s.time+1,s.seated);if(s.seated)this.partner.rotation.y=-Math.PI/2;
  s.people.forEach((p,i)=>this.pose(this.people[i],p,s.time+i));this.food.visible=s.seated&&!!s.meal;const meal=MENU.find(m=>m.id===s.meal);if(meal)for(const o of this.food.children)o.material.color.setHex(meal.color);if(s.mealTimer>0)this.food.scale.setScalar(.65+.35*s.mealTimer/2.2);else this.food.visible=false;
  const p=s.player;
  if(s.station==='mess'){this.camera.position.set(-21,4.7,22.3);this.camera.lookAt(this.host.clientWidth<700?-18:-16.6,this.host.clientWidth<700?.35:1.2,17.9)}
  else if(s.station==='entertainment'){this.camera.position.set(18,4.1,22.4);this.camera.lookAt(this.host.clientWidth<700?18:20,2.2,13.4)}
  else{this.camera.position.set(p.x,32,p.z+28);this.camera.lookAt(p.x,0,p.z-3)}
  this.renderer.render(this.scene,this.camera)
 }
 close(){this.observer.disconnect();const geos=new Set(),mats=new Set();this.world.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material)});geos.forEach(g=>g.dispose());mats.forEach(m=>{m.map?.dispose();m.dispose()});this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}
}
