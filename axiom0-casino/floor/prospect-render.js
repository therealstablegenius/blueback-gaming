// Original, stylized coachwork profiles in metres. Display meshes only: garage
// slot positions, vehicle IDs, collision, selection and driving remain in the core.
import * as THREE from './three.module.js';

export const COACH = Object.freeze({
  coupe: {sections:[[-2.5,.80,.35,.82],[-2.35,.95,.34,.94],[-1.5,.95,.30,.96],[-.35,.91,.30,.91],[.85,.91,.30,.91],[1.65,.95,.30,.94],[2.34,.92,.35,.82],[2.5,.80,.40,.76]],
    cabin:[[-1.9,.78,.93],[-.99,.74,1.30],[.18,.72,1.32],[.89,.80,.94]],axles:[[-1.5,.38,.32,.88],[1.55,.37,.28,.88]],trimY:.64,bumperY:.48},
  fastback: {sections:[[-2.25,.73,.36,.72],[-2.08,.86,.32,.85],[-1.35,.875,.29,.88],[-.45,.84,.29,.86],[.8,.84,.29,.85],[1.4,.875,.29,.85],[2.08,.82,.32,.76],[2.25,.72,.37,.68]],
    cabin:[[-1.99,.73,.82],[-.88,.69,1.27],[.19,.68,1.29],[.9,.75,.85]],axles:[[-1.35,.34,.28,.8],[1.4,.34,.28,.8]],trimY:.58,bumperY:.45},
  suv: {sections:[[-2.825,.91,.44,1.40],[-2.63,1.02,.42,1.55],[-1.9,1.025,.39,1.59],[-.2,1.0,.38,1.55],[1.85,1.025,.39,1.55],[2.65,.99,.42,1.43],[2.825,.90,.48,1.35]],
    cabin:[[-2.65,.93,1.54],[-2.41,.90,2.22],[.64,.89,2.30],[1.56,.93,1.55]],axles:[[-1.9,.42,.32,.95],[1.85,.42,.32,.95]],trimY:.85,bumperY:.63},
  van: {sections:[[-3.3,.9,.46,2.62],[-3.15,.99,.43,2.75],[-2.1,1,.39,2.75],[.9,1,.39,2.75],[1.85,.99,.41,2.65],[2.72,.96,.42,1.56],[3.06,.96,.43,1.38],[3.63,.91,.48,1.17],[3.85,.85,.52,1.10]],
    axles:[[-2.1,.38,.30,.9],[2.5,.38,.30,.9]],trimY:.78,bumperY:.66}
});
function sectionAt(rows,z){
  let i=1;while(i<rows.length-1&&rows[i][0]<z)i++;
  const a=rows[i-1],b=rows[i],t=(z-a[0])/(b[0]-a[0]);
  return a.map((v,k)=>k===0?z:v+(b[k]-v)*t);
}
function mesh(pos,index){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
// Eight-sided rounded rectangular cross-sections with arch openings cut into
// the lower edge, using extra longitudinal samples around each wheel.
export function coachShell(profile,archSegments=12){
  const {sections,axles}=profile,zs=new Set(sections.map(r=>r[0]));
  for(const [z,r] of axles) for(let i=0;i<=archSegments;i++)zs.add(z+(r+.065)*Math.cos(i*Math.PI/archSegments));
  const rows=[...zs].filter(z=>z>=sections[0][0]&&z<=sections.at(-1)[0]).sort((a,b)=>a-b),p=[],faces=[];
  for(const z of rows){
    const [,w,low,top]=sectionAt(sections,z);
    let bottom=low;
    for(const [az,r] of axles){const a=r+.065,d=Math.abs(z-az);if(d<a)bottom=Math.max(bottom,r*.80+Math.sqrt(Math.max(0,a*a-d*d)));}
    // Retain a narrow shoulder above even the larger low-slung rear wheels.
    bottom=Math.min(top-.085,bottom);
    const bevel=Math.min(.12,(top-bottom)*.32);
    const ring=[[-w*.86,bottom],[-w,bottom+bevel],[-w,top-bevel],[-w*.88,top],[-w*.46,top+.015],[w*.46,top+.015],[w*.88,top],[w,top-bevel],[w,bottom+bevel],[w*.86,bottom]];
    for(const [x,y] of ring)p.push(x,y,z);
  }
  const n=10;
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
    const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;
    faces.push(a,c,b,b,c,d);
  }
  // Duplicate the caps so their normals don't smear into the side panels.
  for(const end of [0,rows.length-1]){
    const first=p.length/3,source=end*n*3;
    p.push(...p.slice(source,source+n*3));
    for(let j=1;j<n-1;j++)if(end===0)faces.push(first,first+j,first+j+1);else faces.push(first,first+j+1,first+j);
  }
  return mesh(p,faces);
}
function add(g,geom,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geom,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function box(g,m,w,h,d,x,y,z){return add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);}
function pane(g,mat,points){const p=points.flat(),index=[0,1,2,0,2,3];const o=add(g,mesh(p,index),mat);o.castShadow=false;return o;}
// Four trapezoidal glass surfaces under a narrow opaque roof, separate from
// the lower fenders. The coarse profiles are original, not manufacturer meshes.
function cabin(g,p,paint,glass,black){
  const r=p.cabin,[a,b,c,d]=r,base=(v)=>[v[0],v[1],sectionAt(p.sections,v[0])[3]+.012];
  const rear=base(a),front=base(d),sides=[-1,1];
  const P=(v,s)=>[s*v[1],v[2],v[0]];
  pane(g,glass,[P(rear,-1),P(b,-1),P(b,1),P(rear,1)]);
  pane(g,glass,[P(c,-1),P(front,-1),P(front,1),P(c,1)]);
  for(const s of sides){
    const q=(u,v,t)=>u.map((x,i)=>THREE.MathUtils.lerp(x,v[i],t));
    const l=P(rear,s),rt=P(front,s),bl=P(b,s),cl=P(c,s);
    pane(g,glass,[l,bl,cl,rt]);
    const t=p===COACH.suv ? .55 : .62;
    const e=.018;
    const dash=(u,v,t)=>{const r=q(u,v,t);r[0]+=s*.009;return r;};
    pane(g,black,[dash(l,rt,t-e),dash(bl,cl,t-e),dash(bl,cl,t+e),dash(l,rt,t+e)]);
  }
  const roof=box(g,paint,(b[1]+c[1]),.055,c[0]-b[0]+.08,0,(b[2]+c[2])/2+.015,(b[0]+c[0])/2);
  roof.rotation.x=Math.atan2(b[2]-c[2],c[0]-b[0]);
}
// Brick modules are .24 m wide by .08 m tall including mortar. BoxGeometry
// faces have different local widths: bake world-size tile UVs, not one repeat
// count shared by an entire warehouse wall and a short room partition.
export function brickUV(geometry,w,h,d){
  const a=geometry.attributes.uv,n=geometry.attributes.normal;
  const tileW=8*.24,tileH=16*.08;
  for(let i=0;i<a.count;i++){
    const side=Math.abs(n.getX(i))>.5,top=Math.abs(n.getY(i))>.5;
    a.setXY(i,a.getX(i)*(side?d:w)/tileW,a.getY(i)*(top?d:h)/tileH);
  }
  a.needsUpdate=true;return geometry;
}
// The display cars have no articulated parts. Bake the original geometry by
// material into a few meshes, retaining shadow flags and avoiding extra draws.
function batchCoach(g) {
  const batches=new Map();
  for(const o of [...g.children]) {
    const key=o.material.uuid+'|'+o.castShadow;
    if(!batches.has(key))batches.set(key,{material:o.material,cast:o.castShadow,p:[],n:[],i:[]});
    const b=batches.get(key);o.updateMatrix();o.geometry.applyMatrix4(o.matrix);
    const a=o.geometry.attributes,offset=b.p.length/3;
    for(let i=0;i<a.position.count;i++){
      b.p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
      b.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
    }
    const ix=o.geometry.index;
    if(ix)for(let i=0;i<ix.count;i++)b.i.push(offset+ix.getX(i));
    else for(let i=0;i<a.position.count;i++)b.i.push(offset+i);
    g.remove(o);o.geometry.dispose();
  }
  for(const b of batches.values()){
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    geom.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));geom.setIndex(b.i);
    geom.computeBoundingBox();geom.computeBoundingSphere();add(g,geom,b.material).castShadow=b.cast;
  }
  return g;
}
export function buildCoachwork(car,{low=false}={}){
  const p=COACH[car.kind]||COACH.van,g=new THREE.Group();
  const paint=new THREE.MeshStandardMaterial({color:car.color,metalness:.46,roughness:.25,envMapIntensity:1.25});
  const trim=new THREE.MeshStandardMaterial({color:car.trim,metalness:.85,roughness:.28,envMapIntensity:1.2});
  const glass=new THREE.MeshStandardMaterial({color:0x28333b,metalness:.65,roughness:.15,envMapIntensity:1.1,side:THREE.DoubleSide});
  const black=new THREE.MeshStandardMaterial({color:0x17191b,roughness:.75,side:THREE.DoubleSide});
  const rubber=new THREE.MeshStandardMaterial({color:0x151619,roughness:.87});
  const head=new THREE.MeshStandardMaterial({color:0xe9edf0,emissive:0x9eafba,emissiveIntensity:.45,metalness:.15,roughness:.25});
  const tail=new THREE.MeshStandardMaterial({color:0x7b1521,emissive:0x8e1720,emissiveIntensity:.28,roughness:.3});
  add(g,coachShell(p,low?8:12),paint);
  if(p.cabin)cabin(g,p,paint,glass,black);
  else {
    // Sloped windshield on the front of the integral high-roof body.
    pane(g,glass,[[-.77,1.66,2.69],[-.77,2.48,2.01],[.77,2.48,2.01],[.77,1.66,2.69]]);
    for(const s of [-1,1])pane(g,glass,[[s*.996,1.65,1.10],[s*.996,2.42,1.10],[s*.965,2.42,1.99],[s*.933,1.65,2.66]]);
  }
  const front=p.sections.at(-1)[0],back=p.sections[0][0],endW=p.sections.at(-1)[1];
  const fy=p===COACH.suv?1.15:p===COACH.van?1:.69;
  box(g,black,endW*1.18,.15,.065,0,fy,front-.005);
  box(g,trim,endW*1.20,.022,.075,0,fy+.077,front);
  box(g,black,endW*1.8,.13,.07,0,p.bumperY,front);
  box(g,black,p.sections[0][1]*1.65,.12,.065,0,p.bumperY,back);
  for(const s of [-1,1]){
    box(g,head,.28,p===COACH.suv?.31:.11,.06,s*endW*.76,fy,front+.007);
    box(g,tail,.32,.12,.055,s*p.sections[0][1]*.74,p===COACH.van?1.05:fy,back-.008);
    for(const [z,r,w,x] of p.axles){
      const tyre=new THREE.LatheGeometry([
        new THREE.Vector2(r*.59,-w*.52),new THREE.Vector2(r*.86,-w*.51),
        new THREE.Vector2(r*.97,-w*.38),new THREE.Vector2(r,w*.10),
        new THREE.Vector2(r*.96,w*.42),new THREE.Vector2(r*.84,w*.52),
        new THREE.Vector2(r*.59,w*.52)],low?12:20);
      const t=add(g,tyre,rubber,s*x,r,z);t.rotation.z=-s*Math.PI/2;
      const wheel=add(g,new THREE.CylinderGeometry(r*.61,r*.61,w*.98,low?12:20),trim,s*x,r,z);wheel.rotation.z=Math.PI/2;
      const hub=add(g,new THREE.CylinderGeometry(r*.2,r*.2,.026,low?8:12),black,s*(x+w*.52),r,z);hub.rotation.z=Math.PI/2;
      for(let k=0,n=low?4:6;k<n;k++){
        const a=k*2*Math.PI/n,slot=box(g,black,.022,r*.21,r*.09,s*(x+w*.52),r+Math.cos(a)*r*.41,z+Math.sin(a)*r*.41);
        slot.rotation.x=a;
      }
    }
    const z=p===COACH.van?1.18:p===COACH.suv?.65:.62;
    const y=p===COACH.van?1.55:p===COACH.suv?1.60:1.0;
    const w=sectionAt(p.sections,z)[1];
    box(g,black,.13,.13,.23,s*(w-.012),y,z);
    const mirror=box(g,paint,.15,.14,.23,s*(w+.042),y+.03,z);
    mirror.castShadow=true;
    const stripY=p.trimY;
    const z0=p.axles[0][0]+p.axles[0][1]+.09,z1=p.axles[1][0]-p.axles[1][1]-.09;
    box(g,trim,.025,.035,z1-z0,s*(sectionAt(p.sections,(z0+z1)/2)[1]+.004),stripY,(z0+z1)/2);
    box(g,trim,.025,.035,.15,s*(sectionAt(p.sections,-.2)[1]+.011),p===COACH.van?1.48:p===COACH.suv?1.43:.79,-.2);
    // Panel seams are recessed-looking dark trim, not additional collision.
    const doorZ=p===COACH.van?1.02:p===COACH.suv?-.55:-.65;
    const [,dw,dl,dt]=sectionAt(p.sections,doorZ);
    box(g,black,.012,dt-dl-.20,.016,s*(dw+.003),(dl+dt)/2,doorZ);
    if(p===COACH.suv||p===COACH.van){
      const zz=p===COACH.van?-1.15:-1.36,[,ww,ll,tt]=sectionAt(p.sections,zz);
      box(g,black,.012,tt-ll-.22,.014,s*(ww+.003),(ll+tt)/2,zz);
    }
  }
  if(p===COACH.van) {
    box(g,black,.022,1.91,.014,0,1.59,back-.005);
    box(g,trim,.13,.035,.02,.14,1.41,back-.012);
  }
  return batchCoach(g);
}
