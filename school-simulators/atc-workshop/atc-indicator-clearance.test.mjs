import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../dist-school-preview/casino-floor/three.module.js';
import {solo} from '../../dist-school-preview/casino-floor/motor-pool.js';
import {createBoard} from './atc-crossing-model.js';
import {initial,IDS,START,END} from './atc-crossing-core.js';

const EPS=1e-6;
function readWithBoard(fn){
 const b=createBoard(THREE,solo);
 try{return fn(b);}finally{b.dispose();}
}

test('ownership indicator rests on actual board surface outside both track lanes',()=>readWithBoard(b=>{
 b.update(initial());b.root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(b.indicator);
 const {x,z}=b.indicator.position;
 // Exclude the indicator itself. At the proposed placement all support comes
 // from existing board geometry; no added pedestal or artificial fixture.
 const ray=new THREE.Raycaster(new THREE.Vector3(x,10,z),new THREE.Vector3(0,-1,0));
 const support=ray.intersectObjects(b.root.children.filter(o=>o!==b.indicator),true)[0];
 assert(support,'visible board support required');
 const gap=bounds.min.y-support.point.y;
 console.log('indicator elevation vs rendered support',gap);
 assert(Math.abs(gap)<EPS,'indicator bottom must be flush with the rendered support');
 assert(bounds.min.x>2.5&&bounds.min.z>2.5,'indicator stays outside both 5-unit lanes');
 assert(bounds.max.x<21&&bounds.max.z<21,'indicator remains within actual tabletop');
}));

test('actual aircraft envelopes and transformed mesh vertices clear indicator across all discrete positions',()=>readWithBoard(b=>{
 const s=initial();const aabb=new THREE.Box3(),lamp=new THREE.Box3();
 b.update(s);b.root.updateMatrixWorld(true);lamp.setFromObject(b.indicator);
 const radius=b.indicator.geometry.parameters.radiusTop,center=b.indicator.position;
 const instance=new THREE.Matrix4(),world=new THREE.Matrix4(),p=new THREE.Vector3();
 let checked=0,overlap=0,vertexPoses=0,verticesInside=0,minGap=Infinity;
 for(const id of IDS){
  // Extract actual individual vertices once at origin, including instanced geometry.
  s.tracks[id].p=0;b.update(s);b.root.updateMatrixWorld(true);
  const plane=b.tracks[id].plane,verts=[];
  plane.traverse(o=>{
   if(!o.isMesh)return; const pos=o.geometry?.attributes?.position;if(!pos)return;
   for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
    if(o.isInstancedMesh){o.getMatrixAt(n,instance);world.multiplyMatrices(o.matrixWorld,instance);}
    else world.copy(o.matrixWorld);
    for(let i=0;i<pos.count;i++)verts.push(new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(world));
   }
  });
  assert(verts.length>0);
  for(let tickPosition=START;tickPosition<=END;tickPosition++){
   s.tracks[id].p=tickPosition;b.update(s);b.root.updateMatrixWorld(true);
   aabb.setFromObject(plane);checked++;
   if(aabb.intersectsBox(lamp))overlap++;
   const dx=Math.max(0,aabb.min.x-lamp.max.x,lamp.min.x-aabb.max.x);
   const dz=Math.max(0,aabb.min.z-lamp.max.z,lamp.min.z-aabb.max.z);
   minGap=Math.min(minGap,Math.hypot(dx,dz));
   let count=0;
   for(const v of verts){
    p.copy(v);if(id==='amber')p.x+=tickPosition/4;else p.z+=tickPosition/4;
    if(p.y>lamp.min.y+EPS&&p.y<lamp.max.y-EPS&&Math.hypot(p.x-center.x,p.z-center.z)<radius-EPS)count++;
   }
   if(count)vertexPoses++;verticesInside+=count;
  }
 }
 console.log(JSON.stringify({checked,overlap,vertexPoses,verticesInside,minGap}));
 assert.equal(checked,290);
 assert.equal(overlap,0,'conservative full mesh envelopes must not overlap indicator');
 assert.equal(vertexPoses,0,'no sampled original vertex may penetrate indicator');
 assert(minGap>EPS,'positive clearance required');
}));

test('relocation preserves original ownership colors and indicator dimensions',()=>readWithBoard(b=>{
 const s=initial();b.update(s);const neutral=b.indicator.material;
 const dims=b.indicator.geometry.parameters;
 assert.equal(dims.radiusTop,.75);assert.equal(dims.radiusBottom,.75);assert.equal(dims.height,.18);
 for(const id of IDS){
  s.owner=id;b.update(s);
  assert.equal(b.indicator.material,b.tracks[id].marker.material);
  assert.notEqual(b.indicator.material,neutral);
 }
 s.owner=null;b.update(s);assert.equal(b.indicator.material,neutral);
}));
