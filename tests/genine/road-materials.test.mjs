import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRoadMaterials } from '../../public/genine/road-materials.js';

const T={RepeatWrapping:1000,SRGBColorSpace:'srgb',NoColorSpace:''};
const pair=()=>({set(...v){this.value=v;}});
const texture=()=>({repeat:pair(),colorSpace:'unset',channel:1});
const material=()=>({color:pair(),normalScale:pair(),roughness:.92,metalness:.05});
function setup(lowCost=false){
 const requests=new Map(),states=[];
 const mats=[material(),material(),material()];
 loadRoadMaterials(T,{load(path,ok,unused,fail){requests.set(path,{ok,fail});}},'/assets/',
  mats.map((m,i)=>[m,['wet_asphalt','dark_brick','sidewalk'][i],[[3,1],[2,2],[1,1]][i]]),s=>states.push(s),{lowCost});
 return {mats,requests,states};
}
test('packed linear ORM uses one texture, matched tiling and no double roughness scaling',()=>{
 const {mats,requests,states}=setup();
 assert.equal(requests.size,9);
 const orm=texture(),normal=texture(),color=texture();
 requests.get('/assets/wet_asphalt_orm.webp').ok(orm);
 requests.get('/assets/wet_asphalt_normal.webp').ok(normal);
 requests.get('/assets/wet_asphalt_basecolor.webp').ok(color);
 assert.equal(mats[0].roughnessMap,orm);assert.equal(mats[0].metalnessMap,orm);assert.equal(mats[0].aoMap,orm);
 assert.equal(mats[0].roughness,1);assert.equal(mats[0].metalness,1);
 assert.equal(mats[0].aoMapIntensity,.7);assert.equal(orm.channel,0);
 assert.equal(orm.colorSpace,T.NoColorSpace);assert.equal(normal.colorSpace,T.NoColorSpace);
 assert.equal(color.colorSpace,T.SRGBColorSpace);
 for(const t of [orm,normal,color]){
  assert.deepEqual(t.repeat.value,[3,1]);assert.equal(t.wrapS,T.RepeatWrapping);assert.equal(t.wrapT,T.RepeatWrapping);
 }
 assert.deepEqual(states,[{complete:0,revision:1},{complete:0,revision:2},{complete:1,revision:3}]);
});
test('independent load ordering counts complete material sets, never just albedo',()=>{
 const {requests,states}=setup();
 for(const suffix of ['basecolor','normal','orm'])for(const name of ['wet_asphalt','dark_brick','sidewalk'])
  requests.get('/assets/'+name+'_'+suffix+'.webp').ok(texture());
 assert.deepEqual(states.map(s=>s.complete),[0,0,0,0,0,0,1,2,3]);
 assert.deepEqual(states.map(s=>s.revision),[1,2,3,4,5,6,7,8,9]);
});
test('missing packed map leaves legacy fallback and never advertises a full set',()=>{
 const {mats,requests,states}=setup();
 requests.get('/assets/wet_asphalt_orm.webp').fail();
 requests.get('/assets/wet_asphalt_basecolor.webp').ok(texture());
 requests.get('/assets/wet_asphalt_normal.webp').ok(texture());
 assert.equal(mats[0].roughness,.92);assert.equal(mats[0].metalness,.05);assert.equal(mats[0].roughnessMap,undefined);
 assert.equal(states.at(-1).complete,0);assert.equal(states.at(-1).revision,2);
});

test('coarse-pointer tier keeps wetness and skips the nearly uniform marginal channels',()=>{
 const {mats,requests}=setup(true);
 const orm=texture();
 requests.get('/assets/wet_asphalt_orm.webp').ok(orm);
 assert.equal(mats[0].roughness,1);assert.equal(mats[0].roughnessMap,orm);
 assert.equal(mats[0].metalness,0);assert.equal(mats[0].metalnessMap,undefined);
 assert.equal(mats[0].aoMap,undefined);assert.equal(orm.colorSpace,T.NoColorSpace);
});
