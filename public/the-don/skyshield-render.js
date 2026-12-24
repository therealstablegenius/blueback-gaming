import * as T from '../casino-floor/three.module.js';
import {FIELD,SHELTER} from './skyshield-core.js';
const mat=(c,r=.7,m=.2,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:e?.75:0});
const add=(g,geo,m,x=0,y=0,z=0)=>{const a=new T.Mesh(geo,m);a.position.set(x,y,z);g.add(a);return a};
const box=(g,m,x,y,z,w,h,d)=>add(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const sphere=(g,m,x,y,z,r)=>add(g,new T.SphereGeometry(r,10,7),m,x,y,z);
const cyl=(g,m,x,y,z,r,h)=>add(g,new T.CylinderGeometry(r,r,h,12),m,x,y,z);
const ring=(g,m,x,y,z,r,w=.13)=>{const a=add(g,new T.TorusGeometry(r,w,5,32),m,x,y,z);a.rotation.x=-Math.PI/2;return a};
function person(color){
 const g=new T.Group(),m=mat(color),dark=mat(0x25363b),skin=mat(0xa77f62),tag=mat(0x8ee9d0,.3,.4,0x4bc8ac);
 add(g,new T.CapsuleGeometry(.34,.9,3,7),m,0,1.12,0);sphere(g,skin,0,2,0,.26);box(g,tag,0,1.44,.35,.29,.15,.06);
 const legs=[-1,1].map(i=>box(g,dark,i*.18,.42,0,.23,.73,.27));g.userData.legs=legs;return g;
}
function drone(friend=false,orb=false){
 const g=new T.Group(),m=mat(friend?0x657d87:0x764f4b,.42,.54),glow=mat(friend?0x9ceef1:0xffa773,.35,.3,friend?0x5abfd2:0xe54c2c),dark=mat(0x243439,.46,.4);
 const body=add(g,new T.SphereGeometry(1,14,10),m);body.scale.set(orb?1.4:1,.42,1.18);sphere(g,glow,0,-.08,-.84,.24);
 g.userData.rotors=[];
 for(const x of [-1,1])for(const z of [-1,1]){const arm=box(g,m,x*.68,0,z*.57,1.5,.14,.15);arm.rotation.y=-x*z*.55;const rotor=new T.Group();rotor.position.set(x*1.38,.07,z*1.08);g.add(rotor);ring(rotor,dark,0,0,0,.53,.07);box(rotor,glow,0,0,0,.92,.04,.09);box(rotor,dark,0,0,0,.09,.04,.92);g.userData.rotors.push(rotor)}
 return g;
}
function dispose(g){const gs=new Set(),ms=new Set();g.traverse(a=>{if(a.geometry)gs.add(a.geometry);if(a.material)ms.add(a.material)});gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose());g.clear()}
export class SkyshieldRenderer{
 constructor(host,s){
  this.host=host;this.scene=new T.Scene();this.scene.background=new T.Color(s.scenario.tone);this.scene.fog=new T.Fog(s.scenario.tone,65,155);
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.3));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;host.append(this.renderer.domElement);
  this.renderer.domElement.setAttribute('aria-label','Fictional drone defense 3D simulation');
  this.camera=new T.PerspectiveCamera(55,1,.1,240);this.camera.position.set(0,38,35);
  this.world=new T.Group();this.scene.add(this.world);this.scene.add(new T.HemisphereLight(0xd1e3ee,s.scenario.ground,2.2));const sun=new T.DirectionalLight(0xffdbac,2.6);sun.position.set(-30,45,14);this.scene.add(sun);
  const ground=mat(s.scenario.ground,.92),road=mat(0x434f52,.95),walls=mat(s.scenario.id==='valley'?0xab8d69:0x829095,.85),roof=mat(0x4a6061,.67,.18),glass=mat(0x537b87,.26,.36),green=mat(0x7adbb6,.4,.2,0x3aa886),amber=mat(0xffbc78,.4,.2,0xd9823d);
  box(this.world,ground,0,-.3,0,170,.6,170);box(this.world,road,0,.02,0,12,.05,100);box(this.world,road,0,.03,-3,85,.05,9);
  for(let z=-42;z<44;z+=6)box(this.world,mat(0xbfb6a1),0,.075,z,.14,.04,2.7);
  for(let i=0;i<14;i++){const sign=i%2?1:-1,x=sign*(40+(i%3)*3),z=-43+i*6.8,h=4+(i*7)%11;box(this.world,walls,x,h/2,z,9,h,7);box(this.world,roof,x,h+.15,z,9.6,.3,7.6);for(let j=1;j<h-1;j+=2.3)for(const dx of [-2.7,0,2.7])box(this.world,glass,x+dx,j,z+3.53,1.3,.72,.08)}
  for(let i=0;i<10;i++){const x=(i%2?1:-1)*(35+i%3*2),z=-32+i*7;const c=cyl(this.world,roof,x,1.2,z,.16,2.4);box(this.world,amber,x,2.4,z,.65,.12,.65)}
  // Relief sanctuary and open aid space; scenery is a fictional, decorative game arena.
  box(this.world,roof,0,.11,SHELTER.z,13,.2,10);ring(this.world,green,0,.22,SHELTER.z,5.2,.22);
  for(const x of [-6,6])for(const z of [SHELTER.z-5,SHELTER.z+5])box(this.world,green,x,1.6,z,.22,3.2,.22);
  box(this.world,roof,0,3.3,SHELTER.z,12.5,.23,10.5);box(this.world,green,0,3.5,SHELTER.z-5,7,.14,.2);
  for(let i=0;i<12;i++){const x=(i%2?1:-1)*(26+i%3*2),z=-33+i*5.2;box(this.world,roof,x,.45,z,1.8,.9,1.2);box(this.world,amber,x,.97,z,.4,.11,.4)}
  if(s.scenario.id==='harbor')box(this.world,mat(0x406e81,.3,.22),-56,-.03,0,35,.15,120);
  if(s.scenario.id==='valley')for(let i=0;i<15;i++)add(this.world,new T.ConeGeometry(8+i%4,8+i%7,7),walls,Math.cos(i*2.4)*65,4,Math.sin(i*2.4)*61);
  this.player=s.mode==='pilot'?drone(true):person(0x557d72);this.partner=person(0x8c8665);this.world.add(this.player,this.partner);
  this.npcs=s.residents.map(()=>person(0xd2b97b));this.squad=s.agents.map(()=>person(0x688877));this.world.add(...this.npcs,...this.squad);
  this.machines=new Map();this.cues=new Map();this.fx=new T.Group();this.world.add(this.fx);
  this.cueMaterial=new T.MeshBasicMaterial({color:0xff9d51,transparent:true,opacity:.8,side:T.DoubleSide});
  this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),0);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
 }
 resize(){const w=this.host.clientWidth||1,h=this.host.clientHeight||1;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 position(obj,p,y=0,t=0){obj.position.set(p.x,y,p.z);obj.rotation.y=p.heading??0;if(obj.userData.rotors)for(const a of obj.userData.rotors)a.rotation.y=t*18;if(obj.userData.legs)for(const [i,a] of obj.userData.legs.entries())a.rotation.x=Math.sin(t*7+i*Math.PI)*.23}
 render(s,view='overview'){
  const p=s.player;this.position(this.player,p,s.mode==='pilot'?4:0,s.time);this.position(this.partner,s.partner,0,s.time);
  s.residents.forEach((r,i)=>{this.npcs[i].visible=r.state!=='safe';this.position(this.npcs[i],r,0,s.time)});
  s.agents.forEach((a,i)=>this.position(this.squad[i],a,0,s.time));
  const ids=new Set(s.drones.map(d=>d.id));for(const [id,obj] of this.machines)if(!ids.has(id)){this.world.remove(obj);dispose(obj);this.machines.delete(id)}
  for(const d of s.drones){let o=this.machines.get(d.id);if(!o){o=drone(false,d.kind==='orb');this.machines.set(d.id,o);this.world.add(o)}this.position(o,d,2.8+Math.sin(s.time*2+d.phase)*.28,s.time)}
  for(const [id,o] of this.cues)if(!s.drones.find(d=>d.id===id&&d.mark)){this.world.remove(o);o.geometry.dispose();this.cues.delete(id)}
  for(const d of s.drones)if(d.mark){let o=this.cues.get(d.id);if(!o){o=ring(this.world,this.cueMaterial,d.mark.x,.18,d.mark.z,3.8,.18);this.cues.set(d.id,o)}o.scale.setScalar(1+.05*Math.sin(s.time*9))}
  // Short-lived stylized pulses/rings rather than photoreal weapons or real physical systems.
  dispose(this.fx);for(const e of s.effects){if(e.type==='pulse'){const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(e.x,2,e.z),new T.Vector3(e.tx,3,e.tz)]);this.fx.add(new T.Line(geo,new T.LineBasicMaterial({color:0xa6f6ef})))}else{ring(this.fx,new T.MeshBasicMaterial({color:e.type==='burst'?0xfcb46c:0xa0f2df,transparent:true,opacity:Math.min(1,e.life*2)}),e.x,.35,e.z,1.3+(1-e.life)*3,.12)}}
  if(s.mode==='pilot'&&view==='feed'){
   this.player.visible=false;this.camera.position.set(p.x,18,p.z+3);this.camera.lookAt(p.x,0,p.z-5)
  }else{this.player.visible=true;this.camera.position.set(p.x*.65,41,p.z*.65+27);this.camera.lookAt(p.x*.65,0,p.z*.65-3)}
  this.renderer.render(this.scene,this.camera)
 }
 aim(x,y){const r=this.renderer.domElement.getBoundingClientRect(),v=new T.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);this.ray.setFromCamera(v,this.camera);const out=new T.Vector3();return this.ray.ray.intersectPlane(this.plane,out)?{x:out.x,z:out.z}:null}
 close(){this.observer.disconnect();dispose(this.world);this.cueMaterial.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}
}
