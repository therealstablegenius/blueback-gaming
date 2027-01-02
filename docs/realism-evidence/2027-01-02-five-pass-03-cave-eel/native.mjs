import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.env.CAVE_PAIR||'pair');
const before=readFileSync(root+'/before/cave-kit.js','utf8'),after=readFileSync(root+'/after/cave-kit.js','utf8');
const T=await import(pathToFileURL(root+'/before/three.module.js'));
const original='eelGroup.rotation.y = eelAngle + Math.PI / 2;';
const fixed='// Original eyes face local -Z; tangent of (sin(a), cos(a)) is (cos(a), -sin(a)).\neelGroup.rotation.y = eelAngle - Math.PI / 2;';
const getPatrol=src=>{const match=src.match(/const eelAngle = state\.time \* 1\.5;\n.*eelGroup\.position\.set[^\n]+\n(?:\/\/[^\n]+\n)?eelGroup\.rotation\.y[^\n]+/);assert.ok(match);return new Function('state','eelGroup',match[0]);};
test('source scope: only visual yaw; same authored geometry, trajectory, stun, oxygen, tail, inputs and goal',()=>{
 assert.ok(before.includes('side*.15,.06,-.06'));assert.ok(before.includes('z=t*1.92'));
 assert.equal(after,before.replace(original,fixed));
});
test('361 baseline-negative and 361 candidate-positive Three r170 tangent poses',()=>{
 const a=new T.Group(),b=new T.Group(),next=new T.Group(),prev=new T.Group(),r=1e-5;
 const baseline=getPatrol(before),candidate=getPatrol(after);
 let min=1,max=-1,baseMax=-1;
 for(let i=0;i<=360;i++){
  let time=i/360*2*Math.PI/1.5;baseline({time},a);candidate({time},b);candidate({time:time+r},next);candidate({time:time-r},prev);
  assert.deepEqual(a.position.toArray(),b.position.toArray());
  const t=next.position.clone().sub(prev.position).normalize();
  const direction=g=>new T.Vector3(0,0,-1).applyQuaternion(g.quaternion);
  const d=direction(b).dot(t),old=direction(a).dot(t);
  assert.ok(d>1-1e-9);assert.ok(old<-1+1e-9);
  min=Math.min(min,d);max=Math.max(max,d);baseMax=Math.max(baseMax,old);
  assert.ok(Math.abs(Math.hypot(b.position.x,b.position.z+54)-2)<1e-9);
 }
 console.log(JSON.stringify({three:T.REVISION,samples:361,baselineMaxDot:baseMax,candidateMinDot:min,candidateMaxDot:max}));
});
test('negative-control selector rejects baseline if expected head-first',()=>{
 const pat=getPatrol(process.env.EXPECT_VARIANT==='before'?before:after),g=new T.Group();pat({time:0},g);
 assert.ok(new T.Vector3(0,0,-1).applyQuaternion(g.quaternion).dot(new T.Vector3(1,0,0))>0.999999);
});
