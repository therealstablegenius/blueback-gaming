import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [before,after]=process.argv.slice(2);
assert.ok(before&&after,'pass prepared parent and candidate folders');
const read=(d,f)=>readFileSync(resolve(d,f),'utf8');
for(const f of ['court-3d-core.js','court-3d.html','court-3d.css','truth-ave-humans.js','simkit-core.js','three.module.js'])assert.equal(read(before,f),read(after,f),f);
const b=read(before,'court-3d.js'),c=read(after,'court-3d.js');
const original=b.slice(b.indexOf('const block ='),b.indexOf('const wallX ='));
const updated=c.slice(c.indexOf('// Original metric running bond:'),c.indexOf('const wallX ='));
assert.equal(c.replace(updated,original).replace('t.repeat.set(len / masonryTileM, 5 / masonryTileM)','t.repeat.set(len / 1.6, 5 / 1.6)'),b,'all runtime except masonry albedo and repeat unchanged');
const {COURT:C,Ball,points,SWEET,touch}=await import(pathToFileURL(resolve(after,'court-3d-core.js')).href);
let perfect=0,poor=0,seed=7;
function run(x,z,q,rand){
  const ball=new Ball(rand).stand(x,z).shoot(q);
  let made=false;
  for(let i=0;i<900&&ball.live;i++){
    if(ball.step(1/60).includes('score'))made=true;
    assert.ok(Number.isFinite(ball.p.x+ball.p.y+ball.p.z)&&ball.p.y>=C.BALL-1e-6)
  }
  assert.equal(ball.live,false);return made
}
for(let x=-7;x<=7;x++)for(let z=-14;z<=14;z++){assert.ok(run(x,z,1,()=>.5),`perfect release ${x},${z}`);perfect++}
for(let i=0;i<200;i++)poor+=run(i%13-6,6+i%5,0,()=>((seed=seed*16807%2147483647)/2147483647));
assert.equal(poor,37);
assert.equal(points(0,-8.6,-1),2);assert.equal(points(6.7,-13,-1),3);assert.equal(points(5,-13,-1),2);assert.equal(points(0,-5.6,-1),3);assert.ok(touch(.9*SWEET)>.99);
console.log(JSON.stringify({result:'pass',scopedSource:'pass',unchangedDependencyFiles:6,perfectReleases:perfect,poorReleases:200,poorMade:poor,pointRules:4,timingGate:'pass'},null,2));
