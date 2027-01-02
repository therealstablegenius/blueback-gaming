/**
 * ALONE only: original fictional medical-room scenery, not medical equipment
 * engineering or a clinical simulation. Metres, Y-up, long axis X.
 * The bounding footprint is the original 2.0 x 0.9 m placeholder.
 * No external model, logo, device design, photos, or music are included.
 */
import * as THREE from './three.module.js';

const TIERS = Object.freeze({
  mobile: { subdivisions: 3, wheelSides: 10, texture: 32, blanket: [14, 3, 12] },
  medium: { subdivisions: 5, wheelSides: 16, texture: 64, blanket: [20, 4, 18] },
  high: { subdivisions: 8, wheelSides: 24, texture: 128, blanket: [28, 5, 24] },
});
export const BED_SIZE = Object.freeze({ length: 2, width: .9, mattressTop: .80, wheelRadius: .0625 });
const materialsByTier = new Map();
function textile(size, normal = false) {
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4;
    // Original repeating cloth weave; no external image or randomized noise.
    const x = i * Math.PI / 2, y = j * Math.PI / 2;
    if (normal) {
      data[k] = Math.round(128 + 6 * Math.cos(x) * Math.sin(y));
      data[k+1] = Math.round(128 + 6 * Math.sin(x) * Math.cos(y));
      data[k+2] = 255;
    } else {
      data[k] = data[k+1] = data[k+2] = Math.round(232 + 5 * Math.sin(x) * Math.sin(y) + 3 * Math.cos(x-y));
    }
    data[k+3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.colorSpace = normal ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.repeat.set(5, 3);
  t.needsUpdate = true;
  return t;
}
function materials(tier, spec) {
  if (materialsByTier.has(tier)) return materialsByTier.get(tier);
  const mat = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
  const map = textile(spec.texture), normalMap = textile(spec.texture, true);
  const cloth = { map, normalMap, normalScale: new THREE.Vector2(.2,.2) };
  const m = {
    enamel: mat(0xb8c1c2,.49,.06),
    steel: mat(0x879298,.39,.65),
    molded: mat(0x62777b,.66),
    rubber: mat(0x25282a,.88),
    mattress: mat(0xe4e0d4,.86,0,cloth),
    pillow: mat(0xf0e8db,.9,0,cloth),
    blanket: mat(0x8da9aa,.93,0,cloth),
  };
  materialsByTier.set(tier,m);
  return m;
}
// Smooth bevels are authored directly in metric space. Nothing is imported
// from another game's asset pipeline. Geometries are per room because the
// story-kit stage teardown disposes geometries; materials are cached per tier.
function rounded(w,h,d,r,n) {
  const segments = Array.isArray(n) ? n : [n,n,n];
  const geo = new THREE.BoxGeometry(w,h,d,...segments);
  const pos = geo.attributes.position, norm = geo.attributes.normal;
  const hx=w/2-r, hy=h/2-r, hz=d/2-r;
  const clamp=(a,b)=>Math.max(-b,Math.min(b,a));
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const cx=clamp(x,hx), cy=clamp(y,hy), cz=clamp(z,hz);
    const dx=x-cx,dy=y-cy,dz=z-cz, len=Math.hypot(dx,dy,dz);
    pos.setXYZ(i,cx+r*dx/len,cy+r*dy/len,cz+r*dz/len);
    norm.setXYZ(i,dx/len,dy/len,dz/len);
  }
  pos.needsUpdate=true; norm.needsUpdate=true;
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}
function batch(group,name,geo,mat,instances) {
  const mesh = new THREE.InstancedMesh(geo,mat,instances.length);
  const ob = new THREE.Object3D();
  instances.forEach(([x,y,z,w,h,d,rx=0],i) => {
    ob.position.set(x,y,z);ob.scale.set(w,h,d);ob.rotation.set(rx,0,0);
    ob.updateMatrix();mesh.setMatrixAt(i,ob.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingBox();mesh.computeBoundingSphere();
  mesh.name='alone-bed-'+name;
  group.add(mesh);
  return mesh;
}
function soft(group,name,mat,w,h,d,r,x,y,z,n) {
  const mesh=new THREE.Mesh(rounded(w,h,d,r,n),mat);
  mesh.name='alone-bed-'+name;mesh.position.set(x,y,z);group.add(mesh);
}
// Original folded cover, not a patient-contact or medical-device model.
// Positive relief fades to zero at the perimeter, leaving the underside on
// the mattress. Transform normals by the deformation Jacobian so the light
// follows the cloth folds rather than the previous flat capsule shading.
function blanketGeometry(segments) {
  const w=1.08,h=.026,d=.82,geo=rounded(w,h,d,.012,segments);
  const pos=geo.attributes.position,norm=geo.attributes.normal;
  const lift=(x,z)=>{
    const u=x/(w/2),v=z/(d/2);
    const envelope=Math.pow(Math.max(0,Math.cos(Math.PI*u/2)),2)*
      Math.pow(Math.max(0,Math.cos(Math.PI*v/2)),2);
    const a=(z+.155-.055*Math.sin(Math.PI*u))/ .070;
    const b=(z-.125+.04*Math.cos(Math.PI*u))/ .085;
    return envelope*(.043*Math.exp(-a*a)+.034*Math.exp(-b*b));
  };
  const e=.0001;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const t=THREE.MathUtils.clamp((y+h/2)/h,0,1), k=t*t*(3-2*t);
    const f=lift(x,z), dx=k*(lift(x+e,z)-lift(x-e,z))/(2*e);
    const dz=k*(lift(x,z+e)-lift(x,z-e))/(2*e);
    const dy=1+6*t*(1-t)*f/h;
    const ny=norm.getY(i)/dy, nx=norm.getX(i)-dx*ny,nz=norm.getZ(i)-dz*ny;
    const len=Math.hypot(nx,ny,nz);
    pos.setY(i,y+k*f);
    norm.setXYZ(i,nx/len,ny/len,nz/len);
  }
  pos.needsUpdate=true;norm.needsUpdate=true;
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}
export function buildMedicalBed(tier='medium') {
  const spec=TIERS[tier];
  if(!spec) throw new RangeError('Unknown ALONE bed tier: '+tier);
  const m=materials(tier,spec), g=new THREE.Group();
  g.name='alone-medical-bed';
  g.userData={tier, provenance:'Blueback original fictional scenery', units:'metres', radius:BED_SIZE.wheelRadius};
  const en=[],st=[],pl=[],wheels=[],hubs=[];
  const box=(a,x,y,z,w,h,d)=>a.push([x,y,z,w,h,d]);
  // Lower carriage, structural uprights, upper platform. Surfaces meet.
  box(en,0,.22,0,1.59,.12,.58);             // lower carriage, y .16-.28
  for(const x of [-.72,.72]) {
    box(en,x,.16,0,.13,.13,.76);             // transverse caster crossbar
    for(const z of [-.31,.31]) {
      box(st,x,.150,z,.065,.065,.065);       // wheel fork meets wheel top
      wheels.push([x,BED_SIZE.wheelRadius,z,1,1,1,Math.PI/2]);
      hubs.push([x,BED_SIZE.wheelRadius,z,1,1,1,Math.PI/2]);
    }
    box(st,x,.44,0,.16,.32,.24);             // feet/carriage to platform
  }
  box(st,0,.59,0,1.62,.04,.54);
  box(en,0,.625,0,1.98,.05,.89);             // platform top 0.65
  // Abstract original endboards; no moving control, clinical procedure,
  // rail-safety claim, or manufacturer-specific geometry.
  for(const x of [-.97,.97]) {
    for(const z of [-.37,.37]) box(st,x,.78,z,.045,.26,.045);
    box(pl,x,.89,0,.055,.25,.78);
  }
  batch(g,'enamel',new THREE.BoxGeometry(1,1,1),m.enamel,en);
  batch(g,'steel',new THREE.BoxGeometry(1,1,1),m.steel,st);
  batch(g,'endboards',new THREE.BoxGeometry(1,1,1),m.molded,pl);
  // Cylinder lies on the Z axis. With sides divisible by four the exact
  // cardinal point is on y=0; mobile uses 12 below for the same contact.
  const sides=Math.ceil(spec.wheelSides/4)*4;
  batch(g,'wheels',new THREE.CylinderGeometry(BED_SIZE.wheelRadius,BED_SIZE.wheelRadius,.045,sides),m.rubber,wheels);
  batch(g,'hubs',new THREE.CylinderGeometry(.027,.027,.05,sides),m.steel,hubs);
  soft(g,'mattress',m.mattress,1.86,.15,.86,.035,0,.725,0,spec.subdivisions);
  soft(g,'pillow',m.pillow,.43,.105,.62,.048,-.64,.8525,0,spec.subdivisions);
  const cover=new THREE.Mesh(blanketGeometry(spec.blanket),m.blanket);
  cover.name='alone-bed-blanket';cover.position.set(.34,.813,0);g.add(cover);
  return g;
}
