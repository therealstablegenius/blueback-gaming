import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import * as THREE from '../../engine/axiom/node_modules/three/build/three.module.js';
const parent='316eae2f8dfe12e092b675e06be32b7b5852eeca', root='axiom0-casino/floor/';
const source=name=>readFileSync(root+name,'utf8');
const before=execFileSync('git',['show',parent+':'+root+'flight-school-hangar.js'],{encoding:'utf8'});
const after=source('flight-school-hangar.js');
// The assembled build copies the npm Three module to the floor. In this
// narrow Node probe only, bind the same release as an explicit dependency.
function module(source,names,bindings){
 const code=source.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
 return new Function(...Object.keys(bindings),code+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings));
}
const ap=module(source('kmkc-airport.js'),['KMKC','RUNWAYS'],{THREE});
const company=module(source('howard-rice-aerospace.js'),['AEROSPACE_COMPANY','airportByCity'],{THREE,KMKC:ap.KMKC,KMKC_RUNWAYS:ap.RUNWAYS});
const build=s=>module(s,['buildFlightSchoolHangar','FLIGHT_SCHOOL_HANGARS'],{THREE,AEROSPACE_COMPANY:company.AEROSPACE_COMPANY});
function probe(T,airportByCity,oldBuild,newBuild,oldHangars,newHangars){
 let checks=0;const pass=(ok,why)=>{checks++;if(!ok)throw Error(why);};
 const near=(a,b)=>Math.abs(a-b)<2e-4;const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const cities=['kcmo','stl','chicago','okc'];const rows=[];
 for(const city of cities){
  const ap=airportByCity(city),c={x:123.25,z:-45.75};const ground=(ap.field.elevationM??ap.field.altM??230)-225;
  const opts={base:225,boards:{lessonLines:['lesson'],fleetLines:['fleet'],tierLines:['tier']},parked:[{tail:'SIM-A'},{tail:'SIM-B',personal:true}]};
  function make(build,hangars){
    const world=new T.Scene();const h=build(world,{toMeters(lat,lon){pass(lat===hangars[city].lat&&lon===hangars[city].lon,'anchor '+city);return c;}},ap,opts);
    world.updateMatrixWorld(true);return h;
  }
  const a=make(oldBuild,oldHangars),b=make(newBuild,newHangars);
  const one=(h,n)=>{const o=h.group.getObjectByName(n);pass(!!o,'object '+n);return o;};
  const meshList=h=>h.group.children.filter(x=>x.isMesh&&(x.name.startsWith('hangar')||x.name.startsWith('wall board')));
  const localBox=o=>{const B=new T.Box3().setFromObject(o,true);return B.translate(new T.Vector3(-c.x,-ground,-c.z));};
  const shape=o=>{const B=localBox(o);return [...B.min.toArray(),...B.max.toArray()].map(x=>+x.toFixed(3));};
  const matches=(got,exp,n)=>pass(got.every((v,i)=>near(v,exp[i])),n+' '+city+' '+got.join(','));
  const roof0=one(a,'hangar arched roof'),roof1=one(b,'hangar arched roof');
  matches(shape(roof0),[-21.5,7,-35,21.5,28.5,7],'old roof');
  matches(shape(roof1),[-21,7,-14.5,21,11.78,14.5],'new roof');
  for(const [n,side] of [['hangar west wall',-1],['hangar east wall',1]]){
   matches(shape(one(b,n)),side===-1?[-21,0,-14.5,-20,7,14.5]:[20,0,-14.5,21,7,14.5],n);
   pass(!near(localBox(one(a,n)).min.z,-14.5),'old wall mismatch');
  }
  matches(shape(one(b,'hangar west jamb')),[-21,0,13.5,-15,7,14.5],'west jamb');
  matches(shape(one(b,'hangar east jamb')),[15,0,13.5,21,7,14.5],'east jamb');
  const trim=one(b,'hangar door gold trim');matches(shape(trim),[-15,6.4,13.5,15,7,14.5],'lintel');
  const gable=one(b,'hangar front gable');const backGable=one(b,'hangar back gable');
  matches(shape(gable),[-21,7,14.5,21,11.6,14.5],'front cap');
  matches(shape(backGable),[-21,7,-14.5,21,11.6,-14.5],'rear cap');
  const ray=new T.Raycaster(),dir=new T.Vector3(0,0,-1);let blockedOld=0,blockedNew=0;
  for(const x of [-14,-7,0,7,14])for(const y of [.5,2,5.5]){
   ray.set(new T.Vector3(c.x+x,ground+y,c.z+16.5),dir);ray.near=0;ray.far=3.6;
   if(ray.intersectObjects(meshList(a),false).length)blockedOld++;
   if(ray.intersectObjects(meshList(b),false).length)blockedNew++;
  }
  pass(blockedOld===15&&blockedNew===0,'front approach '+blockedOld+'/'+blockedNew);
  const sign=one(b,'hangar sign'),S=localBox(sign);
  pass(near(S.min.z,localBox(gable).max.z),'sign contact');
  let signSupport=0;for(const x of [-11.9,0,11.9])for(const y of [7.21,9.99]){
    ray.set(new T.Vector3(c.x+x,ground+y,c.z+14.8),dir);ray.far=.5;
    if(ray.intersectObject(gable,false).length)signSupport++;
  }
  pass(signSupport===6,'sign gable supports '+signSupport);
  const rear=one(b,'hangar back wall');let boardContacts=0,oldBoardContacts=0;
  for(const k of ['lesson','fleet','tiers']){
   const p=one(a,'wall board: '+k),q=one(b,'wall board: '+k);
   const A=localBox(p),B=localBox(q),W=localBox(rear);
   if(near(A.min.z,W.max.z))oldBoardContacts++;
   if(near(B.min.z,W.max.z))boardContacts++;
   pass(near(A.min.x,B.min.x)&&near(A.max.x,B.max.x)&&near(A.min.y,B.min.y)&&near(A.max.y,B.max.y),'board unchanged width/elevation');
   pass(B.min.x>=W.min.x&&B.max.x<=W.max.x&&B.min.y>=W.min.y&&B.max.y<=W.max.y,'board fits rear');
  }
  pass(oldBoardContacts===0&&boardContacts===3,'board supports');
  pass(same(a.colliders,b.colliders)&&same(a.desk,b.desk)&&same(a.door,b.door)&&same(a.hangar,b.hangar),'unchanged collision and interactions');
  for(const [x,z] of [[c.x,c.z+15],[c.x-10,c.z+10],[c.x,c.z+80],[c.x,c.z]]){
   for(const key of ['zoneAt','doorAt','deskAt'])pass(a[key](x,z)===b[key](x,z),'zone parity '+key);
  }
  pass(same(a.parked.map(p=>[p.name,...p.position.toArray()]),b.parked.map(p=>[p.name,...p.position.toArray()])),'parked aircraft parity');
  pass(same(a.boards,b.boards)&&same(a.setBoards({tierLines:['updated']}),b.setBoards({tierLines:['updated']})),'board data parity');
  const truckA=one(a,'school fuel truck'),truckB=one(b,'school fuel truck');const states=new Set();
  for(let i=0;i<4800;i++){
   const env={fuelRequest:i===0,windKt:i%23,windDirDeg:i%360};
   const pa=a.update(1/60,env),pb=b.update(1/60,env);states.add(pb.truckState);
   pass(same(pa,pb)&&same(truckA.position.toArray(),truckB.position.toArray())&&near(truckA.rotation.y,truckB.rotation.y),'existing update parity');
  }
  pass(states.size===4,'complete fuel cycle '+[...states].join(','));
  const tris=h=>meshList(h).reduce((n,x)=>n+(x.geometry.index?.count??x.geometry.attributes.position.count)/3,0);
  pass(tris(a)===180&&tris(b)===282,'asset triangle budget');
  pass(meshList(a).length===10&&meshList(b).length===13,'asset object budget');
  rows.push({city,field:ap.field.id,roofBefore:shape(roof0),roofAfter:shape(roof1),thresholdBlockedBefore:blockedOld,thresholdBlockedAfter:blockedNew,boardContactsBefore:oldBoardContacts,boardContactsAfter:boardContacts,signSupportSamples:signSupport,assetMeshesBefore:meshList(a).length,assetMeshesAfter:meshList(b).length,trianglesBefore:tris(a),trianglesAfter:tris(b),fuelStates:[...states]});
 }
 return {checks,rows};
}
test('only the shell and wall board location/comments change; interaction tail unchanged',()=>{
 const prefix='  // Hangar: 40 m wide', newPrefix='  // Original fictional school hangar:', end='  if (signTex)';
 const oldSuffix=before.slice(before.indexOf(end,before.indexOf(prefix)));
 const newSuffix=after.slice(after.indexOf(end,after.indexOf(newPrefix)));
 assert.equal(before.slice(0,before.indexOf(prefix)),after.slice(0,after.indexOf(newPrefix)));
 assert.equal(newSuffix,oldSuffix.replace('const m = box(9, 4.5, 0.3, x, groundY + 3.4, c.z + 13.4,','const m = box(9, 4.5, 0.3, x, groundY + 3.4, c.z - 13.35,').replace('// Inside the door line: the DESK and the WALL BOARDS.','// DESK remains at the original position; the boards now mount to the rear wall.'));
 assert.equal(source('howard-rice-aerospace.js'),execFileSync('git',['show',parent+':'+root+'howard-rice-aerospace.js'],{encoding:'utf8'}));
 assert.equal(source('kmkc-airport.js'),execFileSync('git',['show',parent+':'+root+'kmkc-airport.js'],{encoding:'utf8'}));
 assert.equal(THREE.REVISION,'170');
});
test('four actual hangars: clear threshold, envelope, attachment and existing update parity',()=>{
 const a=build(before),b=build(after);
 const run=(candidate)=>probe(THREE,company.airportByCity,a.buildFlightSchoolHangar,candidate.buildFlightSchoolHangar,a.FLIGHT_SCHOOL_HANGARS,candidate.FLIGHT_SCHOOL_HANGARS);
 const report=run(b);assert.equal(report.checks,19448);console.log(JSON.stringify(report,null,2));
 assert.throws(()=>run(a),/new roof/); // reintroducing original geometry must fail
});
