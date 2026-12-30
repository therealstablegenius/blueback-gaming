import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../dist-school-preview/casino-floor/three.module.js';
import {model,box} from '../dist-school-preview/casino-floor/practice3d-models.js';
import {M,createRun,take,drive,pause,step,review,storePacket,record,report} from './law/law-core.js';

const bounds=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true);};
const tol=1e-6;
test('actual original folders, including hidden seals, maintain support during complete fictional runs in both orders',()=>{
 const scene=new THREE.Group(),cart=new THREE.Group();scene.add(cart);
 const deck=box(cart,.88,.09,.92,0,.90,0),shelf=box(scene,.60,.08,1.65,1.07,.89,M.archiveZ);
 const top={cart:bounds(deck).max.y,archive:bounds(shelf).max.y};
 const packets=['A','B'].map(id=>{const p=model({model:'folder'});p.scale.setScalar(.42);const seal=box(p,.22,.035,.34,.32,.27,.04);seal.visible=false;const underside=bounds(p).min.y;scene.add(p);return {id,p,seal,y:{cart:top.cart-underside,archive:top.archive-underside}};});
 const stats={n:0,oldCart:0,oldArchive:0,maxGap:0,minEdge:Infinity};
 for(const order of [['A','B'],['B','A']]){
  const s=createRun();
  function sample(){
   cart.position.z=s.z;
   for(const [i,{id,p,seal,y}] of packets.entries()){
    const carried=s.carried===id,kind=carried?'cart':'archive';
    seal.visible=['reviewed','returned'].includes(s.packets[id]);
    const x=carried?0:1.07,z=carried?s.z:M.archiveZ+(i===0?-.34:.34);
    const b=bounds(carried?deck:shelf);
    p.position.set(x,carried?.96:.94,z);const old=bounds(p).min.y-b.max.y;
    assert.ok(Math.abs(old-(carried?.0402:.0352))<tol);
    if(carried)stats.oldCart=old;else stats.oldArchive=old;
    p.position.set(x,y[kind],z);const a=bounds(p);const gap=Math.abs(a.min.y-b.max.y);
    const edge=Math.min(a.min.x-b.min.x,b.max.x-a.max.x,a.min.z-b.min.z,b.max.z-a.max.z);
    stats.maxGap=Math.max(stats.maxGap,gap);stats.minEdge=Math.min(stats.minEdge,edge);stats.n++;
    assert.ok(gap<tol);assert.ok(edge>.016);
   }
  }
  sample();
  for(const id of order){assert.ok(take(s,id));sample();
   for(const target of ['review','archive']){
    assert.ok(drive(s,target));let tick=0;
    while(s.direction){assert.ok(step(s));sample();if(++tick===40){assert.ok(pause(s));sample();assert.equal(step(s),false);assert.ok(drive(s,target));}}
    assert.ok(target==='review'?review(s):storePacket(s));sample();
   }
  }
  assert.ok(record(s));sample();assert.equal(s.ticks,668);assert.ok(Math.abs(s.distance-20)<tol);assert.equal(s.fault,false);assert.deepEqual(report(s).packets,{A:'returned',B:'returned'});
 }
 assert.equal(stats.n,2720);
 console.log('actual Three r'+THREE.REVISION+' support replay',stats);
});
test('actual room caches both precise bounds at build and does not measure bounds in draw',()=>{
 const source=readFileSync(new URL('./law/law-room.js',import.meta.url),'utf8');
 const draw=source.split('function draw(){')[1].split('function loop(t)')[0];
 assert.match(source,/new THREE\.Box3\(\)\.setFromObject\(o,true\)\.max\.y/);
 assert.match(source,/new THREE\.Box3\(\)\.setFromObject\(p,true\)\.min\.y/);
 assert.match(source,/packetY\[id\]=\{cart:deckY-underside,archive:shelfY-underside\}/);
 assert.match(draw,/packetY\[id\]\.cart/);assert.match(draw,/packetY\[id\]\.archive/);
 assert.doesNotMatch(draw,/Box3|setFromObject|new THREE/);
});
