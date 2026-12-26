// CPU-only built module geometry/material regression, no pixels or FPS.
// npm run build:casino && node --test deploy/test-causeway-deck.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'acorn';
import * as THREE from '../dist-casino/casino-floor/three.module.js';

const source=readFileSync(new URL('../dist-casino/casino-floor/causeway.js',import.meta.url),'utf8');
const ast=parse(source,{ecmaVersion:'latest',sourceType:'module'});
const pick=ast.body.filter(n=>n.type==='ExportNamedDeclaration' &&
  (n.declaration?.id?.name==='buildCausewayDeck'||n.declaration?.declarations?.some(d=>d.id.name==='bend')));
assert.equal(pick.length,2);
const build=new Function('THREE',pick.map(n=>source.slice(n.declaration.start,n.declaration.end)).join('\n')+';return buildCausewayDeck;')(THREE);
const bend=s=>Math.sin(s/46)*13+Math.sin(s/21)*3.4, tilt=s=>Math.atan(Math.cos(s/46)*13/46+Math.cos(s/21)*3.4/21);
const endFor=(n,sp=6)=>16+Math.ceil(n/2)*6.5*2+sp*8+14;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} != ${b}`);
test('legacy top path, width, height, indices and endpoints are identical in both tiers',()=>{
  for(const low of [false,true])for(const doors of [1,48,49,50,100]){
    const end=endFor(doors),{children:[top]}=build(end,low);
    const p=top.geometry.attributes.position,uv=top.geometry.attributes.uv;
    const idx=top.geometry.index;
    let i=0;
    for(let s=-14;s<=end+14;s+=2,i++){
      for(const [j,o] of [[0,-4.6],[1,4.6]]){
        near(p.getX(i*2+j),bend(s)+o*Math.cos(tilt(s)));
        near(p.getY(i*2+j),0);
        near(p.getZ(i*2+j),-s+o*Math.sin(tilt(s)));
        near(uv.getX(i*2+j),j*4);near(uv.getY(i*2+j),(s+14)/2);
      }
      if(i)assert.deepEqual(Array.from(idx.array.slice((i-1)*6,i*6)),[i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2]);
    }
    assert.equal(p.count,i*2);assert.equal(idx.count,(i-1)*6);assert.ok(top.geometry.boundingSphere.radius>0);
  }
});
test('closed structural slab under the unmodified walk plane, no protrusion, all faces oriented',()=>{
  const deck=build(endFor(49));assert.equal(deck.children.length,2);
  const [top,shell]=deck.children,p=shell.geometry.attributes.position,n=shell.geometry.attributes.normal;
  const count=top.geometry.attributes.position.count;
  assert.equal(p.count,count*3+8);
  for(let i=0;i<p.count;i++)assert.ok(p.getY(i)<=0&&p.getY(i)>-.421);
  for(let i=0;i<count;i+=2){
    assert.ok(n.getX(i)<-.7);assert.ok(n.getX(count+i)>.7);assert.ok(n.getY(count*2+i)<-.99);
  }
  assert.ok(n.getZ(count*3)>.8);assert.ok(n.getZ(count*3+4)<-.8);
  assert.ok(shell.geometry.boundingSphere.radius>0);
  // Every undirected geometric edge occurs exactly twice across top and fascia.
  const edges=new Map();
  for(const mesh of deck.children){
    const v=mesh.geometry.attributes.position, idx=mesh.geometry.index.array;
    const key=i=>[v.getX(i),v.getY(i),v.getZ(i)].map(x=>Math.round(x*1e5)).join(',');
    for(let t=0;t<idx.length;t+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){
      const k=[key(idx[t+a]),key(idx[t+b])].sort().join('|');edges.set(k,(edges.get(k)||0)+1);
    }
  }
  assert.ok([...edges.values()].every(n=>n===2));
});
test('mipmapped color/relief textures are deterministic; low tier avoids normal derivative sampling',()=>{
  const hi=build(endFor(49)).children[0].material, hi2=build(endFor(49)).children[0].material, low=build(endFor(49),true).children[0].material;
  assert.equal(hi.map.image.width,256);assert.equal(hi.map.image.data.length,256*256*4);
  assert.equal(hi.bumpMap.image.width,256);assert.equal(hi.bumpMap.colorSpace,THREE.NoColorSpace);
  assert.deepEqual(hi.map.image.data,hi2.map.image.data);assert.deepEqual(hi.bumpMap.image.data,hi2.bumpMap.image.data);
  assert.equal(low.map.image.width,128);assert.equal(low.bumpMap,null);
  for(const t of [hi.map,hi.bumpMap,low.map]){
    assert.equal(t.wrapS,THREE.RepeatWrapping);assert.equal(t.wrapT,THREE.RepeatWrapping);
    assert.equal(t.generateMipmaps,true);assert.equal(t.minFilter,THREE.LinearMipmapLinearFilter);
  }
  assert.equal(hi.map.colorSpace,THREE.SRGBColorSpace);
});
test('built game still uses the same door interaction, walking clamp and gold strips',()=>{
  assert.match(source,/scene\.add\(buildCausewayDeck\(END, LOW\)\)/);
  assert.match(source,/for \(const e of \[-4\.6, 4\.45\]\) strip\(e, e \+ 0\.15, 0\.02/);
  assert.match(source,/place\(g, d\.s, d\.side \* 5\.1\)/);
  assert.match(source,/ray\.intersectObjects\(pick, false\)/);
  assert.match(source,/Math\.max\(c - 4\.1, Math\.min\(c \+ 4\.1, eye\.x \+ mx\)\)/);
  assert.match(source,/location\.assign\(d\.href\)/);
});
