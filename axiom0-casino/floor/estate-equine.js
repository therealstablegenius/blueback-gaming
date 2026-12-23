// Original visual equine mesh and pose rig. Metres, Y up, +Z forward.
// No collisions, speed, missions, ownership, RNG or networking in this module.
// One vertex-coloured, skinned PBR mesh per horse, geometry shared per breed/tier.
import * as THREE from './three.module.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
const caches=new Map();
// One nonmetallic PBR draw for the whole animal. The mesh carries authored
// micro-surface classes so eye, muzzle, coat, mane and hoof do not reflect alike.
// No additional draw calls, external textures, or per-frame material updates.
const SURFACE=Object.freeze({coat:.67,hair:.83,skin:.48,hoof:.43,eye:.19,pupil:.13,nostril:.93});
const coatMaterial=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,metalness:0});
coatMaterial.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader
  .replace('#include <common>','#include <common>\nattribute float surfaceRoughness; varying float vSurfaceRoughness;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nvSurfaceRoughness=surfaceRoughness;');
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <common>','#include <common>\nvarying float vSurfaceRoughness;')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor *= vSurfaceRoughness;');
};
coatMaterial.customProgramCacheKey=()=> 'estate-equine-surface-v1';
const COL=c=>new THREE.Color(c);
const Y=V(0,1,0);
const PI=Math.PI, TAU=2*PI;
const TIER=new URLSearchParams(typeof location==='undefined'?'':location.search).get('quality');
const coarse=()=>TIER==='low'||(TIER!=='high'&&TIER!=='ultra'&&typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches);
const motionPreference=typeof matchMedia!=='undefined'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const reduce=()=>motionPreference?.matches??false;

// Elliptical sweeps: rings of [x,y,z,width,depth], travelling in the YZ plane.
function loft(rows,n=12){
 const p=[],ix=[];
 for(let j=0;j<rows.length;j++){
  const [x,y,z,rx,ry]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)];
  const dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dy,dz)||1;
  for(let k=0;k<n;k++){const u=k*TAU/n,cs=Math.cos(u),sn=Math.sin(u);p.push(x+rx*cs,y+ry*sn*dz/d,z-ry*sn*dy/d);}
 }
 for(let j=0;j<rows.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n;ix.push(a,b,a+n,b,b+n,a+n);}
 // End faces are tiny on smooth sections and flat on the hoof.
 for(let k=1;k<n-1;k++){ix.push(0,k+1,k);const o=(rows.length-1)*n;ix.push(o,o+k,o+k+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
function ellipsoid(x,y,z,rx,ry,rz,n=10){
 const g=new THREE.SphereGeometry(1,n,Math.max(5,Math.ceil(n*.6)));g.scale(rx,ry,rz);g.translate(x,y,z);return g;
}
function assembler(){
 const pos=[],norm=[],colors=[],inds=[],skin=[],weights=[],rough=[];
 return {add(g,bone,color,shade,blend,surface=SURFACE.coat){
   const p=g.attributes.position,n=g.attributes.normal,offset=pos.length/3;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);pos.push(x,y,z);norm.push(n.getX(i),n.getY(i),n.getZ(i));
    const c=shade?shade(x,y,z,i,color):color;colors.push(c.r,c.g,c.b);rough.push(typeof surface==='function'?surface(x,y,z,i):surface);const primary=typeof bone==='function'?bone(i):bone;if(blend){const [other,w]=blend(x,y,z,i);skin.push(primary,other,0,0);weights.push(1-w,w,0,0);}else{skin.push(primary,0,0,0);weights.push(1,0,0,0);}
   }
   if(g.index)for(const i of g.index.array)inds.push(i+offset);else for(let i=0;i<p.count;i++)inds.push(i+offset);
   g.dispose();
  },done(){
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('surfaceRoughness',new THREE.Float32BufferAttribute(rough,1));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skin,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));g.setIndex(inds);g.computeBoundingBox();g.computeBoundingSphere();return g;
  }};
}
const ctmp=COL(0xffffff);
function painted(x,y,z,i,c){ // deterministic soft coat variation, not random gameplay state
 const grain=.965+.034*Math.sin(x*61+y*43+z*47+i*.618);
 const tone=clamp(.89+.13*Math.sin(y*2.6+z*.7)+.08*Math.cos(z*5)+.04*Math.sin(x*7),.76,1.14);
 return ctmp.copy(c).multiplyScalar(grain*tone);
}
// Smooth union of ribcage, barrel, croup, withers, shoulder and neck;
// marching tetrahedra generate one connected surface instead of intersecting
// primitive caps. Low tier uses a coarser lattice, same anatomical silhouette.
const torsoCache=new Map();
function smoothTorso(broad,low){
 const key=[broad,low].join(':');if(torsoCache.has(key))return torsoCache.get(key).clone();
 const lobes=[
  [0,1.40,-.12,.37*broad,.366,.88,0],[0,1.46,-.75,.35*broad,.395,.42,0],
  [0,1.45,.53,.295*broad,.395,.42,0],[0,1.63,.25,.23*broad,.20,.38,0],
  [0,1.70,.66,.216*broad,.38,.255,-.60],[0,1.97,.93,.152,.28,.185,-.61],
  [-.19*broad,1.29,.55,.165*broad,.26,.215,0],[.19*broad,1.29,.55,.165*broad,.26,.215,0],
  [-.18*broad,1.34,-.73,.19*broad,.28,.25,0],[.18*broad,1.34,-.73,.19*broad,.28,.25,0]
 ].map(([x,y,z,rx,ry,rz,a])=>({x,y,z,rx,ry,rz,c:Math.cos(a),s:Math.sin(a),mn:Math.min(rx,ry,rz)}));
 const field=(x,y,z)=>{
  let v=Infinity;
  for(const L of lobes){const dy=y-L.y,dz=z-L.z,yy=dy*L.c-dz*L.s,zz=dy*L.s+dz*L.c;
   const f=(Math.hypot((x-L.x)/L.rx,yy/L.ry,zz/L.rz)-1)*L.mn;
   if(v===Infinity){v=f;continue;}const h=Math.max(.095-Math.abs(v-f),0)/.095;v=Math.min(v,f)-h*h*.095*.25;
  }return v;
 };
 const step=low?.165:.12,lo=[-.58*broad,.84,-1.24],hi=[.58*broad,2.29,1.24];
 const [nx,ny,nz]=lo.map((v,i)=>Math.ceil((hi[i]-v)/step)+1),N=nx*ny*nz;
 const values=new Float32Array(N),xyz=new Float32Array(N*3);
 const at=(x,y,z)=>x+nx*(y+ny*z);
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const i=at(x,y,z),xx=lo[0]+x*step,yy=lo[1]+y*step,zz=lo[2]+z*step;xyz.set([xx,yy,zz],i*3);values[i]=field(xx,yy,zz);
 }
 const pos=[],ix=[],edges=new Map(),get=i=>V(xyz[i*3],xyz[i*3+1],xyz[i*3+2]),pv=i=>V(pos[i*3],pos[i*3+1],pos[i*3+2]);
 function edge(a,b){
  const k=Math.min(a,b)*N+Math.max(a,b);let i=edges.get(k);if(i!==undefined)return i;
  const t=values[a]/(values[a]-values[b]);i=pos.length/3;pos.push(lerp(xyz[a*3],xyz[b*3],t),lerp(xyz[a*3+1],xyz[b*3+1],t),lerp(xyz[a*3+2],xyz[b*3+2],t));edges.set(k,i);return i;
 }
 function tri(a,b,c,out){const p=pv(a),n=pv(b).sub(p).cross(pv(c).sub(p));if(n.dot(out)<0)ix.push(a,c,b);else ix.push(a,b,c);}
 const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const cube=[at(x,y,z),at(x+1,y,z),at(x+1,y+1,z),at(x,y+1,z),at(x,y,z+1),at(x+1,y,z+1),at(x+1,y+1,z+1),at(x,y+1,z+1)];
  if(cube.every(i=>values[i]<0)||cube.every(i=>values[i]>=0))continue;
  for(const order of tetra){const p=order.map(i=>cube[i]),inside=p.filter(i=>values[i]<0),outside=p.filter(i=>values[i]>=0);
   if(!inside.length||!outside.length)continue;
   const dir=get(outside[0]).sub(get(inside[0]));
   if(inside.length===1)tri(...outside.map(j=>edge(inside[0],j)),dir);
   else if(outside.length===1)tri(...inside.map(j=>edge(j,outside[0])),dir);
   else{const [a,b]=inside,[c,d]=outside,i=edge(a,c),j=edge(b,c),k=edge(b,d),l=edge(a,d);tri(i,j,k,dir);tri(i,k,l,dir);}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();torsoCache.set(key,g);return g.clone();
}
function conformation(id,b,low){
 const sides=low?9:14, fine=low?7:11, broad=id==='clydesdale'?1.15:id==='pony'||id==='mini'?1.07:id==='thoroughbred'?.94:1;
 const coat=COL(b.coat),mane=COL(b.mane),hoof=COL(0x272322),muzzle=coat.clone().lerp(COL(0x493c35),.47);
 const white=COL(0xe3dcd0),mark=COL(0xece8df),iris=COL(0x362719),black=COL(0x150f0c);
 const a=assembler(),boneSpecs=[];const bone=(p,parent=-1)=>{boneSpecs.push({p:p.clone(),parent});return boneSpecs.length-1;};
 const body=bone(V()), neckP=V(0,1.51,.54), neck=bone(neckP,body), headP=V(0,2.02,1.05), head=bone(headP,neck), tailP=V(0,1.58,-1.02),tail=bone(tailP,body);
 // Blend torso vertices into the neck joint near the crest, so grazing
 // and gait nods deform the continuous transition rather than expose a seam.
 a.add(smoothTorso(broad,low),body,coat,painted,(x,y,z)=>[neck,clamp((y-1.56)/.42,0,1)*clamp((z-.35)/.48,0,1)]);
 // Horse head: poll, brow, cheek, nasal bridge and squared tapered muzzle.
 const faceColor=(x,y,z,i,c)=>{
  // Blend the darker soft tissue around the eyes and the nasal bridge; preserve
  // breed markings without a hard-edged rectangular cutoff.
  const aroundEye=Math.exp(-((Math.abs(x)-.125)**2/.005+(y-1.98)**2/.016+(z-1.23)**2/.014));
  const nose=clamp((z-1.48)/.25,0,1)*.36;
  const blaze=b.blaze?clamp((.060-Math.abs(x))/.017,0,1)*clamp((z-1.20)/.07,0,1)*clamp((y-1.75)/.05,0,1):0;
  return painted(x,y,z,i,c).lerp(muzzle,.25*aroundEye+nose).lerp(mark,blaze);
 };
 a.add(loft([[0,2.13,1.015,.055,.08],[0,2.10,1.10,.145,.17],[0,2.00,1.29,.145,.18],[0,1.91,1.45,.11,.135],[0,1.81,1.58,.095,.105],[0,1.75,1.67,.115,.095],[0,1.72,1.73,.088,.07],[0,1.72,1.76,.012,.015]],sides),head,coat,faceColor);
 a.add(ellipsoid(0,1.74,1.675,.116,.074,.102,fine),head,muzzle,painted,null,SURFACE.skin);
 for(const sign of [-1,1]){
  a.add(ellipsoid(sign*.13,1.98,1.23,.029,.033,.045,fine),head,iris,null,null,SURFACE.eye);
  a.add(ellipsoid(sign*.151,1.982,1.235,.013,.014,.029,fine),head,black,null,null,SURFACE.pupil);
  a.add(ellipsoid(sign*.093,1.765,1.69,.018,.027,.032,fine),head,black,null,null,SURFACE.nostril);
  // Pointed pinnae, with a darker inner cavity and rounded roots.
  a.add(loft([[sign*.087,2.19,1.105,.048,.044],[sign*.10,2.27,1.115,.054,.036],[sign*.12,2.36,1.12,.038,.026],[sign*.13,2.42,1.13,.004,.004]],fine),head,coat,painted);
  a.add(ellipsoid(sign*.108,2.29,1.144,.029,.075,.006,fine),head,muzzle,null,null,SURFACE.skin);
 }
 // Original crest and forelock, sculpted clumps with direction following the hair.
 const crest=b.mane===b.coat?coat.clone().multiplyScalar(.55):mane;
 a.add(loft([[0,1.58,.37,.035,.10],[0,1.81,.52,.062,.16],[0,2.02,.70,.067,.15],[0,2.17,.86,.055,.14],[0,2.23,1.01,.044,.11],[0,2.23,1.10,.014,.03]],fine),neck,crest,painted,null,SURFACE.hair);
 a.add(loft([[0,2.23,1.09,.055,.05],[.015,2.20,1.17,.075,.048],[.045,2.13,1.27,.046,.026],[.07,2.05,1.31,.004,.005]],fine),head,crest,painted,null,SURFACE.hair);
 const tailRows=[[0,1.58,-1.02,.065,.05],[0,1.43,-1.20,.082,.07],[0,1.16,-1.28,.109,.081],[0,.83,-1.29,.104,.068],[0,.54,-1.32,.07,.045],[.02,.37,-1.35,.008,.01]];
 a.add(loft(tailRows,fine),tail,mane,painted,null,SURFACE.hair);
 const legs=[];
 for(const front of [true,false])for(const sign of [-1,1]){
  const xx=sign*.225*broad;
  const A=front?V(xx,1.48,.56):V(xx,1.49,-.74);
  const B=front?V(xx,.97,.49):V(xx,1.045,-.45);
  const C=front?V(xx,.56,.63):V(xx,.615,-.80);
  const D=front?V(xx,.135,.64):V(xx,.135,-.78);
  const upper=bone(A),middle=bone(B),lower=bone(C),foot=bone(D);
  // A continuous weighted skin from shoulder/stifle to coronet, replacing
  // disconnected capped cylinders and joint spheres. Rings straddle each
  // articulation, with two normalized bone influences and a smooth silhouette.
  // Same target joints, IK, stance, rider/tack anchors and collision geometry.
  const widths=front?[.139,.103,.076]:[.19,.137,.082];
  const rows=[],influences=[];
  const ring=(p,q,t,rx,ry,first,second=first,w=0)=>{
   rows.push([lerp(p.x,q.x,t),lerp(p.y,q.y,t),lerp(p.z,q.z,t),rx,ry]);
   influences.push([first,second,w]);
  };
  ring(A,B,0,widths[0]*broad,widths[0]*1.13,upper);
  ring(A,B,.26,widths[0]*broad,widths[0]*1.13,upper);
  ring(A,B,.65,widths[1],widths[1]*1.05,upper);
  ring(A,B,.88,widths[2]*.98,widths[2],upper,middle,.12);
  ring(A,B,1,widths[2],widths[2]*1.10,upper,middle,.5);
  ring(B,C,.12,.070,.078,upper,middle,.88);
  ring(B,C,.42,.060,.068,middle);
  ring(B,C,.82,.047,.054,middle,lower,.10);
  ring(B,C,1,.059,.067,middle,lower,.5);
  ring(C,D,.13,.052,.058,middle,lower,.90);
  ring(C,D,.44,b.feathers?.067:.042,b.feathers?.073:.046,lower);
  ring(C,D,.76,b.feathers?.091:.038,b.feathers?.095:.046,lower);
  ring(C,D,1,b.feathers?.083:.055,b.feathers?.090:.060,lower);
  const nearBone=i=>influences[Math.floor(i/fine)][0];
  const nextBone=(x,y,z,i)=>influences[Math.floor(i/fine)].slice(1);
  const legColor=(x,y,z,i,c)=>{
   const dark=clamp((.86-y)/.59,0,1)*.38;
   const feather=b.feathers?clamp((.49-y)/.16,0,1):0;
   return painted(x,y,z,i,c).multiplyScalar(1-dark).lerp(white,feather);
  };
  a.add(loft(rows,fine),nearBone,coat,legColor,nextBone,(x,y)=>b.feathers&&y<.49?SURFACE.hair:SURFACE.coat);
  a.add(loft([[D.x,.012,D.z+.038,.085,.104],[D.x,.035,D.z+.035,.089,.106],[D.x,.10,D.z+.014,.072,.087],[D.x,.16,D.z,.052,.06]],fine),foot,hoof,painted,null,SURFACE.hoof);
  legs.push({A,B,C,D,front,upper,middle,lower,foot,l1:A.distanceTo(B),l2:B.distanceTo(C),l3:C.distanceTo(D)});
 }
 return {geometry:a.done(),boneSpecs,body,neck,head,tail,legs,broad};
}

// Lazy original tack; saddle pad contours follow ribcage, leather seat and raised
// cantle/pommel support the pelvis. Bridle is fitted to head and moves with it.
const tackLeather=new THREE.MeshStandardMaterial({color:0x4d2c1a,roughness:.67});
const tackPad=new THREE.MeshStandardMaterial({color:0x283330,roughness:.94,side:THREE.DoubleSide});
const tackIron=new THREE.MeshStandardMaterial({color:0xa7a39a,metalness:.8,roughness:.32});
const padGeoCache=new Map(),strapGeo=new THREE.BoxGeometry(.035,1,.105);
const reinGeo=new THREE.CylinderGeometry(.009,.009,1,5);
const stirrupGeo=new THREE.TorusGeometry(.105,.014,6,16);
stirrupGeo.scale(.86,1.25,1);stirrupGeo.rotateY(Math.PI/2);
function mesh(g,m){const o=new THREE.Mesh(g,m);o.castShadow=true;return o;}
function tack(h){
 const u=h.userData, body=u.body, w=u.shape.broad;
 const saddle=new THREE.Group();saddle.name='equine-saddle';body.add(saddle);
 if(!padGeoCache.has(w)){
  const p=[],idx=[];
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
   const z=-.54+i*.125,x=(j/8*2-1)*.41*w,y=1.805-.34*Math.pow(Math.abs(x)/(.41*w),1.55)+.025*Math.cos(z*4);
   p.push(x,y,z);if(i&&j){const a=(i-1)*9+j-1;idx.push(a,a+9,a+1,a+1,a+9,a+10);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();padGeoCache.set(w,g);
 }
 saddle.add(mesh(padGeoCache.get(w),tackPad));
 saddle.add(mesh(ellipsoid(0,1.825,-.05,.27,.095,.335,14),tackLeather),
  mesh(ellipsoid(0,1.90,-.335,.255,.13,.09,12),tackLeather),
  mesh(ellipsoid(0,1.875,.245,.23,.10,.085,12),tackLeather));
 const irons=[],straps=[];
 for(const side of [-1,1]){
  const strap=mesh(strapGeo,tackLeather),iron=mesh(stirrupGeo,tackIron);saddle.add(strap,iron);irons.push(iron);straps.push(strap);
 }
 const bridle=new THREE.Group();bridle.name='equine-bridle';u.head.add(bridle);
 const band=mesh(new THREE.TorusGeometry(.129,.013,5,16),tackLeather);
 band.position.set(0,1.82-2.02,1.58-1.05);band.rotation.x=.38;bridle.add(band);
 for(const side of [-1,1]){
  const cheek=mesh(new THREE.CylinderGeometry(.014,.014,.40,5),tackLeather);cheek.position.set(side*.12,-.035,.23);cheek.rotation.x=-.95;bridle.add(cheek);
 }
 const reins=new THREE.Group();h.add(reins);const lines=[[-1,1].map(()=>mesh(reinGeo,tackLeather)),[-1,1].map(()=>mesh(reinGeo,tackLeather))];for(const row of lines)reins.add(...row);
 return {saddle,bridle,irons,straps,reins,lines};
}
export function saddleHorse(h,on=true){
 const u=h.userData;if(on&&!u.tack)u.tack=tack(h);
 if(u.tack){u.tack.saddle.visible=on;u.tack.bridle.visible=on;u.tack.reins.visible=on;}
}

function shapeFor(id,b,low){
 const key=[id,b.coat,b.mane,!!b.blaze,!!b.feathers,low].join(':');
 let shape=caches.get(key);if(!shape){shape=conformation(id,b,low);caches.set(key,shape);}return shape;
}
export function createEquine(id,b,{low=coarse()}={}){
 const shape=shapeFor(id,b,low),root=new THREE.Group(), skin=new THREE.SkinnedMesh(shape.geometry,coatMaterial), bones=[];
 for(const {p,parent} of shape.boneSpecs){
  const b=new THREE.Bone();b.position.copy(p);if(parent>=0){b.position.sub(shape.boneSpecs[parent].p);bones[parent].add(b);}else root.add(b);bones.push(b);
 }
 skin.name='equine-body';skin.castShadow=true;skin.boundingSphere=new THREE.Sphere(V(0,1.18,.12),2.65);
 const lod=new THREE.LOD();lod.addLevel(skin,0);root.add(lod);
 let far=null;if(!low){far=new THREE.SkinnedMesh(shapeFor(id,b,true).geometry,coatMaterial);far.name='equine-body-low';far.castShadow=true;far.boundingSphere=skin.boundingSphere.clone();lod.addLevel(far,24,.12);far.visible=false;}
 root.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);skin.bind(skeleton);if(far)far.bind(skeleton,skin.bindMatrix);
 root.scale.setScalar(b.scale);
 root.userData={shape,bones,skeleton,lod,body:bones[shape.body],neck:bones[shape.neck],head:bones[shape.head],tail:bones[shape.tail],legs:shape.legs.map(l=>bones[l.upper]),equine:true,phase:0,lastT:null,bob:0};
 return root;
}
// Only for transient scene actors (patrol and mission team); stable horses
// persist. Shared breed geometry and reusable tack pieces are not disposed.
export function releaseEquine(h){
 const u=h.userData;if(!u.equine)return;u.skeleton.dispose();if(!u.tack)return;
 const shared=new Set([...padGeoCache.values(),strapGeo,stirrupGeo,reinGeo]);
 for(const g of [u.tack.saddle,u.tack.bridle,u.tack.reins])g.traverse(o=>{if(o.isMesh&&!shared.has(o.geometry))o.geometry.dispose();});
}

const stance=(phase,duty,stride,lift)=>{
 const p=((phase%1)+1)%1;
 if(p<duty)return {z:stride*(.5-p/duty),y:0,kick:0};
 const s=(p-duty)/(1-duty),e=s*s*(3-2*s);
 return {z:stride*(-.5+e),y:lift*Math.sin(PI*s)**1.15,kick:.24*Math.sin(TAU*s)};
};
function poseBone(b,p,restA,restB,targetB){
 b.position.copy(p);
 b.quaternion.setFromUnitVectors(restB.clone().sub(restA).normalize(),targetB.clone().sub(p).normalize());
}
// Planar analytic IK: proximal elbow/stifle pose, then solve carpus/hock and
// cannon length to reach the desired hoof. The feet have a level stance phase.
function legPose(u,leg,phase,duty,stride,lift,motion){
 const foot=stance(phase,duty,stride,lift), {A,B,C,D,l2,l3,front}=leg;
 const a=A.clone();a.y+=u.bob;
 const b=B.clone();b.y+=u.bob+.06*motion*Math.max(0,foot.y/.3);b.z+=foot.z*.23;b.sub(a).setLength(leg.l1).add(a);
 const d=D.clone();d.z+=foot.z;d.y+=foot.y;
 const dy=d.y-b.y,dz=d.z-b.z,raw=Math.hypot(dy,dz)||1e-6;
 const dist=clamp(raw,Math.abs(l2-l3)+.0001,l2+l3-.0001),uy=dy/raw,uz=dz/raw;
 const along=(l2*l2-l3*l3+dist*dist)/(2*dist),perp=Math.sqrt(Math.max(0,l2*l2-along*along))*(front?-1:1);
 d.y=b.y+uy*dist;d.z=b.z+uz*dist;
 const c=V(a.x,b.y+uy*along-uz*perp,b.z+uz*along+uy*perp);
 poseBone(u.bones[leg.upper],a,A,B,b);poseBone(u.bones[leg.middle],b,B,C,c);poseBone(u.bones[leg.lower],c,C,D,d);
 const hoof=u.bones[leg.foot];hoof.position.copy(d);hoof.rotation.set(foot.kick,0,0);
}
const mixOffsets=(a,b,f)=>a.map((v,i)=>lerp(v,b[i],f));
export function animateEquine(h,t,speed,{graze=false,quiet=reduce()}={}){
 const u=h.userData;if(!u.equine)return;
 const v=Math.max(0,Number.isFinite(speed)?speed:0),motion=clamp(v/.8,0,1);
 const trot=clamp((v-3.3)/2,0,1), gallop=clamp((v-8.5)/3.5,0,1);
 const cadence=lerp(lerp(.9+v*.10,1.75+v*.04,trot),2.25+v*.025,gallop);
 const dt=u.lastT===null?0:clamp(t-u.lastT,0,.12);u.lastT=t;u.phase=(u.phase+dt*cadence*motion)%1;
 const offsets=mixOffsets(mixOffsets([0,.5,.25,.75],[0,.5,.5,0],trot),[0,.13,.47,.60],gallop);
 const duty=lerp(lerp(.72,.57,trot),.42,gallop);
 const stride=Math.min(.76,v/Math.max(cadence,1)*duty*.63)*motion, lift=lerp(.105,.30,gallop)*motion;
 u.bob=(quiet?.018:.038)*motion*Math.cos(TAU*u.phase*2);u.body.position.y=u.bob;
 u.shape.legs.forEach((l,i)=>legPose(u,l,u.phase+offsets[i],duty,stride,lift,motion));
 u.neck.rotation.x=graze?.58+Math.sin(t*.8)*.025:-.035*motion*Math.sin(u.phase*TAU);
 u.head.rotation.x=graze?.19:motion*.04*Math.cos(u.phase*TAU);u.tail.rotation.set(-.06*motion,quiet?0:.11*Math.sin(t*2.3)*(.35+motion),0);
}

// For the existing human skeleton, keep hip, knee and ankle offsets (including
// those asynchronously fitted by kc3d/humans.js) and solve the seated leg pose.
const hipQ=new THREE.Quaternion(),invQ=new THREE.Quaternion(),qWorld=new THREE.Quaternion(),qParent=new THREE.Quaternion();
function seatLeg(L,target){
 const start=L.hip.position.clone(),axis=target.clone().sub(start),l1=L.knee.position.length(),l2=L.ankle.position.length();
 const raw=axis.length()||1e-6,d=clamp(raw,Math.abs(l1-l2)+.002,l1+l2-.002);axis.normalize();
 // Forward-facing knees; orthogonal projection keeps the same anatomical bend
 // even when the thigh spreads laterally around the saddle.
 const pole=V(0,0,1).addScaledVector(axis,-axis.z).normalize();
 const first=(l1*l1-l2*l2+d*d)/(2*d),bend=Math.sqrt(Math.max(0,l1*l1-first*first));
 const knee=start.clone().addScaledVector(axis,first).addScaledVector(pole,bend);
 const end=start.clone().addScaledVector(axis,d);
 L.hip.quaternion.setFromUnitVectors(L.knee.position.clone().normalize(),knee.clone().sub(start).normalize());
 invQ.copy(L.hip.quaternion).invert();const shin=end.clone().sub(knee).normalize().applyQuaternion(invQ);
 L.knee.quaternion.setFromUnitVectors(L.ankle.position.clone().normalize(),shin);
 L.ankle.quaternion.copy(hipQ.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert());
 return end;
}
export function resetSeatedRider(rider){
 const r=rider.userData.rig;if(!r)return;
 for(const L of r.legs){L.hip.rotation.set(0,0,0);L.knee.rotation.set(0,0,0);L.ankle.rotation.set(0,0,0);}
 r.hips.rotation.set(0,0,0);r.spine.rotation.set(0,0,0);r.chestJ.rotation.set(0,0,0);
}
export function poseMountedRider(rider,h,speed){
 const r=rider.userData.rig;if(!r)return; const u=h.userData,scale=h.scale.x;
 saddleHorse(h,true);
 const base=r.hipY??.98*r.s;
 r.hips.position.y=base;r.hips.rotation.set(0,0,0);r.spine.rotation.x=.05+.11*clamp(speed/17,0,1);r.chestJ.rotation.y=0;
 const seat=V(0,1.92+u.bob,-.06);h.localToWorld(seat);
 if(rider.parent)rider.parent.worldToLocal(seat);
 rider.position.copy(seat);rider.position.y+=.105*r.s-base;
 h.getWorldQuaternion(qWorld);if(rider.parent)qWorld.premultiply(rider.parent.getWorldQuaternion(qParent).invert());rider.quaternion.copy(qWorld);
 for(const [i,L] of r.legs.entries()){
  const x=L.side*(.41*u.shape.broad*scale+.065),target=V(x,-(.64-.08*clamp((scale-1)/.28,0,1))*r.s,.08*r.s);
  const foot=seatLeg(L,target),sx=foot.x/scale,sy=(1.92+.105*r.s/scale+foot.y/scale)-.055,sz=-.06+foot.z/scale;
  const {irons,straps}=u.tack;
  irons[i].position.set(sx,sy+.105,sz+.035);
  const strap=straps[i],top=V(L.side*.265,1.81,-.035),bottom=V(sx,sy+.20,sz+.035);
  strap.position.copy(top).lerp(bottom,.5);strap.scale.y=top.distanceTo(bottom);strap.quaternion.setFromUnitVectors(Y,bottom.sub(top).normalize());
 }
 for(const A of r.arms){A.sh.rotation.set(-.55,A.side*-.05,A.side*.14);A.elbow.rotation.x=-.78;}
 r.neck.rotation.x=-.06;
 // Two short leather rein segments per hand follow the bit and actual wrist,
 // with a small hanging slack span instead of disconnected hands.
 rider.updateWorldMatrix(true,false);h.updateWorldMatrix(true,false);
 const segment=(o,a,b)=>{o.position.copy(a).lerp(b,.5);o.scale.y=a.distanceTo(b);o.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());};
 for(const [i,A] of r.arms.entries()){
  const bit=h.worldToLocal(u.head.localToWorld(V(A.side*.105,-.275,.62)));
  const hand=h.worldToLocal(r.hands?.[i]?.getWorldPosition(V())??A.elbow.localToWorld(V(0,-.28*r.s,0)));
  const mid=bit.clone().lerp(hand,.55);mid.y-=.07;mid.x+=A.side*.025;
  segment(u.tack.lines[i][0],bit,mid);segment(u.tack.lines[i][1],mid,hand);
 }
}
export function poseWagonRider(rider,seat,yaw){
 const r=rider.userData.rig;if(!r)return;
 const base=r.hipY??.98*r.s;
 rider.position.copy(seat);rider.position.y+=.105*r.s-base;rider.rotation.set(0,yaw,0);
 r.hips.position.y=base;r.hips.rotation.set(0,0,0);r.spine.rotation.x=.09;r.chestJ.rotation.y=0;
 for(const L of r.legs)seatLeg(L,V(L.side*.18*r.s,-.65*r.s,.36*r.s));
 for(const A of r.arms){A.sh.rotation.set(-.6,0,A.side*.12);A.elbow.rotation.x=-.74;}
}
