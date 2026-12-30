import test from 'node:test';
import assert from 'node:assert/strict';
import {arrayPlan,PANEL,TIERS,buildArrayDetail} from './array.mjs';
import * as T from '../../../engine/axiom/node_modules/three/build/three.module.js';
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
test('same metric cell layout and positive gaps for all tiers',()=>{
 const p=PANEL;
 for(const tier of Object.keys(TIERS)){
  const v=arrayPlan(tier);assert.equal(v.cells.length,64);near(v.span,4.33);
  near(v.substrateArea,1.8);near(v.cellArea,2*(1.25-.09-7*.006)*(.72-.09-3*.006));
  for(const a of v.cells){assert.ok(Math.abs(Math.abs(a.x)-p.x)+a.width/2<=p.width/2-p.marginX+1e-9);
   assert.ok(Math.abs(a.z)+a.depth/2<=p.depth/2-p.marginZ+1e-9);near(a.base,p.thickness/2);near(a.surface-a.base,p.cellThickness);}
  for(let i=0;i<v.cells.length;i++)for(let j=i+1;j<v.cells.length;j++){
   const a=v.cells[i],b=v.cells[j],gx=Math.abs(a.x-b.x)-(a.width+b.width)/2,gz=Math.abs(a.z-b.z)-(a.depth+b.depth)/2;
   assert.ok(gx>=p.gap-1e-9||gz>=p.gap-1e-9,'overlap or missing seam');
  }
  for(const c of v.conductors){
   assert.equal(v.cells.filter(a=>Math.abs(c.x-a.x)+c.width/2<=a.width/2&&Math.abs(c.z-a.z)+c.depth/2<=a.depth/2&&c.y>a.surface&&c.y-a.surface<.0001).length,1);
  }
 }
 assert.deepEqual(arrayPlan('high').cells,arrayPlan('mobile').cells);
 assert.throws(()=>arrayPlan('toString'),RangeError);assert.throws(()=>arrayPlan('unknown'),RangeError);
});
test('actual Three r170 instancing, cell/contact bounds and triangle budgets',()=>{
 assert.equal(T.REVISION,'170');
 for(const [tier,expected,calls] of [['high',1024,2],['medium',256,2],['mobile',128,1]]){
  const {group,plan,dispose}=buildArrayDetail(T,tier);assert.equal(group.children.length,calls);
  let triangles=0;for(const m of group.children){assert.ok(m.isInstancedMesh);triangles+=m.count*m.geometry.index.count/3;assert.ok(m.material.roughness>=0&&m.material.roughness<=1);assert.ok(m.material.metalness>=0&&m.material.metalness<=1);}
  assert.equal(triangles,expected);assert.equal(triangles,plan.additionalTriangles);assert.equal(calls,plan.additionalDrawCalls);
  const box=new T.Box3().setFromObject(group);
  near(box.max.x,PANEL.x+PANEL.width/2-PANEL.marginX,1e-6);near(box.min.x,-box.max.x,1e-6);
  assert.ok(box.min.y>=PANEL.thickness/2-1e-6);near(box.max.y,PANEL.thickness/2+PANEL.cellThickness+(tier==='mobile'?0:.00008),1e-6);
  near(box.max.z,PANEL.depth/2-PANEL.marginZ,1e-6);near(box.min.z,-box.max.z,1e-6);
  const matrix=new T.Matrix4();group.children[0].getMatrixAt(9,matrix);near(matrix.elements[13],TIERS[tier].cellSolid?(plan.cells[9].base+plan.cells[9].surface)/2:plan.cells[9].surface,1e-6);
  let disposals=0;for(const m of group.children){m.geometry.addEventListener('dispose',()=>disposals++);m.material.addEventListener('dispose',()=>disposals++);}
  dispose();assert.equal(disposals,calls*2);
 }
});
