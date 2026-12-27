import * as THREE from '../three.module.js';
import {KMCI,RUNWAYS} from './kmci-reference.js';
// Three original runway ribbon meshes, based on published endpoints and linear endpoint grade.
// Terrain and existing street/building tiles are untouched; not a surveyed surface or nav aid.
export function mciScenery(scene,geo,base){
  const anchor=geo.toMeters(KMCI.lat,KMCI.lon),group=new THREE.Group();
  group.name='KMCI geographic runway scenery (entertainment only)';
  group.position.set(anchor.x,0,anchor.z);
  for(const r of RUNWAYS){
    const a=geo.toMeters(r.a.lat,r.a.lon),b=geo.toMeters(r.b.lat,r.b.lon),len=Math.hypot(b.x-a.x,b.z-a.z);
    const ax=a.x-anchor.x,az=a.z-anchor.z,bx=b.x-anchor.x,bz=b.z-anchor.z;
    const ox=-(bz-az)/len*r.widthM/2,oz=(bx-ax)/len*r.widthM/2;
    const ay=r.a.altM-base+.25,by=r.b.altM-base+.25;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([ax+ox,ay,az+oz,ax-ox,ay,az-oz,bx+ox,by,bz+oz,bx-ox,by,bz-oz],3));
    g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:r.surface==='concrete'?0x777a7b:0x404449,roughness:.95,side:THREE.DoubleSide}));
    mesh.name='KMCI runway '+r.id;group.add(mesh);
  }
  scene.add(group);
  return group;
}
