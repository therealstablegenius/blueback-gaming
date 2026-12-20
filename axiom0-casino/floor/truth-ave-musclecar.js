/**
 * Truth Ave Relay — PROCEDURAL PBR MUSCLE CAR + VEHICLE FX (Howard's ProceduralPBRCar /
 * VehicleFXSystem specs). Zero external files: lofted unibody, fastback greenhouse, carbon aero,
 * quad halo headlights, racetrack taillight bar, lathed tires with tread, 10-spoke rims, rotors,
 * calipers; clearcoat paint. Geometry, textures and wheels are built once and shared by every car.
 * FX: blackbody exhaust backfire, thermal brake-rotor glow, rear-tire smoke (instanced pool).
 * Wheel pivots line up with AerospaceVehicleCore hardpoints (raised so the body sits on its wheels).
 */
import * as THREE from './three.module.js';

export const CAR_HARDPOINTS = [[0.82, 0.66, 1.42], [-0.82, 0.66, 1.42], [0.84, 0.66, -1.38], [-0.84, 0.66, -1.38]];
let SHARED = null;

function tex(size, draw, repeat = 1) {
  if (typeof document === 'undefined') return null; // headless tests: no canvas, plain materials
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t;
}
function sampleStation(st, t) {
  const sc = t * (st.length - 1), i = Math.min(Math.floor(sc), st.length - 2), f = sc - i, s = f * f * (3 - 2 * f), a = st[i], b = st[i + 1];
  return { z: a.z + (b.z - a.z) * f, halfW: a.halfW + (b.halfW - a.halfW) * s, bottomY: a.bottomY + (b.bottomY - a.bottomY) * s, beltY: a.beltY + (b.beltY - a.beltY) * s,
    crownY: a.crownY + (b.crownY - a.crownY) * s, hoodBulge: a.hoodBulge + (b.hoodBulge - a.hoodBulge) * s,
    archCut: Math.max(a.archCut, b.archCut) * Math.sin(Math.PI * Math.min(1, Math.max(0, f))) + (a.archCut * (1 - s) + b.archCut * s) * 0.5 };
}
function chassisGeometry() {
  const S = [
    [-2.42, 0.84, 0.08, 0.56, 0.62, 0, 0], [-2.25, 0.92, 0.02, 0.60, 0.66, 0, 0], [-1.85, 0.96, 0, 0.62, 0.67, 0, 0],
    [-1.68, 0.99, 0, 0.63, 0.67, 0, 0.14], [-1.38, 1.01, 0, 0.63, 0.66, 0, 0.25], [-1.08, 0.99, 0, 0.62, 0.65, 0, 0.14],
    [-0.60, 0.93, -0.02, 0.60, 0.62, 0, 0], [0.15, 0.93, -0.02, 0.59, 0.61, 0.01, 0], [0.75, 0.96, -0.02, 0.58, 0.61, 0.04, 0],
    [1.12, 0.99, -0.01, 0.57, 0.60, 0.05, 0.14], [1.42, 1.00, -0.01, 0.55, 0.58, 0.05, 0.25], [1.72, 0.98, 0, 0.52, 0.55, 0.04, 0.14],
    [2.18, 0.92, 0.01, 0.45, 0.48, 0.02, 0], [2.42, 0.84, 0.03, 0.39, 0.41, 0, 0], [2.46, 0.72, 0.08, 0.32, 0.33, 0, 0],
  ].map(([z, halfW, bottomY, beltY, crownY, hoodBulge, archCut]) => ({ z, halfW, bottomY: bottomY + 0.14, beltY: beltY + 0.14, crownY: crownY + 0.14, hoodBulge, archCut }));
  const rings = 72, pos = [], uv = [], idx = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings, st = sampleStation(S, t), sk = st.bottomY + st.archCut;
    const ring = [[0, st.bottomY], [st.halfW * 0.86, st.bottomY], [st.halfW * 0.94, sk + 0.04], [st.halfW, sk + 0.16], [st.halfW * 0.99, st.beltY - 0.12],
      [st.halfW * 0.93, st.beltY], [st.halfW * 0.78, st.crownY], [st.halfW * 0.34, st.crownY + 0.01], [st.halfW * 0.24, st.crownY + 0.01 + st.hoodBulge], [0, st.crownY + 0.015 + st.hoodBulge]];
    const full = [...ring]; for (let i = ring.length - 2; i >= 0; i--) full.push([-ring[i][0], ring[i][1]]);
    for (let p = 0; p < full.length; p++) { pos.push(full[p][0], full[p][1], st.z); uv.push(p / (full.length - 1), t * 4); }
    if (r < rings) { const n = full.length, A = r * n, B = (r + 1) * n; for (let p = 0; p < n - 1; p++) idx.push(A + p, B + p, B + p + 1, A + p, B + p + 1, A + p + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function cabinGeometry() {
  const R = [[-1.68, 0.78, 0.64, 0.64, 0.66], [-1.10, 0.82, 0.64, 0.63, 0.94], [-0.45, 0.84, 0.63, 0.61, 0.98], [0.18, 0.84, 0.62, 0.60, 0.96], [0.88, 0.82, 0.76, 0.59, 0.61]];
  const pos = [], idx = [];
  R.forEach(([z, wB, wT, yB, yT], r) => {
    for (const p of [[wB, yB, z], [wT, yT, z], [0, yT + 0.02, z], [-wT, yT, z], [-wB, yB, z]]) pos.push(p[0], p[1] + 0.14, p[2]);
    if (r < R.length - 1) { const a = r * 5, b = (r + 1) * 5; for (let i = 0; i < 4; i++) idx.push(a + i, b + i, b + i + 1, a + i, b + i + 1, a + i + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function roofGeometry() {
  const g = new THREE.BoxGeometry(1.24, 0.03, 0.82, 8, 1, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + (1 - (x / 0.62) ** 2) * 0.025 + (1 - (z / 0.41) ** 2) * 0.015); }
  g.computeVertexNormals(); g.translate(0, 0.985 + 0.14, -0.15); return g;
}
function wheelAssembly(radius, width, isLeft, M) {
  const g = new THREE.Group(), rimR = radius * 0.68, hw = width / 2;
  const tireGeo = new THREE.LatheGeometry([[rimR, -hw * 0.88], [radius * 0.94, -hw], [radius, -hw * 0.82], [radius, hw * 0.82], [radius * 0.94, hw], [rimR, hw * 0.88]].map(([a, b]) => new THREE.Vector2(a, b)), 40);
  tireGeo.rotateZ(Math.PI / 2); g.add(new THREE.Mesh(tireGeo, M.tire));
  const barrel = new THREE.CylinderGeometry(rimR, rimR, width * 0.86, 32, 1, true); barrel.rotateZ(Math.PI / 2); g.add(new THREE.Mesh(barrel, M.rim));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, width * 0.5, 20), M.rim); hub.rotation.z = Math.PI / 2; g.add(hub);
  const face = isLeft ? 1 : -1, spokeGeo = new THREE.BoxGeometry(0.022, rimR * 0.88, 0.024);
  for (let s = 0; s < 10; s++) { const a = s / 10 * Math.PI * 2, sp = new THREE.Mesh(spokeGeo, M.rim); sp.position.set(face * hw * 0.42, Math.cos(a) * rimR * 0.46, Math.sin(a) * rimR * 0.46); sp.rotation.x = -a; g.add(sp); }
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.028, 32), M.rotor); rotor.rotation.z = Math.PI / 2; rotor.position.x = face * hw * 0.15; g.add(rotor);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.13, 0.08), M.caliper); cal.position.set(face * hw * 0.22, rimR * 0.48, -rimR * 0.35); cal.rotation.x = 0.6; g.add(cal);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function shared() {
  if (SHARED) return SHARED;
  const T = {
    carbonR: tex(64, (x, s) => { x.fillStyle = '#555'; x.fillRect(0, 0, s, s); x.fillStyle = '#222'; for (let y = 0; y < s; y += 8) for (let z = 0; z < s; z += 8) { if (((z + y) / 8) % 2 === 0) x.fillRect(z, y, 8, 4); else x.fillRect(z, y + 4, 4, 8); } }, 16),
    carbonN: tex(64, (x, s) => { x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 8) for (let z = 0; z < s; z += 8) { x.fillStyle = ((z + y) / 8) % 2 === 0 ? 'rgb(155,128,255)' : 'rgb(128,155,255)'; x.fillRect(z, y, 7, 7); } }, 16),
    tread: tex(128, (x, s) => { x.fillStyle = '#888'; x.fillRect(0, 0, s, s); x.strokeStyle = '#111'; x.lineWidth = 5; for (let y = -s; y < s * 2; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(s / 2, y + 20); x.lineTo(s, y); x.stroke(); } }, 6),
    rotor: tex(128, (x, s) => { x.fillStyle = '#666'; x.fillRect(0, 0, s, s); for (let r = 10; r < s / 2; r += 3) { x.strokeStyle = r % 6 === 0 ? '#444' : '#888'; x.beginPath(); x.arc(s / 2, s / 2, r, 0, Math.PI * 2); x.stroke(); } }),
  };
  const M = {
    carbon: new THREE.MeshPhysicalMaterial({ color: 0x181a1f, metalness: 0.3, roughness: 0.35, roughnessMap: T.carbonR, normalMap: T.carbonN, normalScale: new THREE.Vector2(0.4, 0.4), clearcoat: 0.85, clearcoatRoughness: 0.12 }),
    // tinted glass (no transmission pass: keeps the city at frame rate)
    glass: new THREE.MeshPhysicalMaterial({ color: 0x05070a, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8ecf2, metalness: 0.98, roughness: 0.08 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x121316, metalness: 0.15, roughness: 0.78 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x141517, metalness: 0.05, roughness: 0.82, bumpMap: T.tread, bumpScale: 0.018 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x1c1e24, metalness: 0.92, roughness: 0.22 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0x7a7f87, metalness: 0.88, roughness: 0.32, roughnessMap: T.rotor, emissive: 0xff3b00, emissiveIntensity: 0 }),
    caliper: new THREE.MeshPhysicalMaterial({ color: 0xff2a00, metalness: 0.6, roughness: 0.25, clearcoat: 0.8 }),
    head: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdbeeff, emissiveIntensity: 3.5, toneMapped: false }),
    drl: new THREE.MeshStandardMaterial({ color: 0xff2a00, emissive: 0xff2a00, emissiveIntensity: 2.5, toneMapped: false }),
    tail: new THREE.MeshStandardMaterial({ color: 0xff0011, emissive: 0xff0818, emissiveIntensity: 2.5, toneMapped: false }),
  };
  const G = { chassis: chassisGeometry(), cabin: cabinGeometry(), roof: roofGeometry() };
  const wheelProto = [0, 1, 2, 3].map((i) => wheelAssembly(0.35, i >= 2 ? 0.31 : 0.27, i === 0 || i === 2, M));
  const paints = new Map();
  SHARED = { T, M, G, wheelProto, paints };
  return SHARED;
}
function paintMat(color) {
  const S = shared(); if (!S.paints.has(color)) S.paints.set(color, new THREE.MeshPhysicalMaterial({ color, metalness: 0.88, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, side: THREE.DoubleSide }));
  return S.paints.get(color);
}

/**
 * The car: { root, wheels:[FL,FR,RL,RR], lights } — root faces +Z, body floor ≈ 0.16 m.
 * opts.police: black-and-white KCPD livery + lightbar.
 */
export function createProceduralMuscleCar(opts = {}) {
  const S = shared(), M = S.M, root = new THREE.Group(); root.name = 'ProceduralInterceptor';
  const paint = paintMat(opts.paintColor ?? 0x0d0f14);
  const body = new THREE.Mesh(S.G.chassis, paint); body.castShadow = true; body.receiveShadow = true;
  const cabin = new THREE.Mesh(S.G.cabin, M.glass), roof = new THREE.Mesh(S.G.roof, opts.police ? paintMat(0xf1f3f6) : paint); roof.castShadow = true;
  root.add(body, cabin, roof);
  const add = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y + 0.14, z); m.rotation.x = rx; root.add(m); return m; };
  // carbon aero: splitter, skirts, ducktail, diffuser, quad tips, hood extractor
  add(new THREE.BoxGeometry(1.86, 0.025, 0.36), M.carbon, 0, 0.02, 2.34);
  for (const x of [-0.95, 0.95]) add(new THREE.BoxGeometry(0.08, 0.03, 1.95), M.carbon, x, -0.01, -0.02);
  add(new THREE.BoxGeometry(1.66, 0.09, 0.16), M.carbon, 0, 0.67, -2.35, -0.32);
  add(new THREE.BoxGeometry(1.56, 0.14, 0.28), M.carbon, 0, 0.09, -2.33);
  for (const x of [-0.64, -0.5, 0.5, 0.64]) add(new THREE.CylinderGeometry(0.048, 0.052, 0.18, 16), M.chrome, x, 0.09, -2.42, Math.PI / 2);
  add(new THREE.BoxGeometry(0.46, 0.045, 0.65), M.carbon, 0, 0.64, 1.15);
  // grille, quad halo headlights, racetrack taillight bar
  add(new THREE.BoxGeometry(1.56, 0.18, 0.06), M.trim, 0, 0.25, 2.42);
  const halo = new THREE.TorusGeometry(0.055, 0.009, 10, 24), lens = new THREE.CircleGeometry(0.04, 16);
  for (const x of [-0.66, -0.51, 0.51, 0.66]) { add(halo, M.drl, x, 0.26, 2.452); add(lens, M.head, x, 0.26, 2.448); }
  const tailMat = M.tail.clone(); add(new THREE.BoxGeometry(1.62, 0.075, 0.04), tailMat, 0, 0.49, -2.41);
  if (opts.police) {
    const white = paintMat(0xf1f3f6);
    for (const sx of [-1, 1]) { const door = add(new THREE.BoxGeometry(0.02, 0.32, 2.0), white, 0.985 * sx, 0.42, 0.05); door.castShadow = false; }
    add(new THREE.BoxGeometry(1.3, 0.12, 0.3), M.trim, 0, 1.05, -0.2);
    const red = new THREE.MeshBasicMaterial({ color: 0xff1a2e }), blue = new THREE.MeshBasicMaterial({ color: 0x1a5cff });
    const lr = add(new THREE.BoxGeometry(0.55, 0.13, 0.28), red, -0.33, 1.11, -0.2), lb = add(new THREE.BoxGeometry(0.55, 0.13, 0.28), blue, 0.33, 1.11, -0.2);
    root.userData.lights = { red, blue, lr, lb };
  }
  const wheels = CAR_HARDPOINTS.map((hp, i) => { const w = S.wheelProto[i].clone(); w.position.set(hp[0], 0.33, hp[2]); root.add(w); return w; });
  root.traverse((o) => { if (o.isMesh) o.frustumCulled = true; });
  root.userData.wheels = wheels; root.userData.tailMat = tailMat;
  return { root, wheels, lights: { taillightMat: tailMat }, materials: M };
}

/** Exhaust backfire, brake-rotor glow and rear-tire smoke for the car you're driving. */
export class VehicleFX {
  constructor(scene, low = false) {
    this.scene = scene; this.max = low ? 60 : 160; this.idx = 0; this.brakeTemp = 0; this.flash = 0; this._prevThr = 0; this.car = null;
    this.pos = new Float32Array(this.max * 3); this.vel = new Float32Array(this.max * 3); this.life = new Float32Array(this.max); this.scl = new Float32Array(this.max);
    this.flameMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uIntensity; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), u.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), u.x), u.y); }
        void main(){ if (uIntensity <= 0.01) discard; float r = abs(vUv.x - 0.5) * 2.0, tp = 1.0 - vUv.y, q = n(vec2(vUv.x * 6.0, vUv.y * 8.0 - uTime * 45.0));
          float c = smoothstep(tp * (0.65 + 0.35 * q), 0.0, r) * (1.0 - vUv.y) * uIntensity;
          vec3 col = mix(vec3(1.0, 0.35, 0.04) * 3.5, vec3(0.45, 0.78, 1.0) * 5.0, smoothstep(0.35, 0.85, c)); gl_FragColor = vec4(col * c, c); }`,
    });
    const a = new THREE.PlaneGeometry(0.16, 0.65); a.rotateX(Math.PI / 2); a.translate(0, 0, -0.32); const b = a.clone(); b.rotateZ(Math.PI / 2);
    this.flames = [-0.64, -0.5, 0.5, 0.64].map((x) => { const g = new THREE.Group(); g.position.set(x, 0.23, -2.52); g.add(new THREE.Mesh(a, this.flameMat), new THREE.Mesh(b, this.flameMat)); return g; });
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(210,215,225,0.42)'); gr.addColorStop(0.5, 'rgba(170,178,190,0.18)'); gr.addColorStop(1, 'rgba(140,150,165,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.3 }), this.max);
    this.smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.smoke.frustumCulled = false; this._d = new THREE.Object3D(); this._w = new THREE.Vector3();
    this._d.scale.set(0, 0, 0); this._d.updateMatrix(); for (let i = 0; i < this.max; i++) this.smoke.setMatrixAt(i, this._d.matrix);
    scene.add(this.smoke);
  }
  attach(car) { // car: { mesh(root), phys }
    if (this.car === car) return; this.detach(); this.car = car; for (const f of this.flames) car.mesh.add(f);
  }
  detach() { if (this.car) { for (const f of this.flames) this.car.mesh.remove(f); shared().M.rotor.emissiveIntensity = 0; this.car = null; } }
  update(dt, t, camera) {
    const car = this.car, M = shared().M;
    if (car && car.phys) {
      const P = car.phys, s = P.state, c = P.controls, speed = Math.hypot(s[3], s[4], s[5]);
      // thermal brake rotors (shared material: only the car you drive heats up in practice)
      const braking = (c.brake + c.handbrake * 0.7) * Math.min(speed / 15, 1);
      this.brakeTemp = Math.max(0, Math.min(1, this.brakeTemp + (braking * 1.6 - this.brakeTemp * 0.45) * dt));
      M.rotor.emissiveIntensity = this.brakeTemp * this.brakeTemp * 6.5;
      // backfire on a sudden throttle lift at speed; blowtorch at full throttle
      if (this._prevThr - c.throttle > 0.45 && speed > 14) this.flash = 1;
      this._prevThr = c.throttle; this.flash = Math.max(0, this.flash - dt * 6.5);
      const flame = Math.max(this.flash, c.throttle > 0.9 && speed > 22 ? 0.45 : 0);
      this.flameMat.uniforms.uTime.value = t; this.flameMat.uniforms.uIntensity.value = flame;
      this.flames.forEach((f, i) => f.scale.set(1, 1, Math.max(0.001, flame * (0.8 + 0.4 * Math.sin(t * 60 + i * 1.7)))));
      this.backfire = this.flash > 0.95;
      // brake lights
      car.mesh.userData.tailMat.emissiveIntensity = c.brake > 0 || c.handbrake > 0 ? 6 : 2.5;
      // tire smoke: burnouts and drifts
      const y = P.yaw, lat = Math.abs(s[3] * Math.cos(y) - s[5] * Math.sin(y));
      const spin = Math.abs(P.wheels[2][3] * P.wheelRadius - P.forwardSpeed) > 2.5; // real wheelspin, not every launch
      if ((c.throttle > 0.7 && speed < 10 && spin) || lat > 3.2 || (c.handbrake > 0 && speed > 6)) {
        for (const w of [2, 3]) if (P.wheels[w][2] > 0.001 && Math.random() < 0.35) {
          car.mesh.userData.wheels[w].getWorldPosition(this._w);
          const i = this.idx; this.idx = (this.idx + 1) % this.max; const k = i * 3;
          this.pos[k] = this._w.x + (Math.random() - 0.5) * 0.22; this.pos[k + 1] = 0.08; this.pos[k + 2] = this._w.z + (Math.random() - 0.5) * 0.22;
          this.vel[k] = s[3] * 0.15 + (Math.random() - 0.5) * 1.1; this.vel[k + 1] = 0.65 + Math.random() * 0.6; this.vel[k + 2] = s[5] * 0.15 + (Math.random() - 0.5) * 1.1;
          this.life[i] = 1; this.scl[i] = 0.45 + Math.random() * 0.25;
        }
      }
    } else if (M.rotor.emissiveIntensity > 0) M.rotor.emissiveIntensity = Math.max(0, M.rotor.emissiveIntensity - dt * 2);
    let any = false;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue; any = true;
      this.life[i] -= dt * 0.85; const k = i * 3;
      if (this.life[i] <= 0) { this._d.scale.set(0, 0, 0); } else {
        this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
        const sz = this.scl[i] + (1 - this.life[i]) * 1.8; this._d.position.set(this.pos[k], this.pos[k + 1], this.pos[k + 2]); this._d.quaternion.copy(camera.quaternion); this._d.scale.set(sz, sz, sz);
      }
      this._d.updateMatrix(); this.smoke.setMatrixAt(i, this._d.matrix);
    }
    if (any) this.smoke.instanceMatrix.needsUpdate = true;
  }
}
