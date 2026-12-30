const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
const THREE=require(process.env.THREE_R160 || '../three-r160.cjs');
assert.equal(THREE.REVISION,'160');
const game='public/misfits/number-one-fan/game.js';
function fixture(root,opt) {
  const src=fs.readFileSync(root+'/'+game,'utf8');
  const source=src.slice(src.indexOf('const MAT = {'),src.indexOf('function buildStreet('));
  const context={THREE,colliders:[],dynamics:[],Math};
  vm.createContext(context);
  vm.runInContext(source+'\n globalThis.build=buildHouse; globalThis.H=HOUSE;',context);
  const parent=new THREE.Group(), refs=context.build(parent,opt);
  parent.updateMatrixWorld(true);
  const tray=parent.children.find(m=>m.isMesh && m.position.x===context.H.typePos.x && m.position.y===.95);
  return {parent,refs,tray,colliders:context.colliders,dynamics:context.dynamics};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const bounds=o=>new THREE.Box3().setFromObject(o,true);
const meshBounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);};
const triangles=o=>o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3;
const sign=o=>[o.geometry.type,o.geometry.parameters,o.position.toArray(),o.rotation.toArray(),o.material.color.getHex(),o.material.roughness,o.material.metalness];
const near=(a,b)=>Math.abs(a-b)<1e-6;
const root=process.argv[2]||'candidate';
const a=fixture('baseline',{}), b=fixture(root,{});
const oldM=[],newM=[];a.parent.traverse(o=>{if(o.isMesh)oldM.push(o)});b.parent.traverse(o=>{if(o.isMesh&&!b.tray.children.includes(o)&&!b.refs.typewriter.children.slice(2).includes(o))newM.push(o)});
test('all existing furniture, walls, and original typewriter meshes retain exact signatures',()=>assert.deepEqual(newM.map(sign),oldM.map(sign)));
test('collision arrays and dynamics count do not change',()=>{assert.equal(JSON.stringify(a.colliders),JSON.stringify(b.colliders));assert.equal(a.dynamics.length,b.dynamics.length)});
test('original unsupported deck .91m and typewriter gap .02m remain measurable',()=>{close(meshBounds(b.tray).min.y,.91);close(meshBounds(b.refs.typewriter.children[0]).min.y-meshBounds(b.tray).max.y,.02)});
for(const [label,opt] of [['ordinary',{}],['night',{night:true}],['underworld',{underworld:true,fire:true}]]){
 const x=fixture(root,opt);
 test(label+': four shared-geometry legs physically contact floor and tray, inside existing deck',()=>{
  assert.equal(x.tray.children.length,4);
  assert.equal(new Set(x.tray.children.map(o=>o.geometry)).size,1);
  const deck=meshBounds(x.tray);
  for(const leg of x.tray.children){const q=meshBounds(leg);close(q.min.y,0);close(q.max.y,deck.min.y);assert.ok(q.min.x>=deck.min.x&&q.max.x<=deck.max.x&&q.min.z>=deck.min.z&&q.max.z<=deck.max.z)}
 });
 test(label+': two shared-geometry runners bridge tray/typewriter and stay within base footprint',()=>{
  const feet=x.refs.typewriter.children.slice(2);assert.equal(feet.length,2);assert.equal(new Set(feet.map(o=>o.geometry)).size,1);
  const deck=meshBounds(x.tray),body=meshBounds(x.refs.typewriter.children[0]);
  for(const f of feet){const q=meshBounds(f);close(q.min.y,deck.max.y);close(q.max.y,body.min.y);assert.ok(q.min.x>=body.min.x&&q.max.x<=body.max.x&&q.min.z>=body.min.z&&q.max.z<=body.max.z)}
 });
}
test('budget: six original-model support meshes, +72 triangles, two shared geometries',()=>{
 const added=[...b.tray.children,...b.refs.typewriter.children.slice(2)];assert.equal(added.length,6);assert.equal(added.reduce((n,o)=>n+triangles(o),0),72);assert.equal(new Set(added.map(o=>o.geometry)).size,2)
});
