/* SHE DEVIL — the sky, the daylight and the snow light.
 *
 * Sky: deep overhead, hazy at the rooftops, with clouds that cover as much of it as the real weather says (kc-sky.js). One sphere, one
 * small tile of cloud drawn by the code. It joins the fog colour at the horizon, so the far blocks fade into it. At night the plain sky stays.
 * Day: the sky lights the shaded walls from above and the street lights them from below; how much and what colour follows the weather.
 * Sun: comes from one direction, with its shadow map held close to you so people and vehicles get a clean shadow.
 *
 * Looks only: reads the game and the weather, never writes them, never calls Math.random. */
import * as THREE from './three.module.js';

const COVER = { clear: 0.04, partly: 0.42, cloudy: 1, fog: 1, rain: 1, snow: 1, storm: 1 };
const TOWARDS_SUN = new THREE.Vector3(-120, 158, 80).normalize(), REACH = 34, MAP = 1024;
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How much of the sky is cloud, 0 to 1: the airport's own figure when there is one and nobody has forced a look. */
export function cloudCover(kind, weather, forced = false) {
  const c = COVER[kind] ?? 0; if (forced || !weather?.ok || !(weather.cloud > 0) || c === 1) return c;
  return Math.min(kind === 'clear' ? 0.25 : 0.7, Math.max(c, weather.cloud / 100 * 0.7));
}

/** A tile of soft noise that repeats: r, g and b are three sizes of lump. */
function cloudTile(size = 128) {
  let seed = 0x51a7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), px = new Uint8Array(size * size * 4), s = (t) => t * t * (3 - 2 * t);
  const layer = (n) => { const g = Float32Array.from({ length: n * n }, rnd); return (x, y) => { const a = x * n, b = y * n, i = Math.floor(a), j = Math.floor(b), u = s(a - i), v = s(b - j), at = (p, q) => g[(q % n) * n + p % n]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const L = [4, 8, 16, 32, 64].map(layer);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4, n = L.map((f) => f(x / size, y / size)); px[k] = 255 * (n[0] * 0.55 + n[1] * 0.3 + n[2] * 0.15); px[k + 1] = 255 * (n[2] * 0.6 + n[3] * 0.4); px[k + 2] = 255 * (n[3] * 0.45 + n[4] * 0.55); px[k + 3] = 255; }
  const t = new THREE.DataTexture(px, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function createDaySky({ scene, sun, hemi, street, low = false, forced = false }) {
  const tile = cloudTile(), C = () => ({ value: new THREE.Color() });
  const u = { uTile: { value: tile }, uHaze: C(), uTop: C(), uLit: C(), uDim: C(), uGlow: C(), uSun: { value: TOWARDS_SUN }, uCover: { value: 0 }, uHex: C(), uHexed: { value: 0 }, uMist: { value: 0 }, uDrift: { value: new THREE.Vector2() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 way; void main() { way = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D uTile; uniform vec3 uHaze, uTop, uLit, uDim, uGlow, uSun, uHex; uniform float uCover, uHexed, uMist; uniform vec2 uDrift; varying vec3 way;
void main() {
  vec3 d = normalize(way); float up = max(d.y, 0.), s = max(dot(d, uSun), 0.), s2 = s * s, s8 = s2 * s2 * s2 * s2;
  vec3 c = mix(mix(uTop, uHex, uHexed), uHaze, exp(-up * mix(4.2, 2., uMist))) + (1. - uHexed) * uGlow * (s8 * .22 + pow(s, 900.) * 6.);
  if (up > .015 && uCover > 0.) {
    vec2 p = d.xz / (up + .16); vec4 a = texture2D(uTile, p * .075 + uDrift);
    float n = a.r * .72 + texture2D(uTile, p * .19 + uDrift * 1.7).g * .28;${low ? '' : ' n += (texture2D(uTile, p * .61 + uDrift * 2.3).b - .5) * .13;'}
    n = (n - .5) * 1.7 + .5; float edge = mix(.76, .1, uCover), k = smoothstep(edge, edge + mix(.16, .34, uCover), n) * smoothstep(.015, mix(.1, .6, uMist), up);
    float thick = ${low ? 'smoothstep(edge, edge + .5, n)' : 'smoothstep(-.12, .2, texture2D(uTile, (p - uSun.xz * .5) * .075 + uDrift).r * .8 + n * .2 - edge - .16)'};
    c = mix(c, mix(mix(uLit, uDim, thick), uHex, uHexed) + uGlow * s8 * .3, k * mix(.88, .97, uCover)); }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` }));
  dome.name = 'sd-sky'; dome.frustumCulled = false; dome.renderOrder = 1; dome.visible = false; scene.add(dome); 
  street.uniforms.uGrit.value = tile;
  sun.shadow.mapSize.set(MAP, MAP); Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 20, far: 420 }); sun.shadow.normalBias = 0.05; sun.shadow.camera.updateProjectionMatrix();
  const basis = new THREE.Matrix4().lookAt(TOWARDS_SUN, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), right = new THREE.Vector3().setFromMatrixColumn(basis, 0), above = new THREE.Vector3().setFromMatrixColumn(basis, 1), spot = new THREE.Vector3(), ahead = new THREE.Vector3(), grey = new THREE.Color(), step = 2 * REACH / MAP;
  const casts = new WeakSet(), cast = (o) => { if (!o || casts.has(o)) return; casts.add(o); o.traverse((x) => { if (x.isMesh && x.name !== 'contact-shadow' && !x.material.transparent) x.castShadow = true; }); };
  let night = true, parked = false;

  return {
    dome, uniforms: u,
    /** After the weather or the hour changes. */
    light(isNight, state) {
      night = isNight; dome.visible = !night; const L = state.look, S = street.uniforms, k = u.uCover.value = cloudCover(state.kind, state.weather, forced), d = ramp(0.05, 0.65, state.daylight), snow = state.ground?.cover || 0;
      // the sky's own shades, before the hour dims them
      u.uTop.value.setRGB(0.085, 0.235, 0.58).lerp(grey.setRGB(0.40, 0.45, 0.52), k * 0.9); u.uLit.value.setRGB(0.98, 0.97, 0.94).lerp(grey.setRGB(0.66, 0.70, 0.75), k); u.uDim.value.setRGB(0.56, 0.62, 0.71).lerp(grey.setRGB(0.36, 0.40, 0.46), k);
      u.uMist.value = 1 - ramp(150, 450, L.fogFar); sun.shadow.intensity = 1 - 0.6 * k; // thick air hides the clouds near the rooftops; cloud softens a shadow
      if (state.kind === 'storm' || state.kind === 'rain') for (const c of [u.uTop, u.uLit, u.uDim]) c.value.multiplyScalar(state.kind === 'storm' ? 0.55 : 0.8);
      for (const c of [u.uTop, u.uLit, u.uDim]) c.value.multiplyScalar(0.12 + 0.88 * state.daylight); u.uGlow.value.setRGB(1, 0.86, 0.62).multiplyScalar((1 - k * 0.92) * state.daylight * 0.8);
      S.uDay.value = night ? 0 : d; S.uSky.value.copy(u.uTop.value).lerp(u.uHaze.value.setRGB(...L.sky), 0.6);
      if (night) { S.uBounce.value.setScalar(0); return; }
      hemi.color.setRGB(0.60, 0.76, 1.0).lerp(grey.setRGB(0.86, 0.92, 1.0), k); hemi.groundColor.setRGB(0.42, 0.36, 0.30).lerp(grey.setRGB(0.80, 0.84, 0.92), snow); hemi.intensity = L.hemi * (1 + 1.75 * d);
      S.uBounce.value.setRGB(1, 0.86, 0.70).lerp(grey.setRGB(0.95, 0.98, 1.05), snow).multiplyScalar(d * (0.45 + 0.85 * L.sun) * (0.55 + 0.75 * snow)); // sunlight off the pavement, more of it off snow
    },
    /** Each frame, on the colour the game has just picked for sky and fog. tint: the hex's purple and how much of it. */
    frame(colour, state, lying, dt, tint, amount) {
      street.uniforms.snowCover.value = lying ? lying.cover.value : 0;
      if (night) return; const k = u.uCover.value, d = state.daylight;
      colour.setRGB(...state.look.sky); colour.lerp(grey.setRGB(0.66 + 0.02 * k, 0.77 - 0.05 * k, 0.88 - 0.1 * k).multiplyScalar(d * (state.kind === 'storm' ? 0.6 : 1)), 0.6); // haze: paler than the blue above it
      colour.lerp(tint, amount); u.uHaze.value.copy(colour); u.uHex.value.copy(tint); u.uHexed.value = amount;
      const wind = 0.0006 + (state.weather?.wind || 6) * 0.00012; u.uDrift.value.x = (u.uDrift.value.x + wind * dt) % 1; u.uDrift.value.y = (u.uDrift.value.y + wind * 0.35 * dt) % 1;
    },
    /** The sun and its shadow, a little ahead of you. who: the people and vehicles near enough to need one. */
    sun(at, camera, who) {
      if (night) { // the light as it always was, with nothing in its shadow map and no cost to draw it
        const y = parked ? 0 : -3000; sun.position.set(camera.position.x - 120, 260 + y, camera.position.z + 80); sun.target.position.copy(at).y += y;
        sun.shadow.autoUpdate = false; if (!parked) sun.shadow.needsUpdate = parked = true; return;
      }
      parked = false; sun.shadow.autoUpdate = true; who.forEach(cast);
      camera.getWorldDirection(ahead).setY(0); if (ahead.lengthSq() > 1e-4) ahead.normalize();
      spot.copy(at).addScaledVector(ahead, REACH * 0.45); const x = spot.dot(right), y = spot.dot(above); spot.addScaledVector(right, Math.round(x / step) * step - x).addScaledVector(above, Math.round(y / step) * step - y); // whole steps, or the edges crawl
      sun.target.position.copy(spot); sun.position.copy(spot).addScaledVector(TOWARDS_SUN, 220);
    },
  };
}
