import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const floor='axiom0-casino/floor/';
// Floor JS is browser ESM inside the nested CommonJS package. Use content imports,
// consistent with existing anthology tests; no package metadata changes.
const browserModule = file => import('data:text/javascript;base64,' + readFileSync(floor+file).toString('base64'));
const T = await browserModule('three.module.js');
const { ROUND_TABLE,buildMgbRoundtable,roundtableTier } = await browserModule('mgb-roundtable.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5, a+' != '+b);
const bounds=(m,i)=>{
 m.geometry.computeBoundingBox();const mx=new T.Matrix4();m.getMatrixAt(i,mx);mx.premultiply(m.matrixWorld);
 return m.geometry.boundingBox.clone().applyMatrix4(mx);
};
const nTri=g=>g.traverse?g.children.reduce((sum,m)=>sum+(m.geometry.index?.count??m.geometry.attributes.position.count)/3*m.count,0):0;
test('six equal chairs with 24 grounded feet; original room dimensions and table support',()=>{
 for (const tier of ['mobile','medium','high']){
  const g=buildMgbRoundtable(T,tier);g.updateMatrixWorld(true);
  const rubber=g.getObjectByName('mgb-rubber-box'),cloth=g.getObjectByName('mgb-cloth-cushion'),top=g.getObjectByName('mgb-wood-round');
  assert.equal(rubber.count,24);assert.equal(cloth.count,12);
  for(let i=0;i<24;i++)close(bounds(rubber,i).min.y,0);
  const t=bounds(top,0);close(t.max.y,ROUND_TABLE.top);close(t.getSize(new T.Vector3()).x,ROUND_TABLE.diameter);
  const c=new T.Vector3();for(let i=0;i<12;i+=2){const b=bounds(cloth,i);close(b.max.y,ROUND_TABLE.seatTop);b.getCenter(c);close(Math.hypot(c.x,c.z-ROUND_TABLE.centerZ),ROUND_TABLE.chairRadius);assert.ok(bounds(cloth,i+1).max.y>.85);}
  const pedestal=g.getObjectByName('mgb-steel-round');close(bounds(pedestal,0).min.y,0);close(bounds(pedestal,0).max.y,bounds(pedestal,1).min.y);close(bounds(pedestal,1).max.y,bounds(pedestal,2).min.y);close(bounds(pedestal,2).max.y,t.min.y);
  const mics=g.getObjectByName('mgb-grille-round');assert.equal(mics.count,6);
  const envelope=new T.Box3().setFromObject(g);assert.ok(envelope.min.z>-3 && envelope.max.z<.3 && envelope.min.x>-1.6 && envelope.max.x<1.6);
 }
});
test('tier triangle budgets, PBR textures and cached materials, separately owned geometry',()=>{
 const tally=[];
 for(const [tier,n] of [['mobile',32],['medium',64],['high',128]]){
  const a=buildMgbRoundtable(T,tier),b=buildMgbRoundtable(T,tier);
  const ma=a.getObjectByName('mgb-wood-round'),mb=b.getObjectByName('mgb-wood-round');
  assert.equal(ma.material,mb.material);assert.notEqual(ma.geometry,mb.geometry);
  assert.equal(ma.material.map.image.width,n);assert.equal(ma.material.normalMap.image.width,n);
  assert.equal(ma.material.map.colorSpace,T.SRGBColorSpace);assert.equal(ma.material.normalMap.colorSpace,T.NoColorSpace);
  assert.equal(a.children.length,7);tally.push(nTri(a));
 }
 assert.ok(tally[0]<tally[1]&&tally[1]<tally[2]&&tally[2]<16000,tally);
 console.log('triangle totals mobile/medium/high:',tally);
 assert.equal(roundtableTier(true,'high'),'mobile');assert.equal(roundtableTier(false,'high'),'high');assert.equal(roundtableTier(false,null),'medium');
 assert.throws(()=>buildMgbRoundtable(T,'invalid'),RangeError);
});
test('only Magic Girl Black studio gets the asset, story routes and packaging intact',()=>{
 const e=readFileSync(floor+'story-engine.js','utf8'),build=readFileSync('deploy/build-casino.mjs','utf8');
 assert.match(e,/P === 'studio'\) \{ if \(config.id === 'magic-girl-black'\) g0.add\(buildMgbRoundtable/);
 assert.match(e,/else \{ box\(3.2, 0.9, 1.1, wood/);
 assert.equal((build.match(/'mgb-roundtable.js'/g)||[]).length,1);
 const book=readFileSync(floor+'magic-girl-black-book.js','utf8');
 assert.match(book,/Six chairs surround the table/);
});
