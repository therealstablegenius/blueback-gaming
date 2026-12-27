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
const earParts=rig=>rig.userData.head.children.filter(o=>o.isMesh&&(o.name.startsWith('don-ear-')||Math.abs(o.position.x)>.25&&Math.abs(o.position.y+.004)<.001));
const triangles=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
const actor={x:4,z:-6,heading:.22,hp:100};
function signedVolume(ear){
 const g=ear.geometry,p=g.attributes.position,idx=g.index.array;
 const a=new T.Vector3(),b=a.clone(),c=a.clone();let volume=0,minArea=Infinity;
 for(let i=0;i<idx.length;i+=3){
  a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);
  volume+=a.dot(new T.Vector3().crossVectors(b,c))/6;
  minArea=Math.min(minArea,new T.Triangle(a,b,c).getArea());
 }
 return {volume,minArea};
}
test('Don ears are two closed, mirrored, outward-wound original skin surfaces; no shell gaps or separate dark inserts',t=>{
 const rig=buildCharacterRig(true),ears=earParts(rig);
 assert.equal(ears.length,2,'replace four separate ear shells with two continuous surfaces');
 for(const ear of ears){
  assert.match(ear.name,/^don-ear-/);
  assert.equal(ear.material,rig.userData.headSkin.material);
  assert.ok(ear.material.isMeshStandardMaterial);
  const g=ear.geometry,p=g.attributes.position,edges=new Map();
  assert.equal(p.count,322);
  assert.equal(triangles(ear),640);
  assert.ok(Array.from(g.attributes.normal.array).every(Number.isFinite));
  for(let i=0;i<g.index.count;i+=3)for(let k=0;k<3;k++){
   const a=g.index.array[i+k],b=g.index.array[i+(k+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');
   const edge=edges.get(key)||{count:0,direction:0};
   edge.count++;edge.direction+=a<b?1:-1;edges.set(key,edge);
  }
  assert.ok([...edges.values()].every(e=>e.count===2&&e.direction===0),'closed oriented manifold');
  const v=signedVolume(ear);assert.ok(v.volume>.0002&&v.minArea>1e-8,'positive volume, no degenerate triangles');
  t.diagnostic(JSON.stringify({name:ear.name,triangles:triangles(ear),vertices:p.count,edges:edges.size,...v,bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]}));
 }
 const a=ears[0].geometry.attributes.position,b=ears[1].geometry.attributes.position;
 for(let i=0;i<a.count;i++)assert.ok(Math.abs(a.getX(i)+b.getX(i))<1e-7&&a.getY(i)===b.getY(i)&&a.getZ(i)===b.getZ(i));
});
test('cartilage ridges and bowl are measurable geometry with medial attachment and outer projection, across existing face poses',t=>{
 const rig=buildCharacterRig(true),u=rig.userData,ears=earParts(rig);
 assert.equal(ears.length,2);
 const metrics=[];
 for(const e of ears){
  const p=e.geometry.attributes.position,side=Math.sign(p.getX(0));
  const z=i=>p.getZ(i);
  const at=(ring,angle=0)=>1+(ring-1)*32+angle;
  // Remove the gentle lateral sweep before comparing front depth.
  const depth=i=>.573576*(side*p.getX(i)-.280)+.819152*(z(i)+.018);
  assert.ok(depth(at(5))-depth(0)>.032,'helix above bowl');
  assert.ok(depth(at(3))-depth(at(4))>.010,'internal ridge above surrounding trough');
  assert.ok(depth(at(3,18))-depth(at(3,0))>.005,'modeled anterior tragus relief');
  let buried=0,exposed=0;
  for(const context of [null,'humor','wounded','opening','checkin']){
   updateCharacterRig(rig,actor,0,true,null,context,true);rig.updateMatrixWorld(true);
   // Ray sideward into actual morphed head skin. Medial rim must be under
   // the outer skin; lateral rim must project beyond it in this same pose.
   const sample=(angle,ring=7)=>{
    const i=at(ring,angle),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const ray=new T.Raycaster(u.head.localToWorld(new T.Vector3(side*.7,y,z)),new T.Vector3(-side,0,0).transformDirection(u.head.matrixWorld));
    const hit=ray.intersectObject(u.headSkin,false)[0];
    assert.ok(hit,'sample has a head surface to attach to');
    const skinX=u.head.worldToLocal(hit.point.clone()).x;
    return side*(x-skinX);
   };
   const inner=sample(16),outer=sample(0),ridge=sample(0,5);
   assert.ok(inner<-.02&&outer>.018&&ridge>.035,JSON.stringify({inner,outer,ridge,context,side}));
   buried=Math.min(buried,inner);exposed=Math.max(exposed,ridge);
   assert.deepEqual(rig.position.toArray(),[actor.x,0,actor.z]);
  }
  metrics.push({side,helixAboveBowl:depth(at(5))-depth(0),internalRidge:depth(at(3))-depth(at(4)),buried,exposed});
 }
 for(const other of [buildCharacterRig(false),buildCharacterRig(false,true)])assert.equal(earParts(other).length,4,'partner and civilians keep their original silhouettes');
 t.diagnostic(JSON.stringify(metrics));
});
