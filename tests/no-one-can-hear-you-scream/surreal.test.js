import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {SurrealRigBank} from '../src/graphics/SurrealRigBank.js';
import {AxiomResourceTracker} from '../src/graphics/AxiomResourceTracker.js';
import {createLevelSurreal} from '../src/graphics/SceneSurreal.js';
test('three bones, normalized skin weights, two morph targets, helper and real mixer',()=>{
 const owner=new AxiomResourceTracker(),bank=new SurrealRigBank(owner),r=bank.createSilhouetteRig('test',{debug:true});
 assert.equal(r.skeleton.bones.length,3);assert.equal(r.mesh.geometry.morphAttributes.position.length,2);assert.equal(r.mesh.morphTargetInfluences.length,2);assert.ok(r.helper.visible);assert.ok(r.mixer instanceof THREE.AnimationMixer);
 const w=r.mesh.geometry.attributes.skinWeight;for(let i=0;i<w.count;i++)assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-6);
 assert.ok(r.skeleton.boneTexture.isDataTexture);const start=r.mesh.morphTargetInfluences[0];for(let i=0;i<10;i++)bank.update(.1);assert.ok(r.mesh.morphTargetInfluences[0]>start);assert.notEqual(r.bones.spine.rotation.z,0);
 const t=bank.elapsed;bank.update(.09,{reducedMotion:true});assert.equal(bank.elapsed,t);bank.dispose();assert.equal(owner.trackedResourceCount,0);
});
test('prop factories register all owned resources and shader progress clamps',()=>{
 const owner=new AxiomResourceTracker(),bank=new SurrealRigBank(owner);const t=bank.createThresholdFrame(),c=bank.createMemoryTotem('c'),r=bank.createMemoryTotem('r',{type:'record'}),m=bank.createLimestoneMirror(),d=bank.createDissolvePlane();
 assert.equal(c.type,'cassette');assert.equal(r.type,'record');assert.ok(m.rig.mesh.isSkinnedMesh);
 bank.update(.1);assert.equal(t.portal.material.uniforms.uTime.value,.1);d.setProgress(2);assert.equal(d.mesh.material.uniforms.uProgress.value,1);
 const disposed=new Map();bank.resources.forEach(x=>{if(x.addEventListener)x.addEventListener('dispose',()=>disposed.set(x,(disposed.get(x)||0)+1));});
 bank.dispose();bank.dispose();assert.equal(owner.trackedResourceCount,0);for(const v of disposed.values())assert.equal(v,1);assert.equal(bank.mixers.size,0);
});
test('all nine scenes own separate scopes and every swap fully releases',()=>{
 const owner=new AxiomResourceTracker(),scene=new THREE.Scene();for(let pass=0;pass<3;pass++)for(let i=0;i<9;i++){const stage=createLevelSurreal(owner,i);scene.add(stage.bank.group);assert.ok(stage.bank.diagnostics.resources>0);stage.update(.05,false,.4);stage.dispose();assert.equal(owner.trackedResourceCount,0);assert.equal(scene.children.length,0);}
});
test('external engine ownership remains untouched when bank disposes',()=>{
 const owner=new AxiomResourceTracker(),external=new THREE.BufferGeometry();owner.trackResource(external);const bank=new SurrealRigBank(owner);bank.createSilhouetteRig();bank.dispose();assert.equal(owner.trackedResourceCount,1);owner.disposeTrackedResources();assert.equal(owner.trackedResourceCount,0);
});
