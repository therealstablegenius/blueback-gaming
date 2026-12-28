// Offline diagnostic only: export real Three geometry projected through the
// same camera. This is not a WebGL render, browser screenshot, or benchmark.
import * as T from '../public/casino-floor/three.module.js';
import {rng} from '../public/the-don/game-core.js';
import {createRockFactory} from '../public/the-don/environment-rock.js';
const r=rng(2*1007);
for(let i=0;i<28;i++){r();r();r();}
const x=-(29+r()*9),z=-30+r()*60,radius=1.2+r()*1.6,h=1.6+r()*2.6;
const camera=new T.PerspectiveCamera(48,1,.1,240);
camera.position.set(x+4.8,3.4,z+5.6);camera.lookAt(x,1.45,z);camera.updateMatrixWorld();
const old=new T.Mesh(new T.DodecahedronGeometry(radius,0));old.position.set(x,h*.5,z);old.scale.y=h/radius;
const candidates=[old,...['high','mobile'].map(tier=>createRockFactory({tier})({x,z,r:radius,h}))];
const light=new T.Vector3(-.4,.8,.5).normalize(),base=new T.Color(0x8b765e);
const frames=candidates.map((mesh,k)=>{
 mesh.updateMatrixWorld(true);
 const g=mesh.geometry,p=g.attributes.position,c=g.attributes.color,idx=g.index?.array||Array.from({length:p.count},(_,i)=>i);
 const polygons=[];
 for(let i=0;i<idx.length;i+=3){
  const ids=[idx[i],idx[i+1],idx[i+2]],v=ids.map(j=>new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld));
  const center=v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1/3),normal=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
  if(normal.dot(camera.position.clone().sub(center))<=0)continue;
  const color=c?ids.reduce((s,j)=>s.add(new T.Color().fromBufferAttribute(c,j)),new T.Color(0,0,0)).multiplyScalar(1/3):base.clone();
  color.multiplyScalar(.52+.48*Math.max(0,normal.dot(light))).convertLinearToSRGB();
  const projected=v.map(q=>q.clone().project(camera));
  polygons.push({depth:projected.reduce((n,q)=>n+q.z,0)/3,points:projected.map(q=>[q.x,q.y]),color:color.toArray()});
 }
 return {label:['Baseline','High','Mobile'][k],polygons:polygons.sort((a,b)=>b.depth-a.depth),triangles:idx.length/3};
});
const ground=[[-4,-4],[4,-4],[4,4],[-4,4]].map(([dx,dz])=>new T.Vector3(x+dx,-.06,z+dz).project(camera).toArray().slice(0,2));
console.log(JSON.stringify({x,z,radius,h,camera:camera.position.toArray(),target:[x,1.45,z],ground,frames}));
