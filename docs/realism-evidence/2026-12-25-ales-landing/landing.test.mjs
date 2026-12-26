import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as T from '../../../in-the-margin/game/js/three.module.js';

const base = '481f8c60e9caf95131fd0b176059cc7382b2921b';
const src = 'axiom0-casino/floor/ales-models.js';
const before = execFileSync('git', ['show', base + ':' + src], { encoding: 'utf8' });
const after = readFileSync(src, 'utf8');
const stages = 'axiom0-casino/floor/ales-circle.js';
const eps = 1e-5, close = (a,b,tol=eps) => assert.ok(Math.abs(a-b)<tol, a+' != '+b);
const instanceBox = (m,i) => {
  const mat = new T.Matrix4(); m.getMatrixAt(i,mat);
  m.geometry.computeBoundingBox();
  return m.geometry.boundingBox.clone().applyMatrix4(mat);
};
const box = (mesh) => new T.Box3().setFromObject(mesh,true);
const area = (x,z) => Math.max(0,Math.min(x.max.x,z.max.x)-Math.max(x.min.x,z.min.x))*Math.max(0,Math.min(x.max.z,z.max.z)-Math.max(x.min.z,z.min.z));
const volume = (a,b) => area(a,b)*Math.max(0,Math.min(a.max.y,b.max.y)-Math.max(a.min.y,b.min.y));
function digest(m) { return {pos: m.position.toArray(), q: m.quaternion.toArray(), geo: m.geometry.parameters, color: m.material.color.getHex(), roughness:m.material.roughness, metalness:m.material.metalness}; }
const light = (g) => {const l=g.children.find(x=>x.isPointLight);return {color:l.color.getHex(),position:l.position.toArray(),intensity:l.intensity, distance:l.distance,decay:l.decay}; };
function count(g) {
  let triangles=0, meshes=0, indexBytes=0, instanceBytes=0;
  g.traverse(m=>{if(!m.isMesh)return; meshes++; let n=m.geometry.index?.count ?? m.geometry.attributes.position.count;
    triangles+=n/3*(m.isInstancedMesh?m.count:1);
    indexBytes+= (m.geometry.index?.array.byteLength??0)+Object.values(m.geometry.attributes).reduce((s,a)=>s+a.array.byteLength,0);
    if(m.isInstancedMesh)instanceBytes+=m.instanceMatrix.array.byteLength+m.instanceColor.array.byteLength;
  });return {triangles,meshes,indexBytes,instanceBytes};
}
// Use the full exact source module in a temp fixture. Only unrelated imports
// are stubbed; any attempted call is fatal. Native vendored Three r170 handles
// all geometry, material, colors, transforms, instance bounds and indices.
const d=mkdtempSync(join(tmpdir(),'ales-landing-'));
try {
  writeFileSync(join(d,'package.json'),'{"type":"module"}');
  const three=pathToFileURL(resolve('in-the-margin/game/js/three.module.js')).href;
  writeFileSync(join(d,'motor-pool.js'),'export function solo(){throw Error("unexpected solo")}');
  writeFileSync(join(d,'truth-ave-humans.js'),'export function buildHuman(){throw Error("unexpected human")}');
  writeFileSync(join(d,'base.js'),before);
  writeFileSync(join(d,'candidate.js'),after);
  const models={};
  for (const low of [false,true]) {
    // Separate directories avoid reusing cached LOW and materials.
    const sub=join(d,low?'mobile':'desktop');
    const {mkdirSync,copyFileSync}=await import('node:fs'); mkdirSync(sub);
    for(const f of ['package.json','motor-pool.js','truth-ave-humans.js','base.js','candidate.js'])copyFileSync(join(d,f),join(sub,f));
    writeFileSync(join(sub,'walk-kit.js'),`import * as THREE from '${three}';export {THREE}; export const LOW=${low}; export function board(){throw Error("unexpected canvas")}`);
    models[low?'mobile':'desktop']=await Promise.all(['base','candidate'].map(async name=>{let mod=await import(pathToFileURL(join(sub,name+'.js')).href);return mod.landing();}));
  }
  function check(g0,g1) {
    const oldDeck=box(g0.children[0]), batch=g1.children[0], bounds=Array.from({length:batch.count},(_,i)=>instanceBox(batch,i)), planks=bounds.slice(0,65), strings=bounds.slice(65,68), ledgers=bounds.slice(68,73);
    assert.ok(batch.isInstancedMesh); assert.equal(batch.count,73);
    const deckBounds=planks.reduce((a,b)=>a.union(b),new T.Box3());
    close(deckBounds.min.x,oldDeck.min.x); close(deckBounds.max.x,oldDeck.max.x); close(deckBounds.min.z,oldDeck.min.z); close(deckBounds.max.z,oldDeck.max.z); close(deckBounds.max.y,oldDeck.max.y);
    let contacts=0, ledgerContacts=0, pileContacts=0, maxPlankGap=0;
    for(let i=0;i<planks.length;i++){
      const p=planks[i]; close(p.max.y-p.min.y,.06);
      if(i){const g=p.min.z-planks[i-1].max.z; close(g,.008); maxPlankGap=Math.max(maxPlankGap,g);}
      for(const s of strings){assert.ok(area(p,s)>.03);close(s.max.y-p.min.y,.005); contacts++;}
    }
    for(const s of strings)for(const l of ledgers){assert.ok(area(s,l)>.05);close(l.max.y-s.min.y,.005);ledgerContacts++;}
    for(let i=0;i<5;i++)for(let p=0;p<2;p++){
      const pile=box(g1.children[1+i*2+p]); assert.ok(volume(pile,ledgers[i])>.001); pileContacts++;
    }
    // Signed visual gap measured from actual world-space meshes; new bracket
    // shares both the pole and the globe, while both originals are unchanged.
    const pole0=box(g0.children[11]), globe0=box(g0.children[12]);
    const pole1=box(g1.children[11]), bracket=box(g1.children[12]), globe1=box(g1.children[13]);
    const oldGap=globe0.min.z-pole0.max.z; assert.ok(oldGap>.12);
    assert.ok(volume(pole1,bracket)>0);assert.ok(volume(globe1,bracket)>0);
    const arm=g1.children[12], p0=g1.children[11].position, c=g1.children[13].position;
    const axis=new T.Vector3(0,1,0).applyQuaternion(arm.quaternion).multiplyScalar(arm.geometry.parameters.height/2);
    const ends=[arm.position.clone().sub(axis),arm.position.clone().add(axis)];
    assert.ok(ends.some(v=>v.distanceTo(c)<eps));
    assert.ok(ends.some(v=>Math.hypot(v.x-p0.x,v.z-p0.z)<eps&&Math.abs(v.y-pole1.max.y)<eps));
    assert.deepEqual(digest(g0.children[11]),digest(g1.children[11]));
    assert.deepEqual(digest(g0.children[12]),digest(g1.children[13]));
    assert.deepEqual(light(g0),light(g1));
    for(let i=1;i<=10;i++) assert.deepEqual(digest(g0.children[i]),digest(g1.children[i]));
    assert.equal(g0.children[0].material.color.getHex(),batch.material.color.getHex()); assert.equal(batch.material.roughness,.85); assert.equal(batch.material.metalness,0);
    assert.ok(batch.boundingSphere.radius>6.5);
    assert.equal(batch.material.map,null);
    const c0=count(g0),c1=count(g1);assert.equal(c1.meshes,c0.meshes+1);assert.ok(c1.triangles-c0.triangles<=900);
    return {before:{deckSolids:1,planks:0,plankToStringerContacts:0,stringerToLedgerContacts:0,ledgerToPileContacts:0,lanternPoleGapM:oldGap, ...c0},after:{deckSolids:batch.count,planks:planks.length,plankToStringerContacts:contacts,stringerToLedgerContacts:ledgerContacts,ledgerToPileContacts:pileContacts,lanternPoleGapM:0,...c1},deck:{footprintM:[deckBounds.max.x-deckBounds.min.x,deckBounds.max.z-deckBounds.min.z], topM:deckBounds.max.y,plankGapM:maxPlankGap}};
  }
  const results={};
  for(const [tier,[g0,g1]] of Object.entries(models))test(tier+' paired actual Three geometry: plank, ledger, pile, light and budget',()=>{results[tier]=check(g0,g1);});
  test('only landing visual allocation changed; existing game loop, controls, story & source routes unchanged',()=>{
    assert.equal(before.split('export function landing()')[0],after.split('export function landing()')[0]);
    assert.equal(readFileSync(stages,'utf8'),execFileSync('git',['show',base+':'+stages],{encoding:'utf8'}));
    assert.equal((readFileSync(stages,'utf8').match(/O\.landing\(/g)||[]).length,3);
    for(const file of ['src/site-assets.ts','deploy/build-casino.mjs','axiom0-casino/floor/universe.js']){
      const text=readFileSync(file,'utf8');assert.equal(text,execFileSync('git',['show',base+':'+file],{encoding:'utf8'}));assert.match(text,/ales-circle/);
    }
  });
  function exportMesh(g) {
    const out=[];g.updateMatrixWorld(true);
    g.traverse(m=>{if(!m.isMesh)return;
      for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
        let matrix=m.matrixWorld.clone(), c=m.material.color.clone();
        if(m.isInstancedMesh){const a=new T.Matrix4(),t=new T.Color();m.getMatrixAt(k,a);matrix.multiply(a);m.getColorAt(k,t);c.multiply(t);}
        const v=m.geometry.attributes.position, points=[];for(let i=0;i<v.count;i++)points.push(new T.Vector3().fromBufferAttribute(v,i).applyMatrix4(matrix).toArray());
        out.push({p:points,idx:m.geometry.index?Array.from(m.geometry.index.array):Array.from({length:v.count},(_,i)=>i),rgb:c.getHexString(),emissive:!!m.material.isMeshBasicMaterial});
      }
    });return out;
  }
  test('export matched native geometry for external CPU camera diagnostic',()=>{
    if(process.env.ALES_EXPORT)writeFileSync(process.env.ALES_EXPORT,JSON.stringify(Object.fromEntries(models.desktop.map((g,i)=>[i?'after':'before',exportMesh(g)]))));
    if(process.env.ALES_METRICS)writeFileSync(process.env.ALES_METRICS,JSON.stringify(results,null,2));
  });
} finally { rmSync(d,{recursive:true,force:true}); }
