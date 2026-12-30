const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
const THREE=require(process.env.THREE_R160 || '../three-r160.cjs');
assert.equal(THREE.REVISION,'160');
const file='public/misfits/number-one-fan/game.js';
function fixture(root,opt) {
  const s=fs.readFileSync(root+'/'+file,'utf8');
  const house=s.slice(s.indexOf('const MAT = {'),s.indexOf('function buildStreet('));
  const cam=s.slice(s.indexOf('const camState = {'),s.indexOf('// ---------------- Annie'));
  const context={THREE,colliders:[],dynamics:[],houseCameraBlockers:[],Math,
     camera:new THREE.PerspectiveCamera(58,1,.1,600),player:{mesh:true,pos:new THREE.Vector3(),crawl:false},camYaw:0,camPitch:0.32,
     clamp:(x,l,h)=>Math.max(l,Math.min(h,x))};
  vm.createContext(context);
  vm.runInContext(house+'\n'+cam+'\n globalThis.build=buildHouse; globalThis.update=updateCamera; globalThis.start=startPushIn; globalThis.camState=camState;',context);
  const parent=new THREE.Group();context.build(parent,opt);parent.updateMatrixWorld(true);
  const H=opt.underworld?4.6:3;
  // Select actual pre-existing structure via dimensions/material placement, independent of new registration.
  const structure=parent.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry'&&
   ((o.position.y===H+0.05&&o.geometry.parameters.width===26)||
      o.geometry.parameters.height===H||
      o.position.z===10&&o.geometry.parameters.width===1.9));
  assert.equal(structure.length,16);
  const blockers=structure.map(o=>new THREE.Box3().setFromObject(o));
  return {context,parent,blockers};
}
const root=process.argv[2]||'candidate',a=fixture('baseline',{}),b=fixture(root,{});
const state=(o)=>[o.type,o.geometry?.type,o.geometry?.parameters,o.position.toArray(),o.rotation.toArray(),o.material?.color?.getHex(),o.material?.roughness,o.material?.metalness,o.castShadow,o.receiveShadow];
function signatures(f){const out=[];f.parent.traverse(o=>out.push(state(o)));return out}
test('all geometry, materials, transforms, collision bounds and dynamics count preserved',()=>{
 for(const opt of [{},{night:true},{underworld:true}]){
   const x=fixture('baseline',opt),y=fixture(root,opt);
   assert.deepEqual(signatures(x),signatures(y));
   assert.equal(JSON.stringify(x.context.colliders),JSON.stringify(y.context.colliders));
   assert.equal(x.context.dynamics.length,y.context.dynamics.length);
 }
});
const positions=[[-9.7,3.2],[-9.5,.5],[-6,0],[-1,.2],[0,6.5],[8,4.5],[9,-4],[-11.9,2],[.0,9.2]];
function aimFor(x,z,crawl){return new THREE.Vector3(x,crawl?.9:1.65,z)}
function crossing(origin,endpoint,boxes,pad=0){
 const direction=endpoint.clone().sub(origin),distance=direction.length();
 const ray=new THREE.Ray(origin,direction.normalize()),hit=new THREE.Vector3();
 return boxes.some(o=>{const box=o.clone().expandByScalar(pad);return !box.containsPoint(origin)&&ray.intersectBox(box,hit)&&hit.distanceTo(origin)<distance-1e-6});
}
function run(f,pose) {
 const c=f.context,{x,z,crawl,yaw,pitch,intro}=pose;
 c.player.pos.set(x,0,z); c.player.crawl=crawl;c.camYaw=yaw;c.camPitch=pitch;
 c.camera.position.set(0,2.2,16);c.camState.intro=0;
 if(intro)c.start(new THREE.Vector3(0,2.2,16));
 const witness=aimFor(x,z,crawl);
 const snapshots=[];
 for(let i=0;i<70;i++){
   c.update(.05);
   const p=c.camera.position.clone();
   snapshots.push({crossing:crossing(witness,p,f.blockers),padded:crossing(witness,p,f.blockers,.18),distance:p.distanceTo(witness)});
 }
 return snapshots;
}
for(const [label,opt] of [['ordinary',{}],['night',{night:true}],['underworld',{underworld:true}]]){
 test(label+': all sampled safe standing/crawling, pitch/yaw, follow and cinematic camera lines stay clear',()=>{
   const f=fixture(root,opt);let n=0,cross=0,pad=0,close=0,min=Infinity,max=0;
   for(const [x,z] of positions)for(const crawl of [false,true])for(const pitch of [.05,.32,1.1])for(let i=0;i<8;i++)for(const intro of [false,true]){
     const origin=aimFor(x,z,crawl);
     if(f.blockers.some(b=>b.clone().expandByScalar(.18).containsPoint(origin)))continue;
     const pose={x,z,crawl,pitch,yaw:i*Math.PI/4,intro};
     for(const s of run(f,pose)){n++;cross+=s.crossing;pad+=s.padded;close+=s.distance<.55;min=Math.min(min,s.distance);max=Math.max(max,s.distance)}
   }
   console.log(JSON.stringify({label,n,cross,pad,close,min,max}));
   assert.equal(cross,0);assert.equal(pad,0);
 });
}
test('outside house retains identical camera position and orientation',()=>{
 for(const pose of [{x:0,z:16,crawl:false,yaw:0,pitch:.32,intro:false},{x:16,z:0,crawl:true,yaw:1,pitch:.8,intro:true}]) {
  run(a,pose);run(b,pose);assert.ok(a.context.camera.position.distanceTo(b.context.camera.position)<1e-9);
  assert.ok(a.context.camera.quaternion.angleTo(b.context.camera.quaternion)<1e-6);
 }
});
test('room transition explicitly clears title-specific camera bounds',()=>{
 const s=fs.readFileSync(root+'/'+file,'utf8');
 assert.match(s.slice(s.indexOf('function clearWorld()'),s.indexOf('function sky(')),/houseCameraBlockers = \[\]/);
});
