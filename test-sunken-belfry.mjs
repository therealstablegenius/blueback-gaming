import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';

// The page module only registers a click handler at import. Test its actual
// exported geometry without starting a renderer or altering gameplay state.
const savedDocument=globalThis.document;
globalThis.document={getElementById:()=>null};
const {buildBelfryBell}=await import('./axiom0-casino/floor/sunken-town-3d.js');
globalThis.document=savedDocument;
const source=readFileSync(new URL('./axiom0-casino/floor/sunken-town-3d.js',import.meta.url),'utf8');
const bronze=new THREE.MeshStandardMaterial({color:0x56736a,roughness:.74,metalness:.65});
const iron=new THREE.MeshStandardMaterial({color:0x655e4e,roughness:.66,metalness:.55});
const baseline=new THREE.Mesh(new THREE.CylinderGeometry(.40,.74,.9,14),iron);
baseline.position.set(0,-108.35,62.5);baseline.updateMatrixWorld(true);
const bounds=o=>new THREE.Box3().setFromObject(o);
const near=(actual,expected,tol=1e-5)=>assert.ok(Math.abs(actual-expected)<=tol,`${actual} ≉ ${expected}`);
const countTriangles=o=>{let n=0;o.traverse(m=>{if(m.geometry)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3});return n;};
const up=new THREE.Vector3(0,1,0);
function probe(mesh,radius,angle){
  const origin=new THREE.Vector3(radius*Math.cos(angle),-109.3,62.5+radius*Math.sin(angle));
  return new THREE.Raycaster(origin,up).intersectObject(mesh,false)[0];
}
function edgeAudit(geo){
  const p=geo.attributes.position,index=geo.index.array;
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e6)).join(',');
  const edges=new Map();let degenerate=0;
  for(let i=0;i<index.length;i+=3){
    const ks=[key(index[i]),key(index[i+1]),key(index[i+2])];
    if(new Set(ks).size<3)degenerate++;
    for(let j=0;j<3;j++){const k=[ks[j],ks[(j+1)%3]].sort().join('|');edges.set(k,(edges.get(k)||0)+1);}
  }
  return {degenerate,nonManifold:[...edges.values()].filter(n=>n!==2).length};
}
for(const high of [true,false]){
  const name=high?'high':'compact';
  const bell=buildBelfryBell(THREE,bronze,iron,high);bell.updateMatrixWorld(true);
  const shell=bell.getObjectByName('hollow bronze shell');
  const head=bell.getObjectByName('overhead headstock'),hanger=bell.getObjectByName('crown hanger');
  const shaft=bell.getObjectByName('clapper shaft'),ball=bell.getObjectByName('clapper ball');
  test(name+' original shell has a genuine open mouth, continuous wall and crown',()=>{
    const b=bounds(shell);
    near(b.max.x-b.min.x,1.48);near(b.max.y-b.min.y,.90);
    near(b.min.y,-108.8);near(b.max.y,-107.9);
    assert.deepEqual(edgeAudit(shell.geometry),{degenerate:0,nonManifold:0});
    // Test the actual rendered geometry and single-sided triangle orientation:
    // all 32 points beneath the mouth should see the INNER crown, not a flat cap.
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,before=probe(baseline,.20,a),after=probe(shell,.20,a);
      assert.ok(before&&after);near(before.point.y,-108.8);near(after.point.y,-108.01);
    }
  });
  test(name+' crown, overhead structure and internal clapper contact',()=>{
    const top=bounds(head).max.y, slab=-107.2-.6/2;
    near(slab-bounds(baseline).max.y,.4);
    near(top-slab,.02);near(bounds(hanger).max.y-bounds(head).min.y,.015);
    near(bounds(shell).max.y-bounds(hanger).min.y,.035);
    near(bounds(shaft).max.y-(-108.35+.34),.03);
    assert.ok(bounds(shaft).intersectsBox(bounds(ball)));
    assert.ok(bounds(ball).min.y>=bounds(shell).min.y-.016);
    assert.ok(bell.children.length===5);
    const tris=countTriangles(bell);
    assert.ok(tris<=(high?1500:800),`triangle budget: ${tris}`);
    console.log(JSON.stringify({tier:name,baselineTriangles:countTriangles(baseline),candidateTriangles:tris,roofGapBefore:.4,roofOverlapAfter:top-slab,mouthRayBefore:-108.8,mouthRayAfter:-108.01}));
  });
}
test('integration keeps the existing church and cipher in place',()=>{
  assert.match(source,/box\(3\.7,\.6,3\.7,trim,0,-107\.2,62\.5\)/);
  assert.match(source,/scene\.add\(buildBelfryBell\(THREE,M\(0x56736a,\{roughness:\.74,metalness:\.65\}\),iron,high\)\)/);
  assert.match(source,/\['the Bell', 0, -110\.5, 62\.5\]/);
  assert.match(source,/const cipherGeo = new THREE\.TorusGeometry\(0\.85, 0\.3, 10, 22\)/);
  assert.match(source,/camera\.position\.distanceTo\(c\.position\) < 3\.4/);
});
