// Exact runtime function evaluated against lightweight instrumented primitives.
// The companion browser test verifies real Three meshes and actual movement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync(process.env.SALT_SOURCE || 'axiom0-casino/floor/black-salt.js','utf8');
const shared = readFileSync('axiom0-casino/floor/story-kit.js','utf8');
const scene = source.split('B[1] = async () => {')[1].split('B[2] = async () => {')[0];
let sample;
class Geometry {
  attributes = {}; groups = [];
  setAttribute(k,v){ this.attributes[k]=v; }
  setIndex(v){ this.index=v; }
  computeVertexNormals(){ this.normals=true; }
  addGroup(start,count,materialIndex){this.groups.push({start,count,materialIndex});}
}
class Attr { constructor(array,itemSize){Object.assign(this,{array:[...array],itemSize});} }
class Texture { constructor(image){this.image=image;} }
class Material { constructor(v){Object.assign(this,v);} }
class Mesh { constructor(geometry,material){Object.assign(this,{geometry,material});} }
const roadTex={image:{width:256,height:512},anisotropy:8};
const THREE={BufferGeometry:Geometry,Float32BufferAttribute:Attr,CanvasTexture:Texture,MeshStandardMaterial:Material,Mesh,RepeatWrapping:'repeat',SRGBColorSpace:'srgb'};
const document={createElement(tag){assert.equal(tag,'canvas');return {getContext(k){assert.equal(k,'2d');return {drawImage(...args){sample=args;}};}}}};
const api=()=> {
  const f=source.match(/let crossingMaterials;\nfunction crossingPavement\(\) \{[\s\S]*?\n\}/);
  assert.ok(f,'original junction overlaps two fully marked planes');
  return runInNewContext(f[0]+'\n;crossingPavement',{THREE,document,roadTex});
};
test('crossing maintains exact road union, no overlapped paving, one level and upward faces',()=>{
  const mesh=api()(), g=mesh.geometry, p=g.attributes.position.array, idx=g.index;
  assert.equal(mesh.name,'salt-ii-crossing-pavement');
  assert.equal(p.length,60);assert.equal(idx.length,30);assert.ok(g.normals);
  assert.deepEqual(g.groups,[{start:0,count:24,materialIndex:0},{start:24,count:6,materialIndex:1}]);
  const parts=[];
  for(let i=0;i<20;i+=4){
    const xs=[],zs=[];
    for(let j=i;j<i+4;j++){xs.push(p[j*3]);zs.push(p[j*3+2]);assert.equal(p[j*3+1],.02);}
    parts.push([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]);
  }
  assert.deepEqual(parts,[[-3.5,3.5,-260,-3],[-3.5,3.5,3,80],[-70,-3.5,-3,3],[3.5,70,-3,3],[-3.5,3.5,-3,3]]);
  assert.equal(parts.reduce((a,[x0,x1,z0,z1])=>a+(x1-x0)*(z1-z0),0),3178);
  for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
    const a=parts[i],b=parts[j];
    assert.equal(Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[2],b[2])),0);
  }
  for(let i=0;i<idx.length;i+=3){
    const [a,b,c]=idx.slice(i,i+3).map(j=>p.slice(j*3,j*3+3));
    assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0,'upward winding');
  }
});
test('only center uses the unmarked asphalt, cached materials and no RNG',()=>{
  const f=api(),a=f(),b=f();
  assert.notEqual(a.geometry,b.geometry,'stage owns fresh geometry');
  assert.equal(a.material,b.material,'bounded shared material lifetime');
  assert.equal(a.material[0].map,roadTex);
  assert.equal(a.material[1].map.image.width,96);assert.equal(a.material[1].map.image.height,512);
  assert.equal(a.material[1].map.wrapS,'repeat');
  assert.deepEqual(sample.slice(1),[16,0,96,512,0,0,96,512]);
  assert.match(shared,/fillRect\(124, 0, 8, 240\)/);
  assert.match(shared,/fillRect\(8, 0, 5, 512\)/);
  assert.match(shared,/fillRect\(243, 0, 5, 512\)/);
  assert.ok(a.material.every(m=>m.roughness===.82&&m.metalness===0));
  assert.equal(a.geometry.attributes.uv.array.length,40);
  assert.match(scene,/stage\(crossingPavement\(\), van, cel, cody, mk, \.\.\.cars/);
  assert.match(scene,/N\.mark\(8\)/);
  assert.match(scene,/x: 0, z: 19, r: 4/);
  assert.match(scene,/x: 0, z: 0, r: 2\.8/);
  assert.doesNotMatch(source.match(/function crossingPavement\(\) \{[\s\S]*?\n\}/)[0],/\brnd\(|Math\.random\(/);
});
