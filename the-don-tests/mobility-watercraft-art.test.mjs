import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/casino-floor/three.module.js';
import {FLEET,begin,createMobility,stepMobility,useAux,toggleMobilityPause,auxiliaryControl} from '../public/the-don/mobility-core.js';
import {aircraft,createVehicleLOD,animateVehicleLOD,setVehicleLOD,vehicleModelBudget} from '../public/the-don/mobility-render.js';
import {createDisplayModel} from '../public/the-don/arsenal-display-model.js';

const cases={
 tideglide:{parts:['skirt','deck','bridge','windscreen','bow-stripe','rescue-band','left-rotor-mount','right-rotor-mount','left-rotor-halo','right-rotor-halo'],emblems:['left-rotor-emblem','right-rotor-emblem'],standard:[792,7],parentDetailed:1768,detailed:[1044,24],reduced:[300,14]},
 deepwatch:{parts:['hull','observation-jewel','bridge-crest','rescue-lantern','left-relief-fin','right-relief-fin','left-rescue-stripe','right-rescue-stripe','stern-collar','stern-halo'],emblems:['stern-emblem'],standard:[840,8],parentDetailed:2516,detailed:[1268,20],reduced:[284,12]}
};
const bounds=node=>new Box3().setFromObject(node);
const size=node=>bounds(node).getSize(new Vector3());
const count=({triangles,meshes})=>[triangles,meshes];
function dispose(root){
 const resources=new Set();root.traverse(n=>{if(n.isMesh){resources.add(n.geometry);resources.add(n.material)}});
 for(const resource of resources)resource.dispose();
}
test('Tideglide and Deepwatch original relief art shares the operation and locker PBR geometry with bounded budgets',()=>{
 const sizes={};
 for(const [id,cfg] of Object.entries(cases)){
  const craft=FLEET.find(c=>c.id===id),legacy=aircraft(craft),root=createVehicleLOD(craft),display=createDisplayModel(id);
  try{
   const {high,low,budgets}=root.userData;
   assert.deepEqual(count(vehicleModelBudget(legacy)),cfg.standard);
   assert.equal(legacy.getObjectByName(id+'-'+cfg.parts[0]),undefined);
   assert.deepEqual(count(budgets.detailed),cfg.detailed,id);
   assert.deepEqual(count(budgets.reduced),cfg.reduced,id);
   assert.ok(budgets.detailed.triangles<cfg.parentDetailed*.65,id);
   assert.ok(budgets.reduced.triangles<=350&&budgets.reduced.triangles<budgets.detailed.triangles*.4,id);
   sizes[id]=[];
   for(const [reduced,tier] of [[false,high],[true,low]]){
    sizes[id].push(size(tier).toArray());
    for(const suffix of cfg.parts){
     const node=tier.getObjectByName(id+'-'+suffix);
     assert.ok(node?.isMesh&&node.material.isMeshStandardMaterial,id+' '+suffix);
     assert.ok(size(node).toArray().every(v=>Number.isFinite(v)&&v>0),suffix);
     assert.ok(node.geometry.attributes.normal.array.every(Number.isFinite),suffix);
    }
    const find=suffix=>tier.getObjectByName(id+'-'+suffix);
    const touching=(a,b)=>assert.ok(bounds(find(a)).intersectsBox(bounds(find(b))),id+' '+a+' meets '+b);
    if(id==='tideglide'){
     touching('skirt','deck');touching('deck','bridge');touching('bridge','windscreen');
     for(const side of ['left','right']){touching('deck',side+'-rotor-mount');touching(side+'-rotor-mount',side+'-rotor-halo');}
     assert.ok(find('left-rotor-halo').position.x<0&&find('right-rotor-halo').position.x>0);
    }else{
     touching('hull','observation-jewel');touching('hull','bridge-crest');touching('bridge-crest','rescue-lantern');
     touching('hull','stern-collar');touching('stern-collar','stern-halo');
     for(const side of ['left','right']){touching('hull',side+'-relief-fin');touching('hull',side+'-rescue-stripe');}
     assert.ok(find('observation-jewel').position.z<0&&find('stern-halo').position.z>0);
    }
    assert.deepEqual(tier.userData.spin.map(n=>n.name),cfg.emblems.map(n=>id+'-'+n));
    for(const suffix of cfg.emblems){
     const emblem=find(suffix);
     assert.equal(emblem.userData.spinAxis,'z');
     assert.equal(emblem.children.length,2);
     const halo=find(suffix.replace('emblem','halo'));
     assert.equal(emblem.position.x,halo.position.x);assert.equal(emblem.position.y,halo.position.y);
     assert.ok(Math.abs(emblem.position.z-halo.position.z)<.08);
     assert.ok(size(emblem).x<size(halo).x&&size(emblem).y<size(halo).y);
    }
    display.pose(.7,reduced);
    const shown=reduced?display.root.userData.low:display.root.userData.high;
    assert.deepEqual(display.budget(reduced),vehicleModelBudget(tier));
    for(const suffix of [...cfg.parts,...cfg.emblems])assert.ok(shown.getObjectByName(id+'-'+suffix));
    setVehicleLOD(root,reduced?'reduced':'detailed',0);assert.ok(tier.visible);
   }
   for(const time of [0,.17,1.2,.17,0]){
    animateVehicleLOD(root,time);
    for(let i=0;i<cfg.emblems.length;i++){
     const a=high.userData.spin[i],b=low.userData.spin[i];
     assert.deepEqual(a.position.toArray(),b.position.toArray());
     assert.deepEqual(a.rotation.toArray(),b.rotation.toArray());
     assert.equal(a.rotation.z,time*9);
    }
   }
  }finally{dispose(legacy);dispose(root);display.dispose();}
 }
 for(let i=0;i<2;i++){
  assert.ok(sizes.deepwatch[i][2]>sizes.tideglide[i][2]*1.25,'explorer is longer');
  assert.ok(sizes.tideglide[i][0]>sizes.deepwatch[i][0]*.95,'surface craft broad footprint');
 }
});

test('watercraft maintain all 36 chapter/role arcade contexts, depth/surface movement, both auxiliary modes and pause',()=>{
 for(const id of Object.keys(cases))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(id,role,episode)),origin={...s.player};
  assert.deepEqual([s.craft.id,s.role,s.episode,s.gates.length,s.support],[id,role,episode,5,null]);
  assert.equal(s.craft.kind,id==='tideglide'?'surface':'sub');
  assert.equal(auxiliaryControl(s).label,id==='tideglide'?'Rescue beacon':'Survey pulse');
  stepMobility(s,.05,{x:.3,y:.6,power:.4,aux:true});
  assert.ok(s.player.x>origin.x&&s.player.z<origin.z);
  if(id==='tideglide')assert.equal(s.player.y,origin.y);else assert.ok(s.player.y>origin.y);
  assert.equal(s.auxUses,1);assert.equal(s.auxMode,'primary');assert.equal(useAux(s,'rescue'),false);
  assert.ok(auxiliaryControl(s).disabled);
  const frozen=JSON.stringify(s);toggleMobilityPause(s);stepMobility(s,.05,{x:1,y:1,aux:true});
  assert.equal(JSON.stringify({...s,status:'playing'}),frozen);
  toggleMobilityPause(s);
  for(let i=0;i<41;i++)stepMobility(s,.05);
  assert.equal(useAux(s,'rescue'),true);assert.equal(s.auxUses,2);
  assert.equal(s.auxMode,id==='deepwatch'?'rescue':'primary');
 }
});
