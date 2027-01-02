import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from '../public/the-don/character-rig.js';

const earParts=rig=>rig.userData.head.children.filter(o=>o.isMesh&&(
  o.name.startsWith('civilian-ear-')||Math.abs(o.position.x)>.25&&Math.abs(o.position.y+.004)<.001
));
const triangles=o=>o.geometry.index.count/3;
const bounds=o=>{o.geometry.computeBoundingBox();o.updateMatrix();return o.geometry.boundingBox.clone().applyMatrix4(o.matrix)};
const headState={x:0,z:0,hp:100,heading:0};

test('civilian ears use one closed, mirrored skin surface per side with a reduced geometry budget',t=>{
  const rig=buildCharacterRig(false,true),ears=earParts(rig);
  t.diagnostic(JSON.stringify({draws:ears.length,vertices:ears.reduce((n,e)=>n+e.geometry.attributes.position.count,0),triangles:ears.reduce((n,e)=>n+triangles(e),0),bounds:ears.map(e=>[bounds(e).min.toArray(),bounds(e).max.toArray()])}));
  assert.equal(ears.length,2);
  const a=ears[0].geometry.attributes.position,b=ears[1].geometry.attributes.position;
  for(let i=0;i<a.count;i++)assert.ok(Math.abs(a.getX(i)+b.getX(i))<1e-7&&a.getY(i)===b.getY(i)&&a.getZ(i)===b.getZ(i));
  for(const ear of ears){
    assert.match(ear.name,/^civilian-ear-/);
    assert.equal(ear.material,rig.userData.headSkin.material);
    assert.equal(ear.material.roughness,.73);assert.equal(ear.material.metalness,0);
    const g=ear.geometry,p=g.attributes.position,n=g.attributes.normal,idx=g.index.array,edges=new Map();
    assert.equal(p.count,242);assert.equal(triangles(ear),480);
    assert.ok([...p.array,...n.array].every(Number.isFinite));
    let volume=0,minArea=Infinity;
    const a=new T.Vector3(),b=a.clone(),c=a.clone();
    for(let i=0;i<idx.length;i+=3){
      a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);
      volume+=a.dot(new T.Vector3().crossVectors(b,c))/6;
      minArea=Math.min(minArea,new T.Triangle(a,b,c).getArea());
      for(let j=0;j<3;j++){
        const x=idx[i+j],y=idx[i+(j+1)%3],key=[Math.min(x,y),Math.max(x,y)].join(':');
        const e=edges.get(key)||{count:0,direction:0};
        e.count++;e.direction+=x<y?1:-1;edges.set(key,e);
      }
    }
    assert.ok([...edges.values()].every(e=>e.count===2&&e.direction===0));
    assert.ok(volume>.0002&&minArea>1e-8);
    const bb=bounds(ear);assert.ok(Math.max(Math.abs(bb.min.x),Math.abs(bb.max.x))<=.33);
    assert.ok(bb.max.y<=.09&&bb.min.y>=-.098);
    t.diagnostic(JSON.stringify({ear:ear.name,volume,minArea,edges:edges.size}));
  }
});

test('civilian cartilage has physical relief and intersects the actual scalp at the medial rim throughout motion',t=>{
  const rig=buildCharacterRig(false,true,3),u=rig.userData,ears=earParts(rig);
  assert.equal(ears.length,2);
  const metrics=[];
  for(const ear of ears){
    const p=ear.geometry.attributes.position,side=Math.sign(p.getX(0));
    const at=(ring,angle=0)=>1+(ring-1)*24+angle;
    const depth=i=>.573576*(side*p.getX(i)-.273)+.819152*(p.getZ(i)+.020);
    const helix=depth(at(5))-depth(0),ridge=depth(at(3))-depth(at(4));
    assert.ok(helix>.029&&ridge>.009);
    let buried=Infinity,exposed=-Infinity,checks=0;
    for(const pose of [{x:0,z:0,hp:100,heading:0},{x:0,z:1,hp:100,heading:.4},{x:1,z:2,hp:20,heading:1.2}]){
      updateCharacterRig(rig,pose,.08,checks===0);rig.updateMatrixWorld(true);
      const sample=(angle,ring=7)=>{
        const i=at(ring,angle),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const ray=new T.Raycaster(u.head.localToWorld(new T.Vector3(side*.7,y,z)),new T.Vector3(-side,0,0).transformDirection(u.head.matrixWorld));
        const hit=ray.intersectObject(u.headSkin,false)[0];
        assert.ok(hit);
        checks++;
        return side*(x-u.head.worldToLocal(hit.point.clone()).x);
      };
      const medial=sample(12),outer=sample(0),helix=sample(0,5);
      assert.ok(medial<-.02&&outer>.018&&helix>.025,JSON.stringify({medial,outer,helix,side,pose}));
      buried=Math.min(buried,medial);exposed=Math.max(exposed,helix);
      assert.deepEqual(rig.position.toArray(),[pose.x,0,pose.z]);
      assert.equal(ear.parent,u.head);
    }
    metrics.push({side,helixDepth:helix,ridgeDepth:ridge,buried,exposed,checks});
  }
  t.diagnostic(JSON.stringify(metrics));
});

test('new civilian pinnae are only present on the survivor role, keeping both hero profiles intact',()=>{
  for(const don of [true,false]){
    const hero=buildCharacterRig(don);
    assert.equal(hero.getObjectByName('civilian-ear-left'),undefined);
    assert.equal(hero.getObjectByName('civilian-ear-right'),undefined);
    assert.equal(earParts(hero).length,don?0:4);
    updateCharacterRig(hero,headState,0,true);
  }
});
