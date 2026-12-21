/**
 * The stable — horses at every estate, and the countryside to ride them across (real terrain, real GPS).
 *  BREEDS   Arabian stallions and a Thoroughbred run fast · a Quarter Horse does everything · Clydesdales
 *           pull the hay wagon · the Shetland pony and the mini are pets that follow you around.
 *  MISSIONS Hay Run (drive the Clydesdale team and wagon to the crossroads market) · Stallion Sprint
 *           (ride the checkpoint rings against the clock) · The Posse (carry a ledger page to the river
 *           crossing while the county Mounted Patrol rides you down — lose them or get there).
 *  Riders, the team, the wagon and the patrol all stand on the real ground (height(x, z)).
 */
import * as THREE from './three.module.js';
import { buildHuman } from './truth-ave-humans.js';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const clamp = THREE.MathUtils.clamp, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** walk / gallop in m/s; role: fast · ride · pull · pet */
export const BREEDS = Object.freeze({
  arabian: { name: 'Arabian stallion', role: 'fast', coat: 0x15110e, mane: 0x050505, scale: 1.0, walk: 4, gallop: 17.5, blurb: 'Fast and fiery. Outruns the Mounted Patrol.' },
  arabianWhite: { name: 'White Arabian stallion', role: 'fast', coat: 0xe9e4da, mane: 0xd8d2c4, scale: 1.0, walk: 4, gallop: 17.5, blurb: 'The grey ghost. Just as quick.' },
  thoroughbred: { name: 'Thoroughbred', role: 'fast', coat: 0x6b3e1f, mane: 0x1a1410, scale: 1.05, walk: 4.2, gallop: 18.5, blurb: 'Bred to race. The fastest in the barn.' },
  quarter: { name: 'Quarter Horse', role: 'ride', coat: 0x8a4a22, mane: 0x3b2516, scale: 0.98, walk: 3.8, gallop: 15, blurb: 'Steady, quick off the mark, good all day.' },
  clydesdale: { name: 'Clydesdale', role: 'pull', coat: 0x5a2f18, mane: 0x1a1410, scale: 1.28, walk: 3.4, gallop: 9, feathers: true, blaze: true, blurb: 'A gentle giant. Pulls the hay wagon in a team of two.' },
  pony: { name: 'Shetland pony', role: 'pet', coat: 0xc9a05a, mane: 0xf1e6c8, scale: 0.55, walk: 2.4, gallop: 6, blurb: 'Biscuit. Follows you around and loves a carrot.' },
  mini: { name: 'Miniature horse', role: 'pet', coat: 0x2a2420, mane: 0xe9e4da, scale: 0.42, walk: 2.2, gallop: 5, blurb: 'Pepper. Small, nosy, everybody\u2019s favorite.' },
});
export const PET_NAMES = { pony: 'Biscuit', mini: 'Pepper' };
export const STABLE = ['arabian', 'arabianWhite', 'thoroughbred', 'quarter', 'clydesdale', 'clydesdale', 'pony', 'mini'];

// Original four-leg skin, with a carpus/hock and fetlock for each leg. The
// geometry is shared per breed/limb; each instance has its own 3-bone pose.
// Vertex colors keep hoof/feather/coat in a single shadow-casting draw.
const legGeo = new Map();
const PASTER = 0.11, HOOF = 0.105, HIP_Y = 1.30;
function makeLeg(b, front, x, z, material, coatColor) {
  const L1 = front ? 0.56 : 0.58, L2 = front ? 0.55 : 0.57, J = L1 + L2;
  const k = [coatColor, !!b.feathers, front].join(':');
  let geo = legGeo.get(k);
  if (!geo) {
    const coat = new THREE.Color(coatColor), feather = new THREE.Color(0xf1ede4), hoof = new THREE.Color(0x2a2420);
    // ring: distance down the leg, lateral radius, sagittal radius, toe offset, colour
    const rings = [
      [-0.10, .13, front ? .17 : .20, 0, coat], [0, .125, front ? .17 : .205, 0, coat],
      [.16, .105, front ? .13 : .165, 0, coat], [.37, .063, .076, 0, coat],
      [L1-.055, .058, .068, 0, coat], [L1, .07, .074, 0, coat],
      [L1+.055, .052, .060, 0, coat], [J-.23, .042, .049, 0, b.feathers ? feather : coat],
      [J-.055, b.feathers ? .086 : .052, b.feathers ? .093 : .060, 0, b.feathers ? feather : coat],
      [J, b.feathers ? .09 : .066, b.feathers ? .105 : .069, 0, b.feathers ? feather : coat],
      [J+.05, b.feathers ? .085 : .056, .072, .012, b.feathers ? feather : coat],
      [J+PASTER, .067, .073, .020, hoof], [J+PASTER+HOOF-.009, .079, .087, .029, hoof],
      [J+PASTER+HOOF, .001, .001, .029, hoof]
    ];
    const pos=[], col=[], si=[], sw=[], idx=[], n=8;
    for (let r=0;r<rings.length;r++) {
      const [d, rx, rz, off, c]=rings[r];
      // Blend exactly around the two joint origins, avoiding cracks at flexion.
      const j = d < L1+.06 ? [0,1,clamp((d-L1+.06)/.12,0,1)] : [1,2,clamp((d-J+.05)/.10,0,1)];
      for(let i=0;i<n;i++) {
        const a=i*2*Math.PI/n;
        pos.push(Math.cos(a)*rx,-d,Math.sin(a)*rz+off); col.push(c.r,c.g,c.b);
        si.push(j[0],j[1],0,0); sw.push(1-j[2],j[2],0,0);
        if(r<rings.length-1){const u=r*n+i,v=r*n+(i+1)%n;idx.push(u,v,u+n,v,v+n,u+n);}
      }
    }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));
    geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4)); geo.setIndex(idx); geo.computeVertexNormals();
    legGeo.set(k,geo);
  }
  const hip = new THREE.Group(); hip.position.set(x,HIP_Y,z);
  const skin = new THREE.SkinnedMesh(geo,material); skin.castShadow = true;
  const upper=new THREE.Bone(), knee=new THREE.Bone(), fetlock=new THREE.Bone();
  upper.add(knee); knee.position.y=-L1; knee.add(fetlock); fetlock.position.y=-L2;
  skin.add(upper); hip.add(skin); skin.bind(new THREE.Skeleton([upper,knee,fetlock]));
  skin.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,-.60,0),1.16);
  const toe=new THREE.Object3D(); toe.name='hoof-contact'; toe.position.set(0,-PASTER-HOOF,0); fetlock.add(toe);
  hip.userData={upper,knee,fetlock,toe,L1,L2,front,targetY:0};
  return hip;
}
// Solve the two primary limb links to a desired hoof contact, with the
// pastern held at the intended pitch. All distances are model-local metres.
function poseLeg(leg, z, lift, toePitch) {
  const {upper,knee,fetlock,L1,L2,front}=leg.userData;
  const end=PASTER+HOOF;
  const down=leg.position.y-lift-end*Math.cos(toePitch);
  const forward=z+end*Math.sin(toePitch);
  // Limit horizontal reach at ground contact rather than extending the leg.
  const max=L1+L2-.001;
  const dz=clamp(forward,-Math.sqrt(Math.max(0,max*max-down*down)),Math.sqrt(Math.max(0,max*max-down*down)));
  const d=clamp(Math.hypot(down,dz),Math.abs(L1-L2)+.001,max);
  const bend=(front?1:-1)*Math.acos(clamp((d*d-L1*L1-L2*L2)/(2*L1*L2),-1,1));
  const angle=Math.atan2(-dz,down)-Math.atan2(L2*Math.sin(bend),L1+L2*Math.cos(bend));
  upper.rotation.x=angle; knee.rotation.x=bend; fetlock.rotation.x=toePitch-angle-bend;
  leg.userData.targetY=lift;
}

export function buildHorseBreed(breed, opts={}) {
  const b=BREEDS[breed], g=new THREE.Group(), coatColor=opts.coat??b.coat, coat=M(coatColor,{roughness:.62}), dark=M(b.mane), legs=[];
  const white=M(0xf1ede4,{roughness:.9});
  const legMaterial=M(0xffffff,{roughness:.68,vertexColors:true});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,1.3,6,12),coat); body.rotation.x=Math.PI/2; body.position.y=1.45; g.add(body);
  const neck=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.75,4,10),coat); neck.position.set(0,1.95,.85); neck.rotation.x=-.75; g.add(neck);
  const head=new THREE.Group(); head.position.set(0,2.32,1.2);
  const skull=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.5,4,10),coat); skull.rotation.x=Math.PI/2+.55; skull.position.z=.18; head.add(skull);
  if(b.blaze){const bl=box(.06,.04,.5,white,0,.1,.25);bl.rotation.x=.55;head.add(bl);}
  for(const side of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.05,.16,6),coat);ear.position.set(.08*side,.2,-.02);head.add(ear);}
  g.add(head);
  const mane=box(.08,.16,.85,dark,0,2.18,.72);mane.rotation.x=-.75;g.add(mane);
  const tail=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.75,4,8),dark);tail.position.set(0,1.25,-1.15);tail.rotation.x=.5;g.add(tail);
  for(const [x,z] of [[-.24,.62],[.24,.62],[-.24,-.62],[.24,-.62]]) {
    const hip=makeLeg(b,z>0,x,z,legMaterial,coatColor);g.add(hip);legs.push(hip);poseLeg(hip,0,0,0);
  }
  g.scale.setScalar(b.scale);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  g.userData={legs,head,tail,kind:'horse',breed,speed:b.walk*.35,name:PET_NAMES[breed]||b.name,phase:0,lastGait:null,seatY:1.99};
  return g;
}

// Four-beat walk, diagonal trot, asymmetric canter/gallop. Speed changes
// alter stride/cadence continuously; the hoof is lifted only on recovery.
// This is a local procedural pose, not world-space terrain IK or mocap.
export function gait(h,t,speed) {
  const u=h.userData,b=BREEDS[u.breed];
  const dt=u.lastGait===null?0:clamp(t-u.lastGait,0,.1);u.lastGait=t;
  const v=Math.max(0,speed), fast=clamp(v/b.gallop,0,1);
  const trot=THREE.MathUtils.smoothstep(v,b.walk*.42,b.walk*1.12);
  const canter=THREE.MathUtils.smoothstep(fast,.38,.75);
  const motion=THREE.MathUtils.smoothstep(v,.03,.8);
  u.phase=(u.phase+dt*(.85+1.65*fast+.6*trot))%1;
  const walkOffsets=[0,.5,.26,.76],trotOffsets=[0,.5,.5,0],gallopOffsets=[.42,.56,0,.13];
  const duty=THREE.MathUtils.lerp(.68,.38,Math.max(trot*.43,canter));
  const stride=(.18+.40*fast)*motion;
  u.legs.forEach((leg,i)=>{
    const phase=((u.phase+THREE.MathUtils.lerp(THREE.MathUtils.lerp(walkOffsets[i],trotOffsets[i],trot),gallopOffsets[i],canter))%1+1)%1;
    const stance=phase<duty,p=stance?phase/duty:(phase-duty)/(1-duty);
    const z=(stance?1-2*p:-Math.cos(Math.PI*p))*stride;
    const lift=stance?0:Math.sin(Math.PI*p)*(.16+.30*fast)*motion;
    poseLeg(leg,z,lift,stance?0:Math.sin(Math.PI*p)*.30*motion);
  });
  u.head.rotation.x=motion*(Math.sin(u.phase*2*Math.PI)*.07-.10*fast);
  u.tail.rotation.z=motion*Math.sin(u.phase*2*Math.PI)*.12;
}

// Tack is lazy: pasture horses and pets don't pay for extra geometry until
// actually ridden. The cloth/seat and stirrups are original simple meshes.
export function horseTack(h,visible=true) {
  let tack=h.userData.tack;
  if(!tack&&visible){
    const leather=M(0x46291b,{roughness:.87}),pad=M(0x603e2b,{roughness:1}),metal=M(0x8c9698,{roughness:.34,metalness:.75});
    tack=new THREE.Group();tack.name='riding-tack';
    const blanket=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),pad);blanket.scale.set(.405,.13,.51);blanket.position.set(0,1.81,.03);tack.add(blanket);
    const seat=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),leather);seat.scale.set(.31,.11,.40);seat.position.set(0,1.90,.02);tack.add(seat);
    const strap=new THREE.Mesh(new THREE.TorusGeometry(.40,.028,6,16),leather);strap.position.set(0,1.45,.09);tack.add(strap);
    tack.userData.stirrups=[];
    for(const side of [-1,1]){
      const strap=box(.034,.37,.025,leather,side*.44,1.57,.13);tack.add(strap);
      const stirrup=new THREE.Mesh(new THREE.TorusGeometry(.085,.014,6,14),metal);stirrup.rotation.y=Math.PI/2;stirrup.scale.y=1.25;stirrup.position.set(side*.47,1.37,.13);tack.add(stirrup);tack.userData.stirrups.push({side,strap,stirrup});
    }
    tack.traverse(o=>{if(o.isMesh)o.castShadow=true;});h.add(tack);h.userData.tack=tack;
  }
  if(tack)tack.visible=visible;
}
// Seat the existing human pelvis above the saddle; the actor's world x/z,
// walking physics, horse speed and collisions are unaltered. Pose applies
// both to the player and to the town patrol, independent of the human gait.
export function poseMountedRider(root,horse,speed) {
  const r=root.userData.rig;if(!r)return;
  horseTack(horse);
  const f=clamp(speed/BREEDS[horse.userData.breed].gallop,0,1),p=horse.userData.phase*2*Math.PI;
  const bob=Math.sin(p)*.025*f, s=horse.scale.x;
  r.hips.position.y=.98*r.s; r.hips.rotation.set(0,0,0);
  // pelvis underside rests on saddle seat, rather than feet on its back
  root.position.y=horse.position.y+horse.userData.seatY*s-.98*r.s+bob;
  r.spine.rotation.x=.10+.20*f; r.chestJ.rotation.y=0;r.chestJ.scale.setScalar(1);
  r.neck.rotation.set(-.06*f,0,0);
  for(const L of r.legs){
    L.hip.rotation.set(-.73,0,L.side*clamp(.94+.55*(s-1),.70,1.12));
    L.knee.rotation.set(1.14,0,-L.side*clamp(.45-.35*(s-1),.35,.55));
    L.ankle.rotation.set(-.36,0,-L.side*.10);
  }
  for(const A of r.arms){A.sh.rotation.set(-.63-.12*f,0,A.side*.08);A.elbow.rotation.set(-.78,0,0);}
  // Adjust stirrup leather length once per rider/horse scale, not each frame.
  const tack=horse.userData.tack,key=r.s+':'+s;
  if(tack.userData.fit!==key){
    const y=horse.userData.seatY-.62*r.s/s, x=(.47+.29*(s-1))/s;
    for(const {side,strap,stirrup} of tack.userData.stirrups){
      stirrup.position.set(side*x,y,.13);strap.position.set(side*x,(1.84+y)/2,.13);strap.scale.y=Math.max(.12,1.84-y)/.37;
    }tack.userData.fit=key;
  }
}
export function releaseRiderPose(root) {
  const r=root.userData.rig;if(!r)return;
  for(const L of r.legs){L.hip.rotation.z=0;L.knee.rotation.z=0;L.ankle.rotation.z=0;}
  r.hips.rotation.set(0,0,0);r.neck.rotation.set(0,0,0);
}

/** The hay wagon: bed, four wheels, the driver's bench, a load of hay; hitched to a pair of Clydesdales. */
export function buildTeam() {
  const g = new THREE.Group(), wood = M(0x7a5232), iron = M(0x2a2d32, { metalness: 0.6 }), hay = M(0xd9b45a, { roughness: 1 });
  const wagon = new THREE.Group(); wagon.position.z = -3.2; g.add(wagon);
  wagon.add(box(1.8, 0.12, 3.4, wood, 0, 1.05, 0));
  for (const sx of [-1, 1]) wagon.add(box(0.08, 0.5, 3.4, wood, 0.9 * sx, 1.35, 0));
  wagon.add(box(1.8, 0.5, 0.08, wood, 0, 1.35, -1.7));
  wagon.add(box(1.4, 0.12, 0.5, wood, 0, 1.75, 1.45)); // bench
  for (let i = 0; i < 6; i++) { const b = box(0.7, 0.45, 0.9, hay, (i % 2 - 0.5) * 0.75, 1.35 + Math.floor(i / 4) * 0.45, -1.0 + (i % 3) * 0.45); wagon.add(b); }
  const wheels = [];
  for (const [x, z, r] of [[-1.0, 1.1, 0.5], [1.0, 1.1, 0.5], [-1.0, -1.2, 0.62], [1.0, -1.2, 0.62]]) { const w = cyl(r, r, 0.1, wood, x, r, z, 14); w.rotation.z = Math.PI / 2; wagon.add(w); wheels.push(w); const hub = cyl(0.12, 0.12, 0.14, iron, x, r, z, 8); hub.rotation.z = Math.PI / 2; wagon.add(hub); }
  wagon.add(box(0.1, 0.1, 2.6, wood, 0, 1.0, 2.9)); // tongue
  const horses = [-0.7, 0.7].map((x) => { const h = buildHorseBreed('clydesdale'); h.position.set(x, 0, 1.2); g.add(h); return h; });
  g.userData = { horses, wheels, bench: new THREE.Vector3(0, 1.85, -1.75) };
  return g;
}

/** A Mounted Patrol officer on a dark horse. */
export function buildMountedOfficer() {
  const g = new THREE.Group(), h = buildHorseBreed('quarter', {coat:0x1b1714});
  g.add(h);
  const rider = buildHuman({ height: 1.8, build: 'strong', skin: 0x6b4430, top: 0x1d2a44, jacket: 0x1d2a44, legs: 0x0f172a, shoes: 0x0a0a0a, hair: 0x120d0a });
  rider.position.set(0,0,.02); g.add(rider); poseMountedRider(rider,h,0);
  const hat = cyl(0.17, 0.2, 0.14, M(0x0f172a), 0,.24,0,12); rider.userData.rig.head.add(hat);
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf5d58a })); badge.position.set(-.09,.23,.14); rider.userData.rig.chestJ.add(badge);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); light.position.set(.20,.10,-.10); rider.userData.rig.chestJ.add(light);
  g.userData = { horse: h, rider, light, x: 0, z: 0, yaw: 0, v: 0 };
  return g;
}

/**
 * Missions from an estate. Targets are placed out in the real countryside by bearing and distance;
 * the ground under them is real, and the GPS readout shows where you are.
 *  kind: 'wagon' (Clydesdale team) · 'sprint' (checkpoint rings) · 'posse' (Mounted Patrol chase)
 */
export const HORSE_MISSIONS = Object.freeze([
  { id: 'hay', kind: 'wagon', name: 'HAY RUN', reward: 150, needs: 'clydesdale', bearing: 2.2, dist: 2600, time: 600,
    brief: 'Hitch the Clydesdales and drive a load of hay down to the crossroads market before it closes. Slow and steady — they pull, they don\u2019t race.' },
  { id: 'sprint', kind: 'sprint', name: 'STALLION SPRINT', reward: 100, needs: 'fast', bearing: 0.6, dist: 900, rings: 6, time: 240,
    brief: 'Six rings across the fields. Take a fast horse (an Arabian or the Thoroughbred) and ride them in order against the clock.' },
  { id: 'posse', kind: 'posse', name: 'THE POSSE', reward: 250, needs: 'any', bearing: 4.0, dist: 5200, time: 900,
    brief: 'A page fell out of Howard\u2019s ledger with your name on it, and the county Mounted Patrol wants it back. Ride it to the river crossing. Lose them or get there — if they ride alongside you for two seconds, you\u2019re caught.' },
]);

export class MountedPatrol {
  constructor(scene, ground) { this.scene = scene; this.ground = ground; this.units = []; this.close = 0; }
  spawn(x, z, yaw, n = 3) {
    this.clear();
    for (let i = 0; i < n; i++) {
      const u = buildMountedOfficer(), a = yaw + Math.PI + (i - (n - 1) / 2) * 0.35, d = 260 + i * 60;
      Object.assign(u.userData, { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, yaw, v: 0, top: 15.6 + i * 0.25 });
      this.scene.add(u); this.units.push(u);
    }
    this.close = 0;
  }
  clear() { for (const u of this.units) this.scene.remove(u); this.units.length = 0; }
  /** Returns { caught, nearest } */
  update(dt, t, px, pz, pSpeed) {
    let nearest = Infinity, alongside = false;
    for (const u of this.units) {
      const s = u.userData, dx = px - s.x, dz = pz - s.z, d = Math.hypot(dx, dz);
      nearest = Math.min(nearest, d);
      const want = Math.atan2(dx, dz); s.yaw += wrap(want - s.yaw) * Math.min(1, dt * 2.2);
      const target = d < 6 ? Math.min(s.top, pSpeed + 0.5) : s.top; s.v += clamp(target - s.v, -6 * dt, 4 * dt);
      s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt;
      u.position.set(s.x, this.ground(s.x, s.z), s.z); u.rotation.y = s.yaw;
      gait(s.horse || u.userData.horse, t, s.v); poseMountedRider(u.userData.rider,s.horse,s.v);
      u.userData.light.visible = Math.floor(t * 4) % 2 === 0;
      if (d < 4.5) alongside = true;
    }
    this.close = alongside ? this.close + dt : Math.max(0, this.close - dt * 2);
    return { caught: this.close > 2, nearest };
  }
}

/**
 * The county Mounted Police on their beat: two officers ride a slow loop around the estate grounds
 * (outside the lawn fence), tip a hat when you pass, and turn back into a chase when you're wanted.
 * route: [[localX, localZ], ...] around the estate; x0/z0 = the estate's world origin.
 */
export class PatrolBeat {
  constructor(scene, ground, route) { this.scene = scene; this.ground = ground; this.route = route; this.units = []; this.at = null; }
  place(x0, z0) {
    this.clear(); this.at = [x0, z0];
    const L = this.route.length;
    for (let i = 0; i < 2; i++) {
      const u = buildMountedOfficer(); u.userData.light.visible = false;
      Object.assign(u.userData, { leg: (i * Math.floor(L / 2)) % L, f: 0, v: 3.2, x: x0 + this.route[(i * Math.floor(L / 2)) % L][0], z: z0 + this.route[(i * Math.floor(L / 2)) % L][1], yaw: 0, greeted: -99 });
      this.scene.add(u); this.units.push(u);
    }
  }
  clear() { for (const u of this.units) this.scene.remove(u); this.units.length = 0; this.at = null; }
  set visible(v) { for (const u of this.units) u.visible = v; }
  /** Returns the officer within `r` of (px, pz), if any (for a greeting). */
  update(dt, t, px, pz, r = 12) {
    if (!this.at) return null; let near = null;
    for (const u of this.units) {
      const s = u.userData, [tx, tz] = this.route[(s.leg + 1) % this.route.length], wx = this.at[0] + tx, wz = this.at[1] + tz;
      const dx = wx - s.x, dz = wz - s.z, d = Math.hypot(dx, dz);
      if (d < 3) s.leg = (s.leg + 1) % this.route.length;
      s.yaw += wrap(Math.atan2(dx, dz) - s.yaw) * Math.min(1, dt * 1.5);
      s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt;
      u.position.set(s.x, this.ground(s.x, s.z), s.z); u.rotation.y = s.yaw;
      gait(s.horse, t, s.v); poseMountedRider(s.rider,s.horse,s.v);
      if (Math.hypot(px - s.x, pz - s.z) < r && t - s.greeted > 60) { s.greeted = t; near = u; }
    }
    return near;
  }
}
/** The beat: a loop outside the lawn fence (local metres). */
export const BEAT_ROUTE = Object.freeze([[-265, 230], [290, 230], [290, 0], [-265, 0]]);

/** A ring checkpoint (sprint) or a finish marker (hay market, river crossing) planted on the real ground. */
export function buildMarker(label, color = 0xf5b942, ring = false) {
  const g = new THREE.Group();
  if (ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(5, 0.35, 10, 40), new THREE.MeshBasicMaterial({ color })); t.position.y = 5.5; g.add(t); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(ring ? 0.25 : 2.5, ring ? 0.25 : 2.5, 80, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 40; g.add(beam);
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '700 44px system-ui'; const w = Math.ceil(x.measureText(label).width) + 40; c.width = w; c.height = 70; x.font = '700 44px system-ui';
  x.fillStyle = 'rgba(8,11,18,.85)'; x.fillRect(0, 0, w, 70); x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.textBaseline = 'middle'; x.fillText(label, 20, 37);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true })); s.scale.set(w / 18, 70 / 18, 1); s.position.y = ring ? 14 : 22; g.add(s);
  return g;
}
