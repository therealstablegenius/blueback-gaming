import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as THREE from '../../engine/axiom/node_modules/three/build/three.module.js';
function verify(THREE, before, after, core, queen) {
  let n = 0;
  const ok = (condition, label) => { n++; if (!condition) throw Error(label); };
  const near = (a,b) => Math.abs(a-b) < 1e-5;
  const M = (color, roughness, metalness) => new THREE.MeshStandardMaterial({color,roughness,metalness});
  const lit = (color,intensity) => new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity)});
  const from = before.indexOf('    for (let i = 0; i < 7; i++) { const e = i % 2 ? 1 : -1, z = 0 - i * 14, pole');
  const to = before.indexOf(' const sword = this.sword',from);
  ok(from >= 0 && to > from, 'exact baseline block');
  const oldFn = new Function('THREE','M','lit','g',before.slice(from,to));
  const a = after.indexOf('export function streetLights('), b = after.indexOf('export class VeilZone',a);
  ok(a >= 0 && b > a && after.includes('this.streetLights = streetLights(this.low); g.add(this.streetLights)'), 'actual street wiring');
  ok(after.includes('this.streetLights?.traverse((o) => { if (o.isInstancedMesh) o.dispose(); })'), 'scoped instance disposal');
  const fn = new Function('THREE','M',after.slice(a,b).replace('export function','function')+'\nreturn streetLights;')(THREE,M);
  const B = new Function('return '+queen.split('\n').find(x=>x.startsWith('export const B = ')).slice('export const B = '.length).replace(/;$/,''))();
  const line = core.split('\n').find(x=>x.startsWith('const street = '));
  const solids = new Function('B',line+'\nreturn street();')(B);
  const triangles = mesh => mesh.geometry.index.count / 3 * (mesh.isInstancedMesh ? mesh.count : 1);
  const box = (mesh,i) => {
    const m = new THREE.Matrix4(); mesh.getMatrixAt(i,m);
    mesh.geometry.computeBoundingBox();
    const v = new THREE.Vector3().setFromMatrixPosition(m), a = mesh.geometry.boundingBox.min, b = mesh.geometry.boundingBox.max;
    return {center:[v.x,v.y,v.z], min:[a.x+v.x,a.y+v.y,a.z+v.z], max:[b.x+v.x,b.y+v.y,b.z+v.z]};
  };
  const overlap = (a,b) => a.min.every((v,k)=>Math.min(a.max[k],b.max[k])-Math.max(v,b.min[k]) > 0.001);
  const contains = (a,p) => p.every((v,k)=>v>a.min[k]+0.001 && v<a.max[k]-0.001);
  const rows = [];
  for (const low of [false,true]) {
    const g = new THREE.Group(), ctx = {low, mesh(geo,mat,x,y,z){const m = new THREE.Mesh(geo,mat); m.position.set(x,y,z); g.add(m);return m;}};
    oldFn.call(ctx,THREE,M,lit,g);
    const oldMeshes=g.children.filter(o=>o.isMesh), oldLights=g.children.filter(o=>o.isPointLight);
    const now=fn(low), meshes=now.children.filter(o=>o.isInstancedMesh), lights=now.children.filter(o=>o.isPointLight);
    ok(oldMeshes.length===14 && meshes.length===5,'batch counts');
    ok(meshes.every(o=>o.count===7 && o.boundingBox && o.boundingSphere),'valid instance count/bounds');
    const totalOld=oldMeshes.reduce((s,o)=>s+triangles(o),0),totalNew=meshes.reduce((s,o)=>s+triangles(o),0);
    ok(totalOld===1736 && totalNew===(low?700:924),'indexed triangle budget');
    const expected=low?[1,5]:[1,2,4,5];
    ok(oldLights.length===expected.length&&lights.length===expected.length,'preserve exact tier light count');
    const get = key=>meshes.find(o=>o.name==='veil-street-'+key);
    for (let i=0;i<7;i++){
      const e=i%2?1:-1, z=-14*i, pole=box(get('pole'),i),base=box(get('base'),i),arm=box(get('arm'),i),housing=box(get('housing'),i),lens=box(get('lens'),i);
      ok(near(pole.center[0],e*7.4)&&near(pole.center[2],z)&&near(pole.max[1],5.4),'unchanged post origin, height');
      ok(near(pole.min[1],0)&&near(base.min[1],0),'ground plane contact');
      ok(solids.some(s=>near(s.y1,0)&&base.min[0]>=s.x0&&base.max[0]<=s.x1&&base.min[2]>=s.z0&&base.max[2]<=s.z1),'base contained in actual floor');
      ok(overlap(pole,base)&&contains(base,[e*7.4,0.04,z]),'collar-to-post overlap');
      ok(overlap(pole,arm)&&contains(arm,[e*7.4,5.33,z]),'arm intersects solid pole centerline');
      ok(overlap(arm,housing)&&contains(arm,[e*7.2,5.365,z])&&contains(housing,[e*7.2,5.365,z]),'arm-to-housing contact');
      ok(overlap(housing,lens)&&contains(housing,[e*7.1,5.355,z])&&contains(lens,[e*7.1,5.355,z]),'lens seated in housing');
      ok(near(lens.center[0],e*7.1)&&near(lens.center[2],z),'same fixture location');
      const lensColor=new THREE.Color();get('lens').getColorAt(i,lensColor);const oldColor=oldMeshes[2*i+1].material.color;
      ok(near(lensColor.r,oldColor.r)&&near(lensColor.g,oldColor.g)&&near(lensColor.b,oldColor.b),'exact existing warm/off lens color');
      ok(get('housing').material.metalness===0.55 && get('housing').material.roughness===0.56,'plausible original PBR parameters');
      const light=lights.find(l=>l.name==='veil-street-emitter-'+i);
      ok(!!light===expected.includes(i),'exact lit index');
      if(light){
        const previous=oldLights.find(l=>near(l.position.z,z));
        ok(!!previous&&light.intensity===previous.intensity&&light.distance===previous.distance&&light.decay===previous.decay&&light.color.equals(previous.color),'light properties retained');
        ok(near(light.position.x,lens.center[0])&&near(light.position.z,z)&&near(lens.min[1]-light.position.y,0.04),'light below actual lens');
        ok(near(Math.hypot(previous.position.x-e*7.1,previous.position.y-5.4),Math.sqrt(0.41)),'baseline emitter offset');
      }
    }
    rows.push({low,fixtureCount:7,baselineBatches:14,candidateBatches:5,baselineTriangles:totalOld,candidateTriangles:totalNew,lights:lights.length});
  }
  return {assertions:n,rows};
}
const path='axiom0-casino/floor/heavell-kit.js', base='26e9d8355c2e000f3901b760a326d3f97c985150';
const before=execFileSync('git',['show',base+':'+path],{encoding:'utf8'}), after=readFileSync(path,'utf8');
const core=readFileSync('axiom0-casino/floor/heavell-core.js','utf8'), queen=readFileSync('axiom0-casino/floor/queen-core.js','utf8');
const result=verify(THREE,before,after,core,queen);
const mutations=[
 ["detached arm", "e * 7.28, 5.33", "e * 7.8, 5.33"],
 ["detached lens", "e * 7.1, 5.34", "e * 7.1, 5.14"],
 ["floating base", "e * 7.4, 0.04", "e * 7.4, 0.24"],
 ["offset point emitter", "e * 7.1, 5.28", "e * 6.6, 5.0"],
 ["excess mobile lights", "i % 3 && (!low || i % 2)", "i % 3"],
];
const rejected=[];
for (const [name,from,to] of mutations){if(!after.includes(from))throw Error(name+' mutation missing');let failed=false;try{verify(THREE,before,after.replace(from,to),core,queen);}catch(e){failed=true;rejected.push({name,reason:e.message});}if(!failed)throw Error(name+' not caught');}
const summary={...result,rejected,threeRevision:THREE.REVISION};
console.log(JSON.stringify(summary,null,2));mkdirSync('artifacts/heavell-lamps',{recursive:true});writeFileSync('artifacts/heavell-lamps/native.json',JSON.stringify(summary,null,2));