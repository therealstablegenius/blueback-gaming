import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const sourcePath='axiom0-casino/floor/gate70.js';
const baseline=process.env.BASELINE_SOURCE ? readFileSync(process.env.BASELINE_SOURCE,'utf8') : execFileSync('git',['show','b15a4ca9d784cc772e479f6e5b146bfc7702b6ef:'+sourcePath],{encoding:'utf8'});
const candidate=readFileSync(process.env.CANDIDATE_SOURCE || sourcePath,'utf8');
const THREE=await import(pathToFileURL(resolve(process.env.THREE_MODULE || 'node_modules/three/build/three.module.js')));
assert.equal(THREE.REVISION,'170');
function between(s,a,b){const x=s.indexOf(a),y=s.indexOf(b,x+1);assert.ok(x>=0&&y>x,[a,b]);return s.slice(x,y);}
function fixture(src){
  const code=between(src,'const bend =','let K =')+
    'let K=1,G=null,route="us"; const wx=(s,d)=>d+bend(s,K),wz=s=>-s;'+
    between(src,'const SEG =','function roadTex')+
    between(src,'function layRoad(s0)','/* ---------------- terrain')+
    between(src,'const RIVERS =','/* ---------------- scenery')+
    'return {crossings,roadGeo,terrainTick,layRoad,scene,set(k,on=true){K=k;terrainOn=on},BEND_K};';
  const scene=new THREE.Scene();
  return new Function('THREE','PERIOD','scene','signTex',code)(THREE,1600,scene,()=>new THREE.Texture());
}
function geometryMeshes(c,kind){
  const list=[]; c.traverse(o=>{if(o.isMesh&&kind(o))list.push(o)});return list;
}
function triCount(meshes){return meshes.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position?.count||0)/3,0)}
function roadCentre(f,s){
  const pos=f.roadGeo.getAttribute('position');
  for(let i=0;i<pos.count-2;i+=2){
    const a=-pos.getZ(i),b=-pos.getZ(i+2);
    if(a<=s&&s<=b){
      const t=(s-a)/(b-a);
      const left=pos.getX(i)*(1-t)+pos.getX(i+2)*t;
      const right=pos.getX(i+1)*(1-t)+pos.getX(i+3)*t;
      return (left+right)/2;
    }
  }
  throw Error('outside actual road mesh '+s);
}
const old=fixture(baseline), fixed=fixture(candidate);
const cases=[-2500,-900,700,2300,3900,5500];
const samples=Object.fromEntries(['before','after'].map(k=>[k,{count:0,outsideClearance:0,minClearanceM:Infinity,maxClearanceM:-Infinity,missedRail:0,deckSupport:0,supportSamples:0,minTri:Infinity,maxTri:0,meshCount:0,minFaceArea:Infinity}]));
function meshList(f,c){return geometryMeshes(c,o=>o.material.color?.getHex()===0x6a707a)}
function deckList(c){return geometryMeshes(c,o=>o.material.color?.getHex()===0x67686a)}
function rayHit(meshes,x,y,z,dx,dy,dz){const ray=new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz)); return ray.intersectObjects(meshes,false)[0];}
test('actual curved rail hits preserve positive clearance and supported deck at all sampled crossing phases',()=>{
  for(const [label,f] of [['before',old],['after',fixed]]){
    const m=samples[label];
    for(const k of new Set(f.BEND_K))for(const sc of cases){
      f.set(k); f.layRoad(sc);f.terrainTick(sc);f.scene.updateMatrixWorld(true);
      const c=f.crossings[0];assert.equal(c.position.z,-sc);
      const steel=meshList(f,c),deck=deckList(c),all=[...steel,...deck],tri=triCount(all);
      m.meshCount=all.length;m.minTri=Math.min(m.minTri,tri);m.maxTri=Math.max(m.maxTri,tri);
      for(let s=sc-33;s<=sc+33;s+=.5) for(const side of [-1,1]){
        const center=roadCentre(f,s),hit=rayHit(steel,center,.55,-s,side,0,0);m.count++;
        if(!hit){m.missedRail++;m.outsideClearance++;continue;}
        const clearance=hit.distance-7.4;m.minClearanceM=Math.min(m.minClearanceM,clearance);m.maxClearanceM=Math.max(m.maxClearanceM,clearance);
        if(clearance<.15-.00001||clearance>.225+.00001)m.outsideClearance++;
        m.supportSamples++; const support=rayHit(deck,center+side*7.8,2,-s,0,-1,0);
        if(support&&Math.abs(support.point.y+.012)<.00001)m.deckSupport++;
      }
      if(label==='after'){
        assert.equal(all.length,2);
        for(const obj of all){const p=obj.geometry.attributes.position, n=obj.geometry.attributes.normal;
          assert.equal(p.count%3,0);assert.ok(obj.geometry.boundingSphere.radius>0);
          for(let i=0;i<p.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1),d=new THREE.Vector3().fromBufferAttribute(p,i+2);
            const area=b.sub(a).cross(d.sub(a)).length()/2;assert.ok(area>1e-8);m.minFaceArea=Math.min(m.minFaceArea,area);
            for(let j=0;j<3;j++)assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(n,i+j).length()-1)<1e-5);
          }
        }
      }
    }
  }
  assert.ok(samples.before.outsideClearance>0);
  assert.equal(samples.before.deckSupport,0);
  assert.equal(samples.after.outsideClearance,0);
  assert.equal(samples.after.missedRail,0);
  assert.equal(samples.after.deckSupport,samples.after.supportSamples);
  console.log(JSON.stringify(samples,null,2));
  if(process.env.EVIDENCE_DIR)writeFileSync(process.env.EVIDENCE_DIR+'/metrics.json',JSON.stringify(samples,null,2));
});
test('bridge meshes update only for changing river anchor/curvature; replaced meshes are disposed; terrain visibility retained',()=>{
  fixed.set(1);fixed.terrainTick(700);const c=fixed.crossings[0],steel=c.userData.steel,deck=c.userData.deck;
  const a=steel.geometry,b=deck.geometry;let disposed=0;a.addEventListener('dispose',()=>disposed++);b.addEventListener('dispose',()=>disposed++);
  fixed.terrainTick(701);assert.equal(steel.geometry,a);assert.equal(deck.geometry,b);assert.equal(disposed,0);
  fixed.set(.5);fixed.terrainTick(701);assert.notEqual(steel.geometry,a);assert.notEqual(deck.geometry,b);assert.equal(disposed,2);
  const next=steel.geometry;fixed.terrainTick(2300);assert.notEqual(steel.geometry,next);
  fixed.set(.5,false);fixed.terrainTick(2300);assert.ok(fixed.crossings.every(c=>!c.visible));
  fixed.set(.5,true);fixed.terrainTick(2300);assert.ok(fixed.crossings.every(c=>c.visible));
});
test('unchanged terrain water, sign, road positions and all code outside visual bridge section',()=>{
  const a=baseline.indexOf('const crossings ='),b=candidate.indexOf('// The river and its label'),ends='/* ---------------- scenery';
  assert.equal(baseline.slice(0,a),candidate.slice(0,b));
  assert.equal(baseline.slice(baseline.indexOf(ends)),candidate.slice(candidate.indexOf(ends)));
  for(let i=0;i<2;i++){
    old.set(1.2);fixed.set(1.2);old.layRoad(700);fixed.layRoad(700);old.terrainTick(700);fixed.terrainTick(700);
    assert.deepEqual(old.roadGeo.attributes.position.array,fixed.roadGeo.attributes.position.array);
    const x=old.crossings[i],y=fixed.crossings[i];
    assert.deepEqual(x.position.toArray(),y.position.toArray());assert.equal(x.rotation.y,y.rotation.y);
    assert.deepEqual(x.children[0].position.toArray(),y.children[0].position.toArray());assert.equal(x.children[0].rotation.x,y.children[0].rotation.x);
    assert.equal(x.userData.name,y.userData.name);assert.deepEqual(x.userData.spr.position.toArray(),y.userData.spr.position.toArray());
  }
});
