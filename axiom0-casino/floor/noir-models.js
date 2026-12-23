/** The RV, inside and out, and the places it goes. Used by Badly Broken and Black Salt. Everything points down −z. */
import { THREE, board, LOW } from './walk-kit.js';
import { person, sit } from './ales-models.js';
const V = THREE.Vector3, std = (color, roughness = 0.75, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more }), basic = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const M = { cream: std(0xcfc4a6, 0.7), brown: std(0x6a4227, 0.7), orange: std(0xa85d25, 0.7), black: std(0x131417, 0.65), rubber: std(0x101012, 0.95), chrome: std(0xa9adb3, 0.3, { metalness: 0.75 }), glass: std(0x18222c, 0.12, { metalness: 0.4 }), wood: std(0x4d3522, 0.85), panel: std(0x5e4630, 0.8), vinyl: std(0x5a3b2a, 0.55), rust: std(0x6e3b22, 0.95), concrete: std(0x7c7a74, 0.95), brick: std(0x5b3a30, 0.95), steel: std(0x5d646b, 0.5, { metalness: 0.5 }), tarp: std(0x35506b, 0.8), bone: std(0xe2d8c0, 0.6) };
const put = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const rod = (g, a, b, r, mat) => { const p = new V(...a), q = new V(...b), m = new THREE.Mesh(cyl(r, r, p.distanceTo(q), 8), mat); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), q.sub(p).normalize()); g.add(m); return m; };
const lampMat = basic(0xfff1cf), tailMat = basic(0xa31410);
export const PEOPLE = { ray: { height: 1.8, build: 'lean', skin: 0x8f6248, top: 0x59634c, jacket: 0x59634c, legs: 0x3a3a34, shoes: 0x2a2420, hair: 0x3a2f28 }, cody: { height: 1.77, build: 'lanky', skin: 0xb98a6c, top: 0x7a2f2f, jacket: 0x34363d, legs: 0x2f3b50, shoes: 0xb9b4a8, hair: 0x5a3f28 }, lena: { height: 1.7, build: 'strong', skin: 0x7a4e36, top: 0x24282c, jacket: 0x3e4a3a, legs: 0x2b2d30, shoes: 0x2c2620, hair: 0x140f0c }, derrick: { height: 1.84, build: 'sturdy', skin: 0x7a5038, top: 0x4a3a2c, jacket: 0x5b4630, legs: 0x35435a, shoes: 0x3a2a1e, hair: 0x1a130f }, marco: { height: 1.76, build: 'sturdy', skin: 0xa8765a, top: 0xd8d4c8, jacket: 0x17181c, legs: 0x17181c, shoes: 0x0e0e10, hair: 0x120e0c }, celeste: { height: 1.68, build: 'lean', skin: 0x4a2e22, top: 0x5a1f2a, jacket: 0x1c1a20, legs: 0x1c1a20, shoes: 0x2a211b, hair: 0xb8b2a8 }, other: { height: 1.78, build: 'lean', skin: 0x9a8878, top: 0x3a3a3c, jacket: 0x3a3a3c, legs: 0x2a2a2c, shoes: 0x1a1a1c, hair: 0x2a2622 } };
export const who = (id, over = {}) => person('toby', { ...PEOPLE[id], ...over });

export function rv({ lit = true } = {}) {
  const g = new THREE.Group(), s = new THREE.Shape(); [[4.0, 0.65], [4.05, 1.5], [3.7, 2.9], [3.3, 3.15], [-3.9, 3.15], [-4.05, 2.9], [-4.0, 0.65]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const e = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); e.translate(0, 0, -1.1); e.rotateY(Math.PI / 2); g.add(new THREE.Mesh(e, M.cream));
  for (const [y, h, m] of [[1.52, 0.2, M.brown], [1.3, 0.12, M.orange], [1.14, 0.06, M.brown]]) for (const x of [-1.19, 1.19]) put(g, box(0.02, h, 7.7), m, x, y, 0); put(g, box(2.1, 1.02, 0.05), M.glass, 0, 2.3, -3.98, -0.24); put(g, box(0.06, 1.0, 0.08), M.cream, 0, 2.3, -4.0, -0.24);
  for (const x of [-1.2, 1.2]) for (const [z, w] of [[-2.9, 1.0], [-0.8, 1.1], [1.2, 1.1], [3.0, 0.7]]) { put(g, box(0.02, 0.62, w), M.glass, x, 2.3, z); put(g, box(0.03, 0.05, w + 0.1), M.chrome, x, 1.96, z); } put(g, box(0.03, 1.9, 0.75), M.cream, 1.2, 1.7, -1.75); put(g, box(0.05, 0.05, 0.14), M.chrome, 1.22, 1.6, -2.02);
  put(g, box(2.3, 0.22, 0.22), M.chrome, 0, 0.66, -4.14); put(g, box(2.3, 0.2, 0.18), M.chrome, 0, 0.66, 4.12); for (let i = 0; i < 5; i++) put(g, box(1.2, 0.03, 0.03), M.black, 0, 1.0 + i * 0.07, -4.13); put(g, box(1.1, 0.26, 1.0), M.cream, 0, 3.36, 0.6); rod(g, [-0.7, 3.2, 2.4], [-0.7, 3.75, 2.4], 0.05, M.steel); put(g, cyl(0.05, 0.05, 0.6), M.steel, 0.9, 0.5, 4.05, Math.PI / 2);
  for (const x of [-0.6, 0.6]) rod(g, [x, 0.9, 4.13], [x, 3.2, 4.13], 0.02, M.chrome); for (let i = 0; i < 6; i++) rod(g, [-0.6, 1.1 + i * 0.36, 4.13], [0.6, 1.1 + i * 0.36, 4.13], 0.015, M.chrome);
  const w = [[-0.98, -2.7], [0.98, -2.7], [-0.98, 2.1], [0.98, 2.1]].map(([x, z]) => { const q = new THREE.Group(); q.position.set(x, 0.42, z); put(q, new THREE.TorusGeometry(0.31, 0.12, 10, 22), M.rubber, 0, 0, 0, 0, Math.PI / 2); put(q, cyl(0.24, 0.24, 0.16), M.chrome, 0, 0, 0, 0, 0, Math.PI / 2); put(q, box(0.18, 0.4, 0.04), M.black); g.add(q); return q; });
  for (const x of [-0.85, 0.85]) { put(g, cyl(0.13, 0.14, 0.08), lampMat, x, 1.12, -4.12, Math.PI / 2); put(g, box(0.2, 0.3, 0.04), tailMat, x, 1.25, 4.1); } const l = new THREE.SpotLight(0xffe2b0, lit ? 230 : 0, 85, 0.55, 0.7, 1.35); l.position.set(0, 1.3, -4.1); l.target.position.set(0, -0.5, -28); g.add(l, l.target); g.userData = { lamp: l, roll: (d) => { for (const q of w) q.rotation.x -= d / 0.42; } }; return g;
}
// Original period motorhome exterior. Geometry and surface maps are authored here, not
// derived from a manufacturer's mesh. Retain the story's body envelope and wheelbase; adjust visual track for the wheel wells.
let rvFinish;
function exteriorFinish() {
  if (rvFinish) return rvFinish;
  const n = 256, make = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  let map=null,rough=null;
  if(!LOW){
    const c = make(), r = make(), a = c.getContext('2d'), b = r.getContext('2d');
    let seed = 0x28477ab9;
    const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
    const p = a.createImageData(n,n), q = b.createImageData(n,n);
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      // Tileable enamel with lightly corrugated aluminum ribs, oxidation and vertical grime.
      const rib = (1 + Math.cos(y * Math.PI/16))*0.5;
      const stain = Math.pow(0.5+0.5*Math.sin(x*2*Math.PI/64+0.5*Math.sin(y*2*Math.PI/256)), 7);
      const v = Math.round(239 + rib*9 - stain*23 - random()*12);
      const i=4*(x+y*n), rough=Math.round(118+52*stain+random()*16);
      p.data.set([v, Math.max(0,v-4), Math.max(0,v-12),255],i); q.data.set([rough,rough,rough,255],i);
    }
    a.putImageData(p,0,0); b.putImageData(q,0,0);
    const tex = (canvas, color) => { const t = new THREE.CanvasTexture(canvas); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace; t.repeat.set(0.5,0.5); t.anisotropy=4; return t; };
    map=tex(c,true);rough=tex(r,false);
  }
  const paint=std(0xe4d9bb,LOW?0.72:1,{map,roughnessMap:rough,metalness:0});
  const trim=std(0x6e6250,0.56,{metalness:0.45}), gasket=std(0x262827,0.94);
  const glass=std(0x27343a,0.24,{metalness:0});
  const aluminum=std(0x929a9e,0.43,{metalness:0.65});
  const tail=std(0x810d12,0.31,{emissive:0x3a0404,emissiveIntensity:0.65});
  const amber=std(0xb96716,0.38,{emissive:0x713006,emissiveIntensity:0.32});
  const clear=std(0xe2d9b7,0.28,{emissive:0x9c835b,emissiveIntensity:0.4});
  const radiator=std(0x202324,0.76), mud=std(0x25201b,0.95);
  const plate=board(256,128), ctx=plate.g;
  ctx.fillStyle='#c6bda2';ctx.fillRect(0,0,256,128);ctx.strokeStyle='#615744';ctx.lineWidth=4;ctx.strokeRect(5,5,246,118);
  ctx.fillStyle='#272b2a';ctx.textAlign='center';ctx.font='600 17px sans-serif';ctx.fillText('RIVER COUNTY',128,28);ctx.font='700 48px monospace';ctx.fillText('RS 047',128,86);
  ctx.font='14px sans-serif';ctx.fillText('FICTIONAL',128,110);plate.t.needsUpdate=true;
  rvFinish={paint,trim,gasket,glass,aluminum,tail,amber,clear,radiator,mud,plate:std(0xffffff,0.66,{map:plate.t})};
  return rvFinish;
}
// Combine static local-space trim, frames, rods and hubs by identical material.
// Keep the indexed vertices and their normals/UVs; every wheel remains a separate
// spinning group and all buffers are stage-owned. No instance shader for one vehicle.
function batchRVParts(g) {
  const bins=new Map();
  for(const m of [...g.children]) {
    if(!m.isMesh||Array.isArray(m.material)||!m.geometry.attributes.normal||!m.geometry.attributes.uv)continue;
    const list=bins.get(m.material)||[];list.push(m);bins.set(m.material,list);
  }
  for(const [material,list] of bins){
    if(list.length<2)continue;
    const pos=[],normal=[],uv=[],indices=[];
    for(const m of list){
      m.updateMatrix();
      const geometry=m.geometry.clone().applyMatrix4(m.matrix), offset=pos.length/3;
      const {position:p,normal:n,uv:t}=geometry.attributes;
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i));uv.push(t.getX(i),t.getY(i));
      }
      const index=geometry.index;
      for(let i=0;i<(index?.count??p.count);i++)indices.push(offset+(index?index.getX(i):i));
      geometry.dispose();g.remove(m);m.geometry.dispose();
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeBoundingSphere();
    g.add(new THREE.Mesh(geometry,material));
  }
}
// Partition original scenery transforms into conservative frustum-cullable cells.
// No new random draws. Geometry/material remain shared with story-kit and are
// disposed (or retained) exactly as before by its stage cleanup.
export function noirCells(mesh, size=48, corridor=false) {
  const bins=new Map(), m=new THREE.Matrix4(), group=new THREE.Group();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);const z=Math.floor(m.elements[14]/size),x=corridor?0:Math.floor(m.elements[12]/size);
    const k=x+':'+z, list=bins.get(k)||[];list.push(m.clone());bins.set(k,list);
  }
  for(const [key,list] of bins){
    const p=new THREE.InstancedMesh(mesh.geometry,mesh.material,list.length);list.forEach((m,i)=>p.setMatrixAt(i,m));p.computeBoundingSphere();p.userData.noirCell=key;group.add(p);
  }
  mesh.dispose();return group;
}
// FogExp2 transmittance at 3.5/density is below 0.0005%. Use the full cell
// sphere radius, plus a 16m cushion for the chase camera, so no visible pop.
export function noirFogCull(group,z,density) {
  const range=density>0?3.5/density+16:Infinity;
  for(const p of group.children)p.visible=Math.abs(p.boundingSphere.center.z-z)<=range+p.boundingSphere.radius;
}
export function chaseRV({ lit = true } = {}) {
  const g = new THREE.Group(), f=exteriorFinish(), s = new THREE.Shape();
  // Coach outline with true wheel-well cutouts along the bottom rather than wheels buried in the body.
  [[4.0,0.65],[4.05,1.5],[3.7,2.9],[3.3,3.15],[-3.9,3.15],[-4.05,2.9],[-4.0,0.65],[-2.57,0.65],[-2.53,0.76],[-2.40,0.91],[-2.25,0.96],[-1.95,0.96],[-1.80,0.91],[-1.67,0.76],[-1.63,0.65],[2.23,0.65],[2.27,0.76],[2.40,0.91],[2.55,0.96],[2.85,0.96],[3.0,0.91],[3.13,0.76],[3.17,0.65]].forEach(([x,y],i)=>(i?s.lineTo(x,y):s.moveTo(x,y)));
  s.closePath();
  const e = new THREE.ExtrudeGeometry(s,{depth:2.2,bevelEnabled:true,bevelSize:0.055,bevelThickness:0.075,bevelSegments:LOW?1:2});
  e.translate(0,0,-1.1);e.rotateY(Math.PI/2);g.add(new THREE.Mesh(e,[f.paint,M.cream]));
  // Coach skin, wheel-well liners, raised period stripe panels, window seals and mullions.
  put(g,box(1.65,0.25,7.35),f.mud,0,0.56,0);
  for (const x of [-1,1]) {
    const skin=x*1.18;
    for(const [y,h,m] of [[1.52,0.20,M.brown],[1.30,0.12,M.orange],[1.14,0.06,M.brown],[2.98,0.035,f.trim]])put(g,box(0.025,h,7.7),m,skin,y,0);
    for(const [z,w] of [[-2.9,1.0],[-0.8,1.1],[1.2,1.1],[3.0,0.7]]) {
      put(g,box(0.040,0.70,w+0.10),f.gasket,skin,2.30,z);
      put(g,box(0.045,0.62,w),f.aluminum,x*1.20,2.30,z);
      put(g,box(0.049,0.54,w-0.075),f.glass,x*1.22,2.30,z);
      put(g,box(0.058,0.53,0.027),f.gasket,x*1.25,2.30,z);
      put(g,box(0.065,0.025,w+0.07),f.aluminum,x*1.23,1.96,z);
    }
    for (const z of [-2.7,2.1]) {
      // A rounded upper arch trim follows the wheel well and preserves tire clearance.
      const arc=new THREE.Shape();arc.absarc(0,0,0.54,0,Math.PI,false);arc.absarc(0,0,0.47,Math.PI,0,true);arc.closePath();
      const mesh=put(g,new THREE.ShapeGeometry(arc,20),f.trim,x*1.182,0.48,z,0,x*Math.PI/2);mesh.material.side=THREE.DoubleSide;
    }
    // Service access, louvred ventilation and marker lamps.
    put(g,box(0.035,0.43,0.95),f.gasket,skin,0.91,0.15);
    put(g,box(0.042,0.36,0.87),M.cream,x*1.20,0.91,0.15);
    put(g,box(0.055,0.04,0.13),f.aluminum,x*1.23,1.00,0.45);
    put(g,box(0.035,0.43,0.66),f.gasket,skin,1.89,2.05);
    for(let i=0;i<6;i++)put(g,box(0.052,0.024,0.58),f.aluminum,x*1.212,1.74+i*0.057,2.05);
    for(const z of [-3.52,3.56]){
      put(g,box(0.045,0.14,0.23),f.gasket,skin,2.81,z);
      put(g,box(0.062,0.099,0.17),z<0?f.amber:f.tail,x*1.225,2.81,z);
    }
    rod(g,[skin,2.07,-3.55],[x*1.43,2.33,-3.64],0.018,f.aluminum);
    put(g,box(0.13,0.29,0.22),f.gasket,x*1.43,2.4,-3.62);
    put(g,box(0.105,0.245,0.02),f.aluminum,x*1.43,2.4,-3.49);
  }
  // Side door is geometry with a continuous gasket and a separate handle.
  put(g,box(0.037,1.91,0.78),f.gasket,1.19,1.70,-1.75);
  put(g,box(0.046,1.84,0.70),M.cream,1.218,1.70,-1.75);
  for(const [y,h,m] of [[1.52,0.20,M.brown],[1.30,0.12,M.orange],[1.14,0.06,M.brown]])put(g,box(0.026,h,0.69),m,1.247,y,-1.75);
  put(g,box(0.054,0.08,0.19),f.gasket,1.25,1.6,-2.02);put(g,box(0.066,0.033,0.11),f.aluminum,1.28,1.6,-2.02);
  for(const y of [1.12,2.30])put(g,box(0.06,0.12,0.08),f.aluminum,1.25,y,-1.43);
  // Front with split windshield, rubber edge, wipers, front fascia and lamps.
  // Follow the actual sloped nose (z = -4.05 + (y - 1.5)*0.25).
  // Position gasket, dark glass and wiper arms against the body, not floating above it.
  const screenTilt=Math.atan(0.25), screenZ=y=>-4.05+(y-1.5)*0.25;
  put(g,box(2.18,1.07,0.06),f.gasket,0,2.30,screenZ(2.30)-0.067,screenTilt);
  put(g,box(2.06,0.97,0.032),f.glass,0,2.30,screenZ(2.30)-0.099,screenTilt);
  put(g,box(0.045,1.03,0.042),f.gasket,0,2.30,screenZ(2.30)-0.105,screenTilt);
  const wp=(x,y)=>[x,y,screenZ(y)-0.142];
  for(const x of [-0.53,0.53]) { rod(g,wp(x,1.89),wp(x+0.27,2.12),0.014,f.gasket);rod(g,wp(x+0.12,2.00),wp(x+0.39,2.24),0.012,f.gasket); }
  put(g,box(1.38,0.43,0.05),f.gasket,0,1.13,-4.15);
  for(let i=0;i<6;i++)put(g,box(1.29,0.025,0.04),f.aluminum,0,0.97+i*0.065,-4.19);
  put(g,box(2.31,0.22,0.22),f.aluminum,0,0.66,-4.14);
  put(g,box(2.31,0.20,0.18),f.aluminum,0,0.66,4.12);
  for(const x of [-0.86,0.86]) {
    put(g,box(0.30,0.35,0.06),f.gasket,x,1.14,-4.13);
    put(g,box(0.22,0.20,0.07),f.clear,x,1.18,-4.17);
    put(g,box(0.22,0.07,0.08),f.amber,x,1.01,-4.17);
    put(g,box(0.29,0.39,0.045),f.gasket,x,1.25,4.11);
    put(g,box(0.21,0.22,0.060),f.tail,x,1.31,4.14);
    put(g,box(0.21,0.07,0.060),f.amber,x,1.14,4.14);
  }
  // Rear window, registration plate, ladder structure and roof unit.
  put(g,box(1.55,0.72,0.045),f.gasket,0,2.32,4.08);
  put(g,box(1.46,0.64,0.05),f.glass,0,2.32,4.11);
  put(g,box(0.035,0.64,0.06),f.aluminum,0,2.32,4.14);
  put(g,box(0.34,0.17,0.035),f.gasket,0,0.91,4.13);
  put(g,new THREE.PlaneGeometry(0.30,0.15),f.plate,0,0.91,4.156);
  put(g,box(1.1,0.26,1.0),M.cream,0,3.36,0.6);
  for(let i=0;i<5;i++)put(g,box(0.80,0.024,0.035),f.radiator,0,3.30+i*0.035,1.105);
  rod(g,[-0.7,3.2,2.4],[-0.7,3.75,2.4],0.045,f.aluminum);
  put(g,cyl(0.05,0.05,0.6),f.aluminum,0.9,0.5,4.05,Math.PI/2);
  for(const x of [-0.67,0.67]){
    rod(g,[x,0.94,4.17],[x,3.2,4.17],0.023,f.aluminum);
    for(const y of [1.00,2.92])rod(g,[x,y,4.03],[x,y,4.17],0.024,f.aluminum);
  }
  for(let i=0;i<6;i++)rod(g,[-0.67,1.1+i*0.36,4.17],[0.67,1.1+i*0.36,4.17],0.019,f.aluminum);
  batchRVParts(g);
  // Each road wheel spins on the same X axle as before. The outer hubs sit beyond the skin.
  const w=[[-1.045,-2.7],[1.045,-2.7],[-1.045,2.1],[1.045,2.1]].map(([x,z])=>{
    const q=new THREE.Group(),side=Math.sign(x);q.position.set(x,0.42,z);
    put(q,cyl(0.42,0.42,0.27,LOW?16:28),M.rubber,0,0,0,0,0,Math.PI/2);
    if(!LOW)put(q,new THREE.TorusGeometry(0.35,0.064,8,28),M.rubber,side*0.11,0,0,0,Math.PI/2);
    put(q,cyl(0.237,0.237,0.032,LOW?12:24),f.aluminum,side*0.145,0,0,0,0,Math.PI/2);
    put(q,cyl(0.17,0.17,0.036,LOW?12:20),f.radiator,side*0.165,0,0,0,0,Math.PI/2);
    put(q,cyl(0.10,0.10,0.04,LOW?12:20),f.aluminum,side*0.186,0,0,0,0,Math.PI/2);
    if(!LOW)for(let i=0;i<6;i++){const a=i*Math.PI/3;put(q,cyl(0.020,0.020,0.025,8),f.aluminum,side*0.18,Math.cos(a)*0.137,Math.sin(a)*0.137,0,0,Math.PI/2);}
    batchRVParts(q);g.add(q);return q;
  });
  const l=new THREE.SpotLight(0xffe2b0,lit?230:0,85,0.55,0.7,1.35);
  l.position.set(0,1.3,-4.1);l.target.position.set(0,-0.5,-28);g.add(l,l.target);
  g.userData={lamp:l,roll:(d)=>{for(const q of w)q.rotation.x-=d/0.42;}};
  return g;
}
/** Inside: driver on the left at (−0.55, 2.0, −2.35), looking out the front. The mirror is a second camera. */
export const SEAT = Object.freeze({ x: -0.55, y: 2.02, z: -2.3 });
export function cab({ lab = false } = {}) {
  const g = new THREE.Group(), u = {}; put(g, box(2.4, 0.06, 8), std(0x4a3a2a, 0.95), 0, 0.87, 0); put(g, box(2.4, 0.06, 7.6), std(0x9a8f78, 0.95), 0, 2.98, 0.2); for (const x of [-1.2, 1.2]) { put(g, box(0.05, 0.98, 8), M.panel, x, 1.38, 0); put(g, box(0.05, 0.3, 8), M.panel, x, 2.82, 0); for (const z of [-1.9, 0.2, 2.2, 3.9]) put(g, box(0.06, 1.1, z === 3.9 ? 0.2 : 0.5), M.panel, x, 2.3, z); for (const [z, w] of [[-0.85, 1.6], [1.2, 1.5], [3.05, 1.3]]) put(g, box(0.02, 0.86, w), std(0x7a5f48, 0.95, { emissive: 0x2c1f14 }), x * 0.985, 2.28, z); put(g, box(0.06, 0.95, 0.1), M.cream, x, 2.25, -3.72, -0.24); }
  put(g, box(2.4, 2.1, 0.06), M.panel, 0, 1.9, 4); put(g, box(2.4, 0.16, 0.12), M.cream, 0, 2.86, -3.62); u.rear = put(g, box(0.7, 0.45, 0.03), basic(0x1c2230), 0, 2.25, 3.96);
  put(g, box(2.3, 0.34, 0.62), M.black, 0, 1.45, -3.55, 0.12); put(g, box(2.3, 0.06, 0.5), std(0x3a2d22, 0.7), 0, 1.65, -3.6); put(g, box(0.55, 0.24, 0.05), M.black, -0.55, 1.6, -3.24, -0.3); u.dials = [-0.68, -0.42].map((x) => { const q = put(g, new THREE.CircleGeometry(0.085, 24), basic(0x2f2a18), x, 1.63, -3.205, -0.3); const n = put(g, box(0.008, 0.07, 0.004), basic(0xff9a3c), x, 1.63, -3.2, -0.3); n.geometry.translate(0, 0.03, 0); return { q, n }; });
  u.wheel = new THREE.Group(); u.wheel.position.set(-0.55, 1.62, -2.98); u.wheel.rotation.x = -0.95; put(u.wheel, new THREE.TorusGeometry(0.23, 0.017, 10, 34), M.black); put(u.wheel, box(0.44, 0.03, 0.02), M.black); put(u.wheel, box(0.03, 0.22, 0.02), M.black, 0, -0.1); put(u.wheel, cyl(0.06, 0.06, 0.03), M.brown, 0, 0, 0, Math.PI / 2); g.add(u.wheel); rod(g, [-0.55, 1.6, -3.0], [-0.55, 1.35, -3.4], 0.03, M.black);
  u.hands = [-1, 1].map((s) => { const h = new THREE.Group(), skin = std(0x8f6248, 0.6), sl = std(0x59634c, 0.85); put(h, ball(0.052), skin, 0, 0, 0).scale.set(0.8, 1.15, 0.9); for (let i = 0; i < 4; i++) put(h, new THREE.CapsuleGeometry(0.0135, 0.05, 3, 6), skin, (i - 1.5) * 0.024, 0.03, -0.035, 1.1); rod(h, [0, -0.03, 0.02], [s * 0.05, -0.2, 0.34], 0.042, sl); h.position.set(-0.55 + s * 0.215, 1.71, -2.93); g.add(h); return h; });
  u.radio = put(g, box(0.36, 0.11, 0.04), basic(0x3a2c10), 0.02, 1.55, -3.23, -0.3); u.glove = put(g, box(0.42, 0.17, 0.03), std(0x2a211a, 0.8), 0.62, 1.47, -3.23, -0.12); for (const x of [-0.55, 0.55]) { put(g, box(0.56, 0.16, 0.56), M.vinyl, x, 1.3, -2.15); put(g, box(0.56, 0.78, 0.15), M.vinyl, x, 1.72, -1.84, 0.14); put(g, box(0.3, 0.2, 0.12), M.vinyl, x, 2.2, -1.77, 0.14); put(g, box(0.3, 0.3, 0.3), M.black, x, 1.05, -2.1); }
  u.belt = new THREE.Group(); put(u.belt, box(0.045, 0.72, 0.008), std(0x1c1c20, 0.7), 0.55, 1.7, -2.0, 0.1, 0, 0.62); put(u.belt, box(0.5, 0.045, 0.008), std(0x1c1c20, 0.7), 0.55, 1.42, -1.98); g.add(u.belt); u.belt.visible = false; u.salt = put(g, new THREE.TorusGeometry(0.17, 0.018, 6, 28), std(0x1a1a1e, 1), 0.55, 1.39, -2.16, Math.PI / 2); u.salt.visible = false; u.card = put(g, box(0.12, 0.004, 0.076), std(0xd9e2ea, 0.5), 0.08, 1.35, -2.9, 0, 0.3, 0); u.card.visible = false; put(g, box(0.2, 0.36, 0.5), M.black, 0.02, 1.15, -2.7);
  const dome = new THREE.PointLight(0xffc27a, 2.2, 7, 1.4); dome.position.set(0, 2.7, -1.6); const dash = new THREE.PointLight(0xffa24a, 0.9, 2.4, 1.6); dash.position.set(-0.4, 1.95, -3.0); g.add(dome, dash); u.dome = dome; u.dash = dash;
  if (lab) { put(g, box(0.62, 0.05, 4.2), M.steel, -0.86, 1.72, 1.4); put(g, box(0.6, 0.8, 4.2), M.wood, -0.86, 1.3, 1.4); put(g, box(0.62, 0.05, 2.6), M.steel, 0.86, 1.72, 2.0); put(g, box(0.6, 0.8, 2.6), M.wood, 0.86, 1.3, 2.0); for (let i = 0; i < 5; i++) { put(g, cyl(0.15, 0.17, 0.3 + (i % 3) * 0.08), i % 2 ? M.tarp : M.steel, -0.86, 1.92 + (i % 3) * 0.04, -0.2 + i * 0.75); put(g, cyl(0.03, 0.03, 0.12), M.chrome, -0.86, 2.18 + (i % 3) * 0.08, -0.2 + i * 0.75); } rod(g, [-0.86, 2.28, -0.2], [-0.86, 2.36, 2.8], 0.02, M.rust); for (let i = 0; i < 3; i++) put(g, box(0.42, 0.3, 0.5), [M.tarp, M.black, M.brown][i], 0.86, 1.9, 1.1 + i * 0.75); u.gauges = [0, 1, 2].map((i) => { const f = put(g, new THREE.CircleGeometry(0.13, 28), basic(0xe8dfc4), -0.5, 2.2 - 0.0, 0.3 + i * 0.62, 0, Math.PI / 2, 0); put(g, new THREE.TorusGeometry(0.135, 0.016, 8, 28), M.chrome, -0.5, 2.2, 0.3 + i * 0.62, 0, Math.PI / 2, 0); const n = new THREE.Mesh(box(0.006, 0.1, 0.012), basic(0xa31410)); n.geometry.translate(0, 0.045, 0); n.position.set(-0.49, 2.2, 0.3 + i * 0.62); g.add(n); rod(g, [-0.5, 2.07, 0.3 + i * 0.62], [-0.78, 1.95, 0.3 + i * 0.62], 0.015, M.rust); void f; return n; }); const l = new THREE.PointLight(0xe9f0d8, 9, 8, 1.4); l.position.set(0.1, 2.75, 1.3); g.add(l); put(g, box(0.08, 0.04, 1.6), basic(0xeef4dc), 0.1, 2.92, 1.3); u.work = l; }
  // the mirror: what is behind you, and what is only in the glass (layer 1)
  const rt = new THREE.WebGLRenderTarget(320, 100), c = new THREE.PerspectiveCamera(24, 3.2, 0.1, 160); c.position.set(-0.1, 2.52, -3.35); c.rotation.y = Math.PI - 0.0; c.rotation.x = 0.06; c.layers.enable(1); g.add(c); const glass = put(g, new THREE.PlaneGeometry(0.42, 0.13), basic(0xffffff, { map: rt.texture }), -0.08, 2.58, -3.3, 0, -0.18, 0); glass.scale.x = -1; glass.material.side = THREE.DoubleSide; put(g, box(0.45, 0.16, 0.02), M.black, -0.08, 2.58, -3.315, 0, -0.18, 0); u.mirror = { rt, c, glass }; let n = 0; u.reflect = (r, scene) => { if (n++ % 2) return; glass.visible = false; r.setRenderTarget(rt); r.render(scene, c); r.setRenderTarget(null); glass.visible = true; }; g.userData = u; return g;
}
/** A shape on the curtains, on whichever side it is standing. Fades in and out; sides are front, left, back, right. */
export function shadows(room) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const k = c.getContext('2d'), s = k.createRadialGradient(128, 96, 10, 128, 120, 92); s.addColorStop(0, '#050304'); s.addColorStop(0.62, '#050304ee'); s.addColorStop(1, '#05030400'); k.fillStyle = s; k.beginPath(); k.ellipse(128, 70, 34, 46, 0, 0, 7); k.fill(); k.beginPath(); k.moveTo(40, 200); k.bezierCurveTo(46, 122, 92, 116, 128, 114); k.bezierCurveTo(164, 116, 210, 122, 216, 200); k.fill(); for (const x of [38, 214]) for (let i = 0; i < 5; i++) { k.beginPath(); k.ellipse(x + (i - 2) * 9, 96 - Math.abs(i - 2) * 4, 4, 22, (i - 2) * 0.12, 0, 7); k.fill(); }
  const t = new THREE.CanvasTexture(c), mk = (x, y, z, ry, w) => { const m = put(room, new THREE.PlaneGeometry(w, w * 0.78), basic(0xffffff, { map: t, transparent: true, opacity: 0, depthWrite: false }), x, y, z, 0, ry, 0); return m; }, p = [mk(0.1, 2.25, -3.56, 0, 1.2), mk(-1.12, 2.26, -0.85, Math.PI / 2, 1.05), mk(0, 2.3, 3.94, Math.PI, 0.7), mk(1.12, 2.26, -0.85, -Math.PI / 2, 1.05)];
  return (at, dt, time) => p.forEach((m, i) => { m.material.opacity += ((i === at ? 0.94 : 0) - m.material.opacity) * Math.min(1, dt * 2.2); const g = 1 + Math.sin(time * 1.1 + i) * 0.03; m.scale.set(g, g, 1); });
}
/** Sitting: the walking animation resets joints, so this is put back after it. */
export const poseSeat = (h) => { const r = h.userData.rig; for (const L of r.legs) { L.hip.rotation.x = -1.35; L.knee.rotation.x = 1.45; } for (const A of r.arms) { A.sh.rotation.x = -0.42; A.elbow.rotation.x = -0.55; } return h; };
/** Somebody in the passenger seat. onlyGlass: seen in the mirror and nowhere else. */
export function passenger(id, { onlyGlass = false, over = {} } = {}) { const h = sit(who(id, over), 0.45); h.position.set(0.55, 0.52, -2.1); h.rotation.y = Math.PI; if (onlyGlass) h.traverse((o) => o.layers.set(1)); return h; }

export function warehouse(w = 14, h = 8, d = 26, seedy = 0) { const g = new THREE.Group(); put(g, box(w, h, d), seedy % 2 ? M.brick : M.concrete, 0, h / 2, 0); put(g, box(w + 0.3, 0.3, d + 0.3), M.black, 0, h, 0); for (let i = 0; i < Math.floor(d / 6); i++) for (const s of [-1, 1]) { put(g, box(0.1, 3.2, 3.4), i % 3 === 1 ? M.rust : M.steel, s * (w / 2 + 0.03), 1.6, -d / 2 + 4 + i * 6); put(g, box(0.1, 1, 2), (i * 7 + seedy) % 5 === 0 ? basic(0xb98a3a) : M.glass, s * (w / 2 + 0.03), 5.6, -d / 2 + 4 + i * 6); } return g; }
export function streetLamp() { const g = new THREE.Group(); rod(g, [0, 0, 0], [0, 6, 0], 0.07, M.black); rod(g, [0, 6, 0], [1.4, 6.3, 0], 0.05, M.black); put(g, box(0.5, 0.1, 0.24), basic(0xffd596), 1.5, 6.24, 0); return g; }
export function house(lit) { const g = new THREE.Group(), w = std(0x8a8579, 0.95); put(g, box(8, 3.2, 6), w, 0, 1.6, 0); const s = new THREE.Shape([[-3.6, 0], [3.6, 0], [0, 2.6]].map((p) => new THREE.Vector2(...p))), r = new THREE.ExtrudeGeometry(s, { depth: 8.6, bevelEnabled: false }); r.translate(0, 0, -4.3); r.rotateY(Math.PI / 2); put(g, r, M.black, 0, 3.2, 0); g.userData.window = put(g, box(1.2, 1.2, 0.05), basic(lit ? 0xffc65e : 0x0c0e12), -2, 1.8, 3.03); put(g, box(1.2, 1.2, 0.05), basic(0x0c0e12), 2, 1.8, 3.03); put(g, box(1, 2.1, 0.05), M.wood, 0, 1.05, 3.03); return g; }
export function sign(lines, { w = 6, h = 3, bg = '#d9d2bd', fg = '#1c2a35', post = 1.8 } = {}) { const g = new THREE.Group(), k = board(768, Math.round(768 * h / w)), c = k.g; c.fillStyle = bg; c.fillRect(0, 0, 768, k.c.height); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const H = k.c.height / (lines.length + 0.4); lines.forEach((t, i) => { let q = Math.round(H * 0.72); do c.font = `700 ${q}px Georgia, serif`; while (c.measureText(t).width > 710 && --q > 14); c.fillText(t, 384, H * (i + 0.7)); }); k.t.needsUpdate = true; put(g, new THREE.PlaneGeometry(w, h), basic(0xd0d0d0, { map: k.t }), 0, post + h / 2, 0.06); put(g, box(w + 0.2, h + 0.2, 0.08), M.black, 0, post + h / 2, 0); for (const s of [-1, 1]) put(g, box(0.18, post + 0.4, 0.18), M.wood, s * w * 0.38, post / 2, -0.1); return g; }
export function cruiser() { const g = new THREE.Group(); put(g, box(1.8, 0.55, 4.6), M.black, 0, 0.7, 0); put(g, box(1.82, 0.4, 1.8), std(0xd8d8d6, 0.5), 0, 0.75, 0.1); put(g, box(1.5, 0.5, 2.1), M.glass, 0, 1.2, 0.2); for (const x of [-0.85, 0.85]) for (const z of [-1.45, 1.45]) put(g, cyl(0.33, 0.33, 0.2), M.rubber, x, 0.33, z, 0, 0, Math.PI / 2); for (const x of [-0.6, 0.6]) put(g, cyl(0.1, 0.1, 0.06), lampMat, x, 0.72, -2.32, Math.PI / 2); const r = put(g, box(0.5, 0.13, 0.25), basic(0xd01818), -0.35, 1.53, 0.2), b = put(g, box(0.5, 0.13, 0.25), basic(0x1838d0), 0.35, 1.53, 0.2), l = new THREE.PointLight(0xff3030, 26, 26, 1.5); l.position.y = 2; g.add(l); g.userData.lights = (t) => { const k = 0.5 + 0.5 * Math.sin(t * 2.4); r.material.color.setRGB(0.2 + k * 0.7, 0.05, 0.05); b.material.color.setRGB(0.05, 0.1, 1 - k * 0.8); l.color.setRGB(k, 0.1, 1 - k); }; return g; } // a slow swell, never a strobe
/** The mark drawn at the crossroads: this game's own, not anybody's real one. */
export function mark(size = 6, color = '#0c0c0e') { const k = board(512, 512), c = k.g; c.clearRect(0, 0, 512, 512); c.strokeStyle = color; c.lineCap = 'round'; const l = (w, f) => { c.lineWidth = w; c.beginPath(); f(); c.stroke(); }; l(9, () => c.arc(256, 256, 190, 0, 7)); l(5, () => c.arc(256, 256, 168, 0, 7)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; l(7, () => { c.moveTo(256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); c.lineTo(256 + Math.cos(a + 2.7) * 84, 256 + Math.sin(a + 2.7) * 84); }); l(5, () => c.arc(256 + Math.cos(a) * 216, 256 + Math.sin(a) * 216, 14, 0, 7)); } l(8, () => { c.moveTo(226, 210); c.lineTo(286, 302); c.moveTo(286, 210); c.lineTo(226, 302); }); k.t.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), basic(0xffffff, { map: k.t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; }
export function houseboat() { const g = new THREE.Group(); put(g, box(5, 0.7, 10), M.wood, 0, 0.1, 0); put(g, box(3.8, 2.5, 6.4), std(0x4a4438, 0.95), 0, 1.7, 0.6); put(g, box(4.5, 0.14, 7.4), M.rust, 0, 3.0, 0.6); put(g, box(0.9, 1.9, 0.06), M.black, 0, 1.4, -2.62); put(g, box(0.8, 0.7, 0.05), basic(0x3a0a0a), -1.25, 1.9, -2.62); const b = put(g, ball(0.08), basic(0xff2a1a), 0.75, 2.6, -2.9), l = new THREE.PointLight(0xff2414, 26, 22, 1.4); l.position.copy(b.position); g.add(l); g.userData.bulb = l; return g; }
export function grave(i = 0) { const g = new THREE.Group(), m = [M.concrete, std(0x9a978c, 0.95), std(0x55565a, 0.9)][i % 3]; if (i % 4 === 3) { put(g, box(0.16, 1.3, 0.14), m, 0, 0.65, 0); put(g, box(0.7, 0.15, 0.14), m, 0, 0.95, 0); } else { put(g, box(0.75, 0.9, 0.16), m, 0, 0.4, 0); put(g, cyl(0.375, 0.375, 0.16, 20), m, 0, 0.85, 0, Math.PI / 2); } g.rotation.z = ((i * 37) % 10 - 5) * 0.016; return g; }
export { M as MATS, put, box, cyl, ball, rod, basic, std };
