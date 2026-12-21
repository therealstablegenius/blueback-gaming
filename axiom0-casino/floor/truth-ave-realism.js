/**
 * Truth Ave Relay — realistic city look (from Howard's "Realistic Urban 3D Prototype").
 *  - Real sun over Kansas City: solar elevation/azimuth from the live clock (NOAA approximation),
 *    so golden hour lands at the real dusk and dawn, midday is midday and night stays night
 *  - Atmospheric sky dome (Rayleigh-style gradient + Mie sun halo), stars at night,
 *    Howard's ultraviolet-white shift mixed straight into the sky and fog
 *  - Image-based lighting: the sky itself is prefiltered (PMREM) as the scene environment,
 *    so glass, metal and wet puddles reflect the real sky colour
 *  - Directional sun with soft shadows that follow the runner (off on Pi / phones)
 *  - Procedural PBR asphalt: aggregate grain + low-roughness rain puddles (wetter when it rains in KC)
 */
import * as THREE from './three.module.js';

const DEG = Math.PI / 180;

/** Solar position (radians) for a Date at lat/lon (NOAA low-precision; good to ~0.5°). */
export function solarPosition(date, lat, lon) {
  const jd = date.getTime() / 86400000 + 2440587.5, n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * DEG;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG, eps = (23.439 - 0.0000004 * n) * DEG;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)), dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24, lst = (gmst * 15 + lon) * DEG, ha = lst - ra;
  const phi = lat * DEG;
  const elev = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(ha)); // from north, clockwise
  return { elev, az };
}
/** World direction toward the sun (x = east, z = south, y = up). */
export function sunDirection(elev, az) {
  return new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).normalize();
}
/** 'night' below -6°, 'golden' from -6° to 10°, 'day' above. */
export function lightPhase(elev) { const d = elev / DEG; return d < -6 ? 'night' : d < 10 ? 'golden' : 'day'; }

export function createAsphaltTextures(wet = false) {
  const size = 512, d = document.createElement('canvas'), r = document.createElement('canvas');
  d.width = r.width = d.height = r.height = size;
  const dc = d.getContext('2d'), rc = r.getContext('2d');
  dc.fillStyle = '#23262b'; dc.fillRect(0, 0, size, size);
  rc.fillStyle = '#d8d8d8'; rc.fillRect(0, 0, size, size);
  for (let i = 0; i < 28000; i++) { const v = 26 + Math.floor(Math.random() * 24); dc.fillStyle = `rgb(${v},${v + 1},${v + 3})`; dc.fillRect(Math.random() * size, Math.random() * size, 2, 2); }
  for (let i = 0; i < 40; i++) { dc.strokeStyle = 'rgba(12,13,15,.35)'; dc.lineWidth = 1 + Math.random() * 2; dc.beginPath(); const x = Math.random() * size, y = Math.random() * size; dc.moveTo(x, y); dc.lineTo(x + (Math.random() - .5) * 60, y + (Math.random() - .5) * 60); dc.stroke(); }
  for (let p = 0; p < (wet ? 26 : 5); p++) {
    const px = Math.random() * size, py = Math.random() * size, rad = wet ? 24 + Math.random() * 80 : 14 + Math.random() * 30;
    const grad = rc.createRadialGradient(px, py, 4, px, py, rad);
    grad.addColorStop(0, wet ? 'rgba(10,10,10,.98)' : 'rgba(120,120,120,.8)'); grad.addColorStop(0.7, 'rgba(70,70,70,.5)'); grad.addColorStop(1, 'rgba(216,216,216,0)');
    rc.fillStyle = grad; rc.beginPath(); rc.arc(px, py, rad, 0, Math.PI * 2); rc.fill();
    const dg = dc.createRadialGradient(px, py, 4, px, py, rad); dg.addColorStop(0, wet ? 'rgba(8,10,14,.45)' : 'rgba(8,10,14,.18)'); dg.addColorStop(1, 'rgba(8,10,14,0)'); dc.fillStyle = dg; dc.beginPath(); dc.arc(px, py, rad, 0, Math.PI * 2); dc.fill();
  }
  const map = new THREE.CanvasTexture(d), roughnessMap = new THREE.CanvasTexture(r);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { map, roughnessMap };
}

/**
 * Original, periodic grass/soil surface for the approximated KC block grid.
 * No gameplay randomness, photo assets, or remote texture dependency. One tile
 * spans 6 metres; its normal field is optional on the low-power tier.
 */
const terrainHash = (x, y, seed) => {
  let a = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
  a = Math.imul(a ^ (a >>> 13), 1274126177);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967295;
};
function periodicGroundNoise(u, v, cells, seed) {
  const x = u * cells, y = v * cells, ix = Math.floor(x), iy = Math.floor(y);
  const sx = x - ix, sy = y - iy, fx = sx * sx * (3 - 2 * sx), fy = sy * sy * (3 - 2 * sy);
  const h = (a, b) => terrainHash((a % cells + cells) % cells, (b % cells + cells) % cells, seed);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(ix, iy), h(ix + 1, iy), fx), THREE.MathUtils.lerp(h(ix, iy + 1), h(ix + 1, iy + 1), fx), fy);
}
export function createKansasGroundTextures(low = false) {
  const size = low ? 256 : 512, rgba = new Uint8Array(size * size * 4);
  const height = low ? null : new Float32Array(size * size);
  const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, i = y * size + x;
    const patches = periodicGroundNoise(u, v, 5, 0xa629) * .62 + periodicGroundNoise(u, v, 17, 0x492e) * .38;
    const cover = THREE.MathUtils.smoothstep(patches, .26, .65);
    const grain = periodicGroundNoise(u, v, 96, 0xb513), fine = terrainHash(x, y, 0x27d5);
    const fleck = (grain - .5) * 38 + (fine - .5) * 24;
    // Muted ochre soil + olive dormant grass; not an asserted survey of actual lots.
    rgba[i * 4] = clamp(lerp(116, 115, cover) + fleck, 0, 255);
    rgba[i * 4 + 1] = clamp(lerp(94, 127, cover) + fleck, 0, 255);
    rgba[i * 4 + 2] = clamp(lerp(70, 76, cover) + fleck * .72, 0, 255);
    rgba[i * 4 + 3] = 255;
    if (height) height[i] = patches * .36 + grain * .45 + fine * .19;
  }
  const texture = (bytes, colorSpace) => {
    const t = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
    t.colorSpace = colorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = low ? 2 : 4; t.needsUpdate = true;
    t.repeat.set(4000 / 6, 4000 / 6);
    return t;
  };
  const map = texture(rgba, THREE.SRGBColorSpace);
  if (low) return { map };
  const normals = new Uint8Array(rgba.length);
  const z = (x, y) => height[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (z(x - 1, y) - z(x + 1, y)) * 1.05, dy = (z(x, y - 1) - z(x, y + 1)) * 1.05;
    const mag = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    normals[i] = Math.round((dx / mag * .5 + .5) * 255);
    normals[i + 1] = Math.round((dy / mag * .5 + .5) * 255);
    normals[i + 2] = Math.round((1 / mag * .5 + .5) * 255); normals[i + 3] = 255;
  }
  return { map, normalMap: texture(normals, THREE.NoColorSpace) };
}
/** Broad low-frequency shade variation, via vertex color rather than another texture. */
export function colorKansasGround(geometry) {
  const count = geometry.attributes.position.count, colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = geometry.attributes.position.getX(i), y = geometry.attributes.position.getY(i);
    const n = periodicGroundNoise(x / 4000 + .5, y / 4000 + .5, 31, 0xb6f4);
    const shade = .70 + .30 * n;
    colors.set([shade, shade, shade], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

const skyVert = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }';
const skyFrag = `uniform vec3 uSunDir; uniform float uDay; uniform float uGold; uniform vec3 uUV; uniform float uUVAmt; uniform float uStorm; varying vec3 vDir;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main(){
    vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0);
    vec3 dayZ = vec3(0.11, 0.21, 0.38), dayH = vec3(0.62, 0.66, 0.70);
    vec3 goldZ = vec3(0.12, 0.17, 0.32), goldH = vec3(0.86, 0.56, 0.38);
    vec3 nightZ = vec3(0.012, 0.016, 0.035), nightH = vec3(0.05, 0.045, 0.07);
    vec3 zen = mix(mix(nightZ, goldZ, uGold), dayZ, uDay), hor = mix(mix(nightH, goldH, uGold), dayH, uDay);
    vec3 col = mix(hor, zen, pow(h, 0.52));
    float s = max(dot(d, uSunDir), 0.0), up = smoothstep(-0.12, 0.05, uSunDir.y);
    col += vec3(1.0, 0.68, 0.35) * pow(s, 8.0) * 0.45 * up * (0.4 + uGold);
    col += vec3(1.0, 0.92, 0.78) * pow(s, 180.0) * 1.4 * up;
    vec3 sc = floor(d * 420.0);
    float star = step(0.9985, fract(sin(dot(sc, vec3(12.9898, 78.233, 37.719))) * 43758.5453));
    col += vec3(0.9) * star * pow((1.0 - uDay) * (1.0 - uGold), 3.0) * smoothstep(0.12, 0.45, d.y) * (1.0 - uStorm);
    col = mix(col, vec3(dot(col, vec3(0.33))) * 0.8, uStorm * 0.6);
    col = mix(col, uUV, uUVAmt);
    gl_FragColor = vec4(col, 1.0);
  }`;

export class CityLook {
  constructor(renderer, scene, { low = false, lat = 39.1068, lon = -94.5558 } = {}) {
    this.renderer = renderer; this.scene = scene; this.low = low; this.lat = lat; this.lon = lon;
    this.uniforms = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uDay: { value: 0 }, uGold: { value: 0 }, uUV: { value: new THREE.Color(0xd9ccff) }, uUVAmt: { value: 0 }, uStorm: { value: 0 } };
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uniforms, vertexShader: skyVert, fragmentShader: skyFrag });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -1;
    scene.add(this.sky);
    this.sun = new THREE.DirectionalLight(0xffdfb8, 0); this.sun.target = new THREE.Object3D(); scene.add(this.sun, this.sun.target);
    if (!low) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
      const c = this.sun.shadow.camera; c.near = 10; c.far = 600; c.left = c.bottom = -140; c.right = c.top = 140; this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.6;
    }
    this.pmrem = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene();
    this.envSky = new THREE.Mesh(this.sky.geometry, this.skyMat); this.envScene.add(this.envSky);
    this.envTarget = null; this.lastEnv = -1e9; this.fogColor = new THREE.Color(); this.phase = 'night'; this.elev = -1; this.raining = false; this.uvAmt = 0;
  }
  setWeather(w) { this.raining = !!w.isRaining; this.uniforms.uStorm.value = this.raining ? 0.7 : 0; }
  /** Recompute the sun for `date` and (re)bake the environment map at most once a minute. */
  updateSun(date = new Date(), force = false) {
    const { elev, az } = solarPosition(date, this.lat, this.lon);
    this.elev = elev; this.phase = lightPhase(elev);
    const dir = sunDirection(elev, az), deg = elev / DEG;
    this.uniforms.uSunDir.value.copy(dir);
    const day = THREE.MathUtils.smoothstep(deg, 2, 14), gold = deg > -8 && deg < 14 ? 1 - Math.min(1, Math.abs(deg - 3) / 11) : 0;
    this.uniforms.uDay.value = day; this.uniforms.uGold.value = Math.max(0, gold);
    // Sunlight: warm and low near the horizon, white overhead, off at night (rain dims it).
    const k = THREE.MathUtils.clamp((deg + 2) / 25, 0, 1) * (this.raining ? 0.45 : 1);
    this.sun.intensity = 3.2 * k;
    this.sun.color.setRGB(1, 0.78 + 0.2 * day, 0.6 + 0.35 * day);
    this.sunDir = dir;
    const now = date.getTime();
    if (force || now - this.lastEnv > 60000) {
      this.lastEnv = now;
      const prevUV = this.uniforms.uUVAmt.value; this.uniforms.uUVAmt.value = 0;
      const t = this.pmrem.fromScene(this.envScene, 0, 0.1, 1500);
      this.uniforms.uUVAmt.value = prevUV;
      if (this.envTarget) this.envTarget.dispose();
      this.envTarget = t; this.scene.environment = t.texture;
      this.scene.environmentIntensity = 0.25 + 0.5 * day + 0.2 * gold;
    }
    return this.phase;
  }
  /** Per frame: follow the camera, steer the shadow box onto the runner, mix Howard's UV-white in. */
  frame(cam, uvAmt = 0) {
    this.sky.position.copy(cam.position);
    this.uniforms.uUVAmt.value = uvAmt;
    if (this.sunDir) {
      this.sun.position.copy(cam.position).addScaledVector(this.sunDir, 300); this.sun.position.y = Math.max(this.sun.position.y, cam.position.y + 30);
      this.sun.target.position.copy(cam.position); this.sun.target.updateMatrixWorld();
    }
    // Fog matches the horizon so far blocks melt into the sky.
    const u = this.uniforms, day = u.uDay.value, gold = u.uGold.value;
    const night = new THREE.Color(0.05, 0.045, 0.07), g = new THREE.Color(0.62, 0.44, 0.34), dcol = new THREE.Color(0.55, 0.6, 0.66);
    this.fogColor.copy(night).lerp(g, gold).lerp(dcol, day).lerp(new THREE.Color(0.25, 0.27, 0.3), this.raining ? 0.5 : 0).lerp(u.uUV.value, uvAmt);
    return this.fogColor;
  }
}
