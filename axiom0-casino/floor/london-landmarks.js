/**
 * London set pieces for the Kansas City Werewolf: the Thames with drivable bridges, Elizabeth Tower (Big Ben)
 * and the Palace of Westminster, the London Eye, Nelson's Column and the Trafalgar Square fountains, the Tower
 * of London with its Yeoman Warders, Tower Bridge, St Paul's, the Shard, Shakespeare's Globe, red phone boxes.
 * Positions are real (WGS84); shapes are simplified, sizes are true to scale.
 */
import { SilhouetteDialogueCore, STANCE_STATES } from './truth-ave-silhouette.js';
import * as THREE from './three.module.js';
import { deckBounds, clearDecks, sourceLondonCrossings, sourceLondonFootbridges, sourceDeckBoxes } from './london-crossings.js';
import { labelSprite } from './truth-ave-atlas.js';
import { worldPBR, kitOn, QUALITY_LOW } from './kc-kit.js';
import { shop } from './stl-landmarks.js';
import { NIGHTMARES } from './london-nightmare-core.js';

// Thames centreline from Lambeth Bridge to past Tower Bridge.
export const THAMES = [[51.4935, -0.1228], [51.4990, -0.1222], [51.5009, -0.1219], [51.5045, -0.1214], [51.5065, -0.1200], [51.5085, -0.1165], [51.5092, -0.1110],
  [51.5096, -0.1045], [51.5096, -0.0985], [51.5091, -0.0930], [51.5080, -0.0877], [51.5070, -0.0812], [51.5057, -0.0754], [51.5046, -0.0690]];
export const BRIDGES = [
  { name: 'WESTMINSTER BRIDGE', lat: 51.50085, lon: -0.12185, along: 'x', color: 0x3f7f5a },
  { name: 'GOLDEN JUBILEE BRIDGES', lat: 51.50615, lon: -0.1203, along: 'z', color: 0xc8ccd2, foot: true },
  { name: 'WATERLOO BRIDGE', lat: 51.5086, lon: -0.1178, along: 'z', color: 0xb9b2a4 },
  { name: 'BLACKFRIARS BRIDGE', lat: 51.5096, lon: -0.1045, along: 'z', color: 0xa83a3a },
  { name: 'MILLENNIUM BRIDGE', lat: 51.5096, lon: -0.0985, along: 'z', color: 0xc8ccd2, foot: true },
  { name: 'SOUTHWARK BRIDGE', lat: 51.5091, lon: -0.0930, along: 'z', color: 0x7a8f5a },
  { name: 'LONDON BRIDGE', lat: 51.5080, lon: -0.0877, along: 'z', color: 0x9aa0a6 },
  { name: 'TOWER BRIDGE', lat: 51.5057, lon: -0.0754, along: 'z', color: 0x5b8fc7, tower: true },
];
const RIVER_W = 220;
/** Tube stations for the fast ride. unlock = the 0-based task index you must have reached to ride there. */
export const TUBES = [
  { name: 'COVENT GARDEN', lat: 51.51295, lon: -0.12435, unlock: 0 },
  { name: 'WESTMINSTER', lat: 51.50125, lon: -0.12545, unlock: 7 },
  { name: 'TOWER HILL', lat: 51.50985, lon: -0.07665, unlock: 5 },
];

// Original procedural clock artwork. Reference the real public landmark's restored
// opal glass, deep blue ironwork and gilt (UK Parliament, 2019); no photographic
// or third-party game texture. One mipmapped texture shared by all four dials.
function clockDial() {
  const size = QUALITY_LOW ? 256 : 512, c = document.createElement('canvas');
  c.width = c.height = size; const g = c.getContext('2d');
  g.scale(size / 512, size / 512); g.translate(256, 256);
  const navy = '#17354a', gilt = '#ba9147';
  const glass = g.createRadialGradient(-65, -75, 16, 0, 0, 257);
  glass.addColorStop(0, '#fff8e7'); glass.addColorStop(.72, '#f4e7ca'); glass.addColorStop(1, '#cabda3');
  g.fillStyle = glass; g.fillRect(-256, -256, 512, 512);
  const circle = (r, stroke, w) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); };
  circle(247, navy, 15); circle(235, gilt, 4); circle(218, navy, 4); circle(169, navy, 5); circle(163, gilt, 2);
  circle(124, navy, 3); circle(72, navy, 3); circle(24, navy, 4);
  // Simplified cast-iron glazing divisions, not an exact reproduction of the
  // historic 324-pane arrangement. The alternate pane tones remain subtle.
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, x = Math.cos(a), y = Math.sin(a);
    g.beginPath(); g.moveTo(x * 24, y * 24); g.lineTo(x * 163, y * 163);
    g.strokeStyle = navy; g.lineWidth = i % 2 ? 1.6 : 3; g.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30, x = Math.sin(a), y = -Math.cos(a);
    g.beginPath(); g.moveTo(x * 224, y * 224); g.lineTo(x * (i % 5 === 0 ? 238 : 232), y * (i % 5 === 0 ? 238 : 232));
    g.strokeStyle = navy; g.lineWidth = i % 5 === 0 ? 4 : 2; g.stroke();
  }
  g.font = 'bold 38px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = navy;
  const numerals = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  numerals.forEach((n, i) => { const a = i * Math.PI / 6; g.fillText(n, Math.sin(a) * 194, -Math.cos(a) * 194); });
  // An authored frozen cinematic time (11:55), not a live clock.
  function hand(a, r, w) {
    g.save(); g.rotate(a); g.fillStyle = navy; g.strokeStyle = gilt; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-w, 29); g.lineTo(-w * .75, -r * .66); g.lineTo(0, -r); g.lineTo(w * .75, -r * .66); g.lineTo(w, 29); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  hand((11 + 55/60) * Math.PI / 6, 138, 9); hand(55 * Math.PI / 30, 209, 6);
  g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fillStyle = gilt; g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = QUALITY_LOW ? 1 : 4; tex.name = 'london-clock-opal-art';
  return tex;
}

// Batch repeated stonework/ironwork into single meshes, rather than a draw
// per mullion. The visible relief stays inside the pre-existing tower collider.
function instanceParts(group, name, geometry, material, placements, origin) {
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length), o = new THREE.Object3D();
  mesh.name = name; mesh.position.set(origin.x, 0, origin.z);
  placements.forEach(([x,y,z,sx,sy,sz,ry=0], i) => {
    o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.rotation.set(0,ry,0); o.updateMatrix(); mesh.setMatrixAt(i,o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.receiveShadow = true;
  group.add(mesh); return mesh;
}

export function buildLondon(atlas, set) {
  const M = (lat, lon) => atlas.latLonToMeters(lat, lon), W = atlas.worldGroup, mats = atlas.mats;
  const stone = new THREE.MeshStandardMaterial({ color: 0xcdbf98, roughness: 0.82 }), portland = new THREE.MeshStandardMaterial({ color: 0xe4dfd2, roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.6, metalness: 0.3 }), gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.45 }), glass = mats.glassTower || new THREE.MeshStandardMaterial({ color: 0x9fb8c8, metalness: 0.8, roughness: 0.15 });
  if (kitOn('pbr')) { worldPBR(stone, 'limestone', { tile: 6 }); worldPBR(portland, 'limestone', { tile: 6 }); }
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; W.add(o); return o; };
  const cyl = (rt, rb, h, m, x, y, z, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = true; W.add(o); return o; };
  const solid = (x, z, hw, hd, h, tag) => { atlas.addCollider({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, maxY: h, tag }); atlas.keepClear.push({ minX: x - hw - 6, maxX: x + hw + 6, minZ: z - hd - 6, maxZ: z + hd + 6 }); };
  const sign = (text, color, x, y, z, size = 52, scale = 1.2) => { const s = labelSprite(text, color, size, scale); s.position.set(x, y, z); W.add(s); return s; };

  // --- The Thames: water quads along the centreline; walls except where a bridge crosses.
  const water = new THREE.MeshStandardMaterial({ color: 0x3d4a48, roughness: 0.12, metalness: 0.2, envMapIntensity: 1.2 });
  const bridgePts = BRIDGES.map((b) => ({ ...b, p: M(b.lat, b.lon) }));
  const deckLength = RIVER_W + 60;
  const sourceNames = new Set(['WATERLOO BRIDGE','GOLDEN JUBILEE BRIDGES','SOUTHWARK BRIDGE','TOWER BRIDGE','BLACKFRIARS BRIDGE','MILLENNIUM BRIDGE','LONDON BRIDGE','WESTMINSTER BRIDGE']);
  const legacyBridges = bridgePts.filter(b => !sourceNames.has(b.name));
  atlas.bridgeDecks = legacyBridges.map(b => deckBounds(b, deckLength));
  const sourceDeckMat = new THREE.MeshStandardMaterial({color:0x3a3d42,roughness:0.8});
  const sourceRails = new Map(bridgePts.filter(b=>sourceNames.has(b.name)).map(b=>[b.name,new THREE.MeshStandardMaterial({color:b.color,roughness:.5,metalness:.3})]));
  // Desktop composition only. Preserve the original compact/mobile silhouettes
  // and every sourced deck extent and clearance box. Group by 160m cell so
  // spatial culling does not submit miles of unseen bridge at once.
  const bridgeDetail = !QUALITY_LOW && !atlas.low && !globalThis.matchMedia?.('(pointer: coarse)')?.matches;
  const bridgeBatches = new Map(), sharedBridgeBox = bridgeDetail ? new THREE.BoxGeometry(1,1,1) : null;
  const placeBridge = (mat,x,y,z,w,h,d,yaw,kind,shadow) => {
    let cells=bridgeBatches.get(mat);
    if(!cells)bridgeBatches.set(mat,cells=new Map());
    const key=kind+':'+Math.floor(x/160)+':'+Math.floor(z/160);
    let cell=cells.get(key);
    if(!cell)cells.set(key,cell={kind,shadow,parts:[],origin:{x:Math.floor(x/160)*160,z:Math.floor(z/160)*160}});
    cell.parts.push([x-cell.origin.x,y,z-cell.origin.z,w,h,d,yaw]);
  };
  // An original architectural interpretation, not a surveyed reconstruction.
  // Iron railings retain their existing envelope but now admit views of the water.
  const openRails=new Set(['GOLDEN JUBILEE BRIDGES','MILLENNIUM BRIDGE','TOWER BRIDGE','WESTMINSTER BRIDGE','SOUTHWARK BRIDGE']);
  const railProfile=(mat,name,x,z,yaw,len)=>{
    const put=(offset,y,w,h,d)=>placeBridge(mat,x+Math.sin(yaw)*offset,y,z+Math.cos(yaw)*offset,w,h,d,yaw,'parapet',true);
    if(openRails.has(name)){
      put(0,.41,.40,.22,len);
      put(0,1.34,.24,.12,len);
      put(0,.75,.10,.065,len);
      const count=Math.max(1,Math.ceil(len/1.1));
      for(let j=0;j<count;j++)put((j+.5)*len/count-len/2,.91,j%4===0?.15:.07,.80,Math.min(.14,len/count*.5));
    }else{
      put(0,.80,.30,1.0,len);
      put(0,1.35,.40,.10,len);
      put(0,.37,.40,.14,len);
    }
  };
  // Roadways on the mapped structures are flattened to game level, not surveyed elevations.
  for (const row of [...sourceLondonCrossings,...sourceLondonFootbridges]) {
    const [,name,width,points]=row, footbridge=sourceLondonFootbridges.includes(row);
    for (let i=1;i<points.length;i++) {
      const a=M(points[i-1][1],points[i-1][0]), b=M(points[i][1],points[i][0]);
      const len=Math.hypot(b.x-a.x,b.z-a.z);
      if (len<1) continue;
      // The schematic water band also overlaps a short real ground approach at
      // Queen Street Place. Preserve its narrow source footprint, not a wider bank cut.
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2,yaw=Math.atan2(b.x-a.x,b.z-a.z);
      if(bridgeDetail)placeBridge(sourceDeckMat,x,width>9?.12:.055,z,width,width>9?.4:.03,len+1,yaw,'deck',false);
      else {
        const deck=box(width,width>9?.4:.03,len+1,sourceDeckMat,x,width>9?.12:.055,z);
        deck.rotation.y=yaw;deck.receiveShadow=true;deck.castShadow=false;
      }
      if ((width>9 || footbridge) && sourceRails.has(name)) {
        // Waterloo's mapped road ways are directed carriageways. Rail only
        // their outer (left) edges; Southwark's single centreline has both sides.
        const sides=name==='WATERLOO BRIDGE'?[1]:[-1,1];
        for(const side of sides) {
          const off=side*width/2,rx=x+Math.cos(yaw)*off,rz=z-Math.sin(yaw)*off;
          if(bridgeDetail)railProfile(sourceRails.get(name),name,rx,rz,yaw,len);
          else { const rail=box(.4,1.1,len,sourceRails.get(name),rx,.85,rz);rail.rotation.y=yaw; }
        }
      }
      atlas.bridgeDecks.push(...sourceDeckBoxes(a,b,width,name));
    }
  }
  for(const [mat,cells] of bridgeBatches)for(const [key,cell] of cells){
    const mesh=instanceParts(W,'london-source-'+key,sharedBridgeBox,mat,cell.parts,cell.origin);
    mesh.castShadow=cell.shadow;
    mesh.userData.sourceBridgeVisual=true;
  }
  // Reserve the complete deck and both landings before either building generator runs.
  for (const d of atlas.bridgeDecks) atlas.keepClear.push({
    minX:d.minX-4, maxX:d.maxX+4, minZ:d.minZ-4, maxZ:d.maxZ+4
  });
  for (let i = 0; i < THAMES.length - 1; i++) {
    const a = M(...THAMES[i]), b = M(...THAMES[i + 1]), dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_W, len + RIVER_W * 0.5), water); q.rotation.x = -Math.PI / 2; q.rotation.z = -Math.atan2(dx, dz);
    q.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2); W.add(q);
    atlas.keepClear.push({ minX: Math.min(a.x, b.x) - RIVER_W / 2, maxX: Math.max(a.x, b.x) + RIVER_W / 2, minZ: Math.min(a.z, b.z) - RIVER_W / 2, maxZ: Math.max(a.z, b.z) + RIVER_W / 2 });
    // short collider boxes along the segment, skipped where a bridge crosses
    const steps = Math.ceil(len / 40);
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, cx = a.x + dx * t, cz = a.z + dz * t;
      if (legacyBridges.some((bp) => Math.hypot(bp.p.x - cx, bp.p.z - cz) < 30)) continue;
      const hw = Math.abs(dx) > Math.abs(dz) ? 22 : RIVER_W / 2 - 8, hd = Math.abs(dx) > Math.abs(dz) ? RIVER_W / 2 - 8 : 22;
      const wall = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, maxY: 6, tag: 'RIVER_THAMES' };
      for (const piece of clearDecks(wall, atlas.bridgeDecks)) atlas.addCollider(piece);
    }
  }
  sign('RIVER THAMES', '#9fe8ff', M(51.5094, -0.1010).x, 6, M(51.5094, -0.1010).z, 64, 1.6);

  // --- Bridges: road decks at street level so you can drive or run across.
  for (const b of legacyBridges) {
    const len = deckLength, w = b.foot ? 6 : 22, deck = b.along === 'x' ? box(len, 0.4, w, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.8 }), b.p.x, 0.12, b.p.z) : box(w, 0.4, len, new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.8 }), b.p.x, 0.12, b.p.z);
    deck.receiveShadow = true; deck.castShadow = false;
    const rail = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.5, metalness: 0.3 });
    for (const s of [-1, 1]) b.along === 'x' ? box(len, 1.1, 0.4, rail, b.p.x, 0.85, b.p.z + s * w / 2) : box(0.4, 1.1, len, rail, b.p.x + s * w / 2, 0.85, b.p.z);
    if (!b.tower) sign(b.name, '#f5b942', b.p.x, 9, b.p.z, 44, 1.0);
  }

  for (const b of bridgePts.filter(b=>sourceNames.has(b.name))) {
    const point=[...sourceLondonCrossings,...sourceLondonFootbridges].filter(r=>r[1]===b.name && (r[2]>9 || b.foot)).flatMap(r=>r[3]).reduce((best,p)=> {
      const q=M(p[1],p[0]); return !best || Math.hypot(q.x-b.p.x,q.z-b.p.z)<Math.hypot(best.x-b.p.x,best.z-b.p.z)?q:best;
    },null);
    if (point && !b.tower) sign(b.name,'#f5b942',point.x,9,point.z,44,1);
  }

  // --- London Bridge: granite piers with lamp standards and a plaque, so it reads as a landmark, not a plain deck.
  { const granite = new THREE.MeshStandardMaterial({ color: 0x8d9094, roughness: 0.9 }), lampM = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 0.9 });
    const rows=sourceLondonCrossings.filter(r=>r[1]==='LONDON BRIDGE'&&r[2]>9);
    const points=rows.flatMap(r=>r[3].map(([lon,lat])=>M(lat,lon)));
    const south=points.reduce((a,b)=>a.z>b.z?a:b), north=points.reduce((a,b)=>a.z<b.z?a:b);
    const dx=north.x-south.x,dz=north.z-south.z,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
    for(const fraction of [.18,.39,.61,.82]) for(const side of [-1,1]) {
      const x=south.x+dx*fraction+side*uz*13,z=south.z+dz*fraction-side*ux*13;
      box(2.2,3.4,2.2,granite,x,1.7,z);box(1.4,.5,1.4,granite,x,3.7,z);
      box(.18,4.6,.18,granite,x,5.7,z);box(.6,.6,.6,lampM,x,8.3,z);
    }
    sign('Not the nursery rhyme one. The 1973 bridge. The old one is in Arizona.','#ffd38a',(south.x+north.x)/2,5.2,(south.z+north.z)/2,30,.8); }

  // --- Tube stations (roundel at street level). The game lets you ride only to a stage you have already reached.
  const tubes = TUBES.map((s) => { const p = M(s.lat, s.lon), ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.28, 8, 28), new THREE.MeshStandardMaterial({ color: 0xdc241f, emissive: 0x7a1010, emissiveIntensity: 0.8 })); ring.position.set(p.x, 3.2, p.z); W.add(ring);
    box(4.6, 0.5, 0.3, new THREE.MeshStandardMaterial({ color: 0x1c4f9c, emissive: 0x0b2a5c, emissiveIntensity: 0.7 }), p.x, 3.2, p.z); sign(s.name + ' · UNDERGROUND', '#9fe8ff', p.x, 5.6, p.z, 34, 0.9);
    atlas.keepClear.push({ x: p.x, z: p.z, r: 8 }); return { ...s, x: p.x, z: p.z }; });

  // --- Tower Bridge: two Gothic towers, high walkways, blue suspension chains.
  { const blue = new THREE.MeshStandardMaterial({ color: 0x5b8fc7, roughness: 0.45, metalness: 0.4 });
    // The two short building_passage ways locate the tower openings. Use the
    // actual road tangent to orient the original Gothic towers and collision piers.
    const passages=sourceLondonCrossings.filter(r=>[153173956,153173957].includes(r[0]));
    const towers=passages.map(([, , ,points])=>{
      const a=M(points[0][1],points[0][0]), b=M(points.at(-1)[1],points.at(-1)[0]);
      return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
    });
    const tb={x:(towers[0].x+towers[1].x)/2,z:(towers[0].z+towers[1].z)/2,yaw:towers[0].yaw};
    const oriented=(w,h,d,mat,x,y,z,yaw)=>{const mesh=box(w,h,d,mat,x,y,z);mesh.rotation.y=yaw;return mesh;};
    const towerTrim = [], towerWindows = [], towerRoof = bridgeDetail ? new THREE.MeshStandardMaterial({color:0x454c51,roughness:.73,metalness:.03}) : null;
    const addFace=(list,x,z,yaw,fx,fz,y,w,h,d,angle=0)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw);
      list.push([x-tb.x+fx*c+fz*s,y,z-tb.z-fx*s+fz*c,w,h,d,yaw+angle]);
    };
    for(const t of towers) {
      for(const side of [-1,1]) {
        const x=t.x+side*15*Math.cos(t.yaw),z=t.z-side*15*Math.sin(t.yaw);
        oriented(8,44,18,stone,x,22,z,t.yaw);
        const hw=4*Math.abs(Math.cos(t.yaw))+9*Math.abs(Math.sin(t.yaw)),hd=4*Math.abs(Math.sin(t.yaw))+9*Math.abs(Math.cos(t.yaw));
        atlas.addCollider({minX:x-hw,maxX:x+hw,minZ:z-hd,maxZ:z+hd,maxY:44,tag:'TOWER_BRIDGE_PIER'});
        cyl(.1,2.6,20,bridgeDetail?towerRoof:stone,x,54,z,4);
        if(bridgeDetail){
          // Slightly raised courses, buttresses and deep-tone lancets, kept
          // to the existing pier envelope plus a shallow visual skin.
          for(const y of [3.0,12,23,34,43.4]){
            addFace(towerTrim,x,z,t.yaw,0,0,y,8.12,.25,18.12);
          }
          for(const face of [-1,1]){
            for(const fz of [-7.8,7.8])addFace(towerTrim,x,z,t.yaw,face*4.022,fz,20, .10,39,.42);
            for(const fx of [-3.35,3.35])addFace(towerTrim,x,z,t.yaw,fx,face*9.022,20,.42,39,.1);
            for(const y of [8,18,29,39]){
              for(const fz of [-4.5,0,4.5])addFace(towerWindows,x,z,t.yaw,face*4.065,fz,y,1.0,3.3,1,face*Math.PI/2);
              for(const fx of [-1.75,1.75])addFace(towerWindows,x,z,t.yaw,fx,face*9.065,y,.85,3.0,1,face>0?0:Math.PI);
            }
          }
          // Turret collar and roof base are distinct geometry.
          addFace(towerTrim,x,z,t.yaw,0,0,44.1,5.5,.6,5.5);
        }
      }
      oriented(38,14,18,stone,t.x,37,t.z,t.yaw);oriented(20,10,14,stone,t.x,49,t.z,t.yaw);
    }
    if(bridgeDetail){
      const trimMat=new THREE.MeshStandardMaterial({color:0xc5b796,roughness:.91,metalness:0});
      const recessMat=new THREE.MeshStandardMaterial({color:0x28323a,roughness:.78,metalness:.08,side:THREE.DoubleSide});
      const lancet=new THREE.Shape();
      lancet.moveTo(-.5,-.5);lancet.lineTo(.5,-.5);lancet.lineTo(.5,.09);
      lancet.quadraticCurveTo(.45,.31,0,.5);lancet.quadraticCurveTo(-.45,.31,-.5,.09);lancet.closePath();
      instanceParts(W,'london-tower-bridge-coursework',new THREE.BoxGeometry(1,1,1),trimMat,towerTrim,tb);
      instanceParts(W,'london-tower-bridge-lancets',new THREE.ShapeGeometry(lancet,4),recessMat,towerWindows,tb);
    }
    const span=Math.hypot(towers[1].x-towers[0].x,towers[1].z-towers[0].z);
    for(const dx of [-5,5]) oriented(3,4,span,blue,tb.x+dx*Math.cos(tb.yaw),44,tb.z-dx*Math.sin(tb.yaw),tb.yaw);
    for(const side of [-1,1]) {const ch=oriented(1.2,1.2,90,blue,tb.x+side*115*Math.sin(tb.yaw),30,tb.z+side*115*Math.cos(tb.yaw),tb.yaw);ch.rotation.x=side*.42;}
    sign('TOWER BRIDGE · 1894','#9fd0ff',tb.x,66,tb.z,56,1.4); }

  // --- Palace of Westminster, Elizabeth Tower (Big Ben) and Victoria Tower.
  let clockFace;
  { const et = M(51.50072, -0.12462), pal = M(51.4995, -0.1250), vt = M(51.4984, -0.1253);
    box(60, 30, 265, stone, pal.x - 18, 15, pal.z); solid(pal.x - 18, pal.z, 30, 132, 30, 'PALACE_OF_WESTMINSTER');
    for (let k = -6; k <= 6; k++) cyl(0.2, 1.4, 9, stone, pal.x + 13, 34, pal.z + k * 20, 4);
    box(12, 61, 12, stone, et.x, 30.5, et.z); box(14, 14, 14, stone, et.x, 66, et.z); cyl(0.2, 9, 22, dark, et.x, 84, et.z, 4).rotation.y = Math.PI / 4;
    const dial = clockDial();
    clockFace = new THREE.MeshStandardMaterial({ color: 0xffffff, map: dial, emissiveMap: dial, emissive: 0xfff2d4, emissiveIntensity: 0.5, roughness: 0.42, metalness: 0 });
    const sides = [[0,1,0],[0,-1,Math.PI],[1,0,Math.PI/2],[-1,0,-Math.PI/2]];
    const faces = sides.map(([nx,nz,ry]) => [nx * 7.05,66,nz * 7.05,1,1,1,ry]);
    instanceParts(W,'london-clock-dials',new THREE.CircleGeometry(3.5,48),clockFace,faces,et);
    instanceParts(W,'london-clock-bezels',new THREE.TorusGeometry(3.6,.24,8,48),gold,faces,et);
    const relief = [], recesses = [];
    // Stone cornices, corner pilasters and tall shadowed lancets. Dimensions are
    // compatible with the existing 12x12 shaft and 14x14 collision envelope.
    for (const [nx,nz,ry] of sides) {
      const part = (arr,u,y,depth,w,h,d) => arr.push([nx*depth+nz*u,y,nz*depth-nx*u,w,h,d,ry]);
      for (const h of [5,23,41,59,73]) part(relief,0,h,h===73?6.65:6.25,12.7,.55,.72);
      for (const u of [-5.55,5.55]) part(relief,u,31,6.1,.5,56,.6);
      for (const y of [14,32,50]) {
        part(recesses,0,y,6.025,1.8,7,.08);
        for (const u of [-1.02,1.02]) part(relief,u,y,6.12,.28,7.45,.34);
        part(relief,0,y-3.65,6.17,2.55,.25,.52);
        part(relief,0,y+3.65,6.13,2.2,.3,.36);
      }
      for (const u of [-5.25,5.25]) part(relief,u,66,6.72,.55,12,.52);
    }
    instanceParts(W,'london-tower-stone-relief',new THREE.BoxGeometry(1,1,1),stone,relief,et);
    const lancet = new THREE.Shape();
    lancet.moveTo(-.5,-.5); lancet.lineTo(.5,-.5); lancet.lineTo(.5,.20);
    lancet.quadraticCurveTo(.5,.35,0,.5); lancet.quadraticCurveTo(-.5,.35,-.5,.20); lancet.closePath();
    instanceParts(W,'london-tower-window-insets',new THREE.ShapeGeometry(lancet,6),dark,recesses,et);
    solid(et.x, et.z, 7, 7, 96, 'ELIZABETH_TOWER');
    box(23, 98, 23, stone, vt.x, 49, vt.z); solid(vt.x, vt.z, 12, 12, 98, 'VICTORIA_TOWER');
    sign('ELIZABETH TOWER · BIG BEN', '#f5d77b', et.x, 100, et.z, 60, 1.5); sign('HOUSES OF PARLIAMENT', '#e8edf5', pal.x - 18, 40, pal.z, 48, 1.1); }

  // --- The London Eye: 120 m wheel, 32 capsules, turning slowly (one turn takes about 30 minutes).
  const eye = new THREE.Group(); { const e = M(51.50330, -0.11953); eye.position.set(e.x + 6, 75, e.z); W.add(eye);
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, metalness: 0.6, roughness: 0.3 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(60, 0.9, 8, 96), white); rim.rotation.y = Math.PI / 2; eye.add(rim);
    for (let k = 0; k < 16; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 120, 4), white); sp.rotation.x = (k / 16) * Math.PI; eye.add(sp); }
    const capM = new THREE.MeshStandardMaterial({ color: 0xcfe7f5, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.8, emissive: 0x8fc8ff, emissiveIntensity: 0.25 });
    for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2, c = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 4.2, 4, 8), capM); c.rotation.z = Math.PI / 2; c.position.set(0, Math.cos(a) * 62, Math.sin(a) * 62); eye.add(c); }
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 82, 8), white); leg.position.set(e.x + 6 + s * 18, 38, e.z + 14); leg.rotation.x = -0.18; leg.rotation.z = s * 0.2; W.add(leg); }
    solid(e.x + 6, e.z, 22, 10, 14, 'LONDON_EYE_BASE'); sign('THE LONDON EYE', '#9fe8ff', e.x + 6, 142, e.z, 60, 1.5); }

  // --- Trafalgar Square: Nelson's Column, four lions, two fountains.
  { const t = M(51.50803, -0.12804); cyl(1.8, 2.2, 46, portland, t.x, 23 + 5, t.z); box(10, 10, 10, portland, t.x, 5, t.z); cyl(1.2, 1.2, 4.5, dark, t.x, 53.5, t.z, 10);
    for (const [ox, oz] of [[9, 9], [-9, 9], [9, -9], [-9, -9]]) box(2.4, 3, 6, dark, t.x + ox, 1.5, t.z + oz);
    solid(t.x, t.z, 12, 12, 10, 'NELSONS_COLUMN');
    const fw = new THREE.MeshStandardMaterial({ color: 0x5fa8c8, roughness: 0.05, metalness: 0.3, emissive: 0x1e4a5c, emissiveIntensity: 0.4 });
    for (const s of [-1, 1]) { const f = M(51.5081, -0.1281); const bx = f.x + s * 26; cyl(9, 9, 1, portland, bx, 0.5, f.z - 30, 32); cyl(8.4, 8.4, 0.2, fw, bx, 1.05, f.z - 30, 32); cyl(0.5, 0.9, 6, portland, bx, 3, f.z - 30, 12); }
    sign("TRAFALGAR SQUARE · NELSON'S COLUMN", '#f5b942', t.x, 60, t.z, 56, 1.3); }

  // --- The Tower of London: the White Tower inside its curtain wall, and the Yeoman Warders (Beefeaters).
  const warders = []; { const w = M(51.50812, -0.07595); box(36, 27, 32, portland, w.x, 13.5, w.z); solid(w.x, w.z, 18, 16, 27, 'WHITE_TOWER');
    for (const [ox, oz] of [[-18, -16], [18, -16], [-18, 16], [18, 16]]) { cyl(3.2, 3.2, 32, portland, w.x + ox, 16, w.z + oz, 12); const cup = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark); cup.position.set(w.x + ox, 32, w.z + oz); W.add(cup); }
    for (const [ox, oz, ww, dd] of [[0, -62, 124, 4], [0, 62, 124, 4], [-62, 0, 4, 124], [62, 0, 4, 124]]) { box(ww, 11, dd, stone, w.x + ox, 5.5, w.z + oz); }
    for (const [ox, oz] of [[-62, -62], [62, -62], [-62, 62], [62, 62]]) cyl(7, 7, 16, stone, w.x + ox, 8, w.z + oz, 14);
    const beef = new THREE.MeshStandardMaterial({ color: 0x1b2a5a, roughness: 0.7 }), redTrim = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.6 }), skin = new THREE.MeshStandardMaterial({ color: 0x8d5a3b, roughness: 0.8 });
    for (let k = 0; k < 6; k++) { const g = new THREE.Group(), a = (k / 6) * Math.PI * 2; g.position.set(w.x + Math.cos(a) * 38, 0, w.z + Math.sin(a) * 38);
      // A jointed silhouette (spine, head, shoulders) so SilhouetteDialogueCore can square up to the runner; the belt is the "voice light".
      const beltM = redTrim.clone(); beltM.emissive = new THREE.Color(0xc8102e); beltM.emissiveIntensity = 0.35;
      const spine = new THREE.Group(); spine.position.y = 0.3; g.add(spine);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 10), beef); body.position.y = 0.75; spine.add(body); const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 10), beltM); belt.position.y = 0.8; spine.add(belt);
      const headJ = new THREE.Group(); headJ.position.y = 1.7; spine.add(headJ); const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), skin); head.position.y = 0; headJ.add(head); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.32, 12), beef); hat.position.y = 0.32; headJ.add(hat);
      const sh = [-1, 1].map((sx) => { const j = new THREE.Group(); j.position.set(sx * 0.5, 1.4, 0); spine.add(j); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.8, 8), beef); arm.position.y = -0.35; j.add(arm); return j; });
      const core = new SilhouetteDialogueCore({ root: g, spine, head: headJ, leftShoulder: sh[0], rightShoulder: sh[1] }, beltM);
      W.add(g); warders.push({ g, a, r: 38, cx: w.x, cz: w.z, core }); }
    sign('THE TOWER OF LONDON · 1078', '#f5d77b', w.x, 44, w.z, 60, 1.5); sign('YEOMAN WARDERS · THE BEEFEATERS', '#ff6b6b', w.x, 8, w.z + 48, 40, 0.9); }

  // --- Horse Guards: two mounted sentries on the Whitehall side.
  { const h = M(51.5048, -0.1273), coat = new THREE.MeshStandardMaterial({ color: 0x9e1b22, roughness: 0.6 }), horseM = new THREE.MeshStandardMaterial({ color: 0x1d1713, roughness: 0.55 });
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(h.x + 6, 0, h.z + s * 7); g.rotation.y = Math.PI; const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.8, 4, 10), horseM); body.rotation.z = Math.PI / 2; body.position.y = 1.7; g.add(body);
      for (const [lx, lz] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.3, 6), horseM); leg.position.set(lx, 0.65, lz); g.add(leg); }
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.2, 8), horseM); neck.position.set(-1.25, 2.4, 0); neck.rotation.z = 0.6; g.add(neck);
      const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.1, 10), coat); rider.position.set(0, 2.85, 0); g.add(rider); const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), gold); helm.position.set(0, 3.55, 0); g.add(helm); W.add(g); }
    box(20, 14, 60, portland, h.x - 18, 7, h.z); solid(h.x - 18, h.z, 10, 30, 14, 'HORSE_GUARDS'); sign("HORSE GUARDS · THE KING'S LIFE GUARD", '#f5b942', h.x + 6, 9, h.z, 42, 1.0); }

  // --- St Paul's Cathedral, the Shard, Shakespeare's Globe.
  { const sp = M(51.51381, -0.09840); box(150, 28, 36, portland, sp.x, 14, sp.z); box(36, 28, 75, portland, sp.x, 14, sp.z); cyl(17, 17, 24, portland, sp.x, 40, sp.z, 32);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8c9590, metalness: 0.5, roughness: 0.45 })); dome.position.set(sp.x, 52, sp.z); W.add(dome);
    cyl(2.5, 3.5, 22, portland, sp.x, 80, sp.z, 12); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), gold); ball.position.set(sp.x, 92, sp.z); W.add(ball);
    for (const s of [-1, 1]) cyl(5, 5, 40, portland, sp.x - 70, 20, sp.z + s * 14, 12);
    solid(sp.x, sp.z, 75, 38, 60, 'ST_PAULS'); sign("ST PAUL'S CATHEDRAL", '#f5d77b', sp.x, 104, sp.z, 60, 1.5);
    const sh = M(51.50451, -0.08649), shard = new THREE.Mesh(new THREE.ConeGeometry(42, 306, 4, 1, true), glass); shard.position.set(sh.x, 153, sh.z); shard.rotation.y = Math.PI / 4; W.add(shard);
    solid(sh.x, sh.z, 30, 30, 306, 'THE_SHARD'); sign('THE SHARD · 310 M', '#9fe8ff', sh.x, 40, sh.z - 36, 56, 1.3);
    const gl = M(51.50808, -0.09719), globe = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 10, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.9, side: THREE.DoubleSide })); globe.position.set(gl.x, 5, gl.z); W.add(globe);
    const thatch = new THREE.Mesh(new THREE.CylinderGeometry(14, 17, 3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a6d3b, roughness: 1, side: THREE.DoubleSide })); thatch.position.set(gl.x, 11.5, gl.z); W.add(thatch);
    solid(gl.x, gl.z, 16, 16, 12, 'GLOBE_THEATRE'); sign("SHAKESPEARE'S GLOBE", '#f5b942', gl.x, 18, gl.z, 48, 1.1); }

  // --- Red phone boxes and post boxes near the stages.
  for (const [lat, lon] of [[51.5079, -0.1262], [51.5112, -0.1232], [51.5010, -0.1262], [51.5098, -0.0790], [51.5108, -0.1170], [51.5040, -0.1188]]) {
    const p = M(lat, lon); box(1.0, 2.5, 1.0, red, p.x, 1.25, p.z); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 12, 1, false, 0, Math.PI), red); top.rotation.z = Math.PI / 2; top.position.set(p.x, 2.6, p.z); W.add(top);
    cyl(0.32, 0.32, 1.4, red, p.x + 2.2, 0.7, p.z, 12); atlas.addCollider({ minX: p.x - 0.6, maxX: p.x + 2.6, minZ: p.z - 0.6, maxZ: p.z + 0.6, maxY: 2.6, tag: 'PHONE_BOX' }); }

  // Open ground for the Nine Nightmares: no building may stand in an arena.
  for (const n of NIGHTMARES) if (n.r < 900) { const p = M(n.lat, n.lon); atlas.keepClear.push({ x: p.x, z: p.z, r: n.kind === 'cart' ? 30 : 24 }); }

  const food = set.food.map((f) => { const p = M(f.lat, f.lon); shop(atlas, p, f); return { ...f, x: p.x, z: p.z, r: 11 }; });
  let t = 0, warderLast = -99;
  return {
    food, eye, warders, tubes,
    tick(camera, fogColor, lights) { t += 1 / 60; if (clockFace) clockFace.emissiveIntensity = .10 + .48 * lights; eye.rotation.x += (Math.PI * 2) / (30 * 60 * 60); // one turn in about 30 minutes
      for (const w of warders) { w.a += 0.0009; w.g.position.set(w.cx + Math.cos(w.a) * w.r, 0, w.cz + Math.sin(w.a) * w.r);
        const c = w.core; if (c.state === STANCE_STATES.IDLE_PATROL) { w.g.rotation.y = -w.a; c.springs.rootYaw.x = w.g.rotation.y; c.springs.rootYaw.v = 0; }
        c.update(1 / 60, camera.position, false, 0);
        if (c.state === STANCE_STATES.AGITATED_WARN) { if (!w.warned && t - (warderLast || -99) > 8) { w.warned = true; warderLast = t; window.dispatchEvent(new CustomEvent('warder-warn', { detail: { n: warders.indexOf(w) } })); } } else w.warned = false; } }, // within 6.5 m a Warder squares up to the runner; inside 1.6 m he leans in, chin down
  };
}
