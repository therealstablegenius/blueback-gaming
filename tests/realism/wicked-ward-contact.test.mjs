// Scoped visual-only regression for the existing Wicked Cricket ward fixture.
// Three is pinned at 0.170.0 in the repository's package.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {N} from '../../deploy/wicked-lines.mjs';
const kit = readFileSync(new URL('../../axiom0-casino/floor/wicked-kit.js',import.meta.url),'utf8');
const beforePath=process.env.WICKED_BEFORE_KIT;
const Bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const at4=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z);
function fixture(src) {
  // Execute only the actual Ward dressing's array expression, not the game or
  // its WebGL/DOM imports. A browser integration check separately exercises props().
  const match=src.match(/if \(W === 'ward'\) this\.many\((\[\[Bx\([\s\S]*?\]), at\);/);
  assert.ok(match,'ward parts expression must exist');
  return Function('Bx','at4','return '+match[1])(Bx,at4).map(([g,c,m])=>{
    const box=new THREE.Box3().setFromBufferAttribute(g.attributes.position).applyMatrix4(m);
    const triangles=g.index.count/3;g.dispose();return {box,triangles};
  });
}
const after=fixture(kit), boxes=after.map(p=>p.box), EPS=1e-6;
function gap(p) {const b=p.map(x=>x.box);return [b[0].min.y-b[1].max.y,b[5].min.y-b[6].max.y,b[0].min.x-b[3].max.x,b[7].min.x-b[5].max.x];}
function support(leg,deck){return Math.abs(leg.min.y)<EPS&&leg.max.y>=deck.min.y-EPS&&leg.max.x<=deck.max.x+EPS&&leg.min.x>=deck.min.x-EPS&&leg.max.z<=deck.max.z+EPS&&leg.min.z>=deck.min.z-EPS;}
test('original deck contacts each mattress; both outboard panels meet mattress and deck',()=>{
  assert.ok(gap(after).every(n=>n<=EPS),gap(after));
  assert.ok(boxes[3].max.x>=boxes[1].min.x-EPS);
  assert.ok(boxes[7].min.x<=boxes[6].max.x+EPS);
});
test('four grounded supports for each bed; each seats into its own deck',()=>{
  assert.equal(boxes.length,17);
  for(let i=9;i<17;i++)assert.ok(support(boxes[i],boxes[i<13?1:6]),'support '+i);
});
test('all actual ward pew instances stay inside original authored collider',()=>{
  let count=0;
  for(const n of N.NIGHTS.filter(n=>n.look==='ward'))for(const stage of n.stages)for(const p of stage.solids.filter(b=>b.kind==='pew')){
    count++;const x=(p.x0+p.x1)/2,z=(p.z0+p.z1)/2;
    for(const b of boxes){assert.ok(x+b.min.x>=p.x0-EPS);assert.ok(x+b.max.x<=p.x1+EPS);assert.ok(z+b.min.z>=p.z0-EPS);assert.ok(z+b.max.z<=p.z1+EPS);assert.ok(b.min.y>=p.y0-EPS);assert.ok(b.max.y<=p.y1+EPS);}
  }
  assert.ok(count>0);console.log('ward fixture pairs across authored stages:',count);
});
test('all parts remain boxes, exactly 204 triangles per instanced pair; no high/low tier divergence',()=>{
  assert.equal(after.reduce((n,p)=>n+p.triangles,0),204);
  assert.equal(after.length,17);
  if(beforePath){
    const before=fixture(readFileSync(beforePath,'utf8'));
    assert.equal(before.length,9);
    assert.equal(before.reduce((n,p)=>n+p.triangles,0),108);
    assert.ok(gap(before).every(n=>n>0.019));
    console.log('before gaps metres:',gap(before),'after:',gap(after));
  }
});
