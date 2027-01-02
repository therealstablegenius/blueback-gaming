// Tests actual scene construction and pose math on CPU. No browser, network, or production state.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
const source=readFileSync(new URL('../axiom0-casino/floor/cave-kit.js',import.meta.url),'utf8');
const baseline=readFileSync(process.env.KIT_BASELINE_FILE,'utf8');
const old='    part(torso,boxGeo,harness,0,.32,.22,.49,.54,.26); // compact expedition pack';
const block=/    \/\/ Original expedition pack:[\s\S]+?\/\/ pull tab/;
test('only original pack decoration changed',()=>{assert.match(source,block);assert.equal(source.replace(block,old),baseline);});
function build(s,high,low,reduce){
 const start=s.indexOf('    const playerGroup = new THREE.Group();'),end=s.indexOf('    // 3. STAGE 1: CLIFF LEDGE',start);
 assert.ok(start>=0&&end>start);
 const scene=new THREE.Scene(),mat=(color,roughness=.8,extras={})=>high?new THREE.MeshStandardMaterial({color,roughness,...extras}):new THREE.MeshLambertMaterial({color});
 const lerp=(a,b,t)=>a+(b-a)*t,reduced={matches:reduce};
 return new Function('THREE','scene','high','low','reduced','mat','lerp',s.slice(start,end)+'\nreturn {scene,rig,playerGroup,headLight,rigBatches,poseExplorer,updateRigBatches};')(THREE,scene,high,low,reduced,mat,lerp);
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
for(const [high,low,reduce,label] of [[false,false,false,'auto'],[true,false,false,'high'],[false,true,true,'low reduced motion']])test(label+' pack bounds, finite geometry, unchanged poses and lights',()=>{
 const a=build(baseline,high,low,reduce),b=build(source,high,low,reduce);
 const kit=b.rig.torso.getObjectByName('expedition-pack');assert.ok(kit);assert.equal(kit.children.length,10);
 kit.updateMatrixWorld(true);
 const box=new THREE.Box3();kit.children.forEach(o=>{o.geometry.computeBoundingBox();const q=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);box.union(q);for(const v of o.geometry.attributes.position.array)assert.ok(Number.isFinite(v));for(const v of o.geometry.attributes.normal.array)assert.ok(Number.isFinite(v));});
 const envelope=new THREE.Box3(new THREE.Vector3(-.245001,-.270001,-.130001),new THREE.Vector3(.245001,.270001,.130001));assert.ok(envelope.containsBox(box),JSON.stringify(box));
 assert.equal(kit.children[0].geometry.type,'ExtrudeGeometry');
 assert.equal(kit.children[0].material.type,high?'MeshStandardMaterial':'MeshLambertMaterial');
 assert.equal(b.rigBatches.length,a.rigBatches.length+(high?0:1));
 assert.deepEqual(a.headLight.position.toArray(),b.headLight.position.toArray());assert.equal(a.headLight.intensity,b.headLight.intensity);
 for(const mode of ['walk','rappel','crawl','swim']){
  for(const k of [a,b]){for(let n=0;n<12;n++)k.poseExplorer(.016,mode,1,-1,false);k.updateRigBatches();}
  for(const part of ['model','hip','torso','head','tail']){assert.deepEqual(a.rig[part].quaternion.toArray(),b.rig[part].quaternion.toArray());assert.deepEqual(a.rig[part].position.toArray(),b.rig[part].position.toArray());}
  for(let i=0;i<2;i++)for(const [limb,parts] of [['legs',['thigh','shin','ankle']],['arms',['upper','fore']]])for(const p of parts)assert.deepEqual(a.rig[limb][i][p].quaternion.toArray(),b.rig[limb][i][p].quaternion.toArray());
 }
 if(!high){const batch=b.rigBatches.find(q=>q.parts.includes(kit.children[0]));assert.equal(batch.parts.length,4);assert.ok(batch.parts.every(o=>!o.visible));let m=new THREE.Matrix4();batch.inst.getMatrixAt(0,m);m.elements.forEach((v,i)=>close(v,batch.parts[0].matrixWorld.elements[i]));}
 const tris=kit.children.reduce((n,o)=>n+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);console.log(label,'pack triangles',tris,'prior box 12, new batches',b.rigBatches.length-a.rigBatches.length);
});
