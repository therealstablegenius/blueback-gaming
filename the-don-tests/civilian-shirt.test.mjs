import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from '../public/the-don/character-rig.js';
const metrics=rig=>{
 const u=rig.userData,shirts=u.chest.children.filter(o=>o.isMesh&&o.geometry.type==='SphereGeometry');
 const torso=shirts.find(x=>x.name==='civilian-tailored-shirt');
 const sleeves=u.arms.map(a=>a.elbow.children.filter(o=>o.isMesh&&o.geometry.type==='CylinderGeometry')[0]);
 return {shirts,torso,sleeves,meshes:shirts.length,vertices:shirts.reduce((n,o)=>n+o.geometry.attributes.position.count,0),triangles:shirts.reduce((n,o)=>n+o.geometry.index.count/3,0)};
};
test('survivors wear one continuous original cloth shirt instead of an overlapping armor plate; both forearms use the same cloth',t=>{
 const a=buildCharacterRig(false,true),m=metrics(a);
 t.diagnostic(JSON.stringify({meshes:m.meshes,vertices:m.vertices,triangles:m.triangles,forearm:m.sleeves.map(s=>[s.material.color.getHexString(),s.material.roughness]),chest:m.shirts.map(s=>s.material.color.getHexString())}));
 assert.equal(m.meshes,1);
 assert.ok(m.torso&&m.torso.material.isMeshStandardMaterial);
 assert.equal(m.torso.material.roughness,.88);assert.equal(m.torso.material.vertexColors,true);
 assert.equal(m.vertices,429);assert.equal(m.triangles,704);
 for(const s of m.sleeves){assert.equal(s.material.color.getHex(),m.torso.material.color.getHex());assert.equal(s.material.roughness,.88);}
 const p=m.torso.geometry.attributes.position,c=m.torso.geometry.attributes.color,n=m.torso.geometry.attributes.normal;
 assert.equal(c.count,p.count);assert.ok([...p.array,...c.array,...n.array].every(Number.isFinite));
 const tones=[...c.array];assert.ok(Math.min(...tones)<.89&&Math.max(...tones)>.97);
 const bounds=new T.Box3().setFromObject(m.torso,true);
 assert.ok(bounds.max.z>.275&&bounds.max.z<.31);
});
test('civilian shirt and cuffs follow the existing torso and arm articulation; both hero torso constructions stay distinct',()=>{
 const a=buildCharacterRig(false,true,3),m=metrics(a);
 assert.ok(m.torso);
 updateCharacterRig(a,{x:0,z:0,hp:100,heading:0},0,true);a.updateMatrixWorld(true);
 const p=m.torso.getWorldPosition(new T.Vector3()),s=m.sleeves[0].getWorldPosition(new T.Vector3());
 for(let i=1;i<=60;i++)updateCharacterRig(a,{x:i*.13,z:0,hp:100,heading:Math.PI/2},1/60);
 a.updateMatrixWorld(true);
 assert.ok(m.torso.getWorldPosition(new T.Vector3()).distanceTo(p)>7);
 assert.ok(m.sleeves[0].getWorldPosition(new T.Vector3()).distanceTo(s)>7);
 assert.equal(m.torso.parent,a.userData.chest);
 for(const don of [false,true]){
  const h=buildCharacterRig(don);assert.equal(metrics(h).meshes,2);
  assert.equal(h.getObjectByName('civilian-tailored-shirt'),undefined);
 }
});
