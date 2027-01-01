import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built)registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:import.meta.resolve('three'),shortCircuit:true};return next(specifier,context)}});
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const R=await import('../public/the-don/character-rig.js');
const actor={x:0,z:0,heading:0,hp:100};
const shoe=l=>l.ankle.children.find(o=>o.isMesh);
function baselineStats(l){
  let mesh=shoe(l),g=mesh.geometry,attr=g.attributes.position;
  const v=i=>new T.Vector3().fromBufferAttribute(attr,i).multiply(mesh.scale).add(mesh.position);
  let bounds=new T.Box3().setFromPoints(Array.from({length:attr.count},(_,i)=>v(i)));
  let area=0;const edges=new Map();let volume=0,minimumArea=Infinity;
  for(let i=0;i<g.index.count;i+=3){
    const ids=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)],p=ids.map(v);
    const tri=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).length()/2;
    if(p.every(v=>Math.abs(v.y-bounds.min.y)<1e-6))area+=tri;
    minimumArea=Math.min(minimumArea,tri);
    volume+=p[0].dot(p[1].clone().cross(p[2]))/6;
    for(let j=0;j<3;j++){const key=[ids[j],ids[(j+1)%3]].sort((a,b)=>a-b).join(':');edges.set(key,(edges.get(key)||0)+1)}
  }
  return {name:mesh.name,vertices:attr.count,triangles:g.index.count/3,bounds:[bounds.min.toArray(),bounds.max.toArray()],
    length:bounds.max.z-bounds.min.z,width:bounds.max.x-bounds.min.x,soleArea:area,volume,minimumArea,
    openEdges:[...edges.values()].filter(n=>n!==2).length,supportPoints:(l.shoeSupport?.length??0)/2};
}
test('Don footwear provides a planar outsole, shorter original dress shoe, closed geometry and PBR surface',()=>{
  const r=R.buildCharacterRig(true),stats=r.userData.legs.map(baselineStats);
  console.log(JSON.stringify({footwear:stats}));
  for(const [i,l] of r.userData.legs.entries()){
    const m=shoe(l),g=m.geometry,s=stats[i];
    assert.ok(s.soleArea>.045,'a continuous flat sole, not an ellipsoid point');
    assert.ok(s.length>.33&&s.length<.39,'smaller arena-unit proportional length');
    assert.ok(s.openEdges===0&&s.volume>0&&s.minimumArea>1e-7,'welded outward surface');
    assert.ok(s.supportPoints>=4&&s.supportPoints<=20,'small convex support profile');
    assert.ok(m.material.isMeshStandardMaterial&&m.material.vertexColors);
    assert.ok(g.attributes.normal.array.every(Number.isFinite)&&g.attributes.color.array.every(Number.isFinite));
    assert.ok(s.bounds[0][1]<-.1399&&s.bounds[1][1]>.025,'ground datum and cuff root');
    assert.equal(l.ankle.children.filter(o=>o.isMesh).length,1);
  }
  const [a,b]=r.userData.legs.map(l=>shoe(l).geometry.attributes.position);
  for(let i=0;i<a.count;i++){
    // Both left/right have identical support dimensions and mirrored medial offset.
    assert.ok(Math.abs(a.getY(i)-b.getY(i))<1e-7&&Math.abs(a.getZ(i)-b.getZ(i))<1e-7);
  }
  for(const [don,civilian] of [[false,false],[false,true]]){
    const other=R.buildCharacterRig(don,civilian);
    for(const l of other.userData.legs){assert.notEqual(shoe(l).name,'don-shoe-left');assert.notEqual(shoe(l).name,'don-shoe-right');assert.ok(shoe(l).name.startsWith(civilian?'civilian-shoe-':'coalition-boot-'));assert.ok(l.shoeSupport);}
  }
});
test('actual vertex support matches the compact convex YZ profile at 481 ankle angles',()=>{
  const r=R.buildCharacterRig(true),l=r.userData.legs[0],m=shoe(l),a=m.geometry.attributes.position;
  const h=l.shoeSupport;assert.ok(h);
  let maxError=0;
  for(let k=0;k<=480;k++){
    const ang=-2.4+k*.01,c=Math.cos(ang),s=Math.sin(ang);let low=Infinity,fast=Infinity;
    for(let i=0;i<a.count;i++)low=Math.min(low,a.getY(i)*c-a.getZ(i)*s);
    for(let i=0;i<h.length;i+=2)fast=Math.min(fast,h[i]*c-h[i+1]*s);
    maxError=Math.max(maxError,Math.abs(low-fast));
  }
  console.log(JSON.stringify({projectionAngles:481,maxError,supportPoints:h.length/2}));
  assert.ok(maxError<1e-7);
});
test('stance, gait, stop and supported recovery preserve ground contact from actual shoe vertices',()=>{
  const results=[];
  for(const dt of [1/60,.04,.08]){
    const r=R.buildCharacterRig(true),p={...actor};R.updateCharacterRig(r,p,0,true,null,null,true);
    let min=Infinity,maxLowest=-Infinity,maxSwing=0,frames=0,maxStep=0,maxRecoveryStep=0,prev=r.userData.body.position.y,stanceContact=0;
    function frame(stage){
      r.updateMatrixWorld(true);
      const lowest=r.userData.legs.map(l=>new T.Box3().setFromObject(l.ankle,true).min.y);
      const y=r.userData.body.position.y;if(stage==='recover'||stage==='restore')maxRecoveryStep=Math.max(maxRecoveryStep,Math.abs(y-prev));else maxStep=Math.max(maxStep,Math.abs(y-prev));prev=y;
      min=Math.min(min,...lowest);if(stage==='walk'){maxLowest=Math.max(maxLowest,Math.min(...lowest));maxSwing=Math.max(maxSwing,Math.abs(lowest[0]-lowest[1]));}
      if(stage==='stance')stanceContact=Math.max(stanceContact,Math.min(...lowest));
      frames++;assert.deepEqual(r.position.toArray(),[p.x,0,p.z]);
    }
    for(let i=0;i<Math.ceil(1/dt);i++){R.updateCharacterRig(r,p,dt,false,null,null,true);frame('stance')}
    for(let i=0;i<Math.ceil(5/dt);i++){p.x+=dt*8;p.heading=1.2;R.updateCharacterRig(r,p,dt,false,null,null,true);frame(i*dt>.5?'walk':'start')}
    for(let i=0;i<Math.ceil(2/dt);i++){R.updateCharacterRig(r,p,dt,false,null,null,true);frame('stop')}
    p.hp=0;for(let i=0;i<Math.ceil(2/dt);i++){R.updateCharacterRig(r,p,dt,false,null,null,true);frame('recover')}
    p.hp=40;for(let i=0;i<Math.ceil(2/dt);i++){R.updateCharacterRig(r,p,dt,false,null,null,true);frame('restore')}
    results.push({dt,frames,minimumY:min,maxGroundedWalkY:maxLowest,maxSwing,stanceContact,maxBodyStep:maxStep,maxRecoveryStep});
    assert.ok(min>=-.002,'no floor penetration');
    assert.ok(maxLowest<=.018&&maxSwing>.012,'one supporting foot and alternating swing through walk');
    assert.ok(stanceContact<=.025&&maxStep<=.12);
    assert.equal(R.rigSnapshot(r).recoveryBlend,0);
  }
  console.log(JSON.stringify({contact:results}));
});
