import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const basePath='../baseline/axiom0-casino/floor/', candPath='../candidate/axiom0-casino/floor/';
const load = async path => ({T:await import(path+'three.module.js'),W:await import(path+'wicked-kit.js'),N:await import(path+'wicked.js')});
const b=await load(basePath), c=await load(candPath);
function scene(v,s,low=false) {
  const floor=s.solids.find(q=>q.ground), g=new v.T.Group();
  const z={g,world:s.world,stage:s,wide:floor.x1-floor.x0,deep:floor.z1-floor.z0,mid:(floor.z1+floor.z0)/2,low,many:v.W.WickedZone.prototype.many};
  v.W.WickedZone.prototype.arches.call(z,9,0x3a2a20); g.updateMatrixWorld(true);
  return {g,z};
}
const instances=m=>Array.from({length:m.count},(_,i)=>{const mat=new b.T.Matrix4();m.getMatrixAt(i,mat);return mat.toArray()});
const stages=b.N.NIGHTS.slice(0,9).flatMap(n=>n.stages.filter(s=>s.world==='church'&&s.form==='A').map(s=>[n.id,s]));
function pts(T,attr,mat,start=0,end=attr.count) {const out=[];for(let j=start;j<end;j++)out.push(new T.Vector3().fromBufferAttribute(attr,j).applyMatrix4(mat));return out;}
const box=points=>new b.T.Box3().setFromPoints(points);
const EPS=1e-5;
test('source changes restricted to exact church aisle arch method; all 9-series authored stages equal',()=>{
 const old=fs.readFileSync(new URL(basePath+'wicked-kit.js',import.meta.url),'utf8'), next=fs.readFileSync(new URL(candPath+'wicked-kit.js',import.meta.url),'utf8');
 const snip=s=>s.replace(/  arches\(h, color\) \{[\s\S]*?\n  altar\(/,'  ARCHES\n  altar(');
 assert.equal(snip(old),snip(next));
 assert.equal(JSON.stringify(b.N.NIGHTS),JSON.stringify(c.N.NIGHTS));
 assert.equal(stages.length,6);
});
let endpoints=0, detached=0, support=0,minGap=Infinity,maxGap=0,triAdded=0,first={};
test('actual Three endpoint rings and wall-corbel contact, preserved arch positions, both tiers',()=>{
 for(const [id,s] of stages)for(const low of [false,true]){
  const A=scene(b,s,low),B=scene(c,s,low);
  assert.equal(A.g.children.length,1);assert.equal(B.g.children.length,2);
  const [arch,bracket]=B.g.children,orig=A.g.children[0];
  assert.deepEqual(instances(orig),instances(arch));assert.deepEqual(orig.geometry.attributes.position.array,arch.geometry.attributes.position.array);
  assert.equal(bracket.count,arch.count*2);assert.equal(bracket.geometry.attributes.position.count,72);assert.equal(bracket.material,arch.material);
  assert.equal(bracket.material.roughness,0.85);assert.equal(bracket.material.metalness,0.03);
  const total=bracket.count*24;triAdded+=total;
  if(id===1)first[low?'touch':'desktop']={arches:arch.count,corbels:bracket.count,archTriangles:arch.geometry.index.count/3*arch.count,addedTriangles:total};
  for(let i=0;i<arch.count;i++){
   const mat=new b.T.Matrix4();arch.getMatrixAt(i,mat);const a=arch.geometry.attributes.position;
   for(let side=0;side<2;side++){
    const sign=side?1:-1,wallX=sign*A.z.wide/2, ring=pts(b.T,a,mat,side?a.count-8:0,side?a.count:8), ext=box(ring);
    const gap=side?wallX-ext.max.x:ext.min.x-wallX;assert.ok(gap>0.13);
    endpoints++;detached++;minGap=Math.min(gap,minGap);maxGap=Math.max(gap,maxGap);
    const bm=new b.T.Matrix4();bracket.getMatrixAt(i*2+side,bm);const pa=bracket.geometry.attributes.position, lower=box(pts(b.T,pa,bm,0,36)),upper=box(pts(b.T,pa,bm,36,72));
    assert.ok(lower.intersectsBox(upper));assert.ok(side?upper.max.x>=wallX+0.119:upper.min.x<=wallX-0.119);
    assert.ok(side?lower.max.x>=wallX+0.119:lower.min.x<=wallX-0.119);
    assert.ok(lower.min.y>3.5);assert.ok(upper.min.x<=ext.min.x+EPS&&upper.max.x>=ext.max.x-EPS);
    assert.ok(upper.min.z<=ext.min.z+EPS&&upper.max.z>=ext.max.z-EPS);
    assert.ok(ring.every(p=>p.y<=upper.max.y+EPS&&p.y>=upper.min.y-EPS));
    support++;
   }
  }
 }
 console.log(JSON.stringify({endpoints,detached,support,minGap,maxGap,triAdded,first}));
});
test('non-aisle church and other worlds unchanged',()=>{
 for(const s of b.N.NIGHTS.flatMap(n=>n.stages).filter(s=>s.solids.some(q=>q.ground)&&!(s.world==='church'&&s.form==='A'))){
  const A=scene(b,s), B=scene(c,s);
  assert.equal(A.g.children.length,B.g.children.length);
  if(A.g.children.length)assert.deepEqual(instances(A.g.children[0]),instances(B.g.children[0]));
 }
});
