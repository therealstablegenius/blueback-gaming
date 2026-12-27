// Real Three scene construction on CPU with a stub sign canvas; no renderer or account.
// UG_BASELINE_FILE is the exact source for the previous scene (optional).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
const current=readFileSync(new URL('../axiom0-casino/floor/underground.js',import.meta.url),'utf8');
const original=process.env.UG_BASELINE_FILE?readFileSync(process.env.UG_BASELINE_FILE,'utf8'):null;
function build(source,high,low) {
  const start=source.indexOf('scene.add(new THREE.HemisphereLight');
  const end=source.indexOf('flush();',start)+'flush();'.length;
  assert.ok(start>=0&&end>start);
  const scene=new THREE.Scene(),doc={createElement:()=>({width:0,height:0,getContext:()=>({clearRect(){},fillText(){}})})};
  return new Function('THREE','scene','high','low','cityKey','document',source.slice(start,end)+
    '\nreturn {scene,fixtures,doorMeshes,shade,glow,brass,walnut,boxGeo,cylGeo};')(THREE,scene,high,low,'kc',doc);
}
function lights(x){return x.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.getHex(),o.intensity,o.distance]);}
function batch(x,m,geo){return x.scene.children.find(o=>o.isInstancedMesh&&o.material===m&&(!geo||o.geometry===geo));}
function bounds(geo){geo.computeBoundingBox();return geo.boundingBox;}
function near(a,b,epsilon=1e-6){assert.ok(Math.abs(a-b)<epsilon,`${a} != ${b}`);}
function arrays(g){return Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,v.array]));}
function matrixRows(o){const rows=[];for(let i=0;i<o.count;i++)rows.push(Array.from(o.instanceMatrix.array.slice(i*16,i*16+16)));return rows;}
const types=[[true,false,'high'],[false,false,'default'],[false,true,'low']];
for(const [high,low,label] of types)test(label+' real geometry and fixture bounds',()=>{
 const x=build(current,high,low),shade=batch(x,x.shade),lens=batch(x,x.glow),brass=batch(x,x.brass,x.cylGeo);
 assert.equal(shade.count,3);assert.equal(lens.count,3);assert.ok(brass.count>3);
 const expected=[[0,3.27,2.2],[-4.8,3.27,-5.5],[4.8,3.27,-5.5]];
 matrixRows(shade).forEach((r,i)=>r.slice(12,15).forEach((v,j)=>near(v,expected[i][j])));
 const shell=shade.geometry,diffuser=lens.geometry,segments=high?24:12;
 assert.equal(shell.type,'LatheGeometry');assert.equal(diffuser.type,'LatheGeometry');
 assert.equal(shell.parameters.segments,segments);assert.equal(diffuser.parameters.segments,segments);
 assert.deepEqual(shell.parameters.points[0].toArray(),shell.parameters.points.at(-1).toArray());
 const b=bounds(shell);near(b.min.y,-.124);near(b.max.y,.115);near(b.max.x,.28);near(b.max.z,.28);
 const d=bounds(diffuser);assert.ok(3.166+d.min.y>3.27+b.min.y,'diffuser recessed above shell lip');
 assert.equal(shell.attributes.uv.count,shell.attributes.normal.count);
 for(let i=0;i<shell.attributes.normal.count;i++){
  const n=new THREE.Vector3().fromBufferAttribute(shell.attributes.normal,i);near(n.length(),1,1e-5);
 }
 if(high){assert.equal(shade.material.type,'MeshStandardMaterial');assert.ok(!shell.attributes.color);}
 else {assert.ok(shade.material.vertexColors);assert.equal(shell.attributes.color.count,shell.attributes.position.count);}
 assert.equal(x.doorMeshes.length,9);
 assert.equal(x.scene.children.filter(o=>o.isPointLight).length,high?4:2);
 console.log(label,'shared shell tris', shell.index.count/3, 'diffuser tris',diffuser.index.count/3,'fixtures',shade.count);
});
if(original)for(const [high,low,label] of types)test(label+' exact old/new non-pendant parity',()=>{
 const a=build(original,high,low),b=build(current,high,low);
 assert.deepEqual(lights(a),lights(b));
 assert.deepEqual(a.doorMeshes.map(o=>[o.position.toArray(),o.userData.door]),b.doorMeshes.map(o=>[o.position.toArray(),o.userData.door]));
 assert.equal(a.scene.children.length,b.scene.children.length,'no new scene batches');
 const oldBrass=batch(a,a.brass,a.cylGeo),newBrass=batch(b,b.brass,b.cylGeo);
 assert.equal(newBrass.count,oldBrass.count+3);
 const oldRows=matrixRows(oldBrass),newRows=matrixRows(newBrass).filter(row=>Math.abs(row[13]-3.9775)>1e-5);
 assert.deepEqual(oldRows,newRows);
 const exclude=x=>new Set([batch(x,x.shade),batch(x,x.glow),batch(x,x.brass,x.cylGeo)]);
 const ea=exclude(a),eb=exclude(b),aa=a.scene.children.filter(x=>x.isMesh&&!ea.has(x)),bb=b.scene.children.filter(x=>x.isMesh&&!eb.has(x));
 assert.equal(aa.length,bb.length);
 for(let i=0;i<aa.length;i++){
  const x=aa[i],y=bb[i];
  assert.deepEqual(x.position.toArray(),y.position.toArray());assert.deepEqual(x.rotation.toArray(),y.rotation.toArray());
  assert.deepEqual(arrays(x.geometry),arrays(y.geometry));assert.deepEqual(x.geometry.index?.array,y.geometry.index?.array);
  assert.deepEqual(x.instanceMatrix?.array,y.instanceMatrix?.array);assert.deepEqual(x.instanceColor?.array,y.instanceColor?.array);
 }
 const tri=x=>x.scene.children.filter(o=>o.isMesh).reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1),0);
 const base=tri(a),candidate=tri(b);
 console.log(label,'static scene triangles',base,'->',candidate,'delta',candidate-base,'scene children',a.scene.children.length);
 assert.ok(candidate-base<4000);
});
