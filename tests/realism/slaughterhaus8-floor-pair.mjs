import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [parent='parent',candidate='.']=process.argv.slice(2);
const dir='axiom0-casino/floor';
const THREE=await import(pathToFileURL(resolve(candidate,dir,'three.module.js')));
const size={w:22,d:34,h:6,wall:0x8a8270,floor:0x5a5448,light:0xfff0d0,props:'cave'};
const load=async(root)=>{
  const source=readFileSync(resolve(root,dir,'story-engine.js'),'utf8');
  const api=await import(pathToFileURL(resolve(root,dir,'slaughterhaus-8-cave.js')));
  // Extract exact authored set constructor, and its two actual helpers; no fake meshes.
  const helpers=source.slice(source.indexOf('const std ='),source.indexOf('function label('));
  const body=source.slice(source.indexOf('function buildSet(s)'),source.indexOf('const OUTSETS'));
  assert.ok(helpers.includes('THREE.BoxGeometry')&&body.includes('return { group: g0, ok:'));
  return (id,s=size,low=false,quality='medium')=>new Function('THREE','config','LOW','location',
    'buildLimestoneLining','limestoneTier','styleLimestoneFloor',
    helpers+body+'return buildSet;')(THREE,{id},low,{search:'?quality='+quality},
      api.buildLimestoneLining,api.limestoneTier,api.styleLimestoneFloor)(s);
};
const before=await load(parent), after=await load(candidate);
const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const geom=m=>Object.fromEntries(['position','normal','uv'].map(k=>[k,hash(m.geometry.attributes[k].array)]).concat([['index',hash(m.geometry.index.array)]]));
const box=(r)=>r.group.children[0];
const floor=box(after('slaughterhaus-8')), flat=box(before('slaughterhaus-8'));
const image=t=>t.image.data;
const range=(a,k)=>{let min=255,max=0;for(let i=k;i<a.length;i+=4){min=Math.min(min,a[i]);max=Math.max(max,a[i])}return [min,max]};
const fp=m=>({name:m.name,p:m.position.toArray(),r:m.rotation.toArray(),geom:m.geometry?geom(m):null,m:m.material?{color:m.material.color?.getHex(),roughness:m.material.roughness,metalness:m.material.metalness,map:m.material.map?hash(image(m.material.map)):null}:null});
test('verified flat parent becomes textured nonmetal top on the exact original floor box',()=>{
 assert.equal(flat.material.map,null);assert.equal(flat.material.roughnessMap,null);
 assert.equal(floor.name,'slaughterhaus8-limestone-floor');
 assert.equal(floor.material.metalness,0);
 assert.equal(floor.material.roughness,1);
 assert.equal(floor.material.map.colorSpace,THREE.SRGBColorSpace);
 for(const texture of [floor.material.normalMap,floor.material.roughnessMap])assert.equal(texture.colorSpace,THREE.NoColorSpace);
 const f=geom(floor),b=geom(flat);for(const k of ['position','normal','index'])assert.equal(f[k],b[k]);
 assert.equal(floor.geometry.index.count,36);assert.deepEqual(floor.position.toArray(),flat.position.toArray());
 floor.geometry.computeBoundingBox();assert.equal(floor.geometry.boundingBox.max.y+floor.position.y,Math.fround(.05)-.05);
 console.log('floor triangles unchanged',floor.geometry.index.count/3,'top plane',floor.geometry.boundingBox.max.y+floor.position.y);
});
test('metric top UVs, side UVs preserved, and no new floor draw batch',()=>{
 const p=floor.geometry.attributes.position,n=floor.geometry.attributes.normal,u=floor.geometry.attributes.uv, b=flat.geometry.attributes.uv;
 let top=0, xs=[],ys=[];
 for(let i=0;i<p.count;i++) if(n.getY(i)>.99){top++;xs.push(u.getX(i));ys.push(u.getY(i));assert.ok(Math.abs(u.getX(i)-p.getX(i)/2.4)<1e-6);assert.ok(Math.abs(u.getY(i)+p.getZ(i)/2.4)<1e-6)}
 else {assert.equal(u.getX(i),b.getX(i));assert.equal(u.getY(i),b.getY(i))}
 assert.equal(top,4);assert.equal(before('slaughterhaus-8').group.children.length,after('slaughterhaus-8').group.children.length);
 console.log('top repeats',Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),'top texel pitch m',2.4/128);
});
test('3 original periodic maps have bounded variation and valid tangent normals, shared across tiers and stage reloads',()=>{
 const mat=floor.material, maps=[mat.map,mat.normalMap,mat.roughnessMap];
 for(const t of maps){assert.equal(t.image.width,128);assert.equal(t.image.height,128);assert.equal(image(t).length,65536);assert.equal(t.wrapS,THREE.RepeatWrapping);assert.equal(t.wrapT,THREE.RepeatWrapping);assert.ok(t.generateMipmaps);}
 const a=image(mat.map),r=image(mat.roughnessMap),n=image(mat.normalMap);
 const rr=range(r,0),ar=range(a,0),nr=range(n,2);assert.ok(ar[1]-ar[0]>=20);assert.ok(rr[1]-rr[0]>=35);assert.ok(rr[0]>=175&&rr[1]<=250);assert.ok(nr[0]>245);
 let seam=0,inside=0;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,j=(y*128+(x+1)%128)*4,k=(((y+1)%128)*128+x)*4;for(const [d,edge] of [[Math.abs(a[i]-a[j]),x===127],[Math.abs(a[i]-a[k]),y===127]])if(edge)seam=Math.max(seam,d);else inside=Math.max(inside,d);}
 assert.ok(seam<=inside+2);for(const low of [false,true])for(const q of ['medium','high'])assert.equal(box(after('slaughterhaus-8',size,low,q)).material,mat);
 console.log('albedo red',ar,'roughness byte',rr,'normal z',nr,'seam/inside adjacent red delta',seam,inside,'base bytes',maps.reduce((v,t)=>v+image(t).length,0));
});
test('all existing authored wall meshes, lamps, collision, and room dimensions preserved for each tier',()=>{
 for(const [low,q] of [[true,'medium'],[false,'medium'],[false,'high']]){
  const a=before('slaughterhaus-8',size,low,q),b=after('slaughterhaus-8',size,low,q);
  assert.equal(a.w,b.w);assert.equal(a.d,b.d);
  assert.deepEqual(a.group.children.slice(1).map(fp),b.group.children.slice(1).map(fp));
  const wall=r=>r.group.getObjectByName('slaughterhaus8-limestone-lining').children.map(fp);
  assert.deepEqual(wall(a),wall(b));
  for(let x=-11;x<=11;x+=.25)for(let z=-17;z<=17;z+=.5)assert.equal(a.ok(x,z),b.ok(x,z));
 }
});
test('other cave title and Slaughterhaus noncave gym retain exact authored floor and geometry',()=>{
 for(const [id,s] of [['alone',size],['slaughterhaus-8',{...size,w:24,d:18,h:3.4,props:'gym'}]]){
  const a=before(id,s),b=after(id,s);assert.deepEqual(a.group.children.map(fp),b.group.children.map(fp));assert.equal(box(b).material.map,null);
 }
});
if(process.env.FLOOR_RENDER_DIR){
 const out=process.env.FLOOR_RENDER_DIR;
 for(const [k,t] of [['albedo',floor.material.map],['normal',floor.material.normalMap],['roughness',floor.material.roughnessMap]])writeFileSync(resolve(out,k+'.rgba'),image(t));
}
