// Fictional arena landmark; no real-world geometry or geographic coordinates.
import * as T from '../casino-floor/three.module.js';
import {CAVES} from './mobility-core.js';
export function caveEntrance(episode){
 const sector=CAVES.find(c=>c.id===episode)||CAVES[0];
 return {x:episode%2?11:-11,z:31,radius:3.5,sector};
}
export function nearCave(player,entrance){return Math.hypot(player.x-entrance.x,player.z-entrance.z)<=entrance.radius}
export function addCaveEntrance(world,episode){
 const e=caveEntrance(episode),g=new T.Group();
 const rock=new T.MeshStandardMaterial({color:e.sector.color,roughness:.94});
 const metal=new T.MeshStandardMaterial({color:0x455c5c,metalness:.42,roughness:.55});
 const glow=new T.MeshStandardMaterial({color:0x9be6ca,emissive:0x4acaa1,emissiveIntensity:1.1});
 function add(geom,mat,x,y,z){const m=new T.Mesh(geom,mat);m.position.set(x,y,z);g.add(m);return m}
 for(const sign of [-1,1]){
  const b=add(new T.DodecahedronGeometry(2.1,0),rock,sign*3.2,1.5,0);b.scale.set(.9,1.25,1.2);
  add(new T.BoxGeometry(.45,3.8,.65),metal,sign*2.15,1.9,1.05);
  add(new T.BoxGeometry(.25,.38,.14),glow,sign*2.15,2.6,1.42);
 }
 const arch=add(new T.TorusGeometry(2.5,1.1,5,10,Math.PI),rock,0,1.7,0);arch.rotation.z=0;
 add(new T.BoxGeometry(4.6,.25,.6),metal,0,3.6,1.2);
 add(new T.BoxGeometry(2.5,.14,.18),glow,0,3.6,1.55);
 const marker=add(new T.RingGeometry(2.8,3.0,32),new T.MeshBasicMaterial({color:0x9be6ca,side:T.DoubleSide}),0,.05,2.0);marker.rotation.x=-Math.PI/2;
 g.position.set(e.x,0,e.z-2);world.world.add(g);
 return e;
}
