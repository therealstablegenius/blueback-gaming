// Standalone paired regression against the exact checked-out parent. No browser or external IO.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [before,after]=process.argv.slice(2);
assert.ok(before&&after,'usage: node civilian-nose-isolation.mjs <baseline-root> <candidate-root>');
const load=dir=>import(pathToFileURL(resolve(dir,'public/the-don/character-rig.js')));
const [B,A]=await Promise.all([load(before),load(after)]);
const isNasal=(o,u)=>o===u.headSkin||o.isMesh&&Math.abs(o.position.x)<=.06&&o.position.y>=-.085&&o.position.y<=.115&&o.position.z>.23;
function fingerprint(rig,civilian){
  const h=createHash('sha256');let objects=0,meshes=0;
  function read(o){
    if(civilian&&o.parent===rig.userData.head&&isNasal(o,rig.userData))return;
    objects++;
    h.update(JSON.stringify([o.type,o.name,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.visible,o.castShadow,o.receiveShadow]));
    if(o.isMesh){
      meshes++;
      const g=o.geometry,m=o.material;
      h.update(JSON.stringify([g.type,m.type,m.color?.getHex(),m.roughness,m.metalness,m.vertexColors,m.side]));
      const add=a=>{h.update(a.array.constructor.name);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));};
      if(g.index)add(g.index);
      for(const k of Object.keys(g.attributes).sort()){h.update(k);add(g.attributes[k]);}
      for(const k of Object.keys(g.morphAttributes).sort()){h.update(k);for(const a of g.morphAttributes[k])add(a);}
      h.update(JSON.stringify(o.morphTargetInfluences??[]));
    }
    for(const c of o.children)read(c);
  }
  read(rig);return {objects,meshes,sha256:h.digest('hex')};
}
for(const [don,civilian,role] of [[true,false,'don'],[false,false,'partner'],[false,true,'civilian']]){
  const b=B.buildCharacterRig(don,civilian,3),a=A.buildCharacterRig(don,civilian,3);
  for(let i=0;i<=120;i++){
    const p={x:i*.05,z:Math.cos(i*.1),heading:i*.015,hp:i<60?100:20};
    for(const [m,r] of [[B,b],[A,a]])m.updateCharacterRig(r,p,1/60,i===0,null,'checkin',!civilian,.3,.4);
    // Every frame's transform state is checked; full mesh buffers at the checkpoints.
    if(i%30===0){
      const x=fingerprint(b,civilian),y=fingerprint(a,civilian);
      assert.deepEqual(x,y,`${role} checkpoint ${i}`);
      console.log(JSON.stringify({role,frame:i,...y}));
    }else{
      const transforms=r=>{const v=[];r.traverse(o=>{if(civilian&&o.parent===r.userData.head&&isNasal(o,r.userData))return;v.push([o.name,o.position.toArray(),o.rotation.toArray(),o.scale.toArray()]);});return v;};
      assert.deepEqual(transforms(b),transforms(a),`${role} frame ${i}`);
    }
  }
}
console.log('363 paired animation states; 15 geometry/material fingerprint checkpoints passed (civilian head skin and four replaced nasal shells excluded only).');
