// Test-only native/browser geometry probe of original room. No production import.
export function measureYoke(THREE,panel,yoke){
 const body=panel.children[0],hub=yoke.children.at(-1),shaft=panel.getObjectByName('yoke-steering-column');
 const screen=panel.children.find(o=>o.geometry?.type==='PlaneGeometry');
 const original=yoke.rotation.clone(),grid=[-4,-3,-2,-1,0,1,2,3,4];
 const bounds=o=>{
  const m=new THREE.Matrix4().copy(panel.matrixWorld).invert().multiply(o.matrixWorld);
  const pos=o.geometry.attributes.position, box=new THREE.Box3(),v=new THREE.Vector3();
  for(let n=0;n<pos.count;n++)box.expandByPoint(v.fromBufferAttribute(pos,n).applyMatrix4(m));
  return box;
 };
 const gap=(a,b)=>Math.hypot(...['x','y','z'].map(k=>Math.max(0,a.min[k]-b.max[k],b.min[k]-a.max[k])));
 const clearance=(mesh,point,r)=>{
  const pos=mesh.worldToLocal(point.clone()),g=mesh.geometry.parameters;
  return Math.min(g.width/2-Math.abs(pos.x),g.height/2-Math.abs(pos.y),g.depth/2-Math.abs(pos.z))-r;
 };
 let n=0,contact=0,boxContact=0,minGap=Infinity,maxGap=-Infinity,minContain=Infinity,minScreen=Infinity,neutral=null,gripGap=Infinity;
 try{
  for(const p of grid)for(const r of grid){
   const pitch=p*.08,roll=r*.2;yoke.rotation.set(-pitch*.65,0,-roll*.48,original.order);panel.updateWorldMatrix(true,true);
   const b=bounds(body),h=bounds(hub),delta=h.min.z-b.max.z;minGap=Math.min(minGap,delta);maxGap=Math.max(maxGap,delta);n++;
   if(p===0&&r===0)neutral=delta;
   if(shaft){
    const s=bounds(shaft),g=shaft.geometry.parameters,rad=Math.max(g.radiusTop,g.radiusBottom);
    const a=shaft.localToWorld(new THREE.Vector3(0,-g.height/2,0)),z=shaft.localToWorld(new THREE.Vector3(0,g.height/2,0));
    const cap=Math.max(Math.min(clearance(body,a,rad),clearance(hub,z,rad)),Math.min(clearance(body,z,rad),clearance(hub,a,rad)));
    minContain=Math.min(minContain,cap);if(cap>=-1e-8)contact++;
    if(s.intersectsBox(b)&&s.intersectsBox(h))boxContact++;
    minScreen=Math.min(minScreen,gap(s,bounds(screen)));
    for(const grip of yoke.children.slice(1,3))gripGap=Math.min(gripGap,gap(s,bounds(grip)));
   }
  }
 }finally{yoke.rotation.copy(original);panel.updateWorldMatrix(true,true);}
 let meshes=0;panel.traverse(o=>{if(o.isMesh)meshes++});
 const nullable=x=>Number.isFinite(x)?x:null;
 return {three:THREE.REVISION,samples:n,contact,boxContact,neutral,minGap,maxGap,minContain:nullable(minContain),minScreen:nullable(minScreen),gripGap:nullable(gripGap),meshes,shaft:shaft?{parent:shaft.parent===panel,length:shaft.geometry.parameters.height,radius:shaft.geometry.parameters.radiusTop}:null};
}
