import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [before,after]=process.argv.slice(2);
assert.ok(before&&after,'pass prepared parent and candidate folders');
const read=(d,f)=>readFileSync(resolve(d,f),'utf8');
const load=(d,f)=>import(pathToFileURL(resolve(d,f)).href);
for(const f of ['court-3d-core.js','court-3d.html','court-3d.css','truth-ave-humans.js','simkit-core.js','three.module.js'])assert.equal(read(before,f),read(after,f),f+' must remain byte identical');
const THREE=await load(before,'three.module.js');
assert.equal(THREE.REVISION,'170');
const {COURT:C,Ball,points,SWEET,touch}=await load(before,'court-3d-core.js');
const b=read(before,'court-3d.js'),c=read(after,'court-3d.js');
// Native real Three quaternion test of the exact edited source, not a duplicate implementation.
const axisDecl=c.match(/const spinAxis = new THREE.Vector3\([^;]+;/)?.[0];
const begin=c.match(/  if \(ball\.live && ball\.age === 0\) \{[\s\S]*?\n  \}/)?.[0];
const spin=s=>s.match(/if \(ball\.live\) \{ ball3\.(?:rotation\.x -= dt \* ball\.spin \* ball\.side|rotateOnWorldAxis\(spinAxis, dt \* ball\.spin\)); \}/)?.[0];
assert.ok(axisDecl&&begin&&spin(b)&&spin(c),'exact visual spin paths extracted');
const build=(src,init)=>new Function('THREE','ball3', (init?axisDecl:'')+'\nreturn (ball,dt)=>{'+(init?begin:'')+'\n'+spin(src)+'\n};');
const results=[];
for (const [x,z,s] of [[6,-9,-1],[-6,-9,-1],[6,9,1],[-6,9,1],[0,-8.7,-1],[0,8.7,1]]) {
  const ball=new Ball(()=>.5).stand(x,z,s).shoot(1);
  const expected=new THREE.Vector3(-ball.v.z,0,ball.v.x).normalize();
  const errors=[];
  for(const [src,init] of [[b,false],[c,true]]){
    const ball3=new THREE.Object3D(),apply=build(src,init)(THREE,ball3);
    // Start with non-identity orientation to ensure this is a world-space axis, not local Euler rotation.
    const start=new THREE.Quaternion().setFromEuler(new THREE.Euler(.31,.59,-.44));
    ball3.quaternion.copy(start);
    apply(ball,.02);
    const delta=ball3.quaternion.clone().multiply(start.clone().invert()).normalize();
    const axis=new THREE.Vector3(delta.x,delta.y,delta.z).normalize();
    const error=axis.angleTo(expected)*180/Math.PI;
    assert.ok(Math.abs(2*Math.acos(delta.w)-.18)<1e-8);
    errors.push(error);
    if(init)assert.ok(error<1e-5);
  }
  results.push({x,z,side:s,beforeDegrees:errors[0],afterDegrees:errors[1]});
}
// Verify fresh launch axis overrides a different previous trajectory.
const obj=new THREE.Object3D(),apply=build(c,true)(THREE,obj);
for(const [x,z,s] of [[6,-9,-1],[-6,9,1],[0,-8.7,-1]]){
  const ball=new Ball(()=>.5).stand(x,z,s).shoot(1),q=obj.quaternion.clone();
  apply(ball,.02);
  const d=obj.quaternion.clone().multiply(q.invert());
  assert.ok(new THREE.Vector3(d.x,d.y,d.z).angleTo(new THREE.Vector3(-ball.v.z,0,ball.v.x))<1e-6);
}
// All geometry, materials, lighting, player, controls, audio, renderer, rules and assets
// before the clock declaration are unchanged. All suffix code except the measured spin paths is unchanged.
assert.equal(b.slice(0,b.indexOf('const clock =')),c.slice(0,c.indexOf('const clock =')));
assert.equal(c.replace('// Visual backspin follows the launch plane, not the court\'s fixed X axis.\n// Keep this world-space axis through flight; the Ball solver is untouched.\n'+axisDecl+'\n','').replace(begin+'\n','').replace(spin(c),spin(b)),b);
let perfect=0,poor=0,seed=7;
function run(x,z,q,rand){const ball=new Ball(rand).stand(x,z).shoot(q);let made=false;for(let i=0;i<900&&ball.live;i++){if(ball.step(1/60).includes('score'))made=true;assert.ok(Number.isFinite(ball.p.x+ball.p.y+ball.p.z)&&ball.p.y>=C.BALL-1e-6);}assert.equal(ball.live,false);return made;}
for(let x=-7;x<=7;x++)for(let z=-14;z<=14;z++){assert.ok(run(x,z,1),`perfect release ${x},${z}`);perfect++}
for(let i=0;i<200;i++)poor+=run(i%13-6,6+i%5,0,()=>((seed=seed*16807%2147483647)/2147483647));
assert.ok(poor<80);assert.equal(points(0,-8.6,-1),2);assert.equal(points(6.7,-13,-1),3);assert.equal(points(5,-13,-1),2);assert.equal(points(0,-5.6,-1),3);assert.ok(touch(.9*SWEET)>.99);
console.log(JSON.stringify({revision:THREE.REVISION,axisTests:results,freshLaunches:3,perfectReleases:perfect,poorReleases:200,poorMade:poor,bytePreservation:'pass',result:'pass'},null,2));
