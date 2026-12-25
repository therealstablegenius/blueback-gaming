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
const actor=Object.freeze({x:4,z:-6,heading:0,hp:100});
const legacyFolds=u=>u.head.children.filter(o=>o.isMesh&&o!==u.headSkin&&
 Math.abs(o.position.x)>.09&&Math.abs(o.position.x)<.17&&o.position.y<-.04&&o.position.y>-.13&&o.position.z>.20);
function ray(u,x,y,meshes){
 const r=new T.Raycaster(u.head.localToWorld(new T.Vector3(x,y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
 const hit=r.intersectObjects(meshes,false)[0];
 return hit&&{z:u.head.worldToLocal(hit.point.clone()).z,object:hit.object};
}
function baseFace(x,y){
 const v=(y-.02)/.34,cheek=1+.095*Math.exp(-((v+.28)**2)/.15),jaw=1-.13*Math.max(0,-v-.25);
 return .247*(1+.045*Math.max(0,-v))*Math.sqrt(Math.max(0,1-v*v-(x/(.275*cheek*jaw))**2));
}
function countRig(root){
 let meshes=0,vertices=0,triangles=0;
 root.traverse(o=>{if(o.isMesh){meshes++;vertices+=o.geometry.attributes.position.count;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 return {meshes,vertices,triangles};
}
test('Don cheek profile is a continuous skin surface, with a shallow sculpted furrow and adjacent cheek volume',t=>{
 const root=buildCharacterRig(true),u=root.userData;
 updateCharacterRig(root,actor,0,true);root.updateMatrixWorld(true);
 const parts=legacyFolds(u),features=[u.headSkin,...parts];
 let samples=0,separate=0,holes=0,peakLift=0,largestStep=0,trough=0,volume=-Infinity;
 for(const side of [-1,1]){
  const depths=new Map();
  for(let i=0;i<=24;i++)for(let j=0;j<=30;j++){
   const x=side*(.065+i*.005),y=-.17+j*.005,skin=ray(u,x,y,[u.headSkin]),visible=ray(u,x,y,features);
   samples++;if(!skin||!visible){holes++;continue;}
   if(visible.object!==u.headSkin)separate++;
   peakLift=Math.max(peakLift,visible.z-skin.z);
   for(const key of [`${i-1},${j}`,`${i},${j-1}`])if(depths.has(key))largestStep=Math.max(largestStep,Math.abs(visible.z-depths.get(key)));
   depths.set(`${i},${j}`,visible.z);
   // Away from the nasal tip, compare actual depth with the smooth
   // analytical unsculpted cheek envelope, not a screenshot/color.
   if(Math.abs(x)>=.085&&Math.abs(x)<=.12&&y>=-.12&&y<=-.075)trough=Math.min(trough,skin.z-baseFace(x,y));
   if(Math.abs(x)>=.125&&Math.abs(x)<=.15&&y>=-.12&&y<=-.075)volume=Math.max(volume,skin.z-baseFace(x,y));
  }
 }
 t.diagnostic(JSON.stringify({samples,separate,holes,peakLift,largestStep,trough,volume,rig:countRig(root)}));
 assert.equal(holes,0);
 assert.equal(separate,0,'no visible raised cheek capsules');
 assert.equal(parts.length,0);
 assert.ok(largestStep<.015,'continuous local profile');
 assert.ok(trough<-.004&&trough>-.015,'shallow negative skin relief');
 assert.ok(volume>.001&&volume<.009,'positive cheek-side volume');
});
test('crease stays part of the same deformable skin through conversation and recovery in both roles',t=>{
 let samples=0,poses=0,peak=0;
 function verify(root){
  root.updateMatrixWorld(true);const u=root.userData,g=u.headSkin.geometry;
  assert.equal(legacyFolds(u).length,0);
  for(const side of [-1,1])for(const y of [-.125,-.11,-.095,-.08,-.065]){
   let previous=null;
   for(let x=.075;x<=.15;x+=.005){
    const h=ray(u,side*x,y,[u.headSkin]);assert.ok(h&&Number.isFinite(h.z));
    if(previous!==null){const step=Math.abs(h.z-previous);peak=Math.max(peak,step);assert.ok(step<.016);}
    previous=h.z;samples++;
   }
  }
  assert.ok(g.morphAttributes.normal.every(n=>Array.from(n.array).every(Number.isFinite)));
  assert.deepEqual(root.position.toArray(),[actor.x,0,actor.z]);poses++;
 }
 for(const companion of [false,true]){
  const root=buildCharacterRig(true);
  for(const context of [null,'humor','wounded','opening','checkin']){
   updateCharacterRig(root,actor,0,true,null,context,companion);verify(root);
  }
  for(const [hp,context] of [[20,'humor'],[100,'opening'],[100,null]])for(let i=0;i<30;i++){
   updateCharacterRig(root,{...actor,hp},.04,false,null,context,companion);
   if(i%5===0||i===29)verify(root);
  }
 }
 for(const r of [buildCharacterRig(false),buildCharacterRig(false,true)])assert.equal(legacyFolds(r.userData).length,0);
 t.diagnostic(JSON.stringify({samples,poses,peak}));
});

test('warm and concerned skin morphs deepen the local crease without a new animated object',t=>{
 const u=buildCharacterRig(true).userData,g=u.headSkin.geometry,base=g.attributes.position;
 const warm=g.morphAttributes.position[u.headSkin.morphTargetDictionary.warm];
 const concern=g.morphAttributes.position[u.headSkin.morphTargetDictionary.concern];
 let warmDepth=0,concernDepth=0,chosen=0;
 for(let i=0;i<base.count;i++){
  const x=base.getX(i),y=base.getY(i),z=base.getZ(i);
  if(z<.17||Math.abs(x)<.085||Math.abs(x)>.12||y+.02<-.115||y+.02>-.075)continue;
  // Remove the pre-existing broad cheek expression, so this measures the
  // additional local crease deformation, not ordinary smiling or concern.
  const front=Math.max(0,Math.min(1,(z-.075)/.115))**2;
  const b=(cx,cy,rx,ry)=>Math.exp(-(((Math.abs(x)-cx)/rx)**2+((y-cy)/ry)**2))*front;
  const cheek=b(.155,-.025,.082,.104),brow=b(.100,.135,.085,.063);
  warmDepth=Math.min(warmDepth,warm.getZ(i)-z-.012*cheek);
  concernDepth=Math.min(concernDepth,concern.getZ(i)-z-(-.007*cheek+.005*brow));
  chosen++;
 }
 t.diagnostic(JSON.stringify({chosen,warmDepth,concernDepth}));
 assert.ok(chosen>=8);
 assert.ok(warmDepth<-.002&&warmDepth>-.0041);
 assert.ok(concernDepth<-.001&&concernDepth>-.0021);
});
