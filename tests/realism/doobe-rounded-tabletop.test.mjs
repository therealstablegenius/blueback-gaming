import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../axiom0-casino/floor/three.module.js';
import * as cafeteria from '../../axiom0-casino/floor/doobe-cafeteria.js';
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const vec=(p,i)=>new THREE.Vector3().fromBufferAttribute(p,i);
const key=v=>v.toArray().map(x=>Math.round(x*1e7)).join(',');
const triangleCount=g=>(g.index?.count??g.attributes.position.count)/3;

for(const low of [false,true]) test(`closed rounded tabletop: ${low?'mobile':'standard'}`,()=>{
  for(const kind of ['edge','laminate']){
    const g=cafeteria.tabletopGeometry(kind,low),p=g.attributes.position,n=g.attributes.normal;
    const w=kind==='edge'?2.44:2.42,d=kind==='edge'?.76:.74;
    const r=kind==='edge'?.035:.025;
    const expected=low?48:80;
    assert.equal(triangleCount(g),expected);
    const b=g.boundingBox;
    for(const a of ['x','y','z']){near(b.min[a],-.5);near(b.max[a],.5);}
    const edges=new Map();let top=0,bottom=0,side=0,cornerVertices=0;
    for(let i=0;i<p.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>vec(p,i+j));
      const normal=b.clone().sub(a).cross(c.clone().sub(a));
      assert.ok(normal.length()>1e-10);
      normal.normalize();near(normal.dot(vec(n,i)),1,1e-5);
      if(a.y===.5&&b.y===.5&&c.y===.5){near(normal.y,1);top++;}
      else if(a.y===-.5&&b.y===-.5&&c.y===-.5){near(normal.y,-1);bottom++;}
      else {near(normal.y,0);assert.ok(normal.x*a.x+normal.z*a.z>0);side++;}
      for(const [v,q] of [[a,b],[b,c],[c,a]]){const names=[key(v),key(q)].sort();const k=names.join('|');edges.set(k,(edges.get(k)||0)+1);}
      for(const v of [a,b,c]){
        const x=Math.abs(v.x*w),z=Math.abs(v.z*d);
        if(x>w/2-r-1e-6&&z>d/2-r-1e-6){
          near(Math.hypot(x-(w/2-r),z-(d/2-r)),r,2e-6);
          cornerVertices++;
        }
        assert.ok(Math.abs(x-w/2)>1e-6||Math.abs(z-d/2)>1e-6,'sharp corner retained');
      }
    }
    assert.ok(cornerVertices>0);
    assert.equal(top,low?12:20);assert.equal(bottom,top);assert.equal(side,2*top);
    assert.ok([...edges.values()].every(n=>n===2),'closed manifold edges');
    g.dispose();
  }
});

test('actual instanced scene retains original placement, support and draws; tiered triangle cost',()=>{
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};
  for(const low of [false,true]){
    const group=cafeteria.makeDoobeCafeteria({low});
    const plan=cafeteria.cafeteriaPlan(low),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion();
    const batch=group.children.filter(x=>x.isInstancedMesh);
    assert.equal(batch.length,5);assert.equal(group.children.length,8);
    let triangles=0;
    for(const mesh of batch){
      const kind=mesh.name.replace('doobe-cafeteria-',''),parts=plan.filter(p=>p.kind===kind);
      assert.equal(mesh.count,parts.length);
      triangles+=triangleCount(mesh.geometry)*mesh.count;
      for(const [i,p] of parts.entries()){
        mesh.getMatrixAt(i,matrix);matrix.decompose(position,rotation,scale);
        [p.x,p.y,p.z,p.w,p.h,p.d].forEach((n,j)=>near([...position.toArray(),...scale.toArray()][j],n));
      }
      if(kind!=='edge'&&kind!=='laminate')assert.equal(triangleCount(mesh.geometry),12);
      else assert.equal(triangleCount(mesh.geometry),low?48:80);
    }
    assert.equal(triangles+6,low?1374:1710);
    const label=group.children.filter(x=>x.name.startsWith('doobe-table-label'));
    assert.equal(label.length,3);for(const [i,l] of label.entries()){near(l.position.y,.741);near(l.position.x,cafeteria.STATIONS[i][0]);near(l.position.z,cafeteria.STATIONS[i][1]);}
    batch.forEach(m=>m.geometry.dispose());
  }
});
