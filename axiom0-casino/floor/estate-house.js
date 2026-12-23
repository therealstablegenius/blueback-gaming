/**
 * BLUEBACK ESTATES — inside the house. Walk in the front door of any estate and the whole mansion is yours,
 * four floors connected by the grand staircase:
 *   BASEMENT  the theater (a wall-size screen), the game room with the billiards table, the wine cellar
 *   GROUND    the foyer, the great room (fireplace, TV), the kitchen and the dining room
 *   SECOND    the master suite (TV), two bedrooms
 *   THIRD     THE VAULT studio (monitors, mixing desk, TV) and the library lounge (TV)
 * Every TV plays MF DOOM: official uploads (MF DOOM's own YouTube "Topic" channel and Stones Throw Records),
 * one live player at a time, fitted over the screen you're looking at. First person: WASD, mouse to look.
 */
import * as THREE from './three.module.js';

export const FLOOR_H = 5.3, LEVELS = 4, GROUND_LEVEL = 1; // levels: 0 basement, 1 ground, 2 second, 3 third
export const LEVEL_NAMES = ['BASEMENT', 'GROUND FLOOR', 'SECOND FLOOR', 'THIRD FLOOR'];
/** MF DOOM on every TV — each id checked against its uploader (YouTube oEmbed): MF Doom - Topic, Stones Throw. */
export const DOOM_VIDEOS = Object.freeze([
  { id: 'gQtKJbptcns', title: 'MF DOOM — Rapp Snitch Knishes', by: 'MF Doom - Topic' },
  { id: 'okYZpiuvQi4', title: 'Madvillain — Money Folder', by: 'Stones Throw' },
  { id: 'x8Ru8d0l_fU', title: 'Madvillain — Meat Grinder', by: 'Stones Throw' },
  { id: 'jytxkJUM_7U', title: "Madvillain — America's Most Blunted", by: 'Stones Throw' },
]);
// the house is 36 × 18 m (x −18…18, z −9…9); the front door is on the +z side at x = 0
const W = 18, D = 9, T = 0.25;
/** The grand staircase: a switchback up the middle of the house (x −2.4…2.4, z −7…+1), two half-width flights per
 *  floor side by side so nobody walks under the flight above. Run L (level L up to L + 1) is on the west half going
 *  north (z +1 → −7) when L is even, on the east half going south (z −7 → +1) when L is odd. */
export const STAIR = Object.freeze({ x0: -2.4, x1: 2.4, zBottom: 1, zTop: -7 });
export function run(L) { if (L < 0 || L >= LEVELS - 1) return null; const even = L % 2 === 0; return { L, x0: even ? STAIR.x0 : 0, x1: even ? 0 : STAIR.x1, zStart: even ? STAIR.zBottom : STAIR.zTop, zEnd: even ? STAIR.zTop : STAIR.zBottom }; }
const inRun = (R, x, z) => R && x > R.x0 && x < R.x1 && z > Math.min(R.zStart, R.zEnd) && z < Math.max(R.zStart, R.zEnd);
const along = (R, z) => Math.min(1, Math.max(0, (z - R.zStart) / (R.zEnd - R.zStart)));
/**
 * One step of walking in the house. p: { x, z, level, on (run index or null) } → the new p plus y (feet height above
 * the ground floor). Walls block; walking into the bottom of a flight climbs it, into the top of the one below goes down.
 */
export function houseStep(p, nx, nz, r = 0.3) {
  if (p.on !== null && p.on !== undefined) {
    const R = run(p.on); nx = Math.min(R.x1 - r, Math.max(R.x0 + r, nx));
    const t = (nz - R.zStart) / (R.zEnd - R.zStart);
    if (t <= 0) return { x: nx, z: R.zStart + Math.sign(R.zStart - R.zEnd) * 0.05, level: R.L, on: null, y: (R.L - GROUND_LEVEL) * FLOOR_H };
    if (t >= 1) return { x: nx, z: R.zEnd + Math.sign(R.zEnd - R.zStart) * 0.05, level: R.L + 1, on: null, y: (R.L + 1 - GROUND_LEVEL) * FLOOR_H };
    return { x: nx, z: nz, level: p.level, on: p.on, y: (R.L - GROUND_LEVEL + t) * FLOOR_H };
  }
  const L = p.level, up = run(L), down = run(L - 1), y = (L - GROUND_LEVEL) * FLOOR_H;
  if (up && inRun(up, nx, nz) && !inRun(up, p.x, p.z)) { if (Math.abs(p.z - up.zStart) < 0.8 && nx > up.x0 + r * 0.5 && nx < up.x1 - r * 0.5) return { x: nx, z: nz, level: L, on: L, y: (L - GROUND_LEVEL + along(up, nz)) * FLOOR_H }; return { ...p, y }; }
  if (down && inRun(down, nx, nz) && !inRun(down, p.x, p.z)) { if (Math.abs(p.z - down.zEnd) < 0.8 && nx > down.x0 + r * 0.5 && nx < down.x1 - r * 0.5) return { x: nx, z: nz, level: L, on: L - 1, y: (L - 1 - GROUND_LEVEL + along(down, nz)) * FLOOR_H }; return { ...p, y }; }
  if (!canStand(L, nx, nz, r)) { if (canStand(L, nx, p.z, r) && !inRun(up, nx, p.z) && !inRun(down, nx, p.z)) return { x: nx, z: p.z, level: L, on: null, y }; if (canStand(L, p.x, nz, r) && !inRun(up, p.x, nz) && !inRun(down, p.x, nz)) return { x: p.x, z: nz, level: L, on: null, y }; return { ...p, y }; }
  return { x: nx, z: nz, level: L, on: null, y };
}
/** Interior walls per level: [x0, z0, x1, z1] (axis-aligned). Gaps are doorways. */
export const WALLS = Object.freeze([
  // basement: theater (west), game room (east, south) and wine cellar (east, north)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9], [6, 0, 10.5, 0], [13, 0, 18, 0]],
  // ground: great room (west), kitchen (east, north), dining (east, south)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9], [6, 0, 10.5, 0], [13, 0, 18, 0]],
  // second: master suite (west), two bedrooms (east)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9], [6, 0, 10.5, 0], [13, 0, 18, 0]],
  // third: the Vault studio (west), the library lounge (east)
  [[-6, -9, -6, 2.5], [-6, 5, -6, 9], [6, -9, 6, 2.5], [6, 5, 6, 9]],
]);
export const ROOMS = Object.freeze([
  [{ name: 'THE THEATER', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE STAIR HALL', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE WINE CELLAR', x0: 6, x1: 18, z0: -9, z1: 0 }, { name: 'THE GAME ROOM', x0: 6, x1: 18, z0: 0, z1: 9 }],
  [{ name: 'THE GREAT ROOM', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE FOYER', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE KITCHEN', x0: 6, x1: 18, z0: -9, z1: 0 }, { name: 'THE DINING ROOM', x0: 6, x1: 18, z0: 0, z1: 9 }],
  [{ name: 'THE MASTER SUITE', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE LANDING', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE BLUE BEDROOM', x0: 6, x1: 18, z0: -9, z1: 0 }, { name: 'THE GOLD BEDROOM', x0: 6, x1: 18, z0: 0, z1: 9 }],
  [{ name: 'THE VAULT · STUDIO', x0: -18, x1: -6, z0: -9, z1: 9 }, { name: 'THE GALLERY', x0: -6, x1: 6, z0: -9, z1: 9 }, { name: 'THE LIBRARY LOUNGE', x0: 6, x1: 18, z0: -9, z1: 9 }],
]);
/** TVs: level, centre (x, y above the floor, z), facing (yaw of the screen's normal), size (w, h), video index. */
export const TVS = Object.freeze([
  { level: 0, x: -17.8, y: 2.6, z: 0, yaw: Math.PI / 2, w: 9, h: 3.9, v: 0, name: 'THE THEATER SCREEN' },
  { level: 0, x: 17.8, y: 2.1, z: 4.5, yaw: -Math.PI / 2, w: 2.6, h: 1.5, v: 3, name: 'GAME ROOM TV' },
  { level: 1, x: -17.8, y: 2.3, z: 0, yaw: Math.PI / 2, w: 3.6, h: 2.0, v: 1, name: 'GREAT ROOM TV' },
  { level: 1, x: 17.8, y: 2.2, z: -4.5, yaw: -Math.PI / 2, w: 2.2, h: 1.25, v: 2, name: 'KITCHEN TV' },
  { level: 2, x: -17.8, y: 2.2, z: 0, yaw: Math.PI / 2, w: 3.2, h: 1.8, v: 3, name: 'MASTER SUITE TV' },
  { level: 2, x: 17.8, y: 2.0, z: -4.5, yaw: -Math.PI / 2, w: 2.2, h: 1.25, v: 0, name: 'BLUE BEDROOM TV' },
  { level: 3, x: -17.8, y: 2.6, z: 0, yaw: Math.PI / 2, w: 3.6, h: 2.0, v: 2, name: 'THE VAULT · MAIN MONITOR' },
  { level: 3, x: 17.8, y: 2.3, z: 0, yaw: -Math.PI / 2, w: 3.2, h: 1.8, v: 1, name: 'LIBRARY TV' },
]);
export const DOOR = Object.freeze({ x: 0, z: 8.4, r: 2.2 }); // inside the front door (ground floor)

/** Can you stand at (x, z) on a level? (walls, the outer shell, and the stairwell opening) */
export function canStand(level, x, z, r = 0.35) {
  if (Math.abs(x) > W - r - T || Math.abs(z) > D - r - T) return false;
  for (const [x0, z0, x1, z1] of WALLS[level]) {
    const lx = Math.min(x0, x1) - T - r, hx = Math.max(x0, x1) + T + r, lz = Math.min(z0, z1) - T - r, hz = Math.max(z0, z1) + T + r;
    if (x > lx && x < hx && z > lz && z < hz) return false;
  }
  // the stairwell: its outer sides, and the rail between the two flights
  if (z < STAIR.zBottom && z > STAIR.zTop && (Math.abs(Math.abs(x) - STAIR.x1) < r + 0.1 || Math.abs(x) < r + 0.05)) return false;
  return true;
}
/** Where the stairs put you: on the run between `from` and `from + 1`, t = 0 at the bottom, 1 at the top. */
export function stairT(z) { return Math.min(1, Math.max(0, (STAIR.zBottom - z) / (STAIR.zBottom - STAIR.zTop))); }
export function inStair(x, z) { return Math.abs(x) < STAIR.x1 && z < STAIR.zBottom && z > STAIR.zTop; }
export function roomAt(level, x, z) { return ROOMS[level].find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null; }

/* ---------------- drawing ---------------- */
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });

// Original procedural materials. No external asset, network request or gameplay
// random source. Maps wrap at 2.4 m in house coordinates, independent of slabs.
const houseMaps=new Map(), houseContactMaps=[];
function houseSurface(kind) {
  if(houseMaps.has(kind))return houseMaps.get(kind);
  const n = 512, h = new Float32Array(n*n);
  const c = document.createElement('canvas'); c.width=c.height=n;
  const ctx=c.getContext('2d'), img=ctx.createImageData(n,n);
  const tau=2*Math.PI;
  const hash=(a,b)=>{let z=Math.imul(a+17,374761393)^Math.imul(b+101,668265263);z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967295;};
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const u=x/n,v=y/n,k=y*n+x, grain=hash(x,y)-.5;
    let base,relief,colors;
    if(kind!=='oak'){
      // Two-by-two honed limestone slabs. Fine organic veins and tight grout.
      const tx=u*2,ty=v*2, fx=tx%1,fy=ty%1;
      const edge=Math.min(fx,1-fx,fy,1-fy),joint=kind==='stone'?Math.max(0,1-edge/.006):0;
      const w=Math.sin(tau*(u*2+v+Math.sin(tau*v*2)*.17+Math.sin(tau*(u+v)*3)*.07+Math.sin(tau*(u*4-v*3))*.02));
      const vein=Math.pow(Math.max(0,1-Math.abs(w)),13);
      const clouds=Math.sin(tau*(u+v)*2)*Math.sin(tau*(u-v)*3)+.33*Math.cos(tau*(u*7-v*5));
      base=222+10*clouds-17*vein-40*joint+grain*7+(kind==='stone'?(hash(Math.floor(tx),Math.floor(ty))-.5)*10:0);
      colors=[base+8,base+4,base-7]; relief=.014*clouds-.03*joint+grain*.003;
    }else{
      // Eight staggered 30 cm oak courses. Grain runs along the boards.
      const row=Math.floor(v*8),fy=(v*8)%1,tx=(u*2+(row%2)*.5)%1;
      const edge=Math.min(fy,1-fy,tx*2,(1-tx)*2),joint=Math.max(0,1-edge/.012);
      const grainPhase=tau*(v*88+Math.sin(tau*u*3+row)*.25+Math.sin(tau*u*9)*.06);
      const pores=Math.sin(grainPhase)*.8+.2*Math.sin(grainPhase*2);
      const tone=hash(row,Math.floor((u*2+(row%2)*.5)%2));
      base=109+22*tone+pores*9-35*joint+grain*8; colors=[base+30,base,base-30];
      relief=pores*.006-.04*joint+grain*.002;
    }
    const o=k*4; img.data[o]=colors[0];img.data[o+1]=colors[1];img.data[o+2]=colors[2];img.data[o+3]=255;h[k]=relief;
  }
  ctx.putImageData(img,0,0);
  const normal=document.createElement('canvas');normal.width=normal.height=n;
  const nc=normal.getContext('2d'),ni=nc.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4,dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*3,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*3,len=Math.hypot(dx,dy,1);
    ni.data[i]=128-127*dx/len;ni.data[i+1]=128+127*dy/len;ni.data[i+2]=128+127/len;ni.data[i+3]=255;
  }
  nc.putImageData(ni,0,0);
  const tex=(canvas,srgb)=>{const t=new THREE.CanvasTexture(canvas);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;};
  const result={map:tex(c,true),normalMap:tex(normal,false),roughness:kind==='oak'?.57:.48,metalness:0};houseMaps.set(kind,result);return result;
}
// Static floor contact occlusion from real room boundaries and representative
// furniture footprints. This modulates indirect light only; no dynamic shadows
// or ray-traced GI are implied. Baked at 7 cm/texel in house coordinates.
function floorContact(level){
  if(houseContactMaps[level])return houseContactMaps[level];
  const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
  const X=x=>(x+W)*c.width/(2*W),Z=z=>(z+D)*c.height/(2*D);
  const boundaries=[[-W,-D,W,-D],[-W,D,W,D],[-W,-D,-W,D],[W,-D,W,D],...WALLS[level],[-STAIR.x1,STAIR.zTop,-STAIR.x1,STAIR.zBottom],[STAIR.x1,STAIR.zTop,STAIR.x1,STAIR.zBottom]];
  ctx.lineCap='round';
  for(const [width,alpha] of [[.95,.13],[.50,.19],[.26,.28]]){
    ctx.strokeStyle=`rgba(0,0,0,${alpha})`;ctx.lineWidth=width*c.width/(2*W);
    for(const [x0,z0,x1,z1] of boundaries){ctx.beginPath();ctx.moveTo(X(x0),Z(z0));ctx.lineTo(X(x1),Z(z1));ctx.stroke();}
  }
  // Foyer pedestal, kitchen island, beds and library couch; all static.
  const contacts=[[[12,4.5,1.4,.8]],[[0,5.2,.24,.24],[12,-4.5,2.18,.74]], [[-14,-5.5,1.1,1.2],[12,-5.5,1.1,1.2],[12,6.5,1.1,1.2]], [[12,0,.55,2],[-14.5,0,2.25,.8]]][level];
  for(const [x,z,a,b] of contacts){for(const [extra,opacity] of [[.25,.10],[.12,.17],[0,.25]]){ctx.fillStyle=`rgba(0,0,0,${opacity})`;ctx.beginPath();ctx.ellipse(X(x),Z(z),Math.max(1,(a+extra)*c.width/(2*W)),Math.max(1,(b+extra)*c.height/(2*D)),0,0,2*Math.PI);ctx.fill();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.channel=1;t.anisotropy=2;houseContactMaps[level]=t;return t;
}
function slabUV(mesh, worldMap = true) {
  const a=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,n=mesh.geometry.attributes.normal;
  for(let i=0;i<a.count;i++)if(worldMap&&n.getY(i)>.9)uv.setXY(i,(mesh.position.x+a.getX(i))/2.4,-(mesh.position.z+a.getZ(i))/2.4);
  uv.needsUpdate=true;
  const ao=new Float32Array(a.count*2);
  for(let i=0;i<a.count;i++){ao[i*2]=(mesh.position.x+a.getX(i)+W)/(2*W);ao[i*2+1]=1-(mesh.position.z+a.getZ(i)+D)/(2*D);}
  mesh.geometry.setAttribute('uv1',new THREE.BufferAttribute(ao,2));
}
// Batch small architectural details with shared unit geometry; each instance
// has its own physical dimensions. No fittings change the navigable walls.
function detailBoxes(g,rows,mat,name) {
  if(!rows.length)return;
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,rows.length),o=new THREE.Object3D();
  rows.forEach(([x,y,z,w,h,d],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.name=name;g.add(mesh);
}
/** Conservative static occlusion: basement rack bounds must project through
 * the ONLY ground-floor opening to be visible from above. Corner projections
 * of the convex bound bracket every ray; if their AABB misses the hole, the
 * opaque floor blocks every bottle/foil. No view-dependent popping by guess. */
export function basementRackVisible(x,y,z){
  if(y<=.02)return true;
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(const bx of [6,18])for(const by of [-5.4,-1.8])for(const bz of [-8.7,-8.0]){
    const t=y/(y-by),px=x+(bx-x)*t,pz=z+(bz-z)*t;
    x0=Math.min(x0,px);x1=Math.max(x1,px);z0=Math.min(z0,pz);z1=Math.max(z1,pz);
  }
  const h=run(0);
  return x1>=h.x0-.02&&x0<=h.x1+.02&&z1>=STAIR.zTop-.02&&z0<=STAIR.zBottom+.02;
}
/** Build the interior. Returns { root, levels: [Group], tvs: [{...TV, screen, corners(world)}], doorLight }. */
export function buildHouse(e, { detail = false } = {}) {
  const root = new THREE.Group(), levels = [], tvs = [], accent = new THREE.Color(e.accent || '#d4a54a');
  const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; g.add(b); return b; };
  const oak = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#6b4526'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#5d3b1f' : '#74502d'; x.fillRect(0, i * 16, w, 15); } for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`; x.fillRect(Math.random() * w, Math.random() * h, 12, 1); } }, [10, 5]), roughness: 0.45 });
  const marble = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#ece8df'; x.fillRect(0, 0, w, h); for (let k = 0; k < 50; k++) { x.strokeStyle = `rgba(120,110,95,${0.08 + Math.random() * 0.12})`; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); x.moveTo(Math.random() * w, 0); for (let y = 0; y < h; y += 40) x.lineTo(Math.random() * w, y); x.stroke(); } }, [6, 3]), roughness: 0.15, metalness: 0.05 });
  const carpet = M(0x2b1d3a, { roughness: 1 }), concrete = M(0x3a3a40, { roughness: 0.9 });
  const wallM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#e7e1d4'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8d0bf'; for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 2, h); }, [8, 1]), roughness: 0.85 });
  const darkWall = M(0x1c1c22, { roughness: 0.95 }), gold = M(accent, { metalness: 0.9, roughness: 0.25 }), black = M(0x0c0c0f, { roughness: 0.4 }), leather = M(0x3a2418, { roughness: 0.55 }), white = M(0xf4f1ea, { roughness: 0.5 });
  const win = new THREE.MeshStandardMaterial({ color: 0x9cc4e4, emissive: 0x9cc4e4, emissiveIntensity: 0.9, roughness: 0.1 });
  // Let the compact tier use the complete legacy pipeline. Desktop textures
  // are created only when entering an interior, not at startup.
  const stoneFloor = detail ? new THREE.MeshStandardMaterial(houseSurface('stone')) : marble;
  const oakFloor = detail ? new THREE.MeshStandardMaterial(houseSurface('oak')) : oak;
  const counterStone = detail ? new THREE.MeshStandardMaterial(houseSurface('counter')) : marble;
  const ceiling = detail ? M(0xe8e3d8,{roughness:.94}) : null;
  const trim = detail ? M(0x8a7157,{roughness:.65}) : null, frameMat=detail?M(0xd7cbb8,{roughness:.72}):null;
  const brass = detail?M(0x977340,{metalness:.65,roughness:.42}):null;
  const milk = detail?M(0xeee1c5,{roughness:.5,emissive:0xe8cb8e,emissiveIntensity:.65}):null;
  if(detail){darkWall.color.set(0x47403c);wallM.map=null;wallM.color.set(0xddd4bf); win.color.set(0x96a8b0);win.emissiveIntensity=.18;win.roughness=.33;}
  const floors = [concrete, stoneFloor, oakFloor, oakFloor];
  for (let L = 0; L < LEVELS; L++) {
    const g = new THREE.Group(); g.position.y = (L - GROUND_LEVEL) * FLOOR_H; root.add(g); levels.push(g);
    const wm = L === 0 ? darkWall : wallM;
    // the floor, with the opening over the flight that comes up from below
    const f = detail?floors[L].clone():floors[L], hole = run(L - 1), trimRows=[], frameRows=[], railRows=[];
    if(detail){f.aoMap=floorContact(L);f.aoMapIntensity=.85;}
    const slab = (w,d,x,z) => {
      const b=box(g,w,.3,d,f,x,-.15,z);
      if(detail){
        slabUV(b,L>0);
        // Floor underside is plaster, not a glossy inverted floor.
        const underside=new THREE.Mesh(new THREE.PlaneGeometry(w,d),ceiling);
        underside.rotation.x=Math.PI/2;underside.position.set(x,-.301,z);g.add(underside);
      }
    };
    const base=(x0,z0,x1,z1,both=true)=>{
      if(!detail)return;const dx=x1-x0,dz=z1-z0,vertical=Math.abs(dz)>Math.abs(dx),len=Math.hypot(dx,dz);
      for(const k of both?[-1,1]:[1])trimRows.push([(x0+x1)/2+(vertical?k*.145:0),.085,(z0+z1)/2+(!vertical?k*.145:0),vertical?.04:len,.17,vertical?len:.04]);
      if(L===1&&len>1.7){
        const count=Math.max(1,Math.round(len/2.05)),span=len/count;
        for(const k of [-1,1]){
          const pos=(t,y,w,h)=>[(x0+dx*t)+(vertical?k*.146:0),y,(z0+dz*t)+(!vertical?k*.146:0),vertical?.035:w,h,vertical?w:.035];
          frameRows.push(pos(.5,1.12,len,.075));
          for(let j=0;j<count;j++){const t=(j+.5)/count,m=span-.2;frameRows.push(pos(t,.26,m,.045),pos(t,.99,m,.045),pos(t-(m/len)/2,.625,.045,.73),pos(t+(m/len)/2,.625,.045,.73));}
        }
      }
    };
    if (!hole) slab(2*W,2*D,0,0);
    else { const hx0 = hole.x0, hx1 = hole.x1, hz0 = STAIR.zTop, hz1 = STAIR.zBottom;
      slab(hx0+W,2*D,(-W+hx0)/2,0); slab(W-hx1,2*D,(W+hx1)/2,0);
      slab(hx1-hx0,D-hz1,(hx0+hx1)/2,(D+hz1)/2); slab(hx1-hx0,D+hz0,(hx0+hx1)/2,(-D+hz0)/2); }
    // ceiling (the next floor's underside)
    box(g, 2 * W, 0.2, 2 * D, M(0xf2efe8, { roughness: 0.9 }), 0, FLOOR_H - 0.45, 0).visible = L === LEVELS - 1;
    // outer walls with windows (none in the basement), the front door on the ground floor
    for (const s of [-1, 1]) { box(g, 2 * W, FLOOR_H, T, wm, 0, FLOOR_H / 2 - 0.15, s * D); box(g, T, FLOOR_H, 2 * D, wm, s * W, FLOOR_H / 2 - 0.15, 0); }
    if(detail){
      for(const s of [-1,1]){
        trimRows.push([s*(W-.145),.085,0,.04,.17,2*D]);
        if(L===1&&s===1){for(const side of [-1,1])trimRows.push([side*(W+1.65)/2,.085,s*(D-.145),W-1.65,.17,.04]);}
        else trimRows.push([0,.085,s*(D-.145),2*W,.17,.04]);
      }
    }
    if (L > 0) for (const s of [-1, 1]) for (let x = -15; x <= 15; x += 3.75) { if (L === 1 && s > 0 && Math.abs(x) < 4) continue; box(g, 1.6, 2.5, 0.08, win, x, 2.6, s * (D - 0.16));
      if(detail){const z=s*(D-.255);for(const k of [-1,1]){frameRows.push([x+k*.82,2.6,z,.10,2.65,.13],[x,2.6+k*1.29,z,1.74,.11,.13]);}frameRows.push([x,2.6,z,.055,2.5,.09],[x,2.6,z,1.6,.055,.09],[x,1.255,z,1.88,.12,.34]);}
    }
    if (L === 1) { box(g, 3.2, 3.8, 0.12, M(0x2a1a10, { roughness: 0.4 }), 0, 1.9, D - 0.2); box(g, 0.2, 0.2, 0.2, gold, 1.2, 1.9, D - 0.32); }
    // interior walls
    for (const [x0, z0, x1, z1] of WALLS[L]) { const len = Math.hypot(x1 - x0, z1 - z0), b = box(g, x0 === x1 ? T : len, FLOOR_H, x0 === x1 ? len : T, wm, (x0 + x1) / 2, FLOOR_H / 2 - 0.15, (z0 + z1) / 2); void b; base(x0,z0,x1,z1); }
    if(detail){if(L===1){for(const s of [-1,1])frameRows.push([s*1.65,1.91,D-.26,.12,3.86,.14]);frameRows.push([0,3.84,D-.26,3.42,.13,.14]);}detailBoxes(g,trimRows,trim,'House baseboards');detailBoxes(g,frameRows,frameMat,'House window and door joinery');}
    // the flight up from this floor: treads, a gold rail on its open side
    const R = run(L);
    if (R) { const n = 20, cx = (R.x0 + R.x1) / 2, wd = R.x1 - R.x0 - 0.15; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, z = R.zStart + (R.zEnd - R.zStart) * t; box(g, wd, detail?FLOOR_H/n+.008:.18, 0.42, L === 0 ? concrete : counterStone, cx, t * FLOOR_H - (detail?(FLOOR_H/n+.008)/2:.09), z);
      if(detail&&k%2===0)railRows.push([R.x0===0?.05:-.05,t*FLOOR_H+.47,z,.045,.94,.045]); }
      const len = Math.hypot(STAIR.zBottom - STAIR.zTop, FLOOR_H), rail = box(g, 0.07, 0.07, len, gold, R.x0 === 0 ? 0.05 : -0.05, FLOOR_H / 2 + 0.95, (STAIR.zBottom + STAIR.zTop) / 2); rail.rotation.x = Math.sign(R.zStart - R.zEnd) * Math.atan2(FLOOR_H, STAIR.zBottom - STAIR.zTop);
      if(detail){const support=box(g,wd-.04,.23,len,ceiling,cx,FLOOR_H/2-.36,(STAIR.zBottom+STAIR.zTop)/2);support.rotation.x=rail.rotation.x;} }
    // the balustrade around the opening (its sides and far end) and the stairwell's outer walls
    if (hole) { const bx = (hole.x0 + hole.x1) / 2;
      if(detail){
        const d=STAIR.zBottom-STAIR.zTop,mid=(STAIR.zBottom+STAIR.zTop)/2;
        for(const x of [hole.x0,hole.x1]){
          railRows.push([x,.98,mid,.09,.075,d],[x,.13,mid,.06,.065,d]);
          for(let z=STAIR.zTop+.12;z<STAIR.zBottom;z+=.25)railRows.push([x,.54,z,.039,.86,.039]);
        }
        railRows.push([bx,.98,hole.zStart,hole.x1-hole.x0,.075,.09],[bx,.13,hole.zStart,hole.x1-hole.x0,.065,.06]);
        for(let x=hole.x0+.12;x<hole.x1;x+=.25)railRows.push([x,.54,hole.zStart,.039,.86,.039]);
      }else{ for (const x of [hole.x0, hole.x1]) box(g, 0.08, 1.0, STAIR.zBottom - STAIR.zTop, gold, x === 0 ? 0 : x, 0.5, (STAIR.zBottom + STAIR.zTop) / 2); box(g, hole.x1 - hole.x0, 1.0, 0.08, gold, bx, 0.5, hole.zStart); }
    }
    if(detail)detailBoxes(g,railRows,brass,'House stair and landing balusters');
    for (const sx of [-1, 1]) box(g, 0.12, FLOOR_H, STAIR.zBottom - STAIR.zTop, wm, sx * (STAIR.x1 + 0.06), FLOOR_H / 2 - 0.15, (STAIR.zBottom + STAIR.zTop) / 2);
    // lights: a chandelier per room
    for (const r of ROOMS[L]) { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; const l = new THREE.PointLight(L === 0 ? 0xffb35a : 0xfff1d6, detail?(L===0?(r.name==='THE WINE CELLAR'?62:28):42):(L === 0 ? 5 : 8), detail?12:16, detail?2:1.6); l.position.set(cx, FLOOR_H - 1.2, cz); g.add(l);
      if(detail){
        const body=new THREE.Mesh(new THREE.CylinderGeometry(.42,.56,.23,20),milk);body.position.copy(l.position);body.position.y+=.17;g.add(body);
        const rim=new THREE.Mesh(new THREE.CylinderGeometry(.58,.58,.07,20),brass);rim.position.set(cx,l.position.y+.31,cz);g.add(rim);
        const mount=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.85,8),brass);mount.position.set(cx,l.position.y+.76,cz);g.add(mount);
      }else{const c = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1d6 })); c.position.copy(l.position); g.add(c);} }
    levels[L].userData.furnish = (fn) => fn(g);
  }
  // ---- furniture, room by room ----
  // Upholstery: individually bevelled cushions, recessed legs and rounded arms.
  // Original geometric profiles, not a imported furniture model.
  const cushion = (g,w,h,d,x,y,z,mat,r=.085) => {
    r=Math.min(r,w/4,h/4,d/4);const hw=w/2-r,hh=h/2-r;
    const shape=new THREE.Shape();shape.moveTo(-hw,-hh);shape.lineTo(hw,-hh);shape.lineTo(hw,hh);shape.lineTo(-hw,hh);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:2,steps:1,curveSegments:1});geo.translate(0,0,-d/2+r);
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;
  };
  const seatLeather=detail?M(0x765037,{roughness:.66}):null;
  const sofa = (g, x, z, yaw, w = 3.6) => { const s = new THREE.Group();
    if(detail){
      cushion(s,w,.35,1.08,0,.30,0,leather);
      cushion(s,w-.12,.77,.25,0,.89,-.42,leather,.08);
      const seats=Math.max(2,Math.round(w/1.05)),sw=(w-.62)/seats;
      for(let i=0;i<seats;i++){const sx=-(w-.62)/2+sw*(i+.5);cushion(s,sw-.025,.18,.82,sx,.58,.05,seatLeather,.045);cushion(s,sw-.035,.53,.25,sx,.94,-.31,seatLeather,.065);}
      for(const sd of [-1,1]){cushion(s,.31,.59,1.08,sd*(w/2-.155),.63,0,leather,.075);for(const end of [-1,1])box(s,.12,.14,.12,black,sd*(w/2-.22),.07,end*.38);}
    }else {box(s, w, 0.5, 1.1, leather, 0, 0.45, 0); box(s, w, 0.8, 0.3, leather, 0, 0.9, -0.45); for (const sd of [-1, 1]) box(s, 0.3, 0.7, 1.1, leather, sd * (w / 2 - 0.15), 0.6, 0);}
    s.position.set(x,0,z);s.rotation.y=yaw;g.add(s);
  };
  const rug = (g, x, z, w, d, color) => {
    const textile=detail?canvasTex(128,128,(ctx,n)=>{const im=ctx.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,v=205+((x%4<2)===(y%4<2)?17:-14)+((Math.imul(x+1,11939)^Math.imul(y+9,11777))&7);im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}ctx.putImageData(im,0,0);},[Math.max(1,w*3),Math.max(1,d*3)]):null;
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(color, detail?{roughness:1,map:textile}:{roughness:1})); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z); g.add(r); };
  const bed = (g, x, z, yaw, color) => { const b = new THREE.Group(); box(b, 2.2, 0.5, 2.4, M(0x2a1a10), 0, 0.25, 0); box(b, 2.1, 0.3, 2.3, white, 0, 0.62, 0); box(b, 2.1, 0.12, 1.5, M(color), 0, 0.8, 0.35); box(b, 2.3, 1.4, 0.2, M(0x2a1a10), 0, 1.0, -1.25); for (const sd of [-1, 1]) box(b, 0.6, 0.18, 0.35, white, sd * 0.5, 0.85, -0.9); b.position.set(x, 0, z); b.rotation.y = yaw; g.add(b); };
  const shelves = (g, x, z, yaw, w = 4) => { const s = new THREE.Group(); const wood=M(0x4a2f1a); if(detail){const rows=[[0,1.8,-.18,w,3.6,.06]];for(const side of [-1,1])rows.push([side*(w/2-.035),1.8,0,.07,3.6,.4]);for(let r=0;r<6;r++)rows.push([0,.035+r*.7,0,w-.14,.07,.4]);detailBoxes(s,rows,wood,'House library shelf carcass');}else box(s,w,3.6,.4,wood,0,1.8,0); const cols = detail?[0x6f2b21,0x29455e,0x43513a,0x87704b,0x574c63,0x74514a]:[0x7c2d12, 0x1d4ed8, 0x15803d, 0xa16207, 0x6b21a8, 0xb91c1c]; if(detail){
    const books=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),M(0xffffff,{roughness:.78}),5*w*5),o=new THREE.Object3D(),c=new THREE.Color();for(let r=0;r<5;r++)for(let i=0;i<w*5;i++){const h=.45+Math.random()*.15;o.position.set(-w/2+.15+i*.19,.35+r*.7,.035);o.scale.set(.16,h,.30);o.updateMatrix();const k=r*w*5+i;books.setMatrixAt(k,o.matrix);books.setColorAt(k,c.set(cols[(i+r)%cols.length]));}books.instanceMatrix.needsUpdate=true;books.instanceColor.needsUpdate=true;books.computeBoundingSphere();books.name='House library books';s.add(books);
  }else for (let r = 0; r < 5; r++) for (let i = 0; i < w * 5; i++) { const bk = box(s, 0.16, 0.45 + Math.random() * 0.15, 0.3, M(cols[(i + r) % cols.length]), -w / 2 + 0.15 + i * 0.19, 0.35 + r * 0.7, 0.05); void bk; } s.position.set(x, 0, z); s.rotation.y = yaw; g.add(s); };
  const L0 = levels[0], L1 = levels[1], L2 = levels[2], L3 = levels[3];
  // basement: theater rows, the billiards table, wine racks
  for (let r = 0; r < 3; r++) sofa(L0, -10 + r * 2.4, -1, -Math.PI / 2, 5); for (let r = 0; r < 3; r++) sofa(L0, -10 + r * 2.4, 4.6, -Math.PI / 2, 3);
  rug(L0, -11, 1.5, 9, 14, 0x3b0d0d);
  const pt = new THREE.Group(); box(pt, 2.6, 0.25, 1.5, M(0x14532d, { roughness: 1 }), 0, 0.85, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(pt, 0.15, 0.8, 0.15, M(0x3b2412), sx * 1.15, 0.4, sz * 0.6); box(pt, 2.8, 0.12, 0.12, M(0x3b2412), 0, 1.0, 0.75); box(pt, 2.8, 0.12, 0.12, M(0x3b2412), 0, 1.0, -0.75); pt.position.set(12, 0, 4.5); L0.add(pt);
  const wineRacks=detail?new THREE.Group():null;if(wineRacks){wineRacks.name='House cellar static rack group';L0.add(wineRacks);}
  const bottleGeo=detail?new THREE.LatheGeometry([new THREE.Vector2(0,-.2),new THREE.Vector2(.042,-.2),new THREE.Vector2(.05,-.18),new THREE.Vector2(.05,.084),new THREE.Vector2(.021,.14),new THREE.Vector2(.021,.19),new THREE.Vector2(0,.19)],6):null;
  const capGeo=detail?new THREE.CylinderGeometry(.023,.023,.055,6):null,capMat=detail?M(0xffffff,{metalness:.25,roughness:.48}):null;
  const bottleMat=detail?M(0x49623c,{roughness:.33,metalness:0}):null;
  for (let i = 0; i < 5; i++) { const rack = new THREE.Group(); const wood=M(detail?0x81572e:0x3b2412); if(detail){
      const rows=[[-.23,1.7,0,.06,3.4,2.22]];for(const side of [-1,1])rows.push([0,1.7,side*1.075,.50,3.4,.07]);for(let r=0;r<9;r++)rows.push([0,.195+r*.4,0,.50,.065,2.08]);detailBoxes(rack,rows,wood,'House wine rack joinery');
      const bottle=new THREE.InstancedMesh(bottleGeo,bottleMat,72),caps=new THREE.InstancedMesh(capGeo,capMat,72),o=new THREE.Object3D(),color=new THREE.Color();o.rotation.z=-Math.PI/2;
      for(let r=0;r<8;r++)for(let k=0;k<9;k++){o.position.set(.025,.28+r*.4,-.88+k*.22);o.updateMatrix();bottle.setMatrixAt(r*9+k,o.matrix);o.position.x+=.17;o.updateMatrix();caps.setMatrixAt(r*9+k,o.matrix);caps.setColorAt(r*9+k,color.set([0x8d5137,0xc0a56c,0x636260,0x59363a][(r+k+i)%4]));}
      bottle.instanceMatrix.needsUpdate=true;bottle.computeBoundingSphere();bottle.name='House wine bottles';caps.instanceMatrix.needsUpdate=true;caps.instanceColor.needsUpdate=true;caps.computeBoundingSphere();caps.name='House wine foil collars';rack.add(bottle,caps);
    }else {box(rack,.5,3.4,4,wood,0,1.7,0);for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), M(0x1a2e1a, { metalness: 0.4, roughness: 0.2 })); bt.rotation.z = Math.PI / 2; bt.position.set(0.15, 0.3 + r * 0.4, -1.8 + k * 0.45); rack.add(bt); }} rack.position.set(detail?7.25+i*2.35:8+i*2.2,0,detail?-8.35:-4.5); rack.rotation.y=detail?-Math.PI/2:Math.PI/2; (wineRacks||L0).add(rack); }
  // ground: fireplace and sofas in the great room, the kitchen island, the dining table, the foyer's round table
  box(L1, 0.6, 2.2, 3.2, white, -17.5, 1.1, -5.5); box(L1, 0.2, 1.1, 1.8, black, -17.25, 0.75, -5.5); const fire = new THREE.PointLight(0xff8a3a, 4, 8); fire.position.set(-16.8, 0.9, -5.5); L1.add(fire);
  sofa(L1, -12, 0, -Math.PI / 2); sofa(L1, -14, 4.5, Math.PI); rug(L1, -13, 0, 7, 8, 0x1d3f8f);
  if(detail){box(L1,4.32,.90,1.48,trim,12,.45,-4.5);box(L1,4.5,.10,1.6,counterStone,12,.95,-4.5);}else box(L1, 4.5, 1.0, 1.6, marble, 12, 0.5, -4.5); for (let i = 0; i < 4; i++) box(L1, 0.4, 0.8, 0.4, black, 10.5 + i, 0.4, -3.2);
  box(L1, 5, 0.18, 0.7, M(0x9ca3af, { metalness: 0.8, roughness: 0.3 }), 12, 2.6, -8.6); box(L1, 6, 1.0, 0.7, white, 12, 0.5, -8.6);
  box(L1, 6, 0.12, 2.2, M(0x3b2412, { roughness: 0.3 }), 12, 0.85, 4.5); for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) box(L1, 0.5, 1.0, 0.5, leather, 9.6 + i * 0.95, 0.5, 4.5 + sd * 1.4);
  const ft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 32), counterStone); ft.position.set(0, 0.95, 5.2); L1.add(ft); box(L1, 0.3, 0.9, 0.3, gold, 0, 0.45, 5.2);
  const vase = detail?new THREE.Mesh(new THREE.LatheGeometry([[0,-.35],[.15,-.35],[.18,-.30],[.29,-.19],[.30,-.02],[.23,.12],[.12,.22],[.12,.31],[.15,.34],[.125,.34],[.105,.30],[.10,.23],[.21,.10],[.26,-.03],[.15,-.29],[0,-.32]].map(([x,y])=>new THREE.Vector2(x,y)),24),M(0x43544d,{roughness:.33,metalness:0})):new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.15, 0.7, 16), gold); vase.position.set(0, 1.35, 5.2); L1.add(vase);
  // second: the master bed and lounge, two bedrooms
  bed(L2, -14, -5.5, 0, 0x7c1d1d); sofa(L2, -11, 3, -Math.PI / 2, 3); rug(L2, -13, 0, 8, 12, 0x2b1d3a);
  bed(L2, 12, -5.5, 0, 0x1d3f8f); bed(L2, 12, 6.5, Math.PI, accent.getHex());
  // third: THE VAULT studio (desk, speakers, records) and the library lounge
  box(L3, 4.5, 0.9, 1.6, black, -14.5, 0.45, 0); box(L3, 4.2, 0.12, 1.4, M(0x2b2b30, { metalness: 0.6 }), -14.5, 0.95, 0);
  for (const sz of [-2.6, 2.6]) { box(L3, 0.8, 1.6, 0.8, black, -16.5, 0.8, sz); const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), M(0x3a3a40)); cone.rotation.z = Math.PI / 2; cone.position.set(-16.08, 1.1, sz); L3.add(cone); }
  for (let i = 0; i < 4; i++) { const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 24), black); rec.rotation.x = Math.PI / 2; rec.position.set(-9 + i * 0.4, 2.6, -8.85); L3.add(rec); }
  shelves(L3, 12, -8.6, 0); shelves(L3, 12, 8.6, Math.PI); sofa(L3, 12, 0, Math.PI / 2, 4); rug(L3, 12, 0, 7, 9, 0x3b2a12);
  // ---- the TVs ----
  for (const tv of TVS) {
    const g = levels[tv.level], set = new THREE.Group(); set.position.set(tv.x, tv.y, tv.z); set.rotation.y = tv.yaw; g.add(set);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(tv.w + 0.16, tv.h + 0.16, 0.1), black); set.add(frame);
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * tv.h / tv.w); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(tv.w, tv.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = 0.06; set.add(screen);
    tvs.push({ ...tv, set, screen, canvas: c, tex, glow: null });
  }
  root.userData = { levels, tvs };
  return { root, levels, tvs, wineRacks };
}

/** The idle picture on a TV: the mask, the title, an equalizer that moves. */
export function paintTV(tv, t, on) {
  const c = tv.canvas, x = c.getContext('2d'), w = c.width, h = c.height, v = DOOM_VIDEOS[tv.v % DOOM_VIDEOS.length];
  const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b0b10'); gr.addColorStop(1, '#1b1206'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.fillStyle = '#9ca3af'; const cx = w / 2, cy = h * 0.38, r = h * 0.2; // the metal face: a dome with eye slits
  x.beginPath(); x.ellipse(cx, cy, r * 0.8, r, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#111'; x.fillRect(cx - r * 0.55, cy - r * 0.25, r * 0.42, r * 0.14); x.fillRect(cx + r * 0.13, cy - r * 0.25, r * 0.42, r * 0.14); x.fillRect(cx - r * 0.35, cy + r * 0.35, r * 0.7, r * 0.1);
  x.fillStyle = '#d4a54a'; x.font = `900 ${Math.round(h * 0.11)}px Georgia`; x.textAlign = 'center'; x.fillText('MF DOOM', cx, h * 0.75);
  x.fillStyle = '#e5e7eb'; x.font = `700 ${Math.round(h * 0.06)}px system-ui`; x.fillText(on ? v.title : `${v.title} — E to turn it on`, cx, h * 0.86);
  for (let i = 0; i < 24; i++) { const bh = (Math.sin(t * 6 + i * 0.7) * 0.5 + 0.5) * (Math.sin(t * 2.3 + i) * 0.5 + 0.5) * h * 0.1; x.fillStyle = i % 2 ? '#d4a54a' : '#7c5a1e'; x.fillRect(w * 0.1 + i * w * 0.8 / 24, h * 0.97 - bh, w * 0.8 / 24 - 2, bh); }
  tv.tex.needsUpdate = true;
}

/** CSS matrix3d that maps a w × h element onto four screen points (top-left, top-right, bottom-right, bottom-left). */
export function homography(w, h, p) {
  const [p0, p1, p2, p3] = p;
  // solve for the projective map from the unit square to the quad, then scale by the element size
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-9) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + hh * p3.x, c = p0.x, d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + hh * p3.y, f = p0.y;
  // column-major matrix3d with x scaled by 1/w and y by 1/h
  return [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
}
