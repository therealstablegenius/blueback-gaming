import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};
  return next(specifier,context);
 }});
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:2,z:-3,heading:.4,hp:100});
const surface=(x,y)=>{
 const ell=(rx,ry,rz,cy,cz)=>{
  const cross=1-(x/rx)**2-((y-cy)/ry)**2;
  return cross>=0?cz+rz*Math.sqrt(cross):0;
 };
 return Math.max(ell(.39,.51,.245,.39,0),ell(.338,.35,.19,.39,.075));
};
const names=['suit-shirt','suit-collar-band','suit-lapel--1','suit-collar-point--1','suit-lapel-1','suit-collar-point-1','suit-tie-blade','suit-tie-knot'];
test('original Don suit front is curved, indexed, material-lit and attached to the chest rather than a floating box assembly',t=>{
 const rig=buildCharacterRig(true),u=rig.userData;
 const parts=names.map(name=>rig.getObjectByName(name));
 assert.ok(parts.every(Boolean),'all tailored parts must exist');
 const attached=parts.filter(o=>o.name!=='suit-collar-band'&&!o.name.includes('collar-point'));
 let maxLift=0,minLift=Infinity,minTriangleLift=Infinity,vertices=0;
 for(const part of parts){
  const {position,normal}=part.geometry.attributes;
  assert.equal(part.parent,u.chest);assert.ok(part.material.isMeshStandardMaterial);
  assert.ok(part.geometry.index&&position.count>=36&&normal.count===position.count);
  assert.ok([...normal.array,...position.array].every(Number.isFinite));
  vertices+=position.count;
  if(!attached.includes(part))continue;
  for(let i=0;i<position.count;i++){
   const lift=position.getZ(i)-surface(position.getX(i),position.getY(i));
   maxLift=Math.max(maxLift,lift);minLift=Math.min(minLift,lift);
  }
  // Vertices alone can hide a panel that cuts through the convex chest
  // between rows. Sample the actual tessellated triangles as well.
  const ids=part.geometry.index;
  for(let i=0;i<ids.count;i+=3){
   const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,ids.getX(i+j)));
   for(let j=0;j<=5;j++)for(let k=0;k<=5-j;k++){
    const v=a.clone().multiplyScalar(j/5).addScaledVector(b,k/5).addScaledVector(c,(5-j-k)/5);
    minTriangleLift=Math.min(minTriangleLift,v.z-surface(v.x,v.y));
   }
  }
 }
 assert.ok(minLift>=.0069&&maxLift<=.036,JSON.stringify({minLift,maxLift}));
 assert.ok(minTriangleLift>.001, 'sampled triangle clearance: '+minTriangleLift);
 assert.ok(vertices<850,'bounded original geometry budget');
 const band=parts[1];
 assert.ok(band.geometry.parameters.openEnded&&band.geometry.parameters.thetaLength<2*Math.PI,'collar has a real throat opening');
 // The shirt band must sit outside the tapered skin neck, not disappear
 // inside it. Collar points likewise overlap the visible neck cleanly.
 const bp=band.geometry.attributes.position;
 let minBandClearance=Infinity;
 const neckRadius=y=>.132-.027*Math.max(0,Math.min(1,(y-.845)/.15));
 for(let i=0;i<bp.count;i++){
  const y=bp.getY(i)+band.position.y;
  minBandClearance=Math.min(minBandClearance,Math.hypot(bp.getX(i),bp.getZ(i))-neckRadius(y));
 }
 assert.ok(minBandClearance>.005,'band remains outside the skin neck: '+minBandClearance);
 for(const part of parts.filter(o=>o.name.includes('collar-point'))){
  const p=part.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>=.845){
   const r=neckRadius(p.getY(i));
   const skinFront=Math.sqrt(Math.max(0,r*r-p.getX(i)**2));
   assert.ok(p.getZ(i)>skinFront+.01);
  }
 }
 for(const name of ['suit-lapel--1','suit-lapel-1']){
  const pos=rig.getObjectByName(name).geometry.attributes.position,topWidth=pos.getX(8)-pos.getX(0),tipWidth=pos.getX(pos.count-1)-pos.getX(pos.count-9);
  assert.ok(topWidth>.04&&tipWidth<.01,'lapel tapers toward the button line');
 }
 t.diagnostic(JSON.stringify({parts:parts.length,vertices,minLift,maxLift,minTriangleLift,minBandClearance,bandOpeningRadians:2*Math.PI-band.geometry.parameters.thetaLength}));
});
test('tailored fabric follows chest in motion and is present only on the designated fictional Don rig',()=>{
 for(const role of ['ally','don']){
  const donor=buildCharacterRig(true),partner=buildCharacterRig(false),civilian=buildCharacterRig(false,true);
  const player=role==='don'?donor:partner,ally=role==='ally'?donor:partner;
  updateCharacterRig(player,actor,.02,true);updateCharacterRig(ally,{...actor,x:5},.02,true);
  assert.ok(names.every(name=>!!donor.getObjectByName(name)&&!partner.getObjectByName(name)&&!civilian.getObjectByName(name)));
  const chest=donor.userData.chest,shirt=donor.getObjectByName('suit-shirt');
  for(let i=1;i<=60;i++){
   updateCharacterRig(player,{...actor,x:actor.x+.14*i},.02);
   updateCharacterRig(ally,{...actor,x:5+.14*i,hp:i>30?20:100},.02,false,null,'checkin',true);
   donor.updateMatrixWorld(true);
   const local=new T.Vector3().fromBufferAttribute(shirt.geometry.attributes.position,20);
   assert.ok(shirt.localToWorld(local.clone()).distanceTo(chest.localToWorld(local.clone()))<1e-7);
   assert.deepEqual(donor.position.toArray(),[role==='don'?actor.x+.14*i:5+.14*i,0,actor.z]);
  }
  assert.equal(rigSnapshot(donor).garmentMeshes,4);assert.equal(rigSnapshot(partner).garmentMeshes,4);
  assert.equal(rigSnapshot(civilian).garmentMeshes,0);
 }
});
