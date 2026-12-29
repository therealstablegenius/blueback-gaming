import * as THREE from './three.module.js';
function mat(color,metalness=0){return new THREE.MeshStandardMaterial({color,roughness:.62,metalness})}
function box(parent,w,h,d,x,y,z,color){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);parent.add(m);return m}
function cyl(parent,rt,rb,h,x,y,z,color){let m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),mat(color,.24));m.position.set(x,y,z);parent.add(m);return m}
function sphere(parent,x,y,z,sx,sy,sz,color){let m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat(color,.25));m.scale.set(sx,sy,sz);m.position.set(x,y,z);parent.add(m);return m;}
function bar(parent,a,b,width,color){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),dir=q.clone().sub(p);let m=new THREE.Mesh(new THREE.CylinderGeometry(width,width,dir.length(),10),mat(color,.3));m.position.copy(p.add(q).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());parent.add(m);return m;}
export function buildRotorcraftVisual(){let g=new THREE.Group();sphere(g,0,1.55,.15,1.05,1.1,2.0,0x216679);sphere(g,0,1.81,1.15,.93,.78,1.08,0x142d41);sphere(g,0,2.36,-.3,.72,.42,.8,0x8b9ba0);bar(g,[0,1.6,-1.55],[0,2.04,-5.6],.22,0x28586b);box(g,.17,1.35,.65,0,2.55,-5.5,0x397789);box(g,2.0,.11,.66,0,1.93,-4.3,0xd1dde2);for(let x of [-1,1]){bar(g,[x,.22,-1.4],[x,.22,1.5],.075,0x263640);bar(g,[x,.22,1.5],[x,.5,1.85],.075,0x263640);for(let z of [-.9,.95])bar(g,[x,.25,z],[x*.55,1,z],.07,0x7b959c);}let main=new THREE.Group();main.position.set(0,2.92,-.1);g.add(main);cyl(g,.1,.13,.74,0,2.63,-.1,0x738a95);cyl(main,.27,.27,.14,0,0,0,0x414951);for(let a of [0,Math.PI/2]){let m=box(main,.25,.045,9.0,0,.03,0,0x384653);m.rotation.y=a;}let tail=new THREE.Group();tail.position.set(.32,2.25,-5.53);g.add(tail);box(tail,.06,.12,1.3,0,0,0,0xe2e9e7);box(tail,.06,1.3,.12,0,0,0,0xe2e9e7);const base=new THREE.Group();const bounds=new THREE.Box3().setFromObject(g);g.position.y-=bounds.min.y;base.add(g);return {rig:base,rotors:[main,tail],support:buildSupport(base,[main,tail])};}

// Build local conservative support once. Original body/skid bounding-box corners
// enclose every static triangle. Spinning main and tail meshes use swept bounds
// around their own pivots, so even the reduced-motion phase is covered.
function buildSupport(rig, rotors) {
  rig.updateMatrixWorld(true);
  const samples=[], p=new THREE.Vector3();
  const corners=(lo,hi,emit)=>{
    for(const x of [lo.x,hi.x]) for(const y of [lo.y,hi.y]) for(const z of [lo.z,hi.z]) emit(p.set(x,y,z));
  };
  const ancestorRotor=m=>{for(let n=m;n&&n!==rig;n=n.parent)if(rotors.includes(n))return n;return null;};
  const swept=rotors.map((rotor,i)=>({rotor,axis:i===0?'y':'x',
    pivot:rotor.getWorldPosition(new THREE.Vector3()),rad:0,min:Infinity,max:-Infinity}));
  rig.traverse(m=>{
    if(!m.isMesh)return;
    m.geometry.computeBoundingBox();
    const bounds=m.geometry.boundingBox;
    const rotor=ancestorRotor(m);
    corners(bounds.min,bounds.max,v=>{
      v.applyMatrix4(m.matrixWorld);
      if(!rotor){samples.push(v.x,v.y,v.z);return;}
      const d=swept.find(s=>s.rotor===rotor);
      const x=v.x-d.pivot.x,y=v.y-d.pivot.y,z=v.z-d.pivot.z;
      const axial=d.axis==='y'?y:x;
      d.min=Math.min(d.min,axial);d.max=Math.max(d.max,axial);
      d.rad=Math.max(d.rad,d.axis==='y'?Math.hypot(x,z):Math.hypot(y,z));
    });
  });
  for(const d of swept){
    const lo=d.axis==='y'?new THREE.Vector3(-d.rad,d.min,-d.rad):new THREE.Vector3(d.min,-d.rad,-d.rad);
    const hi=d.axis==='y'?new THREE.Vector3(d.rad,d.max,d.rad):new THREE.Vector3(d.max,d.rad,d.rad);
    lo.add(d.pivot);hi.add(d.pivot);
    corners(lo,hi,v=>samples.push(v.x,v.y,v.z));
  }
  return new Float64Array(samples);
}

// R_y(yaw)*R_x(-pitch)*R_z(-roll); yaw leaves height invariant.
// These are geometric bounds, not contact forces or a flight-model correction.
export function lowerSupportM(samples,pitch,roll){
  const sx=Math.sin(-pitch),cx=Math.cos(-pitch),sz=Math.sin(-roll),cz=Math.cos(-roll);
  let min=Infinity;
  for(let i=0;i<samples.length;i+=3) {
    min=Math.min(min,cx*(sz*samples[i]+cz*samples[i+1])-sx*samples[i+2]);
  }
  return min;
}
export function fitRotorcraftVisual(samples,altitude,pitch,roll,grounded){
  const clearance=f=>altitude+lowerSupportM(samples,pitch*f,roll*f);
  if(grounded)return {fraction:0,clearanceM:clearance(0),pitch:0,roll:0};
  const full=clearance(1);
  if(full>=-1e-9)return {fraction:1,clearanceM:full,pitch,roll};
  // Maintain a checked feasible lower bracket even if the support envelope is
  // not monotonic. Fixed iteration bound; no pose raising or physics mutation.
  let lo=0,hi=1;
  for(let i=0;i<14;i++){
    const mid=(lo+hi)*.5;
    if(clearance(mid)>=0)lo=mid;else hi=mid;
  }
  return {fraction:lo,clearanceM:clearance(lo),pitch:pitch*lo,roll:roll*lo};
}
export function applyRotorcraftVisualPose(visual,state,reducedMotion=false){
  const fitted=fitRotorcraftVisual(visual.support,state.y,state.pitch,state.roll,state.grounded);
  visual.rig.position.set(state.x,state.y,state.z);
  visual.rig.rotation.set(-fitted.pitch,state.yaw,-fitted.roll,'YXZ');
  visual.rotors[0].rotation.y=reducedMotion?0:state.phase;
  visual.rotors[1].rotation.x=reducedMotion?0:state.phase*3;
  return fitted;
}
