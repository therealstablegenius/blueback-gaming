import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = 'e188b87a4fed18c637236088b1caeeddc30b4b6d';
const floor = 'axiom0-casino/floor/';
const vendored = 'in-the-margin/game/js/three.module.js';
const resolver = pathToFileURL(resolve(existsSync('node_modules/three/build/three.module.js')
  ? 'node_modules/three/build/three.module.js' : vendored)).href;
const THREE = await import(resolver);
assert.equal(THREE.REVISION, '170');
const baseSource = path => execFileSync('git', ['show', BASE+':'+path], {encoding:'utf8'});
const code = (variant, f) => variant === 'before' ? baseSource(floor + f) : readFileSync(floor + f, 'utf8');
async function moduleFromSource(source) {
  const text = source.replace("'./three.module.js'", JSON.stringify(resolver));
  return import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'));
}
const { GOLD_STACKS } = await moduleFromSource(code('before','heist-core.js'));
const M = (color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...o});
const goldM = M(0xffc94a, {metalness:.55,roughness:.36,emissive:0x241400});
async function actualStack(variant) {
  const game = code(variant,'heist.js');
  const H = await moduleFromSource(code(variant,'heist-surfaces.js'));
  const section = game.split('// gold: stacks of bars on pallets\n')[1].split('const remotes = new Map();')[0];
  assert.ok(section.includes('stacks.push'));
  const scene = new THREE.Scene();
  // Execute the actual source allocation block with real r170 scene objects.
  const stacks = Function('THREE','heistIngotGeometry','heistPalletGeometry','heistIngotCenterY','M','goldM','scene','GOLD_STACKS', section+'\nreturn stacks;')(
    THREE,H.heistIngotGeometry,H.heistPalletGeometry,H.heistIngotCenterY,M,goldM,scene,GOLD_STACKS);
  return {stacks,scene};
}
const before = await actualStack('before'), after = await actualStack('after');
const eps = 1e-6, close = (a,b) => assert.ok(Math.abs(a-b)<eps, `${a} vs ${b}`);
const bbox = geom => {geom.computeBoundingBox();return geom.boundingBox;};
const matrix = new THREE.Matrix4();
function barsFor(st) {
  const bars = st.g.children[1], positions=[];
  for(let i=0;i<bars.count;i++){bars.getMatrixAt(i,matrix);positions.push(new THREE.Vector3().setFromMatrixPosition(matrix));}
  return positions;
}
const tris = geom => geom.index.count/3;
function measure(fixture) {
  let submerged=0, maxPen=0, lowerGap=[], upperGap=[], maxAbs=0, allGround=[];
  const geometry = fixture.stacks[0].g.children[0].geometry;
  for (const stack of fixture.stacks) {
    const [base,bars] = stack.g.children, pb = bbox(base.geometry), ib = bbox(bars.geometry), centers=barsFor(stack);
    const floorGap=pb.min.y+stack.g.position.y; allGround.push(floorGap);
    if (floorGap < -eps) {submerged++;maxPen=Math.max(maxPen,-floorGap);}
    for(let i=0;i<centers.length;i++){
      const gap=centers[i].y+ib.min.y-(i<6?pb.max.y:centers[i-6].y+ib.max.y);
      (i<6?lowerGap:upperGap).push(gap);maxAbs=Math.max(maxAbs,Math.abs(gap));
    }
  }
  const arrays = [...Object.values(geometry.attributes).map(a=>a.array),geometry.index.array];
  return {pallets:fixture.stacks.length, submerged, maxPen, floorGaps:allGround,
    lowerCount:lowerGap.filter(g=>Math.abs(g)>eps).length, upperCount:upperGap.filter(g=>Math.abs(g)>eps).length,
    maxLowerGap:Math.max(...lowerGap), maxUpperGap:Math.max(...upperGap), maxAbs,
    trianglesPerPallet:tris(geometry), bytes:arrays.reduce((n,a)=>n+a.byteLength,0),
    totalTriangles:fixture.stacks.reduce((n,s)=>n+tris(s.g.children[0].geometry)+s.g.children[1].count*tris(s.g.children[1].geometry),0)};
}
const baseline = measure(before), candidate = measure(after);

test('existing 12 pallet bases intersect the ground and 144 bar contacts are open; candidate closes both',()=>{
  assert.equal(baseline.pallets,12);assert.equal(baseline.submerged,12);close(baseline.maxPen,.075);
  assert.equal(baseline.lowerCount,72);assert.equal(baseline.upperCount,72);close(baseline.maxLowerGap,.005);close(baseline.maxUpperGap,.01);
  assert.equal(candidate.pallets,12);assert.equal(candidate.submerged,0);candidate.floorGaps.forEach(y=>close(y,0));
  assert.equal(candidate.lowerCount,0);assert.equal(candidate.upperCount,0);close(candidate.maxAbs,0);
});

test('eight metric solids, all top boards seated on stringers; lower ingot footprints fully supported',()=>{
  const p=after.stacks[0].g.children[0].geometry;
  const pos=p.attributes.position, norm=p.attributes.normal;
  assert.equal(pos.count,8*24);assert.equal(p.index.count,8*36);
  const boxes=[];
  for(let k=0;k<8;k++){
    const b=new THREE.Box3();
    for(let j=0;j<24;j++)b.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos,k*24+j));
    boxes.push(b);
    const basis = n=>new THREE.Vector3().fromBufferAttribute(pos,n);
    for(let j=k*36;j<(k+1)*36;j+=3){
      const [i1,i2,i3]=[p.index.getX(j),p.index.getX(j+1),p.index.getX(j+2)];
      assert.ok([i1,i2,i3].every(i=>i>=k*24&&i<(k+1)*24));
      const face=basis(i2).sub(basis(i1)).cross(basis(i3).sub(basis(i1)));
      assert.ok(face.dot(new THREE.Vector3().fromBufferAttribute(norm,i1))>0);
    }
  }
  const runners=boxes.slice(0,3),boards=boxes.slice(3);
  for(const r of runners){close(r.min.y,0);close(r.max.y,.118);close(r.max.z-r.min.z,1);}
  for(const b of boards){close(b.min.y,.118);close(b.max.y,.144);close(b.max.x-b.min.x,1.4);for(const r of runners){close(b.min.y,r.max.y);assert.ok(b.min.x<r.min.x&&b.max.x>r.max.x&&b.min.z>=r.min.z-eps&&b.max.z<=r.max.z+eps);}}
  for(let i=1;i<boards.length;i++)close(boards[i].min.z-boards[i-1].max.z,.0125);
  const ib=bbox(after.stacks[0].g.children[1].geometry);
  for(const s of after.stacks)for(const c of barsFor(s).slice(0,6)){
    assert.ok(boards.some(b=>c.x+ib.min.x>=b.min.x-eps&&c.x+ib.max.x<=b.max.x+eps&&c.z+ib.min.z>=b.min.z-eps&&c.z+ib.max.z<=b.max.z+eps));
  }
  const bounds=bbox(p);close(bounds.max.x-bounds.min.x,1.4);close(bounds.max.z-bounds.min.z,1);close(bounds.max.y,.144);
});

test('shared original draw objects, bar dimensions, stack positions, state, materials and tier budget',()=>{
  for(let k=0;k<12;k++){
    const a=before.stacks[k], b=after.stacks[k];
    assert.deepEqual([a.x,a.z,a.taken,a.g.visible],[b.x,b.z,b.taken,b.g.visible]);
    assert.deepEqual(a.g.position.toArray(),b.g.position.toArray());
    assert.equal(a.g.children.length,2);assert.equal(b.g.children.length,2);
    for(let j=0;j<2;j++){
      const o=a.g.children[j], n=b.g.children[j];
      assert.deepEqual([o.material.color.getHex(),o.material.roughness,o.material.metalness,o.castShadow,o.receiveShadow],[n.material.color.getHex(),n.material.roughness,n.material.metalness,n.castShadow,n.receiveShadow]);
      assert.equal(n.geometry,after.stacks[0].g.children[j].geometry);
      assert.equal(n.material,after.stacks[0].g.children[j].material);
    }
    const aBar=a.g.children[1],bBar=b.g.children[1];assert.equal(aBar.count,bBar.count);assert.equal(bBar.count,12);
    assert.deepEqual(aBar.geometry.attributes.position.array,bBar.geometry.attributes.position.array);
    assert.deepEqual(barsFor(a).map(p=>[p.x,p.z]),barsFor(b).map(p=>[p.x,p.z]));
  }
  assert.equal(baseline.trianglesPerPallet,12);assert.equal(candidate.trianglesPerPallet,96);
  assert.equal(candidate.totalTriangles-baseline.totalTriangles,1008);
});

test('only approved visual substitutions; legacy core, placement, input, rules and audio source untouched',()=>{
  let s=code('after','heist.js');
  const swaps=[
    ["heistDoorGeometry, heistIngotGeometry, heistPalletGeometry, heistIngotCenterY","heistDoorGeometry, heistIngotGeometry"],
    ['palletGeometry = heistPalletGeometry()','palletGeometry = new THREE.BoxGeometry(1.4, .15, 1)'],
    ['heistIngotCenterY(Math.floor(i / 6))','0.14 + Math.floor(i / 6) * 0.13'],
  ];
  for(const [a,b] of swaps){assert.equal(s.split(a).length,2);s=s.replace(a,b);}
  assert.equal(s,code('before','heist.js'));
  let a=code('after','heist-surfaces.js').split('\n/** Original unbranded stringer pallet')[0];
  a=a.replace('const INGOT_HEIGHT_M = .12;\nconst PALLET_TOP_M = .144;\n\n','').replace('BoxGeometry(.34, INGOT_HEIGHT_M, .18)','BoxGeometry(.34, .12, .18)');
  assert.equal(a,code('before','heist-surfaces.js'));
  for(const f of ['heist-core.js','heist-hook.js','heist.html','heist.css'])assert.equal(code('after',f),code('before',f));
});
if(process.env.HEIST_EXPORT){
  const out=process.env.HEIST_EXPORT;
  function mesh(g,m,translation){return {position:Array.from(g.attributes.position.array),indices:Array.from(g.index.array),color:m.color.getHex(),translation};}
  const exportStack=fixture=>{
    const s=fixture.stacks[0], [p,b]=s.g.children;
    return [mesh(p.geometry,p.material,[0,0,0]),...barsFor(s).map(c=>mesh(b.geometry,b.material,c.toArray()))];
  };
  writeFileSync(out,JSON.stringify({baseline,candidate,before:exportStack(before),after:exportStack(after)},null,2));
}
console.log(JSON.stringify({before:baseline,after:candidate}));
