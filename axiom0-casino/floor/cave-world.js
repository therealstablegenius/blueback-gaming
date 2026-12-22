import * as THREE from './three.module.js';

/**
 * CAVE WORLD: one continuous procedural cave, about 900 m long. Deep and wide, narrowing to squeezes, opening into huge gothic cathedrals,
 * with deep pools and a river that flows the whole way. Built from a winding path and a radius profile, so every chamber is a real
 * connected space you can fly or walk through.  createCathedralCave(scene, {seed}) -> { group, update, teleport, sampleAt, constrain, info }
 */
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function makeNoise(seed) {
  const r = mulberry(seed), P = new Uint8Array(512), perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const h = (x, y, z) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 255;
  const n3 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return lerp(lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w); };
  return (x, y, z) => n3(x, y, z) * 0.55 + n3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + n3(x * 4.3, y * 4.3, z * 4.3) * 0.17;
}

/** Radius profile keyframes along the path (t 0..1): half-width rx, half-height ry, pool depth. */
export const SECTIONS = [
  { t: 0.00, rx: 5, ry: 4, pool: 0, name: 'ENTRY PASSAGE' }, { t: 0.06, rx: 5, ry: 4, pool: 0 },
  { t: 0.09, rx: 1.7, ry: 1.3, pool: 0, name: 'THE FIRST SQUEEZE' }, { t: 0.12, rx: 6, ry: 5, pool: 0 },
  { t: 0.17, rx: 28, ry: 36, pool: 7, name: 'CATHEDRAL OF THE FIRST RIVER' }, { t: 0.29, rx: 30, ry: 38, pool: 7 },
  { t: 0.33, rx: 3, ry: 3, pool: 0, name: 'THE NARROWS' }, { t: 0.36, rx: 14, ry: 3.4, pool: 0, name: 'THE LOW GALLERY' }, { t: 0.41, rx: 14, ry: 3.4, pool: 2 },
  { t: 0.44, rx: 2, ry: 1.5, pool: 0, name: 'THE SECOND SQUEEZE' }, { t: 0.48, rx: 38, ry: 50, pool: 14, name: 'CATHEDRAL OF THE DEEP LAKE' }, { t: 0.63, rx: 40, ry: 52, pool: 14 },
  { t: 0.68, rx: 3.5, ry: 3.2, pool: 0, name: 'THE STREAM TUNNEL' }, { t: 0.73, rx: 6, ry: 4.5, pool: 9, name: 'THE SUMP GALLERY' }, { t: 0.77, rx: 6, ry: 4.5, pool: 9 },
  { t: 0.80, rx: 34, ry: 56, pool: 10, name: 'THE GREAT CATHEDRAL' }, { t: 0.92, rx: 34, ry: 56, pool: 10 }, { t: 0.96, rx: 4.5, ry: 4, pool: 0, name: 'THE WAY OUT' }, { t: 1.00, rx: 4.5, ry: 4, pool: 0 },
];
function profile(t) {
  let i = 0; while (i < SECTIONS.length - 2 && t > SECTIONS[i + 1].t) i++; const a = SECTIONS[i], b = SECTIONS[i + 1], k = sstep(a.t, b.t, t);
  return { rx: lerp(a.rx, b.rx, k), ry: lerp(a.ry, b.ry, k), pool: lerp(a.pool, b.pool, k) };
}
export function sectionName(t) { let n = SECTIONS[0].name; for (const s of SECTIONS) if (s.name && s.t <= t + 0.002) n = s.name; return n; }

export function createCathedralCave(scene, opts = {}) {
  const seed = opts.seed ?? 7, rnd = mulberry(seed + 1), noise = makeNoise(seed);
  const group = new THREE.Group(), RINGS = opts.rings ?? 700, SIDES = opts.sides ?? 72, LEN = 900;
  // ---- the winding path: a long gentle S that sinks as it goes
  const ctrl = []; for (let i = 0; i <= 12; i++) { const u = i / 12; ctrl.push(new THREE.Vector3(Math.sin(u * Math.PI * 2.1) * 110 * Math.sin(u * Math.PI), -u * 70 - Math.sin(u * 9) * 4, -u * LEN)); }
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  const up = new THREE.Vector3(0, 1, 0), S = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS, p = curve.getPointAt(t), T = curve.getTangentAt(t).normalize(), N = new THREE.Vector3().crossVectors(T, up).normalize(), B = new THREE.Vector3().crossVectors(N, T).normalize();
    S.push({ t, p, T, N, B, ...profile(t) });
  }
  // ---- the rock: a ring of vertices per sample, ellipse with a flat floor, pointed gothic arch, pool basins and noise
  const pos = new Float32Array((RINGS + 1) * (SIDES + 1) * 3), col = new Float32Array(pos.length), idx = [], ring = [];
  const floorLocal = (s) => -0.5 * s.ry;
  for (let i = 0; i <= RINGS; i++) {
    const s = S[i], rowV = [];
    for (let j = 0; j <= SIDES; j++) {
      const th = (j / SIDES) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
      let x = s.rx * c, y = sn >= 0 ? s.ry * Math.pow(sn, s.ry > 20 ? 1.35 : 1) : s.ry * sn, onFloor = false;
      if (y < floorLocal(s)) { y = floorLocal(s); onFloor = true; }
      const wp = s.p.clone().addScaledVector(s.N, x).addScaledVector(s.B, y), amp = (onFloor ? 0.06 : 0.16) * Math.min(s.rx, s.ry) + 0.25;
      const nv = noise(wp.x * 0.045, wp.y * 0.045, wp.z * 0.045) - 0.5, nv2 = noise(wp.x * 0.2, wp.y * 0.2, wp.z * 0.2) - 0.5, wob = nv * 2 * amp + nv2 * amp * 0.45;
      const rr = Math.hypot(x, y) || 1; x += (x / rr) * wob; y += (y / rr) * wob;
      if (onFloor) {
        const hw = 0.87 * s.rx, bx = Math.min(1, Math.abs(x) / hw), bowl = Math.max(0, 1 - bx * bx);
        const channel = 0.7 * Math.exp(-(x * x) / (2 * 1.6 * 1.6)); y -= Math.max(s.pool * bowl, channel * (s.pool < 1 ? 1 : 0.3));
        y += (noise(wp.x * 0.3, 0, wp.z * 0.3) - 0.5) * 0.25;
      }
      const w = s.p.clone().addScaledVector(s.N, x).addScaledVector(s.B, y), k = (i * (SIDES + 1) + j) * 3; pos[k] = w.x; pos[k + 1] = w.y; pos[k + 2] = w.z;
      const band = noise(w.x * 0.02, w.y * 0.35, w.z * 0.02), tone = onFloor ? 0.2 : 0.17 + band * 0.22, wet = y < floorLocal(s) + 2 ? 0.7 : 1;
      col[k] = tone * 1.05 * wet; col[k + 1] = tone * 0.93 * wet; col[k + 2] = tone * 0.82 * wet; rowV.push(w);
    }
    ring.push(rowV);
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02, side: THREE.DoubleSide, flatShading: false }));
  group.add(rock);
  // ---- stalactites and stalagmites (instanced), grown on the real wall points
  const coneG = new THREE.ConeGeometry(1, 1, 7), rockMat = new THREE.MeshStandardMaterial({ color: 0x57504a, roughness: 0.85 }), N_ST = 520;
  const stal = new THREE.InstancedMesh(coneG, rockMat, N_ST), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  for (let n = 0; n < N_ST; n++) {
    const i = 3 + Math.floor(rnd() * (RINGS - 6)), s = S[i], big = Math.min(s.rx, s.ry) > 8, down = rnd() < 0.62, j = down ? Math.floor((0.08 + rnd() * 0.38) * SIDES) : Math.floor((0.55 + rnd() * 0.12) * SIDES);
    const w = ring[i][j], len = (big ? 3 + rnd() * 11 : 0.4 + rnd() * 1.4) * (down ? 1 : 0.7), rad = len * (0.1 + rnd() * 0.1);
    if (!down && s.pool > 3) { n--; if (rnd() < 0.5) continue; }
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, down ? -1 : 1, 0)); sc.set(rad, len, rad); pv.copy(w).y += down ? -len * 0.5 : len * 0.5; mm.compose(pv, q, sc); stal.setMatrixAt(n, mm);
  }
  group.add(stal);
  // ---- the river: a ribbon down the whole cave, narrow stream in tunnels, wide still-looking pools in the cathedrals
  const wPos = [], wUV = [], wIdx = [], WS = 2; let dist = 0;
  for (let i = 0; i <= RINGS; i++) {
    const s = S[i]; if (i) dist += S[i].p.distanceTo(S[i - 1].p);
    const poolK = sstep(0.8, 2.5, s.pool), halfW = lerp(1.35, 0.86 * s.rx, poolK), level = floorLocal(s) - 0.35, c = s.p.clone().addScaledVector(s.B, level);
    for (let k = 0; k < WS; k++) { const side = k ? 1 : -1, w = c.clone().addScaledVector(s.N, side * halfW); wPos.push(w.x, w.y, w.z); wUV.push(k, dist / 18); }
    s.water = { halfW, level, pool: poolK };
  }
  for (let i = 0; i < RINGS; i++) { const a = i * 2; wIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const wGeo = new THREE.BufferGeometry(); wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3)); wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUV, 2)); wGeo.setIndex(wIdx); wGeo.computeVertexNormals();
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=vec2(vUv.x*6.0, vUv.y*3.0 - time*1.6); float a=n(p*2.0)*0.6+n(p*5.0+time*0.3)*0.4; float streak=smoothstep(0.62,0.9,n(vec2(vUv.x*14.0, vUv.y*1.5 - time*2.6)));
        vec3 deep=vec3(0.01,0.09,0.12), shallow=vec3(0.05,0.34,0.38); vec3 c=mix(deep,shallow,a)+vec3(0.5,0.85,0.9)*streak*0.35; float edge=smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x);
        gl_FragColor=vec4(c, (0.78+0.18*a)*edge); }`,
  });
  const water = new THREE.Mesh(wGeo, waterMat); group.add(water);
  // ---- light: a few glow clusters, a ceiling shaft in each cathedral, and aqua light over the pools
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x66ffe0, emissive: 0x11aa88, emissiveIntensity: 1.1, roughness: 0.2 }), lights = [], crystals = new THREE.Group();
  for (const t of [0.1, 0.2, 0.25, 0.37, 0.52, 0.58, 0.75, 0.84, 0.9]) {
    const i = Math.floor(t * RINGS), s = S[i], side = rnd() < 0.5 ? -1 : 1, base = s.p.clone().addScaledVector(s.B, floorLocal(s) + 0.2).addScaledVector(s.N, side * s.rx * 0.55);
    for (let c = 0; c < 6; c++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.3 + rnd() * 0.4, 1.6 + rnd() * 2.4, 5), crystalMat); m.position.copy(base).add(new THREE.Vector3((rnd() - 0.5) * 3, 0.8, (rnd() - 0.5) * 3)); m.rotation.set((rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7); crystals.add(m); }
    const L = new THREE.PointLight(0x33ffd0, 2.2, Math.max(18, s.rx * 1.4)); L.position.copy(base).add(new THREE.Vector3(0, 2, 0)); crystals.add(L); lights.push(L);
  }
  group.add(crystals);
  for (const t of [0.22, 0.55, 0.86]) { const i = Math.floor(t * RINGS), s = S[i], top = s.p.clone().addScaledVector(s.B, s.ry * 0.8), spot = new THREE.SpotLight(0xbfd8ff, 90, s.ry * 2.2, 0.38, 0.6, 1); spot.position.copy(top); spot.target.position.copy(s.p.clone().addScaledVector(s.B, floorLocal(s))); group.add(spot, spot.target);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(s.ry * 0.38, s.ry * 1.25, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); cone.position.copy(top).addScaledVector(s.B, -s.ry * 0.62); group.add(cone); }
  for (const t of [0.22, 0.55, 0.86, 0.75]) { const i = Math.floor(t * RINGS), s = S[i], L = new THREE.PointLight(0x29b6d6, 3, s.rx * 1.6); L.position.copy(s.p).addScaledVector(s.B, floorLocal(s) + 1.2); group.add(L); }
  scene.add(group);
  // ---- helpers for the player
  const nearest = (p, from = -1) => { let lo = 0, hi = RINGS; if (from >= 0) { lo = Math.max(0, from - 25); hi = Math.min(RINGS, from + 25); } let best = lo, bd = 1e18; for (let i = lo; i <= hi; i++) { const d = S[i].p.distanceToSquared(p); if (d < bd) { bd = d; best = i; } } return best; };
  const info = (p, hint) => { const i = nearest(p, hint), s = S[i]; return { i, t: s.t, name: sectionName(s.t), rx: s.rx, ry: s.ry }; };
  /** Keep a point inside the cave volume; returns the corrected point and the ring index. */
  function constrain(p, hint = -1, margin = 0.9) {
    const i = nearest(p, hint), s = S[i], d = p.clone().sub(s.p), a = d.dot(s.N), b = d.dot(s.B), fl = floorLocal(s) - (s.pool > 1 ? s.pool : 0.5) - 0.4;
    const ex = (a / (s.rx * margin)) ** 2 + (b > 0 ? (b / (s.ry * margin)) ** 2 : (b / (s.ry * margin)) ** 2);
    let na = a, nb = Math.max(b, fl); if (ex > 1) { const k = 1 / Math.sqrt(ex); na = a * k; nb = Math.max(nb * k, fl); }
    const out = s.p.clone().addScaledVector(s.N, na).addScaledVector(s.B, nb).addScaledVector(s.T, d.dot(s.T)); return { p: out, i };
  }
  const floorAt = (p, i) => { const s = S[i], d = p.clone().sub(s.p), a = d.dot(s.N), hw = 0.87 * s.rx, bx = Math.min(1, Math.abs(a) / hw), bowl = Math.max(0, 1 - bx * bx), depth = Math.max(s.pool * bowl, 0); return s.p.clone().addScaledVector(s.B, floorLocal(s) - depth).dot(up); };
  const waterLevelAt = (i) => S[i].p.clone().addScaledVector(S[i].B, S[i].water.level).dot(up);
  function teleport(t) { const s = S[Math.min(RINGS, Math.floor(t * RINGS))]; return s.p.clone().addScaledVector(s.B, floorLocal(s) + 1.7 + (s.pool > 1 ? 4 : 0) + Math.min(s.ry, 60) * 0.12); }
  function update(dt) { waterMat.uniforms.time.value += dt; for (const L of lights) L.intensity = 2.0 + Math.sin(waterMat.uniforms.time.value * 1.3 + L.position.x) * 0.25; }
  return { group, update, teleport, constrain, floorAt, waterLevelAt, info, samples: S, curve, rings: RINGS, length: LEN, sections: SECTIONS };
}
