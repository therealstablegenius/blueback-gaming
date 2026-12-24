/**
 * I-70 ROAD KIT — the high-graphics look for the I-70 game (assets/photoreal, see its MANIFEST.md).
 * Presentation only: it reads the drive state and never writes it. Nothing here touches lanes, collisions,
 * traffic, scoring or the run record. i70.js loads it lazily on capable desktops; until every file has loaded,
 * and again if anything fails, the original look stays on screen.
 */
export const KIT_FILES = Object.freeze({ road: 'i70-kit-road.glb', rail: 'i70-kit-guardrail.glb', railFar: 'i70-kit-guardrail-lod1.glb', sign: 'i70-kit-sign-kc.glb', grass: 'i70-kit-grass-base.webp', grassN: 'i70-kit-grass-normal.webp', night: 'i70-kit-night-env.webp' });

/* Paint and pavement edges, in metres right of the centreline. These are the lines the original road texture draws
 * and the edges the game drives by; the kit follows them. */
export const PROFILE = Object.freeze({ inner: 6.5, yellow: 7.5, dash: 11.2, white: 14.9, outer: 17.5, rail: 22, dashLen: 3.048, dashCycle: 12.192 });
const TILE = 3.658, STEP = 6.096, CHUNK = STEP * 16, RAIL = 3.81;

/** 'high' or 'low'. ?quality=high|low overrides the guess, but phones and tablets always keep the original look. */
export function pickTier({ quality = null, coarse = false, touch = false, width = 0, cores = 0, memory = null, saveData = false, maxTexture = 0, gpu = '' } = {}) {
  if (coarse || touch || quality === 'low') return 'low';
  if (quality === 'high') return 'high';
  if (saveData || width < 1000 || cores < 4 || (memory !== null && memory < 4) || maxTexture < 8192) return 'low';
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu) ? 'low' : 'high';
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How brightly retroreflective sheeting returns the driver's own headlights: 0.35 (sky glow only) … 1 (in the beam).
 *  dist metres, offAxis radians between the car's heading and the sign, facing = cosine at the sign face. */
export function retroGlow(dist, offAxis, facing) {
  if (facing <= 0) return 0;
  return 0.35 + 0.65 * (1 - smooth(0.1, 0.6, offAxis)) * smooth(0, 0.5, facing) * Math.min(1, 75 / Math.max(dist, 1));
}

/** Watches real frame times (seconds, never clamped) and says when a machine is too slow for the kit: more than half the
 *  frames under 28 a second, judged once at least 5 frames and 6 seconds have passed not counting the longest frame.
 *  Any frame counts however slow, but one long stall can neither fill the window nor decide it. */
export function slowWatch(limit = 1 / 28, span = 6) {
  let times = [], total = 0, longest = 0, skip = false;
  return {
    skipNext() { skip = true; }, // the gap while the page was hidden is not a frame
    frame(raw) {
      if (skip) { skip = false; return false; }
      times.push(raw); total += raw; longest = Math.max(longest, raw);
      if (times.length < 5 || total - longest < span) return false;
      const middle = times.sort((a, b) => a - b)[times.length >> 1]; times = []; total = longest = 0;
      return middle > limit;
    },
  };
}

/* GLSL shared by asphalt and grass: world position plus a cheap value noise to break up tile repeats. */
const NOISE = `varying vec3 vKitW;
float kitH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float kitN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(kitH(i), kitH(i+vec2(1,0)), f.x), mix(kitH(i+vec2(0,1)), kitH(i+vec2(1,1)), f.x), f.y); }\n`;
function patch(material, key, head, colour, vertHead = '', vert = '') {
  material.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vKitW;\n' + vertHead + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKitW = (modelMatrix * vec4(position, 1.)).xyz;' + vert);
    s.fragmentShader = NOISE + head + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + colour);
  };
  material.customProgramCacheKey = () => key;
}

export async function loadRoadKit({ THREE, renderer, scene, camera, NIGHT, turf = null, pos, center, length, scale, rivers, legacy, base = new URL('./', import.meta.url) }) {
  const url = (k) => new URL(KIT_FILES[k], base).href;
  const { GLTFLoader, MeshoptDecoder } = await import('./i70-kit-loaders.js');
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tex = new THREE.TextureLoader();
  const names = Object.keys(KIT_FILES).filter((k) => k !== 'night' || NIGHT), owned = [];
  const loaded = await Promise.allSettled(names.map((k) => KIT_FILES[k].endsWith('.glb') ? gltf.loadAsync(url(k)) : tex.loadAsync(url(k))));
  const bin = (o) => { if (o?.isTexture) o.dispose(); else o?.scene?.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const v of Object.values(m.material)) if (v?.isTexture) v.dispose(); m.material.dispose(); } }); };
  const failed = loaded.findIndex((r) => r.status === 'rejected');
  if (failed >= 0) { loaded.forEach((r) => bin(r.value)); throw new Error(`${KIT_FILES[names[failed]]}: ${loaded[failed].reason?.message || 'failed to load'}`); }
  const A = Object.fromEntries(names.map((k, i) => [k, loaded[i].value])); owned.push(...Object.values(A));

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), P = PROFILE, group = new THREE.Group(); group.name = 'i70-road-kit';
  const meshes = (g) => { const out = []; g.scene.updateMatrixWorld(true); g.scene.traverse((m) => { if (m.isMesh) out.push(m); }); return out; };
  const mats = (g) => meshes(g).map((m) => m.material);
  const tune = (m) => { for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = aniso; return m; };

  /* ---- pavement: the kit's 40 ft cross-section swept along the game's own curve, 97.5 m at a time */
  const roadMats = mats(A.road), asphalt = tune(roadMats.find((m) => /asphalt/i.test(m.name))), paint = tune(roadMats.find((m) => /marking/i.test(m.name)));
  if (!asphalt?.map || !paint?.map) throw new Error('road kit materials missing');
  asphalt.normalScale.setScalar(NIGHT ? 0.45 : 0.7);
  patch(asphalt, 'i70-asphalt', '', `{ // second sample at another offset hides the 12 ft repeat; slow tint = patching and oxidation
   vec3 other = texture2D(map, vMapUv + vec2(0., .43)).rgb; float k = smoothstep(.35, .65, kitN(vKitW.xz / 5.3));
   diffuseColor.rgb = mix(diffuseColor.rgb, other, k) * mix(.80, 1.16, kitN(vKitW.xz / 31.) * .6 + kitN(vKitW.xz / 9.) * .4); }`);
  paint.polygonOffset = true; paint.polygonOffsetFactor = -2; paint.polygonOffsetUnits = -4; paint.depthWrite = false;
  // [d from, d to, y from, y to, u from, u to, v shift]: v shifts per lane so both lanes don't crack in step
  const SURFACE = [[P.inner - 0.6, P.inner, -0.07, 0.02, 0, 0.16, 0], [P.inner, P.yellow - 0.1, 0.02, 0.02, 0.67, 0.92, 0.2], [P.yellow - 0.1, P.dash, 0.02, 0.02, 0, 1, 0], [P.dash, P.white + 0.1, 0.02, 0.02, 0, 1, 0.37], [P.white + 0.1, P.outer, 0.02, 0.02, 0, 0.67, 0.71], [P.outer, P.outer + 0.6, 0.02, -0.07, 0, 0.16, 0]];
  const LINES = [[P.yellow, 2], [P.white, 1], [P.white + 0.7, 3], [P.inner + 0.42, 3]], HALF = 0.152;
  const v3 = new THREE.Vector3();
  function build(side, s0, s1, rows, strips, material, origin) {
    const p = [], n = [], uv = [], kr = [], idx = [];
    for (const [d0, d1, y0, y1, u0, u1, v0, a = s0, b = s1, vs = TILE] of strips) {
      const count = a === s0 && b === s1 ? rows : 1, first = p.length / 3, vBase = Math.floor(s0 / vs);
      for (let i = 0; i <= count; i++) { const s = a + (b - a) * i / count; for (const [d, y, u] of [[d0, y0, u0], [d1, y1, u1]]) { pos(s, side * d, y, v3); p.push(v3.x - origin.x, v3.y, v3.z - origin.z); n.push(0, 1, 0); uv.push(u, s / vs - vBase + v0); kr.push(side * d, s); } }
      for (let i = 0; i < count; i++) { const q = first + i * 2; side > 0 ? idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) : idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('kitR', new THREE.Float32BufferAttribute(kr, 2)); /* metres right of the centreline and along the road, for i70-snow.js */ g.setIndex(idx);
    const m = new THREE.Mesh(g, material); m.position.copy(origin); m.receiveShadow = true; return m;
  }
  const chunks = new Map(), REACH = Math.ceil(1600 / CHUNK);
  // 6 m rows on straight road, 1.5 m rows where any two rows differ by more than 2 degrees, so tight bends have no corners in their lines
  function rowsFor(s0) {
    const across = (i) => pos(s0 + i * STEP, 1).sub(pos(s0 + i * STEP, 0)); let a = across(0), b;
    for (let i = 1; i <= 16; i++, a = b) { b = across(i); if (Math.abs(a.x * b.z - a.z * b.x) > 0.035) return 64; }
    return 16;
  }
  function makeChunk(k) {
    const g = new THREE.Group(), s0 = k * CHUNK, s1 = s0 + CHUNK, rows = rowsFor(s0), o = pos(s0, 0, 0, new THREE.Vector3());
    const strips = LINES.map(([d, col]) => [d - HALF, d + HALF, 0.0225, 0.0225, col / 4 + 0.03, (col + 1) / 4 - 0.03, 0, s0, s1, P.dashLen]);
    for (let s = Math.ceil(s0 / P.dashCycle - 1e-6) * P.dashCycle; s < s1 - 0.01; s += P.dashCycle) strips.push([P.dash - HALF, P.dash + HALF, 0.0225, 0.0225, 0.03, 0.22, 0, s, s + P.dashLen, P.dashLen]);
    for (const side of [1, -1]) g.add(build(side, s0, s1, rows, SURFACE, asphalt, o), build(side, s0, s1, rows, strips, paint, o));
    g.add(verge(s0, s1, rows, o));
    group.add(g); return g;
  }
  const dropChunk = (g) => { group.remove(g); g.children.forEach((m) => m.geometry.dispose()); };
  function updateRoad(s) {
    const c = Math.floor(s / CHUNK), lo = Math.max(c - REACH, Math.floor(-200 / CHUNK)), hi = Math.min(c + REACH, Math.floor((length + 200) / CHUNK));
    for (const [k, g] of chunks) if (k < lo || k > hi) { dropChunk(g); chunks.delete(k); }
    for (let k = lo; k <= hi; k++) if (!chunks.has(k)) chunks.set(k, makeChunk(k));
  }

  /* ---- guardrail: one W-beam panel per 12 ft 6 in, on the line where the game already stops the car (r = 21) */
  const NEAR = 20, FAR = 180;
  function railSet(g, count, skin) {
    return meshes(g).map((m) => {
      const geo = m.geometry.clone(); owned.push(geo);
      for (const name of ['position', 'normal']) { const a = geo.attributes[name], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } geo.setAttribute(name, new THREE.BufferAttribute(f, 3)); }
      if (geo.attributes.uv.isInterleavedBufferAttribute) { const a = geo.attributes.uv, f = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { f[i * 2] = a.getX(i); f[i * 2 + 1] = a.getY(i); } geo.setAttribute('uv', new THREE.BufferAttribute(f, 2)); }
      geo.applyMatrix4(m.matrixWorld);
      const im = new THREE.InstancedMesh(geo, skin.get(m.material.name), count); im.frustumCulled = false; im.receiveShadow = im.castShadow = true; group.add(im); owned.push(im); return im;
    });
  }
  const skin = new Map(mats(A.rail).map((m) => [m.name, tune(m)]));
  const railNear = railSet(A.rail, NEAR * 2, skin), railFar = railSet(A.railFar, FAR * 2, skin);
  const onBridge = (s) => rivers.some((r) => Math.abs(r.mile * scale - s) < 64);
  const m4 = new THREE.Matrix4(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), ax = new THREE.Vector3(), az = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let railAt = null;
  function updateRail(s, dir) {
    const at = Math.round(s / RAIL / 4) * 4, key = at * dir; if (key === railAt) return; railAt = key;
    let near = 0, far = 0, cast = 0; const lo = dir > 0 ? at - 12 : at - 170, hi = dir > 0 ? at + 170 : at + 12, mid = at + dir * 6; // 45 m behind, 650 m ahead
    for (let n = 0; n < hi - lo; n++) { // nearest first, so the ones past the reach of the sun's shadows can be left out of them
      const k = dir > 0 ? lo + n : hi - 1 - n;
      if (k * RAIL < -150 || k * RAIL > length + 60 || onBridge(k * RAIL)) continue;
      for (const side of [1, -1]) {
        pos(k * RAIL, side * (P.rail + 0.4), 0, a3); pos((k + 1) * RAIL, side * (P.rail + 0.4), 0, b3); if (side > 0) { v3.copy(a3); a3.copy(b3); b3.copy(v3); } // panel runs +X with its face to the road
        ax.subVectors(b3, a3); az.crossVectors(ax, UP).normalize(); ax.divideScalar(RAIL); m4.makeBasis(ax, UP, az).setPosition(a3.x, -0.04, a3.z);
        if (Math.abs(k - mid) < NEAR / 2 && near < NEAR * 2) { for (const im of railNear) im.setMatrixAt(near, m4); near++; } else if (far < FAR * 2) { for (const im of railFar) im.setMatrixAt(far, m4); far++; if (n * RAIL < 190) cast = far; }
      }
    }
    for (const im of railNear) { im.count = near; im.instanceMatrix.needsUpdate = true; } for (const im of railFar) { im.count = far; im.instanceMatrix.needsUpdate = true; im.onBeforeShadow = () => { im.count = cast; }; im.onAfterShadow = () => { im.count = far; }; }
  }

  /* ---- right-of-way grass, locked to the world while its plane follows the car */
  for (const t of [A.grass, A.grassN]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; } A.grass.colorSpace = THREE.SRGBColorSpace;
  const grassGeo = new THREE.PlaneGeometry(6000, 6000, 48, 48); { const p = grassGeo.attributes.position, u = grassGeo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2, p.getY(i) / 2); }
  const grassMat = new THREE.MeshLambertMaterial({ map: A.grass, normalMap: A.grassN }); grassMat.color.setScalar(NIGHT ? 0.85 : 1.35); grassMat.normalScale.setScalar(0.8);
  const TURF = `vec2 w = vKitW.xz; vec3 wide = texture2D(map, w * .083).rgb; float m = kitN(w / 41.) * .6 + kitN(w / 7.) * .4;
   vec3 g = mix(diffuseColor.rgb, diffuse * wide, .4); g *= mix(vec3(.72, .80, .66), vec3(1.30, 1.18, .98), m);${turf ? ` // the season: straw-coloured, with some green left in the hollows
   g = mix(g, vec3(dot(g, vec3(.3, .59, .11))) * vec3(${turf.colour.map((v) => v.toFixed(3))}), ${turf.most.toFixed(3)} * mix(.62, 1., smoothstep(.25, .6, m)));` : ''} diffuseColor.rgb = g;`;
  patch(grassMat, 'i70-grass', '', `{ ${TURF} }`);
  const grass = new THREE.Mesh(grassGeo, grassMat); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; grass.renderOrder = 1; /* after the road, so covered ground is never shaded */ group.add(grass); owned.push(grassGeo, grassMat);

  /* ---- dirt and gravel at the pavement edges: strips of the same grass swept with each road chunk. Their outer borders are plain
   * turf, so they melt into the plane below; kitD is metres right of the centreline, straight from the sweep. */
  const own = (t) => { const c = t.clone(); c.offset.set(0, 0); c.needsUpdate = true; owned.push(c); return c; }; // the plane's offsets slide with the car
  const vergeMat = new THREE.MeshLambertMaterial({ map: own(A.grass), normalMap: own(A.grassN), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); vergeMat.color.copy(grassMat.color); vergeMat.normalScale.copy(grassMat.normalScale); owned.push(vergeMat);
  patch(vergeMat, 'i70-verge', 'varying float vKitD;\n', `{ ${TURF} float d = abs(vKitD), edge = min(abs(d - 6.3), abs(d - 17.8)) + (kitN(w * 1.7) - .5) * .8;
   diffuseColor.rgb = mix(diffuse * vec3(.17, .15, .12) * mix(.6, 1.35, kitN(w * 23.)), g, smoothstep(.25, 1.25, edge)); }`, 'attribute float kitD; varying float vKitD;\n', ' vKitD = kitD;');
  const VERGE = [[P.inner - 2.2, P.inner + 0.3], [P.outer - 0.2, P.outer + 2.3]], c3 = new THREE.Vector3();
  function verge(s0, s1, rows, o) {
    const p = [], n = [], uv = [], kd = [], idx = [], ux = Math.floor(o.x / 2) * 2, uz = Math.floor(o.z / 2) * 2;
    for (const side of [1, -1]) for (const [d0, d1] of VERGE) {
      const first = p.length / 3;
      for (let i = 0; i <= rows; i++) for (const d of [d0, d1]) { pos(s0 + (s1 - s0) * i / rows, side * d, -0.045, c3); p.push(c3.x - o.x, c3.y, c3.z - o.z); n.push(0, 1, 0); uv.push((c3.x - ux) / 2, (uz - c3.z) / 2); kd.push(side * d); }
      for (let i = 0; i < rows; i++) { const q = first + i * 2; side > 0 ? idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) : idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, a, size] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['kitD', kd, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, size)); g.setIndex(idx);
    const m = new THREE.Mesh(g, vergeMat); m.position.copy(o); m.receiveShadow = true; m.renderOrder = 0.5; return m; // after the road, before the turf
  }

  /* ---- advance guide sign, eastbound: one mile (55 m here) before Exit 4B, the second Kansas City exit */
  const sign = A.sign.scene, SIGN_S = (4.42 - 1) * scale; { const a = pos(SIGN_S, P.rail + 4.1, -0.05, new THREE.Vector3()), b = pos(SIGN_S - 1, P.rail + 4.1, 0, new THREE.Vector3()); sign.position.copy(a); sign.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - 0.05; }
  const signFace = mats(A.sign).find((m) => /sheeting/i.test(m.name)); if (!signFace) throw new Error('sign face material missing');
  mats(A.sign).forEach(tune); signFace.emissive.set(0xffffff); signFace.emissiveMap = signFace.map; signFace.emissiveIntensity = 0; sign.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); group.add(sign);
  const steel = [...skin.values()].find((m) => /galvanized/i.test(m.name)).clone(); owned.push(steel);

  /* ---- the game's own exit gantries and mile markers get the same sheeting and the kit's steel (materials only) */
  const retro = []; // { mesh, group, old, mat }
  for (const { g, panel } of legacy.panels) retro.push({ mesh: panel, group: g, old: panel.material, mat: null });
  const posts = []; for (const { g } of legacy.panels) g.traverse((m) => { if (m.isMesh && m.material === legacy.postMat) posts.push(m); });
  const surfaces = { road: [asphalt], paint: [paint], field: [grassMat, vergeMat], rail: [...skin.values()], post: [steel], sign: [], onSheet: null }; // for i70-snow.js; onSheet hears of sign faces made later
  let on = false;
  function sheeting(r) { if (!r.old.map) return null; const m = new THREE.MeshStandardMaterial({ map: r.old.map, emissive: 0xffffff, emissiveMap: r.old.map, emissiveIntensity: 0.25, roughness: 0.55, shadowSide: THREE.DoubleSide }); owned.push(m); surfaces.sign.push(m); surfaces.onSheet?.(m); return m; }
  const eye = new THREE.Vector3(), fwd = new THREE.Vector3(), to = new THREE.Vector3(), face = new THREE.Vector3(), signs = [{ mesh: sign, group: sign, mat: signFace, y: 3.8 }];
  function updateSigns(player) {
    if (player) { eye.copy(player.position).setY(0.75); fwd.set(0, 0, 1).applyQuaternion(player.quaternion); } else { eye.copy(camera.position); camera.getWorldDirection(fwd); }
    for (const r of retro) { if (!r.group.visible) continue; if (!r.mat) { r.mat = sheeting(r); if (!r.mat) continue; } if (r.mesh.material !== r.mat) r.mesh.material = r.mat; r.mat.emissiveIntensity = glow(r); }
    for (const r of signs) r.mat.emissiveIntensity = glow(r);
  }
  function glow(r) {
    if (!NIGHT) return 0.28; // sheeting is a little brighter than paint even in shade
    to.copy(r.group.position).setY(r.y ?? 5).sub(eye); const d = to.length(); to.divideScalar(d); face.set(0, 0, 1).applyQuaternion(r.group.quaternion);
    return retroGlow(d, Math.acos(Math.min(1, Math.max(-1, to.dot(fwd)))), -to.dot(face));
  }

  /* ---- image-based light. Night: the kit HDRI, reflections and fill only (its horizon isn't Missouri, so it is never drawn). Day: this sky. */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { horizon: { value: scene.fog.color }, zenith: { value: new THREE.Color(NIGHT ? 0x070b18 : 0x2f7fd8) }, glow: { value: new THREE.Color(NIGHT ? 0x4a3a2c : 0xfff4e0) }, glowK: { value: NIGHT ? 0.35 : 0.25 }, below: { value: new THREE.Color(NIGHT ? 0x05070a : 0x4c5a38) }, capture: { value: 1 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; gl_Position.z *= .999999; }',
    fragmentShader: 'uniform vec3 horizon, zenith, glow, below; uniform float glowK, capture; varying vec3 vDir; void main(){ float h = normalize(vDir).y; vec3 c = mix(horizon, zenith, smoothstep(0., .6, h)); c += glow * glowK * exp(-max(h, 0.) * 9.) * smoothstep(0., .03, h); if (capture > .5) c = mix(c, below, smoothstep(.0, -.06, h)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  sky.renderOrder = 2; /* last of the solids: only where nothing else drew */ sky.frustumCulled = false; owned.push(sky.geometry, sky.material);
  const pmrem = new THREE.PMREMGenerator(renderer); let env;
  if (NIGHT) {
    const img = A.night.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const px = x.getImageData(0, 0, c.width, c.height).data, half = new Uint16Array(px.length), one = THREE.DataUtils.toHalfFloat(1), lut = Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat(2 ** (i / 255 * 16 - 10)));
    for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) { const a = (y * c.width + i) * 4, b = ((c.height - 1 - y) * c.width + i) * 4; half[b] = lut[px[a]]; half[b + 1] = lut[px[a + 1]]; half[b + 2] = lut[px[a + 2]]; half[b + 3] = one; }
    const t = new THREE.DataTexture(half, c.width, c.height, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; env = pmrem.fromEquirectangular(t); t.dispose();
  } else { // lit by a paler sky than the one drawn, or asphalt and steel turn blue
    const s = new THREE.Scene(), u = sky.material.uniforms, seen = [u.zenith.value, u.horizon.value]; u.zenith.value = new THREE.Color(0xa9b2ba); u.horizon.value = new THREE.Color(0xd3d6d8); s.add(sky); env = pmrem.fromScene(s, 0.02, 1, 3000); s.remove(sky); [u.zenith.value, u.horizon.value] = seen; }
  sky.material.uniforms.capture.value = 0; pmrem.dispose(); group.add(sky); owned.push(env);

  // Only the kit's own materials take it: on every block building and tree it doubled the frame cost for little gain.
  for (const m of [...skin.values(), steel, ...mats(A.sign), ...(NIGHT ? [asphalt, paint] : [])]) { m.envMap = env.texture; m.envMapIntensity = NIGHT ? 0.9 : 0.6; }

  function apply() {
    on = true; group.visible = true; for (const m of legacy.roads) m.visible = false; legacy.ground.visible = false;
    for (const m of posts) m.material = steel;
  }
  function revert() {
    on = false; group.visible = false; for (const m of legacy.roads) m.visible = true; legacy.ground.visible = true;
    for (const m of posts) m.material = legacy.postMat; for (const r of retro) r.mesh.material = r.old;
  }
  function update(st, player) {
    updateRoad(st.s); updateRail(st.s, player ? st.dir : 1); updateSigns(player);
    const c = center(st.s); grass.position.set(c.x, -0.05, c.z); const ox = (c.x / 2) % 1, oy = (-c.z / 2) % 1; A.grass.offset.set(ox, oy); A.grassN.offset.set(ox, oy);
    sky.position.copy(camera.position);
  }
  function dispose() { if (on) revert(); scene.remove(group); for (const g of chunks.values()) dropChunk(g); chunks.clear(); for (const o of owned) o.isTexture || o.scene ? bin(o) : o.dispose?.(); }
  scene.add(group); group.visible = false;
  return { group, apply, revert, update, dispose, get on() { return on; }, surfaces, zenith: sky.material.uniforms.zenith.value, info: () => ({ chunks: chunks.size, railNear: railNear[0].count, railFar: railFar[0].count, signGlow: signFace.emissiveIntensity }) };
}
