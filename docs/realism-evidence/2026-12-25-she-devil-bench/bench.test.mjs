import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './candidate/axiom0-casino/floor/three.module.js';
import * as B from './baseline/axiom0-casino/floor/she-devil-street-kit.js';
import * as A from './candidate/axiom0-casino/floor/she-devil-street-kit.js';
const make=(m,plain)=>{let s=new m.Shape(plain);m.PROPS.bench(s);return s};
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const range=(p)=>[0,1,2].map(k=>[Math.min(...p.filter((_,i)=>i%3===k)),Math.max(...p.filter((_,i)=>i%3===k))]);
const boards=(s)=>{let q=s.k.map((_,i)=>i).filter(i=>s.t[2*i]>=.5 && s.t[2*i]<.75&&s.t[2*i+1]>=.25&&s.t[2*i+1]<.5);return q;};
const triangles=(s)=>{let v=boards(s),set=new Set(v);return s.i.filter((_,i)=>set.has(s.i[i-i%3]));};
test('same envelope, unchanged steel frame, all seven solid timber slats',()=>{
  for(const plain of [false,true]){
    const b=make(B,plain),a=make(A,plain),n=boards(a)[0];
    assert.deepEqual(a.p.slice(0,n*3),b.p.slice(0,n*3));
    for(const [k,w] of [['n',3],['t',2],['c',3],['k',1]]) assert.deepEqual(a[k].slice(0,n*w),b[k].slice(0,n*w));
    assert.deepEqual(range(a.p),range(b.p));
    assert.equal(boards(a).length,7*24);assert.equal(triangles(a).length/3,84);
    assert.equal(triangles(b).length/3,28);
    console.log({plain,totalBefore:b.i.length/3,totalAfter:a.i.length/3,benchBounds:range(a.p),boardTrianglesBefore:triangles(b).length/3,boardTrianglesAfter:triangles(a).length/3});
    for(let j=0;j<7;j++){
      const p=boards(a).slice(j*24,j*24+24).flatMap(i=>a.p.slice(i*3,i*3+3)),bounds=range(p);
      near(bounds[0][1]-bounds[0][0],1.76);
      if(j<4){near(bounds[1][0],.435);near(bounds[1][1],.47);near(bounds[2][1]-bounds[2][0],.085);near(.44-bounds[1][0],.005);}
      else {near(bounds[2][0],-.218);near(bounds[2][1],-.182);near(bounds[1][1]-bounds[1][0],.085);near(-.21-bounds[2][0],.008);}
      const idx=triangles(a).slice(j*36,j*36+36),edges=new Map();
      const key=i=>a.p.slice(i*3,i*3+3).map(v=>Math.round(v*1e6)).join(',');
      for(let k=0;k<idx.length;k+=3){
        let ids=idx.slice(k,k+3),vs=ids.map(i=>new T.Vector3(...a.p.slice(i*3,i*3+3)));
        const nrm=new T.Vector3().crossVectors(vs[1].clone().sub(vs[0]),vs[2].clone().sub(vs[0]));
        assert.ok(nrm.dot(new T.Vector3(...a.n.slice(3*ids[0],3*ids[0]+3)))>0);
        for(let z=0;z<3;z++){const e=[key(ids[z]),key(ids[(z+1)%3])].sort().join('|');edges.set(e,(edges.get(e)||0)+1);}
      }
      assert.ok([...edges.values()].every(c=>c===2));
    }
  }
});
test('all other furniture and storefronts exactly same in both tiers',()=>{
 for(const plain of [false,true]){
  for(const name of Object.keys(B.PROPS).filter(s=>s!=='bench')){const a=new A.Shape(plain),b=new B.Shape(plain);A.PROPS[name](a,true);B.PROPS[name](b,true);assert.deepEqual({...a},{...b});}
  for(const name of Object.keys(B.FRONTS)){const a=new A.Shape(plain),b=new B.Shape(plain);A.FRONTS[name](a,9);B.FRONTS[name](b,9);assert.deepEqual({...a},{...b});}
 }
});
test('street placements remain identical on both roadway modes',()=>{
 for(const mode of ['foot','car','bike','truck','boat','plane']) {const mission={id:'keys',mode,threats:[{kind:'ex',at:.2},{kind:'wife',at:.7}]};assert.deepEqual(A.plan(mission,8,1000,[]),B.plan(mission,8,1000,[]));}
});
test('actual street kit pools hold identical placements, materials and draw budget', async()=>{
 const core=await import('./baseline/axiom0-casino/floor/she-devil-core.js');
 const TB=await import('./baseline/axiom0-casino/floor/three.module.js');
 for(const three of [T,TB])three.TextureLoader.prototype.load=function(url,onLoad){const texture=new three.Texture();texture.name=url;queueMicrotask(()=>onLoad(texture));return texture};
 for(const low of [false,true]){
  const build=(mod,three)=>{
   const light={uniforms:{uLamp:{value:new three.Color(0)},uNight:{value:0},uStreet:{value:new three.Vector2(8,0)}}};
   const root=new three.Group(),kit=mod.createStreetKit({light,hemi:{intensity:1},low,leafy:false});
   const mission=core.MISSIONS[0],L=440,H=8,pose=(s,d,out)=>out.set(s,0,d),tanAt=()=>new three.Vector3(1,0,0),norAt=()=>new three.Vector3(0,0,1);
   kit.build(root,{mission,H,L,blds:[],pose,tanAt,norAt});
   kit.update(kit.plan.props.find(p=>p.kind==='bench').s,false,null);
   return {kit,root};
  };
  let b=build(B,TB),a=build(A,T);await Promise.resolve();
  assert.deepEqual(a.kit.plan,b.kit.plan);assert.ok(a.kit.ready&&b.kit.ready);
  let snap=o=>o.root.children[0].children.filter(m=>m.isInstancedMesh).map(m=>({name:m.name,count:m.count,visible:m.visible,mat:m.material.type,materialKey:m.material.customProgramCacheKey(),matrix:Array.from(m.instanceMatrix.array.slice(0,m.count*16)),tri:m.geometry.index.count/3}));
  let bs=snap(b),as=snap(a);assert.equal(as.length,bs.length);
  for(let i=0;i<as.length;i++){let {tri:bt,...br}=bs[i],{tri:at,...ar}=as[i];assert.deepEqual(ar,br);assert.equal(at-bt,ar.name.startsWith('sd-kit-bench')?56:0);}
  let bn=bs.filter(m=>m.name.startsWith('sd-kit-bench'));assert.ok(bn.find(m=>m.name==='sd-kit-bench').count>0);
  console.log({low,pools:as.length,activeBench:bn.map(m=>[m.name,m.count]),triangleDelta:bn.reduce((s,m)=>s+m.count*56,0)});
 }
});
