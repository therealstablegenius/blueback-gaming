import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const floor=new URL('./axiom0-casino/floor/',import.meta.url).href;
const threeURL=new URL('three.module.js',floor);
registerHooks({
  resolve(specifier,ctx,next){if(specifier.endsWith('three.module.js')&&!existsSync(threeURL))return next('three',ctx);return next(specifier,ctx);},
  load(url,ctx,next){if(url.startsWith(floor)&&url.endsWith('.js'))return {format:'module',source:readFileSync(fileURLToPath(url),'utf8'),shortCircuit:true};return next(url,ctx);}
});
globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false});
const THREE=await import(threeURL.href);
const {makeShowcasePlatform,followShowcaseContact}=await import('./axiom0-casino/floor/level-zero-ui.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<2e-6,`${a} != ${b}`);
const box=o=>new THREE.Box3().setFromObject(o,true);
for(const [tier,segments,size] of [['low',24,32],['medium',32,64],['high',40,64]]){
  test(tier+' deck has continuous layers and exact previous metric envelope',()=>{
    for(const combat of [false,true]){
      const s=makeShowcasePlatform(combat,tier),root=s.root;
      const names=['skirt','edge-band','deck'];const bounds=names.map(n=>box(root.getObjectByName(n)));
      close(bounds[0].min.y,-.11);close(bounds[2].max.y,-.01);
      close(bounds[0].max.y,bounds[1].min.y);close(bounds[1].max.y,bounds[2].min.y);
      const radius=combat?2.45:.86;close(bounds[1].max.x,radius);close(bounds[1].min.x,-radius);
      for(const n of names){const m=root.getObjectByName(n);assert.ok(m.material.isMeshStandardMaterial);assert.equal(m.geometry.parameters.radialSegments,segments);assert.ok(m.userData.ownedMaterial);assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));}
      assert.ok(root.getObjectByName('edge-band').material.metalness>root.getObjectByName('deck').material.metalness);
      assert.ok(root.getObjectByName('deck').material.roughness>root.getObjectByName('edge-band').material.roughness);
    }
  });
  test(tier+' shared analytic contact stays within deck and tracks both figures',()=>{
    const s=makeShowcasePlatform(true,tier),h=s.heroShadow,e=s.enemyShadow;
    assert.equal(h.geometry,e.geometry);assert.equal(h.material,e.material);assert.equal(h.material.map,s.texture);
    assert.ok(h.material.transparent&&!h.material.depthWrite);
    close(box(h).min.y,-.0095);close(box(e).max.y,-.0095);
    const alpha=(x,y)=>s.texture.image.data[(y*size+x)*4+3];
    assert.equal(s.texture.image.width,size);assert.equal(s.texture.image.height,size);assert.equal(s.texture.image.data.length,size*size*4);
    assert.equal(alpha(0,0),0);assert.equal(alpha(size-1,size-1),0);assert.ok(alpha(size/2,size/2)>100);assert.ok(alpha(size/2,size/2)>alpha(size/4,size/2));assert.equal(alpha(0,size/2),0);
    for(const t of [0,.25,.5,.75,1]){
      const hero={position:{x:-1.03+Math.sin(Math.PI*t)*.55,z:0}},enemy={position:{x:1.03+Math.sin(Math.PI*t)*.22,z:0}};
      followShowcaseContact(s,hero,enemy);close(h.position.x,hero.position.x);close(e.position.x,enemy.position.x);
      for(const m of [h,e]){const b=box(m);for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])assert.ok(Math.hypot(x,z)<2.438);}
    }
    const preview=makeShowcasePlatform(false,tier);assert.equal(preview.enemyShadow,null);followShowcaseContact(preview,{position:{x:0,z:0}},null);const b=box(preview.heroShadow);assert.ok(Math.hypot(b.max.x,b.max.z)<.848);
  });
  test(tier+' stage budget is bounded and shares texture/buffers',()=>{
    const s=makeShowcasePlatform(true,tier),materials=new Set(),geometries=new Set();let triangles=0,batches=0;
    s.root.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;batches++;materials.add(o.material);geometries.add(o.geometry);}});
    const result={tier,triangles,batches,materials:materials.size,uniqueGeometries:geometries.size,textureBytes:s.texture.image.data.byteLength};console.log(JSON.stringify(result));
    assert.equal(triangles,12*segments+4);assert.equal(batches,5);assert.equal(materials.size,4);assert.equal(geometries.size,4);
  });
}
