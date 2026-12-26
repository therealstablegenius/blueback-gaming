import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const file='axiom0-casino/floor/bullet-train.js';
const baseSHA='240e1fe85d2b20181b508263fecff1d89030bc68';
const candidateRoot=process.env.CANDIDATE_DIR||'.';
const before=process.env.BASE_DIR?fs.readFileSync(path.join(process.env.BASE_DIR,file),'utf8'):execFileSync('git',['show',baseSHA+':'+file],{encoding:'utf8'});
const after=fs.readFileSync(path.join(candidateRoot,file),'utf8');
const THREE=await import(pathToFileURL(path.resolve(process.env.THREE_MODULE||'dist-casino/casino-floor/three.module.js')));
const start='function station(s,name){',end='// buffer stops at the ends';
const block=s=>s.slice(s.indexOf(start),s.indexOf(end));
const tol=.000002,near=(a,b)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const sceneBuild=(src,detail)=>{
 const scene=new THREE.Scene();
 const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...o});
 const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;return b};
 const trackAt=s=>({x:s,z:s*2,h:s===900?.28:1.32});
 new Function('THREE','scene','M','box','trackAt','detail','signTex','STATION','LEN',block(src))(THREE,scene,M,box,trackAt,detail,()=>null,{kc:900,stl:400000},401000);
 return scene;
};
const get=(mesh,i)=>{
 mesh.geometry.computeBoundingBox();let m=new THREE.Matrix4();
 if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m);else {mesh.updateMatrix();m.copy(mesh.matrix);}
 const a=mesh.geometry.boundingBox.clone().applyMatrix4(m);
 return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new THREE.Vector3()).toArray(),center:a.getCenter(new THREE.Vector3()).toArray()};
};
const dump=scene=>scene.children.map(g=>g.children.map(m=>Array.from({length:m.isInstancedMesh?m.count:1},(_,i)=>get(m,i))));
const report=[];
test('scope and other fixtures unchanged, exact two station locations and geometry',()=>{
 assert.equal(before.slice(0,before.indexOf(start)),after.slice(0,after.indexOf(start)));
 assert.equal(before.slice(before.indexOf(end)),after.slice(after.indexOf(end)));
 for(const detail of [false,true]){
 const b=sceneBuild(before,detail),a=sceneBuild(after,detail);assert.equal(b.children.length,2);assert.equal(a.children.length,2);
 const bd=dump(b),ad=dump(a);
 for(let j=0;j<2;j++){assert.deepEqual(a.children[j].position,b.children[j].position);assert.deepEqual(a.children[j].rotation.toArray(),b.children[j].rotation.toArray());
 assert.equal(a.children[j].children.length,b.children[j].children.length);
 for(let k=0;k<bd[j].length;k++)if(k!==7&&k!==16)assert.deepEqual(ad[j][k],bd[j][k]);}
 }
});
test('84 paired seats: previous gap/height; all 168 supports land within existing deck and connect seat; mirrored back contact',()=>{
 for(const detail of [false,true]){
 const b=sceneBuild(before,detail),a=sceneBuild(after,detail);
 const rows=[];
 for(let j=0;j<2;j++)for(let side=0;side<2;side++){
 const g=a.children[j],old=b.children[j],k=side*9,deck=get(g.children[k],0),seats=g.children[k+7],prior=old.children[k+7],sd=side===0?-1:1;
 assert.equal(prior.count,21);assert.equal(seats.count,126);near(deck.max[1],2);
 for(let i=0;i<21;i++){
 const base=get(prior,i),seat=get(seats,i*6),legs=[get(seats,i*6+1),get(seats,i*6+3)],uprights=[get(seats,i*6+2),get(seats,i*6+4)],back=get(seats,i*6+5);
 near(base.min[1]-deck.max[1],.395);near(base.max[1]-deck.max[1],.565);
 near(seat.max[1]-deck.max[1],.47);near(seat.size[0],.58);near(seat.size[2],2.3);
 for(const c of [0,2])near(seat.center[c],base.center[c]);
 for(const leg of legs){
 near(deck.max[1]-leg.min[1],.01);near(leg.max[1]-seat.min[1],.01);
 for(const c of [0,2]){assert.ok(leg.min[c]>=deck.min[c]&&leg.max[c]<=deck.max[c]);assert.ok(leg.min[c]>=seat.min[c]&&leg.max[c]<=seat.max[c]);}
 }
 for(const u of uprights){
 near(seat.min[1]-u.min[1],.005);assert.ok(u.max[1]>back.max[1]);
 for(const c of [0,2])assert.ok(Math.min(u.max[c],back.max[c])-Math.max(u.min[c],back.min[c])>0);
 assert.ok(sd*(u.center[0]-seat.center[0])>0);
 }
 near(back.max[1]-seat.max[1],.47);near(back.min[1]-seat.max[1],.02);
 if(i===10&&j===0&&side===1)rows.push({before:[base],after:[seat,...legs,...uprights,back],deck});
 }
 assert.equal(seats.material.type,'MeshStandardMaterial');assert.equal(seats.material.roughness,.45);assert.equal(seats.material.metalness,detail?.52:.12);
 assert.equal(seats.material.map,null);assert.equal(seats.castShadow,detail);assert.equal(seats.receiveShadow,detail);
 }
 const sum=s=>s.children.reduce((n,g)=>n+g.children.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1),0),0);
 const objects=s=>s.children.reduce((n,g)=>n+g.children.length,0);
 assert.equal(sum(a)-sum(b),84*5*12);assert.equal(objects(a),objects(b));
 report.push({tier:detail?'high':'default/mobile',seats:84,unsupportedBefore:84,unsupportedAfter:0,previousGapMeters:.395,seatHeightBefore:.565,seatHeightAfter:.47,supports:168,triangles:[sum(b),sum(a)],meshObjects:[objects(b),objects(a)],example:rows[0]});
 }
 fs.writeFileSync(process.env.METRICS||'metrics.json',JSON.stringify({baseSHA,three:THREE.REVISION,report},null,2)+'\n');
});
