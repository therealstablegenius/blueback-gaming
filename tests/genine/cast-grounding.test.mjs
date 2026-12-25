import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { makeActor } from '../../public/genine/cast.js';
import { createStage } from '../../public/genine/stage.js';
import { SCENES } from '../../public/genine/scenes.js';
import { makeRun } from '../../public/genine/core.js';
import { beginScene, currentBeat } from '../../public/genine/direction.js';

const roles=['alex','emily','david','genine','elder','auctioneer','passenger','samuel','father','child','nurse','witness'];
const point=new T.Vector3();
function minimumY(mesh){
 const pos=mesh.geometry.attributes.position;let min=Infinity;
 for(let i=0;i<pos.count;i++){
  point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  min=Math.min(min,point.y);
 }
 return min;
}
function actorMinimum(root){let min=Infinity;root.traverse(m=>{if(m.isMesh)min=Math.min(min,minimumY(m));});return min-root.position.y;}
function shoe(root,role,s){return root.getObjectByName(role+'.shoe'+s);}
function poseSnapshot(root){root.updateMatrixWorld(true);const data=[];root.traverse(o=>data.push([...o.matrix.elements]));return data;}

test('half-kneel keeps every cast member above the floor, with a supporting sole and rear knee at the final pose',()=>{
 let n=0,bad=0,worst=Infinity,hover=0,front=0,rear=0,skirts=Infinity;
 for(const role of roles){
  const a=makeActor(T,role);
  for(let i=0;i<=100;i++){
   const p=i/100;a.pose('kneel',1.31+p*2,i%2===0,p);a.root.updateMatrixWorld(true);
   const min=actorMinimum(a.root),feet=Math.min(minimumY(shoe(a.root,role,-1)),minimumY(shoe(a.root,role,1)));
   worst=Math.min(worst,min);hover=Math.max(hover,feet);if(min<-.005||feet>.005)bad++;n++;
   if(p>=.6){front=Math.max(front,Math.abs(minimumY(shoe(a.root,role,1))));rear=Math.max(rear,Math.abs(minimumY(a.root.getObjectByName(role+'.shin-1'))));}
   const skirt=a.root.getObjectByName(role+'.skirt');if(skirt)skirts=Math.min(skirts,minimumY(skirt));
  }
 }
 console.log(JSON.stringify({samples:n,failed:bad,minVertexM:worst,maxSoleClearanceM:hover,finalFrontM:front,finalRearShinM:rear,minHemM:skirts}));
 assert.equal(n,1212);assert.equal(bad,0);assert.ok(front<.005);assert.ok(rear<.008);assert.ok(skirts>=0);
});

test('kneeling does not move the scene root, lengthen limb segments, or leave standing/locomotion transforms altered',()=>{
 for(const role of roles){
  const actor=makeActor(T,role),fresh=makeActor(T,role);
  for(const action of ['idle','walk','run','drive','recoil','point','mourn']){
   actor.root.position.set(2,.16,-3);fresh.root.position.copy(actor.root.position);
   actor.pose('kneel',1,true,1);
   assert.deepEqual(actor.root.position.toArray(),[2,.16,-3]);
   for(const s of [-1,1]){
    assert.equal(actor.root.getObjectByName(role+'.shin'+s).position.y,-.426);
    assert.equal(shoe(actor.root,role,s).position.y,-.41);
   }
   actor.pose(action,2.1,false,.8);fresh.pose(action,2.1,false,.8);
   assert.deepEqual(poseSnapshot(actor.root),poseSnapshot(fresh.root),role+' '+action);
  }
 }
});

test('all authored kneeling cues render a grounded actor through the actual stage path at desktop and portrait camera aspects',()=>{
 const previous=globalThis.document;
 const gradient={addColorStop(){}};
 const context=new Proxy({}, {get:(o,k)=>o[k]??(String(k).startsWith('create')?()=>gradient:()=>{}),set:(o,k,v)=>{o[k]=v;return true;}});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
 try{
  const chapters=SCENES.flatMap((scene,i)=>scene.beats.flatMap((beat,j)=>beat.action==='kneel'?[[i+1,j,beat.role]]:[]));
  assert.equal(chapters.length,14);
  let checked=0,failed=0;
  for(const [width,height,reduced] of [[1280,720,false],[390,844,true]]){
   let scene,camera,draws=0;
   const stage=createStage(T,{domElement:{width,height},render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);draws++;}});
   for(const [id,line,role] of chapters){
    const run=makeRun(id);run.reduced=reduced;beginScene(run);run.line=line;run.elapsed=run.sequence[line].duration*.9;run.stageTime=run.elapsed;
    stage.reset(run.chapter,run.scene);stage.draw(run,currentBeat(run));
    const root=scene.getObjectByName(role);assert.ok(root?.visible,`${id}:${role}`);
    if(actorMinimum(root)<-.005||Math.abs(minimumY(shoe(root,role,1))-root.position.y)>=.005)failed++;
    checked++;
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
   }
   assert.equal(draws,14);
  }
  console.log(JSON.stringify({stageSamples:checked,failed}));
  assert.equal(checked,28);assert.equal(failed,0);
 }finally{globalThis.document=previous;}
});
