/**
 * START YO DIESEL — THE WORLD YOU SEE. Sky, light, land, road, roadside, yards and city blocks for diesel.js.
 * Presentation only: nothing here is read by the rules, the truck physics, docking, money or the run record.
 * Distances are metres. +X is east and +Z is south, so the board's Kansas City GO corner is north-west.
 */
import * as THREE from './three.module.js';
import { createTrees } from './i70-trees.js';
import { bareOak, seasonFor } from './i70-season.js';

const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, fract = (v) => v - Math.floor(v);
const hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** A repeatable stream: every visit builds the same country. */
const stream = (seed) => { let i = 0; return (a = 0, b = 1) => a + hash(seed, ++i) * (b - a); };

const NOISE = `
float dzH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dzN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(dzH(i), dzH(i+vec2(1,0)), f.x), mix(dzH(i+vec2(0,1)), dzH(i+vec2(1,1)), f.x), f.y); }
`;
/** Adds world position and our own code to a standard material. Kept as plain hooks so kc-ground.js can still lay snow on top. */
function patch(material, key, { head = '', colour = '', rough = '', glow = '', uniforms = {} }) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vDzW; varying vec2 vDzUv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDzW = (modelMatrix * vec4(position, 1.)).xyz; vDzUv = uv;');
    s.fragmentShader = 'varying vec3 vDzW; varying vec2 vDzUv;\n' + NOISE + head + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + colour)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

/* ---------------- one draw per material: everything that never moves is built into a few big meshes ---------------- */
class Batch {
  constructor() { this.parts = new Map(); this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); }
  at(matrix) { this.m.copy(matrix); this.nm.getNormalMatrix(matrix); return this; }
  geo(material, g, color = [1, 1, 1], local = null) {
    let b = this.parts.get(material); if (!b) this.parts.set(material, b = { p: [], n: [], u: [], c: [] });
    const h = g.index ? g.toNonIndexed() : g, P = h.attributes.position, N = h.attributes.normal, U = h.attributes.uv, v = new THREE.Vector3(), full = local ? this.m.clone().multiply(local) : this.m, nm = local ? new THREE.Matrix3().getNormalMatrix(full) : this.nm;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(full); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); b.c.push(...color); }
  }
  /** A block whose faces are measured in metres, so brick and windows keep their real size. */
  box(material, w, h, d, x, y, z, { color, tile = 1, turn = 0, u0 = 0, open = false } = {}) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, flat = open && (f === 2 || f === 3); U.setXY(i, flat ? 0.002 : u0 + U.getX(i) * spans[f][0] / tile, flat ? 0.002 : U.getY(i) * spans[f][1] / tile); }
    this.geo(material, g, color, new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); g.dispose();
  }
  cyl(material, r0, r1, h, x, y, z, color, axis = 'y', seg = 10) {
    const g = new THREE.CylinderGeometry(r0, r1, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2);
    this.geo(material, g, color, new THREE.Matrix4().makeTranslation(x, y, z)); g.dispose();
  }
  decal(material, w, d, x, y, z, color) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); this.geo(material, g, color, new THREE.Matrix4().makeTranslation(x, y, z)); g.dispose(); }
  build(scene, name) {
    for (const [material, b] of this.parts) {
      const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      const m = new THREE.Mesh(g, material); m.name = `${name}-${material.name || 'part'}`; m.castShadow = !material.userData.flat; m.receiveShadow = true; scene.add(m);
    }
    this.parts.clear();
  }
}

/** A repeating tile of soft noise for clouds. */
function cloudTile(size = 256) {
  const rnd = stream(51), px = new Uint8Array(size * size * 4), s = (t) => t * t * (3 - 2 * t);
  const layers = [4, 8, 16, 32, 64].map((n) => { const g = Float32Array.from({ length: n * n }, () => rnd()); return (x, y) => { const a = x * n, b = y * n, i = Math.floor(a), j = Math.floor(b), u = s(a - i), v = s(b - j), at = (p, q) => g[(q % n) * n + p % n]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4, n = layers.map((f) => f(x / size, y / size)); px[k] = 255 * (n[0] * 0.5 + n[1] * 0.3 + n[2] * 0.2); px[k + 1] = 255 * (n[2] * 0.6 + n[3] * 0.4); px[k + 2] = 255 * (n[3] * 0.45 + n[4] * 0.55); px[k + 3] = 255; }
  const t = new THREE.DataTexture(px, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const COVER = { clear: 0.2, partly: 0.42, cloudy: 0.85, fog: 1, rain: 1, snow: 1, storm: 1 };
/** Where the sun really is over Kansas City, kept at least 14 degrees up by day so yards stay readable. */
export function sunDirection(hours, dayOfYear, out = new THREE.Vector3()) {
  const lat = 39.1 * Math.PI / 180, dec = -23.44 * Math.PI / 180 * Math.cos(TAU * (dayOfYear + 10) / 365), H = (hours - 12.3) * Math.PI / 12;
  const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), east = -Math.cos(dec) * Math.sin(H), north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H);
  const e = Math.max(up, Math.sin(14 * Math.PI / 180)), k = Math.sqrt(1 - e * e) / (Math.hypot(east, north) || 1); return out.set(east * k, e, -north * k);
}

export function createWorld({ renderer, scene, camera, sun, hemi, detail, coarse, path, cum, segLen, LOOP, H, CR, pointAt, STOP_S, params }) {
  const aniso = Math.min(detail ? 12 : 4, renderer.capabilities.getMaxAnisotropy()), loader = new THREE.TextureLoader();
  const picture = (url, srgb = true) => { const t = loader.load(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; };
  const canvas = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; };
  const now = new Date(window.__bbTime || Date.now()), date = now.toLocaleDateString('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).replace(/^(\w+), /, '$1 ');
  const season = seasonFor(date, params.get('season')), winter = season.name === 'winter', dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const night = { value: 0 }, wet = { value: 0 };
  /** Signed distance from the middle of the road: negative is the board side. The loop is a square with round corners. */
  const roadSide = (x, z) => { const a = Math.abs(x) - (H - CR), b = Math.abs(z) - (H - CR); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - CR; };
  const SIDE = `float dzRoad(vec2 p){ vec2 q = abs(p) - ${(H - CR).toFixed(1)}; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - ${CR.toFixed(1)}; }\n`;

  /* ---------------- sky ---------------- */
  const C = () => ({ value: new THREE.Color() }), toSun = new THREE.Vector3(0.4, 0.5, 0.6).normalize();
  const u = { uTile: { value: cloudTile() }, uHaze: C(), uTop: C(), uLit: C(), uDim: C(), uGlow: C(), uGround: C(), uSun: { value: toSun }, uCover: { value: 0 }, uStars: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uDisc: { value: 1 } };
  const skyMaterial = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 way; void main(){ way = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; gl_Position.z *= .999999; }',
    fragmentShader: `uniform sampler2D uTile; uniform vec3 uHaze, uTop, uLit, uDim, uGlow, uSun, uGround; uniform float uCover, uStars, uDisc; uniform vec2 uDrift; varying vec3 way;
${NOISE}
void main(){
  vec3 d = normalize(way); float up = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec3 c = mix(uTop, uHaze, exp(-up * 6.2));
  c += uGlow * (pow(s, 6.) * .10 + pow(s, 48.) * .28 + uDisc * smoothstep(.99982, .99993, s) * 26.);
  if (uStars > .01) { vec3 q = d * 190.; vec2 cell = floor(q.xz / (abs(d.y) + .35)); float h = dzH(cell); c += vec3(.8, .88, 1.) * uStars * step(.9965, h) * (.25 + .75 * dzH(cell + 7.)) * smoothstep(.05, .3, up); }
  if (up > .012) {
    vec2 p = d.xz / (up + .13);
    float n = texture2D(uTile, p * .06 + uDrift).r * .66 + texture2D(uTile, p * .17 + uDrift * 1.6).g * .25 + (texture2D(uTile, p * .55 + uDrift * 2.2).b - .5) * .2;
    n = (n - .47) * 2.2 + .5; float edge = mix(.92, .05, uCover), k = smoothstep(edge, edge + mix(.26, .5, uCover), n) * smoothstep(.012, .13, up);
    float thick = smoothstep(-.1, .34, texture2D(uTile, (p - uSun.xz * .45) * .06 + uDrift).r * .8 + n * .22 - edge * .7 - .2);
    vec3 cloud = mix(uLit, uDim, thick) + uGlow * (pow(s, 10.) * .5 * (1. - thick));
    c = mix(c, mix(uHaze, cloud, smoothstep(.0, .22, up)), k * .94);
  }
  c = mix(c, uGround, smoothstep(.0, -.10, d.y));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMaterial); dome.name = 'diesel-sky'; dome.frustumCulled = false; dome.renderOrder = -10; dome.userData.snow = false; scene.add(dome);
  const pmrem = detail ? new THREE.PMREMGenerator(renderer) : null; let env = null, envKey = '';
  function reflect(key) { // the same sky lights every surface and shows in chrome and glass
    if (!pmrem || key === envKey) return; envKey = key; const s = new THREE.Scene(), d = new THREE.Mesh(dome.geometry, skyMaterial); d.frustumCulled = false; s.add(d);
    u.uDisc.value = 0; const next = pmrem.fromScene(s, 0.01, 0.1, 10); u.uDisc.value = 1; scene.environment = next.texture; env?.dispose(); env = next;
  }

  /* ---------------- land ---------------- */
  const grass = picture('i70-kit-grass-base.webp'), grassN = detail ? picture('i70-kit-grass-normal.webp', false) : null;
  const turf = season.turf ? { k: season.turf.most, c: new THREE.Color(...season.turf.colour) } : { k: 0, c: new THREE.Color(1, 1, 1) };
  const groundM = new THREE.MeshStandardMaterial({ map: grass, normalMap: grassN, roughness: 1, metalness: 0, envMapIntensity: 0.5 }); groundM.name = 'grass';
  const crop = winter ? ['vec3(.30,.235,.135)', 'vec3(.115,.082,.056)', 'vec3(.12,.175,.05)', 'vec3(.235,.19,.105)'] : ['vec3(.34,.27,.10)', 'vec3(.14,.10,.065)', 'vec3(.085,.17,.03)', 'vec3(.15,.20,.06)'];
  patch(groundM, 'diesel-land-' + season.name + (detail ? '-d' : ''), { head: SIDE + 'uniform vec3 uTurf; uniform float uTurfK;\n', uniforms: { uTurf: { value: turf.c }, uTurfK: { value: turf.k } }, colour: `{
    float away = length(vDzW - cameraPosition), road = dzRoad(vDzW.xz); if (abs(road) < 15.) discard;
    vec3 a = texture2D(map, vDzW.zx / 7.3 + .37).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, a, .35 + .4 * smoothstep(20., 160., away));
    float l = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(diffuseColor.rgb, l * uTurf, uTurfK * (.72 + .28 * dzN(vDzW.xz / 3.1)));
    float big = dzN(vDzW.xz / 61.) * .6 + dzN(vDzW.xz / 17.) * .4; diffuseColor.rgb *= .72 + .56 * big;
    if (road > 250.) { // farm fields past the yards: a different crop in each, rows you can see up close
      vec2 g = vec2(.96 * vDzW.x + .28 * vDzW.z, .96 * vDzW.z - .28 * vDzW.x) / vec2(430., 290.), cell = floor(g), f = fract(g); float h = dzH(cell);
      vec3 k = h < .3 ? ${crop[0]} : h < .5 ? ${crop[1]} : h < .72 ? ${crop[2]} : ${crop[3]};
      float row = h < .6 ? g.x * 430. : g.y * 290., fade = smoothstep(260., 40., away); k *= 1. + .26 * fade * sin(row * 4.2) + .18 * (dzN(vDzW.xz / 23.) - .5) + .25 * (dzN(vDzW.xz * 1.7) - .5) * fade;
      k *= .9 + .2 * sin(row * .105) * smoothstep(1800., 300., away);
      vec2 rim = min(f, 1. - f) * vec2(430., 290.); float inside = smoothstep(4., 8., min(rim.x, rim.y)) * smoothstep(250., 262., road); diffuseColor.rgb = mix(diffuseColor.rgb, k, inside * .9); }
  }` });
  const landG = new THREE.PlaneGeometry(16000, 16000); { const p = landG.attributes.position, uv = landG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.4, p.getY(i) / 2.4); }
  const land = new THREE.Mesh(landG, groundM); land.rotation.x = -Math.PI / 2; land.receiveShadow = true; land.name = 'land'; scene.add(land);
  { // low wooded hills all the way round, so the horizon is never a ruled line
    const p = [], c = [], idx = [], N = 260, rings = [[4700, 0], [5300, .5], [6000, 1], [7600, 1.25]], tint = new THREE.Color(winter ? 0x5b5340 : 0x3d5230), v = new THREE.Color();
    rings.forEach(([r, k], j) => { for (let i = 0; i <= N; i++) { const a = i % N / N * TAU, h = 34 + 30 * Math.sin(a * 5 + 1) + 22 * Math.sin(a * 11 + j) + 12 * Math.sin(a * 23 + 2 * j) + 6 * hash(i % N, j); p.push(Math.cos(a) * r, -2 + Math.max(4, h) * k, Math.sin(a) * r); v.copy(tint).multiplyScalar(0.75 + 0.4 * hash(i % N, j + 9)); c.push(v.r, v.g, v.b); } });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
    const hills = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); hills.name = 'hills'; scene.add(hills);
  }

  /* ---------------- road: asphalt, gravel edge and paint drawn to the centimetre ---------------- */
  const asphaltMap = picture('diesel-asphalt.webp'), asphaltN = detail ? picture('diesel-asphalt-normal.webp', false) : null, TILE = 3.658;
  const roadLook = (name, lines) => patch(new THREE.MeshStandardMaterial({ map: asphaltMap, normalMap: asphaltN, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.9, metalness: 0, envMapIntensity: 0.55, name }), name + (detail ? '-d' : ''), {
    uniforms: { uNight: night, uWet: wet }, head: `uniform float uNight, uWet; float dzPaint = 0., dzPuddle = 0.;
float dzLine(float x, float at, float w){ float e = fwidth(x) + .008; return (1. - smoothstep(w - e * .5, w + e * .5, abs(x - at))) * min(1., w * 2.2 / e + .15); }\n`,
    colour: `{
      vec3 other = texture2D(map, vMapUv * vec2(1., .731) + vec2(.5, .43)).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, other, smoothstep(.3, .7, dzN(vDzW.xz / 5.3)));
      diffuseColor.rgb *= 1.18 * mix(.78, 1.16, dzN(vDzW.xz / 31.) * .6 + dzN(vDzW.xz / 7.) * .4);
      dzPuddle = uWet * smoothstep(.45, .8, dzN(vDzW.xz / 6.) * .7 + dzN(vDzW.xz / 1.9) * .3);
      diffuseColor.rgb *= 1. - .45 * uWet;
      ${lines ? `float x = vDzUv.x, v = vDzUv.y, ax = abs(x);
      float lane = ax < 3.65 ? ax + 50. : fract((ax - 3.65) / 3.7) * 3.7, track = exp(-pow((lane - .95) / .33, 2.)) + exp(-pow((lane - 2.75) / .33, 2.)); // tyres polish two tracks in each lane, oil darkens the middle
      if (ax < 11.05) diffuseColor.rgb *= (1. - .17 * track) * (1. - .12 * exp(-pow((lane - 1.85) / .4, 2.)));
      if (ax > 11.7) diffuseColor.rgb *= .88 + .1 * dzN(vDzW.xz * .6);
      float joint = dzLine(fract(v / 18.3) * 18.3, 9., .02) * .5 + dzLine(ax, 11.3, .03) * .4; diffuseColor.rgb *= 1. - .5 * joint;
      float rumble = step(12.1, ax) * step(ax, 12.5) * smoothstep(.2, .8, sin(v * 20.)) * smoothstep(90., 30., length(vDzW - cameraPosition)); diffuseColor.rgb *= 1. - .35 * rumble;
      float yellow = max(dzLine(ax, .28, .085), dzLine(ax, 3.5, .085)); float hatch = step(ax, 3.4) * step(.37, ax) * dzLine(fract((v + ax * .8) / 24.) * 24., 12., .22); yellow = max(yellow, hatch);
      float white = max(dzLine(ax, 11.2, .085), dzLine(ax, 7.35, .08) * step(fract(v / 12.192), .25));
      float worn = .72 + .28 * smoothstep(.2, .55, dzN(vDzW.xz * 2.3) * .6 + dzN(vDzW.xz * 9.) * .4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .48, .035), yellow * worn); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76, .76, .73), white * worn); dzPaint = max(yellow, white);
      float stone = smoothstep(15.6, 16.1, ax + (dzN(vDzW.xz * 1.3) - .5) * .7); vec3 gravel = mix(vec3(.20, .18, .15), vec3(.42, .39, .34), dzN(vDzW.xz * 9.) * .6 + dzN(vDzW.xz * 23.) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, gravel, stone); dzPuddle *= 1. - stone;` : ''}
    }`,
    rough: 'roughnessFactor = mix(mix(roughnessFactor, .55, dzPaint), .32, uWet * .7); roughnessFactor = mix(roughnessFactor, .06, dzPuddle);',
    glow: lines ? `if (uNight > .01) { float a = fract(vDzUv.y / 80. + .5) * 80. - 40., b = abs(vDzUv.x) - 15.; totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .86, .66) * uNight * 1.5 * exp(-(a * a) / 190. - (b * b) / 110.); }` : '' });
  const asphalt = roadLook('diesel-road', true), yardAsphalt = roadLook('diesel-lane', false);
  {
    const pos = [], uv = [], map = [], idx = [], n = path.length, rows = [[19.6, -0.04], [16, 0.3], [-16, 0.3], [-19.6, -0.04]];
    for (let i = 0; i <= n; i++) { const p = path[i % n], a = path[(i - 1 + n) % n], b = path[(i + 1) % n], hx = b[0] - a[0], hz = b[1] - a[1], l = Math.hypot(hx, hz) || 1, nx = -hz / l, nz = hx / l, v = cum[i]; // uv: metres across and along, for the paint
      for (const [w, y] of rows) { pos.push(p[0] + nx * w, y, p[1] + nz * w); uv.push(w, v); map.push(w / TILE, v / TILE); }
      if (i < n) for (let k = 0; k < 3; k++) { const q = i * 4 + k; idx.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(map, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(5) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    asphaltMap.channel = 1; if (asphaltN) asphaltN.channel = 1;
    const road = new THREE.Mesh(g, asphalt); road.receiveShadow = true; road.name = 'highway'; scene.add(road);
  }

  /* ---------------- shared building materials ---------------- */
  const fixed = new Batch(), std = (name, o) => new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness: 0.8, ...o });
  const plain = std('painted', { roughness: 0.72 }), steel = std('steel', { metalness: 0.75, roughness: 0.42 }), dark = std('rubber', { roughness: 0.92 });
  const stripe = std('striping', { roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); stripe.userData.flat = true;
  const lamp = new THREE.MeshStandardMaterial({ name: 'lamps', color: 0xe9e6da, emissive: 0xffdca8, emissiveIntensity: 0, roughness: 0.4 });
  const slabMap = picture('diesel-concrete.webp');
  const slab = patch(std('yard', { map: slabMap, roughness: 0.93, envMapIntensity: 0.4 }), 'diesel-yard', { uniforms: { uWet: wet, uNight: night }, head: 'uniform float uWet, uNight;\n', colour: `{
      vec3 o = texture2D(map, vMapUv * .37 + .21).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, o, .5) * (.52 + .34 * (dzN(vDzW.xz / 14.) * .6 + dzN(vDzW.xz / 3.3) * .4)) * (1. - .4 * uWet);
      vec2 j = abs(fract(vDzUv * 4. / 6.1) - .5) * 6.1; float e = fwidth(vDzUv.x * 4.) + .012; diffuseColor.rgb *= 1. - .42 * (1. - smoothstep(.02, .02 + e, 3.05 - max(j.x, j.y))) * min(1., .05 / e + .2);
      float oil = smoothstep(.70, .95, dzN(vDzW.xz / 1.1 + 9.) * .75 + dzN(vDzW.xz / 9.) * .35); diffuseColor.rgb *= 1. - .30 * oil; }`, rough: 'roughnessFactor = mix(roughnessFactor, .3, uWet * .8);', glow: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .88, .7) * uNight * .30;' });
  slab.userData.flat = true;
  // insulated concrete wall panels, 7.3 m wide, with joints, form marks and rain streaks. 16 units of tile = 14.6 m x 14.6 m
  const panelMap = canvas(1024, 1024, (x, w, h) => { const r = stream(3); x.fillStyle = '#d9d6ce'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? 'rgba(70,62,50,.035)' : 'rgba(255,255,255,.05)'; x.fillRect(r(0, w), r(0, h), r(2, 14), r(1, 4)); } for (let i = 0; i < 70; i++) { const a = r(0, w), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(60,52,42,${r(.03, .13)})`); g.addColorStop(r(.3, .9), 'rgba(60,52,42,0)'); x.fillStyle = g; x.fillRect(a, 0, r(3, 16), h); } for (const a of [0, 512]) { x.fillStyle = 'rgba(30,28,26,.75)'; x.fillRect(a, 0, 4, h); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(a + 4, 0, 2, h); } x.fillStyle = 'rgba(40,36,32,.2)'; for (const y of [256, 262, 640]) x.fillRect(0, y, w, 2); });
  const panel = std('panels', { map: panelMap, roughness: 0.88 });
  const doorMap = canvas(256, 256, (x, w, h) => { x.fillStyle = '#e4e6e6'; x.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { const y = k * 32, g = x.createLinearGradient(0, y, 0, y + 32); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.75, 'rgba(0,0,0,.02)'); g.addColorStop(.92, 'rgba(0,0,0,.38)'); g.addColorStop(1, 'rgba(0,0,0,.1)'); x.fillStyle = g; x.fillRect(0, y, w, 32); } x.fillStyle = '#1b232a'; x.fillRect(48, 70, 42, 22); x.fillRect(166, 70, 42, 22); const g = x.createLinearGradient(0, 130, 0, h); g.addColorStop(0, 'rgba(70,58,44,0)'); g.addColorStop(1, 'rgba(70,58,44,.35)'); x.fillStyle = g; x.fillRect(0, 130, w, 126); });
  const dockDoor = std('dock-doors', { map: doorMap, roughness: 0.5, metalness: 0.15 });
  const roof = std('roofs', { roughness: 0.97 });

  /* four kinds of city wall. One tile = 8 bays x 8 floors; windows shine by day and some are lit by night */
  const FACADES = [
    { wall: '#b6a58a', shade: '#8d7e68', w: .52, h: .58, glass: 0, name: 'stone' }, { wall: '#7b4635', shade: '#a99a85', w: .46, h: .56, glass: 0, name: 'brick' },
    { wall: '#a9aaa6', shade: '#85867f', w: .88, h: .46, glass: 0, name: 'ribbon' }, { wall: '#46535d', shade: '#2c353c', w: .94, h: .90, glass: 1, name: 'curtain' },
  ].map((f, n) => {
    const Q = detail ? 1024 : 512, B = Q / 8, paint = (kind) => canvas(Q, Q, (x) => {
      const r = stream(40 + n); x.fillStyle = kind === 'day' ? f.wall : kind === 'night' ? '#000' : 'rgb(0,215,0)'; x.fillRect(0, 0, Q, Q);
      if (kind === 'day') { for (let i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; x.fillRect(r(0, Q), r(0, Q), r(2, B * .25), n === 1 ? B * .03 : r(1, 4)); } }
      const q = stream(90 + n);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const W = B * f.w, h = B * f.h, X = i * B + (B - W) / 2, Y = j * B + (B - h) * .42, v = q(), lit = q() < .36, blind = q();
        if (kind === 'day') { x.fillStyle = f.shade; x.fillRect(X - B * .025, Y + h, W + B * .05, B * .055); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(X - 2, Y - 2, W + 4, h + 3); const g = x.createLinearGradient(0, Y, 0, Y + h), a = f.glass ? 62 : 34; g.addColorStop(0, `rgb(${a + v * 16},${a + 16 + v * 18},${a + 26 + v * 20})`); g.addColorStop(1, `rgb(${a * .6},${a * .7 + 6},${a * .8 + 8})`); x.fillStyle = g; x.fillRect(X, Y, W, h); if (!f.glass && blind < .45) { x.fillStyle = `rgba(205,198,180,${.25 + blind})`; x.fillRect(X, Y, W, h * (.2 + blind)); } x.fillStyle = f.glass ? 'rgba(18,24,28,.8)' : 'rgba(225,220,208,.6)'; for (let k = 1; k < (f.w > .8 ? 3 : 2); k++) x.fillRect(X + W * k / (f.w > .8 ? 3 : 2) - 1, Y, 2, h); }
        else if (kind === 'night') { if (lit) { x.fillStyle = ['#ffd596', '#ffe7c0', '#e9f0ff', '#ffc878'][Math.floor(v * 4)]; x.globalAlpha = .35 + v * .6; x.fillRect(X, Y, W, h * (blind < .4 ? .6 : 1)); x.globalAlpha = 1; } }
        else { x.fillStyle = f.glass ? 'rgb(0,26,150)' : 'rgb(0,34,40)'; x.fillRect(X, Y, W, h); } }
    }, kind !== 'orm');
    const orm = detail ? paint('orm') : null; return std(f.name, { map: paint('day'), emissive: 0xffffff, emissiveMap: paint('night'), emissiveIntensity: 0, roughnessMap: orm, metalnessMap: orm, roughness: detail ? 1 : 0.6, metalness: detail ? 1 : 0.05 });
  });
  const TINT = [[1, 1, 1], [0.92, 0.9, 0.86], [1.04, 0.99, 0.92], [0.84, 0.87, 0.92]], ROOF = [0.16, 0.16, 0.165], LEAD = [0.42, 0.43, 0.45];
  function tower(r, x, z, w, d, h) {
    const f = Math.min(3, Math.floor((h > 90 ? .45 : 0) * 4 + r() * (h > 90 ? 2.2 : 3.6))), m = FACADES[f], c = TINT[Math.floor(r() * 4)], tile = 8 * (f === 2 ? 4.2 : 3.7), snap = (v) => Math.max(1, Math.round(v / (tile / 8))) * tile / 8, lean = Math.floor(r() * 8) / 8;
    w = snap(w); d = snap(d); h = snap(h); let y = 0; const tiers = h > 70 && f !== 3 ? [[1, .62], [.78, .27], [.56, .11]] : h > 55 && r() < .5 ? [[1, .8], [.72, .2]] : [[1, 1]];
    fixed.box(plain, w + .5, 5, d + .5, x, 2.5, z, { color: [0.24, 0.23, 0.22] }); // shopfront base
    for (const [k, part] of tiers) { const H = snap(h * part), W = snap(w * k), D = snap(d * k); fixed.box(m, W, H, D, x, y + H / 2, z, { color: c, tile, u0: lean, open: true }); y += H; fixed.box(roof, W - .2, .3, D - .2, x, y, z, { color: ROOF }); for (const [a, b, X, Z] of [[W + .5, .5, 0, D / 2], [W + .5, .5, 0, -D / 2], [.5, D + .5, W / 2, 0], [.5, D + .5, -W / 2, 0]]) fixed.box(plain, a, 1.3, b, x + X, y + .35, z + Z, { color: f === 1 ? [.55, .49, .4] : f === 3 ? [.2, .23, .26] : [.6, .56, .49] }); }
    const top = tiers.at(-1)[0]; fixed.box(plain, w * top * .45, 3.6, d * top * .4, x + w * top * .1, y + 1.8, z, { color: LEAD }); fixed.cyl(steel, 1, 1, 1.6, x - w * top * .25, y + .9, z + d * top * .2, LEAD);
    if (h > 110) { fixed.cyl(steel, .12, .5, 24, x, y + 15, z, LEAD); beacons.push([x, y + 27, z]); }
  }
  const beacons = [], beaconAt = [], lampPools = [];

  /* ---------------- what stands at a stop ---------------- */
  const WALLS = [[.96, .95, .92], [.86, .80, .70], [.80, .84, .86], [.90, .86, .78]], BAND = [[.50, .07, .07], [.05, .17, .42], [.05, .28, .17], [.72, .36, .04], [.16, .18, .21], [.30, .09, .32]];
  const at = (d) => new THREE.Matrix4().makeRotationY(d.face).setPosition(d.lotC.x, 0, d.lotC.z);
  /** The paved yard and the lane that reaches it from the highway. corner = the stop sits on a bend, so its lane is longer. */
  function yard(d, corner) {
    fixed.at(at(d)); const g = new THREE.PlaneGeometry(150, 110); g.rotateX(-Math.PI / 2); { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 150 / 4, U.getY(i) * 110 / 4); } fixed.geo(slab, g, [1, 1, 1], new THREE.Matrix4().makeTranslation(0, 0.3, 0));
    const end = corner ? 153 - 15.4 : 95 - 15.4, lane = new THREE.BufferGeometry(), P = [[-9, 54], [9, 54], [9, end - 16], [-9, end - 16], [12, end - 6], [-12, end - 6], [21, end], [-21, end]], tri = [0, 2, 1, 0, 3, 2, 3, 4, 2, 3, 5, 4, 5, 6, 4, 5, 7, 6], pos = [], uv = [];
    for (let i = 0; i < tri.length; i += 3) for (const k of [tri[i], tri[i + 2], tri[i + 1]]) { pos.push(P[k][0], 0.29, P[k][1]); uv.push(P[k][0] / TILE, P[k][1] / TILE); }
    lane.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lane.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lane.computeVertexNormals(); const up = lane.attributes.normal.getY(0); if (up < 0) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) [pos[i + k], pos[i + 3 + k]] = [pos[i + 3 + k], pos[i + k]]; for (let i = 0; i < uv.length; i += 6) for (let k = 0; k < 2; k++) [uv[i + k], uv[i + 2 + k]] = [uv[i + 2 + k], uv[i + k]]; lane.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lane.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lane.computeVertexNormals(); }
    lane.setAttribute('uv1', lane.attributes.uv); const world = lane.clone().applyMatrix4(at(d)); lanes.push(world);
    for (const s of [-1, 1]) { fixed.box(stripe, .14, .012, end - 72, s * 8.4, .3, 54 + (end - 72) / 2, { color: [.74, .74, .71] }); fixed.box(plain, .3, .22, 96, s * 75, .38, -4, { color: [.55, .54, .51] }); }
    for (let k = 0; k < 7; k++) fixed.box(stripe, .14, .012, 2.4, 0, .3, 57 + k * 5, { color: [.72, .44, .03] });
    for (const [x, z] of [[-70, 44], [70, 44], [-70, -18], [70, -18]]) { fixed.cyl(steel, .11, .18, 12, x, 6, z, [.5, .52, .54]); fixed.cyl(plain, .42, .42, .9, x, .7, z, [.62, .60, .56]); fixed.box(steel, 2.4, .14, .5, x - Math.sign(x) * 1, 12, z, { color: [.3, .31, .33] }); lampBox(x - Math.sign(x) * 1.6, 11.9, z, 1.0, .05, .4); }
  }
  const lanes = [], lampB = new Batch(); function lampBox(x, y, z, w, h, d) { lampB.at(fixed.m); lampB.box(lamp, w, h, d, x, y, z); }
  function warehouse(d, i, big) {
    fixed.at(at(d)); const r = stream(200 + i), wall = WALLS[i % 4], band = BAND[i % 6];
    fixed.box(panel, 110, 12, 34, 0, 6, -40, { color: wall, tile: 14.6 }); fixed.box(roof, 109, .2, 33, 0, 12.05, -40, { color: [.5, .5, .48] });
    for (const [w, D, x, z] of [[111, .6, 0, -23], [111, .6, 0, -57], [.6, 34, 55.2, -40], [.6, 34, -55.2, -40]]) { fixed.box(plain, w, 1.5, D, x, 12.2, z, { color: wall.map((v) => v * .78) }); }
    fixed.box(plain, 110.3, 1.1, 34.3, 0, 9.6, -40, { color: band }); fixed.box(plain, 110.4, 1.0, 34.4, 0, .6, -40, { color: [.36, .35, .33] });
    for (let k = 0; k < 9; k++) { const x = -48 + k * 12; fixed.box(plain, 3.4, 1.7, 2.3, x, 13, -46 + (k % 2) * 9, { color: [.62, .64, .65] }); fixed.cyl(dark, .6, .6, .1, x, 13.9, -46 + (k % 2) * 9, [.1, .1, .1]); }
    for (let k = 0; k < 4; k++) {
      const x = -36 + k * 24; fixed.box(dockDoor, 3.0, 3.1, .16, x, 2.95, -22.86, { tile: 3.05, u0: .008 }); // the doors stay exactly where docking is measured
      for (const s of [-1, 1]) { fixed.box(dark, .55, 3.7, .62, x + s * 1.75, 3.1, -22.68, { color: [.035, .035, .038] }); fixed.box(stripe, .10, 3.2, .02, x + s * 1.55, 3.0, -22.35, { color: [.8, .55, .04] }); fixed.cyl(plain, .13, .13, 1.15, x + s * 2.9, .87, -21.2, [.78, .5, .03]); fixed.box(dark, .3, .5, .24, x + s * 1.0, 1.02, -22.4, { color: [.02, .02, .02] }); fixed.box(stripe, .13, .012, 19, x + s * 2.0, .305, -11.6, { color: [.74, .6, .08] }); }
      fixed.box(dark, 4.05, .6, .62, x, 5.15, -22.68, { color: [.035, .035, .038] }); fixed.box(steel, 2.2, .1, .5, x, 1.3, -22.55, { color: [.4, .41, .42] });
      fixed.box(steel, 6.2, .16, 2.4, x, 7.5, -21.9, { color: band }); for (const s of [-1, 1]) fixed.box(steel, .08, .08, 2.6, x + s * 2.8, 8.1, -21.9, { color: [.3, .3, .3] });
      fixed.box(steel, .5, .22, .34, x, 7.3, -21.3, { color: [.18, .18, .19] }); lampBox(x, 7.2, -21.3, .9, .05, .3);
      const red = k === i % 4; fixed.box(plain, .2, .5, .1, x + 2.45, 2.8, -22.85, { color: [.05, .05, .05] }); fixed.box(plain, .13, .15, .06, x + 2.45, red ? 2.93 : 2.68, -22.79, { color: red ? [.9, .04, .03] : [.03, .75, .15] });
    }
    for (const x of [-24, 0, 24]) { fixed.cyl(steel, .09, .09, 11, x, 6.2, -22.85, wall.map((v) => v * .55)); }
    for (const x of [-12, 36 + 8]) { fixed.box(plain, 1.05, 2.2, .1, x + 2, 2.4, -22.92, { color: [.24, .28, .31] }); fixed.box(plain, 1.5, 1.0, 1.6, x + 2, .8, -22.1, { color: [.58, .57, .54] }); for (let s = 0; s < 3; s++) fixed.box(plain, .5, .3 + s * .28, 1.4, x + .25 + s * .5, .45 + s * .14, -22.1, { color: [.58, .57, .54] }); fixed.box(steel, .05, 1, .05, x + 2.7, 1.8, -21.4, { color: [.78, .5, .03] }); }
    // dispatch office on the end
    fixed.box(FACADES[3], 14, 7.4, 9, 62.5, 4, -27, { tile: 29.6, u0: .125, color: [1.1, 1.1, 1.1], open: true }); fixed.box(plain, 15, .7, 10, 62.5, 7.9, -27, { color: band }); fixed.box(steel, 5, .16, 2.4, 62.5, 3.4, -21.6, { color: [.25, .26, .28] });
    // trailers waiting on their legs
    const n = 2 + (i % 2); for (let k = 0; k < n; k++) { const x = -69 + k * 4.4, z = -8, tone = [[.84, .85, .85], [.70, .74, .78], [.88, .84, .76], [.30, .40, .52]][(i + k) % 4]; fixed.box(panel, 2.6, 2.9, 15.6, x, 2.95, z, { color: tone, tile: 30 }); fixed.box(steel, 2.64, .14, 15.7, x, 1.45, z, { color: LEAD }); fixed.box(dark, 1.2, .3, 14, x, 1.25, z, { color: [.04, .04, .04] }); for (const Z of [-4.4, -5.8]) for (const s of [-1, 1]) fixed.cyl(dark, .5, .5, .55, x + s * .98, .8, z + Z, [.025, .025, .027], 'x', 16); for (const s of [-1, 1]) fixed.box(steel, .15, 1, .15, x + s * .85, .8, z + 5, { color: LEAD }); for (const s of [-.62, .62]) fixed.box(panel, 1.16, 2.6, .05, x + s, 2.95, z + 7.82, { color: tone.map((v) => v * .9), tile: 60 }); }
    for (let k = 0; k < 5; k++) { const x = 51 + (k % 3) * 1.5, z = -17 + Math.floor(k / 3) * 1.4; for (let j = 0; j < 3 + k % 4; j++) fixed.box(plain, 1.2, .1, 1.0, x, .38 + j * .15, z, { color: [.40 + .05 * (j % 2), .29, .17] }); }
    // the city behind: low blocks in front, towers behind
    const count = big ? 9 : 5; for (let k = 0; k < count; k++) { const x = -92 + (k + .5) * 184 / count + r(-5, 5); tower(r, x, -112 - r(0, 20), r(20, 32), r(18, 28), r(26, 56)); } for (let k = 0; k < count - 2; k++) tower(r, -84 + (k + .5) * 168 / (count - 2) + r(-6, 6), -158 - r(0, 24), r(20, 34), r(20, 32), r(50, big ? 165 : 88));
  }
  function tireShop(d) {
    fixed.at(at(d)); fixed.box(panel, 40, 9, 24, 0, 4.5, -30, { color: [.9, .87, .8], tile: 14.6 }); fixed.box(plain, 41, 1.6, 25, 0, 9.2, -30, { color: [.52, .05, .05] }); fixed.box(plain, 40.2, .8, 24.2, 0, .7, -30, { color: [.3, .3, .3] });
    for (let k = 0; k < 3; k++) { const x = -12 + k * 12; fixed.box(dockDoor, 7, 6, .3, x, 3.3, -17.95, { tile: 7, color: k === 1 ? [.10, .11, .12] : [.92, .92, .92] }); for (const s of [-1, 1]) { fixed.box(steel, .3, 6.3, .5, x + s * 3.7, 3.4, -17.8, { color: [.5, .05, .05] }); fixed.cyl(plain, .14, .14, 1.2, x + s * 4.4, .9, -16.6, [.78, .5, .03]); } lampBox(x, 7.1, -17.3, 1.4, .06, .4); }
    const t = new THREE.TorusGeometry(.38, .17, 10, 20); t.rotateX(Math.PI / 2); for (let k = 0; k < 30; k++) fixed.geo(dark, t, [.03, .03, .033], new THREE.Matrix4().makeTranslation(15 + (k % 6) * 1.15, .48 + Math.floor(k / 6) * .33, -15));
    fixed.cyl(steel, .8, .8, 3.4, -18, 1.7, -15.4, [.7, .1, .08], 'y', 18);
  }
  const meshMap = canvas(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#aeb4b8'; x.lineWidth = 5; for (let k = -2; k < 4; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64 + 128, 128); x.moveTo(k * 64 + 128, 0); x.lineTo(k * 64, 128); x.stroke(); } });
  const chain = new THREE.MeshStandardMaterial({ name: 'chain-link', map: meshMap, vertexColors: true, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, metalness: .5, roughness: .5 }); chain.userData.flat = true;
  function fence(x0, z0, x1, z1, h = 4.2) {
    const L = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(-(z1 - z0), x1 - x0), g = new THREE.PlaneGeometry(L, h), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * L / .5, U.getY(i) * h / .5);
    fixed.geo(chain, g, [1, 1, 1], new THREE.Matrix4().makeRotationY(turn).setPosition((x0 + x1) / 2, .3 + h / 2, (z0 + z1) / 2)); const n = Math.round(L / 3.4);
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; fixed.cyl(steel, .05, .05, h + .5, x, .3 + h / 2, z, [.6, .62, .64], 'y', 6); }
    for (const y of [h + .3, h + .55, h + .75]) fixed.box(steel, L, .035, .035, (x0 + x1) / 2, y, (z0 + z1) / 2, { turn, color: [.55, .57, .58] });
  }
  function jail(d) {
    fixed.at(at(d)); fence(-60, -50, 60, -50); fence(-60, -50, -60, 48); fence(60, -50, 60, 48); fence(-60, 48, -14, 48); fence(14, 48, 60, 48);
    fixed.box(FACADES[2], 50.4, 12.6, 18, 0, 6.5, -66, { tile: 33.6, color: [.86, .86, .84], open: true }); fixed.box(plain, 52, 1.3, 19, 0, 13, -66, { color: [.3, .31, .33] });
    for (const [x, z] of [[-60, -50], [60, -50]]) { for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) fixed.cyl(steel, .14, .14, 9, x + a, 4.5, z + b, [.4, .42, .44]); fixed.box(plain, 4.4, 2.6, 4.4, x, 10.2, z, { color: [.62, .63, .6] }); fixed.box(plain, 4.45, 1, 4.45, x, 10.5, z, { color: [.05, .07, .09] }); fixed.box(plain, 5.4, .3, 5.4, x, 11.7, z, { color: [.2, .21, .22] }); }
    for (let k = 0; k < 5; k++) { const x = -44 + k * 9; fixed.box(panel, 2.6, 2.8, 13, x, 2.9, -34, { color: [[.8, .8, .78], [.55, .3, .24], [.34, .42, .5]][k % 3], tile: 30 }); fixed.box(dark, 2.2, .5, 12.6, x, 1.2, -34, { color: [.05, .05, .05] }); for (const s of [-1, 1]) for (const z of [-4.4, -5.7]) fixed.cyl(dark, .5, .5, .5, x + s, .8, -34 + z, [.03, .03, .03], 'x', 14); }
  }
  /** Steel truss over the whole highway, with the sign's back frame. */
  function gantry(p) {
    fixed.at(new THREE.Matrix4().makeRotationY(p.hdg + Math.PI).setPosition(p.x, 0, p.z)); const c = [.56, .58, .6], W = 19;
    for (const s of [-1, 1]) { for (const z of [-.6, .6]) fixed.cyl(steel, .15, .19, 9.6, s * W, 4.8, z, c, 'y', 10); for (let k = 0; k < 5; k++) fixed.box(steel, .08, .08, 1.3, s * W, 1.2 + k * 2, 0, { color: c }); fixed.box(plain, 1.2, 1.1, 2.6, s * W, .45, 0, { color: [.6, .59, .56] }); }
    for (const y of [8.2, 9.6]) for (const z of [-.6, .6]) fixed.cyl(steel, .1, .1, W * 2, 0, y, z, c, 'x', 8);
    const n = 20, L = W * 2 / n, a = Math.atan2(1.4, L), g = new THREE.BoxGeometry(Math.hypot(L, 1.4), .07, .07); for (let k = 0; k < n; k++) for (const z of [-.6, .6]) fixed.geo(steel, g, c, new THREE.Matrix4().makeRotationZ(k % 2 ? a : -a).setPosition(-W + L * (k + .5), 8.9, z));
    fixed.box(steel, 14.3, 5.5, .12, 8, 9.5, .74, { color: [.46, .48, .5] }); for (const x of [3, 8, 13]) fixed.box(steel, .14, 5.4, .2, x, 9.5, .66, { color: c }); for (const x of [4, 8, 12]) { fixed.box(steel, .1, .1, 1.3, x, 6.6, 1.3, { color: c }); lampBox(x, 6.72, 1.9, 1, .06, .24); }
  }

  /* ---------------- storm ---------------- */
  const puff = canvas(256, 256, (x) => { const r = stream(77); for (let i = 0; i < 90; i++) { const a = r(0, TAU), R = r(0, 72) * (.5 + r() * .5), X = 128 + Math.cos(a) * R, Y = 128 + Math.sin(a) * R * .55, q = r(18, 46), v = Math.floor(70 + (128 - Y) * .7 + r(0, 30)), g = x.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, `rgba(${v},${v + 4},${v + 12},.30)`); g.addColorStop(1, `rgba(${v},${v + 4},${v + 12},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } });
  function storm(x, z) { const g = new THREE.Group(), r = stream(66), m = new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false, opacity: .9 }); m.name = 'storm-cloud'; for (let k = 0; k < 26; k++) { const s = new THREE.Sprite(m), q = r(170, 330); s.scale.set(q, q * .6, 1); s.position.set(r(-230, 230), r(-10, 50), r(-230, 230)); g.add(s); } g.position.set(x, 210, z); scene.add(g); stormM.push([m, g]); return g; }
  const stormM = [];

  /* ---------------- roadside: rail, lights, trees, grass ---------------- */
  let railNear = () => {}, trees = null, treeList = [], tufts = null, tuftU = null; const planted = new THREE.Vector2(1e9, 1e9);
  function finish(depots) {
    fixed.at(new THREE.Matrix4()); fixed.build(scene, 'town'); lampB.build(scene, 'lamps');
    { const P = [], N = [], U = [], I = []; let o = 0; for (const g of lanes) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); I.push(o); o += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(U, 2)); const m = new THREE.Mesh(g, yardAsphalt); m.receiveShadow = true; m.name = 'yard-lanes'; yardAsphalt.side = THREE.DoubleSide; scene.add(m); }
    // guardrail: a real W-shaped beam in 3.81 m panels. It opens wide at every stop so nothing blocks a yard
    { const prof = [[0, .78], [.05, .75], [.082, .70], [.05, .65], [0, .62], [.05, .59], [.082, .54], [.05, .49], [0, .46]], pos = [], idx = []; for (const x of [-1.93, 1.93]) for (const [z, y] of prof) pos.push(x, y, z); const n = prof.length; for (let k = 0; k + 1 < n; k++) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      let beam = new THREE.BufferGeometry(); beam.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); beam.setIndex(idx); beam.computeVertexNormals(); const b = new Batch(), m = new THREE.MeshStandardMaterial({ name: 'guardrail', color: 0xa9afb3, metalness: detail ? .7 : .25, roughness: .46, side: THREE.DoubleSide, vertexColors: true });
      b.geo(m, beam); b.box(m, .11, .95, .15, 0, .33, -.17, { color: [.7, .7, .7] }); b.box(m, .16, .34, .18, 0, .62, -.09, { color: [.30, .24, .18] }); b.box(m, .10, .07, .02, 1.9, .70, .09, { color: [1, .55, .1] }); const part = b.parts.get(m), g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', part.p, 3], ['normal', part.n, 3], ['color', part.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
      const list = [], STEP = 3.81, count = Math.floor(LOOP / STEP), gap = (s, w) => STOP_S.some((q) => Math.abs(((s - q + LOOP * 1.5) % LOOP) - LOOP / 2) < w);
      for (let i = 0; i < count; i++) { const s = i * LOOP / count, p = pointAt(s), rx = -Math.cos(p.hdg), rz = Math.sin(p.hdg); for (const side of [1, -1]) { if (side < 0 && gap(s, 95)) continue; const r = 17.5; list.push([p.x + rx * r * side, p.z + rz * r * side, p.hdg + (side > 0 ? Math.PI / 2 : -Math.PI / 2)]); } }
      const im = new THREE.InstancedMesh(g, m, list.length), M4 = new THREE.Matrix4(); railNear = (ex, ez) => { let n = 0; for (const [x, z, a] of list) if ((x - ex) ** 2 + (z - ez) ** 2 < 1e6) { M4.makeRotationY(a + Math.PI).setPosition(x, .12, z); im.setMatrixAt(n++, M4); } im.count = n; im.instanceMatrix.needsUpdate = true; }; railNear(1e9, 1e9); // only the kilometre around you
      im.castShadow = detail; im.receiveShadow = true; im.frustumCulled = false; im.name = 'guardrail'; scene.add(im);
    }
    // 12 m galvanized poles with a curved arm and an LED head, one each side every 80 m
    { const b = new Batch(), m = new THREE.MeshStandardMaterial({ name: 'light-poles', vertexColors: true, metalness: detail ? .7 : .25, roughness: .42 }), c = [.60, .62, .64]; b.cyl(m, .09, .16, 11.4, 0, 5.7, 0, c, 'y', 10); b.box(m, .5, .5, .5, 0, .2, 0, { color: [.5, .49, .46] });
      const arm = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 11.2, 0), new THREE.Vector3(0, 12.5, .5), new THREE.Vector3(0, 12.5, 3)), 8, .055, 6); b.geo(m, arm, c); b.box(m, .36, .12, .85, 0, 12.48, 3.3, { color: [.32, .33, .35] }); const q = new Batch(); q.box(lamp, .28, .03, .6, 0, 12.4, 3.35);
      const make = (part, mat, cast) => { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', part.p, 3], ['normal', part.n, 3], ['color', part.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); const im = new THREE.InstancedMesh(g, mat, Math.ceil(LOOP / 80) * 2); im.castShadow = cast; im.frustumCulled = false; im.name = mat.name; scene.add(im); return im; }, poles = make(b.parts.get(m), m, true), heads = make(q.parts.get(lamp), lamp, false), M4 = new THREE.Matrix4(); let k = 0;
      for (let s = 0; s < LOOP - 20; s += 80) { const p = pointAt(s), rx = -Math.cos(p.hdg), rz = Math.sin(p.hdg); for (const side of [1, -1]) { M4.makeRotationY(p.hdg + (side > 0 ? Math.PI / 2 : -Math.PI / 2)).setPosition(p.x + rx * 18.7 * side, 0, p.z + rz * 18.7 * side); poles.setMatrixAt(k, M4); heads.setMatrixAt(k++, M4); } } poles.count = heads.count = k;
    }
    // trees: woodlots, fence rows and a broken line along the highway. Never on a yard, a road or the board
    { const r = stream(8), want = detail ? 4200 : coarse ? 1500 : 2400, clear = (x, z, m) => depots.every((d) => { const c = Math.cos(d.face), s = Math.sin(d.face), dx = x - d.lotC.x, dz = z - d.lotC.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) > 118 + m || lz < -205 - m || lz > 150 + m; });
      for (let i = 0, n = 0; i < 90000 && n < want; i++) { const near = r() < .55, a = r(-1, 1) * (near ? 2150 : 4700), b = r(-1, 1) * (near ? 2150 : 4700), q = roadSide(a, b); if (Math.abs(q) < 27 || q < -300 && Math.abs(a) < 1420 && Math.abs(b) < 1420) continue; const wood = Math.sin(a * .0061 + 1) * Math.sin(b * .0071) + .55 * Math.sin(a * .019 + b * .013), band = Math.abs(q) < 70 ? -.05 : .28; if (wood < band && r() > .05 || !clear(a, b, 6)) continue; treeList.push({ x: a, z: b, size: r(1.05, 2.15), oak: r() < .35 }); n++; }
      trees = createTrees({ THREE, NIGHT: false, scene, small: !detail, max: want, oak: winter ? bareOak(renderer.getContext().getContextAttributes().antialias) : season.oak }); trees.plant(treeList, () => false); if (detail) trees.setDetail(true);
    }
    if (detail) { // real blades near the camera; they wrap round it, so there is always grass underfoot and never more of it
      const N = 15000, g = new THREE.InstancedBufferGeometry(), pos = [], tip = [], idx = []; for (let k = 0; k < 5; k++) { const a = k * 2.4, c = Math.cos(a), s = Math.sin(a), ox = Math.cos(k * 1.9) * .09, oz = Math.sin(k * 1.9) * .09, o = pos.length / 3; pos.push(ox - c * .018, 0, oz - s * .018, ox + c * .018, 0, oz + s * .018, ox + Math.cos(a + 1) * .11, .26 + .05 * (k % 3), oz + Math.sin(a + 1) * .11); tip.push(0, 0, 1); idx.push(o, o + 1, o + 2); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1)); g.setIndex(idx); const off = new Float32Array(N * 4), R = stream(12); for (let i = 0; i < N; i++) { off[i * 4] = R(); off[i * 4 + 1] = R(); off[i * 4 + 2] = R(.55, 1.5); off[i * 4 + 3] = R(); } g.setAttribute('spot', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
      tuftU = { uEye: { value: new THREE.Vector3() }, uLot: { value: new THREE.Vector4(1e6, 1e6, 1, 0) }, uBase: { value: new THREE.Color() }, uTip: { value: new THREE.Color() }, uTime: { value: 0 }, uHaze: u.uHaze };
      tufts = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: tuftU, vertexShader: `attribute float tip; attribute vec4 spot; uniform vec3 uEye; uniform vec4 uLot; uniform float uTime; varying float vT, vV;\n${SIDE}
void main(){ const float S = 76.; vec2 p = (fract(spot.xy - uEye.xz / S + .5) - .5) * S + uEye.xz; float road = abs(dzRoad(p)), far = length(p - uEye.xz); vec2 d = p - uLot.xy, l = abs(vec2(d.x * uLot.z - d.y * uLot.w, d.x * uLot.w + d.y * uLot.z));
  float on = step(18.6, road) * (1. - step(l.x, 76.) * step(l.y, 56.)) * (1. - smoothstep(26., 38., far)); if (abs(d.x * uLot.z - d.y * uLot.w) < 22. && road < 90. && l.y < 140.) on = 0.; if (max(abs(p.x), abs(p.y)) < 1352.) on = 0.;
  vec3 q = position * vec3(1.5, 1., 1.5) * spot.z * on; q.xz += tip * .05 * sin(uTime * 1.7 + p.x * .6 + p.y * .4); vT = tip; vV = spot.w; gl_Position = projectionMatrix * viewMatrix * vec4(p.x + q.x, q.y, p.y + q.z, 1.); }`, fragmentShader: 'uniform vec3 uBase, uTip; varying float vT, vV; void main(){ gl_FragColor = vec4(mix(uBase, uTip, vT) * (.75 + .5 * vV), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); tufts.frustumCulled = false; tufts.name = 'grass-blades'; scene.add(tufts);
    }
    for (const b of beacons) beaconAt.push(...b); // aircraft warning lights
    if (beaconAt.length) { const m = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(beaconAt, 3)), new THREE.PointsMaterial({ color: 0xff2a1a, size: 4, sizeAttenuation: true, fog: false })); m.name = 'beacons'; scene.add(m); beaconM = m; }
  }
  let beaconM = null;

  /* ---------------- each frame ---------------- */
  const g1 = new THREE.Color(), right = new THREE.Vector3(), above = new THREE.Vector3(), basis = new THREE.Matrix4(), spot = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(); let dimmed = 0, seen = null;
  /** state: kc-sky's. focus: the truck, or null for the board view. stormy: parked under the Storm stop's cloud. */
  function frame({ state, dt, t, focus, stormy, table, heading = 0, depots }) {
    const L = state.look, day = state.daylight; dimmed += ((stormy ? 1 : 0) - dimmed) * (seen ? Math.min(1, dt * 1.6) : 1); seen = state;
    const bad = Math.max(dimmed * .95, state.kind === 'storm' ? .9 : state.kind === 'rain' ? .45 : 0), k = u.uCover.value = clamp(Math.max(COVER[state.kind] ?? .2, state.weather?.ok && !params.has('wx') ? Math.min(.9, state.weather.cloud / 100 * .8) : 0, dimmed), 0, 1);
    sunDirection(day > .9 && (state.hours < 8 || state.hours > 16.5) ? 14.5 : state.hours, dayOfYear, toSun); if (day < .06) toSun.set(-.45, .62, .5).normalize();
    const low = day > .06 ? 1 - ramp(.24, .5, toSun.y) : 0, gone = Math.max(ramp(.35, .9, k), bad), nightK = night.value = 1 - ramp(.08, .5, day); wet.value = Math.max(state.ground?.wet || 0, dimmed * .8, state.kind === 'rain' ? .8 : 0) * (state.ground?.cover ? 0 : 1);
    u.uTop.value.setRGB(.055, .19, .60).lerp(g1.setRGB(.38, .44, .52), k * .85).multiplyScalar(1 - .6 * bad); u.uHaze.value.setRGB(.56, .72, .93).lerp(g1.setRGB(.66, .69, .73), k).lerp(g1.setRGB(.98, .72, .47), low * .34 * (1 - gone)).multiplyScalar(1 - .5 * bad);
    u.uLit.value.setRGB(1.12, 1.08, 1.02).lerp(g1.setRGB(.70, .73, .78), k).multiplyScalar(1 - .6 * bad); u.uDim.value.setRGB(.60, .66, .76).lerp(g1.setRGB(.40, .43, .49), k).multiplyScalar(1 - .6 * bad); u.uGlow.value.setRGB(1, .80, .54).multiplyScalar((1 - gone) * (.35 + .65 * day));
    const nk = 1 - day; u.uTop.value.lerp(g1.setRGB(.006, .011, .028), nk); u.uHaze.value.lerp(g1.setRGB(.030, .034, .052), nk); u.uLit.value.lerp(g1.setRGB(.045, .047, .060), nk); u.uDim.value.lerp(g1.setRGB(.016, .018, .027), nk); if (day < .06) u.uGlow.value.setRGB(.10, .12, .16).multiplyScalar(1 - gone); u.uStars.value = ramp(.3, .0, day) || (day < .3 ? 1 - day / .3 : 0); u.uStars.value *= 1 - k * .8;
    u.uGround.value.copy(u.uHaze.value).multiplyScalar(table ? .9 : .42); const wind = .0004 + (state.weather?.wind || 7) * .00005; u.uDrift.value.x = (u.uDrift.value.x + wind * dt) % 1; u.uDrift.value.y = (u.uDrift.value.y + wind * .4 * dt) % 1;
    scene.fog.color.copy(u.uHaze.value); const reach = state.kind === 'fog' ? 900 : state.kind === 'storm' || dimmed > .5 ? 2600 : state.kind === 'rain' || state.kind === 'snow' ? 3200 : 7600; scene.fog.near = table ? 3600 : state.kind === 'fog' ? 20 : 120; scene.fog.far = table ? 15000 : reach;
    sun.intensity = day > .06 ? 4.1 * day * (1 - .88 * gone) : .34 * (1 - .7 * gone); sun.color.setRGB(1, .93, .82).lerp(g1.setRGB(1, .72, .44), low * .75); if (day <= .06) sun.color.setRGB(.58, .70, 1);
    hemi.color.setRGB(.66, .80, 1).lerp(g1.setRGB(.9, .94, 1), k); hemi.groundColor.setRGB(.40, .34, .25); hemi.intensity = (detail ? .62 : 1.25) * (.16 + .84 * day) * (1 + .7 * gone) * (1 - .45 * bad); if (day < .06) hemi.color.setRGB(.34, .44, .80);
    scene.environmentIntensity = .72 * (1 - .25 * bad); reflect([state.kind, Math.round(day * 12), Math.round(toSun.x * 8), Math.round(dimmed * 4), Math.round(k * 5)].join());
    for (const f of FACADES) f.emissiveIntensity = nightK * .85; lamp.emissiveIntensity = Math.max(nightK * 7, bad > .6 ? 2.2 : 0); for (const [m, g] of stormM) { const far = ramp(300, 2400, Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z)); m.color.setScalar(.25 + .75 * day).lerp(u.uHaze.value, far * .7); m.opacity = table ? .9 : .9 - .6 * far; } if (beaconM) beaconM.visible = nightK > .2 && t % 2 < 1.2;
    // the shadow map follows in whole texels, so edges hold still
    const R = table ? 2300 : detail ? 78 : 60, cam = sun.shadow.camera; if (cam.right !== R) { Object.assign(cam, { left: -R, right: R, top: R, bottom: -R, near: 1, far: table ? 9000 : 900 }); cam.updateProjectionMatrix(); sun.shadow.bias = table ? -.002 : -.00025; sun.shadow.normalBias = table ? 2 : .06; }
    spot.set(0, 0, 0); if (focus) spot.set(focus.x + Math.sin(heading) * R * .3, 0, focus.z + Math.cos(heading) * R * .3); basis.lookAt(toSun, O, UP); right.setFromMatrixColumn(basis, 0); above.setFromMatrixColumn(basis, 1); const step = 2 * R / sun.shadow.mapSize.x, x = spot.dot(right), y = spot.dot(above); spot.addScaledVector(right, Math.round(x / step) * step - x).addScaledVector(above, Math.round(y / step) * step - y); sun.target.position.copy(spot); sun.position.copy(spot).addScaledVector(toSun, table ? 5000 : 450);
    const e = camera.position; if (trees && (e.x - planted.x) ** 2 + (e.z - planted.y) ** 2 > 3600 && !table) { planted.set(e.x, e.z); railNear(e.x, e.z); trees.plant(treeList, (q) => (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 210 * 210); }
    if (tufts) { tufts.visible = !table && e.y < 24 && !(state.ground?.cover > .3); tuftU.uEye.value.copy(e); tuftU.uTime.value = t; const q = depots.reduce((a, d) => { const v = (d.lotC.x - e.x) ** 2 + (d.lotC.z - e.z) ** 2; return v < a[0] ? [v, d] : a; }, [1e12, null])[1]; if (q) tuftU.uLot.value.set(q.lotC.x, q.lotC.z, Math.cos(q.face), Math.sin(q.face)); const a = .10 + .9 * day * (1 - .55 * gone); tuftU.uBase.value.set(winter ? 0x6e6038 : 0x3f5a22).multiplyScalar(a * .8); tuftU.uTip.value.set(winter ? 0xcdb57c : 0x8fae4a).multiplyScalar(a * 1.05); }
  }
  return { asphalt, season, night, sunWay: toSun, yard, warehouse, tireShop, jail, gantry, storm, finish, frame, roadSide, get env() { return env?.texture || null; } };
}

/* ---------------- the lens ---------------- */
/** Soft glow on the sun, lamps and chrome, with smooth edges kept. Falls back to the plain picture if it can't load. */
export async function createLens(renderer, scene, camera) {
  const { EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = await import('./postfx.js'), size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(size.clone().multiplyScalar(.5), .16, .55, 1.15);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
  return { render: () => composer.render(), resize(w, h, ratio) { composer.setPixelRatio(ratio); composer.setSize(w, h); }, dispose() { bloom.dispose(); composer.dispose(); }, bloom };
}
