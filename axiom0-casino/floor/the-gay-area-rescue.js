// Original fictional civilian rescue aircraft for The Gay Area.
// Three r170 compatible; metres, Y-up, nose toward -Z. Presentation only.
// No identifiable real vehicle, engineering blueprint, logo or flight physics.
export const RESCUE_BUDGETS = Object.freeze({
 high: Object.freeze({ sections: 24, tubes: 12, triangles: 3000, draws: 12 }),
 medium: Object.freeze({ sections: 16, tubes: 8, triangles: 2200, draws: 12 }),
 mobile: Object.freeze({ sections: 12, tubes: 6, triangles: 1600, draws: 12 })
});

export function buildRescueHelicopter(T, { quality = 'high' } = {}) {
 const q = RESCUE_BUDGETS[quality] || RESCUE_BUDGETS.medium;
 const root = new T.Group(); root.name = 'fictional-rescue-airframe';
 const main = new T.Group(); main.name = 'main-rotor'; main.position.set(0,1.5,0);
 const tail = new T.Group(); tail.name = 'tail-rotor'; tail.position.set(.23,.71,4.76);
 root.add(main,tail);
 const mat = {
  paint: new T.MeshStandardMaterial({ color:0xe59743, metalness:.18, roughness:.46 }),
  white: new T.MeshStandardMaterial({ color:0xf0e7d6, metalness:.08, roughness:.53 }),
  glass: new T.MeshStandardMaterial({ color:0x24445c, metalness:.15, roughness:.20 }),
  dark: new T.MeshStandardMaterial({ color:0x232832, metalness:.20, roughness:.67 }),
  alloy: new T.MeshStandardMaterial({ color:0x929da7, metalness:.72, roughness:.32 }),
  red: new T.MeshStandardMaterial({ color:0xb72c37, emissive:0x5c0910, emissiveIntensity:.45, roughness:.45 }),
  green: new T.MeshStandardMaterial({ color:0x31936b, emissive:0x0f3d25, emissiveIntensity:.45, roughness:.45 })
 };
 // Bake same-material details into a small number of indexed static batches.
 // Rotor and body buckets are separate; the two existing pivots remain dynamic.
 const buckets = new Map(), axis = new T.Vector3(0,1,0);
 function add(group,key,geo,position=[0,0,0],rotation=new T.Quaternion(),scale=[1,1,1],subset=null) {
  const id=group.uuid+key;
  if(!buckets.has(id))buckets.set(id,{group,key,p:[],n:[],i:[]});
  const b=buckets.get(id);
  const matrix=new T.Matrix4().compose(new T.Vector3(...position),rotation,new T.Vector3(...scale));
  const g=geo.clone().applyMatrix4(matrix), p=g.getAttribute('position'), n=g.getAttribute('normal');
  const ix=subset||g.index?.array||Array.from({length:p.count},(_,j)=>j), remap=new Map();
  for(const j of ix){
   if(!remap.has(j)){remap.set(j,b.p.length/3);b.p.push(p.getX(j),p.getY(j),p.getZ(j));b.n.push(n.getX(j),n.getY(j),n.getZ(j))}
   b.i.push(remap.get(j));
  }
  g.dispose();
 }
 function box(group,key,x,y,z,w,h,d,rot=0) {
  const g=new T.BoxGeometry(w,h,d), r=new T.Quaternion().setFromAxisAngle(axis,rot);
  add(group,key,g,[x,y,z],r);g.dispose();
 }
 function tube(group,key,a,b,ra,rb=ra) {
  const av=new T.Vector3(...a), bv=new T.Vector3(...b), d=bv.clone().sub(av);
  const g=new T.CylinderGeometry(rb,ra,d.length(),q.tubes,1,false);
  add(group,key,g,av.clone().add(bv).multiplyScalar(.5).toArray(),new T.Quaternion().setFromUnitVectors(axis,d.normalize()));g.dispose();
 }
 // Elliptical cross-sections. Shared indexed normals keep window panes flush
 // with the fuselage instead of intersecting detached glass spheres.
 function loft(group,rings,materialAt) {
  const N=q.sections, positions=[], all=[], parts={};
  const tri=(key,a,b,c)=>{all.push(a,b,c);(parts[key]??=[]).push(a,b,c)};
  rings.forEach(([z,cy,rx,ry])=>{for(let j=0;j<N;j++){const a=2*Math.PI*j/N;positions.push(rx*Math.cos(a),cy+ry*Math.sin(a),z)}});
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<N;j++){
   const a=k*N+j,b=k*N+(j+1)%N,c=(k+1)*N+j,d=(k+1)*N+(j+1)%N;
   const key=materialAt(k,(j+.5)/N);
   tri(key,a,b,c);tri(key,b,d,c);
  }
  for(const end of [0,rings.length-1]){
   const [z,cy]=rings[end],base=end*N,center=positions.length/3;positions.push(0,cy,z);
   for(let j=0;j<N;j++){const a=base+j,b=base+(j+1)%N;end===0?tri('paint',center,b,a):tri('paint',center,a,b)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(all);geo.computeVertexNormals();
  for(const [key,indices] of Object.entries(parts))add(group,key,geo,[0,0,0],undefined,[1,1,1],indices);
  geo.dispose();
 }
 // Narrow seams are part of the original geometry, not external textures.
 const cabin=[
  [-2.65,-.15,.12,.15],[-2.39,-.11,.62,.54],[-1.77,0,1.02,.90],
  [-1.71,0,1.04,.92],[-.58,0,1.10,.94],[-.51,0,1.10,.94],
  [.70,0,1.10,.94],[.77,0,1.09,.92],[1.48,-.03,.88,.73],[2.08,-.04,.43,.43]
 ];
 loft(root,cabin,(k,t)=>{
  const upper=t<.5, aboveSide=upper&&t>=1/12&&t<=5/12;
  if((k===1||k===3||k===5)&&aboveSide&&Math.abs(t-.25)>.045)return 'glass';
  if(k===1&&upper)return 'glass'; // forward canopy
  if(t>.51&&t<.64||t>.86&&t<.99)return 'white'; // lower fuselage cue
  return 'paint';
 });
 loft(root,[[1.65,-.03,.51,.43],[2.12,-.03,.43,.37],[3.95,.07,.23,.23],[4.85,.13,.15,.16]],(k,t)=>(t>.5?'white':'paint'));
 // Engine cowling, actual mast connection and skid brace load paths.
 loft(root,[[-.90,.75,.57,.28],[-.65,.80,.65,.35],[.85,.82,.61,.36],[1.35,.72,.28,.22]],()=> 'white');
 tube(root,'alloy',[0,1.07,0],[0,1.50,0],.14,.13);
 for(const x of [-.90,.90]){
  tube(root,'dark',[x,-1.38,-2.12],[x,-1.38,1.62],.08);
  tube(root,'dark',[x,-1.38,-2.12],[x,-1.15,-2.48],.08,.065);
  for(const z of [-1.12,1.02])tube(root,'alloy',[x,-1.38,z],[x*.76,-.53,z],.063);
 }
 // Tail fin and stabilizer are original thick planar forms, attached to the boom.
 box(root,'paint',0,.47,4.48,.13,.93,.54);
 box(root,'white',0,.91,4.67,.13,.48,.38);
 box(root,'paint',0,.10,3.89,1.62,.095,.50);
 tube(root,'alloy',[0,.71,4.76],[.24,.71,4.76],.09);
 // Deliberately fictional search/rescue color accents, no marks or insignia.
 box(root,'red',-.83,.12,3.89,.06,.075,.11);
 box(root,'green',.83,.12,3.89,.06,.075,.11);
 tube(root,'alloy',[0,-.12,4.65],[0,-.39,4.91],.04);
 // Four blades, supported by a common hub. The legacy clock/speed remains.
 tube(main,'alloy',[0,-.06,0],[0,.105,0],.25,.23);
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2, r=new T.Quaternion().setFromAxisAngle(axis,a);
  const blade=new T.BoxGeometry(4.03,.055,.24);
  const center=new T.Vector3(2.485,0,0).applyQuaternion(r);
  // tips end at exactly 4.5m; root attachment is separately supported.
  add(main,'dark',blade,center.toArray(),r);blade.dispose();
  const tip=new T.BoxGeometry(.16,.057,.242);
  add(main,'white',tip,new T.Vector3(4.42,0,0).applyQuaternion(r).toArray(),r);tip.dispose();
  tube(main,'alloy',[0,0,0],new T.Vector3(.49,0,0).applyQuaternion(r).toArray(),.055);
 }
 tube(tail,'alloy',[-.06,0,0],[.055,0,0],.12);
 // Tail-rotor pivot rotates about local X, blades in the YZ plane.
 for(let j=0;j<3;j++){
  const a=j*2*Math.PI/3,rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a);
  const blade=new T.BoxGeometry(.04,.64,.12),p=new T.Vector3(.04,.36,0).applyQuaternion(rot);
  add(tail,'dark',blade,p.toArray(),rot);blade.dispose();
 }
 for(const b of buckets.values()){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);
  g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat[b.key]);mesh.name=b.group.name+'-'+b.key;b.group.add(mesh);
 }
 return { root, rotor:main, tailRotor:tail };
}
