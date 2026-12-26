import test from 'node:test';
import assert from 'node:assert/strict';
import {itemFor,createLoadoutSession,utilityAvailability,useUtility,utilityStatus,utilityGuide,companionGuardActive} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step} from '../public/the-don/game-core.js';
import {createAssetModel,animateAsset,disposeAsset,modelTriangleBudget} from '../public/the-don/arsenal-models.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';
import {frameDisplayModel} from '../public/the-don/arsenal-preview-frame.js';
import {Vector3} from '../public/casino-floor/three.module.js';

const quiet=s=>{s.drones=[];s.spawnCd=999;if(s.boss)s.boss.cool=999;s.enemyShots=[];};
function pulse(s,target,damage=20){
 const at=target==='ally'?s.ally:target==='beacon'?s.beacon:s.player;
 s.enemyShots.push({x:at.x,z:at.z,vx:0,vz:0,life:1,damage,target});
 step(s,0);
}
function deny(s,code){
 const before=JSON.stringify(s),r=utilityAvailability(s);
 assert.equal(r.code,code);assert.deepEqual(useUtility(s),{ok:false,reason:r.reason});
 assert.equal(JSON.stringify(s),before);
}
test('Bridge Guard has bounded activation, role isolation, and no objective or health change in all 18 chapter/role contexts',()=>{
 const item=itemFor('bridge-guard');
 assert.deepEqual([item.ready,item.domain,item.effect,item.charges,item.cooldown],['utility','Infantry','companion-guard',2,20]);
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const s=createRun(ep,role,'runner','bridge-guard');quiet(s);
  s.ally.hp=0;deny(s,'companion-down');s.ally.hp=88;
  s.ally.x=s.player.x+5.01;s.ally.z=s.player.z;deny(s,'companion-range');
  assert.match(utilityAvailability(s).hint,/Companion · E · 6 units/);
  s.ally.x=s.player.x+5;s.player.hp=0;deny(s,'player-down');s.player.hp=80;
  const untouched=()=>JSON.stringify({player:s.player,ally:s.ally,objects:s.objects,boss:s.boss,beacon:s.beacon,shield:s.shield,shieldActive:s.shieldActive,score:s.score,progress:s.progress,extraction:s.extraction});
  const before=untouched();assert.equal(useUtility(s).reason,'Companion guard active · 4s');assert.equal(untouched(),before);
  assert.equal(s.inventory.charges,1);assert.equal(utilityStatus(s).cooldown,20);
  assert.equal(utilityStatus(s).effectRemaining,4);assert.match(utilityGuide(s),/Half pulse damage · 4s/);
  deny(s,'cooldown');
  s.status='paused';const frozen=utilityStatus(s);step(s,.08);assert.deepEqual(utilityStatus(s),frozen);deny(s,'inactive');
  s.status='playing';s.time=4;assert.equal(companionGuardActive(s),false);assert.equal(utilityGuide(s),'');
  s.time=20;assert.ok(useUtility(s).ok);assert.equal(s.inventory.charges,0);
  s.time=40;deny(s,'empty');s.status='complete';deny(s,'inactive');
  const retry=createRun(ep,role,'runner','bridge-guard');assert.equal(retry.inventory.charges,2);assert.equal(retry.inventory.effect,null);
 }
 const data={};const session=createLoadoutSession({getItem:k=>data[k],setItem:(k,v)=>data[k]=v});
 assert.ok(session.equip('don','bridge-guard'));assert.equal(session.selection('ally'),'mender');
 assert.ok(session.equip('ally','caretaker'));assert.equal(session.selection('don'),'bridge-guard');
});
test('Only existing fictional companion pulse damage is halved, across all roles and difficulty levels',()=>{
 for(const role of ['don','ally'])for(const [difficulty,mult] of [['recruit',.45],['runner',.7],['killa',1]]){
  const s=createRun(EPISODES.find(e=>e.mode==='defend'),role,difficulty,'bridge-guard');quiet(s);
  assert.ok(useUtility(s).ok);
  // Move out of activation reach: the temporary fictional field follows only the companion.
  s.ally.x=s.player.x+9;s.ally.z=s.player.z;
  pulse(s,'ally');assert.equal(s.ally.hp,100-20*mult*.5);
  pulse(s,'player');assert.equal(s.player.hp,100-20*mult);
  pulse(s,'beacon');assert.equal(s.beacon.hp,100-20*mult);
  s.time=4;assert.equal(utilityStatus(s).effectRemaining,0);const hp=s.ally.hp;
  pulse(s,'ally');assert.equal(s.ally.hp,hp-20*mult);
  s.time=20;s.ally.x=s.player.x+3;s.ally.hp=1;assert.ok(useUtility(s).ok);
  pulse(s,'ally');assert.equal(s.ally.hp,0);assert.equal(s.inventory.effect,null);
  s.ally.hp=40;assert.equal(companionGuardActive(s),false);
  const standard=createRun(s.episode,role,difficulty,'harbor');quiet(standard);pulse(standard,'ally');
  assert.equal(standard.ally.hp,100-20*mult);
 }
});
test('Bridge Guard reuses original PBR shell and reduced asset with bounded animation and framing',()=>{
 const model=createAssetModel('bridge-guard');try{
  assert.deepEqual(modelTriangleBudget(model),{near:{triangles:176,meshes:11},far:{triangles:116,meshes:6}});
  for(const tier of ['near','far']){
   const group=model.userData[tier];
   for(const name of ['frame','shell','lens','core']){
    const node=group.getObjectByName('bridge-guard-'+name);
    assert.ok(node?.isMesh&&node.material.isMeshStandardMaterial);
   }
  }
  for(const time of [0,.4,1.9,4,0]){
   animateAsset(model,time);
   const hi=model.userData.near.userData.bridgeGuardCore,lo=model.userData.far.userData.bridgeGuardCore;
   assert.deepEqual(hi.scale.toArray(),lo.scale.toArray());assert.equal(hi.scale.y,1+.10*Math.sin(time*3));
  }
 }finally{disposeAsset(model)}
 const display=createDisplayModel('bridge-guard');try{
  for(let i=0;i<8;i++)for(const low of [false,true]){
   const angle=i*Math.PI/4,camera=frameDisplayModel(display,angle);
   display.pose(angle,low);display.root.updateMatrixWorld(true);let vertices=0;
   display.root.traverseVisible(node=>{
    if(!node.isMesh)return;
    const a=node.geometry.attributes.position;
    for(let j=0;j<a.count;j++){const v=new Vector3().fromBufferAttribute(a,j).applyMatrix4(node.matrixWorld).project(camera);assert.ok(v.toArray().every(x=>Number.isFinite(x)&&Math.abs(x)<=1));vertices++;}
   });assert.ok(vertices>0);
  }
 }finally{display.dispose()}
});
