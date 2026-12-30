import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
globalThis.location={search:''};
globalThis.matchMedia=()=>({matches:process.env.BB_TIER==='low'});
const floor=resolve(process.env.BB_FLOOR??'axiom0-casino/floor');
const {bicycle}=await import(pathToFileURL(resolve(floor,'ales-models.js')));
const {THREE}=await import(pathToFileURL(resolve(floor,'walk-kit.js')));
const baseline=process.env.BB_BASELINE==='1', low=process.env.BB_TIER==='low';
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const range=(o,axis='x')=>{
  const p=o.geometry.attributes.position, v=new THREE.Vector3(); let min=Infinity,max=-Infinity;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);min=Math.min(min,v[axis]);max=Math.max(max,v[axis]);}
  return [min,max];
};
for(const bone of [false,true]) {
  test(`actual ${bone?'bone':'ordinary'} bicycle: supported wheels and free pedal bearings (${low?'low':'desktop'})`,()=>{
    const bike=bicycle(bone); bike.updateMatrixWorld(true);
    let meshes=0, triangles=0;
    bike.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
    const wheels=bike.children.filter(o=>o.isGroup&&o.position.y===.34);
    assert.equal(wheels.length,2);
    close(wheels[1].position.z-wheels[0].position.z,1.04);
    const tyre=wheels[0].children[0]; close(tyre.geometry.parameters.radius+tyre.geometry.parameters.tube,.34);
    const bounds=new THREE.Box3().setFromObject(bike,true);
    close(bounds.min.x,-.28);close(bounds.max.x,.28);close(bounds.min.z,-.86);close(bounds.max.z,.86);
    close(bounds.max.y,bone?1.0221:1.01445);
    close(bounds.min.y,.001862552,1e-6);
    const hubs=wheels.map(w=>w.getObjectByName('hub')).filter(Boolean);
    const legs=bike.children.filter(o=>/^(fork-leg|chainstay|seatstay)-[LR]$/.test(o.name));
    const crank=bike.userData.crank, pedals=crank.children.filter(o=>o.name.startsWith('pedal-'));
    // Baseline uses three centreline tubes ending at the wheel centres.
    const oldTubes=bike.children.filter(m=>{
      if(!m.isMesh||m.geometry.type!=='CylinderGeometry')return false;
      const len=m.geometry.parameters.height; const a=new THREE.Vector3(0,len/2,0).applyMatrix4(m.matrixWorld), b=new THREE.Vector3(0,-len/2,0).applyMatrix4(m.matrixWorld);
      return [a,b].some(v=>Math.abs(v.x)<1e-6&&Math.abs(v.y-.34)<1e-6&&Math.abs(Math.abs(v.z)-.52)<1e-6);
    });
    let minClearance=null, maxBearingError=null;
    if(baseline){
      assert.equal(oldTubes.length,3);assert.equal(hubs.length,0);assert.equal(pedals.length,0);assert.equal(triangles,2116);
    }else{
      assert.equal(oldTubes.length,0);assert.equal(legs.length,6);assert.equal(hubs.length,2);assert.equal(pedals.length,2);
      for(const hub of hubs){const [a,b]=range(hub);close(a,-.07);close(b,.07);}
      minClearance=Infinity;
      for(const leg of legs){
        const [a,b]=range(leg);const clearance=(a>0?a:-b)-.02;assert.ok(clearance>0);minClearance=Math.min(minClearance,clearance);
        const length=leg.geometry.parameters.height;
        const endpoints=[new THREE.Vector3(0,-length/2,0),new THREE.Vector3(0,length/2,0)].map(v=>v.applyMatrix4(leg.matrixWorld));
        const end=endpoints.find(v=>Math.abs(v.y-.34)<1e-6&&Math.abs(Math.abs(v.z)-.52)<1e-6);
        assert.ok(end);close(Math.abs(end.x),.058);assert.ok(Math.abs(end.x)<.07);
      }
      assert.ok(minClearance>=.01199);
      assert.equal(wheels[0].getObjectByName('spokes').geometry,wheels[1].getObjectByName('spokes').geometry);
      const platform=pedals[0].children.find(o=>o.geometry?.type==='BoxGeometry');
      close(platform.geometry.parameters.width,.09);close(platform.geometry.parameters.depth,.07);
      assert.ok(crank.getObjectByName('crank-spindle'));
      assert.equal(triangles,low?2588:2636);
    }
    assert.equal(meshes,33);
    // Roll the exact original radius/ratio and test counter-rotation at 144 phases.
    let travel=0;
    for(let i=0;i<144;i++){
      const d=.087;bike.userData.roll(d);travel+=d;bike.updateMatrixWorld(true);
      for(const w of wheels)close(w.rotation.x,-travel/.34);
      close(crank.rotation.x,-travel/1.1);
      if(!baseline)for(const p of pedals){
        const q=p.getWorldQuaternion(new THREE.Quaternion()),n=new THREE.Vector3(0,1,0).applyQuaternion(q);
        const error=n.distanceTo(new THREE.Vector3(0,1,0));maxBearingError=Math.max(maxBearingError??0,error);assert.ok(error<1e-6);
      }
    }
    if(!baseline){bike.userData.spinCrank(-.4);bike.updateMatrixWorld(true);for(const p of pedals)close(p.getWorldQuaternion(new THREE.Quaternion()).angleTo(new THREE.Quaternion()),0);}
    console.log(JSON.stringify({baseline,bone,low,meshes,triangles,centerlineTubes:oldTubes.length,hubs:hubs.length,pedals:pedals.length,minClearanceMm:minClearance===null?null:minClearance*1000,maxBearingError,phases:144}));
  });
}
