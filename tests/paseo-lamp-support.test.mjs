// Run after building casino or with PASEO_MODULE_DIR pointing at the exact
// staged floor source and the pinned three.module.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = resolve(process.env.PASEO_MODULE_DIR || 'dist-casino/casino-floor');
const load = (file) => import(pathToFileURL(resolve(dir,file)).href);
const T = await load('three.module.js');
const { paseoLampSupportGeometry, paseoLampYaw, roadsideInstances } = await load('paseo-render.js');
const approx = (a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol, a+' != '+b);

test('original pole extent and lamp contact; bounded mobile/desktop triangle tiers',()=>{
 for (const [low, triangles] of [[true,48],[false,56]]) {
  const g=paseoLampSupportGeometry(low), {min,max}=g.boundingBox;const pole=new T.CylinderGeometry(.12,.16,8,6);pole.computeBoundingBox();
  approx(min.y,-4);approx(max.y,4);approx(min.z,pole.boundingBox.min.z);
  approx(max.z,1.4);approx(max.x,pole.boundingBox.max.x);approx(min.x,pole.boundingBox.min.x);
  assert.equal(g.index.count/3,triangles);
  const p=g.attributes.position;const poleVertices=new T.CylinderGeometry(.12,.16,8,6).attributes.position.count;
  const arm=[];for(let i=poleVertices;i<p.count;i++)arm.push([p.getX(i),p.getY(i),p.getZ(i)]);
  approx(Math.min(...arm.map(v=>v[2])),0);approx(Math.max(...arm.map(v=>v[2])),1.4);
  approx(Math.max(...arm.map(v=>Math.hypot(v[0],v[1]-3.9))),.065);pole.dispose();
  g.dispose();
 }
});
test('support and head endpoint coincide at every heading and both road sides',()=>{
 for(let deg=0;deg<360;deg++)for(const side of [1,-1]){
  const a=deg*Math.PI/180,n=new T.Vector3(Math.cos(a),0,Math.sin(a)),p=new T.Vector3(4.25,4,-8.7);
  const yaw=paseoLampYaw(n,side),axis=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),yaw);
  approx(axis.dot(n),-side);const end=new T.Vector3(0,3.9,1.4).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(p);
  const head=p.clone().addScaledVector(n,-side*1.4);head.y=7.9;approx(end.distanceTo(head),0);
 }
});
test('all normals and indices valid; each original cylinder is welded closed',()=>{
 for(const low of [true,false]){
  const g=paseoLampSupportGeometry(low),p=g.attributes.position,n=g.attributes.normal;
  const vertices=new Map(),ids=[],edges=new Map();
  for(let i=0;i<p.count;i++){
   const a=[p.getX(i),p.getY(i),p.getZ(i)];assert.ok(a.every(Number.isFinite));const key=a.map(v=>Math.round(v*1e6)).join(',');
   if(!vertices.has(key))vertices.set(key,vertices.size);ids.push(vertices.get(key));
   approx(new T.Vector3().fromBufferAttribute(n,i).length(),1);
  }
  for(let j=0;j<g.index.count;j+=3){const a=[0,1,2].map(k=>g.index.getX(j+k));assert.ok(a.every(v=>v<p.count));const b=a.map(v=>ids[v]);assert.equal(new Set(b).size,3);for(let k=0;k<3;k++){const key=[b[k],b[(k+1)%3]].sort((a,b)=>a-b).join(',');edges.set(key,(edges.get(key)||0)+1);}}
  assert.ok([...edges.values()].every(n=>n===2));g.dispose();
 }
});
test('existing route-band batching: one draw per band and finite conservative bounds, no per-instance allocation',()=>{
 const lamps=[0,15,319,320,640].flatMap(s=>[1,-1].map(side=>({s,side,p:new T.Vector3(s,0,side*9),n:new T.Vector3(0,0,1)})));
 const parent=new T.Group(),g=paseoLampSupportGeometry(true),m=new T.MeshStandardMaterial({metalness:.6,roughness:.7});
 roadsideInstances(parent,g,m,lamps,({p,n,side},d)=>{d.position.set(p.x,4,p.z);d.rotation.y=paseoLampYaw(n,side);});
 assert.equal(parent.children.length,3);assert.deepEqual(parent.children.map(c=>c.count),[6,2,2]);
 for(const child of parent.children){assert.equal(child.geometry,g);assert.equal(child.material,m);assert.ok(Number.isFinite(child.boundingSphere.radius));assert.ok(child.boundingSphere.radius>4);}
});
test('Paseo driving and basketball rules remain executable',async()=>{
 const p=await load('paseo-core.js');assert.equal(p.LEGS.length,3);assert.ok(p.LEGS.every(l=>p.legLength(l)>0));assert.equal(p.STOP_HOLD,2.5);assert.equal(p.HOOPS.rimY,3.05);assert.equal(p.shotPoints(10),2);assert.equal(p.shotPoints(2),1);assert.equal(p.releaseQuality(.82),1);assert.equal(p.trafficKind(.01),'car');
});
