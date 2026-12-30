import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [parent,candidate] = process.argv.slice(2);
assert.ok(parent && candidate, 'pass two prepared floor folders, parent then candidate');
const src = d => readFileSync(resolve(d, 'court-3d.js'), 'utf8');
const coreText = d => readFileSync(resolve(d, 'court-3d-core.js'), 'utf8');
const load = (d,f) => import(pathToFileURL(resolve(d,f)).href);
assert.equal(coreText(parent),coreText(candidate),'flight/rules core byte-identical');
const {COURT:C,Ball,rimZ,boardZ,points,touch,SWEET}=await load(parent,'court-3d-core.js');
const THREE=await load(parent,'three.module.js');
assert.equal(THREE.REVISION,'170');
const measure = d => {
  const code=src(d), helpers=code.slice(code.indexOf('const M ='),code.indexOf('// Late afternoon'));
  const basket=code.slice(code.indexOf('const nets = {};'),code.indexOf('basket(-1); basket(1);'));
  assert.ok(helpers.length && basket.includes('function drawNet'));
  const scene=new THREE.Scene();
  new Function('THREE','scene','C','rimZ','boardZ',helpers+'\n'+basket+'\nbasket(-1); basket(1);')(THREE,scene,C,rimZ,boardZ);
  scene.updateMatrixWorld(true);
  const bounds=m=>new THREE.Box3().setFromObject(m,true);
  const round=x=>Math.round(x*1e6)/1e6;
  return scene.children.map((g,i)=>{
    const s=i===0?-1:1, [post,pad,lower,upper,glass]=g.children;
    const postB=bounds(post), z=post.position.z;
    const attachments=[lower,upper].map(arm=>{
      // Actual section of the rotated arm at the post axis. Transform two
      // candidate face intersections and verify they lie inside the box.
      const h=arm.geometry.parameters.height/2, dep=arm.geometry.parameters.depth/2;
      const x=arm.rotation.x, dy=z-arm.position.z;
      const ys=[-h,h].map(y=>{
        const q=(dy-Math.sin(x)*y)/Math.cos(x);
        assert.ok(Math.abs(q)<=dep+1e-8,'post axis intersects arm depth');
        return arm.localToWorld(new THREE.Vector3(0,y,q)).y;
      }).sort((a,b)=>a-b);
      const overlap=Math.max(0,Math.min(postB.max.y,ys[1])-Math.max(postB.min.y,ys[0]));
      return {section:ys.map(round),gap:round(Math.max(0,ys[0]-postB.max.y)),overlap:round(overlap)};
    });
    const meshes=g.children.filter(o=>o.isMesh);
    const count=m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    return {side:s,postBase:round(postB.min.y),postTop:round(postB.max.y),
      postRadiusTop:post.geometry.parameters.radiusTop,postRadiusBottom:post.geometry.parameters.radiusBottom,
      padBounds:bounds(pad).min.toArray().concat(bounds(pad).max.toArray()).map(round),
      attachments,meshCount:meshes.length,triangles:meshes.reduce((n,m)=>n+count(m),0),
      unchangedProps:g.children.slice(1).map(m=>({position:m.position.toArray(),rotation:m.rotation.toArray(),type:m.geometry.type,parameters:m.geometry.parameters,material:m.material.type})),
      ringAndGlass:{glass:bounds(glass).min.toArray().concat(bounds(glass).max.toArray()).map(round)}};
  });
};
const before=measure(parent),after=measure(candidate);
for(let i=0;i<2;i++){
  const a=before[i],b=after[i];
  assert.ok(a.attachments[1].gap>0.1,'baseline detached upper arm');
  assert.ok(b.attachments[1].gap<1e-6 && b.attachments[1].overlap>0.11,'candidate upper arm fully seated along post axis');
  assert.equal(b.attachments[0].gap,0); assert.equal(a.attachments[0].overlap,b.attachments[0].overlap);
  assert.equal(a.postBase,0); assert.equal(b.postBase,0); assert.equal(a.postRadiusTop,b.postRadiusTop); assert.equal(a.postRadiusBottom,b.postRadiusBottom);
  assert.equal(a.meshCount,b.meshCount); assert.equal(a.triangles,b.triangles);
  assert.deepEqual(a.unchangedProps,b.unchangedProps); assert.deepEqual(a.ringAndGlass,b.ringAndGlass);
}
// Reproduce the existing native basketball grid and poor-release controls.
let perfect=0,poor=0,seed=7;
const run=(x,z,q,rand)=>{const b=new Ball(rand).stand(x,z);b.shoot(q);let made=false;for(let i=0;i<900&&b.live;i++){if(b.step(1/60).includes('score'))made=true;assert.ok(Number.isFinite(b.p.x+b.p.y+b.p.z)&&b.p.y>=C.BALL-1e-6)}assert.equal(b.live,false);return made};
for(let x=-7;x<=7;x++)for(let z=-14;z<=14;z++){assert.ok(run(x,z,1),`perfect release ${x},${z}`);perfect++}
for(let i=0;i<200;i++)poor+=run(i%13-6,6+i%5,0,()=>((seed=seed*16807%2147483647)/2147483647));
assert.ok(poor<80);assert.equal(points(0,-8.6,-1),2);assert.equal(points(6.7,-13,-1),3);assert.equal(points(5,-13,-1),2);assert.equal(points(0,-5.6,-1),3);assert.ok(touch(.9*SWEET)>.99);
const compact=arr=>arr.map(({unchangedProps,...m})=>m);
console.log(JSON.stringify({three:THREE.REVISION,before:compact(before),after:compact(after),perfectReleases:perfect,poorReleases:200,poorMade:poor,coreUnchanged:true,allChecks:'pass'},null,2));
