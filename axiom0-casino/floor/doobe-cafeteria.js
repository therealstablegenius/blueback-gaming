/** Original fictional school lunchroom furniture. All dimensions in metres.
 * Reference for scale only: Delaware Capital School District 1012-FFE dining specification,
 * nominal 8 ft × 30 in × 29 in cafeteria table. No manufacturer geometry or images used.
 */
import * as THREE from './three.module.js';

export const TABLE = Object.freeze({ length: 2.44, width: 0.76, height: 0.74, seatHeight: 0.43 });
export const STATIONS = Object.freeze([[-5,-3],[5,-3],[-5,2]].map(Object.freeze));
const PALETTE = Object.freeze({
  laminate: [0xe8d7b2,0.57,0],
  edge: [0x51483d,0.82,0],
  frame: [0x52636a,0.48,0.15],
  foot: [0x25292b,0.95,0],
  seat: [0x527c77,0.72,0],
});

// Records make floor contact, physical scale and quality budgets independently testable.
export function cafeteriaPlan(low = false) {
  const parts = [];
  for (const [station,[cx,cz]] of STATIONS.entries()) {
    const add=(kind,id,x,y,z,w,h,d)=>parts.push({station:station+1,kind,id,x:cx+x,y,z:cz+z,w,h,d});
    add('edge','table-edge',0,.719,0,2.44,.038,.76);
    add('laminate','tabletop',0,.739,0,2.42,.002,.74);
    for (const dx of [-1.04,1.04]) for (const dz of [-.29,.29]) {
      add('frame','table-leg',dx,.3625,dz,.045,.675,.045);
      add('foot','table-foot',dx,.0125,dz,.065,.025,.065);
    }
    for (const dz of [-.29,.29]) add('frame','table-rail',0,.677,dz,2.08,.046,.045);
    for (const dx of [-1.04,1.04]) add('frame','table-end-rail',dx,.677,0,.045,.046,.58);
    for (const side of [-1,1]) {
      const z=.455*side;
      add('seat','bench-seat',0,.4125,z,2.22,.035,.27);
      for(const dx of [-.91,.91]) for(const dz of [-.085,.085]) {
        add('frame','bench-leg',dx,.21,z+dz,.038,.37,.038);
        add('foot','bench-foot',dx,.0125,z+dz,.05,.025,.05);
      }
      if (!low) for(const dz of [-.085,.085]) add('frame','bench-rail',0,.355,z+dz,1.82,.035,.035);
    }
  }
  return parts;
}

let materials, labels;
function furnitureMaterials() {
  return materials ||= Object.fromEntries(Object.entries(PALETTE).map(([key,[color,roughness,metalness]]) =>
    [key,new THREE.MeshStandardMaterial({color,roughness,metalness})]));
}
function labelMaterials() {
  return labels ||= STATIONS.map((_,i)=>{
    const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=128;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#fff7e8';ctx.fillRect(0,0,256,128);
    ctx.fillStyle='#253831';ctx.fillRect(5,5,246,118);ctx.fillStyle='#fff7e8';
    ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('TABLE '+(i+1),128,64);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map:tex});
  });
}

// Rounded rectangular tabletop in normalized instance space. The edge and
// laminate use concentric corners: 35 mm and 25 mm respectively, maintaining
// a 10 mm perimeter reveal and the original overall dimensions and thickness.
// Closed caps and outward side faces have independent normals for crisp edges.
export function tabletopGeometry(kind, low=false) {
  const edge=kind==='edge';
  if (!edge && kind!=='laminate') throw new RangeError('tabletop material required');
  const w=edge?TABLE.length:TABLE.length-.02, d=edge?TABLE.width:TABLE.width-.02;
  const radius=edge ? .035 : .025, segments=low ? 2 : 4, outline=[];
  for(let c=0;c<4;c++){
    const angle=c*Math.PI/2;
    const cx=(c===0||c===3?1:-1)*(w/2-radius);
    const cz=(c===0||c===1?1:-1)*(d/2-radius);
    for(let i=0;i<=segments;i++){
      const a=angle+i*Math.PI/(2*segments);
      outline.push([(cx+radius*Math.cos(a))/w,(cz+radius*Math.sin(a))/d]);
    }
  }
  const vertices=[];
  const at=(p,y)=>[p[0],y,p[1]];
  const tri=(a,b,c)=>vertices.push(...a,...b,...c);
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    tri([0,.5,0],at(b,.5),at(a,.5));
    tri([0,-.5,0],at(a,-.5),at(b,-.5));
    tri(at(a,-.5),at(a,.5),at(b,.5));
    tri(at(a,-.5),at(b,.5),at(b,-.5));
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

export function makeDoobeCafeteria({low=false}={}) {
  const group=new THREE.Group();group.name='Doobe fictional cafeteria';
  const parts=cafeteriaPlan(low), mats=furnitureMaterials(), dummy=new THREE.Object3D();
  for(const [kind,mat] of Object.entries(mats)){
    const rows=parts.filter(p=>p.kind===kind);
    const geometry=kind==='edge'||kind==='laminate'?tabletopGeometry(kind,low):new THREE.BoxGeometry(1,1,1);
    const batch=new THREE.InstancedMesh(geometry,mat,rows.length);
    batch.name='doobe-cafeteria-'+kind;
    rows.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();group.add(batch);
  }
  // The authored task calls for three labeled tables. Flat labels lie on the
  // tabletop (1 mm lift to avoid z-fighting); no changes to task or save state.
  const lm=labelMaterials();
  STATIONS.forEach(([x,z],i)=>{
    const label=new THREE.Mesh(new THREE.PlaneGeometry(.36,.18),lm[i]);
    label.name='doobe-table-label-'+(i+1);label.rotation.x=-Math.PI/2;
    label.position.set(x,TABLE.height+.001,z);group.add(label);
  });
  return group;
}
