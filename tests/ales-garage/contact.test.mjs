import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
globalThis.location = {search:''};
globalThis.matchMedia=()=>({matches:process.env.BB_TIER==='low'});
// Only the unchanged painted sigil requires a canvas; geometry uses real Three.
const context = new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
const floor=resolve(process.env.BB_FLOOR??'axiom0-casino/floor');
const {THREE,LOW}=await import(pathToFileURL(resolve(floor,'walk-kit.js')));
const {garage}=await import(pathToFileURL(resolve(floor,'ales-models.js')));
const g=garage();g.updateMatrixWorld(true);
const b=o=>new THREE.Box3().setFromObject(o,true);
const close=(a,b,e=2e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const boxes=g.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry.type==='BoxGeometry'&&o.position.x<-13&&o.geometry.parameters.width<1&&o.geometry.parameters.height<1&&o.geometry.parameters.depth<1);
const decks=g.getObjectByName('garage-rack-decks'), posts=g.getObjectByName('garage-rack-posts');
function instances(mesh){
  if(!mesh)return [];
  mesh.geometry.computeBoundingBox();
  return Array.from({length:mesh.count},(_,i)=>{
    const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);m.premultiply(mesh.matrixWorld);
    return mesh.geometry.boundingBox.clone().applyMatrix4(m);
  });
}
const ds=instances(decks), ps=instances(posts);
const contained=(outer,inner,eps=2e-6)=>inner.min.x>=outer.min.x-eps&&inner.max.x<=outer.max.x+eps&&inner.min.z>=outer.min.z-eps&&inner.max.z<=outer.max.z+eps;
const overlap=(x,y)=>['x','y','z'].every(a=>Math.min(x.max[a],y.max[a])-Math.max(x.min[a],y.min[a])>2e-6);
const floorY=b(g.children[0]).max.y;
const bb=boxes.map(b);
let supported=0,maxUnsupported=0,intersections=0,minCorridor=Infinity,minWall=Infinity;
for(const [i,v] of bb.entries()){
  const candidates=[floorY,...ds.filter(d=>contained(d,v)).map(d=>d.max.y)].filter(h=>h<=v.min.y+2e-6);
  const d=candidates.length?Math.abs(v.min.y-Math.max(...candidates)):Math.abs(v.min.y-floorY);
  if(d<2e-6) supported++;else maxUnsupported=Math.max(maxUnsupported,d);
  for(let j=0;j<i;j++)if(overlap(v,bb[j]))intersections++;
  minCorridor=Math.min(minCorridor,-14-v.max.x);
  minWall=Math.min(minWall,v.min.x+14.85);
}
let draws=0,triangles=0;
g.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});
console.log(JSON.stringify({revision:THREE.REVISION,tier:LOW?'low':'desktop',boxes:boxes.length,supported,maxUnsupportedMetres:maxUnsupported,intersections,boxCorridorClearanceMetres:minCorridor,boxWallClearanceMetres:minWall,decks:ds.length,posts:ps.length,meshDrawBudget:draws,triangles}));
test('unchanged title storage inventory and original scene envelope/light',()=>{
  assert.equal(boxes.length,14);close(floorY,.02);
  for(let i=0;i<14;i++){
    const dims=Object.values(boxes[i].geometry.parameters).slice(0,3).sort((a,b)=>a-b);
    const expected=[.5+(i%3)*.2,.3+(i%4)*.16,.45].sort((a,b)=>a-b);
    dims.forEach((d,j)=>close(d,expected[j]));close(boxes[i].position.z,-12+(i%5)*1.3);
  }
  const light=g.children.filter(o=>o.isPointLight);assert.equal(light.length,1);
  assert.equal(light[0].intensity,60);assert.deepEqual(light[0].position.toArray(),[0,5.2,-5]);
  assert.equal(light[0].distance,34);assert.equal(light[0].decay,1.4);
  const room=b(g);close(room.min.x,-15.2);close(room.max.x,15.2);close(room.max.y,6.25);
});
test('all 14 storage items have contact, no intersections, and stay outside existing walk boundary',()=>{
  assert.equal(supported,14);assert.equal(intersections,0);
  assert.ok(minCorridor>=.12);assert.ok(minWall>=.1);
  assert.equal(ds.length,3);assert.equal(ps.length,12);
  for(const v of bb){
    const d=ds.find(d=>Math.abs(d.max.y-v.min.y)<2e-6&&contained(d,v));
    assert.ok(d,'full footprint on supporting deck');
    assert.ok(ps.every(p=>!overlap(p,v)),'no post intersects cargo');
    assert.ok(ds.every(p=>!overlap(p,v)),'no shelf intersects cargo');
  }
});
test('rack is grounded and joined, shared instance budgets across tiers',()=>{
  assert.equal(ds.length,3);assert.equal(ps.length,12);
  for(const p of ps){
    close(p.min.y,.02);close(p.max.y,2.02);
    for(const d of ds)assert.ok(overlap(p,d),'post engages shelf');
    assert.ok(p.max.x < -14);assert.ok(p.min.x > -14.85);
  }
  for(const d of ds){assert.ok(d.max.x<-14);assert.ok(d.min.x>-14.85);assert.ok(d.min.z>-15);assert.ok(d.max.z<7);}
  close(decks.material.roughness,.85);close(posts.material.roughness,.54);close(posts.material.metalness,.55);
  assert.equal(draws,29);assert.equal(triangles,484);
});
