import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve, dirname, join } from 'node:path';

const source = resolve(process.env.DRAC_SOURCE || 'axiom0-casino/floor/afro-drac.js');
const T = await import(pathToFileURL(join(dirname(source), 'three.module.js')));
const { createAfroDrac } = await import(pathToFileURL(source));
assert.equal(T.REVISION,'170');

function fixture(){
  const old = Math.random;
  let seed=1357911;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  try {return createAfroDrac(new T.Scene());} finally { Math.random=old; }
}
function meshes(root){const list=[];root.traverse(o=>{if(o.isMesh)list.push(o)});return list;}
function shown(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
const triangles=objects=>objects.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
function partition(drac){
  // Direct children in original model order: torso, medallion, head, afro, eyes,
  // fangs, cape, then independent hypnosis, mist and five orbiting bats.
  const roots=drac.mesh.children;
  assert.equal(roots.length,16);
  assert.equal(roots[0].geometry.type,'CapsuleGeometry');
  assert.equal(roots[1].geometry.type,'OctahedronGeometry');
  assert.equal(roots[2].geometry.type,'SphereGeometry');
  assert.equal(roots[9].geometry.type,'RingGeometry');
  assert.equal(roots[10].children.length,10);
  return {body:roots.slice(0,9).flatMap(meshes),ring:roots[9],mist:roots[10],bats:roots.slice(11)};
}
test('solid body is one visual state; no detached eyes, fangs or medallion during mist',()=>{
  const d=fixture(),p=partition(d);
  const before=p.body.filter(shown);
  assert.equal(before.length,15);
  assert.equal(d.triggerMistDash(),true);
  const during=p.body.filter(shown);
  const counts={solidMeshes:before.length,solidTriangles:triangles(before),leakedMeshes:during.length,leakedTriangles:triangles(during),mistMeshes:meshes(p.mist).filter(shown).length,bats:p.bats.filter(shown).length};
  console.log(JSON.stringify(counts));
  assert.equal(during.length,0);
  assert.equal(counts.mistMeshes,10);
  assert.equal(counts.bats,5);
});
test('dash duration, repeat guard, energy accounting and complete restoration unchanged',()=>{
  const d=fixture(),p=partition(d);
  const before=p.body.map(o=>o.uuid);
  assert.equal(d.triggerMistDash(),true);assert.equal(d.state.bloodEnergy,80);
  assert.equal(d.triggerMistDash(),false);
  for(let i=0;i<8;i++)d.update(.05);
  assert.equal(d.state.isMistDashing,true);assert.equal(p.mist.visible,true);
  assert.equal(d.state.bloodEnergy.toFixed(3),'83.200');
  d.update(.051);
  assert.equal(d.state.isMistDashing,false);assert.equal(p.mist.visible,false);
  assert.deepEqual(p.body.filter(shown).map(o=>o.uuid),before);
  assert.equal(d.triggerMistDash(),true);
  for(let i=0;i<10;i++)d.update(.05);
  assert.equal(d.state.isMistDashing,false);
  assert.deepEqual(p.body.filter(shown).map(o=>o.uuid),before);
});
test('independent hypnosis and cape controls retain their behavior',()=>{
  const d=fixture(),p=partition(d);
  const target={position:new T.Vector3(0,0,3)};
  assert.deepEqual(d.triggerHypnosis([target]),[target]);
  assert.equal(d.triggerMistDash(),true);
  assert.equal(p.ring.material.opacity,.9);
  d.update(.05,true,true);
  assert.equal(d.state.isGliding,true);
  assert.equal(d.state.isHypnotizing,true);assert.equal(p.ring.visible,true);
  assert.ok(p.ring.material.opacity>0);
  assert.ok(p.bats.every(shown));
  for(let i=0;i<18;i++)d.update(.05,false,false);
  assert.equal(d.state.isHypnotizing,false);
  assert.equal(p.ring.material.opacity,0);
  assert.equal(p.ring.position.z,.4);
  assert.equal(d.state.isGliding,false);
  assert.equal(p.body.filter(shown).length,15);
});
