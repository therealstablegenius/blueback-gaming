import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/casino-floor/three.module.js';
import {createRockFactory,ROCK_TIERS,ARENA_GROUND,ROCK_EMBED} from '../public/the-don/environment-rock.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {rng} from '../public/the-don/game-core.js';
import {WorldRenderer} from '../public/the-don/render.js';
const source=readFileSync(new URL('../public/the-don/render.js',import.meta.url),'utf8');
const near=(a,b,tol=2e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
function positions(ep,low){
 // The same fixture exercises the renderer's actual seeded placement loops.
 const lines=source.split('\n').filter(l=>l.includes("const city=['port'")||l.includes('for(let i=0;i<(this.low?16:28)')||l.includes('for(let i=0;i<18;'));
 const result=[];
 new Function('ep','rng','placeRock','building','mat','placeCrate','buildPalm',
  'const r=rng(ep.id*1007),TAU=Math.PI*2; (function(){'+lines.join('\n')+'}).call({world:{add(){}},low:'+low+'})')
  (ep,rng,value=>{result.push(value);return{}},()=>{},()=>({}),()=>({}),()=>({}));
 return result;
}
function bounds(o){return new T.Box3().setFromObject(o,true)}
test('all nine seeded arena layouts maintain the old footprint and achieve exact exposed height and ground contact in every profile',t=>{
 let placements=0,maxFootprintError=0,maxHeightError=0,oldMin=Infinity,oldMax=0;
 for(const tier of Object.keys(ROCK_TIERS))for(const ep of EPISODES){
  const low=tier==='mobile',make=createRockFactory({tier});
  const ps=positions(ep,low);assert.equal(ps.length,[1,2,3,8].includes(ep.id)?(low?16:28)+([2,3,8].includes(ep.id)?18:0):0);
  for(const p of ps){
   const {x,z,r,h}=p,rock=make(p),old=new T.Mesh(new T.DodecahedronGeometry(r,0));
   old.position.set(x,h*.5,z);old.scale.y=h/r;
   const b=bounds(rock),a=bounds(old);near(b.min.y,ARENA_GROUND-ROCK_EMBED);near(b.max.y,ARENA_GROUND+h);
   for(const axis of ['x','z'])for(const k of ['min','max']){
    near(a[k][axis],b[k][axis]);maxFootprintError=Math.max(maxFootprintError,Math.abs(a[k][axis]-b[k][axis]));
   }
   maxHeightError=Math.max(maxHeightError,Math.abs(b.max.y-ARENA_GROUND-h));
   const oldError=a.max.y-ARENA_GROUND-h;oldMin=Math.min(oldMin,oldError);oldMax=Math.max(oldMax,oldError);
   assert.equal(rock.castShadow,true);assert.equal(rock.receiveShadow,true);assert.equal(rock.material.roughness,.93);assert.equal(rock.material.metalness,0);
   placements++;
  }
 }
 assert.equal(placements,450);t.diagnostic(JSON.stringify({placements,maxFootprintError,maxHeightError,oldHeightError:[oldMin,oldMax]}));
});
test('all instantiated variants have finite closed outward triangles, tier budget, mineral color and deterministic geometry',t=>{
 for(const tier of Object.keys(ROCK_TIERS)){
  const make=createRockFactory({tier}),next=createRockFactory({tier}),geometries=new Set();
  for(const p of positions(EPISODES[1],tier==='mobile')){
   const rock=make(p),g=rock.geometry,again=next(p).geometry;
   assert.deepEqual(g.attributes.position.array,again.attributes.position.array);assert.deepEqual(g.attributes.color.array,again.attributes.color.array);
   if(geometries.has(g))continue;geometries.add(g);
   const {rings,sides}=ROCK_TIERS[tier];assert.equal(g.index.count/3,2*rings*sides);
   const pos=g.attributes.position,idx=g.index.array,edges=new Map();let volume=0;
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
   assert.ok(new Set(g.attributes.color.array).size>10);
   for(let i=0;i<idx.length;i+=3){
    const ids=[idx[i],idx[i+1],idx[i+2]],[a,b,c]=ids.map(j=>new T.Vector3().fromBufferAttribute(pos,j));
    assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).length()>1e-6);volume+=a.dot(b.clone().cross(c))/6;
    for(let j=0;j<3;j++){const u=ids[j],v=ids[(j+1)%3],key=u<v?`${u}:${v}`:`${v}:${u}`,e=edges.get(key)||[0,0];e[0]++;e[1]+=u<v?1:-1;edges.set(key,e);}
   }
   assert.ok(volume>0);assert.ok([...edges.values()].every(([count,direction])=>count===2&&direction===0));
  }
  assert.equal(geometries.size,6);t.diagnostic(JSON.stringify({tier,variants:geometries.size,triangles:2*ROCK_TIERS[tier].rings*ROCK_TIERS[tier].sides}));
 }
});
test('arena resource ownership: one material, six geometries, independent transforms, dispose once and never reuse next episode',()=>{
 const make=createRockFactory(),ps=positions(EPISODES[1],false),group=new T.Group(),rocks=ps.map(make);group.add(...rocks);
 const materials=new Set(rocks.map(o=>o.material)),geometries=new Set(rocks.map(o=>o.geometry));
 assert.equal(materials.size,1);assert.equal(geometries.size,6);
 const first=rocks[0],second=rocks[1];first.position.x+=10;assert.equal(second.position.x,ps[1].x);
 const count=new Map();for(const o of [...materials,...geometries])o.addEventListener('dispose',()=>count.set(o,(count.get(o)||0)+1));
 WorldRenderer.prototype.disposeGroup.call({},group);assert.equal(group.children.length,0);
 assert.equal(count.size,7);assert.ok([...count.values()].every(c=>c===1));
 const next=createRockFactory()(ps[0]);assert.ok(!geometries.has(next.geometry));assert.ok(!materials.has(next.material));
});
