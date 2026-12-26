import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T, DonCharacterFactory, HumanScaleHangarScene, HumanScaleCameraRig,
  CaveSectorGenerator, createTransformingCraft, WingmanFormationController, fitMetricAsset, CameraToggleController} from '../public/the-don/DonWorldModules.js';
import {newRun, changeDomain, step, rescue} from '../tools/don-preview/course.js';
import {gradeRun} from '../tools/don-preview/rank.js';
const near=(a,b,eps=1e-4)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
const size=obj=>new T.Box3().setFromObject(obj,true).getSize(new T.Vector3());

for(const reduced of [false,true]){
 test('metric launch bay, flight, steering and symmetry, reduced='+reduced,()=>{
  const scene=new T.Scene();
  const hangar=new HumanScaleHangarScene(scene,{reduced});
  assert.equal(hangar.crew.length,3);
  for(const c of hangar.crew)near(size(c.mesh).y,1.82);
  const bay=size(hangar.group);
  near(bay.x,32);near(bay.y,14);near(bay.z,44);
  const doors=hangar.group.getObjectByName('Personnel doors'),matrix=new T.Matrix4();
  let panels=0;
  for(let i=0;i<doors.count;i++){
   doors.getMatrixAt(i,matrix);
   const scale=new T.Vector3().setFromMatrixScale(matrix);
   if(Math.abs(scale.y-4)<.001&&Math.abs(scale.z-2.6)<.001)panels++;
  }
  assert.equal(panels,4);
  const lead=new WingmanFormationController(scene,{reduced,reducedMotion:true});
  const craft=createTransformingCraft({reduced});
  assert.equal(lead.craftGroup.visible,false);
  near(size(lead.craftGroup).x,8.4);near(size(lead.craftGroup).z,11);
  scene.add(craft.mesh);
  lead.setEnabled(true);
  craft.mesh.position.set(4,1.35,20);
  craft.mesh.scale.setScalar(.4);
  for(let i=0;i<120;i++){
   craft.mesh.position.z-=.7;
   lead.update(craft.mesh,null,1/60);
  }
  near(lead.craftGroup.position.x,10.5);near(lead.craftGroup.position.y,3.15);
  near(lead.craftGroup.position.z,craft.mesh.position.z-14);
  near(lead.craftGroup.rotation.z,0);
  for(const domain of ['air','sub','ground']){
    craft.setDomain(domain);
    craft.update(.02,30,1,-1);
    assert.equal(craft.mesh.userData.domain,domain);
    craft.mesh.updateMatrixWorld(true);
    craft.mesh.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
  const seated=DonCharacterFactory.createCharacter({seated:true,reduced});
  const rotations=()=>{let r=[];seated.mesh.traverse(o=>r.push(...o.quaternion.toArray()));return r};
  const before=rotations();seated.updateSteering(.85,.5);
  assert.notDeepEqual(rotations(),before);
 });
}

test('first frame and mode changes do not drift from an old world origin',()=>{
 const rig=new HumanScaleCameraRig(new T.PerspectiveCamera(60,1.5,.1,100));
 const obj=new T.Group();obj.position.set(520,20,-840);
 rig.update(obj,'air',.01);
 near(rig.camera.position.z,-826.5);
 const c=new CameraToggleController(rig,null,{keyboardTarget:null});
 c.pollGamepad({armed:true,edges:[3]});c.pollGamepad({armed:true,edges:[]});
 assert.equal(rig.mode,'cockpit');
 rig.update(obj,'air',0);near(rig.camera.position.z,-841.1);
 c.dispose();
});

test('metric loader validates axis and scale, accounts for a displaced origin',()=>{
 const root=new T.Mesh(new T.BoxGeometry(1,2,3));
 root.position.y=-6;
 fitMetricAsset(root,{axis:'z',targetMeters:11});
 near(size(root).z,11);near(new T.Box3().setFromObject(root).min.y,0);
 assert.throws(()=>fitMetricAsset(root,{axis:'t'}),RangeError);
 assert.throws(()=>fitMetricAsset(new T.Group()),RangeError);
 assert.throws(()=>fitMetricAsset(root,{targetMeters:0}),RangeError);
});

const sector=()=>new CaveSectorGenerator(new T.Scene(),{startZ:48,spacing:52,segmentCount:8,amplitude:11,centerY:6.5,rise:2.5});
test('twin lamps and 18 m ring centerlines, active gate, freeze on clear',()=>{
 const cave=sector(),cp=cave.checkpoints[0],headlights=CaveSectorGenerator.attachVehicleHeadlights(new T.Group());
 near(cp.mesh.geometry.parameters.radius*2,18);
 assert.equal(cave.checkpoints[7].position.z,-412);
 cave.update(.25);const angle=cp.mesh.rotation.z;cave.setCleared(0);cave.update(.5);
 near(angle,cp.mesh.rotation.z);
 assert.equal(headlights.rig.children.filter(a=>a.isSpotLight&&a.target.position.z<a.position.z).length,2);
 headlights.setLightsOn(false);assert.equal(headlights.rig.visible,false);
});

test('misses retry the same ring, rescue restores reserve and prevents a top rank',()=>{
 const s=newRun(),g=sector().checkpoints;
 s.z=-47;s.x=17;s.speed=24;s.reserve=20;
 step(s,g,0,0,.1);assert.equal(s.misses,1);assert.equal(s.cleared,0);
 const prior=s.reserve;rescue(s,g);near(s.reserve,prior+45);assert.equal(s.power,50);
 assert.equal(gradeRun(10,100,s.rescued),'B');
 assert.deepEqual([[38.25,50],[45,30],[56.25,15],[60,10]].map(([t,r])=>gradeRun(t,r,false)),['S+','S','A','B']);
});

test('all modes can complete the course without rescue, including transitions',()=>{
 for(const type of ['air','sub','ground','mixed']){
   const s=newRun(type==='mixed'?'air':type),g=sector().checkpoints;
   for(let i=0;i<2500&&!s.done;i++){
     if(type==='mixed'&&i%180===0)changeDomain(s,['air','sub','ground'][(i/180)%3]);
     const p=g[s.cleared].position;
     const dir=T.MathUtils.clamp((p.x-s.x)/5,-1,1);
     step(s,g,dir,0,1/60);
   }
   assert.ok(s.done,type);assert.equal(s.cleared,8);assert.equal(s.misses,0);
   const final={...s};step(s,g,1,1,1);rescue(s,g);assert.deepEqual(s,final);
 }
});
