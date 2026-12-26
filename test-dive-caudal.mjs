import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';

// The shipped floor is browser ESM inside a legacy CommonJS directory.
// Use the same exact sources with the pinned r170 dependency, without
// changing package type or building/releasing any other games.
const three = import.meta.resolve('three');
const floor = new URL('./axiom0-casino/floor/', import.meta.url);
const dataModule = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const world = dataModule(readFileSync(new URL('dive-world.js', floor), 'utf8')
  .replace("'./three.module.js'", JSON.stringify(three)));
const file = process.env.DIVE_LIFE_SOURCE || new URL('dive-life.js', floor);
const source = readFileSync(file, 'utf8');
const { SPECIES, buildFish, Wildlife } = await import(dataModule(source
  .replace("'./three.module.js'", JSON.stringify(three))
  .replace("'./dive-world.js'", JSON.stringify(world))));
const cavefish = ['cavefish','Ozark cavefish',.09,0xf3d6d0,0xfff0ea,[0,0],0,.22];
const species = [...SPECIES,cavefish];
const vertices = geometry => Array.from({length:geometry.attributes.position.count}, (_,i) =>
  new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,i));
const mean = points => points.reduce((v,p)=>v.add(p),new THREE.Vector3()).multiplyScalar(1/points.length);
const metric = fish => {
  const tail=fish.userData.tail,len=fish.userData.len,vs=vertices(tail.geometry);
  tail.rotation.y=0;fish.updateMatrixWorld(true);
  const neutral=vs.map(p=>p.clone().applyMatrix4(tail.matrixWorld));
  const low=Math.min(...neutral.map(p=>p.z)),high=Math.max(...neutral.map(p=>p.z));
  const rootIds=neutral.flatMap((p,i)=>p.z<=low+len*.0001?[i]:[]);
  const aftIds=neutral.flatMap((p,i)=>p.z>=high-len*.015?[i]:[]);
  const pose=angle=>{
    tail.rotation.y=angle;fish.updateMatrixWorld(true);
    return {root:rootIds.map(i=>vs[i].clone().applyMatrix4(tail.matrixWorld)),
      aft:mean(aftIds.map(i=>vs[i].clone().applyMatrix4(tail.matrixWorld)))};
  };
  const minus=pose(-.35),plus=pose(.35);
  // Cast through the actual polygonal skin for root points, not a bounding box.
  const body=fish.children[0],ray=new THREE.Raycaster(),dir=new THREE.Vector3(-1,0,0);
  const inside=p=>{
    ray.set(new THREE.Vector3(2*len,p.y,p.z),dir);
    const right=ray.intersectObject(body,false)[0];
    ray.set(new THREE.Vector3(-2*len,p.y,p.z),dir.clone().negate());
    const left=ray.intersectObject(body,false)[0];
    return !!left&&!!right&&p.x>=left.point.x-1e-7&&p.x<=right.point.x+1e-7;
  };
  let rootMiss=0,total=0;
  for(let i=0;i<=14;i++){for(const p of pose(-.35+i*.05).root){total++;if(!inside(p))rootMiss++;}}
  const count=tail.geometry.index?.count??tail.geometry.attributes.position.count;
  return {id:fish.userData.id,len,rootZ:low,farZ:high,rootProbeCount:total,rootMiss,
    sweepMeters:plus.aft.x-minus.aft.x,sweepBodyLengths:(plus.aft.x-minus.aft.x)/len,
    triangles:count/3,meshes:fish.children.length};
};

test('all eleven fish silhouettes have a seated root and lateral caudal stroke',()=>{
  const rows=species.map(sp=>metric(buildFish(sp)));
  console.log('CAUDAL_METRICS '+JSON.stringify(rows));
  for(const row of rows){
    assert.ok(row.sweepBodyLengths>.14,JSON.stringify(row));
    assert.equal(row.rootMiss,0,JSON.stringify(row));
    assert.ok(row.farZ/row.len>.68&&row.farZ/row.len<.73,JSON.stringify(row));
  }
});
test('caudal mesh is finite, closed and bounded; identical size/species reuse a geometry',()=>{
  for(const sp of species){
    const fish=buildFish(sp),tail=fish.userData.tail,geo=tail.geometry;
    assert.equal(buildFish(sp).userData.tail.geometry,geo);
    const positions=vertices(geo),idx=geo.index?Array.from(geo.index.array):positions.map((_,i)=>i);
    const key=p=>p.toArray().map(x=>Math.round(x*1e7)).join(',');
    const edges=new Map();
    for(let k=0;k<idx.length;k+=3){
      const v=idx.slice(k,k+3).map(i=>positions[i]);
      assert.ok(v.every(p=>p.toArray().every(Number.isFinite)));
      assert.ok(v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).lengthSq()>1e-20);
      for(let e=0;e<3;e++){const id=[key(v[e]),key(v[(e+1)%3])].sort().join('|');edges.set(id,(edges.get(id)||0)+1);}
    }
    assert.ok([...edges.values()].every(n=>n===2),sp[0]);
    assert.ok(idx.length/3<=40,sp[0]);
  }
});
test('species-appropriate trailing edges differ rather than using one cone',()=>{
  const shape=id=>{
    const f=buildFish(species.find(s=>s[0]===id)),tail=f.userData.tail,pts=vertices(tail.geometry);
    const scale=f.userData.len;
    const center=Math.max(...pts.filter(p=>Math.abs(p.y)<1e-7).map(p=>p.z))/scale;
    const end=Math.max(...pts.map(p=>p.z))/scale;
    const top=Math.max(...pts.filter(p=>p.y>1e-7).map(p=>p.z))/scale;
    const bottom=Math.max(...pts.filter(p=>p.y< -1e-7).map(p=>p.z))/scale;
    return {notch:end-center,top,bottom};
  };
  assert.ok(shape('channelcat').notch>.14);
  assert.ok(shape('flathead').notch<.03);
  assert.ok(shape('paddlefish').top-shape('paddlefish').bottom>.06);
  assert.ok(shape('cavefish').notch<.001);
});
test('seeded original wildlife updates retain valid movement, population and guide behavior',()=>{
  const random=Math.random;let seed=98572;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  try{
    const w=new Wildlife(new THREE.Scene());w.cave([[0,-121,-480],[-60,-125,-520],[0,-131,-560]]);
    const expected=SPECIES.reduce((sum,s)=>sum+s[6],0)+5+15;
    assert.equal(w.fish.length,expected);
    // Three's UUID generation also uses Math.random; geometry pooling changes
    // that call count. Pin the actual motion inputs independently of allocation.
    w.fish.forEach((f,i)=>{
      const x=(i%10)*7,z=220-Math.floor(i/10)*28;
      f.home=[x,z];f.m.position.set(x,f.habit==='cave'?f.cy:-(f.d0+f.d1)/2,z);
      f.v.set(.1+(i%3)*.02,0,.2);f.phase=i*.11;f.speed=.3+(i%3)*.05;f.flee=0;
    });
    const f=w.fish[0],start=f.m.position.clone();
    const player=start.clone().add(new THREE.Vector3(.5,0,0));
    assert.equal(w.nearest(f.m.position,.001),f.sp[1]);
    for(let i=0;i<120;i++)w.update(1/60,player);
    assert.ok(f.m.position.distanceTo(start)>.01);
    assert.ok(w.fish.every(f=>f.m.position.toArray().every(Number.isFinite)));
    assert.ok(w.fish.every(f=>f.m.children.every(o=>o.rotation.toArray().slice(0,3).every(Number.isFinite))));
    // Test the real simulation state and flee behavior, distinct from the geometry.
    const snapshot=JSON.stringify(w.fish.map(f=>[f.sp[0],f.m.position.toArray(),f.v.toArray(),f.flee]));
    console.log('WILDLIFE_STATE_SHA256 '+createHash('sha256').update(snapshot).digest('hex'));
  }finally{Math.random=random;}
});
