/**
 * THE LAST EXIT · I-70 UNDEAD — the 3D drive. Rules live in gate70-core.js; this file draws, listens and plays sound.
 * World: x = lateral (road centre bends with `bend(s)`), z = -s, so forward is -z.
 */
import * as THREE from './three.module.js';
import { Gate70, ROUTES, HOUSES, CITY_GPS, legMission, PERIOD, grade } from './gate70-core.js';
import { approximateLegReadout } from './gps-mapper.js';
import { farmPiece } from './gate70-farm.js';
import { ROAD_HALF, ROAD_TILE, GROUND_TILE, roadTextures, groundTexture, ridgeGeometry, pineGeometry, contactTexture, createSky, waterTexture, carProbe, roadCoach } from './gate70-render.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)').matches || params.get('touch') === '1';
const SAVE = 'bb-gate70-v1';
function load() { try { return JSON.parse(localStorage.getItem(SAVE) || '{}'); } catch { return {}; } }
function save(o) { try { localStorage.setItem(SAVE, JSON.stringify(o)); } catch { /* private mode */ } }
let prog = load(); prog.stars = prog.stars || {}; prog.seals = prog.seals || {}; const tries = {}; prog.voice = prog.voice !== false;

/* ---------------- renderer */
const renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.25 : 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 1400);
const hemi = new THREE.HemisphereLight(0xaab8d8, 0x4a505a, 1.5), moon = new THREE.DirectionalLight(0xc5d4f0, 1.1); moon.position.set(-200, 400, 100);
scene.add(hemi, moon);
const skyDome=createSky();scene.add(skyDome.mesh);
const vehicleProbe=carProbe(renderer);
const lampLights=Array.from({length:1},()=>new THREE.PointLight(0xffd7a5,110,24,2));

const head = new THREE.SpotLight(0xfff0cc, 3.5, 160, 0.5, 0.5, 1); scene.add(head, head.target);

const bend = (s, k) => k * (16 * Math.sin(2 * Math.PI * s / PERIOD) + 9 * Math.sin(2 * Math.PI * 3 * s / PERIOD + 1));
const bendD = (s, k) => k * (16 * 2 * Math.PI / PERIOD * Math.cos(2 * Math.PI * s / PERIOD) + 9 * 6 * Math.PI / PERIOD * Math.cos(2 * Math.PI * 3 * s / PERIOD + 1));
const BEND_K = [1, 0.5, 1.2, 0.6, 0.25, 0.7, 0.2, 0.8, 1];
let K = 1, mission = 0, G = null, camS = 0, route = ['eu', 'uk'].includes(params.get('route')) ? params.get('route') : 'us', signs = [], legMode = false, worldMission = null;
const SET = () => ROUTES[route].missions, key = (id) => (route === 'us' ? id : route + id);
const wx = (s, d) => d + bend(s, K), wz = (s) => -s;

/* ---------------- road ribbon (re-laid every frame around the player) */
const SEG = 150, SEG_LEN = 6, HALF = ROAD_HALF;
const roadGeo = new THREE.BufferGeometry(), rp = new Float32Array((SEG + 1) * 2 * 3), ru = new Float32Array((SEG + 1) * 2 * 2), ri = [];
for (let i = 0; i < SEG; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
roadGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3).setUsage(THREE.DynamicDrawUsage));
roadGeo.setAttribute('uv', new THREE.BufferAttribute(ru, 2).setUsage(THREE.DynamicDrawUsage)); roadGeo.setIndex(ri);
const rn = new Float32Array((SEG + 1) * 2 * 3); for (let i = 0; i < (SEG + 1) * 2; i++) rn.set([0, 1, 0], i * 3); roadGeo.setAttribute('normal', new THREE.BufferAttribute(rn, 3));
const rtex=roadTextures(coarse);
const roadMat=new THREE.MeshPhongMaterial({map:rtex.albedo,emissive:0xffffff,emissiveMap:rtex.paint,emissiveIntensity:.12,specular:0x101010,shininess:7});
let roadBase=null, roadBend=null;
const road = new THREE.Mesh(roadGeo, roadMat); road.frustumCulled = false; scene.add(road);
const shoulderGeo=new THREE.BufferGeometry(),spPos=new Float32Array((SEG+1)*4*3),spUV=new Float32Array((SEG+1)*4*2),spNorm=new Float32Array((SEG+1)*4*3),spIdx=[];
for(let i=0;i<=SEG;i++){for(let k=0;k<4;k++)spNorm.set([0,1,0],(i*4+k)*3);if(i<SEG)for(const k of [0,2]){const a=i*4+k;spIdx.push(a,a+1,a+4,a+1,a+5,a+4);}}
shoulderGeo.setAttribute('position',new THREE.BufferAttribute(spPos,3).setUsage(THREE.DynamicDrawUsage));shoulderGeo.setAttribute('uv',new THREE.BufferAttribute(spUV,2).setUsage(THREE.DynamicDrawUsage));shoulderGeo.setAttribute('normal',new THREE.BufferAttribute(spNorm,3));shoulderGeo.setIndex(spIdx);
const shoulderMat=new THREE.MeshLambertMaterial({color:0x5e5d57});
const shoulder=new THREE.Mesh(shoulderGeo,shoulderMat);shoulder.frustumCulled=false;scene.add(shoulder);

const terrainMap=groundTexture(coarse);const shoulderMap=terrainMap.clone();shoulderMap.repeat.set(2,4);shoulderMap.needsUpdate=true;shoulderMat.map=shoulderMap;terrainMap.repeat.set(3000/GROUND_TILE,3000/GROUND_TILE);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshLambertMaterial({ color: 0x1c2a18, map:terrainMap })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; scene.add(ground);
function moveGround(x,z){ground.position.set(x,-.06,z);terrainMap.offset.set((x/GROUND_TILE)%1,(-z/GROUND_TILE)%1);}
function layRoad(s0) {
  const base = Math.floor(s0 / SEG_LEN) * SEG_LEN - 12 * SEG_LEN;
  if(base===roadBase&&K===roadBend)return;roadBase=base;roadBend=K;
  for (let i = 0; i <= SEG; i++) {
    const s = base + i * SEG_LEN, c = bend(s, K), v = s / ROAD_TILE; const o = i * 2;
    rp.set([c - HALF, 0, -s, c + HALF, 0, -s], o * 3); ru.set([0, v, 1, v], o * 2);
    spPos.set([c-HALF-1.05,-.048,-s,c-HALF,-.004,-s,c+HALF,-.004,-s,c+HALF+1.05,-.048,-s],i*12);
    spUV.set([0,v,1,v,0,v,1,v],i*8);
  }
  roadGeo.attributes.position.needsUpdate = true; roadGeo.attributes.uv.needsUpdate = true;shoulderGeo.attributes.position.needsUpdate=true;shoulderGeo.attributes.uv.needsUpdate=true;
}


/* ---------------- terrain: recycled hills on both sides, and rivers that cross under bridges */
const RIVERS = { us: ['MISSOURI', 'MISSISSIPPI', 'WABASH', 'OHIO', 'MONONGAHELA', 'SUSQUEHANNA', 'POTOMAC', 'PATAPSCO', 'BLUE RIVER'], eu: ['THAMES', 'SEINE', 'SENNE', 'AMSTEL', 'SPREE', 'VLTAVA', 'DANUBE', 'DANUBE', 'OLT'], uk: ['THAMES', 'STOUR', 'ADUR', 'TEST', 'AVON', 'FROME', 'CHERWELL', 'RIVER TAME', 'SHERBOURNE'] };
const hillMat = new THREE.MeshLambertMaterial({ color: 0x24301f }), hills = [], hillGeo=ridgeGeometry(coarse?12:18,coarse?4:6);
for (let i = 0; i < 26; i++) { const h = new THREE.Mesh(hillGeo, hillMat); h.userData.i = i; scene.add(h); hills.push(h); }
const waterMat = new THREE.MeshStandardMaterial({ color: 0x173348, map:waterTexture(coarse), envMap:vehicleProbe,envMapIntensity:.55,roughness:.22,metalness:0 }), railMat = new THREE.MeshStandardMaterial({ color: 0x6a707a, roughness: 0.6, metalness:.25 });
const crossings = [0, 1].map(() => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.PlaneGeometry(700, 70), waterMat); w.rotation.x = -Math.PI / 2; w.position.y = -0.03; g.add(w);
  for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, .32, 70), railMat); r.position.set(sx * (HALF + 0.4), 0.83, 0); g.add(r); for (let k = -3; k <= 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 0.28), railMat); p.position.set(sx * (HALF + 0.4), 0.6, k * 11); g.add(p); } }
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex('', 'RIVER'), fog: true })); spr.scale.set(12, 3, 1); spr.position.set(-(HALF + 6), 5, 0); g.add(spr); g.userData.spr = spr; g.userData.name = ''; scene.add(g); return g; });
const RIVER_PERIOD = 1600, RIVER_AT = 700; let riverName = 'RIVER', hillCol = 0x24301f, terrainOn = true;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function terrainTick(s) {
  hills.forEach((h) => { h.visible = terrainOn; }); crossings.forEach((c) => { c.visible = terrainOn; }); if (!terrainOn) return;
  const sp = 80, base = Math.floor((s - 160) / sp) * sp;
  hills.forEach((h, i) => { const hs = base + i * sp / 2 * 1, k = Math.round(hs / (sp / 2)), side = hash(k) < 0.5 ? -1 : 1, off = 70 + hash(k + 7) * 170, ht = 15 + hash(k + 3) * 45, rad = 42 + hash(k + 5) * 65;
    h.position.set(wx(hs, side * Math.max(off,rad+HALF+18)), ht / 2 - 1, wz(hs)); h.scale.set(rad, ht, rad); h.rotation.y = hash(k + 9) * 6; });
  const kk = Math.floor((s - RIVER_AT + 120) / RIVER_PERIOD);
  crossings.forEach((c, n) => { const sc = (kk + n) * RIVER_PERIOD + RIVER_AT; c.position.set(wx(sc, 0), 0, wz(sc)); c.rotation.y = -Math.atan(bendD(sc, K));
    const nm = RIVERS_NAME(kk + n); if (c.userData.name !== nm) { c.userData.name = nm; c.userData.spr.material.map.dispose(); c.userData.spr.material.map = signTex(nm, 'RIVER'); c.userData.spr.material.needsUpdate = true; } });
}
function RIVERS_NAME(k) { const m=worldMission;const L=m&&m.river?[m.river,m.river]:(RIVERS[route]||RIVERS.us);const i=m&&!m.river?(((m.id|0)||1)-1):k; return L[((i % L.length) + L.length) % L.length]; }
function setTerrain(m) { terrainOn = !m.dark || !!m.house; hillMat.color.setHex(m.ground).multiplyScalar(3.1);  }

/* ---------------- scenery (a ring of recycled props either side of the road) */
const PROPS = 90; let propSet = [], propKind = 'tree', propBase=null, propBatches=[];const propTemplates=new Map();const propMatrix=new THREE.Matrix4();
const mats = { trunk: new THREE.MeshLambertMaterial({ color: 0x3a2a1a }), leaf: new THREE.MeshLambertMaterial({ color: 0x3a522d, vertexColors:true }), corn: new THREE.MeshLambertMaterial({ color: 0x8a9a2a }), lamp: new THREE.MeshStandardMaterial({ color: 0x222 , emissive: 0xffc860, emissiveIntensity: 1 }), stone: new THREE.MeshStandardMaterial({ color: 0x57606a }), steel: new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.5 }), cross: new THREE.MeshStandardMaterial({ color: 0xd8d4c8 }) };
function propTemplate(kind) {
  if(propTemplates.has(kind))return propTemplates.get(kind);
  const g = new THREE.Group();
  if (kind.startsWith('farm')) { const pc = new THREE.Group(); farmPiece(pc, +kind.slice(4)); pc.scale.setScalar(kind === 'farm0' || kind === 'farm1' ? 0.55 : 0.9); g.add(pc); }
  else if (kind === 'corn') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.5, 0.7), mats.corn); m.position.y = 3.2; g.add(m); }
  else if (kind === 'lamp') { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7,8), mats.steel); p.position.y = 3.5; const arm=new THREE.Mesh(new THREE.BoxGeometry(1.65,.11,.11),mats.steel);arm.position.set(.77,6.94,0);const l = new THREE.Mesh(new THREE.BoxGeometry(.78, .16, 0.44), mats.lamp); l.position.set(1.55, 6.86, 0); g.add(p,arm,l); }
  else if (kind === 'cross') { const a = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), mats.cross), b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.25), mats.cross); a.position.y = 1.1; b.position.y = 1.7; g.add(a, b); }
  else if (kind === 'wall') { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 8, 10), mats.stone); m.position.y = 4; g.add(m); }
  else if (kind === 'pylon') { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 16, 1.4), mats.steel); m.position.y = 8; g.add(m); }
  else { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.34, 4.1,8), mats.trunk); t.position.y = 2.05; const c = new THREE.Mesh(pineGeometry(coarse), mats.leaf); g.add(t, c); }
  propTemplates.set(kind,g);return g;
}
function buildProps(kind) {
  // Chunked instancing preserves original placement and farm variants while
  // replacing hundreds of per-object draws with shared geometry/matrices.
  for(const batch of propBatches){scene.remove(batch.mesh);batch.mesh.dispose();}
  propSet=[];propBatches=[];propKind=kind;propBase=null;
  const buckets=new Map();
  for(let i=0;i<PROPS;i++){
    const variant=kind==='farm'?'farm'+Math.floor(Math.random()*6):kind;
    const template=propTemplate(variant),o=new THREE.Object3D(),chunk=Math.floor(i/12);
    const p={o,i,side:i%2?1:-1};propSet.push(p);
    template.updateMatrixWorld(true);let part=0;
    template.traverse(m=>{if(m.isMesh){
      const key=chunk+':'+variant+':'+part++;
      if(!buckets.has(key))buckets.set(key,{geo:m.geometry,mat:m.material,entries:[],chunk});
      buckets.get(key).entries.push({p,local:m.matrixWorld.clone()});
    }});
  }
  for(const {geo,mat,entries,chunk} of buckets.values()){
    const mesh=new THREE.InstancedMesh(geo,mat,entries.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);propBatches.push({mesh,entries,chunk});
  }
}
function layProps(s0) {
  const gap = propKind === 'corn' ? 4 : propKind === 'wall' ? 10 : propKind === 'pylon' ? 60 : propKind === 'lamp' ? 30 : 14, tunnel = !!worldMission?.dark;
  const base=Math.floor(s0/gap)*gap;if(base===propBase)return;propBase=base;
  propSet.forEach((p, i) => {
    const row = Math.floor(i / 2), s = base - 40 + row * gap, jitter = tunnel || propKind === 'corn' ? 0 : ((s * 7919) % 5) - 2, off = tunnel ? 9.4 : (propKind === 'corn' ? 9 + ((s * 31) % 4) : 12 + ((s * 17) % 6)) + (propKind === 'lamp' ? -3 : 0);
    p.o.position.set(wx(s, p.side * (off + jitter)), 0, wz(s)); p.o.rotation.y = (s * 13) % 6;
    if (propKind === 'lamp') p.o.rotation.y = p.side>0?Math.PI:0;
    if(propKind==='tree'){const k=hash(Math.round(s)+p.side*953);p.o.scale.setScalar(.80+k*.39);}
    p.o.updateMatrix();
  });
  for(const b of propBatches){
    const row=Math.floor(b.chunk*12/2),start=base-40+row*gap;
    // Beyond the fully opaque fog and a safety margin, no visible detail is
    // lost. Keep matrices ready for the next recycled chunk.
    const far=scene.fog.far||420;
    b.mesh.visible=start<s0+far+100 && start+gap*6>s0-100;
    b.entries.forEach(({p,local},i)=>{propMatrix.multiplyMatrices(p.o.matrix,local);b.mesh.setMatrixAt(i,propMatrix);});
    b.mesh.instanceMatrix.needsUpdate=true;b.mesh.computeBoundingSphere();
  }
}
let ceil=null,tunnelBase=null;
const tunnelSpan=12,tunnelCount=22,tunnelMatrix=new THREE.Matrix4(),tunnelRot=new THREE.Quaternion(),tunnelPos=new THREE.Vector3(),tunnelScale=new THREE.Vector3(1,1,1);
const tunnelWallMat=new THREE.MeshPhongMaterial({color:0x54545a,specular:0x111111,shininess:5}),tunnelTrimMat=new THREE.MeshStandardMaterial({color:0xb4ac7f,roughness:.87,emissive:0x8d8360,emissiveIntensity:.08});
function buildTunnel(){
  ceil=new THREE.Group();tunnelBase=null;
  const concrete=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),tunnelWallMat,tunnelCount*3);
  const trim=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),tunnelTrimMat,tunnelCount*2);
  concrete.instanceMatrix.setUsage(THREE.DynamicDrawUsage);trim.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  concrete.frustumCulled=false;trim.frustumCulled=false;ceil.add(concrete,trim);scene.add(ceil);
}
function layTunnel(s0){
  if(!ceil)return;const base=Math.floor(s0/tunnelSpan)*tunnelSpan-36;if(base===tunnelBase)return;tunnelBase=base;
  const [concrete,trim]=ceil.children,axis=new THREE.Vector3(0,1,0);
  function place(o,i,s,d,y,w,h,l){const yaw=-Math.atan(bendD(s,K));tunnelRot.setFromAxisAngle(axis,yaw);
    tunnelPos.set(wx(s,0)+d*Math.cos(yaw),y,wz(s)-d*Math.sin(yaw));tunnelScale.set(w,h,l);tunnelMatrix.compose(tunnelPos,tunnelRot,tunnelScale);o.setMatrixAt(i,tunnelMatrix);}
  for(let i=0;i<tunnelCount;i++){
    const s=base+i*tunnelSpan;place(concrete,i*3,s,0,7.6,20.2,.6,12.8);
    for(const [j,d] of [[0,-10],[1,10]]){place(concrete,i*3+j+1,s,d,3.75,.55,7.5,12.8);place(trim,i*2+j,s,d*.972,1.0,.12,.18,12.8);}
  }
  concrete.instanceMatrix.needsUpdate=true;trim.instanceMatrix.needsUpdate=true;
}
function practicalLights(s0){
  if(propKind!=='lamp')return;
  // Lighting follows the actual recycled lamp row nearest ahead, not the
  // entire 90-prop pool. One/two unshadowed practical sources.
  const s=Math.floor(s0/30)*30+20;
  lampLights.forEach((l,i)=>{const side=i===0?-1:1,off=worldMission?.dark?9.4:9+((s*17)%6)+((s*7919)%5)-2;
    l.position.set(wx(s,side*(off-1.55)),6.82,wz(s));});
}

/* ---------------- vehicles and monsters */
const paint = (c, m = 0.5, r = 0.4) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r });
const glow = (c) => new THREE.MeshStandardMaterial({ color: 0x110000, emissive: c, emissiveIntensity: 2 });
const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12); wheelGeo.rotateZ(Math.PI / 2);
const carTemplates=new Map();
const shadowGeo=new THREE.PlaneGeometry(1,1),shadowMat=new THREE.MeshBasicMaterial({map:contactTexture(coarse),transparent:true,depthWrite:false,opacity:.75});
function carBody(color,len=4.6,h=.7,cab=true,stripe=false){
  const k=[color,len,h,cab,stripe].join('|');
  if(!carTemplates.has(k)){
    const kind=h>.8?'suv':'coupe';
    const model=roadCoach(color,len,coarse||!stripe,vehicleProbe,{stripe,kind,trim:stripe?0xb0b0b2:0x7d838a});
    if(kind==='suv')model.scale.y=h>.95?1.05:.88;
    carTemplates.set(k,model);retainResources(model);
  }
  const g=new THREE.Group();g.add(carTemplates.get(k).clone(true));
  const sh=new THREE.Mesh(shadowGeo,shadowMat);sh.rotation.x=-Math.PI/2;sh.position.y=.018;sh.scale.set(2.7,len*1.16,1);g.add(sh);
  return g;
}
function build(kind) {
  const g = new THREE.Group();
  if (kind === 'player') { g.add(carBody(0xb4121a,4.7,.7,true,true)); }
  else if (kind === 'thrall') { const c = carBody(0x2c3a30, 4.4); const eye = glow(0x66ff66); for (const x of [-0.6, 0.6]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), eye); e.position.set(x, 0.8, -2.22); c.add(e); } g.add(c); }
  else if (kind === 'hearse') { const c = carBody(0x0b0b10, 5.8, 0.9); const r = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 3.4), paint(0x16161c, 0.3, 0.3)); r.position.set(0, 1.3, 0.6); c.add(r); const e = glow(0xff2020); for (const x of [-0.6, 0.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), e); m.position.set(x, 0.85, -2.92); c.add(m); } g.add(c); }
  else if (kind === 'civilian') { const cols = [0x3a68a8, 0xd0d0c8, 0xd0a030, 0x60a060, 0xa05050]; g.add(carBody(cols[Math.floor(Math.random() * cols.length)], 4.3)); }
  else if (kind === 'ally') { const b = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 9), paint(0xe8e2c8, 0.2, 0.5)); b.position.y = 2; g.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.5, 8), glow(0x3a9aff)); s.position.y = 2.3; s.scale.set(1.001, 0.4, 1); g.add(s); for (const [x, z] of [[-1.2, 3], [1.2, 3], [-1.2, -3], [1.2, -3]]) { const w = new THREE.Mesh(wheelGeo, paint(0x0a0a0a)); w.position.set(x, 0.5, z); g.add(w); } }
  else if (kind === 'boss') { const c = carBody(0x050509, 8, 1.2); const r = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 5), paint(0x120912, 0.4, 0.2)); r.position.set(0, 1.9, 0.8); c.add(r); const e = glow(0xff0000); for (const x of [-0.8, 0.8]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), e); m.position.set(x, 1.1, -4.05); c.add(m); } const cape = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.2), paint(0x300010, 0.1, 0.8)); cape.position.set(0, 2.6, 3.2); cape.rotation.x = -0.3; c.add(cape); g.add(c); g.scale.set(1.1, 1.1, 1.1); }
  else if (kind === 'wolf') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 1.9), paint(0x15110f, 0.0, 0.9)); b.position.y = 0.75; const h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.7), paint(0x15110f, 0, 0.9)); h.position.set(0, 1.1, -1.2); const e = glow(0xffcc00); for (const x of [-0.18, 0.18]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), e); m.position.set(x, 1.2, -1.56); g.add(m); } g.add(b, h); }
  else if (kind === 'bat') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.6), paint(0x08060a, 0, 1)); const wm = paint(0x0a0810, 0, 1); const l = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.6), wm), r = l.clone(); l.position.x = -0.9; r.position.x = 0.9; g.add(b, l, r); g.userData.w = [l, r]; g.position.y = 2; }
  else if (kind === 'garlic') { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), glow(0xeeeeaa)); b.position.y = 1; g.add(b); const l = new THREE.PointLight(0xffffaa, 3, 14); l.position.y = 2; g.add(l); }
  else if (kind === 'coffee') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 1.1, 12), glow(0xff9a40)); b.position.y = 1; g.add(b); }
  return g;
}
const meshes = new Map(); let playerMesh = null, poolMeshes = [];
const sharedCarResources=new Set([shadowGeo,shadowMat,wheelGeo]);
function retainResources(g){g.traverse(o=>{if(o.isMesh){sharedCarResources.add(o.geometry);sharedCarResources.add(o.material);}});}
function releaseActor(g){scene.remove(g);const geos=new Set(),materials=new Set();g.traverse(o=>{if(o.isMesh){geos.add(o.geometry);materials.add(o.material);}});for(const v of [...geos,...materials])if(!sharedCarResources.has(v))v.dispose();}
const poolGeo=new THREE.CircleGeometry(2.6,16),poolMat=new THREE.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.5,depthWrite:false});
function clearPools(){for(const m of poolMeshes)scene.remove(m);poolMeshes=[];}

const headLamp = new THREE.PointLight(0xfff0cc, 0, 60);

/* ---------------- audio: engine drone, stake, horn, growl (all synthesised; no files, no network) */
let ac = null, eng = null, engG = null, master = null;
function audioStart() {
  if (ac) return; try {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    master = ac.createGain(); master.gain.value = 0.8; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.attack.value = 0.003;
    const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 80; low.gain.value = 6; const pres = ac.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 3000; pres.gain.value = 2.5;
    master.connect(low); low.connect(pres); pres.connect(lim); lim.connect(ac.destination);
    eng = ac.createOscillator(); eng.type = 'sawtooth'; engG = ac.createGain(); engG.gain.value = 0.0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; eng.connect(lp); lp.connect(engG); engG.connect(master); eng.start();
  } catch { ac = null; }
}

/* ---------------- house beats: original synthesised boom-bap in nine moods (no samples). Or play your own track from your device. */
const BEATS = [
  { n: 'DUSTY PORCH', bpm: 82, k: 'x...x.....x.x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', root: 43, b: [0, null, null, 0, null, null, 3, null, 0, null, null, 0, null, 7, null, null], pad: 0.05, ns: 0.4 },
  { n: 'BASEMENT LOOP', bpm: 98, k: 'x..x..x...x..x..', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', root: 41, b: [0, null, 0, null, 5, null, 0, null, 3, null, 0, null, 5, null, 7, null], pad: 0.03, ns: 0.6 },
  { n: 'SLOWED ATTIC', bpm: 66, k: 'x.......x.x.....', s: '........x.......', h: '..x...x...x...x.', root: 36, b: [0, null, null, null, null, null, 1, null, null, null, 0, null, null, null, null, null], pad: 0.1, ns: 0.2 },
  { n: 'GARAGE TRUNK', bpm: 88, k: 'x.x...x.x..x....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', root: 38, b: [0, 0, null, null, 0, null, 7, null, 5, null, null, 3, null, null, 0, null], pad: 0.04, ns: 0.5 },
  { n: 'KITCHEN SOUL', bpm: 86, k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', root: 45, b: [0, null, null, 4, null, null, 7, null, 5, null, null, 4, null, 2, null, null], pad: 0.08, ns: 0.3 },
  { n: 'ANNEX METRONOME', bpm: 76, k: 'x...............', s: '........x.......', h: 'x...x...x...x...', root: 40, b: [0, null, null, null, null, null, null, null, 0, null, null, null, 3, null, null, null], pad: 0.06, ns: 0.15 },
  { n: 'BETWEEN STATIONS', bpm: 90, k: 'x..x....x.......', s: '....x......x....', h: 'x.x..x.x..x..x.x', root: 39, b: [0, null, null, null, 1, null, null, null, 0, null, 6, null, null, null, 0, null], pad: 0.09, ns: 1.0 },
  { n: 'ROOFTOP TRIPLET', bpm: 70, k: 'x..x..x..x..x...', s: '......x.......x.', h: 'xxx.xxx.xxx.xxx.', root: 42, b: [0, null, null, 0, null, null, 5, null, null, 3, null, null, 0, null, 7, null], pad: 0.05, ns: 0.45 },
  { n: 'THE MACHINE', bpm: 100, k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', root: 34, b: [0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 1, 1, 1, 1], pad: 0.12, ns: 0.7 },
];
let beatT = null, beatG = null, beatStep = 0, beatNext = 0, beatSt = null, ownBuf = null, ownSrc = null, noiseBuf = null;
function ensureNoise() { if (noiseBuf || !ac) return; noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
function hit(t, f0, f1, dur, vol, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(beatG); o.start(t); o.stop(t + dur + 0.02); }
function nz(t, hp, bp, dur, vol) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = bp ? 'bandpass' : 'highpass'; f.frequency.value = hp; const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(beatG); s.start(t); s.stop(t + dur + 0.02); }
function beatSchedule() {
  if (!ac || !beatSt) return; const st = beatSt, step = 60 / st.bpm / 4;
  while (beatNext < ac.currentTime + 0.2) { const i = beatStep % 16, t = beatNext;
    if (st.k[i] === 'x') hit(t, 150, 42, 0.22, 0.95); if (st.s[i] === 'x') { nz(t, 1800, true, 0.16, 0.5 * st.ns + 0.2); hit(t, 220, 120, 0.09, 0.3, 'triangle'); }
    if (st.h[i] === 'x') nz(t, 7000, false, 0.04, 0.1 + 0.04 * (i % 4 === 0)); const b = st.b[i]; if (b != null) { const f = 440 * Math.pow(2, (st.root + b - 69) / 12); hit(t, f, f * 0.98, step * 1.8, 0.5, 'sawtooth'); }
    if (i === 0 && (Math.floor(beatStep / 16) % 2 === 0)) { const f = 440 * Math.pow(2, (st.root + 24 - 69) / 12); for (const m of [1, 1.5, 1.2599]) { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f * m; lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(st.pad, t + step * 6); g.gain.linearRampToValueAtTime(0.0001, t + step * 30); o.connect(lp); lp.connect(g); g.connect(beatG); o.start(t); o.stop(t + step * 31); } }
    beatNext += step * (st.n === 'ROOFTOP TRIPLET' && i % 4 === 3 ? 1.0 : 1); beatStep++; }
}
function beatStart(idx) {
  beatStop(); if (!ac) return; ensureNoise(); beatG = ac.createGain(); beatG.gain.value = 0.34; beatG.connect(master);
  if (ownBuf) { ownSrc = ac.createBufferSource(); ownSrc.buffer = ownBuf; ownSrc.loop = true; ownSrc.connect(beatG); ownSrc.start(); beatG.gain.value = 0.7; return; }
  beatSt = BEATS[idx % BEATS.length]; beatStep = 0; beatNext = ac.currentTime + 0.05; beatT = setInterval(beatSchedule, 40);
}
function beatStop() { clearInterval(beatT); beatT = null; beatSt = null; try { ownSrc && ownSrc.stop(); } catch { /* already stopped */ } ownSrc = null; if (beatG) { try { beatG.disconnect(); } catch { /* gone */ } beatG = null; } }
async function loadOwnTrack(file) { audioStart(); if (!ac || !file) return; try { ownBuf = await ac.decodeAudioData(await file.arrayBuffer()); $('g-trackname').textContent = 'YOUR TRACK: ' + file.name.slice(0, 40); } catch { ownBuf = null; $('g-trackname').textContent = 'That file could not be played. Try an mp3 or wav.'; } }
function tone(f, t, type = 'square', v = 0.15, f2 = null) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + t); g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t); o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + t); }
const sfx = { stake: () => tone(900, 0.12, 'sawtooth', 0.12, 120), horn: () => { tone(220, 0.9, 'square', 0.14); tone(277, 0.9, 'square', 0.1); }, hit: () => tone(140, 0.2, 'sawtooth', 0.18, 50), kill: () => { tone(90, 0.35, 'sawtooth', 0.22, 40); tone(600, 0.1, 'square', 0.08, 100); }, hurt: () => tone(70, 0.3, 'square', 0.3, 30), pick: () => tone(660, 0.18, 'sine', 0.14, 1100), growl: () => { tone(55, 0.9, 'sawtooth', 0.3, 38); tone(82, 0.9, 'square', 0.12, 50); }, holy: () => tone(300, 0.5, 'sine', 0.14, 900), win: () => { tone(523, 0.25, 'sine', 0.15); setTimeout(() => tone(784, 0.4, 'sine', 0.15), 200); } };
function speak(who, text) { if (!prog.voice || !('speechSynthesis' in window)) return; try { const u = new SpeechSynthesisUtterance(text); u.rate = who === 'COUNT' ? 0.8 : 1.02; u.pitch = who === 'COUNT' ? 0.4 : who === 'ODESSA' ? 1.15 : 0.8; u.volume = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* no voice */ } }


/* ---------------- the hangar: lazy-loaded flight (same flight core and aircraft as the estates) */
let hangar = null, flyKeys = new Set();
addEventListener('keydown', (e) => { flyKeys.add(e.code); if (phase === 'fly') { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape') flyExit(); const J = hangar?.jet; if (J) { if (e.code === 'KeyF') J.flaps = (J.flaps + 1) % 3; if (e.code === 'KeyG' && J.ac.retract && !J.onGround) J.gear = !J.gear; if (e.code === 'KeyR' && J.crashed) hangar.start(J.ac.id); } } });
addEventListener('keyup', (e) => flyKeys.delete(e.code));
function renderHangar() {
  const box = $('g-hangar'); box.textContent = ''; const planes = [['sj50', 'STRATUS SJ50', 'Personal jet'], ['skylark', 'SKYLARK 172', 'Piston trainer'], ['mule', 'MULE 100', 'Turboprop utility'], ['redtail', 'RED TAIL', 'WWII fighter'], ['longbow', 'LONGBOW 7', 'Midsize business jet']];
  for (const [id, n, k] of planes) { const b = document.createElement('button'); b.type = 'button'; b.className = 'g-m hangar'; const em = document.createElement('em'); em.textContent = 'FLY'; const t = document.createElement('b'); t.textContent = n; const s = document.createElement('small'); s.textContent = k + ' · farm country, nine rings, a river and a runway'; b.append(em, t, s); b.addEventListener('click', () => flyStart(id)); box.appendChild(b); }
}
async function flyStart(id) {
  audioStart(); beatStop(); $('g-fh').textContent = 'WARMING UP THE HANGAR…';
  try { if (!hangar) { const { Hangar } = await import('./gate70-fly.js'); hangar = new Hangar(); hangar.resize(innerWidth, innerHeight); } } catch (e) { $('g-fh').textContent = 'THE HANGAR WOULD NOT OPEN: ' + e.message; return; }
  $('g-fh').textContent = 'THE HANGAR · FLY OVER THE FARMS'; hangar.start(id); phase = 'fly'; menu.hidden = true; card.hidden = true; hud.hidden = true; $('g-fly').hidden = false; flyKeys.clear(); last = performance.now();
}
function flyExit() { phase = 'menu'; $('g-fly').hidden = true; if (engG) engG.gain.value = 0; toMenu(); }
function flyFrame(dt) {
  hangar.update(dt, flyKeys); $('f-line').textContent = hangar.hud(); $('f-msg').textContent = hangar.msg; const J = hangar.jet;
  if (ac && eng && J) { eng.frequency.value = 55 + J.n1 * 240; engG.gain.value = 0.16; } renderer.render(hangar.scene, hangar.camera);
}

/* ---------------- input */
const keys = {}, tbtn = {};
addEventListener('keydown', (e) => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true; if (e.code === 'KeyP') togglePause(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;for(const k in tbtn)tbtn[k]=false;for(const k in pressed)delete pressed[k];flyKeys.clear();});
const pressed = {};
document.querySelectorAll('#g-touch button').forEach((b) => { const k = b.dataset.k; const on = (e) => { e.preventDefault(); if (!tbtn[k]) pressed['T' + k] = true; tbtn[k] = true; }, off = (e) => { e.preventDefault(); tbtn[k] = false; }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); });
function readInput() {
  const l = keys.KeyA || keys.ArrowLeft || tbtn.left, r = keys.KeyD || keys.ArrowRight || tbtn.right;
  const i = { steer: (r ? 1 : 0) - (l ? 1 : 0), gas: keys.KeyW || keys.ArrowUp || tbtn.gas ? 1 : 0, brake: keys.KeyS || keys.ArrowDown || tbtn.brake ? 1 : 0, nitro: !!(keys.ShiftLeft || keys.ShiftRight || tbtn.nitro), stake: !!(pressed.Space || pressed.Ttstake || pressed.Tstake), horn: !!(pressed.KeyQ || pressed.Thorn), holy: !!(pressed.KeyE || pressed.Tholy) };
  if (keys.Space && !i.stake && stakeHeld > 0.28) i.stake = true; stakeHeld = keys.Space ? stakeHeld + 0.016 : 0; if (i.stake) stakeHeld = 0;
  for (const k in pressed) delete pressed[k]; return i;
}
let stakeHeld = 0;

/* ---------------- flow: menu → briefing → drive → debrief */
const menu = $('g-menu'), card = $('g-card'), hud = $('g-hud'); let phase = 'menu', paused = false, last = 0, shake = 0, flashT = 0, endTimer = 0, bg = null;
function renderMenu() {
  document.querySelectorAll('.g-routes .g-m').forEach((b) => { b.classList.toggle('on', b.dataset.route === route);b.setAttribute('aria-pressed',String(b.dataset.route===route)); b.onclick = () => { route = b.dataset.route; renderMenu(); setWorld(SET()[0]); }; });
  const list = $('g-list'); list.textContent = ''; renderQuests(); renderHouses(); renderHangar();
  SET().forEach((m, i) => {
    const open = i === 0 || prog.stars[key(i)] || params.get('unlock') === '1', b = document.createElement('button'); b.type = 'button'; b.className = 'g-m'; b.disabled = !open;
    const st = prog.stars[key(i + 1)] || 0; const em = document.createElement('em'); em.textContent = st ? '★'.repeat(st) : (open ? '' : 'LOCKED');
    const t = document.createElement('b'); t.textContent = m.id + '. ' + m.title; const s = document.createElement('small'); s.textContent = m.city + ' · ' + m.place;
    b.append(em, t, s); b.addEventListener('click', () => { audioStart(); briefing(i); }); list.appendChild(b);
  });
}
function renderHouses() {
  const box = $('g-houses'); box.textContent = ''; const got = HOUSES.filter((h) => prog.seals[h.id]).length; $('g-hh').textContent = 'HOWARD\u2019S NINE HOUSES · 27TH STREET, KCMO · ' + got + '/9 HELD';
  HOUSES.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'g-m house'; const em = document.createElement('em'); em.textContent = prog.seals[q.id] ? '✦ HELD' : 'HOUSE ' + q.hn;
    const t = document.createElement('b'); t.textContent = q.name; const s = document.createElement('small'); s.textContent = q.title + ' · beat: ' + BEATS[q.beat].n; b.append(em, t, s); b.addEventListener('click', () => { audioStart(); questBrief(i, HOUSES); }); box.appendChild(b); });
}
function renderQuests() {
  const R = ROUTES[route], qs = R.quests || [], box = $('g-quests'); $('g-qh').hidden = box.hidden = !qs.length; box.textContent = ''; if (!qs.length) return;
  const got = qs.filter((q) => prog.seals[q.id]).length; $('g-qh').textContent = 'SIDE QUESTS · THE 14 SEALS · ' + got + '/' + qs.length + ' BROKEN';
  qs.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'g-m ' + q.kind; const em = document.createElement('em'); em.textContent = prog.seals[q.id] ? '✦ SEALED' : (q.kind === 'sin' ? 'SIN' : 'VIRTUE');
    const t = document.createElement('b'); t.textContent = q.name + ' · ' + q.city; const s = document.createElement('small'); s.textContent = q.title; b.append(em, t, s); b.addEventListener('click', () => { audioStart(); questBrief(i, ROUTES[route].quests); }); box.appendChild(b); });
}
function questBrief(i, list) {
  const q = list[i]; mission = i; legMode = false; questIdx = i; phase = 'brief'; setWorld(q);
  const nodes = q.intro.map(([w, t]) => para(w, t)); const f = document.createElement('p'); f.className = 'g-fine'; f.textContent = (q.kind === 'house' ? 'The beat in this house: ' + BEATS[q.beat].n + (ownBuf ? ' (your own track is playing instead)' : '') + '. Hold the house.' : (q.kind === 'sin' ? 'The sin: ' : 'The virtue: ') + q.name + '. ' + (q.kind === 'sin' ? 'Break the seal on ' + q.demon + '.' : 'Keep faith for the whole road.')) + ' You can try as many times as it takes.'; nodes.push(f);
  showCard(q.kind === 'house' ? 'HOUSE ' + q.hn + ' OF 9 · ' + q.name : 'SIDE QUEST · ' + (q.kind === 'sin' ? 'SIN OF ' : 'VIRTUE OF ') + q.name + ' · ' + q.city, q.title, nodes, () => start(i, q), 'TAKE THE QUEST ▸'); speak(q.intro[0][0], q.intro[0][1]);
}
let questIdx = 0;
function para(who, text) { const p = document.createElement('p'); const w = document.createElement('span'); w.className = 'who'; w.textContent = who; p.append(w, document.createTextNode(text)); return p; }
function showCard(kick, title, nodes, go, goLabel = 'GO ▸') {
  menu.hidden = true; hud.hidden = true; card.hidden = false; $('c-kick').textContent = kick; $('c-title').textContent = title; const body = $('c-body'); body.textContent = ''; nodes.forEach((n) => body.appendChild(n));
  const gb = $('c-go'); gb.textContent = goLabel; gb.onclick = go; $('c-menu').onclick = toMenu;
}
function toMenu() { beatStop(); phase = 'menu'; card.hidden = true; hud.hidden = true; menu.hidden = false; renderMenu(); setWorld(SET()[0]); speechSynthesis?.cancel?.(); }
function briefing(i) {
  mission = i; legMode = false; const m = SET()[i]; phase = 'brief'; setWorld(m);
  const nodes = m.intro.map(([w, t]) => para(w, t)); const cue = document.createElement('p'); cue.className = 'g-fine'; cue.textContent = 'Stage mood: ' + m.cue + '.'; nodes.push(cue);
  showCard('MISSION ' + m.id + ' OF 9 · ' + m.city, m.title, nodes, () => start(i), 'HIT THE ROAD ▸');
  if (m.intro[0]) speak(m.intro[0][0], m.intro[0][1]);
}
const PROPS_US = [null, 'tree', 'tree', 'pylon', 'corn', 'lamp', 'lamp', 'lamp', 'cross', 'pylon'];
function setWorld(m) {
  worldMission=m;if(phase!=='drive'){for(const [,o] of meshes)releaseActor(o);meshes.clear();clearPools();if(playerMesh){releaseActor(playerMesh);playerMesh=null;}}skyDome.paint(m.sky,m.fog);skyDome.mesh.visible=!m.dark;roadBase=null;
  K = m.leg ? 0.8 : BEND_K[(m.id | 0) - 1] ?? 1; scene.background = new THREE.Color(m.sky); scene.fog = new THREE.Fog(m.fog, m.fogThick ? 12 : 60, m.fogThick ? 90 : m.dark ? 150 : 420);
  ground.material.color.setHex(m.ground); ground.material.color.multiplyScalar(3.6); hemi.intensity = m.dark ? .46 : 1.55; moon.intensity = m.dark ? .08 : 1.35;roadMat.emissiveIntensity=m.dark?.24:.10;
  const kind = m.house ? 'farm' : m.leg ? 'tree' : (m.props || PROPS_US[m.id | 0] || 'tree'); buildProps(m.dark && !m.house ? 'lamp' : kind); if (ceil) { scene.remove(ceil);for(const o of ceil.children){o.geometry.dispose();o.dispose();}ceil = null; } if (m.dark && !m.house) buildTunnel();
  setTerrain(m);scene.remove(headLamp);
  for(const l of lampLights){scene.remove(l);if(propKind==='lamp')scene.add(l);}
  for(const sg of signs){scene.remove(sg);for(const o of sg.children){o.geometry.dispose();if(o.material!==mats.steel){o.material.map?.dispose();o.material.dispose();}}} signs=[];
  layRoad(0);layProps(0);layTunnel(0);moveGround(0,0);practicalLights(0);

}
function start(i, def) {
  mission = i; G = new Gate70({ rng: Math.random, mission: i, carry: { hp: 100, stakes: 6 }, def: def || null, set: SET() }); phase = 'drive'; paused = false; $('g-pause').textContent='PAUSE';$('g-pause').setAttribute('aria-pressed','false'); camS = 0;
  setWorld(G.m); if (def && def.highlights) def.highlights.forEach((h) => addSign(h.s, h.name)); card.hidden = true; menu.hidden = true; hud.hidden = false; $('g-touch').hidden = !coarse; $('l-gate').hidden = $('l-boss').hidden = G.m.goal !== 'boss'; if (G.m.boss) $('l-boss').firstChild.textContent = G.m.boss.name;
  $('h-title').textContent = G.m.leg || G.m.quest ? G.m.title : G.m.id + '. ' + G.m.title; $('h-city').textContent = G.m.city; for (const [, mesh] of meshes) releaseActor(mesh); meshes.clear();clearPools();
  if (playerMesh) releaseActor(playerMesh); playerMesh = build('player'); scene.add(playerMesh); scene.add(headLamp);
  if (G.m.house) beatStart(G.m.beat); else beatStop(); for (const l of G.m.intro) say(l[0], l[1], true); if (G.m.leg) say('ROAD', G.m.place + ' · ' + G.m.title.split(' · ')[1], true); last = performance.now(); audioStart();
}
function startLeg(i) { // the real highway between mission i and i+1
  const R = ROUTES[route], pts = CITY_GPS[route]; legMode = true; const m = legMission(R.legs[i], 'ROAD', pts[i], pts[i + 1]); m.id = 'L' + (i + 1); legIdx = i; start(i, m);
}
let legIdx = 0;
function legHud() {
  $('h-city').textContent = approximateLegReadout(G.m, G.p.s, route === 'eu' ? 'km' : 'mi');
}
function signTex(text, head = 'HIGHLIGHT') { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#0b5d2a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116); g.fillStyle = '#fff'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.fillText(head, 256, 44); g.font = 'bold 34px sans-serif'; g.fillText(text.length > 26 ? text.slice(0, 25) + '…' : text, 256, 94); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function addSign(s, name) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: signTex(name), fog: true })); const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.5, 0.2), mats.steel); const g = new THREE.Group(); m.position.y = 6.5; post.position.y = 3; g.add(m, post); g.position.set(wx(s, 10.5), 0, wz(s)); g.rotation.y = 0.0; g.userData.s = s; scene.add(g); signs.push(g); }
function say(who, text, quiet) { const el = $('g-say'); el.hidden = false; el.querySelector('b').textContent = who; el.querySelector('span').textContent = text; clearTimeout(say.t); say.t = setTimeout(() => { el.hidden = true; }, 5200 + text.length * 40); if (!quiet) speak(who, text); }
function togglePause() { if (phase !== 'drive') return; paused = !paused; $('g-pause').textContent=paused?'RESUME':'PAUSE';$('g-pause').setAttribute('aria-pressed',String(paused));say('PAUSED', paused ? 'P or Resume to resume.' : '', true); if (!paused) $('g-say').hidden = true; }
$('g-pause').addEventListener('click',togglePause);
function finish() {
  beatStop(); phase = 'end'; const m = G.m, won = G.won; ac && engG && (engG.gain.value = 0);
  if (m.quest) {
    if (m.house) { tries[m.id] = (tries[m.id] || 0) + 1;
      if (won) { prog.seals[m.id] = 1; save(prog); sfx.win(); const n = HOUSES.filter((x) => prog.seals[x.id]).length; const nodes = [para('ODESSA', m.outro), para('HOWARD \u00b7 IN THE MACHINE', m.machine)]; const sd = document.createElement('p'); sd.className = 'twist'; sd.textContent = 'THE SEED · ' + m.seed; nodes.push(sd);
        const fi = document.createElement('p'); fi.className = 'g-fine'; fi.textContent = n + ' of 9 houses held' + (n === 9 ? '. The whole street is lit. In this world the machines remember the man who taught them to listen.' : '.'); nodes.push(fi); showCard('HOUSE HELD', m.name, nodes, toMenu, 'BACK TO THE STREET ▸'); speak('COUNT', m.machine);
      } else showCard('THE HOUSE HOLDS ITS BREATH', m.title, [para('ODESSA', (G.why || 'Down, not out.') + ' Attempt ' + tries[m.id] + '. The porch light is still on.'), para('HOWARD', 'Again.')], () => start(questIdx, m), 'TRY AGAIN ▸'); return; }
    const kin = m.kind === 'sin' ? 'SEAL BROKEN' : 'VIRTUE KEPT'; tries[m.id] = (tries[m.id] || 0) + 1;
    if (won) { prog.seals[m.id] = 1; prog.stars[m.id] = Math.max(prog.stars[m.id] || 0, grade(G)); save(prog); sfx.win(); const n = ROUTES[route].quests.filter((x) => prog.seals[x.id]).length;
      const nodes = [para('ODESSA', m.outro)]; const ls = document.createElement('p'); ls.className = 'twist'; ls.textContent = 'THE LESSON · ' + m.lesson; nodes.push(ls); nodes.push(para('HELL ON EARTH', m.hell)); nodes.push(para('HEAVEN ON EARTH', m.heaven));
      const fine = document.createElement('p'); fine.className = 'g-fine'; fine.textContent = n + ' of 14 seals ' + (n === 14 ? '— every one. Heaven and hell were both here all along, and you chose.' : 'broken or kept. The fight goes on, and the greater good is worth it.'); nodes.push(fine);
      showCard(kin, m.name + ' · ' + m.city, nodes, toMenu, 'BACK TO THE QUESTS ▸'); speak('ODESSA', m.lesson);
    } else showCard('NOT YET', m.title, [para('ODESSA', (G.why || 'Down, not out.') + ' Attempt ' + tries[m.id] + ' is how people learn this. Nobody ever won by quitting.'), para('HOWARD', 'Again. I have got a good feeling about this one.')], () => start(questIdx, m), 'TRY AGAIN ▸');
    return;
  }
  if (m.leg) { if (won) { sfx.win(); briefing(legIdx + 1); } else showCard('ROAD CLOSED', m.title, [para('ODESSA', G.why || 'Try that stretch again, baby.')], () => startLeg(legIdx), 'DRIVE IT AGAIN ▸'); return; }
  if (won) { const st = grade(G); prog.stars[m.id] = Math.max(prog.stars[m.id] || 0, st); prog.best = prog.best || {}; save(prog); sfx.win(); }
  const nodes = []; if (won) { nodes.push(para('ODESSA', m.outro)); const tw = document.createElement('p'); tw.className = 'twist'; tw.textContent = m.twist; nodes.push(tw); }
  else nodes.push(para('ODESSA', G.why || 'Try it again, baby.'));
  const stats = document.createElement('p'); stats.className = 'g-fine'; stats.textContent = `Kills ${G.kills} · innocents hit ${G.innocents} · car ${Math.round(G.p.hp)}% · score ${Math.max(0, Math.round(G.score))}` + (won ? ' · ' + '★'.repeat(grade(G)) : ''); nodes.push(stats);
  if (won && mission === 8 && route === 'uk') { const n = ROUTES.uk.quests.filter((x) => prog.seals[x.id]).length; const fp = document.createElement('p'); fp.className = 'g-fine'; fp.textContent = n === 14 ? 'All fourteen seals are broken. Heaven and hell were always here on earth, in how we treat each other. The Count never stood a chance.' : n + ' of 14 seals broken. The side quests teach what the Count cannot beat. Go back and finish them.'; nodes.push(fp); }
  const next = won && mission < 8; showCard(won ? 'MISSION COMPLETE' : 'MISSION FAILED', m.title, nodes, () => (next ? startLeg(mission) : won ? toMenu() : briefing(mission)), next ? 'DRIVE ON ' + (ROUTES[route].legs[mission].hwy.split(',')[0]) + ' ▸' : won ? 'MISSIONS' : 'TRY AGAIN ▸');
  if (won) speak('ODESSA', m.outro);
}

/* ---------------- frame */
function handle(events) {
  for (const e of events) {
    if (e.t === 'say') say(e.who, e.text);
    else if (e.t === 'stake') sfx.stake(); else if (e.t === 'horn') sfx.horn(); else if (e.t === 'holy') sfx.holy();
    else if (e.t === 'hit') sfx.hit(); else if (e.t === 'kill') { sfx.kill(); if (e.kind === 'boss' || e.kind === 'hearse') sfx.growl(); }
    else if (e.t === 'hurt') { sfx.hurt(); shake = 0.5; flashT = 0.35; } else if (e.t === 'innocent') { shake = 0.9; flashT = 0.6; } else if (e.t === 'pickup') sfx.pick();
    else if (e.t === 'phase' || e.t === 'summon') sfx.growl(); else if (e.t === 'lap') say('LAP', e.n + ' of 3', true);
    else if (e.t === 'win' || e.t === 'fail') endTimer = 1.4;
  }
}
function syncMeshes() {
  const seen = new Set();
  for (const e of G.ents) {
    seen.add(e.id); let m = meshes.get(e.id); if (!m) { m = build(e.kind); scene.add(m); meshes.set(e.id, m); }
    m.position.set(wx(e.s, e.d), e.kind === 'bat' ? 2.2 + Math.sin(e.age * 9) * 0.4 : 0, wz(e.s)); const dir = bendD(e.s, K); m.rotation.y = -Math.atan(dir) * 1; // face along the road
    if (e.kind === 'bat') { const w = m.userData.w; if (w) { w[0].rotation.z = Math.sin(e.age * 25) * 0.6; w[1].rotation.z = -Math.sin(e.age * 25) * 0.6; } }
    if (e.kind === 'garlic' || e.kind === 'coffee') m.rotation.y += 0.05;
    if (e.stun > 0 && m.rotation) m.rotation.y += 0.3;
  }
  for (const [id, m] of meshes) if (!seen.has(id)) { releaseActor(m); meshes.delete(id); }
  while(poolMeshes.length>G.pools.length)scene.remove(poolMeshes.pop());
  G.pools.forEach((q,i)=>{let m=poolMeshes[i];if(!m){m=new THREE.Mesh(poolGeo,poolMat);m.rotation.x=-Math.PI/2;scene.add(m);poolMeshes.push(m);}m.position.set(wx(q.s,q.d),.04,wz(q.s));});
}
function frame(now) {
  if (G && phase === 'drive' && G.m.leg) legHud();
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (phase === 'fly' && hangar) { flyFrame(dt); return; }
  if (phase === 'drive' && G && !paused) {
    handle(G.update(dt, readInput())); syncMeshes();
    if (G.over) { endTimer -= dt; if (endTimer <= 0 && phase === 'drive') finish(); }
  }
  if (G && (phase === 'drive' || phase === 'end')) {
    const p = G.p, targetS = p.s - 9; camS += (targetS - camS) * Math.min(1, dt * 8);
    layRoad(p.s); layProps(p.s);
    playerMesh.position.set(wx(p.s, p.d), 0, wz(p.s)); playerMesh.rotation.y = -Math.atan(bendD(p.s, K)) - (p.spin > 0 ? p.spin * 8 : 0);
    const sh = shake > 0 ? (Math.random() - 0.5) * shake : 0; shake = Math.max(0, shake - dt * 2);
    camera.position.set(wx(camS, p.d * 0.85) + (reducedMotion.matches?0:sh), 3.5 + (reducedMotion.matches?0:sh * 0.4), wz(camS)); camera.lookAt(wx(p.s + 30, p.d * 0.6), 1.4, wz(p.s + 30));
    camera.fov = reducedMotion.matches?71:68 + Math.min(14, p.v * 0.18); camera.updateProjectionMatrix();
    head.position.set(playerMesh.position.x, 1.2, playerMesh.position.z - 1.5); head.target.position.set(wx(p.s + 40, p.d), 0, wz(p.s + 40)); head.intensity = G.m.dark ? 48 : 14;
    headLamp.position.set(playerMesh.position.x, 2, playerMesh.position.z - 4); headLamp.intensity = G.m.dark ? 6 : 0;
    layTunnel(p.s);moveGround(playerMesh.position.x,playerMesh.position.z);practicalLights(p.s);
    if (ac && engG) { eng.frequency.value = 38 + p.v * 1.8; engG.gain.value = phase === 'drive' && !paused ? 0.07 + (keys.KeyW || keys.ArrowUp ? 0.03 : 0) : 0; }
    updateHud();
  } else { camera.position.set(0, 4, 8); camera.lookAt(wx(40,0), 2, -40); }
  $('g-vig').style.opacity = flashT > 0 ? String(Math.min(reducedMotion.matches?.24:.9, flashT * 2)) : '0'; flashT = Math.max(0, flashT - dt);
  terrainTick(phase==='drive'||phase==='end'?camS:0);skyDome.mesh.position.copy(camera.position); renderer.render(scene, camera);
}
function updateHud() {
  const p = G.p, m = G.m; $('b-hp').style.transform = `scaleX(${Math.max(0, p.hp / 100)})`; $('b-ni').style.transform = `scaleX(${p.nitro / 100})`;
  $('b-prog').style.transform = `scaleX(${G.progress()})`;
  $('h-obj').textContent = m.goal === 'kills' ? `STAKE THE HEARSES ${G.kills}/${m.n}` : m.goal === 'hold' ? `HOLD THE LOT ${Math.max(0, Math.ceil(m.seconds - G.holdT))}s` : m.goal === 'escort' ? `ESCORT ${m.ally.name} · ${Math.round(Math.max(0, G.ally ? G.ally.hp : 0) / m.ally.hp * 100)}%` : m.goal === 'boss' ? (G.m.quest ? (G.m.house ? 'DEFEND THE HOUSE \u00b7 ' : 'BREAK THE SEAL \u00b7 ') + G.m.boss.name : 'STOP THE COUNT') : (m.laps ? `LAP ${G.lap}/${m.laps}` : 'REACH THE EXIT');
  $('h-stakes').textContent = 'STAKES ' + p.stakes; $('h-horn').textContent = p.horn > 0 ? `HORN ${Math.ceil(p.horn)}s` : 'HORN READY'; $('h-holy').textContent = 'HOLY ' + p.holy; $('h-con').textContent = '♥'.repeat(Math.max(0, p.conscience)) + '♡'.repeat(3 - Math.max(0, p.conscience));
  $('g-speed').textContent = Math.round(p.v * 2.237) + ' mph'; $('g-dark').style.opacity = String(Math.min(0.95, p.blind * 0.95 + (m.fogThick ? 0.15 : 0)));
  if (m.goal === 'boss') { $('b-gate').style.transform = `scaleX(${Math.min(1, G.gate / 100)})`; $('b-boss').style.transform = `scaleX(${G.boss ? Math.max(0, G.boss.hp / m.boss.hp) : 0})`; }
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); hangar?.resize(w, h); }
addEventListener('resize', resize); resize();
window.GATE70 = { get g() { return G; }, get phase() { return phase; }, start, startLeg, briefing, toMenu, get K() { return K; } };
$('g-track').addEventListener('change', (e) => loadOwnTrack(e.target.files[0])); renderMenu(); setWorld(SET()[0]); requestAnimationFrame(frame);
