import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {createCommsManager,formatTime,calculateGrade,summarizeOperation,shareIntent} from '../public/the-don/DonHudExtensions.js';
import {createRankNavigator} from '../public/the-don/DonHudControls.js';
import {createCharacter,updateSteeringPose,setSeatedPose} from '../public/the-don/DonCharacterFactory.js';
import {normalizeHumanScale,measureObject,mountPlayerInCockpit} from '../public/the-don/PlayerScaleManager.js';
import {normalizeMetricAsset} from '../public/the-don/FullScaleAssetLoader.js';
import {HumanScaleCameraRig} from '../public/the-don/HumanScaleCameraRig.js';
import {createVehicleLOD,attachPilot} from '../public/the-don/mobility-render.js';
import {FLEET,fleetFor,createMobility,begin,useAux} from '../public/the-don/mobility-core.js';
const approx=(a,b,tol=.003)=>assert.ok(Math.abs(a-b)<=tol,a+' != '+b);
test('both roles narrate launch, cave, domain and high pace on simulation time',()=>{
 for(const role of ['Fly with The Don','Play as The Don']){
  const shown=[];const m=createCommsManager({show:v=>shown.push(v),voiceAvailable:()=>true});
  m.init(role,'ground');
  const t={reservePct:100,vehicleMode:'ground',sector:'Cave sector',pace:90,maxPace:100};
  m.update({...t,elapsedSeconds:1});m.update({...t,elapsedSeconds:100,isPaused:true});
  assert.equal(shown.length,1);assert.match(shown[0].sender,/THE DON/);
  for(const time of [5.3,10.6,16,22])m.update({...t,elapsedSeconds:time});
  assert.deepEqual(shown.map(v=>v.key),['launch','cave','modeGround','highPace']);
  m.trigger('complete',{force:true,missed:1});assert.equal(shown.at(-1).key,'completeMissed');assert.equal(m.snapshot().pending.length,0);
 }
});
test('low reserve preempts, rearms only after recovery and cooldown; voice disable cancels',()=>{
 const a=[];let cancels=0;const m=createCommsManager({show:v=>a.push(v),cancel:()=>cancels++,voiceAvailable:()=>true});
 m.init('don','sub');m.update({reservePct:0,elapsedSeconds:1});assert.equal(a.at(-1).key,'lowReserve');
 m.update({reservePct:10,elapsedSeconds:15});assert.equal(a.filter(x=>x.warning).length,1);
 m.update({reservePct:36,elapsedSeconds:16});m.update({reservePct:19,elapsedSeconds:17});assert.equal(a.filter(x=>x.warning).length,2);
 const count=cancels;m.setVoiceEnabled(false);assert.ok(cancels>count);assert.equal(m.voiceEnabled,false);
 m.reset();assert.equal(m.snapshot().active,null);
});
test('time rollover, actual gate-based grades, PB keys and valid X composer',()=>{
 assert.equal(formatTime(59.96),'01:00.0');assert.equal(formatTime(74.8),'01:14.8');
 const db=new Map(),store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const d={role:'don',craftId:'zephyr',craftName:'Zephyr',vehicleMode:'air',sector:'Sky',elapsedSeconds:20,parSeconds:30,reservePct:80,totalGates:5,cleared:5};
 const first=summarizeOperation(d,store);assert.equal(first.grade,'S+');assert.equal(first.isNewRecord,true);
 assert.equal(summarizeOperation(d,store).isNewRecord,false);
 assert.equal(summarizeOperation({...d,craftId:'aster'},store).isNewRecord,true);
 assert.equal(summarizeOperation({...d,elapsedSeconds:10,cleared:4},store).grade,'C');
 assert.equal(summarizeOperation({...d,elapsedSeconds:10,cleared:4},store).isNewRecord,false);
 assert.equal(calculateGrade({...d,rescueUsed:true}).grade,'B');
 const intent=new URL(shareIntent(first));assert.equal(intent.pathname,'/intent/tweet');assert.match(intent.searchParams.get('text'),/5\/5/);
});
test('gamepad focus wraps and A edge invokes one action',()=>{
 let active=null,clicks=0,now=0;const buttons=Array.from({length:3},()=>({focus(){active=this},click(){clicks++}}));
 const n=createRankNavigator({getButtons:()=>buttons,getActive:()=>active,now:()=>now});
 buttons[0].focus();n.navigate({edges:[15]});assert.equal(active,buttons[1]);
 n.navigate({edges:[0]});n.navigate({edges:[]});assert.equal(clicks,1);
 n.navigate({edges:[14]});n.navigate({edges:[14]});assert.equal(active,buttons[2]);
 now=300;n.navigate({x:1});assert.equal(active,buttons[0]);n.navigate({x:1});assert.equal(active,buttons[0]);
});
test('procedural standing characters are exactly 1.82m, feet grounded, real seated pivots and steering',()=>{
 for(const detail of ['detailed','reduced'])for(const don of [true,false]){
  const c=createCharacter({seated:false,detail,don}),root=c.mesh;
  approx(measureObject(root).size.y,1.82);approx(measureObject(root).box.min.y,0);
  const anchor=new T.Group();mountPlayerInCockpit(root,anchor,{pose:r=>setSeatedPose(r,true)});
  approx(root.userData.normalizedStandingHeight,1.82);
  approx(root.userData.legs[0].hip.rotation.x,-Math.PI/2);approx(root.userData.legs[0].knee.rotation.x,Math.PI/2);
  const before=root.userData.arms[0].shoulder.rotation.x;c.updateSteering(1,.6);assert.notEqual(root.userData.arms[0].shoulder.rotation.x,before);
  assert.notEqual(root.userData.arms[0].shoulder.rotation.x,root.userData.arms[1].shoulder.rotation.x);
 }
});
test('GLB normalizer converts both centimetre giants and tiny avatars, keeps aspect ratio and grounds feet',()=>{
 for(const scale of [.01,100]){
  const o=new T.Mesh(new T.BoxGeometry(.5,1.7,.3));o.scale.setScalar(scale);o.position.y=5;
  normalizeMetricAsset(o);approx(measureObject(o).size.y,1.82);approx(measureObject(o).box.min.y,0);
  approx(measureObject(o).size.x/measureObject(o).size.y,.5/1.7);
 }
 const v=new T.Mesh(new T.BoxGeometry(1,1,2));normalizeMetricAsset(v,{axis:'z',targetMeters:11});approx(measureObject(v).size.z,11);
 assert.throws(()=>normalizeMetricAsset(v,{targetMeters:0}),TypeError);assert.throws(()=>normalizeMetricAsset(new T.Group()),RangeError);
});
test('all 21 hulls have full-scale riders except UAV; metric rover, fighters, and sub dome',()=>{
 for(const c of FLEET){
  const model=createVehicleLOD(c),{size}=model.userData.sizing;
  const pilot=attachPilot(model,c,true,true);
  if(c.id==='kite')assert.equal(pilot,null);else{approx(pilot.height,1.82);assert.ok(pilot.model.userData.arms.length===2)}
  if(c.kind==='land'){approx(size.x,2);approx(size.y,1.75);approx(size.z,4.6)}
  if(c.id!=='kite'&&['jet','delta'].includes(c.style)){approx(size.z,11);approx(measureObject(model.userData.high.getObjectByName('cockpit-canopy')).size.x,1.1)}
  if(c.kind==='sub'){approx(size.z,6.5);const dome=model.userData.high.getObjectByName('cockpit-dome');assert.ok(dome.material.transparent);approx(dome.material.opacity,.35)}
 }
});
test('camera is metric, faces actual -Z, snaps on view switch and respects vehicle-independent scale',()=>{
 const camera=new T.PerspectiveCamera(90,1,1,500),rig=new HumanScaleCameraRig(camera),v=new T.Group();
 v.position.set(5,3,-30);v.scale.setScalar(100);
 rig.setMode('chase');rig.update(v,'ground',.016,1);approx(camera.position.z,-23.2);approx(camera.position.y,5.6);approx(camera.fov,66);
 rig.toggleView();rig.update(v,'ground',.016,0,{floorY:0});approx(camera.position.y,4.22);approx(camera.position.z,-30);
 assert.ok(camera.getWorldDirection(new T.Vector3()).z<-.99);approx(camera.near,.1);
 rig.toggleView();rig.update(v,'sub',.016,0);approx(camera.position.z,-20.5);approx(camera.fov,62);
});
test('only actual rescue beacon use counts as rescue',()=>{
 const s=begin(createMobility('deepwatch'));assert.equal(s.rescueUsed,false);useAux(s);assert.equal(s.rescueUsed,false);assert.equal(useAux(s,'rescue'),false);s.auxCooldown=0;assert.ok(useAux(s,'rescue'));assert.equal(s.rescueUsed,true);
});

test('a 100x imported craft parent cannot shrink or grow a mounted pilot',()=>{
 const craft=new T.Group();craft.scale.setScalar(100);const anchor=new T.Group();craft.add(anchor);
 const root=createCharacter({seated:false,detail:'reduced'}).mesh;
 mountPlayerInCockpit(root,anchor,{pose:r=>setSeatedPose(r,true)});
 approx(root.userData.normalizedStandingHeight,1.82);approx(root.getWorldScale(new T.Vector3()).y,root.scale.y*100);
 setSeatedPose(root,false);approx(measureObject(root).size.y,1.82);
});
