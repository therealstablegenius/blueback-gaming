import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../../axiom0-casino/floor/three.module.js';
const path='axiom0-casino/floor/underground.js';
const baseline=readFileSync(process.argv[2],'utf8'),candidate=readFileSync(path,'utf8');
const chunk=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
function build(source,tier){
  const scene=new THREE.Scene(),high=tier==='high',low=tier==='low';
  const out=new Function('THREE','scene','high','low',
    chunk(source,'const fixtures=','if(high){for(const')+
    chunk(source,'const mat=','function plane(')+
    chunk(source,'// Front bar:','function sign(')+
    'flush();return {glass,stone,brass};')(THREE,scene,high,low);
  scene.updateMatrixWorld(true);
  const matrix=new THREE.Matrix4();
  const cup=scene.children.find(m=>m.material===out.glass);
  assert(cup?.isInstancedMesh);assert.equal(cup.count,3);
  const tri=m=>m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3;
  const bounds=(mesh,i)=>{
    mesh.getMatrixAt(i,matrix);
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
  };
  const counter=scene.children.find(m=>m.material===out.stone);
  const bar=Array.from({length:counter.count},(_,i)=>bounds(counter,i)).find(b=>b.getCenter(new THREE.Vector3()).z>-6);
  assert(bar);
  const spouts=scene.children.filter(m=>m.material===out.brass).flatMap(m=>Array.from({length:m.count},(_,i)=>bounds(m,i))).filter(b=>{
    const c=b.getCenter(new THREE.Vector3()),sz=b.getSize(new THREE.Vector3());
    return Math.abs(c.y-1.62)<.001&&Math.abs(c.z+5.05)<.001&&Math.abs(sz.z-.25)<.001;
  });
  assert.equal(spouts.length,3);
  const cups=Array.from({length:cup.count},(_,i)=>{
    const bb=bounds(cup,i),center=bb.getCenter(new THREE.Vector3()),size=bb.getSize(new THREE.Vector3());
    const spout=spouts.find(b=>Math.abs(b.getCenter(new THREE.Vector3()).x-center.x)<.001);
    assert(spout);
    // Test the visible top, not a bounding box: a downward ray at a small
    // off-axis point inside the opening hits the inner floor for the new cup.
    const ray=new THREE.Raycaster(new THREE.Vector3(center.x+.005,bb.max.y+.05,center.z+.003),new THREE.Vector3(0,-1,0));
    const hit=ray.intersectObject(cup,false)[0];assert(hit);
    return {center:center.toArray(),width:size.x,height:size.y,tabletopGap:bb.min.y-bar.max.y,
      outletOffset:center.z-spout.max.z,innerDepth:bb.max.y-hit.point.y,triangles:tri(cup)};
  });
  const other=scene.children.filter(m=>m!==cup).map(m=>{
    const matrices=[];for(let i=0;i<m.count;i++){m.getMatrixAt(i,matrix);matrices.push(matrix.toArray());}
    return {material:m.material.color.getHex(),geometry:m.geometry.type,triangles:tri(m),matrices};
  });
  if(!high)assert.equal(cup.geometry.getAttribute('color').count,cup.geometry.getAttribute('position').count);
  return {cups,drawBatches:scene.children.length,triangles:scene.children.reduce((n,m)=>n+tri(m)*m.count,0),other};
}
const report=[];
for(const tier of ['high','medium','low']){
  const before=build(baseline,tier),after=build(candidate,tier);
  assert.deepEqual(before.other,after.other,'non-cup fixture instances must remain unchanged');
  assert.equal(before.drawBatches,after.drawBatches);
  for(const c of before.cups){
    assert(Math.abs(c.tabletopGap-.0175)<1e-6);
    assert(Math.abs(c.outletOffset-.055)<1e-6);
    assert(c.innerDepth<1e-6,'baseline is a closed puck');
  }
  for(const c of after.cups){
    assert(Math.abs(c.tabletopGap)<1e-6);
    assert(Math.abs(c.outletOffset)<1e-6);
    assert(Math.abs(c.height-.1)<1e-6);
    assert(Math.abs(c.width-.09)<1e-6);
    assert(c.innerDepth>.087&&c.innerDepth<.089);
  }
  delete before.other;delete after.other;
  report.push({tier,before,after});
}
console.log(JSON.stringify(report,null,2));
