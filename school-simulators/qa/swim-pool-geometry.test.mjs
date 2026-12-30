// Run after the isolated school preview build. Fictional authored model units only.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../dist-school-preview/casino-floor/three.module.js';
import {environment,model,poseSwimmer} from '../../dist-school-preview/casino-floor/practice3d-models.js';

const box = o => new THREE.Box3().setFromObject(o,true);
const approx = (a,b) => assert.ok(Math.abs(a-b)<1e-6, `${a} vs ${b}`);
test('every sampled moving swimmer limb clears the actual opaque basin bottom',()=>{
 const pool=environment('pool'),slab=pool.children.find(o=>o.geometry?.type==='BoxGeometry');
 const top=box(slab).max.y,swimmer=model({model:'swimmer'});
 let min=Infinity,intersections=0;
 for(let i=0;i<=720;i++){
   poseSwimmer(swimmer,i*3.2/720);
   for(const pair of swimmer.userData.swimLimbs)for(const limb of [pair.arm,pair.leg]){
     const clearance=box(limb).min.y-top;
     min=Math.min(min,clearance);if(clearance<0)intersections++;
   }
 }
 console.log(JSON.stringify({samples:721,limbSamples:2884,bottomTop:top,minClearance:min,penetrations:intersections}));
 assert.equal(intersections,0);assert.ok(min>=.29);
});
test('pool surface reveals submerged geometry and original strips stay clear of the bottom',()=>{
 const pool=environment('pool'),slab=pool.getObjectByName('pool-bottom'),water=pool.getObjectByName('pool-water-surface');
 assert.ok(slab&&water);approx(box(slab).max.y,-.72);approx(water.position.y,-.01);
 assert.equal(water.geometry.type,'PlaneGeometry');assert.equal(water.geometry.parameters.width,30);assert.equal(water.geometry.parameters.height,30);
 assert.equal(water.material.transparent,true);assert.equal(water.material.depthWrite,false);
 assert.ok(water.material.opacity>0&&water.material.opacity<1);
 const lines=pool.children.filter(o=>o.name==='pool-lane-strip');assert.equal(lines.length,5);
 assert.deepEqual(lines.map(o=>o.position.x),[-10,-5,0,5,10]);
 for(const line of lines){approx(line.geometry.parameters.width,.07);approx(line.geometry.parameters.depth,26);assert.ok(box(line).min.y>box(slab).max.y&&box(line).max.y<water.position.y);}
 const grid=pool.children.find(o=>o.isGridHelper||o.type==='GridHelper');assert.ok(grid&&grid.position.y>box(slab).max.y&&grid.position.y<water.position.y);
 const decks=pool.children.filter(o=>o.geometry?.parameters?.width===1.4);
 assert.deepEqual(decks.map(o=>o.position.toArray()),[[-14,.03,0],[14,.03,0]]);
});
test('non-pool rooms keep the original ground level and no pool surface',()=>{
 for(const room of ['airfield','road','harbor','energy','construction','zoo','city','court','salon','medical','finance','classroom']){
   const g=environment(room);approx(box(g.children[0]).max.y,-.01);assert.equal(g.getObjectByName('pool-water-surface'),undefined);
 }
});
