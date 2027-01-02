import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
const F='axiom0-casino/floor/',src=readFileSync(F+'crossroads.js','utf8');
const mods=await import(new URL('../../axiom0-casino/floor/crossroads-console.js',import.meta.url));
const {buildStudioReel,REEL_DIMENSIONS:d}=mods;
const tol=1e-6;
const near=(a,b)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const bounds=o=>{o.updateMatrixWorld(true);return new THREE.Box3().setFromObject(o)};
const old='const reel = box(0.5, 0.35, 0.3, std(0x2a2a2a, 0.5, 0.3), -3.6, 1.0, -2.6, g0);';
const updated="const { reel, support } = buildStudioReel(THREE, consoleTier(LOW, new URLSearchParams(location.search).get('quality'))); g0.add(support, reel);";
const gitBlob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
test('actual parent source has an unsupported box; only selected studio hunk is changed',()=>{
  const base=src.replace(updated,old).replace('import { buildStudioConsole, buildStudioReel, consoleTier }','import { buildStudioConsole, consoleTier }');
  assert.equal(gitBlob(base),'e66243d94e189e9ff32a3da234fc3705bc14c1dd');
  const original=new THREE.Mesh(new THREE.BoxGeometry(.5,.35,.3));original.position.set(-3.6,1,-2.6);
  near(bounds(original).min.y,.825); // 825 mm above the floor, no support under original box
  assert.ok(src.includes(updated),'candidate must replace floating box with supported reel');
  assert.match(src,/S\.userData\.reel\.visible = false/);
  assert.match(src,/studioSet\(true\)/);
  assert.match(src,/g0\.userData = \{ leds, hp, clock, phone, reel, door, malcolm, imani, lamp \}/);
});
for(const [tier,triangles] of Object.entries({mobile:540,medium:796,high:1180})){
  test(tier+' exact Three metric scale, contact, PBR and geometry budget',()=>{
    assert.equal(typeof buildStudioReel,'function');
    const {reel,support}=buildStudioReel(THREE,tier);
    const rb=bounds(reel),sb=bounds(support);
    near(rb.max.x-rb.min.x,.1778);near(rb.max.y-rb.min.y,.1778);
    near(reel.position.y,1);near(reel.position.x,-3.6);near(reel.position.z,-2.6);
    near(sb.max.x-sb.min.x,.5);near(sb.max.z-sb.min.z,.3);near(sb.min.y,0);
    const deck=support.getObjectByName('Reel stand deck'),legs=support.getObjectByName('Stand legs'),rails=support.getObjectByName('Reel guide rails');
    const db=bounds(deck),lb=bounds(legs),gb=bounds(rails);
    near(rb.min.y,db.max.y);near(lb.max.y,db.min.y);near(lb.min.y,0);near(gb.min.y,db.max.y);
    assert.equal(legs.count,4);assert.equal(rails.count,2);
    const mat=new THREE.Matrix4(),p=new THREE.Vector3();
    for(let i=0;i<rails.count;i++){
      rails.getMatrixAt(i,mat);p.setFromMatrixPosition(mat);
      near(Math.abs(p.z)-.005,(d.tapeWidth/2+d.flange)+.0004);
    }
    const spokes=bounds(reel.getObjectByName('Flange spokes'));
    near(rb.max.z-spokes.max.z,.0002); // recessed to avoid coplanar flange faces
    const tape=bounds(reel.getObjectByName('Wound magnetic tape'));
    near(tape.max.z-tape.min.z,.00635);
    const ray=new THREE.Raycaster(new THREE.Vector3(d.x,d.centerY,d.z+.3),new THREE.Vector3(0,0,-1));
    assert.equal(ray.intersectObject(reel,true).length,0,'central hole is real geometry');
    ray.ray.origin.x=d.x+.085;
    assert.ok(ray.intersectObject(reel,true).length>0,'outer flange has visible solid geometry');
    let count=0,draws=0;
    for(const group of [reel,support])group.traverse(o=>{
      if(!o.isMesh)return;draws++;
      assert.ok(o.material.isMeshStandardMaterial);
      assert.ok(o.material.roughness>=.3&&o.material.roughness<=1);
      assert.ok(o.material.metalness>=0&&o.material.metalness<=1);
      assert.equal(o.material.map,null);
      count+=o.geometry.index.count/3*(o.isInstancedMesh?o.count:1);
      for(const a of o.geometry.attributes.position.array)assert.ok(Number.isFinite(a));
    });
    assert.equal(draws,8);assert.equal(count,triangles);
    const root=new THREE.Group();root.add(reel,support);reel.visible=false;
    let names=[];root.traverseVisible(o=>{if(o.isMesh)names.push(o.name)});
    assert.deepEqual(names,['Reel stand deck','Stand legs','Reel guide rails'],'collecting reel leaves stand');
  });
}
test('invalid tier is refused and console/previous LED timing unchanged',()=>{
  assert.throws(()=>buildStudioReel(THREE,'ultra'),RangeError);
  assert.match(src,/i < 16; i\+\+/);
  assert.match(src,/Math\.sin\(g\.t \* 6 \+ i\)/);
});
