/** ALES CIRCLE — things to look at. Every vehicle points down −z, like the camera. All of it is made here; no downloads. */
import { solo } from './motor-pool.js';
import { THREE, board, LOW } from './walk-kit.js';
import { buildHuman } from './truth-ave-humans.js';
const V = THREE.Vector3, std = (color, roughness = 0.7, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const M = { black: std(0x14151a, 0.6), rubber: std(0x111114, 0.92), chrome: std(0xb9bcc4, 0.25, { metalness: 0.8 }), glass: std(0x1a2530, 0.12, { metalness: 0.35 }), wood: std(0x4a3524, 0.85), bone: std(0xe6dcc4, 0.55), rust: std(0x6e3b22, 0.9), hide: std(0x241a17, 0.62), rope: std(0x8b7a58, 0.95) };
const put = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
/** A tube between two points: frames, legs, skids. */
const rod = (g, a, b, r, mat, r2 = r) => { const p = new V(...a), q = new V(...b), m = new THREE.Mesh(cyl(r2, r, p.distanceTo(q), 8), mat); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), q.clone().sub(p).normalize()); g.add(m); return m; };
/** A body from its side outline: [z, y] points, front at −z, rounded at the edges. */
function side(points, width, mat, bevel = 0.09) { const s = new THREE.Shape(); points.forEach(([z, y, cz, cy], i) => (i ? cz !== undefined ? s.quadraticCurveTo(-cz, cy, -z, y) : s.lineTo(-z, y) : s.moveTo(-z, y))); const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(Math.PI / 2); return new THREE.Mesh(g, mat); }
const wheel = (r, w) => { const g = new THREE.Group(), t = put(g, new THREE.TorusGeometry(r - w * 0.42, w * 0.45, 10, 22), M.rubber); t.rotation.y = Math.PI / 2; put(g, cyl(r * 0.62, r * 0.62, w * 0.6, 18), M.chrome, 0, 0, 0, 0, 0, Math.PI / 2); put(g, box(w * 0.7, r * 0.9, 0.05), M.black); return g; };
const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff1cf }), tailMat = new THREE.MeshBasicMaterial({ color: 0xa31410 });
function lights(g, x, y, front, back, reach = 70) { for (const s of [-1, 1]) { put(g, cyl(0.13, 0.15, 0.1, 16), lampMat, s * x, y, front, Math.PI / 2); put(g, box(0.16, 0.12, 0.04), tailMat, s * x, y, back); } const l = new THREE.SpotLight(0xffe7bd, 210, reach, 0.52, 0.65, 1.35); l.position.set(0, y + 0.25, front); l.target.position.set(0, -0.4, front - 24); g.add(l, l.target); g.userData.lamp = l;
  const q = new THREE.ConeGeometry(3.4, 15, 24, 6, true), p = q.attributes.position, k = []; for (let i = 0; i < p.count; i++) { const f = Math.max(0, (p.getY(i) + 7.5) / 15) ** 2 * 0.5; k.push(f, f * 0.9, f * 0.7); } q.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); // fades out before its open end
  const c = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); c.rotation.x = Math.PI / 2; c.position.set(0, y - 0.2, front - 7.5); g.add(c); g.userData.beam = c; }
const rolling = (g, list, r) => { g.userData.roll = (d) => { for (const w of list) w.rotation.x -= d / r; }; };

// Ales-only, deterministic hand-authored wet surfaces. No remote assets or gameplay RNG.
let wetSky, contact; const asphalts = new Map(), roadMaterials = new Map();
function nightProbe() {
  if (!wetSky) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const k = c.getContext('2d'), im = k.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const h = y / 63, dusk = Math.exp(-(((h - 0.48) / 0.23) ** 2)), cloud = 0.65 + 0.35 * Math.cos(x / 128 * Math.PI * 4 + h * 7), moon = Math.exp(-(((x - 104) / 10) ** 2) - ((y - 17) / 7) ** 2), i = (y * 128 + x) * 4;
      im.data.set([12 + 36 * dusk * cloud + 90 * moon, 15 + 43 * dusk * cloud + 107 * moon, 23 + 52 * dusk * cloud + 142 * moon, 255], i);
    }
    k.putImageData(im, 0, 0);
    wetSky = new THREE.CanvasTexture(c); wetSky.mapping = THREE.EquirectangularReflectionMapping; wetSky.colorSpace = THREE.SRGBColorSpace;
  }
  return wetSky;
}
function raster(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function mapTexture(c, srgb) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LOW ? 2 : 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** 8 x 14 metre tile, existing lane markings and road elevation retained.
 * Aggregate, worn edge paint and damp wheel paths are distinct from water films.
 * Roughness is linear (green channel), asphalt/paint are dielectrics. */
function wetAsphalt(detail) {
  if (asphalts.has(detail)) return asphalts.get(detail);
  const w = LOW ? 256 : 512, h = LOW ? 448 : 896, [a, ak] = raster(w, h), [r, rk] = raster(w, h), [b, bk] = raster(w, h);
  const al = ak.createImageData(w, h), rough = rk.createImageData(w, h), relief = detail ? bk.createImageData(w, h) : null;
  const tracks = Array.from({length:w}, (_,x) => Math.max(...[.15,.36,.64,.85].map(k=>Math.exp(-(((x/w-k)/.062)**2)))));
  let seed = 84917; const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, e = random(), f = random(), i = (y * w + x) * 4;
    const broad = Math.sin(6.283 * (2 * v + 3 * u)) * Math.cos(6.283 * (3 * v - 2 * u));
    const track = tracks[x];
    const wet = Math.max(0, Math.min(1, .43 + broad * .34 + track * .3));
    const aggregate = (e - .5) * 24 + (f > .94 ? 19 : 0), shade = 49 + aggregate - wet * 14 + broad * 5;
    const mark = ((u > 124 / 256 && u < 132 / 256 && v < 240 / 512) || (u > 8 / 256 && u < 13 / 256) || (u > 243 / 256 && u < 248 / 256)) && f > .035;
    const center = u > .45 && u < .55;
    al.data.set(mark ? (center ? [176 + aggregate, 151 + aggregate, 72 + aggregate, 255] : [167 + aggregate, 169 + aggregate, 163 + aggregate, 255]) : [shade, shade + 2, shade + 4, 255], i);
    const q = mark ? 110 + aggregate * .7 : 190 - wet * 119 + aggregate * 1.1, z = mark ? 145 + aggregate : 115 + aggregate * 2;
    rough.data.set([q, q, q, 255], i); if (relief) relief.data.set([z, z, z, 255], i);
  }
  ak.putImageData(al, 0, 0); rk.putImageData(rough, 0, 0); if (relief) bk.putImageData(relief, 0, 0);
  const t = { map: mapTexture(a, true), roughnessMap: mapTexture(r, false), bumpMap: detail ? mapTexture(b, false) : null }; asphalts.set(detail, t); return t;
}
export function wetRoad(from, to, wide = 8, detail = false) {
  const len = from - to, t = wetAsphalt(detail), local = {}, key = len + ':' + detail;
  let material = roadMaterials.get(key);
  if (!material) {
  // Per-mesh repeat objects; image data are shared across preview and playable chapter.
  for (const [key, tex] of Object.entries(t)) if (tex) { const c = tex.clone(); c.repeat.set(1, len / 14); c.needsUpdate = true; local[key] = c; }
  material = std(0xffffff, 1, { ...local, bumpScale: .017, metalness: 0, ...(detail ? { envMap: nightProbe(), envMapIntensity: .65 } : {}) }); roadMaterials.set(key, material);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, len), material);
  m.rotation.x = -Math.PI / 2; m.position.set(0, .02, (from + to) / 2); return m;
}
// Compact material batches: no 40 extra per-part draw calls for hinges and trim.
function boxes(g, mat, list) {
  const ps = [], ns = [], us = [];
  for (const [x,y,z,w,h,d] of list) {
    const geo = box(w,h,d).translate(x,y,z), q = geo.toNonIndexed();
    ps.push(...q.attributes.position.array); ns.push(...q.attributes.normal.array); us.push(...q.attributes.uv.array); geo.dispose(); q.dispose();
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(ps,3)); geo.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(us,2)); return put(g,geo,mat);
}
function rearPanel(g, x, paint) {
  const s = new THREE.Shape(), w=.79, h=1.15, r=.10;
  s.moveTo(-w/2+r,-h/2); s.lineTo(w/2-r,-h/2); s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r); s.lineTo(w/2,h/2-r); s.quadraticCurveTo(w/2,h/2,w/2-r,h/2); s.lineTo(-w/2+r,h/2); s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r); s.lineTo(-w/2,-h/2+r); s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
  return put(g,new THREE.ExtrudeGeometry(s,{depth:.025,bevelEnabled:true,bevelSize:.024,bevelThickness:.016,bevelSegments:2,curveSegments:5}),paint,x,1.22,2.59);
}
function truckContact(g) {
  if (!contact) {
    const [c,k] = raster(64,64), grd = k.createRadialGradient(32,32,5,32,32,31);
    grd.addColorStop(0,'rgba(0,0,0,.72)'); grd.addColorStop(.5,'rgba(0,0,0,.50)'); grd.addColorStop(1,'rgba(0,0,0,0)'); k.fillStyle=grd; k.fillRect(0,0,64,64); contact=new THREE.CanvasTexture(c);
  }
  const m = put(g,new THREE.PlaneGeometry(2.9,5.9),new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}),0,.034,0,-Math.PI/2); m.renderOrder=1;
}

export function panelTruck(color = 0x37505a, {wet = false} = {}) {
  const g = new THREE.Group(), paint = std(color, 0.46, { metalness: 0.12, ...(LOW || !wet ? {} : { envMap: nightProbe(), envMapIntensity: 1.1 }) }); g.add(side([[-2.5, 0.55], [-2.55, 1.05], [-2.3, 1.28, -2.55, 1.25], [-1.3, 1.38], [-0.85, 2.02, -1.2, 1.9], [-0.4, 2.12, -0.65, 2.1], [2.2, 2.12], [2.5, 1.8, 2.5, 2.1], [2.5, 0.55]], 1.9, paint));
  const ws = side([[-1.33, 1.42], [-0.96, 1.96], [-0.86, 1.98], [-1.16, 1.42]], 1.56, M.glass, 0.02); g.add(ws); for (const s of [-1, 1]) { put(g, box(0.03, 0.46, 0.7), M.glass, s * 0.955, 1.7, -0.55); const f = side([[-2.35, 0.5], [-2.3, 0.95, -2.42, 0.85], [-1.75, 1.08, -2.0, 1.08], [-1.1, 0.5, -1.15, 0.95]], 0.34, paint, 0.08); f.position.x = s * 0.95; g.add(f); const q = f.clone(); q.position.z = 3.35; g.add(q); put(g, box(0.05, 0.05, 0.16), M.chrome, s * 0.98, 1.3, -0.35); }
  for (let i = 0; i < 6; i++) put(g, box(1.1, 0.035, 0.04), M.chrome, 0, 0.72 + i * 0.085, -2.6); put(g, box(2.0, 0.14, 0.16), M.chrome, 0, 0.5, -2.68); put(g, box(2.0, 0.14, 0.14), M.chrome, 0, 0.5, 2.6); put(g, box(0.03, 1.2, 0.02), M.black, 0, 1.3, 2.6);
  const w = [[-0.88, -1.72], [0.88, -1.72], [-0.88, 1.63], [0.88, 1.63]].map(([x, z]) => { const q = wheel(0.4, 0.26); q.position.set(x, 0.4, z); g.add(q); return q; }); lights(g, 0.7, 0.98, -2.62, 2.61);
  const enamel = std(color, .37, { metalness: .1, ...(LOW || !wet ? {} : { envMap: nightProbe(), envMapIntensity: 1.15 }) }), gasket = std(0x191d20,.86), trim = std(0x92979a,.51,{metalness:.43}), lamp = std(0x9b1714,.28,{emissive:0xb01812,emissiveIntensity:.65}), reflector=std(0xc37824,.52,{emissive:0x632608,emissiveIntensity:.25});
  const dark = [], steel = [], lenses = [], reflectors = [], ribs = [];
  for (const s of [-1,1]) {
    rearPanel(g,s*.425,enamel);
    dark.push([s*.425,1.22,2.593,.84,1.21,.024],[s*.77,.86,2.64,.25,.31,.07],[s*.39,.55,2.69,.54,.075,.10],[s*.99,.7,.25,.04,.10,2.6],[s*1.005,1.71,-.55,.036,.43,.75]);
    steel.push([s*.80,1.61,2.665,.12,.075,.065],[s*.80,1.08,2.665,.12,.075,.065],[s*.15,1.28,2.665,.16,.041,.052],[s*1.02,1.68,-.96,.06,.07,.24],[s*1.10,1.70,-1.08,.11,.17,.20]);
    lenses.push([s*.77,.92,2.687,.19,.15,.035]); reflectors.push([s*.77,.78,2.687,.19,.069,.035]);
    // Raised pressed ribs on the rear cargo door, not just painted lines.
    for (let i=0;i<2;i++) ribs.push([s*.425,1.48-i*.16,2.638,.54,.024,.018]);
  }
  boxes(g,gasket,dark); boxes(g,trim,steel); boxes(g,enamel,ribs); boxes(g,lamp,lenses); boxes(g,reflector,reflectors);
  boxes(g,gasket,[[0,.66,2.60,.46,.16,.07],[0,.5,2.685,1.82,.055,.07]]);
  const {g:pk,t:pt}=board(128,48); pk.fillStyle='#baada0';pk.fillRect(0,0,128,48);pk.fillStyle='#292e32';pk.font='bold 24px monospace';pk.textAlign='center';pk.fillText('AC 072',64,30);pk.fillRect(5,5,3,3);pk.fillRect(120,5,3,3);
  put(g,new THREE.PlaneGeometry(.39,.146),std(0xffffff,.76,{map:pt}),0,.66,2.642);
  truckContact(g); rolling(g, w, 0.4); return g;
}
/** Everyday vehicles from the motor pool, turned to face -z like everything else in these stories. roll is theirs already. */
const poolCar = (kind, color, zf, on, power) => { const g = new THREE.Group(), v = solo(kind, color, { detail: !LOW }); v.rotation.y = Math.PI; g.add(v); if (on) lights(g, 0.7, 0.86, -zf - 0.03, zf + 0.03, power); g.userData.roll = () => {}; g.userData.pool = v; return g; };
export const pickup = (color = 0x7a4429, on = true) => poolCar('pickup', color, 2.94, on, 90);
export const sedan = (color = 0x2b2f3c) => poolCar('sedan', color, 2.44, false);

export function bicycle(bone = false) {
  const g = new THREE.Group(), f = bone ? M.bone : std(0x2f5148, 0.4, { metalness: 0.4 }), spoke = bone ? M.bone : M.chrome;
  const pedalMat = bone ? M.bone : M.rubber, R = bone ? 0.026 : 0.017, stayR = R * 0.7;
  // Keep the original tyre radius, axle height, wheelbase and roll direction.
  const hubGeo = cyl(0.027, 0.027, 0.14, LOW ? 8 : 12), tyreGeo = new THREE.TorusGeometry(0.32, 0.02, 8, 30);
  // The two wheels have identical nine-spoke geometry. Batch once so added
  // mechanical surfaces do not raise model draw-call count on touch devices.
  const spokes = new THREE.Group(), ps = [], ns = [], us = [];
  for (let j = 0; j < 9; j++) {
    const a = j / 9 * Math.PI;
    rod(spokes, [0, Math.cos(a) * 0.31, Math.sin(a) * 0.31], [0, -Math.cos(a) * 0.31, -Math.sin(a) * 0.31], 0.004, spoke);
  }
  for (const mesh of spokes.children) {
    mesh.updateMatrix();
    const q = mesh.geometry.toNonIndexed().applyMatrix4(mesh.matrix);
    ps.push(...q.attributes.position.array); ns.push(...q.attributes.normal.array); us.push(...q.attributes.uv.array);
    q.dispose(); mesh.geometry.dispose();
  }
  const spokeGeo = new THREE.BufferGeometry();
  spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
  spokeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3));
  spokeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2));
  const w = [-0.52, 0.52].map((z, i) => {
    const q = new THREE.Group(); q.name = i ? 'rear-wheel' : 'front-wheel'; q.position.set(0, 0.34, z);
    const tyre = put(q, tyreGeo, pedalMat, 0, 0, 0, 0, Math.PI / 2); tyre.name = 'tyre';
    const hub = put(q, hubGeo, spoke, 0, 0, 0, 0, 0, Math.PI / 2); hub.name = 'hub';
    put(q, spokeGeo, spoke).name = 'spokes';
    g.add(q); return q;
  });
  const bb = [0, 0.3, 0.08], seat = [0, 0.78, 0.22], head = [0, 0.8, -0.36];
  rod(g, bb, seat, R, f); rod(g, bb, [0, 0.66, -0.38], R, f); rod(g, seat, head, R, f);
  // Two-sided fork and rear stays: neither the frame nor fork runs inside the spoke plane.
  // Axle endpoints seat into the hub, while each tube clears the 40 mm tyre.
  for (const s of [-1, 1]) {
    const x = s * 0.058, rear = [x, 0.34, 0.52], front = [x, 0.34, -0.52];
    const b = [x, bb[1], bb[2]], t = [x, seat[1], seat[2]], h = [x, head[1], head[2]];
    for (const [name, a, e, radius] of [['chainstay', b, rear, stayR], ['seatstay', t, rear, stayR], ['fork-leg', h, front, R]]) {
      const part = rod(g, a, e, radius, f); part.name = name + (s < 0 ? '-L' : '-R');
    }
    // Short bridges join each pair to the original central frame outside the tyre envelope.
    rod(g, bb, b, stayR, f); rod(g, seat, t, stayR, f); rod(g, head, h, R, f);
  }
  rod(g, head, [0, 0.98, -0.33], R, f); rod(g, [-0.28, 1.0, -0.26], [0.28, 1.0, -0.26], R * 0.85, f);
  put(g, box(0.13, 0.05, 0.25), bone ? M.bone : M.black, 0, 0.86, 0.24); rod(g, seat, [0, 0.85, 0.24], R, f);
  const crank = new THREE.Group(); crank.name = 'crank'; crank.position.set(...bb);
  put(crank, new THREE.TorusGeometry(0.09, 0.012, 6, 18), spoke, 0.04, 0, 0, 0, Math.PI / 2);
  const spindle = put(crank, cyl(0.018, 0.018, 0.12, LOW ? 8 : 12), spoke, 0, 0, 0, 0, 0, Math.PI / 2); spindle.name = 'crank-spindle';
  const pedals = [], pedalGeo = box(0.09, 0.018, 0.07);
  for (const s of [-1, 1]) {
    rod(crank, [s * 0.05, 0, 0], [s * 0.09, s * 0.16, 0], 0.011, spoke);
    const pedal = new THREE.Group(); pedal.name = s < 0 ? 'pedal-L' : 'pedal-R'; pedal.position.set(s * 0.09, s * 0.16, 0);
    rod(pedal, [0, 0, 0], [s * 0.09, 0, 0], 0.008, spoke);
    put(pedal, pedalGeo, pedalMat, s * 0.045, 0, 0); crank.add(pedal); pedals.push(pedal);
  }
  g.add(crank);
  g.userData.spinCrank = (delta) => {
    crank.rotation.x += delta;
    // Free pedal bearings: the platforms stay level in the bicycle frame.
    for (const pedal of pedals) pedal.rotation.x = -crank.rotation.x;
  };
  g.userData.roll = (d) => { for (const q of w) q.rotation.x -= d / 0.34; g.userData.spinCrank(-d / 1.1); };
  g.userData.crank = crank; return g;
}
/** Four legs, five joints each. That is two too many. */
export function horse() {
  const g = new THREE.Group(), h = M.hide, b = new THREE.Group(); b.position.y = 1.5; g.add(b); const t = put(b, ball(0.44, 20), h, 0, 0, 0.05); t.scale.set(0.82, 0.95, 1.9); const c = put(b, ball(0.4), h, 0, 0.06, -0.62); c.scale.set(0.8, 1.05, 0.9); const r = put(b, ball(0.43), h, 0, 0.07, 0.68); r.scale.set(0.85, 1, 0.95);
  const neck = new THREE.Group(); neck.position.set(0, 0.22, -0.8); neck.rotation.x = -0.62; b.add(neck); put(neck, cyl(0.13, 0.27, 1.05, 14), h, 0, 0.45, 0).scale.x = 0.7; const head = new THREE.Group(); head.position.y = 0.98; head.rotation.x = -1.35; neck.add(head); put(head, ball(0.17), h, 0, 0.03, 0).scale.set(0.8, 1.05, 1); put(head, cyl(0.075, 0.145, 0.52, 12), h, 0, 0.33, 0.02); put(head, ball(0.09), h, 0, 0.6, 0.02); for (const s of [-1, 1]) { put(head, new THREE.ConeGeometry(0.045, 0.2, 8), h, s * 0.08, -0.07, -0.17, -1.4); put(head, ball(0.026, 8), new THREE.MeshBasicMaterial({ color: 0xd8c24a }), s * 0.118, 0.14, -0.05); }
  for (let i = 0; i < 13; i++) { const q = put(neck, new THREE.ConeGeometry(0.03, 0.3 + (i % 3) * 0.08, 5), M.black, (i % 2 - 0.5) * 0.06, 0.02 + i * 0.077, 0.2, 2.5); q.rotation.z = (i % 3 - 1) * 0.25; } const tail = new THREE.Group(); tail.position.set(0, 0.22, 1.05); b.add(tail); for (let i = 0; i < 9; i++) put(tail, new THREE.ConeGeometry(0.03, 1.0, 5), M.black, (i % 3 - 1) * 0.035, -0.45, 0.1 + (i % 4) * 0.02, Math.PI - 0.12, 0, (i % 3 - 1) * 0.06);
  put(b, box(0.5, 0.09, 0.5), M.wood, 0, 0.44, 0.0); put(b, box(0.68, 0.34, 0.26), M.wood, 0, 0.08, 0.42);
  const legs = [[-0.24, -0.66], [0.24, -0.66], [-0.25, 0.72], [0.25, 0.72]].map(([x, z], k) => { let at = new THREE.Group(); at.position.set(x, -0.16, z); b.add(at); const J = []; const L = [0.42, 0.24, 0.27, 0.22, 0.22]; L.forEach((l, i) => { put(at, cyl(0.105 - i * 0.017, 0.088 - i * 0.015, l, 9), h, 0, -l / 2, 0); put(at, ball(0.088 - i * 0.012, 10), h, 0, 0, 0); J.push(at); const n = new THREE.Group(); n.position.y = -l; at.add(n); at = n; }); put(at, cyl(0.055, 0.085, 0.11, 10), M.black, 0, 0, -0.01); return { J, k }; });
  let p = 0; g.userData.walk = (d, t) => { p += d * 1.5; for (const { J, k } of legs) { const a = p + [0, Math.PI, Math.PI * 1.5, Math.PI / 2][k], s = Math.min(1, d * 40 + 0.0); J[0].rotation.x = Math.sin(a) * 0.42 * s + 0.12; J[1].rotation.x = -0.5 - Math.max(0, Math.cos(a)) * 0.55 * s; J[2].rotation.x = 0.85 + Math.sin(a + 1.1) * 0.3 * s; J[3].rotation.x = -0.75 - Math.sin(a + 0.5) * 0.35 * s; J[4].rotation.x = 0.36 + Math.cos(a) * 0.25 * s; } neck.rotation.z = Math.sin(t * 0.5) * 0.05; neck.rotation.x = -0.62 + Math.sin(p * 2) * 0.03; tail.rotation.z = Math.sin(t * 0.9) * 0.16; b.position.y = 1.52 + Math.sin(p * 2) * 0.025; }; g.userData.walk(0, 0); g.userData.head = head; return g;
}
export function ferry() {
  const g = new THREE.Group(); g.add(side([[-5.2, 0.55], [-4.3, -0.5], [4.3, -0.5], [5, 0.55]], 4.6, std(0x3c4a48, 0.85), 0.05)); put(g, box(4.4, 0.08, 9.6), M.wood, 0, 0.56, 0); for (let i = 0; i < 16; i++) put(g, box(4.4, 0.02, 0.03), M.black, 0, 0.61, -4.6 + i * 0.6);
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) rod(g, [s * 2.2, 0.56, -4.4 + i * 1.45], [s * 2.2, 1.5, -4.4 + i * 1.45], 0.035, M.rust); rod(g, [s * 2.2, 1.5, -4.4], [s * 2.2, 1.5, 4.3], 0.03, M.rope); rod(g, [s * 2.2, 1.05, -4.4], [s * 2.2, 1.05, 4.3], 0.022, M.rope); }
  put(g, box(1.7, 1.0, 1.6), std(0x5e6a5f, 0.85), 0, 1.1, 3.1); for (const [x, z] of [[-0.8, 2.35], [0.8, 2.35], [-0.8, 3.85], [0.8, 3.85]]) rod(g, [x, 1.6, z], [x, 2.45, z], 0.04, M.wood); put(g, box(2.0, 0.09, 1.9), M.rust, 0, 2.5, 3.1); put(g, box(1.5, 0.75, 0.02), M.glass, 0, 2.02, 2.34); const l = put(g, ball(0.13), lampMat, 0, 2.3, 2.1), p = new THREE.PointLight(0xffc98a, 16, 20, 1.5); p.position.copy(l.position); g.add(p); g.userData.lamp = p; return g;
}
export function helicopter() {
  const g = new THREE.Group(), p = std(0x33383a, 0.4, { metalness: 0.35 }), c = put(g, ball(1, 24), p, 0, 1.55, 0); c.scale.set(0.92, 0.95, 1.55); const n = put(g, ball(0.93, 24), M.glass, 0, 1.6, -0.62); n.scale.set(0.93, 0.9, 1.15); rod(g, [0, 1.85, 1.1], [0, 2.15, 5.1], 0.26, p, 0.1); put(g, box(0.06, 1.15, 0.6), p, 0, 2.5, 5.1, -0.3); put(g, box(1.6, 0.05, 0.4), p, 0, 2.1, 4.4); put(g, cyl(0.12, 0.18, 0.55), M.black, 0, 2.7, 0.1);
  for (const s of [-1, 1]) { rod(g, [s * 0.95, 0.12, -1.5], [s * 0.95, 0.12, 1.5], 0.05, M.black); rod(g, [s * 0.95, 0.12, -1.5], [s * 0.95, 0.35, -1.85], 0.05, M.black); for (const z of [-0.7, 0.8]) rod(g, [s * 0.95, 0.12, z], [s * 0.45, 0.8, z], 0.04, M.black); } const r = new THREE.Group(); r.position.set(0, 3.0, 0.1); put(r, box(0.26, 0.03, 9.6), M.black); put(r, box(9.6, 0.03, 0.26), M.black); g.add(r); const q = new THREE.Group(); q.position.set(0.14, 2.45, 5.1); put(q, box(0.02, 1.5, 0.12), M.black); g.add(q);
  const l = new THREE.SpotLight(0xdfe8ff, 200, 90, 0.4, 0.7, 1.3); l.position.set(0, 0.8, -1.2); l.target.position.set(0, -6, -14); g.add(l, l.target); put(g, ball(0.09, 8), tailMat, 0, 2.95, 5.2); g.userData.lamp = l; g.userData.spin = (d) => { r.rotation.y += d; q.rotation.x += d * 2; }; return g;
}

export const PEOPLE = { keeper: { height: 1.7, build: 'lanky', skin: 0xb98f72, top: 0x6d6350, jacket: 0x3b3428, legs: 0x2a2620, shoes: 0x1c1713, hair: 0xcfcac0 }, june: { height: 1.72, build: 'strong', skin: 0x6e4530, top: 0x2b2f33, jacket: 0xb5732a, legs: 0x2c333c, shoes: 0x3a2c20, hair: 0x120d0a }, toby: { height: 1.82, build: 'sturdy', skin: 0xa87858, top: 0x3a3f44, jacket: 0x31485a, legs: 0x31485a, shoes: 0x26201b, hair: 0x4b3423 }, marcus: { height: 1.84, build: 'lean', skin: 0x8a5a3e, top: 0x2a2a2c, jacket: 0x4a4a3a, legs: 0x26292e, shoes: 0x33302c, hair: 0x17110d }, elena: { height: 1.68, build: 'lean', skin: 0x8a5a3e, top: 0x24262b, jacket: 0x5a2f2f, legs: 0x23262c, shoes: 0x2a2320, hair: 0x17110d } };
export const person = (who, over = {}) => { const g = buildHuman({ ...PEOPLE[who], ...over }); g.rotation.order = 'YXZ'; return g; };
export const YELLOW = { top: 0xb08f1c, jacket: 0xc9a227, legs: 0x8d7216, shoes: 0x5f4d12 };
/** Sit somebody down: hips and knees bent, hands forward. */
export const sit = (h, hands = 0.9) => { const r = h.userData.rig; for (const L of r.legs) { L.hip.rotation.x = -1.35; L.knee.rotation.x = 1.45; } for (const A of r.arms) { A.sh.rotation.x = -hands; A.elbow.rotation.x = -0.5; } return h; };

/** Twelve stones, no two alike, and what they are for three seconds. */
export function stones(rnd) {
  const g = new THREE.Group(), rock = std(0x0c0d11, 0.22, { metalness: 0.12 }), ribs = new THREE.Group(), all = [], gold = std(0xc9a227, 0.5, { emissive: 0x4a3904 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.13, h = 4.3 + rnd() * 2.6, q = new THREE.CylinderGeometry(0.55 + rnd() * 0.3, 1.0 + rnd() * 0.35, h, 9, 9), p = q.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), s = Math.sin(y * 1.9 + i * 3) * 0.12 + Math.sin(y * 4.1 + p.getX(k) * 3 + i) * 0.07; p.setX(k, p.getX(k) * (1 + s) + Math.sin(y * 0.5 + i) * 0.2); p.setZ(k, p.getZ(k) * (0.62 + s) + Math.cos(y * 0.7 + i) * 0.12); } q.computeVertexNormals(); const m = new THREE.Mesh(q, rock); m.position.set(Math.sin(a) * 15, h / 2 - 0.35, Math.cos(a) * 15); m.rotation.set((rnd() - 0.5) * 0.16, a, (rnd() - 0.5) * 0.18); g.add(m); all.push(m);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(0, -1, 17), new V(0, 4, 18.5), new V(0, 10, 16), new V(0, 14.5, 10), new V(0, 16, 3)]), 24, 0.55, 10), M.bone); rib.rotation.y = a; ribs.add(rib); } const spine = put(ribs, new THREE.TorusGeometry(3, 1.1, 10, 24), M.bone, 0, 16, 0, Math.PI / 2); void spine; ribs.visible = false; g.add(ribs);
  g.userData = { ribs, all, rock, gold, breathe(t) { const s = 1 + Math.sin(t * 1.5) * 0.045; ribs.scale.set(s, 1 + Math.sin(t * 1.5 + 0.6) * 0.03, s); }, bones(v) { ribs.visible = v; for (const m of all) m.visible = !v; } }; return g;
}
export function table() {
  const g = new THREE.Group(); put(g, box(3.4, 0.09, 1.25), M.wood, 0, 0.8, 0); for (const x of [-1.5, 1.5]) for (const z of [-0.48, 0.48]) rod(g, [x, 0, z], [x, 0.78, z], 0.05, M.wood); const mug = new THREE.LatheGeometry([[0.0, 0], [0.055, 0], [0.06, 0.02], [0.056, 0.15], [0.048, 0.15], [0.047, 0.03], [0, 0.025]].map((p) => new THREE.Vector2(...p)), 16), pewter = std(0x7d7f80, 0.35, { metalness: 0.7 }), ale = std(0x3f2647, 0.08, { emissive: 0x160a1c }), full = [];
  for (let i = 0; i < 12; i++) { const x = -1.42 + (i % 6) * 0.57, z = i < 6 ? -0.3 : 0.3; put(g, mug, pewter, x, 0.845, z); put(g, new THREE.TorusGeometry(0.042, 0.008, 6, 14, Math.PI), pewter, x + 0.058, 0.925, z, 0, 0, -Math.PI / 2); full.push(put(g, new THREE.CircleGeometry(0.047, 16), ale, x, 0.985, z, -Math.PI / 2)); } g.userData.fill = (n) => full.forEach((m, i) => { m.visible = i < n; }); g.userData.fill(0); const l = new THREE.PointLight(0xffb866, 9, 13, 1.5); l.position.set(0.2, 1.7, 0); put(g, ball(0.06, 10), lampMat, 0.2, 1.3, 0); rod(g, [0.2, 0.85, 0], [0.2, 1.25, 0], 0.02, M.black); g.add(l); g.userData.lamp = l; return g;
}
/** The sign on the garage wall: this game's own mark, a hook that has swallowed a ring. */
export function sigil() { const k = board(512, 512), c = k.g; c.clearRect(0, 0, 512, 512); c.strokeStyle = '#d8b01f'; c.lineCap = 'round'; c.shadowColor = '#d8b01f'; c.shadowBlur = 14; const l = (w, f) => { c.lineWidth = w; c.beginPath(); f(); c.stroke(); }; l(24, () => c.arc(256, 176, 104, 0, 6.283)); l(20, () => { c.moveTo(256, 176); c.bezierCurveTo(250, 250, 330, 280, 300, 360); c.bezierCurveTo(280, 420, 200, 420, 190, 360); }); l(16, () => { c.moveTo(150, 110); c.lineTo(92, 60); }); l(16, () => { c.moveTo(362, 110); c.lineTo(424, 72); }); l(12, () => { c.moveTo(256, 72); c.lineTo(256, 24); }); l(9, () => c.arc(256, 176, 34, 0.4, 5.4)); for (let i = 0; i < 9; i++) l(5, () => { const x = 120 + i * 34; c.moveTo(x, 330 + (i * 53) % 60); c.lineTo(x, 400 + (i * 71) % 95); }); k.t.needsUpdate = true; return new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: k.t, transparent: true, depthWrite: false })); }
export function billboard(lines, wrong) {
  const g = new THREE.Group(), k = board(768, 384), c = k.g; if (wrong) { const s = c.createLinearGradient(0, 0, 0, 384); s.addColorStop(0, '#1b1330'); s.addColorStop(0.55, '#8a5a1a'); s.addColorStop(0.62, '#0a0c14'); c.fillStyle = s; c.fillRect(0, 0, 768, 384); c.fillStyle = '#f2d467'; for (const [x, y, r] of [[250, 150, 40], [470, 178, 27]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#0a0912'; for (let i = 0; i < 9; i++) c.fillRect(300 + i * 26, 222 - (i * 37 % 60), 14, 60); } else { c.fillStyle = '#d9d2bd'; c.fillRect(0, 0, 768, 384); c.fillStyle = '#7c2d2a'; c.fillRect(0, 330, 768, 54); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = wrong ? '#ffe9a8' : '#1c2a35'; lines.forEach((t, i) => { let q = wrong ? 50 : 76; do c.font = `700 ${q}px Georgia, serif`; while (c.measureText(t).width > 700 && --q > 20); c.fillText(t, 384, wrong ? 60 + (i > 0 ? 215 + (i - 1) * 62 : 0) : 120 + i * 100); }); k.t.needsUpdate = true;
  put(g, new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: k.t, color: 0xc8c8c8 }), 0, 3.3, 0.06); put(g, box(6.6, 3.4, 0.08), M.black, 0, 3.3, 0); for (const x of [-2.4, 2.4]) put(g, box(0.2, 3.4, 0.2), M.wood, x, 1.0, -0.1); return g;
}
/** Original garage storage: preserve the fourteen boxes and their five longitudinal
 * positions. Reorient their long sides into the bays, outside the walkable
 * |x| < 14 corridor. The floor is at y=.02. Shared geometry, two added draws. */
function garageStorage(g) {
  const cx = -14.46, cz = -9.4, shelfTop = [.18, 1.10, 2.02];
  const support = std(0x50565a, .54, { metalness: .55 });
  const deck = new THREE.InstancedMesh(box(.68, .08, 6.6), M.wood, shelfTop.length);
  const posts = new THREE.InstancedMesh(box(.06, 2, .06), support, 12);
  deck.name = 'garage-rack-decks'; posts.name = 'garage-rack-posts';
  const matrix = new THREE.Matrix4();
  shelfTop.forEach((y, i) => deck.setMatrixAt(i, matrix.makeTranslation(cx, y - .04, cz)));
  for (let i = 0; i < 6; i++) for (const [j, x] of [-14.75, -14.17].entries()) {
    posts.setMatrixAt(i * 2 + j, matrix.makeTranslation(x, 1.02, -12.65 + i * 1.3));
  }
  deck.instanceMatrix.needsUpdate = posts.instanceMatrix.needsUpdate = true;
  g.add(posts, deck);
  for (let i = 0; i < 14; i++) {
    const height = .3 + (i % 4) * .16, width = .5 + (i % 3) * .2;
    const item = put(g, box(.45, height, width), [M.rust, M.black, M.wood][i % 3],
      cx, shelfTop[Math.floor(i / 5)] + height / 2, -12 + (i % 5) * 1.3);
    item.name = 'garage-storage-' + i;
  }
}
export function garage() { const g = new THREE.Group(), w = std(0x57534c, 0.95), f = std(0x26262a, 0.55); put(g, new THREE.PlaneGeometry(30, 22), f, 0, 0.02, -4, -Math.PI / 2); put(g, box(30, 6, 0.3), w, 0, 3, -15); for (const s of [-1, 1]) put(g, box(0.3, 6, 22), w, s * 15, 3, -4); put(g, box(30.4, 0.3, 22), std(0x2c2b2d, 0.95), 0, 6.1, -4); for (const s of [-1, 1]) put(g, box(10, 6, 0.3), w, s * 10, 3, 7); put(g, box(10, 1.6, 0.3), w, 0, 5.2, 7); for (let i = 0; i < 4; i++) { put(g, box(0.18, 0.06, 2.2), new THREE.MeshBasicMaterial({ color: 0xfff0cf }), -9 + i * 6, 5.9, -5); } garageStorage(g); const s = sigil(); s.position.set(0, 3.1, -14.8); g.add(s); const l = new THREE.PointLight(0xffdcae, 60, 34, 1.4); l.position.set(0, 5.2, -5); g.add(l); return g; }
export function steeple() { const g = new THREE.Group(), w = std(0x8b8d88, 0.9); put(g, box(3.4, 9, 3.4), w, 0, 2.5, 0); put(g, box(3.8, 0.3, 3.8), w, 0, 7.1, 0); put(g, new THREE.ConeGeometry(2.6, 7, 4), std(0x30343a, 0.8), 0, 10.7, 0, 0, Math.PI / 4); for (const a of [0, 1, 2, 3]) { const q = put(g, box(1.2, 2, 0.1), M.black, Math.sin(a * Math.PI / 2) * 1.72, 5.1, Math.cos(a * Math.PI / 2) * 1.72); q.rotation.y = a * Math.PI / 2; } put(g, box(0.1, 1.5, 0.1), M.black, 0, 14.8, 0); put(g, box(0.8, 0.1, 0.1), M.black, 0, 15, 0); g.rotation.z = 0.07; put(g, new THREE.CircleGeometry(15, 40), std(0x10161c, 0.1, { metalness: 0.5 }), 0, 0.07, 0, -Math.PI / 2, 0, 0); return g; }
export function marker() { const g = new THREE.Group(), k = board(128, 200); k.g.fillStyle = '#c9c4b4'; k.g.fillRect(0, 0, 128, 200); k.g.fillStyle = '#2a2925'; k.g.font = '700 34px Georgia, serif'; k.g.textAlign = 'center'; k.g.fillText('MILE', 64, 60); k.t.needsUpdate = true; put(g, box(0.7, 1.7, 0.22), std(0xc9c4b4, 0.95), 0, 0.8, 0); put(g, new THREE.PlaneGeometry(0.64, 1.0), new THREE.MeshStandardMaterial({ map: k.t, roughness: 0.95 }), 0, 1.05, 0.12); g.rotation.z = 0.24; return g; }
export function landing() { const g = new THREE.Group(); put(g, box(3, 0.14, 13), M.wood, 0, 0.35, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rod(g, [s * 1.4, -1.6, -6 + i * 3], [s * 1.4, 1.1, -6 + i * 3], 0.11, M.wood); const l = new THREE.PointLight(0xffc98a, 22, 26, 1.5); l.position.set(1.4, 2.7, -5.6); rod(g, [1.4, 1, -6], [1.4, 2.6, -6], 0.05, M.black); put(g, ball(0.12, 10), lampMat, 1.4, 2.6, -5.7); g.add(l); return g; }
