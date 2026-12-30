import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../dist-school-preview/casino-floor/three.module.js';
import {solo} from '../../dist-school-preview/casino-floor/motor-pool.js';
import {initial,step,pose,target,targetFace,STATIONS,MIN_H,DH,REFLECTOR_SIZE,REFLECTOR_DEPTH,REFLECTOR_Z,emitter,direction} from './preflight-workshop-core.js';
import {createWorkshop} from './preflight-workshop-model.js';
const near=(a,b,t=2e-6)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
function stationGroup(room,st){
 const t=target(st),g=room.root.children.find(x=>x.isGroup&&Math.hypot(x.position.x-t.x,x.position.z-t.z)<1e-8);
 assert.ok(g,`station ${st.index} exists`);return g;
}
const dims=(o,w,h,d)=>o.geometry?.type==='BoxGeometry'&&Math.abs(o.geometry.parameters.width-w)<1e-9&&Math.abs(o.geometry.parameters.height-h)<1e-9&&Math.abs(o.geometry.parameters.depth-d)<1e-9;
function inspect(g,st){
 const post=g.children.find(o=>dims(o,.055,st.height,.055)),board=g.children.find(o=>dims(o,.42,.42,.035)),plate=g.children.find(o=>dims(o,REFLECTOR_SIZE,REFLECTOR_SIZE,REFLECTOR_DEPTH));
 assert.ok(post);return {post,board,plate};
}
function ray(g,s,dy=0){const e=emitter(s),d=direction(s);const raycaster=new THREE.Raycaster(new THREE.Vector3(e.x,e.y+dy,e.z),new THREE.Vector3(d.x,d.y,d.z),0,100);return raycaster.intersectObject(g,true)[0]}
for(const st of STATIONS.filter(s=>s.present))test(`station ${st.index}: actual nearest solid is the finite reflector, not the support`,()=>{
 const room=createWorkshop(THREE,solo);try {
 const g=stationGroup(room,st),{post,board,plate}=inspect(g,st);
 assert.ok(board&&plate);
 const level=(st.height-MIN_H)/DH;
 const outcomes=[];
 for(let aim=-6;aim<=6;aim++){
  const s={...initial(),index:st.index,level,aim};room.update(s);
  const reference=step(s,'capture').result,accepted=Math.abs(aim)<=1;assert.equal(reference.kind,accepted?'measured':'aim-miss');
  for(const dy of [-.04,-.02,0,.02,.04]){
   const hit=ray(g,s,dy);
   outcomes.push({aim,dy,first:hit?.object===plate?'plate':hit?.object===post?'post':'other',distance:+(hit?.distance??NaN).toFixed(8),analytic:accepted?+reference.truth.toFixed(8):null,accepted});
  }
 }
 console.log('ray-evidence',JSON.stringify({station:st.index,outcomes}));
 assert.ok(outcomes.every(o=>(o.first==='plate')===o.accepted),JSON.stringify(outcomes.filter(o=>(o.first==='plate')!==o.accepted)));
 for(const p of outcomes.filter(o=>o.accepted))near(p.distance,p.analytic);
 // Local-space seating witness: support's front face touches the board's rear face; floor base contains it.
 near(post.position.z+.055/2,board.position.z-.035/2);
 near(plate.position.z,REFLECTOR_Z);
 const supportBase=g.children.find(o=>dims(o,.72,.06,.5));assert.ok(supportBase);
 assert.ok(Math.abs(post.position.z-supportBase.position.z)+.055/2<=.5/2);
 } finally{room.dispose()}
});
test('missing board remains physically absent; core never records a synthetic reading',()=>{
 const room=createWorkshop(THREE,solo);try{
 const st=STATIONS.find(s=>!s.present),g=stationGroup(room,st),parts=inspect(g,st);
 assert.equal(parts.board,undefined);assert.equal(parts.plate,undefined);
 const s={...initial(),index:st.index,level:(st.height-MIN_H)/DH};room.update(s);
 for(let aim=-6;aim<=6;aim++){const a={...s,aim};room.update(a);const result=step(a,'capture').result;assert.equal(result.kind,'missing');assert.equal(result.reading,undefined);for(const dy of [-.04,-.02,0,.02,.04])assert.equal(ray(g,a,dy)?.object===parts.plate && parts.plate!==undefined,false);}
 }finally{room.dispose()}
});
