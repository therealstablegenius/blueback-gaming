import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from '../public/the-don/character-rig.js';
const hairOf=r=>r.userData.head.children.find(o=>o.isMesh&&o.material.color.getHex()===0x332d27);
const localBounds=m=>m.geometry.boundingBox?.clone().applyMatrix4(m.matrix);
test('civilian scalp hair has a bounded crown, embedded rim, and no additional draw/triangle cost',t=>{
  const actor=buildCharacterRig(false,true);const hair=hairOf(actor);
  assert.ok(hair);hair.geometry.computeBoundingBox();hair.updateMatrix();
  const p=hair.geometry.attributes.position;const count=hair.geometry.index.count/3;
  const top=localBounds(hair).max.y;
  t.diagnostic(JSON.stringify({name:hair.name,vertices:p.count,triangles:count,crown:top,roughness:hair.material.roughness}));
  assert.equal(hair.name,'civilian-scalp-hair');
  assert.equal(p.count,193);assert.ok(count<=360);assert.ok(top>.36&&top<=.376);
  assert.equal(hair.material.roughness,.83);assert.equal(hair.material.vertexColors,true);
  const n=hair.geometry.attributes.normal;
  assert.ok([...p.array,...n.array].every(Number.isFinite));
  const positions=[];
  for(let i=0;i<32;i++){
    const phi=2*Math.PI*i/32,f=Math.sin(phi),theta=1.39-.44*f,y=Math.cos(theta),rad=Math.sin(theta);
    const x=-Math.cos(phi)*rad,z=f*rad,jaw=1-.13*Math.max(0,-y-.25);
    const scalp=new T.Vector3(x*.275*jaw,.02+y*.34,z*.247*(1+.045*Math.max(0,-y)));
    const rim=new T.Vector3().fromBufferAttribute(p,1+5*32+i);
    const outward=new T.Vector3(x,y,z);
    assert.ok(rim.clone().sub(scalp).dot(outward)<-.0079);
    positions.push(rim.y);
  }
  assert.ok(positions[8]>.19&&positions[24]<-.05,'front hairline must sit higher than the nape');
  // Independently ray-test the actual tessellated scalp (not just the formula).
  actor.updateMatrixWorld(true);
  const headCenter=actor.userData.head.localToWorld(new T.Vector3(0,.02,0)),gaps=[];
  for(let row=0;row<6;row++){
    const deltas=[];
    for(let i=0;i<32;i++){
      const v=hair.localToWorld(new T.Vector3().fromBufferAttribute(p,1+row*32+i));
      const direction=v.clone().sub(headCenter).normalize();
      const ray=new T.Raycaster(headCenter.clone().addScaledVector(direction,2),direction.clone().negate());
      const hit=ray.intersectObject(actor.userData.headSkin)[0];assert.ok(hit);
      const gap=v.distanceTo(headCenter)-hit.point.distanceTo(headCenter);
      assert.ok(row===5?gap<-.0049&&gap>-.006:gap>.0079&&gap<.011);
      deltas.push(gap);
    }
    gaps.push([row,Math.min(...deltas),Math.max(...deltas)]);
  }
  t.diagnostic(JSON.stringify({scalpRayCount:192,signedRadialGapsWorldUnits:gaps}));
  // Winding is outward at the crown and forward part of the cap.
  assert.ok(n.getY(0)>.95&&n.getZ(1+3*32+8)>.4);
});
test('civilian hair moves rigidly with the existing head and leaves both heroes unchanged',()=>{
  const a=buildCharacterRig(false,true,4),hair=hairOf(a);
  assert.equal(hair.parent,a.userData.head);
  updateCharacterRig(a,{x:0,z:0,hp:100,heading:0},0,true);a.updateMatrixWorld(true);
  const old=hair.getWorldPosition(new T.Vector3());
  for(let i=1;i<=60;i++)updateCharacterRig(a,{x:i*.13,z:0,hp:100,heading:1.2},1/60);
  a.updateMatrixWorld(true);
  assert.ok(hair.getWorldPosition(new T.Vector3()).distanceTo(old)>7);
  for(const don of [true,false])assert.equal(buildCharacterRig(don).getObjectByName('civilian-scalp-hair'),undefined);
});
