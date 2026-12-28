import * as T from 'three';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {buildRescueHelicopter} from '../../../axiom0-casino/floor/the-gay-area-rescue.js';
// Same source-pinned legacy fixture as test-gay-area-rescue, independent of DOM.
function legacy(){
 const root=new T.Group(),cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,12,8);
 function shape(x,y,z,w,h,d,color,g=cube){const m=new T.Mesh(g,new T.MeshLambertMaterial({color}));m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m);return m;}
 shape(0,0,0,1.3,1.2,2.4,0xe59743,round);shape(0,.2,-1,1.25,1,1.6,0x203452,round);
 shape(0,0,3,.44,.45,4,0xe59743);const rotor=shape(0,1.5,0,9,.08,.25,0x242138);return {root,rotor};
}
function describe(assembly){
 assembly.rotor.rotation.y=.32;if(assembly.tailRotor)assembly.tailRotor.rotation.x=.18;
 const {root}=assembly;root.updateMatrixWorld(true);const items=[];
 root.traverse(o=>{if(o.isMesh){
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld), material=o.material;
  items.push({name:o.name||'legacy',p:Array.from(g.attributes.position.array),n:Array.from(g.attributes.normal.array),i:Array.from(g.index?.array||Array.from({length:g.attributes.position.count},(_,i)=>i)),
  color:material.color.toArray(),roughness:material.roughness??.85,metalness:material.metalness??0,emissive:material.emissive?.toArray()||[0,0,0],intensity:material.emissiveIntensity??0});
  g.dispose();
 }});
 return items;
}
const groups={before:describe(legacy())};
for(const quality of ['high','medium','mobile'])groups[quality]=describe(buildRescueHelicopter(T,{quality}));
writeFileSync(resolve(process.argv[2]||'meshes.json'),JSON.stringify(groups));
console.log(Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,{triangles:v.reduce((a,b)=>a+b.i.length/3,0),vertices:v.reduce((a,b)=>a+b.p.length/3,0),batches:v.length}])));
