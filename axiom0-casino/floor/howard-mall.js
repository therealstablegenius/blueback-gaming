/** THE HOWARD MALL — the building. Rules, words and lessons are in howard-mall-core.js; the one-employee rule in howard-shift.js. */
import { place } from './bb-campaign.js';
import { THREE, walker, board, fit, boxes, LOW, STILL } from './walk-kit.js';
import * as M from './howard-mall-core.js';
import { HowardShift, inView } from './howard-shift.js';
import { Crowd } from './kc-people.js';
import { buildHoward, animateHuman } from './truth-ave-humans.js';

const $ = (id) => document.getElementById(id), visit = new M.Visit(), g = { on: false, level: 0, turnedAt: Date.now(), page: 14, near: null, dark: 0, lastDir: -1, frozen: new Map(), t: 0 };
const W = walker($('view'), { far: 190, onUse: () => use(), onTap: () => { if (g.on && !W.held) use(); } }), { scene, eye } = W; eye.z = 2.5;
const FOG = new THREE.Color(0xd9cfc0), NIGHT = new THREE.Color(0x07060c); scene.fog = new THREE.Fog(FOG, 26, 120); scene.background = scene.fog.color;
const hemi = new THREE.HemisphereLight(0xfff3df, 0x6d6257, 1.5), sun = new THREE.DirectionalLight(0xfff0d6, 0.9); sun.position.set(3, 20, 6); scene.add(hemi, sun); const shopLight = new THREE.PointLight(0xffdfae, 26, 17, 1.6); shopLight.position.y = 3.3; scene.add(shopLight);
const std = (color, roughness = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });

/* ---------------- the building: one level, drawn once, reused for all four ---------------- */
const len = M.LENGTH, mid = -len / 2;
{
  // Original seeded terrazzo: angular stone fragments, fine grout at ~0.8 m spacing.
  // One mipmapped albedo atlas, no new network asset and no per-pixel procedural loop.
  const size = LOW ? 512 : 1024, k = board(size, size), c = k.g, half = size / 2;
  let seed = 0xc0ffee; const rand = () => { seed = (Math.imul(seed,1664525)+1013904223) >>> 0; return seed / 4294967296; };
  c.fillStyle = '#a59b89'; c.fillRect(0,0,size,size);
  for(let row=0;row<2;row++) for(let col=0;col<2;col++) {
    c.save(); c.translate(col*half,row*half); c.beginPath(); c.rect(1,1,half-2,half-2); c.clip();
    c.fillStyle = ['#c8c3b8','#d0c9bc','#c5c0b4','#cbc6ba'][row*2+col]; c.fillRect(0,0,half,half);
    const shades=['#a7a29a','#e1ddd1','#8f8b80','#b9afa0','#d5cbb8','#7d766c'];
    for(let n=0;n<1600;n++) { const x=rand()*half,y=rand()*half,r=(.35+rand()*1.8)*size/512, ang=rand()*Math.PI;
      c.fillStyle=shades[Math.floor(rand()*shades.length)]; c.beginPath();
      for(let i=0;i<5;i++){const t=ang+i*1.2566, rr=r*(.65+rand()*.55);const X=x+Math.cos(t)*rr,Y=y+Math.sin(t)*rr;i?c.lineTo(X,Y):c.moveTo(X,Y);} c.closePath();c.fill();
    }
    c.restore();
  }
  k.t.wrapS=k.t.wrapT=THREE.RepeatWrapping; k.t.repeat.set(10,(len+10)/1.6);
  // Baked diffuse-illumination approximation: the continuous cove lights illuminate
  // the central concourse more than the recessed edge below each mezzanine.
  // The lateral occlusion gradient uses eight cross-section strips (16 triangles),
  // rather than a densely tessellated floor or another shader/texture pass.
  const floorGeo = new THREE.PlaneGeometry(16,len+10,LOW?1:8,1);
  if(!LOW) {
  const p = floorGeo.attributes.position, shades = new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++) {
    const x=Math.abs(p.getX(i));
    const edge=THREE.MathUtils.smoothstep(x,4.7,8);
    const v=1-.23*edge;
    shades.set([v,v,v],i*3);
  }
  floorGeo.setAttribute('color',new THREE.BufferAttribute(shades,3));
  }
  const floor = new THREE.Mesh(floorGeo,std(0xffffff,0.48,{map:k.t,vertexColors:!LOW})); floor.rotation.x=-Math.PI/2; floor.position.z=mid; scene.add(floor);
  // Inlaid stone and brass expansion strips, flush with the concourse; no collision changes.
  const edge=std(0x494b48,.67), inlay=std(0xaa8c55,.42,{metalness:.25});
  for(const side of [-1,1]) for(const [x,w,mat] of [[7.1,.42,edge],[6.86,.035,inlay],[7.34,.035,inlay]]) {
    const q=new THREE.Mesh(new THREE.PlaneGeometry(w,len+10),mat);q.rotation.x=-Math.PI/2;q.position.set(side*x,.004,mid);scene.add(q);
  }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(9, len), std(0x4d3f36, 0.7)); f.rotation.x = -Math.PI / 2; f.position.set(s * 12.5, 0.002, mid); scene.add(f); const c2 = new THREE.Mesh(new THREE.PlaneGeometry(9, len), std(0x8d8274)); c2.rotation.x = Math.PI / 2; c2.position.set(s * 12.5, 3.7, mid); scene.add(c2); }
}
const fine = item => Object.assign(item,{fine:true});
const wall = std(0xd7d0c1, .88), brass = std(0xb99352, 0.42, { metalness: 0.3 }), dark = std(0x403934, 0.65), lampM = new THREE.MeshBasicMaterial({ color: 0xfff2d4 }), A = [], B = [], C = [], L = [], G = [], S1 = [], P = [], stoneBase=[], plaster=[], fascia=[], fixture=[];
for (let i = 0; i < M.PER_SIDE; i++) for (const s of [-1, 1]) {
  const z = -(i * M.PITCH + M.PITCH / 2), x = s * 8.15; A.push([x, 1.5, z - 3.05, 0.3, 3, 1.9], [x, 1.5, z + 3.05, 0.3, 3, 1.9], [x, 3.55, z, 0.3, 1.1, 8], [s * 12.5, 1.85, z - 4, 9, 3.7, 0.16], [s * 17, 1.85, z, 0.16, 3.7, 8]);
  B.push([x - s * 0.05, 1.5, z - 2.06, 0.42, 3, 0.09], [x - s * 0.05, 1.5, z + 2.06, 0.42, 3, 0.09], [x - s * 0.05, 3.02, z, 0.42, 0.09, 4.2], [s * M.COUNTER, 1.1, z, 0.85, 0.06, 3.3]); C.push([s * M.COUNTER, 0.54, z, 0.7, 1.08, 3.1]); L.push([s * 11, 3.66, z, 0.5, 0.05, 3.4]);
  // Original fictional counter terminal: seated base, stem, narrow housing and
  // clerk-facing matte display, inside the old block envelope. Same two
  // existing instanced material batches at all tiers; no payment/UI logic.
  const registerX = s * (M.COUNTER + .05), registerZ = z + 1;
  C.push([registerX, 1.148, registerZ, .31, .04, .36],
         [registerX, 1.219, registerZ, .10, .106, .15],
         [s * (M.COUNTER + .06), 1.345, registerZ, .12, .15, .27]);
  fixture.push([s * (M.COUNTER + .1235), 1.345, registerZ, .011, .12, .218]);
  for (const e of [-1, 1]) for (let r = 0; r < 3; r++) { S1.push([s * 11, 0.55 + r * 0.7, z + e * 3.7, 3.6, 0.05, 0.42]); for (let q = 0; q < 6; q++) { const h = 0.16 + ((i * 7 + q * 5 + r * 3) % 6) * 0.05; P.push([s * (9.5 + q * 0.6), 0.575 + r * 0.7 + h / 2, z + e * 3.7, 0.3 + (q % 3) * 0.06, h, 0.26, 0xffffff]); } }
  // The original shelf back is load-bearing in the visual model, not optional
  // trim: keep it at every quality/distance and seat it on the shop floor (y=.002).
  // Its upper edge and horizontal envelope stay unchanged. Only the decorative
  // cabinet and shelf edge profiles are near/high detail. No collision or stock
  // order changes; each product rests on its original shelf top.
  for(const e of [-1,1]) {
    C.push([s*11,1.291,z+e*3.93,3.68,2.578,.09]);
    if(!LOW) {
      C.push(fine([s*11,.23,z+e*3.70,3.68,.46,.46]));
      for(let r=0;r<3;r++) B.push(fine([s*11,.545+r*.7,z+e*3.45,3.62,.045,.035]));
    }
  }
  // Recessed shadow reveal and a narrow metal border outside the existing
  // 4.6 x .86 sign face; the sign's words and view-dependent swaps are untouched.
  if(!LOW) for(const e of [-1,1]) B.push(fine([s*7.925,3.5,z+e*2.34,.09,.94,.045]),
                                 fine([s*7.925,3.5+e*.45,z,.09,.045,4.7]));
  // Real-scale jambs, raised stone plinths, counter toe-kicks and an upper cornice.
  for (const end of [-1,1]) {
    stoneBase.push([s*7.975,.18,z+end*3.05,.10,.36,1.88]);
    plaster.push([s*7.94,1.7,z+end*3.9,.14,3.4,.17],[s*7.94,6.05,z+end*3.9,.14,3.4,.17]);
  }
  fascia.push([s*7.91,3.98,z,.15,.16,8],[s*7.91,7.73,z,.15,.18,8],[s*(M.COUNTER-.34),.13,z,.06,.22,3.12]);
  // Recessed lamp housings overhead, with the existing story-driven luminaire color.
  fixture.push([s*11,3.73,z,.66,.10,3.6]);
  if(i%2===0 && s===1) fixture.push([0,8.96,z,5.8,.13,.62],[0,9.06,z-8,16.9,.22,.22]);
  G.push([x, 6.1, z, 0.3, 3.4, 8], [x - s * 1.1, 4.25, z, 2.4, 0.3, 8]); if (i % 2 === 0) { B.push([s * 5.8, 4.98, z, 0.05, 0.05, 16]); for (let q = -3; q < 4; q++) B.push([s * 5.8, 4.7, z + q * 2, 0.04, 0.6, 0.04]); L.push([0, 8.9, z, 5.5, 0.06, 0.4]); }
}
// Partition static instances by longitudinal cells. Original instance order is retained
// in the stock index, so all 400 store palettes and elevator transitions are unchanged.
const cells=[], boxGeo=new THREE.BoxGeometry(1,1,1);
function cellBoxes(list,mat) {
  const bins=new Map(), index=[];
  list.forEach((item,i)=>{const key=Math.floor(item[2]/32);if(!bins.has(key))bins.set(key,[]);bins.get(key).push([item,i]);});
  for(const [key,entries] of bins){
    // Sub-pixel metal profiles are a near-only detail tier. Keep the same
    // draw batches by storing optional instances last, not in new meshes.
    // The full bounding sphere stays conservative when a cell drops details.
    if(!LOW) entries.sort((a,b)=>Number(!!a[0].fine)-Number(!!b[0].fine));
    const mesh=boxes(entries.map(e=>e[0]),mat,boxGeo); mesh.frustumCulled=true;mesh.computeBoundingSphere();
    if(!LOW) {
      const base=entries.filter(e=>!e[0].fine).length;
      if(base<entries.length)mesh.userData.mallDetail={base,full:entries.length,min:key*32,max:(key+1)*32};
    }
    scene.add(mesh);cells.push(mesh);entries.forEach((e,j)=>index[e[1]]=[mesh,j]);
  }
  return {setColorAt(i,color){const [m,j]=index[i];m.setColorAt(j,color);}, flush(){for(const m of new Set(index.map(e=>e[0]))) m.instanceColor.needsUpdate=true;}};
}
cellBoxes(A,wall);cellBoxes(B,brass);cellBoxes(C,dark);cellBoxes(G,std(0xc8c1b2,.83));cellBoxes(S1,std(0x7c6852,.66));
cellBoxes(L,lampM);const stock=cellBoxes(P,std(0xffffff,.7));
cellBoxes(stoneBase,std(0x605e57,.66));cellBoxes(plaster,std(0xe5e0d6,.78));cellBoxes(fascia,std(0x8c7d64,.68));cellBoxes(fixture,std(0xb7b6af,.75));
function cullCells() {
  // Linear fog is opaque at fog.far and background is the same color. Keep full sphere
  // radius and a margin; camera movement and supernatural fog changes cannot expose a gap.
  const co=Math.cos(eye.pitch), si=Math.sin(eye.pitch);
  for(const m of cells){const b=m.boundingSphere;
    const depth=((b.center.x-eye.x)*eye.dx+(b.center.z-eye.z)*eye.dz)*co+(b.center.y-eye.y)*si;
    m.visible=depth<=scene.fog.far+b.radius+4;
    if(!LOW) { const d=m.userData.mallDetail;
      if(d)m.count=Math.max(d.min-eye.z,eye.z-d.max,0)<24?d.full:d.base; }
  }
}
for (const z of [5, -len - 5]) { const w = new THREE.Mesh(new THREE.BoxGeometry(17, 10, 0.3), wall); w.position.set(0, 5, z + Math.sign(z + 100) * 0.15); scene.add(w); }
const roof = new THREE.Mesh(new THREE.PlaneGeometry(17, len + 10), std(0xcac5ba, 0.9, { emissive: 0x4a4032 })); roof.rotation.x = Math.PI / 2; roof.position.set(0, 9.2, mid); scene.add(roof);
const doorway = new THREE.Group(); { const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3), new THREE.MeshBasicMaterial({ color: 0xf4fbff, fog: false })); glow.position.y = 1.5; doorway.add(glow, boxes([[0, 1.5, 0.03, 0.08, 3, 0.08], [-2.2, 1.5, 0.03, 0.1, 3, 0.1], [2.2, 1.5, 0.03, 0.1, 3, 0.1], [0, 3, 0.03, 4.5, 0.12, 0.1]], brass)); doorway.position.z = 4.97; doorway.rotation.y = Math.PI; scene.add(doorway); }
for (const z of [2.4, -len - 2.4]) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 2.2), brass); m.position.set(s * 7.96, 1.3, z); scene.add(m); }

place(scene, W.camera, [{ kind: 'tv', x: 0, y: 6.6, z: 4.9, yaw: Math.PI, w: 5.6, reach: 70 }, { kind: 'poster', x: 0, y: 6.6, z: -len - 4.9, w: 5.6, k: 1 }]); // campaign screen and poster on the end walls
/* ---------------- signs: a small pool that follows you ---------------- */
const signs = Array.from({ length: LOW ? 14 : 26 }, () => { const k = board(512, 96), m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.86), new THREE.MeshBasicMaterial({ map: k.t })); scene.add(m); return { ...k, m, text: null }; });
const numbers = Array.from({ length: signs.length }, () => { const k = board(128, 64), m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ map: k.t })); scene.add(m); return { ...k, m, text: null }; });
let units = M.unitsOn(0), signAt = null;
function drawSigns(force) {
  const key = Math.round(eye.z / 4) + '|' + g.level; if (!force && key === signAt) return; signAt = key;
  const near = units.map((u) => ({ u, d: Math.abs(u.z - eye.z) })).sort((a, b) => a.d - b.d).slice(0, signs.length);
  // a sign changes its words only while you aren't looking at it
  const spare = signs.map((_, i) => i).filter((i) => !near.some((q) => q.u.n === signs[i].n)); for (const { u } of near) {
    let i = signs.findIndex((s) => s.n === u.n); const fresh = i < 0; if (fresh) i = spare.shift(); if (i === undefined) break; const s = signs[i], q = numbers[i], word = M.signOf(u.n, visit.stage); if (!fresh && s.text === word) continue; if (!fresh && !force && inView(eye, { x: u.side * 8, z: u.z }, 0.8, 45)) continue;
    const kind = M.kindOf(u.n), hex = '#' + (kind ? kind.color : 0x15121c).toString(16).padStart(6, '0'); s.n = u.n; s.text = word; s.g.fillStyle = word === 'HOWARD' ? '#1c1030' : hex; s.g.fillRect(0, 0, 512, 96); s.g.fillStyle = word === 'HOWARD' ? '#f5b942' : '#fff6e2'; s.g.textAlign = 'center'; s.g.textBaseline = 'middle'; fit(s.g, word, 256, 51, 480, 50); s.t.needsUpdate = true;
    s.m.position.set(u.side * 7.97, 3.5, u.z); s.m.rotation.y = -u.side * Math.PI / 2; q.g.fillStyle = '#17131f'; q.g.fillRect(0, 0, 128, 64); q.g.fillStyle = '#f3eee2'; q.g.textAlign = 'center'; q.g.textBaseline = 'middle'; q.g.font = '700 44px Georgia, serif'; q.g.fillText(u.label, 64, 35); q.t.needsUpdate = true; q.m.position.set(u.side * 7.97, 2.2, u.z + 2.6); q.m.rotation.y = -u.side * Math.PI / 2;
  }
}
const TINT = new THREE.Color(); function restock() { let i = 0; for (let k = 0; k < M.PER_SIDE; k++) for (const s of [-1, 1]) { const u = units[k * 2 + (s > 0 ? 1 : 0)], kind = M.kindOf(u.n); for (let q = 0; q < 36; q++) { TINT.setHex(kind ? kind.color : 0x15121c).offsetHSL(0, 0, kind ? ((q * 7) % 5 - 1) * 0.06 : 0); stock.setColorAt(i++, TINT); } } stock.flush(); }

/* ---------------- Howard, and the people who live here ---------------- */
const howard = buildHoward(); { const h = howard.userData.howard; h.halo.visible = h.aura.visible = false; h.glow.intensity = 0; h.suit.emissiveIntensity = 0.05; const k = board(256, 80); k.g.fillStyle = '#f4eedd'; k.g.fillRect(0, 0, 256, 80); k.g.fillStyle = '#17131f'; k.g.textAlign = 'center'; k.g.textBaseline = 'middle'; k.g.font = '700 50px Georgia, serif'; k.g.fillText('HOWARD', 128, 43); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.063), new THREE.MeshBasicMaterial({ map: k.t })); tag.position.set(0.12, 0.22, 0.235); howard.userData.rig.chestJ.add(tag); howard.visible = false; scene.add(howard); }
let shift = null; const floorPlan = () => { shift = new HowardShift(units.map((u) => ({ x: u.side * (M.COUNTER + 0.95), z: u.z })), { reach: 10, far: 13 }); }; floorPlan();
const N = LOW ? 46 : 130, crowd = new Crowd(scene, N), crowdFar = LOW ? null : new Crowd(scene, N, {cheap:true}), folk = Array.from({ length: N }, (_, i) => ({ s: (i * 2654435761 + 9) >>> 0, x: ((i * 37) % 100 / 100 - 0.5) * 11, z0: -((i * 61.8) % len), pace: 0.8 + (i * 13 % 10) / 18, dir: i % 2 ? 1 : -1, z: 0, yaw: 0, walked: 0 })); let clothes = null, uniform = null; const slots = new Int16Array(N), farSlots = LOW ? null : new Int16Array(N), lod = LOW ? null : new Uint8Array(N);
if(crowdFar){crowd.mesh.name='MALL_CROWD_NEAR';crowdFar.mesh.name='MALL_CROWD_FAR';}
function dressAll() { uniform = visit.stage >= 8 ? { top: 0x4b1d78, leg: 0xc79a2e } : null; folk.forEach((f, i) => { crowd.dress(i,f,uniform);slots[i]=i; }); crowd.dressed(N); if(crowdFar){farSlots.fill(-1); crowdFar.mesh.count=0;} clothes = !!uniform; } folk.forEach((f) => { f.z = f.z0; f.yaw = f.dir > 0 ? 0 : Math.PI; }); dressAll();
// Original 64px radial opacity atlas, one instanced plane per drawn shopper.
// Soft grounding only: this represents local occlusion under the body, not
// skeletal foot locking, directional cast shadows or a real shadow solver.
// Preserve the existing coarse/explicit-low scene: no extra mesh, texture,
// shading variant, instance buffers or geometry on those devices.
const contact = LOW ? null : (() => {
  const c=document.createElement('canvas'); c.width=c.height=64;
  const ink=c.getContext('2d'), gradient=ink.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(255,255,255,.74)');
  gradient.addColorStop(.38,'rgba(255,255,255,.46)');
  gradient.addColorStop(.72,'rgba(255,255,255,.12)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ink.fillStyle=gradient; ink.fillRect(0,0,64,64);
  const geo=new THREE.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({color:0x28231e,map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.72});
  const mesh=new THREE.InstancedMesh(geo,mat,N);mesh.name='MALL_SHOPPER_CONTACT';mesh.frustumCulled=false;
  mesh.count=0;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);
  return mesh;
})();
const contactDummy=LOW?null:new THREE.Object3D();
function moveFolk(dt) {
  if (visit.stage >= 8 && !clothes) dressAll(); const still = visit.stage >= 6;
  // Keep the entire population and all story decisions ticking. Compact only the draw
  // list when a body is behind the eye or fully fogged, retaining each seed's clothing
  // and gait. The 3m margin is larger than the body and camera bob.
  let drawn=0, nearN=0, farN=0, redress=false, redressFar=false;const co=Math.cos(eye.pitch),si=Math.sin(eye.pitch);
  // The walker uses 68° vertical FOV, widened to 80° in portrait. Skip only
  // bodies fully outside the perspective side planes. A 3m sphere is larger
  // than the full animated body and its contact patch, including camera bob.
  // Compute against this frame's eye and current viewport, even during resize.
  const tanV=LOW?0:Math.tan(THREE.MathUtils.degToRad((innerWidth<innerHeight?80:68)/2));
  const tanH=LOW?0:tanV*innerWidth/innerHeight, marginH=LOW?0:3*Math.hypot(1,tanH), marginV=LOW?0:3*Math.hypot(1,tanV);
  folk.forEach((f, i) => { const seen = inView(eye, f, 0.9, 80); let stride = 1;
    if (still) { stride = 0; if (!seen) { f.yaw = Math.atan2(eye.x - f.x, eye.z - f.z); const d = Math.hypot(eye.x - f.x, eye.z - f.z); if (d > 6 && d < 45 && visit.stage < 9) f.z += Math.sign(eye.z - f.z) * dt * 0.7; } }
    else { const v = f.pace * dt; f.z += f.dir * v; f.walked += v; f.yaw = f.dir > 0 ? 0 : Math.PI; if (f.z > 1 || f.z < -len) { f.dir *= -1; } }
    const dx = f.x - eye.x, dz = f.z - eye.z, d = Math.hypot(dx, dz), push = d < 1.7 ? (1.7 - d) : 0;
    const x=f.x + (d > 0.01 ? dx / d * push : push), z=f.z + (d > 0.01 ? dz / d * push : 0);
    const along=(x-eye.x)*eye.dx+(z-eye.z)*eye.dz, rise=.9-eye.y;
    const depth=along*co+rise*si;
    if(depth < -3 || depth > scene.fog.far+3) return;
    if(LOW) {
      // Original single-batch submission and exact body; keep the same simulation.
      if(slots[nearN]!==i){crowd.dress(nearN,f,uniform);slots[nearN]=i;redress=true;}
      crowd.place(nearN++,f,x,0,z,f.yaw,f.walked,stride);
      return;
    }
    const right=-(x-eye.x)*eye.dz+(z-eye.z)*eye.dx, up=rise*co-along*si;
    if(Math.abs(right)>depth*tanH+marginH || Math.abs(up)>depth*tanV+marginV) return;
    // Same original close body. Far crowd retains proportions, pivot positions,
    // palette and gait but uses fewer radial vertices. Hysteresis prevents
    // a shopper oscillating across the distance boundary on consecutive frames.
    const cutoff=32;
    const useFar=d>(lod[i]?cutoff-2:cutoff+2);
    lod[i]=Number(useFar);
    if(useFar){
      if(farSlots[farN]!==i){crowdFar.dress(farN,f,uniform);farSlots[farN]=i;redressFar=true;}
      crowdFar.place(farN++,f,x,0,z,f.yaw,f.walked,stride);
    }else{
      if(slots[nearN]!==i){crowd.dress(nearN,f,uniform);slots[nearN]=i;redress=true;}
      crowd.place(nearN++,f,x,0,z,f.yaw,f.walked,stride);
    }
    // The floor footprint is subpixel for distant shoppers. Taper its
    // radius to zero across an 8m LOD range instead of blending every body.
    const footprint=Math.hypot(x-eye.x,z-eye.z);
    if(footprint<28) {
      const scale=1-THREE.MathUtils.smoothstep(footprint,20,28);
      contactDummy.position.set(x,.009,z);contactDummy.rotation.y=f.yaw;
      contactDummy.scale.set(.78*f.tall*scale,1,.96*f.tall*scale);
      contactDummy.updateMatrix();contact.setMatrixAt(drawn++,contactDummy.matrix);
    }
  });
  if(redress) crowd.dressed(nearN); else crowd.mesh.count=nearN; crowd.placed();
  if(crowdFar) {
    if(redressFar) crowdFar.dressed(farN); else crowdFar.mesh.count=farN; crowdFar.placed();
    crowdFar.mesh.visible=farN>0;
    contact.count=drawn;contact.instanceMatrix.needsUpdate=true;
  }
}

/* ---------------- sound: one slow tune that comes apart ---------------- */
let au = null; function sound(on) { if (on && !au) { const c = new AudioContext(), out = c.createGain(); out.gain.value = 0.11; out.connect(c.destination); au = { c, out, i: 0, next: c.currentTime + 0.1 }; } if (au) au.c[on ? 'resume' : 'suspend'](); $('sound').setAttribute('aria-pressed', on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; }
const TUNE = [0, 7, 12, 16, 14, 12, 7, 4, 5, 9, 12, 17, 16, 14, 12, 7]; function tone(f, at, long, vol, type = 'sine') { const o = au.c.createOscillator(), a = au.c.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(vol, at + 0.03); a.gain.exponentialRampToValueAtTime(0.001, at + long); o.connect(a).connect(au.out); o.start(at); o.stop(at + long + 0.05); }
function music() { if (!au || au.c.state !== 'running') return; const s = visit.stage, beat = 0.46 + s * 0.035; while (au.next < au.c.currentTime + 0.3) { const n = s >= 4 ? TUNE[(TUNE.length * 999 - au.i) % 16] : TUNE[au.i % 16], bend = s * s * 0.004 * Math.sin(au.i * 1.7); if (!(s >= 7 && au.i % 3)) { tone(262 * 2 ** ((n - s * 0.4) / 12 + bend), au.next, 1.4, 0.35, 'triangle'); if (au.i % 4 === 0) tone(65.4 * 2 ** ((n - s * 0.4) / 12), au.next, 2.6, 0.4); } au.i++; au.next += beat; } }

/* ---------------- talking, receipts, elevator ---------------- */
let sayT = 0; const say = (t, s = 4.5) => { $('say').textContent = t; sayT = s; }, open = (id) => { W.held = true; $(id).hidden = false; document.exitPointerLock?.(); $(id).querySelector('button')?.focus({ preventScroll: true }); }, shut = () => { for (const id of ['talk', 'panel']) $(id).hidden = true; W.held = false; W.keys.clear(); W.lock(); };
const btn = (t, f, c = '') => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.addEventListener('click', f); return b; };
const slip = (r, open9) => { const d = document.createElement('div'); d.className = 'slip'; d.innerHTML = '<div><b>THE HOWARD MALL</b><span></span></div><div><span>CLERK</span><span>HOWARD</span></div><div><span>TOTAL</span><span></span></div><h2></h2><span class="l"></span>'; const s = d.querySelectorAll('span'); s[0].textContent = 'UNIT ' + r.unit; s[4].textContent = r.total; d.querySelector('h2').textContent = r.title; d.querySelector('.l').textContent = r.lesson; return d; };
const kept = [];
function use() {
  if (!g.on || W.held || !g.near) return; const n = g.near;
  if (n.kind === 'lift') return lift(); if (n.kind === 'door') { location.assign('/causeway'); return; } if (n.kind === 'folk') return say('\u201c' + M.residentLine(n.f.s, visit.stage) + '\u201d', 5);
  if (n.kind === 'last') { $('line').textContent = 'There is a bell on the counter, and a name tag with nothing on it.'; $('slip').replaceChildren(); $('acts').replaceChildren(btn('Put on the tag', () => finish('stay')), btn('Leave it on the counter', () => finish('leave'), 'go')); return open('talk'); }
  const t = visit.talk(n.unit.n); if (!t) return; $('line').textContent = '\u201c' + t.line + '\u201d'; $('slip').replaceChildren(); const acts = $('acts');
  if (t.receipt) { kept.push(t.receipt); acts.replaceChildren(btn('Take the receipt', () => { $('line').textContent = '\u201c' + t.second + '\u201d'; $('slip').replaceChildren(slip(t.receipt)); acts.replaceChildren(btn('Keep walking', () => { shut(); turn(t.turn); }, 'go')); acts.firstChild.focus(); }, 'go')); } else acts.replaceChildren(btn('Keep walking', shut, 'go')); open('talk');
}
function turn(text) { g.turnedAt = Date.now(); say(text, 7); if (visit.stage === 1) doorway.scale.setScalar(0.5); if (visit.stage === 7) doorway.visible = false; if (visit.empty) g.page = 60; signAt = null; status(); }
function finish(c) { const e = visit.finish(c); if (!e) return; $('talk').hidden = true; $('panel-t').textContent = e.title; const p = document.createElement('p'); p.textContent = e.text; const l = document.createElement('p'); l.id = 'line'; l.textContent = e.last; const again = btn('Go in again', () => location.reload()), out = document.createElement('a'); out.className = 'b go'; out.href = '/causeway'; out.textContent = 'To the causeway'; const r = document.createElement('div'); r.className = 'row'; r.append(out, again); $('panel-b').replaceChildren(p, l, r); $('panel-x').hidden = true; open('panel'); }
function lift() { $('panel-t').textContent = 'Elevator'; const r = document.createElement('div'); r.className = 'row'; for (let i = 0; i < M.LEVELS; i++) r.append(btn(`Level ${i + 1} · units ${String(i * 100).padStart(3, '0')}–${i * 100 + 99}`, () => { g.level = i; units = M.unitsOn(i); floorPlan(); restock(); eye.x = 0; eye.z = eye.z < -200 ? -len - 1 : 1; signs.forEach((s) => { s.n = -1; }); signAt = null; shut(); say(`Level ${i + 1}. It looks the same.`); status(); }, i === g.level ? 'go' : '')); const p = document.createElement('p'); p.textContent = visit.empty ? 'The operator\u2019s stool is empty.' : 'The operator is Howard. He doesn\u2019t ask which floor.'; $('panel-b').replaceChildren(p, r); $('panel-x').hidden = false; open('panel'); }
function receipts() { $('panel-t').textContent = `Receipts: ${kept.length} of 9`; const p = document.createElement('p'); p.textContent = !kept.length ? 'None yet. Walk into a store and talk to the clerk.' : visit.empty ? 'Nine receipts, $0.41 each. Nobody has added them up.' : 'Every one is for the same amount.'; $('panel-b').replaceChildren(p, ...kept.map((r) => slip(r))); $('panel-x').hidden = false; open('panel'); }
function status() { $('where').textContent = `Level ${g.level + 1} · units ${g.level * 100}–${g.level * 100 + 99}`; $('count').textContent = visit.empty ? 'Nine receipts. Add them up.' : `Receipts ${visit.stage} of 9`; }
$('enter').addEventListener('click', () => { $('intro').hidden = true; $('hud').hidden = $('tools').hidden = false; g.on = true; W.lock(); status(); sound(true); say('You came in for something.', 5); });
$('panel-x').addEventListener('click', shut); $('slips').addEventListener('click', receipts); $('lift').addEventListener('click', lift); $('use').addEventListener('click', use); $('sound').addEventListener('click', () => sound(!(au && au.c.state === 'running')));
addEventListener('keydown', (e) => { if (e.code === 'Escape' && $('panel-x').hidden === false) shut(); });

/* ---------------- every frame ---------------- */
restock(); drawSigns(true);
W.run((dt, t, mx, mz) => {
  if (g.on && !W.held) { const p = M.step(eye.x, eye.z, eye.x + mx, eye.z + mz); eye.x = p.x; eye.z = p.z; visit.time += dt; if (g.wasZ !== undefined && Math.sign(eye.dz) !== Math.sign(g.lastDir) && Math.abs(eye.dz) > 0.6) { visit.turned++; g.lastDir = Math.sign(eye.dz); } g.wasZ = eye.z; }
  const inside = M.storeAt(eye.x, eye.z, g.level), abreast = M.storeAt(Math.sign(eye.x || 1) * 9, Math.min(-0.1, eye.z), g.level); if (abreast !== null && g.on) visit.passed.add(abreast);
  const h = shift.update(dt, eye, visit.empty || !!visit.over), u = h.at >= 0 ? units[h.at] : null; howard.visible = !!u && h.up > 0.01; if (u) { const S = shift.stations[h.at], face = Math.atan2(-u.side, 0), want = Math.atan2(eye.x - S.x, eye.z - S.z), d = Math.atan2(Math.sin(want - face), Math.cos(want - face)), e = h.up * h.up * (3 - 2 * h.up); howard.position.set(S.x, -1.95 * (1 - e), S.z); howard.rotation.y = face + Math.max(-0.9, Math.min(0.9, d)); animateHuman(howard, STILL ? 0 : dt, 0, visit.stage / 12); }
  moveFolk(dt); drawSigns(); music();
  // the light leaves from the far ends first
  const s = visit.stage, want = s >= 9 ? 0.9 : s >= 7 ? 0.8 : s * 0.045; g.dark += (want - g.dark) * Math.min(1, dt * 0.5); scene.fog.color.copy(FOG).lerp(NIGHT, g.dark); scene.fog.near = 26 - g.dark * 20; scene.fog.far = 120 - g.dark * 82; hemi.intensity = 1.5 - g.dark * 1.25; sun.intensity = 0.9 * (1 - g.dark); lampM.color.setHex(0xfff2d4).multiplyScalar(1 - g.dark * 0.78); roof.material.emissive.setHex(0x4a4032).multiplyScalar(1 - g.dark);
  if(contact)contact.material.opacity=.72*(1-g.dark*.78);
  cullCells();
  const lit = s >= 9 && g.level === 3 ? units[69] : inside !== null ? units[inside % 100] : u; if (lit) { shopLight.position.x = lit.side * 11.5; shopLight.position.z = lit.z; }
  // what is within reach
  g.near = null; if (g.on) { if (inside !== null) { const n = M.unit(inside), d = Math.hypot(eye.x - n.x, eye.z - n.z); if (inside === M.LAST_UNIT && visit.empty) { if (d < 3.4) g.near = { kind: 'last', unit: n }; } else if (u && u.n === inside && h.up > 0.85 && d < 3.6) g.near = { kind: 'clerk', unit: n }; }
    if (!g.near && (eye.z > 0.6 || eye.z < -len - 0.6) && Math.abs(eye.x) > 5) g.near = { kind: 'lift' }; if (!g.near && eye.z > 3.2 && Math.abs(eye.x) < 1.8 && s < 7) g.near = { kind: 'door' };
    if (!g.near && inside === null) { let b = 2; for (const f of folk) { const d = Math.hypot(f.x - eye.x, f.z - eye.z); if (d < b && inView(eye, f, 0.7)) { b = d; g.near = { kind: 'folk', f }; } } } }
  $('hint').textContent = W.held || !g.near ? '' : (LOW ? 'USE: ' : 'E: ') + ({ clerk: 'talk to Howard', last: 'the counter', lift: 'elevator', door: 'leave the mall', folk: 'talk' })[g.near.kind];
  $('clock').textContent = M.clockAt(s, Date.now(), g.turnedAt4 || (s >= 4 ? (g.turnedAt4 = Date.now()) : Date.now()));
  if (g.on && !W.held && (g.page -= dt) < 0) { say(visit.empty ? '\u201cUnit three sixty-nine. The register is open.\u201d' : '\u201c' + M.PAGES[(visit.stage * 2 + Math.floor(t / 40)) % M.PAGES.length] + '\u201d', 6); g.page = 32 + (t * 7) % 16; if (au && au.c.state === 'running') { tone(523, au.c.currentTime, 0.8, 0.5); tone(392, au.c.currentTime + 0.35, 1.2, 0.5); } }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').textContent = '';
});
window.HowardMall = { visit, g, eye, W, shift: () => shift, use, units: () => units, howard, folk, setLevel: (i) => { lift(); $('panel-b').querySelectorAll('button')[i].click(); } };
