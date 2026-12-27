import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
// Browser floor lives under a CommonJS package. Load the exact ESM source;
// fall back to the project's pinned Three 0.170.0 dependency when not staged.
const floorURL=new URL('./axiom0-casino/floor/',import.meta.url).href;
const threeURL=new URL('three.module.js',floorURL);
registerHooks({
  resolve(specifier,context,next){
    if(specifier.endsWith('three.module.js')&&!existsSync(threeURL))return next('three',context);
    return next(specifier,context);
  },
  load(url,context,next){
    if(url.startsWith(floorURL)&&url.endsWith('.js'))return {format:'module',source:readFileSync(fileURLToPath(url),'utf8'),shortCircuit:true};
    return next(url,context);
  }
});
const THREE=await import(threeURL.href);
globalThis.location={search:''};
globalThis.matchMedia=()=>({matches:false});
const {makeOpponent}=await import('./axiom0-casino/floor/level-zero-ui.js');

function boxes(root,name){
  root.updateMatrixWorld(true);
  const mesh=root.getObjectByName(name);assert.ok(mesh,name);
  const bounds=mesh.geometry.boundingBox??(mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox);
  const n=mesh.isInstancedMesh?mesh.count:1,out=[];
  for(let i=0;i<n;i++){
    const transform=mesh.matrixWorld.clone(),instance=new THREE.Matrix4();
    if(mesh.isInstancedMesh){mesh.getMatrixAt(i,instance);transform.multiply(instance);}
    out.push(bounds.clone().applyMatrix4(transform));
  }
  return out;
}
function budget(root){
  let triangles=0,batches=0;const materials=new Set();
  root.traverse(o=>{if(o.isMesh){const g=o.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);batches++;materials.add(o.material);}});
  return {triangles,batches,materials:materials.size};
}
for(const low of [false,true]) {
  test((low?'low':'high')+' exactly grounded and same human-scale envelope',()=>{
    const root=makeOpponent(low),bounds=new THREE.Box3().setFromObject(root,true);
    const soles=boxes(root,'sole');
    assert.equal(soles.length,2);for(const sole of soles)assert.ok(Math.abs(sole.min.y+.01)<1e-6);
    assert.ok(Math.abs(bounds.min.y+.01)<1e-6);
    assert.ok(Math.abs(bounds.max.y-1.79)<1e-6);
    assert.ok(bounds.max.x-bounds.min.x<1.2);
    assert.ok(bounds.max.z-bounds.min.z<.8);
  });
  test((low?'low':'high')+' named contact paths connected at actual geometry bounds',()=>{
    const root=makeOpponent(low);
    const chain=['sole','boot-shell','shin','knee','thigh','pelvis','torso','upper-rim','neck','head'];
    const arms=['torso','shoulder','upper-arm','elbow','forearm','hand'];
    for(const names of [chain,arms])for(let i=0;i<names.length-1;i++){
      const a=boxes(root,names[i]),b=boxes(root,names[i+1]);
      for(let side=0;side<Math.max(a.length,b.length);side++)
        assert.ok(a[Math.min(side,a.length-1)].intersectsBox(b[Math.min(side,b.length-1)]),names.slice(i,i+2).join('→'));
    }
  });
  test((low?'low':'high')+' conformal visor, seated rune, finite owned PBR geometry',()=>{
    const root=makeOpponent(low),v=root.getObjectByName('visor'),r=root.getObjectByName('rune');
    assert.ok(r&&root.userData.rune===r,'named live rune');
    assert.ok(boxes(root,'chest-bezel')[0].intersectsBox(boxes(root,'torso')[0]));
    assert.ok(boxes(root,'chest-bezel')[0].intersectsBox(boxes(root,'rune')[0]));
    const positions=v.geometry.attributes.position;root.updateMatrixWorld(true);
    const head=root.getObjectByName('head'),ray=new THREE.Raycaster();
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
      ray.set(new THREE.Vector3(x,y,1),new THREE.Vector3(0,0,-1));const hit=ray.intersectObject(head)[0];
      assert.ok(hit);assert.ok(Math.abs(z-hit.point.z-.006)<2e-6);
    }
    root.traverse(o=>{if(o.isMesh){assert.ok(o.material.isMeshStandardMaterial);assert.ok(o.material.roughness>=0&&o.material.roughness<=1);assert.ok(o.material.metalness>=0&&o.material.metalness<=1);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});
  });
}
test('quality levels bound geometry, materials and batch costs; low shares scale',()=>{
  const high=makeOpponent(false),low=makeOpponent(true),a=budget(high),b=budget(low);
  console.log(JSON.stringify({high:a,low:b}));
  assert.ok(a.triangles<5500&&b.triangles<3000&&b.triangles<a.triangles*.70);
  assert.equal(a.batches,b.batches);assert.ok(a.batches<=18);assert.equal(a.materials,4);assert.equal(b.materials,4);
});

test('existing encounter DOM handler preserves turn state, win/continue and cleanup (Node EventTarget fixture)',async()=>{
  const {fight}=await import('./axiom0-casino/floor/level-zero-ui.js');
  const {HOWARD,startBattle,takeTurn}=await import('./axiom0-casino/floor/level-zero-core.js');
  class Element extends EventTarget {
    constructor(action){super();this.dataset={action};this.hidden=false;this.disabled=false;this.textContent='';}
    focus(){this.focused=true;}
    click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
  }
  const ids=['lz-battle','lz-combat-stage','lz-retry','lz-continue','lz-opponent','lz-combat-hero','lz-resolve','lz-integrity','lz-resolve-label','lz-integrity-label','lz-intent','lz-combat-log'];
  const elements=Object.fromEntries(ids.map(k=>[k,new Element()]));
  const actions=['strike','guard','focus'].map(a=>new Element(a));
  elements['lz-battle'].querySelectorAll=()=>actions;globalThis.document={getElementById:id=>elements[id]};
  const seen=[];
  const showcase={show:(...args)=>seen.push(['show',args[2]]),animate:a=>seen.push(['animate',a]),pause:()=>seen.push(['pause'])};
  const result=fight({level:1,opponent:'Fictional construct',profile:HOWARD,difficulty:'standard',showcase});
  try{
    let state=startBattle(1,HOWARD,'standard');const chosen={advance:'strike',barrier:'focus',surge:'guard'};
    for(let i=0;i<20&&state.status==='active';i++){
      const action=chosen[state.intent];actions.find(a=>a.dataset.action===action).click();state=takeTurn(state,action);
      assert.equal(elements['lz-resolve'].value,state.resolve);assert.equal(elements['lz-integrity'].value,state.enemy);
    }
    assert.equal(state.status,'won');assert.ok(actions.every(a=>a.disabled));assert.equal(elements['lz-continue'].hidden,false);
    elements['lz-continue'].click();assert.equal(await result,true);assert.equal(elements['lz-battle'].hidden,true);
    assert.deepEqual(seen[0],['show',true]);assert.deepEqual(seen.at(-1),['pause']);
    const count=seen.length;elements['lz-continue'].click();assert.equal(seen.length,count);
  }finally{delete globalThis.document;}
});
