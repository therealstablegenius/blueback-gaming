// Paired source geometry, no renderer or simulation state changes.
// Run: THREE_MODULE=/absolute/path/to/three.module.js node --test tests/river-gangway.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const parent = '9074cf52698e5a938a3bda8d5309f646d0b8e0a9';
const floor = 'axiom0-casino/floor/';
const tmp = mkdtempSync(join(tmpdir(), 'blueback-river-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const src = 'river-towns.js', deps = ['river-boat.js', 'river-helmsman.js', 'river-captain.js', 'boat-core.js'];
for (const variant of ['before', 'after']) {
  const dir = join(tmp, variant); mkdirSync(dir);
  writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  for (const file of deps) copyFileSync(floor + file, join(dir,file));
  if (variant === 'before') writeFileSync(join(dir,src), execFileSync('git',['show',parent+':'+floor+src]));
  else copyFileSync(floor+src,join(dir,src));
}
const before = await import(pathToFileURL(join(tmp,'before',src)));
const candidate = await import(pathToFileURL(join(tmp,'after',src)));
const { RIVER } = await import(pathToFileURL(join(tmp,'after','boat-core.js')));
const THREE = process.env.THREE_MODULE ? await import(pathToFileURL(resolve(process.env.THREE_MODULE))) : await import('three');
assert.equal(THREE.REVISION, '170');
const towns = RIVER.filter(r=>r[2]).map((r,i)=>({name:r[2],marina:r[4],i})).filter(t=>t.marina);
const HALF=140, x0=153.4,x1=166,y0=.85,y1=2.9;
const h=x=>y0+(y1-y0)*(x-x0)/(x1-x0);
const place=(along,out)=>({x:out,z:along,yaw:0});
const first=[x0,y0,3,x1,y1,3,x1,y1,1,x0,y0,3,x1,y1,1,x0,y0,1];
const same=(a,b)=>a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<1e-9);
function atRamp(s) {
  for(let i=0;i<s.p.length-first.length;i+=9) if(same(s.p.slice(i,i+first.length),first)) return i/9;
  throw Error('gangway top not found');
}
const mesh=(s,start,count)=>s.p.slice(start*9,(start+count)*9);
function bounds(a) {
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<a.length;i++) {const j=i%3;lo[j]=Math.min(lo[j],a[i]);hi[j]=Math.max(hi[j],a[i]);}
  return {lo,hi};
}
function closed(a) {
  const edges=new Map();
  for(let i=0;i<a.length;i+=9) {
    const v=[0,3,6].map(j=>a.slice(i+j,i+j+3).map(n=>n.toFixed(7)).join(','));
    for(const [j,k] of [[0,1],[1,2],[2,0]]) {const e=[v[j],v[k]].sort().join('|'); edges.set(e,(edges.get(e)||0)+1);}
  }
  return [...edges.values()].every(v=>v===2);
}
const report=[];
test('nine actual marina towns × two tiers: original surface unchanged, exact outside-ramp position, normals, color and shader attribute parity',()=>{
  assert.equal(towns.length,9);
  for(const t of towns) for(const small of [false,true]){
    const a=before.buildTown({t,i:t.i,HALF,place,small}),b=candidate.buildTown({t,i:t.i,HALF,place,small});
    const start=atRamp(a); assert.equal(atRamp(b),start);
    const oldN=18,newN=12+14*12+4*2*(small?4:6);
    for(const [key,stride] of [['p',9],['n',9],['c',9],['w',12],['k',9]]){
      assert.deepEqual(a[key].slice(0,(start+2)*stride),b[key].slice(0,(start+2)*stride),key+' prefix');
      assert.deepEqual(a[key].slice((start+oldN)*stride),b[key].slice((start+newN)*stride),key+' suffix');
    }
    assert.equal((b.p.length-a.p.length)/9,newN-oldN);
    const old=mesh(a,start,oldN), next=mesh(b,start,newN);
    assert.equal(closed(mesh(a,start,2)),false);
    assert.equal(closed(mesh(b,start,12)),true);
    assert.equal(bounds(mesh(b,start,12)).lo[1],.75);
    // The old rails have no intervening vertical support: neither original rail's vertices reach the deck.
    const oldClear=Array.from({length:(old.length-18)/3},(_,i)=>{const j=18+i*3;return old[j+1]-h(old[j]);});
    assert.ok(Math.min(...oldClear)>.95);
    let posts=0,railJoints=0,minEmbed=Infinity,maxSpacing=0; const sides=small?4:6;
    for(const [side,z] of [1.08,2.92].entries()){
      const index=12+side*(84+4*sides);
      for(let j=0;j<=6;j++){
        const part=mesh(b,start+index+j*12,12),{lo,hi}=bounds(part);
        assert.ok(closed(part)); assert.ok(lo[2]>=1 && hi[2]<=3);
        assert.ok(lo[0]>=x0 && hi[0]<=x1);
        // Entire post bottom remains within the deck thickness despite slope.
        for(const x of [lo[0],hi[0]]){const embed=h(x)-lo[1]; minEmbed=Math.min(minEmbed,embed); assert.ok(embed>.02&&embed<.04);}
        assert.ok(hi[1]-h((lo[0]+hi[0])/2)>1.03); posts++;
        if(j)maxSpacing=Math.max(maxSpacing,(x1-x0-.16)/6);
      }
      for(let k=0;k<2;k++){
        const rail=mesh(b,start+index+84+k*2*sides,2*sides);
        const hNom=k===0?1:.5;
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(rail,3));
        const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
        m.updateMatrixWorld();
        // At each stanchion (1mm inward at the ends), both tube surfaces lie inside the 100mm post.
        for(let j=0;j<=6;j++){
          const x=x0+.08+(x1-x0-.16)*j/6+(j===0?.001:j===6?-.001:0);
          const ray=new THREE.Raycaster(new THREE.Vector3(x,h(x)+hNom,z-.1),new THREE.Vector3(0,0,1));
          const hit=ray.intersectObject(m).map(v=>v.point.z);
          assert.ok(hit.some(v=>v<z&&v>z-.05)&&hit.some(v=>v>z&&v<z+.05),`rail-to-post contact ${j} ${k} ${side}`);
          railJoints++;
        }
        g.dispose();m.material.dispose();
      }
    }
    assert.equal(posts,14); assert.equal(railJoints,28);
    report.push({town:t.name,tier:small?'compact':'desktop',beforeTriangles:oldN,afterTriangles:newN,oldUnsupportedRailMinClearanceM:Math.min(...oldClear),posts,railJoints,minDeckEmbedM:minEmbed,maxPostSpacingM:maxSpacing, beforeTownTriangles:a.p.length/9,afterTownTriangles:b.p.length/9});
    if(t.name==='Lexington' && process.env.RIVER_EVIDENCE) {
      writeFileSync(join(process.env.RIVER_EVIDENCE,small?'compact-geometry.json':'desktop-geometry.json'),JSON.stringify({before:{p:old,c:a.c.slice(start*9,(start+oldN)*9)},after:{p:next,c:b.c.slice(start*9,(start+newN)*9)} }));
    }
  }
});
test('actual Three r170 town mesh, bank orientation and culling unchanged; no texture or draw-object growth',()=>{
  const t={name:'Lexington',marina:true,sd:-1,s:1000,plain:[]},at=s=>({x:s*.1,z:s,hdg:.43});
  for(const small of [true,false]){
    const a=before.createTowns({THREE,towns:[t],at,LEN:10000,HALF,small,uNight:{value:0}}),b=candidate.createTowns({THREE,towns:[t],at,LEN:10000,HALF,small,uNight:{value:0}});
    for(const o of [a,b]){
      assert.equal(o.root.children.length,1);const m=o.root.children[0];
      assert.equal(m.material.type,'MeshStandardMaterial');assert.equal(m.material.roughness,.85);assert.equal(m.material.map,null);
      assert.equal(m.geometry.attributes.position.count,m.geometry.attributes.normal.count);
      assert.equal(m.geometry.attributes.position.count,m.geometry.attributes.wall.count);
      assert.ok(Array.from(m.geometry.attributes.position.array).every(Number.isFinite));
      o.update({position:{x:100,z:1000}});assert.ok(m.visible);
      o.update({position:{x:10100,z:1000}});assert.ok(!m.visible);
    }
    assert.equal(b.triangles-a.triangles,small?194:210);
  }
});
test('record actual paired counts',()=>{assert.equal(report.length,18);if(process.env.RIVER_EVIDENCE)writeFileSync(join(process.env.RIVER_EVIDENCE,'metrics.json'),JSON.stringify(report,null,2)+'\n');});
