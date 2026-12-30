import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

// Real pinned Three.js and exact original model implementations. Only the GPU
// constructor and resize observer are replaced in this CPU-geometry test.
const tmp=mkdtempSync(join(tmpdir(),'bb-wind-link-'));
const assetNames=['practice3d-models.js','motor-pool.js','cdl-rig-view.js','i70-fleet.js','i70-bike.js','i70-car.js','i70-light.js','i70-vehicle.js','cdl-training-core.js'];
let fixture;
try{
 writeFileSync(join(tmp,'package.json'),'{"type":"module"}');
 for(const file of assetNames)cpSync(new URL('../axiom0-casino/floor/'+file,import.meta.url),join(tmp,file));
 cpSync(new URL(import.meta.resolve('three')),join(tmp,'three.module.js'));
 const real=await import(pathToFileURL(join(tmp,'three.module.js')));
 assert.equal(real.REVISION,'170');
 const {model}=await import(pathToFileURL(join(tmp,'practice3d-models.js')));
 const source=readFileSync(new URL('./wind-turbine/wind-room.js',import.meta.url),'utf8');
 const core=await import(new URL('./wind-turbine/wind-core.js',import.meta.url));
 const begin=source.indexOf('const mat='),end=source.indexOf('function resize()');
 assert(begin>=0&&end>begin);
 const THREE={...real,WebGLRenderer:class{setPixelRatio(){}}};
 const body='let scene,camera,renderer,rotor,lamp,marker,observer;\n'+source.slice(begin,end)+'\nbuild();return {scene,rotor};';
 const build=new Function('THREE','model','MODEL','canvas','devicePixelRatio','ResizeObserver','resize',body);
 const {scene,rotor}=build(THREE,model,core.MODEL,{},1,class{observe(){}},()=>{});
 const turbine=rotor.parent;
 const nacelle=turbine.children.find(x=>x.geometry?.type==='BoxGeometry');
 const hub=rotor.children.find(x=>x.geometry?.type==='SphereGeometry');
 const blades=rotor.children.filter(x=>x.geometry?.type==='ExtrudeGeometry');
 const shaft=scene.getObjectByName('wind-rotating-shaft'),collar=scene.getObjectByName('wind-stationary-collar');
 fixture={real,scene,rotor,turbine,nacelle,hub,blades,shaft,collar};
}finally{rmSync(tmp,{recursive:true,force:true});}
const {real,scene,rotor,turbine,nacelle,hub,blades,shaft,collar}=fixture;
const eps=1e-7, vec=new real.Vector3();
function extrema(mesh,axis='z'){
 const a=mesh.geometry.attributes.position;let lo=Infinity,hi=-Infinity;
 for(let i=0;i<a.count;i++){vec.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);lo=Math.min(lo,vec[axis]);hi=Math.max(hi,vec[axis]);}
 return [lo,hi];
}
function radial(mesh,center){
 const a=mesh.geometry.attributes.position;let lo=Infinity,hi=-Infinity;
 for(let i=0;i<a.count;i++){vec.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);const r=Math.hypot(vec.x-center.x,vec.y-center.y);lo=Math.min(lo,r);hi=Math.max(hi,r);}
 return [lo,hi];
}
test('authored linkage bridges the actual hub-to-nacelle front gap and sits inside hub',()=>{
 scene.updateMatrixWorld(true);
 assert.equal(blades.length,3);
 const face=extrema(nacelle)[0],hubBack=extrema(hub)[1],gap=face-hubBack;
 console.log('WIND_LINKAGE_BASELINE',JSON.stringify({three:real.REVISION,face,hubBack,gap,bladeClearance:face-Math.max(...blades.map(b=>extrema(b)[1]))}));
 assert(gap>.004&&gap<.005,'expected preserved original positive separation');
 assert(shaft,'rotating physical display bridge is absent');assert.equal(shaft.parent,rotor);
 assert(collar,'stationary bearing surround is absent');assert.equal(collar.parent,turbine);
 const [front,back]=extrema(shaft);
 assert(Math.abs(face-back)<=eps,'shaft face must meet original nacelle front');
 const vertices=shaft.geometry.attributes.position;
 let seated=0;
 for(let i=0;i<vertices.count;i++){
  vec.fromBufferAttribute(vertices,i).applyMatrix4(shaft.matrixWorld);
  if(Math.abs(vec.z-front)>eps)continue;
  hub.worldToLocal(vec);assert(vec.length()<.30-eps,'front ring must seat inside original hub');seated++;
 }
 assert(seated>=24);
 console.log('WIND_LINKAGE_CONTACT',JSON.stringify({front,back,faceResidual:face-back,seated}));
});
test('720 complete rotor phases preserve shaft contact, stationary collar bore, and original blade clearance',()=>{
 assert(shaft&&collar,'missing physical linkage');
 scene.updateMatrixWorld(true);
 const center=rotor.getWorldPosition(new real.Vector3()),face=extrema(nacelle)[0];
 const fixed=collar.matrixWorld.clone();let maxResidual=0,minBladeClearance=Infinity,minHubCollar=Infinity,minRadial=Infinity;
 for(let i=0;i<720;i++){
  rotor.rotation.z=i*2*Math.PI/720;scene.updateMatrixWorld(true);
  assert(collar.matrixWorld.equals(fixed),'collar must stay stationary');
  const res=face-extrema(shaft)[1],bladeClearance=face-Math.max(...blades.map(b=>extrema(b)[1]));
  const hubCollar=extrema(collar)[0]-extrema(hub)[1];
  const radialClearance=radial(collar,center)[0]-radial(shaft,center)[1];
  maxResidual=Math.max(maxResidual,Math.abs(res));minBladeClearance=Math.min(minBladeClearance,bladeClearance);minHubCollar=Math.min(minHubCollar,hubCollar);minRadial=Math.min(minRadial,radialClearance);
  assert(Math.abs(res)<=eps);assert(bladeClearance>0);assert(hubCollar>0);assert(radialClearance>0);
 }
 assert(extrema(collar)[0]<face&&extrema(collar)[1]>face,'stationary collar seats into face');
 console.log('WIND_LINKAGE_SWEEP',JSON.stringify({phases:720,maxResidual,minBladeClearance,minHubCollar,minRadial}));
});
