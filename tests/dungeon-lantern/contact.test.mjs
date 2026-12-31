import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const T=await import(pathToFileURL(path.resolve(process.env.THREE_MODULE||'baseline/three.module.js')));
const before=fs.readFileSync(process.env.DUNGEON_BASELINE||'baseline/dungeon-chamber.js','utf8');
const after=fs.readFileSync(process.env.DUNGEON_CANDIDATE||'candidate/dungeon-chamber.js','utf8');
function segment(src,a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);}
function model(src,{high=false,low=false,reduced=false}={}){
 const material=p=>high?new T.MeshStandardMaterial(p):new T.MeshLambertMaterial(Object.fromEntries(Object.entries(p).filter(([k])=>!['roughness','metalness'].includes(k))));
 const steelMat=material({color:0xa4a6a2,metalness:.77,roughness:.42}),scene=new T.Scene(),boxGeo=new T.BoxGeometry(1,1,1);
 const ctx=vm.createContext({THREE:T,scene,boxGeo,steelMat,material,high,low,reduced:{matches:reduced}});
 vm.runInContext(segment(src,'const player = new THREE.Group()','const shadowBytes')+segment(src,'// Original, presentation-only sagittal two-link IK.','const st =')+`
 globalThis.parts={player,body,limbs,lamp,lantern,pose,place:typeof placeLantern==='undefined'?()=>{}:placeLantern,bail:typeof bail==='undefined'?null:bail};`,ctx);
 return ctx.parts;
}
const vec=()=>new T.Vector3();
function get(m){
 m.player.updateMatrixWorld(true);
 const l=m.limbs.find(l=>l.side===1),h=(l.hand||l.elbow.children[1]).getWorldPosition(vec());
 const anchor=m.bail?m.bail.localToWorld(new T.Vector3(0,m.bail.geometry.parameters.radius,0)):m.lamp.localToWorld(new T.Vector3(0,.145,0));
 const glass=m.lamp.children[1].getWorldPosition(vec());
 return {gap:h.distanceTo(anchor),light:glass.distanceTo(m.lantern.getWorldPosition(vec())),up:m.lamp.localToWorld(new T.Vector3(0,1,0)).sub(m.lamp.getWorldPosition(vec())).distanceTo(new T.Vector3(0,1,0)),base:m.lamp.localToWorld(new T.Vector3(0,-.145,0)).y,sole:Math.min(...m.limbs.map(x=>new T.Box3().setFromObject(x.foot,true).min.y))};
}
test('actual existing source: original floating light and missing bail fail physical contact; new grip follows moving hand and keeps light centered',()=>{
 for(const q of [{high:true},{},{low:true}]){
  for(const reduced of [true,false]){
   const a=model(before,{...q,reduced}),b=model(after,{...q,reduced});
   let oldGap=0,oldLight=0,grip=0,light=0,up=0,minBase=Infinity,sole=Infinity;
   for(let n=0;n<500;n++){
    for(const p of [a,b]){p.player.rotation.y=n*.071;p.player.position.set(n%11,0,-n%15);p.pose(n%20===0?0:[.002,.03,.11,.21][n%4]);p.place();}
    const u=get(a),v=get(b);oldGap=Math.max(u.gap,oldGap);oldLight=Math.max(u.light,oldLight);grip=Math.max(v.gap,grip);light=Math.max(v.light,light);up=Math.max(v.up,up);minBase=Math.min(v.base,minBase);sole=Math.min(v.sole,sole);
   }
   assert.equal(a.bail,null);assert(b.bail);assert(oldGap>.05);assert(oldLight>.6);assert(grip<1e-10&&light<1e-10&&up<1e-10&&minBase>0&&sole>=-1e-7);
   console.log({quality:q.low?'mobile':q.high?'high':'medium',reduced,oldGap,oldLight,grip,light,up,minBase,sole});
  }
 }
});
test('new original handle is one bounded mesh, both ends intersect existing 0.1m cap, no light count/material/intensity changes',()=>{
 for(const q of [{high:true},{},{low:true}]){
  const a=model(before,q),b=model(after,q),p=b.bail.geometry.parameters;
  assert.equal(b.lamp.children.length,a.lamp.children.length+2); // one mesh plus reparented light
  assert.equal(b.lantern.intensity,a.lantern.intensity);assert.equal(b.lantern.distance,a.lantern.distance);assert.equal(b.lantern.decay,a.lantern.decay);
  assert.equal(b.lantern.color.getHex(),a.lantern.color.getHex());assert.equal(b.bail.material.color.getHex(),0xa4a6a2);
  assert.equal(p.arc,Math.PI);assert(p.radius-p.tube<=.10&&p.radius+p.tube>=.10);assert.equal(b.bail.position.y,.145);
  assert(p.radius+p.tube<=.11);assert.equal(b.bail.geometry.index.count/3,q.low?80:224);
 }
});
test('only exact hand reference, lamp-local position, original bail and post-pose placement differ; all remaining runtime byte-identical',()=>{
 let n=after.replace('const hand=part(elbow,sphere,skin','part(elbow,sphere,skin').replace('side,shoulder,elbow,hand,hip','side,shoulder,elbow,hip');
 n=n.replace('const lantern = new THREE.PointLight(0xffe3a9, high?20:7, 15, 2);\n','const lantern = new THREE.PointLight(0xffe3a9, high?20:7, 15, 2); lantern.position.set(.42, 1.75, .52); player.add(lantern);\n').replace('const lamp=pivot(player,0,0,0)','const lamp=pivot(player,.42,1.13,.22)');
 n=n.replace(segment(n,'// Original wire bail','scene.add(player);'),'').replace('\n  placeLantern();','');assert.equal(n,before);
});
