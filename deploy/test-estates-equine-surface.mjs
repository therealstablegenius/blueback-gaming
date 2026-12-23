// Run after npm run build:casino; optional BASELINE_ASSET_DIR contains the exact
// prior built estate-equine.js and three.module.js. No live API or state.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as THREE from '../dist-casino/casino-floor/three.module.js';
import {createEquine,animateEquine} from '../dist-casino/casino-floor/estate-equine.js';
import {BREEDS} from '../dist-casino/casino-floor/estate-horses.js';
const base=process.env.BASELINE_ASSET_DIR?await import(pathToFileURL(resolve(process.env.BASELINE_ASSET_DIR,'estate-equine.js')).href):null;
for(const [id,b] of Object.entries(BREEDS))for(const low of [true,false]){
 const h=createEquine(id,b,{low}),old=base?.createEquine(id,b,{low}),g=h.userData.shape.geometry,o=old?.userData.shape.geometry;
 const attrs=g.attributes,rough=attrs.surfaceRoughness,sw=attrs.skinWeight,si=attrs.skinIndex;
 assert.equal(rough.count,attrs.position.count);
 assert.equal(h.userData.bones.length,20);
 assert.ok(new Set(rough.array).size>=6,'distinct coat, hair, skin, keratin and eye roughness');
 if(o)assert.ok(g.index.count<o.index.count,'fewer indices on each breed/tier');
 for(let i=0;i<attrs.position.count;i++){
  assert.ok(Math.abs(sw.getX(i)+sw.getY(i)-1)<1e-6);
  assert.ok(si.getX(i)<h.userData.bones.length&&si.getY(i)<h.userData.bones.length);
  assert.ok(Number.isFinite(rough.getX(i))&&rough.getX(i)>=.1&&rough.getX(i)<=1);
 }
 if(!low){const lod=h.userData.lod.levels;assert.equal(lod.length,2);assert.ok(lod[1].object.geometry.attributes.surfaceRoughness);}
 const speeds=[0,3.8,6,12,17,0];let t=0,maxJointDelta=0;
 for(const quiet of [false,true])for(const speed of speeds)for(let frame=0;frame<6;frame++){
  t+=.05;const opts={quiet,graze:speed===0};animateEquine(h,t,speed,opts);
  if(old){base.animateEquine(old,t,speed,opts);old.updateMatrixWorld(true);}
  h.updateMatrixWorld(true);
  if(old)for(let i=0;i<h.userData.bones.length;i++){
   const b1=h.userData.bones[i],b0=old.userData.bones[i];maxJointDelta=Math.max(maxJointDelta,b1.position.distanceTo(b0.position),b1.quaternion.angleTo(b0.quaternion));
  }
  const skin=h.getObjectByName('equine-body'),v=new THREE.Vector3();
  for(let i=0;i<attrs.position.count;i+=19){v.fromBufferAttribute(attrs.position,i);skin.applyBoneTransform(i,v);assert.ok(v.toArray().every(Number.isFinite));}
 }
 assert.ok(maxJointDelta<1e-6,'unchanged baseline pose transforms');
 console.log(JSON.stringify({id,low,triangles:[o?.index.count/3||null,g.index.count/3],vertices:[o?.attributes.position.count??null,attrs.position.count],maxJointDelta:old?maxJointDelta:null}));
}
