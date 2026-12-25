// CITY LIFE (3D) — people, children and pets on the streets, 24/7, from the households in city-life-core.js.
import * as THREE from './three.module.js';
import { makeHouseholds, streetCast, walkerTarget, snapshot } from './city-life-core.js';

// Original low-poly, single-draw skinned street figure. No downloaded body or shared
// game rig: the city-life families stay separate from runners and the GIS crowd.
const HIP = .905, LINK = .44, ANKLE = .075, CYCLE = .85, STANCE = .64;
const SKIN_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
const HUMAN_GEOMETRY = new Map();
function familyGeometry(skin, cloth) {
  const key = skin.getHex() + ':' + cloth.getHex();
  if (HUMAN_GEOMETRY.has(key)) return HUMAN_GEOMETRY.get(key);
  const pos = [], normal = [], cols = [], indices = [], joints = [], weights = [];
  const pants = cloth.clone().multiplyScalar(.46), shoes = new THREE.Color(0x292b2c), hair = new THREE.Color(0x29201b);
  const add = (geo, x, y, z, color, joint = 0) => {
    const P = geo.attributes.position, N = geo.attributes.normal, offset = pos.length / 3;
    for (let k = 0; k < P.count; k++) {
      pos.push(P.getX(k)+x, P.getY(k)+y, P.getZ(k)+z); normal.push(N.getX(k), N.getY(k), N.getZ(k));
      cols.push(color.r, color.g, color.b); joints.push(joint, 0, 0, 0); weights.push(1, 0, 0, 0);
    }
    for (let k = 0; k < geo.index.count; k++) indices.push(offset+geo.index.getX(k));
    geo.dispose();
  };
  const cap = (r, len, x = 1, z = 1) => { const g = new THREE.CapsuleGeometry(r, len, 1, 6); g.scale(x, 1, z); return g; };
  add(cap(.16, .06, 1.16, .83), 0, .92, 0, pants);
  add(cap(.15, .34, 1.25, .79), 0, 1.18, 0, cloth);
  add(new THREE.CylinderGeometry(.05,.06,.11,8), 0,1.48,0,skin);
  const head = new THREE.SphereGeometry(.111,10,7); head.scale(.9,1.17,1);
  add(head,0,1.62,0,skin);
  add(new THREE.SphereGeometry(.022,6,4),0,1.61,.108,skin);
  const hairCap = new THREE.SphereGeometry(.115,10,5,0,Math.PI*2,0,Math.PI*.47); hairCap.scale(.91,1.17,1);
  add(hairCap,0,1.624,-.005,hair);
  for (let i=0;i<2;i++) {
    const side=i ? 1 : -1, x=side*.10, hip=1+i*3, knee=hip+1, foot=hip+2, shoulder=7+i*2, elbow=shoulder+1, ax=side*.235;
    // Rigid segment weights keep the lightweight mesh anatomical without separate draw calls.
    add(cap(.068,.29),x,HIP-LINK/2,0,pants,hip);
    add(cap(.050,.32),x,HIP-LINK*1.5,0,pants,knee);
    add(new THREE.SphereGeometry(.061,6,4),x,HIP-LINK,0,pants,knee);
    add(new THREE.SphereGeometry(.042,6,4),x,HIP-2*LINK+.018,0,pants,foot);
    add(new THREE.BoxGeometry(.096,.075,.24),x,HIP-2*LINK-.0375,.052,shoes,foot);
    add(cap(.046,.22),ax,1.37-.15,0,cloth,shoulder);
    add(cap(.039,.19),ax,1.37-.30-.125,0,skin,elbow);
    add(new THREE.SphereGeometry(.043,6,4),ax,1.37-.30,0,skin,elbow);
    add(cap(.034,.045),ax,1.37-.30-.27,0,skin,elbow);
    add(new THREE.SphereGeometry(.019,6,4),side*.10,1.62,0,skin);
    add(new THREE.SphereGeometry(.009,6,4),side*.035,1.645,.100,hair);
  }
  const g = new THREE.BufferGeometry();
  for (const [k,a,n] of [['position',pos,3],['normal',normal,3],['color',cols,3],['skinWeight',weights,4]]) g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4)); g.setIndex(indices);
  HUMAN_GEOMETRY.set(key,g); return g;
}
function familyHuman(person, skin, cloth) {
  const scale = person.role === 'child' ? THREE.MathUtils.clamp(.55+.025*(person.age || 5),.60,.95) : person.role === 'grandparent' ? .92 : 1;
  const group = new THREE.Group(), mesh = new THREE.SkinnedMesh(familyGeometry(skin,cloth),SKIN_MAT);
  const root = new THREE.Bone(), bones=[root], legs=[], arms=[];
  const bone = (parent,x,y,z) => { const b=new THREE.Bone(); b.position.set(x,y,z); parent.add(b); bones.push(b); return b; };
  for(let i=0;i<2;i++) {
    const x=(i?1:-1)*.10, hip=bone(root,x,HIP,0), knee=bone(hip,0,-LINK,0), foot=bone(knee,0,-LINK,0);
    legs.push({hip,knee,foot});
  }
  for(let i=0;i<2;i++) {
    const shoulder=bone(root,(i?1:-1)*.235,1.37,0), elbow=bone(shoulder,0,-.30,0); arms.push({shoulder,elbow});
  }
  mesh.add(root); mesh.bind(new THREE.Skeleton(bones));
  // Fixed conservative local bounds cover all walk poses; shared geometry is never mutated.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,.86,0),1.02);
  group.add(mesh); group.scale.setScalar(scale); group.rotation.y=Math.PI/2;
  group.userData.person=person; group.userData.walkRig={mesh,root,legs,arms,scale};
  return group;
}
function poseFamilyHuman(group, distance, seed) {
  const {root,legs,arms,scale}=group.userData.walkRig;
  const phase=distance/(CYCLE*scale)+seed;
  root.position.y=.021*Math.abs(Math.sin(phase*Math.PI*2));
  const hipY=HIP+root.position.y;
  for(let i=0;i<2;i++) {
    const t=((phase+i*.5)%1+1)%1, stance=t<STANCE, stride=CYCLE*STANCE;
    let z,y=ANKLE;
    if (stance) z=stride/2-t*CYCLE;
    else { const q=(t-STANCE)/(1-STANCE), ease=q*q*(3-2*q); z=-stride/2+stride*ease; y+=.105*Math.sin(Math.PI*q)**2; }
    const bend=Math.acos(THREE.MathUtils.clamp(Math.hypot(hipY-y,z)/(2*LINK),0,1));
    const hip=-Math.atan2(z,hipY-y)-bend, knee=2*bend;
    legs[i].hip.rotation.x=hip; legs[i].knee.rotation.x=knee; legs[i].foot.rotation.x=-hip-knee;
    arms[i].shoulder.rotation.x=.34*z/(stride/2);
    arms[i].elbow.rotation.x=-.19-.13*Math.max(0,Math.cos((phase+i*.5)*Math.PI*2));
  }
}

export class CityLife {
  constructor(scene, atlas, { seed = 11, apartments = 600 } = {}) {
    this.scene = scene; this.atlas = atlas; this.seed = seed; this.group = new THREE.Group(); scene.add(this.group);
    this.households = makeHouseholds(seed, apartments); this.walkers = []; this.hour = -1; this.acc = 0; this.near = null;
    const mats = [0x8a5a3a, 0xc0875a, 0x5a3a28, 0xe0b080, 0x6b4430];
    this.skin = mats.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    this.cloth = [0x2a3a6a, 0x6a2a2a, 0x2a5a4a, 0x5a4a2a, 0x4a2a5a, 0x333333, 0xb0602a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
    this.petMat = { dog: new THREE.MeshStandardMaterial({ color: 0x5a3a20 }), cat: new THREE.MeshStandardMaterial({ color: 0x555555 }), bird: new THREE.MeshStandardMaterial({ color: 0xf0c020 }) };
  }
  _person(p, i) {
    const f=familyHuman(p,this.skin[i%this.skin.length].color,this.cloth[i%this.cloth.length].color);
    poseFamilyHuman(f,0,0); return f;
  }
  _pet(pet) {
    const g = new THREE.Group(), m = this.petMat[pet.type] || this.petMat.dog, big = pet.type === 'dog';
    const body = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.7 : 0.45, big ? 0.38 : 0.26, 0.26), m); body.position.y = big ? 0.42 : 0.2; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), m); head.position.set(big ? 0.42 : 0.28, big ? 0.55 : 0.28, 0); g.add(head);
    g.userData.pet = pet; return g;
  }
  _pickSegment(px, pz) {
    const segs = this.atlas.roadSegments; if (!segs.length) return null;
    for (let tries = 0; tries < 40; tries++) { const s = segs[Math.floor(Math.random() * segs.length)]; const mx = (s.x1 + s.x2) / 2, mz = (s.z1 + s.z2) / 2; if (Math.hypot(mx - px, mz - pz) < 240 && Math.hypot(s.x2 - s.x1, s.z2 - s.z1) > 6) return s; }
    return null;
  }
  _spawn(group, px, pz) {
    const s = this._pickSegment(px, pz); if (!s) return null;
    const w = new THREE.Group(); const t = Math.random(), off = (s.width || 8) / 2 + 1.2 + Math.random() * 1.5, dx = s.x2 - s.x1, dz = s.z2 - s.z1, len = Math.hypot(dx, dz) || 1;
    group.people.forEach((p, i) => { const f = this._person(p, i + group.household.length); f.position.set(i * 0.7, 0, 0); f.userData.walkSeed=(i*.37)%1; poseFamilyHuman(f,0,f.userData.walkSeed); w.add(f); });
    group.pets.forEach((pt, i) => { const f = this._pet(pt); f.position.set(-0.8 - i * 0.6, 0, 0.5); w.add(f); });
    const nx = -dz / len, nz = dx / len; w.userData = { s, t, dir: Math.random() < 0.5 ? 1 : -1, off, nx, nz, len, speed: 1.1 + Math.random() * 0.5, group, phase: Math.random() * 6, distance: 0 };
    this.group.add(w); return w;
  }
  _place(w) {
    const u = w.userData, s = u.s, x = s.x1 + (s.x2 - s.x1) * u.t + u.nx * u.off, z = s.z1 + (s.z2 - s.z1) * u.t + u.nz * u.off;
    w.position.set(x, 0, z); w.rotation.y = Math.atan2((s.x2 - s.x1) * u.dir, (s.z2 - s.z1) * u.dir) - Math.PI / 2; // local +X (including pets) faces the direction of travel
  }
  _remove(w) {
    for (const f of w.children) {
      if (f.userData.walkRig) f.userData.walkRig.mesh.skeleton.dispose();
      else if (f.userData.pet) f.traverse(o => { if(o.isMesh) o.geometry.dispose(); });
    }
    this.group.remove(w);
  }
  /** `hour` 0–23 (the city's clock). Keeps the street populated; rebuilds the cast when the hour changes. */
  update(dt, px, pz, hour, weekend = false) {
    if (hour !== this.hour) { this.hour = hour; this.cast = streetCast(this.households, hour, this.seed, weekend, 60); this.target = walkerTarget(hour, 1, weekend); this.snap = snapshot(this.households, hour, weekend); for (const w of this.walkers) this._remove(w); this.walkers = []; }
    this.acc += dt; let guard = 0;
    while (this.walkers.length < this.target && guard++ < 3) { const g = this.cast[Math.floor(Math.random() * this.cast.length)]; const w = this._spawn(g, px, pz); if (w) { this.walkers.push(w); this._place(w); } else break; }
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i], u = w.userData, previousT=u.t; u.t += (u.dir * u.speed * dt) / u.len; u.phase += dt * 5;
      if (u.t > 1 || u.t < 0) { u.dir *= -1; u.t = Math.max(0, Math.min(1, u.t)); }
      u.distance += Math.abs(u.t-previousT)*u.len;
      this._place(w);
      for (const f of w.children) {
        if (f.userData.walkRig) poseFamilyHuman(f,u.distance,f.userData.walkSeed);
        else if (f.userData.pet) f.position.y=Math.abs(Math.sin(u.phase))*.05; // existing pet motion unchanged
      }
      if (Math.hypot(w.position.x - px, w.position.z - pz) > 330) { this._remove(w); this.walkers.splice(i, 1); }
    }
    // Nearest group, for the readout.
    let best = null, bd = 14; for (const w of this.walkers) { const d = Math.hypot(w.position.x - px, w.position.z - pz); if (d < bd) { bd = d; best = w; } }
    this.near = best ? { text: `${best.userData.group.family} family out · ${best.userData.group.people.map((p) => p.name + ' (' + p.role + ')').join(', ')}${best.userData.group.pets.length ? ' · with ' + best.userData.group.pets.map((p) => p.name + ' the ' + p.type).join(', ') : ''}`, d: bd } : null;
  }
  line() { const s = this.snap; if (!s) return ''; return `${this.walkers.length} on the street · ${s.lit} of ${s.households} apartments lit · ${s.home} home, ${s.asleep} asleep, ${s.work} at work, ${s.school} at school`; }
}
