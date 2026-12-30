// Original Blueback fictional spacecraft array. SI metres; y is the panel normal.
// Independent of geography, flight control, actual spacecraft or electrical simulation.
export const PANEL=Object.freeze({width:1.25,depth:.72,thickness:.045,x:1.54,columns:8,rows:4,marginX:.045,marginZ:.045,gap:.006,cellThickness:.0015});
export const TIERS=Object.freeze({
 high:Object.freeze({cellSolid:true,conductors:2,segments:48}),
 medium:Object.freeze({cellSolid:false,conductors:1,segments:24}),
 mobile:Object.freeze({cellSolid:false,conductors:0,segments:12})
});
export function arrayPlan(tier){
 const p=PANEL,t=TIERS[tier];if(!Object.hasOwn(TIERS,tier))throw new RangeError('unknown array tier');
 const width=(p.width-2*p.marginX-(p.columns-1)*p.gap)/p.columns;
 const depth=(p.depth-2*p.marginZ-(p.rows-1)*p.gap)/p.rows;
 const top=p.thickness/2, surface=top+p.cellThickness;
 const cells=[],conductors=[];
 for(const sign of [-1,1])for(let col=0;col<p.columns;col++)for(let row=0;row<p.rows;row++){
  const x=sign*p.x-p.width/2+p.marginX+width/2+col*(width+p.gap);
  const z=-p.depth/2+p.marginZ+depth/2+row*(depth+p.gap);
  cells.push({x,z,width,depth,base:top,surface,variation:(col*3+row*5+(sign===1?1:0))%4});
  for(let i=0;i<t.conductors;i++){
   const fraction=(i+1)/(t.conductors+1)-.5;
   conductors.push({x:x+width*fraction,z,width:.0015,depth:depth*.92,y:surface+.00008});
  }
 }
 return {tier,cells,conductors,cellArea:cells.length*width*depth,substrateArea:2*p.width*p.depth,span:2*p.x+p.width,
  additionalTriangles:cells.length*(t.cellSolid?12:2)+conductors.length*2,additionalDrawCalls:1+Number(conductors.length>0)};
}
// The caller owns and may dispose returned geometries/materials. No global state or textures.
export function buildArrayDetail(T,tier){
 const plan=arrayPlan(tier),t=TIERS[tier],c=plan.cells[0];
 const group=new T.Group();
 const cellGeometry=t.cellSolid?new T.BoxGeometry(c.width,PANEL.cellThickness,c.depth):new T.PlaneGeometry(c.width,c.depth).rotateX(-Math.PI/2);
 const cellMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.29,metalness:.23});
 const cellMesh=new T.InstancedMesh(cellGeometry,cellMaterial,plan.cells.length);
 const matrix=new T.Matrix4(),palette=[0x203b71,0x24437e,0x29477c,0x1d396c];
 plan.cells.forEach((v,i)=>{
  matrix.makeTranslation(v.x,t.cellSolid?(v.base+v.surface)/2:v.surface,v.z);
  cellMesh.setMatrixAt(i,matrix);cellMesh.setColorAt(i,new T.Color(palette[v.variation]));
 });
 cellMesh.instanceMatrix.needsUpdate=true;cellMesh.instanceColor.needsUpdate=true;
 cellMesh.computeBoundingBox();cellMesh.computeBoundingSphere();group.add(cellMesh);
 if(plan.conductors.length){
  const v=plan.conductors[0],g=new T.PlaneGeometry(v.width,v.depth).rotateX(-Math.PI/2);
  const m=new T.MeshStandardMaterial({color:0xb0bac5,roughness:.39,metalness:.65});
  const mesh=new T.InstancedMesh(g,m,plan.conductors.length);
  plan.conductors.forEach((a,i)=>{matrix.makeTranslation(a.x,a.y,a.z);mesh.setMatrixAt(i,matrix)});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);
 }
 return {group,plan,dispose(){for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}}};
}
