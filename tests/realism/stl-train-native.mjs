import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import * as THREE from '../../engine/axiom/node_modules/three/build/three.module.js';
const path='axiom0-casino/floor/stl-kit.js', base='2aa1d743569ecb0082b68a746a154d8cfb7dbff6';
const before=execFileSync('git',['show',base+':'+path],{encoding:'utf8'}), after=readFileSync(path,'utf8');
const M=(color,roughness=0.85,metalness=0.03)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const Bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),lit=(c,i=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)});
const railPattern=/Bx\(600, 0\.12, 0\.12\), iron, 0, -10\.8, -140 - i \* 7 \+ e/;
assert.match(before,railPattern);assert.match(after,railPattern);
const motion='car.position.set(0, -9, -161); g.add(car); this.tick.push({ userData: { update: (t) => { car.position.x = this.base.still ? 30 : ((t * 19) % 460) - 180; } } });';
assert.ok(before.includes(motion)&&after.includes(motion)); 
const a=before.indexOf('const car = new THREE.Group(); for (let i = 0; i < 6; i++)'), b=before.indexOf(' car.position.set(0, -9, -161)',a);
assert.ok(a>=0&&b>a);
const old=new Function('THREE','M','Bx','lit',before.slice(a,b)+';return car;')(THREE,M,Bx,lit);
const near=(a,b)=>Math.abs(a-b)<1e-5;
const tri=o=>o.geometry.index.count/3*(o.isInstancedMesh?o.count:1);
const box=(mesh,i)=>{const mat=new THREE.Matrix4();mesh.getMatrixAt(i,mat);mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox.clone().applyMatrix4(mat);};
let assertions=0;
const ok=(v,label)=>{assertions++;assert.ok(v,label);};
function verify(source){
  const p=source.indexOf('export function comptonBackgroundTrain('), q=source.indexOf('export class StlZone',p);
  ok(p>=0&&q>p&&source.includes('this.backgroundTrain = comptonBackgroundTrain(this.low)'),'actual constructor wiring');
  ok(source.includes('this.backgroundTrain?.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); super.dispose();'),'cleanup wiring');
  const build=new Function('THREE','M','Bx','lit',source.slice(p,q).replace('export function','function')+';return comptonBackgroundTrain;')(THREE,M,Bx,lit);
  const rows=[];
  for(const low of [false,true]){
    const car=build(low), get=name=>car.getObjectByName(name), bodies=get('coach-bodies'), windows=get('coach-windows'), frames=get('bogie-frames'), wheels=get('wheel-treads'), axles=get('wheel-axles');
    ok(old.children.length===48&&car.children.length===5,'six coach bodies/windows vs five batches');
    ok(car.children.every(o=>o.isInstancedMesh&&o.boundingBox&&o.boundingSphere),'instancing and bounds');
    ok(bodies.count===6&&windows.count===42&&frames.count===12&&wheels.count===48&&axles.count===24,'coach and bogie counts');
    const rt=-10.8+0.12/2+9;
    for(let i=0;i<6;i++){
      const body=box(bodies,i), ob=old.children[i*8];ob.geometry.computeBoundingBox();
      ok(near(ob.geometry.boundingBox.min.y-rt,-0.06),'old body intersects rail top');
      ok(near(body.max.y,1.8)&&near(body.min.y,-.78)&&near(body.min.x,-i*17.6-8.5)&&near(body.max.x,-i*17.6+8.5),'keep original coach top, length and position');
      for(let k=0;k<7;k++){const w=box(windows,i*7+k), ow=old.children[i*8+k+1];ow.geometry.computeBoundingBox();const obox=ow.geometry.boundingBox.clone().translate(ow.position);ok(w.min.distanceTo(obox.min)<1e-4&&w.max.distanceTo(obox.max)<1e-4,'preserve exact window dimensions and position');}
      for(let j=0;j<2;j++){
        const frame=box(frames,i*2+j);
        ok(frame.max.y>body.min.y&&frame.min.y<body.min.y,'frame fixed to coach');
        for(let k=0;k<2;k++){
          const axleIndex=i*4+j*2+k, axle=box(axles,axleIndex);
          ok(axle.intersectsBox(frame),'axle connected to bogie');
          for(let side=0;side<2;side++){
            const wheel=box(wheels,axleIndex*2+side),c=wheel.getCenter(new THREE.Vector3());
            ok(near(wheel.min.y,rt),'wheel sits on existing rail head');
            ok(near(c.z,side===0?-.72:.72),'wheel follows authored rail centre');
            ok(wheel.intersectsBox(axle)&&wheel.intersectsBox(frame),'wheel supported by axle and frame');
            ok(wheel.min.x>=body.min.x&&wheel.max.x<=body.max.x,'wheel within coach envelope');
          }
        }
      }
    }
    ok(near(wheels.material.metalness,.76)&&near(wheels.material.roughness,.43),'original steel material intent');
    const beforeTri=old.children.reduce((s,o)=>s+tri(o),0),afterTri=car.children.reduce((s,o)=>s+tri(o),0);
    ok(beforeTri===576&&afterTri===(low?2832:3792),'bounded full train triangle budget');
    rows.push({low,beforeBatches:48,afterBatches:5,beforeTri,afterTri,railHeadY:-10.74,oldBodyBottomY:-10.8,newBodyBottomY:-9.78,wheels:48});
    for(const o of car.children){o.dispose();o.geometry.dispose();o.material.dispose();}
  }
  return rows;
}
const rows=verify(after), passed=assertions, rejected=[];
for(const [name,from,to] of [['wheel gap','put(tread, wi++, axleX, -1.32, z)','put(tread, wi++, axleX, -1.22, z)'],['wrong rail centre','for (const z of [-0.72, 0.72])','for (const z of [-0.92, 0.92])'],['detached coach','put(frames, bi++, x + bogie, -1.04, 0)','put(frames, bi++, x + bogie, -1.35, 0)']]){
  assert.ok(after.includes(from));let failure;try{verify(after.replace(from,to));}catch(e){failure=e.message;}assert.ok(failure,name+' mutant escaped');rejected.push({name,failure});
}
const report={base,threeRevision:THREE.REVISION,assertions:passed,rows,rejected};
mkdirSync('artifacts/stl-train',{recursive:true});writeFileSync('artifacts/stl-train/native.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
