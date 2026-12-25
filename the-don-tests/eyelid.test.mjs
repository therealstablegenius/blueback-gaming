import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:4,z:-6,hp:100,heading:0});
function frontRay(head,x,y){
 return new T.Raycaster(head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(head.matrixWorld));
}
function sample(rig,eye){
 const u=rig.userData,g=eye.opening.parent,meshes=[u.headSkin];g.traverse(o=>{if(o.isMesh)meshes.push(o)});
 const counts={white:0,iris:0,pupil:0,socket:0,lid:0,skin:0,voids:0};
 for(let x=-.079;x<=.079;x+=.005)for(let y=-.048;y<=.048;y+=.005){
  const hit=frontRay(u.head,g.position.x+x,g.position.y+y).intersectObjects(meshes,false)[0]?.object;
  const kind=hit===u.headSkin?'skin':hit===eye.opening.children[0]?'white':hit===eye.gaze.children[0]?'iris':hit===eye.gaze.children[1]?'pupil':eye.lids?.some(l=>l.lid===hit)||hit===eye.lid?'lid':hit?'socket':'voids';
  counts[kind]++;
 }
 return counts;
}
test('Don eyes retain visible sclera and gaze, with skin closing the aperture rather than an exposed backing disc',t=>{
 const rig=buildCharacterRig(true);const u=rig.userData;
 updateCharacterRig(rig,actor,.02,true);rig.updateMatrixWorld(true);
 const open=u.eyes.map(e=>sample(rig,e));
 u.clock=3.90;updateCharacterRig(rig,actor,.02);rig.updateMatrixWorld(true);
 const closed=u.eyes.map(e=>sample(rig,e));t.diagnostic(JSON.stringify({open,closed,aperture:u.eyes[0].opening.scale.y}));
 for(let i=0;i<2;i++){
  assert.equal(open[i].voids+closed[i].voids,0,'no open hole in facial profile');
  assert.ok(open[i].white>60&&open[i].iris>12&&open[i].pupil>5,'visible eye and iris in neutral');
  assert.equal(open[i].socket+closed[i].socket,0,'no detached shadow socket exposed through blink');
  assert.ok(closed[i].white+closed[i].iris+closed[i].pupil<=4,'nearly closed eyes retain at most a narrow opening');
  assert.ok(closed[i].lid>open[i].lid,'skin lid moves over the aperture');
 }
});
test('original Don lids remain attached across all four expressive skin morphs and both playable roles',t=>{
 let min=Infinity,max=-Infinity,vertices=0;
 for(const companion of [false,true]){
  const rig=buildCharacterRig(true),u=rig.userData;
  for(const context of [null,'humor','wounded','opening','checkin']){
   u.clock=0;updateCharacterRig(rig,actor,0,true,null,context,companion);rig.updateMatrixWorld(true);
   for(const e of u.eyes){
    assert.ok(Array.isArray(e.lids),'attached lid surfaces exist');assert.equal(e.lids.length,2);
    for(const {lid,sign} of e.lids){
     const {position,normal}=lid.geometry.attributes;
     assert.equal(position.count,51);assert.equal(lid.geometry.index.count,192);
     assert.equal(lid.material,u.headSkin.material);
     assert.ok(Array.from(normal.array).every(Number.isFinite));
     const openY=position.getY(8);assert.ok(sign*openY>.012,'inner contour follows eye opening');
     for(let i=34;i<51;i++){
      const p=u.head.worldToLocal(lid.localToWorld(new T.Vector3().fromBufferAttribute(position,i)));
      const hit=frontRay(u.head,p.x,p.y).intersectObject(u.headSkin)[0];assert.ok(hit,'outer lid meets sculpted face');
      const lift=p.z-u.head.worldToLocal(hit.point.clone()).z;
      min=Math.min(min,lift);max=Math.max(max,lift);vertices++;
      assert.ok(lift<-.004&&lift>-.035,`buried rim: ${lift}`);
     }
    }
   }
   assert.deepEqual(rig.position.toArray(),[actor.x,0,actor.z]);
  }
  u.clock=3.90;updateCharacterRig(rig,actor,.02,false,null,null,companion);rig.updateMatrixWorld(true);
  for(const e of u.eyes)for(const {lid} of e.lids)assert.ok(Math.abs(lid.geometry.attributes.position.getY(8))<.0003,'blink closes actual lid contour');
 }
 t.diagnostic(JSON.stringify({outerRimVertices:vertices,minLift:min,maxLift:max}));
 for(const rig of [buildCharacterRig(false),buildCharacterRig(false,true)])for(const eye of rig.userData.eyes){assert.equal(eye.lids,null);assert.ok(eye.lid.isMesh);}
});
