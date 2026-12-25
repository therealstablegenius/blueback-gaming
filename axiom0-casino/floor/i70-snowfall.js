/**
 * I-70 SNOWFALL — the flakes in the air and the low banks a plough leaves along the shoulders. Looks only: neither is read by the drive.
 * Both are made once, hidden, when the page has built everything else, and are drawn only while there is snow. One draw call each.
 * No Math.random here: the layout comes from hash().
 */
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wave = (x, seed) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return hash(i + seed) * (1 - t) + hash(i + 1 + seed) * t; };
const wrap = (v, size) => ((v % size) + size) % size;

/* ---- flakes. They hang in the world, not on the camera, so driving carries you through them. Every speed is a whole multiple of a
 * shared step: that lets the sums wrap round the box and stay exact however long the page is open. */
export const FLAKES = Object.freeze({ box: [60, 34, 60], desktop: 7000, phone: 3200, fall: 1.35, largest: 0.0125 }); // largest: share of the picture's height
export function createFlakes({ THREE, NIGHT, scene, small }) {
  const n = small ? FLAKES.phone : FLAKES.desktop, seed = new Float32Array(n * 3), own = new Float32Array(n * 4), [bx, by, bz] = FLAKES.box;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) seed[i * 3 + k] = hash(i * 7 + k * 1.37 + 0.5) * FLAKES.box[k];
    own.set([0.022 + 0.05 * hash(i * 7 + 3.1) ** 2, hash(i * 7 + 4.3) * 6.2832, 6 + Math.floor(hash(i * 7 + 5.7) * 6), 2 + Math.floor(hash(i * 7 + 6.9) * 4)], i * 4); // metres across, phase, fall, sway
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('own', new THREE.BufferAttribute(own, 4));
  const u = { middle: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(bx, by, bz) }, blown: { value: new THREE.Vector3() }, sway: { value: 0 }, high: { value: 720 }, lamp: { value: new THREE.Vector3() }, aim: { value: new THREE.Vector3() }, lit: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 own; uniform vec3 middle, box, blown, lamp, aim; uniform float sway, high, lit; varying float vA; varying vec3 vC;
void main() {
  vec3 at = position + vec3(blown.x, -blown.y, blown.z) * own.z;
  vec3 p = middle + mod(at - middle, box) - box * .5;
  p.xz += .3 * vec2(sin(own.y + sway * own.w), cos(own.y * 1.7 + sway * (own.w + 1.)));
  vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float away = max(.1, -v.z);
  float px = own.x * high * projectionMatrix[1][1] * .5 / away, big = high * ${FLAKES.largest.toFixed(4)}, least = max(1.8, high * .0026);
  gl_PointSize = clamp(px * 1.5, least, big);
  // one that would be bigger than that is too close to be in focus: it fades instead of growing. One smaller than a dot gets fainter
  vA = ${NIGHT ? '.85' : '.95'} * min(1., .35 + px * 1.2 / least) * smoothstep(1.4, 4.5, away) * (1. - smoothstep(30., 52., away)) * (1. - smoothstep(box.y * .42, box.y * .5, abs(p.y - middle.y)));
  ${NIGHT ? `vec3 d = p - lamp; float far = length(d);
  vC = vec3(.80, .85, .93) + vec3(.95, .86, .70) * lit * smoothstep(.86, .985, dot(d, aim) / max(far, .1)) / (1. + far * far / 260.);` : 'vC = vec3(.97, .98, 1.);'}
}`,
    fragmentShader: 'varying float vA; varying vec3 vC; void main() { float r = length(gl_PointCoord - .5) * 2., a = vA * (1. - smoothstep(.3, 1., r)); if (a < .01) discard; gl_FragColor = vec4(vC, a); }' });
  const points = new THREE.Points(g, material); points.name = 'i70-flakes'; points.frustumCulled = false; points.visible = false; points.renderOrder = 4; scene.add(points);
  const look = new THREE.Vector3(); let time = 0;
  return {
    points, material,
    /** high = the height of the picture in real pixels; car = what the headlamps are fixed to, or null. */
    update(dt, camera, high, car) {
      dt = Math.max(0, Math.min(0.1, dt)); time += dt; const gust = 0.9 + 0.5 * Math.sin(time * 0.23) + 0.25 * Math.sin(time * 0.71); // metres a second, sideways
      const b = u.blown.value; b.set(wrap(b.x + gust * dt / 8, bx), wrap(b.y + FLAKES.fall * dt / 8, by), wrap(b.z + gust * 0.45 * dt / 8, bz)); u.sway.value = wrap(u.sway.value + 0.42 * dt, Math.PI * 2);
      camera.getWorldDirection(look); u.middle.value.copy(camera.position).addScaledVector(look.setY(0).normalize(), 22); u.middle.value.y += 7; u.high.value = high;
      u.lit.value = car ? 1 : 0; if (car) { u.aim.value.set(0, 0, 1).applyQuaternion(car.quaternion); u.lamp.value.copy(car.position).addScaledVector(u.aim.value, 2).setY(0.75); }
    },
  };
}

/* ---- ploughed banks: [metres from the centreline, share of the height, how clean] across, a row every STEP metres along, both sides of both carriageways */
export const BANK = Object.freeze({ step: 4, behind: 10, ahead: 110, outer: [[17.0, 0, 0.45], [17.6, 0.62, 0.62], [18.3, 1, 0.92], [19.2, 0.55, 1], [20.6, 0, 1]], inner: [[6.75, 0, 0.45], [6.2, 0.6, 0.62], [5.6, 0.85, 0.92], [5.0, 0.4, 1], [4.2, 0, 1]] });
/** Height of the bank in metres at row k: lumpy, 0.2 to 0.5, nothing on a bridge. bare(s) = no bank here. */
export const bankHeight = (k, side, bare = () => false) => bare(k * BANK.step) ? 0 : 0.2 + 0.16 * wave(k / 5.3, side * 71 + 9) + 0.14 * wave(k / 1.3, side * 37 + 4);
export function createBanks({ THREE, scene, pos, bare }) {
  const LINES = [[1, BANK.outer], [-1, BANK.outer], [1, BANK.inner], [-1, BANK.inner]], ROWS = BANK.behind + BANK.ahead + 1, per = LINES.length * 5, count = ROWS * per, idx = [], strip = [];
  for (let l = 0; l < LINES.length; l++) for (let j = 0; j < 4; j++) { const a = l * 5 + j, b = a + 1, c = a + per, d = c + 1; (l === 0 || l === 3) ? strip.push(a, b, c, b, d, c) : strip.push(a, c, b, b, c, d); }
  for (let r = 0; r + 1 < ROWS; r++) for (const i of strip) idx.push(r * per + i);
  const g = new THREE.BufferGeometry(), P = new Float32Array(count * 3), N = new Float32Array(count * 3), C = new Float32Array(count * 3), set = { position: P, normal: N, color: C };
  for (const [k, a] of Object.entries(set)) g.setAttribute(k, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true }), mesh = new THREE.Mesh(g, material); mesh.name = 'i70-banks'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; mesh.position.y = -0.03; scene.add(mesh);
  const rows = new Map(), v = new THREE.Vector3(); let at = null;
  /** One row across. Everything about it follows from k, so a row looks the same whenever you pass it. */
  function row(k) {
    const p = new Float32Array(per * 3), c = new Float32Array(per * 3), s = k * BANK.step;
    LINES.forEach(([side, shape], l) => {
      const h = bankHeight(k, side + l * 3, bare), shift = (wave(k / 2.9, side * 13 + l * 5) - 0.5) * 0.5 + (hash(k * 3.7 + l) - 0.5) * 0.24;
      shape.forEach(([d, y, clean], j) => {
        const q = (l * 5 + j) * 3, lump = j && j < 4 ? 0.82 + 0.36 * hash(k * 11.3 + l * 5 + j) : 1, off = side * (d + (j ? shift * (shape === BANK.inner ? -1 : 1) : 0));
        pos(s, off, 0, v); p.set([v.x, y * h * lump, v.z], q); c.fill(clean * (0.88 + 0.12 * hash(k * 5 + q)), q, q + 3);
      });
    });
    return { p, c, n: null };
  }
  // Area-weighted vertex normals from the actual indexed triangles, not the
  // ideal profile slope. Curves, lateral jitter, lumps and bridge taper all
  // contribute to the light. The two non-rendered neighbour rows make normals
  // independent of the moving window's edges, so the same row never relights.
  function normalRow(k) {
    const current=rows.get(k);
    if(current.n)return current.n;
    const n=new Float32Array(per*3);
    function sum(a,b,upper) {
      for(let i=0;i<strip.length;i+=3){
        const ia=strip[i],ib=strip[i+1],ic=strip[i+2],a0=ia<per?a:b,b0=ib<per?a:b,c0=ic<per?a:b;
        const ai=(ia%per)*3,bi=(ib%per)*3,ci=(ic%per)*3;
        const ux=c0[ci]-b0[bi],uy=c0[ci+1]-b0[bi+1],uz=c0[ci+2]-b0[bi+2];
        const vx=a0[ai]-b0[bi],vy=a0[ai+1]-b0[bi+1],vz=a0[ai+2]-b0[bi+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        for(let j=0;j<3;j++){
          const id=strip[i+j];
          if((id>=per)!==upper)continue;
          const at=(id%per)*3;n[at]+=nx;n[at+1]+=ny;n[at+2]+=nz;
        }
      }
    }
    sum(rows.get(k-1).p,current.p,true);
    sum(current.p,rows.get(k+1).p,false);
    for(let i=0;i<n.length;i+=3){
      const len=Math.hypot(n[i],n[i+1],n[i+2]);
      if(len>0){n[i]/=len;n[i+1]/=len;n[i+2]/=len;}else n[i+1]=1;
    }
    return current.n=n;
  }
  return {
    mesh, material, info: () => ({ rows: Math.max(0, rows.size - 2), cachedRows: rows.size, triangles: idx.length / 3 }),
    /** s along the road, dir the way you face, cover how deep the snow lies (0 to 1). */
    update(s, dir, cover) {
      if (!(mesh.visible = cover > 0.2)) return; mesh.scale.y = Math.min(1, (cover - 0.2) / 0.8);
      const near = Math.round(s / BANK.step / 6) * 6, key = near * 2 + (dir > 0 ? 1 : 0); if (key === at) return; at = key;
      const lo = near - (dir > 0 ? BANK.behind : BANK.ahead);
      for (const k of rows.keys()) if (k < lo-1 || k > lo+ROWS) rows.delete(k);
      for(let k=lo-1;k<=lo+ROWS;k++)if(!rows.has(k))rows.set(k,row(k));
      for(let r=0;r<ROWS;r++){
        const k=lo+r,entry=rows.get(k),at=r*per*3;
        P.set(entry.p,at);C.set(entry.c,at);N.set(normalRow(k),at);
      }
      for (const k of Object.keys(set)) g.attributes[k].needsUpdate = true;
    },
  };
}
