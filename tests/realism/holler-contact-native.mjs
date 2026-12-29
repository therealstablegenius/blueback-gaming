import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from '../../public/the-holler/vendor/three.module.js';
import { scenes } from '../../public/the-holler/story.js';
import { creature as candidate } from '../../public/the-holler/creature.js';
const sourcePath='public/the-holler/creature.js';
const baselineSource=execFileSync('git',['show','a5f7d533f463c7d5369b0a731778f9340c81fb5c:'+sourcePath],{encoding:'utf8',maxBuffer:1024*1024});
const currentSource=readFileSync(new URL('../../'+sourcePath,import.meta.url),'utf8');
async function moduleFrom(source){
 const url=new URL('../../public/the-holler/',import.meta.url);
 const transformed=source.replace("'./vendor/three.module.js'",JSON.stringify(new URL('vendor/three.module.js',url).href)).replace("'./art.js'",JSON.stringify(new URL('art.js',url).href));
 return (await import('data:text/javascript;base64,'+Buffer.from(transformed).toString('base64'))).creature;
}
const baseline=await moduleFrom(baselineSource);
function verify(T,scenes,baseline,candidate){
 let checks=0;const check=(ok,label)=>{checks++;if(!ok)throw Error(label)};
 const mat=new T.MeshStandardMaterial(),m={bone:mat,black:mat,ember:mat,iron:mat};
 const cases=scenes.filter(l=>['fight','boss','survive'].includes(l.mode)),v=new T.Vector3();
 const bootMeshes=c=>{const a=[];c.rig.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o.scale.x===.14&&o.scale.y===.1&&o.scale.z===.28&&o.position.y===-.37)a.push(o)});check(a.length===2,'expected two actual shoe meshes');return a};
 function bottom(c,boots){c.g.updateMatrixWorld(true);return Math.min(...boots.map(o=>{const p=o.geometry.getAttribute('position');let y=Infinity;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);y=Math.min(y,v.y)}return y}))}
 function stats(){return {min:Infinity,max:-Infinity,maxAbs:0,gap:0,penetration:0,contact:0}}
 const record=(o,y)=>{o.min=Math.min(o.min,y);o.max=Math.max(o.max,y);o.maxAbs=Math.max(o.maxAbs,Math.abs(y));if(y>1e-6)o.gap++;else if(y< -1e-6)o.penetration++;else o.contact++};
 const report={scenes:cases.map(l=>l.id),poses:0,before:stats(),after:stats(),meshTriangles:[],maxRigOffset:0};
 function meshInfo(c){const out=[];c.g.traverse(o=>{if(o.isMesh){out.push([o.geometry.type,(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3,o.material.color.getHex(),o.material.roughness??null,o.material.metalness??null])}});return out}
 function transformInfo(c){const out=[];c.g.traverse(o=>out.push([o.position.x,o===c.rig?0:o.position.y,o.position.z,o.rotation.x,o.rotation.y,o.rotation.z,...o.scale.toArray()]));return out}
 for(const l of cases){
  const b=baseline(new T.Group(),m,l,2,-15),a=candidate(new T.Group(),m,l,2,-15);
  const bb=bootMeshes(b),ab=bootMeshes(a),bi=meshInfo(b),ai=meshInfo(a);
  check(b.variant===a.variant&&b.size===a.size,'variant/size');
  check(JSON.stringify(bi)===JSON.stringify(ai),'mesh/material topology');
  report.meshTriangles.push({id:l.id,variant:a.variant,scale:a.size,meshes:ai.length,triangles:ai.reduce((s,x)=>s+x[1],0)});
  function pose(){const by=bottom(b,bb),ay=bottom(a,ab);record(report.before,by);record(report.after,ay);report.poses++;report.maxRigOffset=Math.max(report.maxRigOffset,Math.abs(a.rig.position.y));check(Math.abs(ay)<=1e-6,'sole contact scene '+l.id+' at '+ay);check(JSON.stringify(transformInfo(a))===JSON.stringify(transformInfo(b)),'nonvertical transform changed')}
  pose();
  for(const speed of [0,1])for(let i=0;i<=120;i++){
   const t=i/60,wind=i%5/4,yaw=(i%12)*Math.PI/6;
   b.g.rotation.y=a.g.rotation.y=yaw;b.animate(t,speed,wind);a.animate(t,speed,wind);pose();
  }
  b.telegraph(2.75,.6,true);a.telegraph(2.75,.6,true);check(b.dangerRing.visible===a.dangerRing.visible&&b.dangerRing.material.opacity===a.dangerRing.material.opacity&&b.dangerRing.scale.x===a.dangerRing.scale.x&&b.dangerRing.position.equals(a.dangerRing.position),'ring parity');
  b.telegraph(0,0,false);a.telegraph(0,0,false);check(!b.dangerRing.visible&&!a.dangerRing.visible,'ring clear');
 }
 check(cases.length===16,'campaign coverage count');check(report.before.gap>0&&report.before.penetration>0,'baseline must demonstrate both defects');check(report.after.gap===0&&report.after.penetration===0,'candidate contact');
 return {...report,checks};
}
test('actual r170 creature geometry: initial and animated sole contact, topology and behavior parity',()=>{
 const report=verify(T,scenes,baseline,candidate);
 assert.equal(report.poses,3888);
 console.log(JSON.stringify(report));
});
const mutations=[
  [
    "no-spawn-contact",
    "g.scale.setScalar(size);groundRig(rig,legs);",
    "g.scale.setScalar(size);"
  ],
  [
    "legacy-animation-bob",
    "}groundRig(rig,legs)},telegraph",
    "}rig.position.y=Math.sin(t*3.1)*.022+Math.abs(s)*.025},telegraph"
  ],
  [
    "wrong-sign",
    "rig.position.y=-Math.min",
    "rig.position.y=Math.min"
  ],
  [
    "wrong-foot",
    "Math.min(bootBottom",
    "Math.max(bootBottom"
  ],
  [
    "omit-toe-depth",
    "-Math.abs(s)*boot.scale.z*.5",
    ""
  ]
];
for(const [name,from,to] of mutations)test('reject '+name,async()=>{
 assert.ok(currentSource.includes(from));
 const mutant=await moduleFrom(currentSource.replace(from,to));
 assert.throws(()=>verify(T,scenes,baseline,mutant),/sole contact/);
});
