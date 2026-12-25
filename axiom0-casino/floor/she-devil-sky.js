/* SHE DEVIL — the sky, the daylight and the snow light.
 *
 * Sky: deep overhead, hazy at the rooftops, with clouds that cover as much of it as the real weather says (kc-sky.js). One sphere, one
 * small tile of cloud drawn by the code. It joins the fog colour at the horizon, so the far blocks fade into it. At night the plain sky stays.
 * Dusk and dawn: everything here slides from day to night by the lamps' own level, and the side the sun is on warms up along the rooftops.
 * Day: the sky lights the shaded walls from above and the street lights them from below; how much and what colour follows the weather.
 * Sun: comes from one direction, with its shadow map held close to you so people and vehicles get a clean shadow.
 * Rain and snow: one draw of soft streaks or flakes that hang in the street, not on the camera, and never grow big close up.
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

/** Falling rain and snow. Each drop's place is worked out on the graphics card, in a box that wraps round the camera. */
function createFall({ scene, street, low }) {
  let seed = 0x2f6b; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), N = low ? 1100 : 2600, wide = low ? 34 : 44, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, rnd), 4));
  const u = { uEye: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uDrop: { value: 0 }, uTime: { value: 0 }, uBlow: { value: new THREE.Vector2() }, uTrail: { value: new THREE.Vector3() }, uSnow: { value: 0 }, uTint: { value: new THREE.Color() }, uFar: { value: 200 }, uPixel: { value: new THREE.Vector2(1 / 720, 16 / 9) }, uLamps: { value: street.pool.map(() => new THREE.Vector4()) } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 seed; uniform vec3 uEye, uMid, uTrail, uTint; uniform vec2 uBlow, uPixel; uniform float uDrop, uTime, uSnow, uFar; uniform vec4 uLamps[4]; varying vec2 q; varying float long_; varying vec4 ink;
void main() {
  vec3 box = vec3(${wide}., 20., ${wide}.), low_ = vec3(-${wide / 2}., -7., -${wide / 2}.), p = seed.xyz * box; float pace = .7 + .6 * seed.w;
  p.y -= uDrop * pace; p.xz += uBlow * pace + uSnow * .4 * vec2(sin(uTime * 1.1 * pace + seed.w * 40.), cos(uTime * .8 * pace + seed.x * 50.));
  p = mod(p - uMid - low_, box) + low_ + uMid;
  vec4 h = viewMatrix * vec4(p, 1.), e = viewMatrix * vec4(p - uTrail * pace, 1.); float d = -h.z;
  gl_Position = vec4(2., 2., 2., 1.); if (d < .9 || -e.z < .5) return;
  vec2 wide = vec2(uPixel.y, 1.), a = h.xy / d * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * wide, b = e.xy / -e.z * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * wide, way = a - b; float l = length(way); way = l > 1e-5 ? way / l : vec2(0., 1.); l = min(l, mix(.2, .03, uSnow)) * .5;
  float real_ = mix(.009, .03 + .03 * seed.z, uSnow) * projectionMatrix[1][1] / d, r = clamp(real_, uPixel.x * mix(1.1, 2., uSnow), mix(.0045, .011, uSnow)); // never thinner than a pixel, never bigger than a few
  vec2 at = (a + b) * .5 + way * position.y * (l + r) + vec2(way.y, -way.x) * position.x * r;
  gl_Position = vec4(at / wide, (projectionMatrix[2][2] * h.z + projectionMatrix[3][2]) / d, 1.);
  q = vec2(position.x, position.y * (l + r) / r); long_ = l / r;
  float lit = 0.; for (int i = 0; i < 4; i++) { vec3 k = uLamps[i].xyz - p; lit += uLamps[i].w / (5. + dot(k, k)); }
  ink = vec4(uTint + vec3(1., .74, .48) * min(lit, 1.), mix(.6, .95, uSnow) * smoothstep(.9, mix(3.5, 2.5, uSnow), d) * (1. - smoothstep(${wide / 2 - 7}., ${wide / 2}., length(p.xz - uMid.xz))) * exp(-d / uFar) * mix(.6, 1., min(1., real_ / r)));
}`,
    fragmentShader: `uniform float uSnow; varying vec2 q; varying float long_; varying vec4 ink;
void main() { float r = length(vec2(q.x, max(0., abs(q.y) - long_))); if (r > 1.) discard; float k = 1. - smoothstep(mix(0., .25, uSnow), 1., r); k *= mix(.35 + .65 * smoothstep(-long_, long_, -q.y), 1., uSnow); gl_FragColor = vec4(ink.rgb, ink.a * k);
#include <colorspace_fragment>
}` }));
  m.name = 'sd-fall'; m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); const size = new THREE.Vector2(), eye = new THREE.Vector3(), move = new THREE.Vector3(), rel = new THREE.Vector3(); let first = true;
  m.onBeforeRender = (r) => { r.getDrawingBufferSize(size); u.uPixel.value.set(1 / size.y, size.x / size.y); };
  return { mesh: m, uniforms: u,
    light(state, level) { const L = state.look, d = state.daylight; m.visible = !!(L.rain || L.snow); u.uSnow.value = L.snow ? 1 : 0; geo.instanceCount = L.rain && L.rain <= 1 ? Math.round(N * 0.65) : N; u.uFar.value = L.fogFar * 0.4;
      if (L.snow) u.uTint.value.setRGB(0.90, 0.93, 0.98).multiplyScalar(d).addScalar(0.42 * (1 - d)); else u.uTint.value.setRGB(0.80, 0.86, 0.92).multiplyScalar(d).addScalar(0.3 * (1 - d)); u.uTint.value.b += 0.03 * level; },
    move(camera, dt, wind) {
      camera.getWorldPosition(eye); if (!first && dt > 0) { rel.subVectors(eye, u.uEye.value).divideScalar(dt); if (rel.length() > 90) rel.set(0, 0, 0); move.lerp(rel, 0.2); } first = false; u.uEye.value.copy(eye); if (!m.visible) return; camera.getWorldDirection(rel).setY(0); if (rel.lengthSq() > 1e-4) rel.normalize(); u.uMid.value.copy(eye).addScaledVector(rel, wide / 2 - 7); // most of the box stands where you look
      const snow = u.uSnow.value, fall = snow ? 1.5 : 15, blow = Math.min(5, wind * (snow ? 0.1 : 0.12)); u.uTime.value += dt; u.uDrop.value += fall * dt; u.uBlow.value.x += blow * dt; u.uBlow.value.y += blow * 0.35 * dt;
      u.uTrail.value.set(blow, -fall, blow * 0.35).sub(move).multiplyScalar(snow ? 0.005 : 0.034); // what a drop crosses while the shutter is open, seen from a moving car
      street.pool.forEach((l, i) => u.uLamps.value[i].set(l.position.x, l.position.y, l.position.z, l.intensity * (snow ? 0.045 : 0.03)));
    } };
}

export function createDaySky({ scene, sun, hemi, street, low = false, forced = false }) {
  const tile = cloudTile(), C = () => ({ value: new THREE.Color() });
  const u = { uTile: { value: tile }, uHaze: C(), uTop: C(), uLit: C(), uDim: C(), uGlow: C(), uSun: { value: TOWARDS_SUN }, uCover: { value: 0 }, uHex: C(), uHexed: { value: 0 }, uMist: { value: 0 }, uWarm: C(), uWarmth: { value: 0 }, uSide: { value: new THREE.Vector2(1, 0) }, uDrift: { value: new THREE.Vector2() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 way; void main() { way = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D uTile; uniform vec3 uHaze, uTop, uLit, uDim, uGlow, uSun, uHex, uWarm; uniform float uCover, uHexed, uMist, uWarmth; uniform vec2 uDrift, uSide; varying vec3 way;
void main() {
  vec3 d = normalize(way); float up = max(d.y, 0.), s = max(dot(d, uSun), 0.), s2 = s * s, s8 = s2 * s2 * s2 * s2;
  vec3 c = mix(mix(uTop, uHex, uHexed), uHaze, exp(-up * mix(4.2, 2., uMist))) + (1. - uHexed) * uGlow * (s8 * .22 + pow(s, 900.) * 6.);
  float side = .5 + .5 * dot(d.xz / (length(d.xz) + .001), uSide), warm = uWarmth * (1. - uHexed) * (.16 + .84 * side * side * side); c = mix(c, uWarm, warm * exp(-up * 5.5) * smoothstep(0., .05, up));
  if (up > .015 && uCover > 0.) {
    vec2 p = d.xz / (up + .16); vec4 a = texture2D(uTile, p * .075 + uDrift);
    float n = a.r * .72 + texture2D(uTile, p * .19 + uDrift * 1.7).g * .28;${low ? '' : ' n += (texture2D(uTile, p * .61 + uDrift * 2.3).b - .5) * .13;'}
    n = (n - .5) * 1.7 + .5; float edge = mix(.76, .1, uCover), k = smoothstep(edge, edge + mix(.16, .34, uCover), n) * smoothstep(.015, mix(.1, .6, uMist), up);
    float thick = ${low ? 'smoothstep(edge, edge + .5, n)' : 'smoothstep(-.12, .2, texture2D(uTile, (p - uSun.xz * .5) * .075 + uDrift).r * .8 + n * .2 - edge - .16)'};
    c = mix(c, mix(mix(mix(uLit, uDim, thick), uWarm, warm * (1. - thick * .6) * exp(-up * 1.8) * .8), uHex, uHexed) + uGlow * s8 * .3, k * mix(.88, .97, uCover)); }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` }));
  dome.name = 'sd-sky'; dome.frustumCulled = false; dome.renderOrder = 1; dome.visible = false; scene.add(dome); 
  street.uniforms.uGrit.value = tile;
  sun.shadow.mapSize.set(MAP, MAP); Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 20, far: 420 }); sun.shadow.normalBias = 0.05; sun.shadow.camera.updateProjectionMatrix();
  const basis = new THREE.Matrix4().lookAt(TOWARDS_SUN, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), right = new THREE.Vector3().setFromMatrixColumn(basis, 0), above = new THREE.Vector3().setFromMatrixColumn(basis, 1), spot = new THREE.Vector3(), ahead = new THREE.Vector3(), grey = new THREE.Color(), step = 2 * REACH / MAP;
  const casts = new WeakSet(), cast = (o) => { if (!o || casts.has(o)) return; casts.add(o); o.traverse((x) => { if (x.isMesh && x.name !== 'contact-shadow' && !x.material.transparent) x.castShadow = true; }); };
  const theirs = scene.children.filter((o) => o.isPoints), sunHue = sun.color.clone(), nightHue = new THREE.Color(); let falling = null, night = 1, dark = true, parked = false, warm = 0, step_ = 0, wind = 6;

  return {
    dome, uniforms: u, get fall() { return falling; },
    /** After the weather or the hour changes. */
    light(level, state) {
      night = +level; dark = !(state.daylight > 0); dome.visible = !dark; for (const o of theirs) o.visible = false; // kc-sky.js draws square dots for every game; the ones here are ours
      if (state.look.rain || state.look.snow) falling ||= createFall({ scene, street, low }); /* made the first time it rains or snows */ falling?.light(state, night); wind = state.weather?.wind || 6; const L = state.look, S = street.uniforms, k = u.uCover.value = cloudCover(state.kind, state.weather, forced), d = ramp(0.05, 0.65, state.daylight), snow = state.ground?.cover || 0, dim = ramp(0, 0.2, state.daylight);
      warm = ramp(0, 0.22, state.daylight) * (1 - ramp(0.48, 0.85, state.daylight)) * (1 - 0.85 * k); u.uWarmth.value = warm; u.uSide.value.set(state.hours < 12 ? 0.92 : -0.92, 0.39); // Kansas City's winter sun comes up and goes down south of east and west
      u.uWarm.value.setRGB(1, 0.40, 0.15).multiplyScalar(0.25 + 1.1 * state.daylight); sun.color.copy(sunHue).lerp(grey.setRGB(1, 0.56, 0.28), warm * 0.8); street.uniforms.uWet.value = snow ? 0 : state.ground?.wet || 0; street.uniforms.uPaint.value = 0.2 + 0.8 * d;
      // the sky's own shades, before the hour dims them
      u.uTop.value.setRGB(0.085, 0.235, 0.58).lerp(grey.setRGB(0.40, 0.45, 0.52), k * 0.9); u.uLit.value.setRGB(0.98, 0.97, 0.94).lerp(grey.setRGB(0.66, 0.70, 0.75), k); u.uDim.value.setRGB(0.56, 0.62, 0.71).lerp(grey.setRGB(0.36, 0.40, 0.46), k);
      u.uMist.value = 1 - ramp(150, 450, L.fogFar); sun.shadow.intensity = (1 - 0.6 * k) * Math.max(0, 1 - night / 0.6); // thick air hides the clouds near the rooftops; cloud softens a shadow
      if (state.kind === 'storm' || state.kind === 'rain') for (const c of [u.uTop, u.uLit, u.uDim]) c.value.multiplyScalar(state.kind === 'storm' ? 0.55 : 0.8);
      for (const c of [u.uTop, u.uLit, u.uDim]) c.value.multiplyScalar(0.12 + 0.88 * state.daylight).lerp(grey.setRGB(...L.sky), 1 - dim); u.uGlow.value.setRGB(1, 0.86, 0.62).multiplyScalar((1 - k * 0.92) * state.daylight * 0.8 * (1 - 0.7 * warm));
      S.uDay.value = d * (1 - night); S.uSky.value.copy(u.uTop.value).lerp(u.uHaze.value.setRGB(...L.sky), 0.6);
      if (night === 1) { S.uBounce.value.setScalar(0); return; }
      const cold = hemi.intensity, under = hemi.groundColor.clone(); nightHue.copy(hemi.color); // what street.dusk() set for the night
      hemi.color.setRGB(0.60, 0.76, 1.0).lerp(grey.setRGB(0.86, 0.92, 1.0), k); hemi.groundColor.setRGB(0.42, 0.36, 0.30).lerp(grey.setRGB(0.80, 0.84, 0.92), snow); hemi.intensity = L.hemi * (1 + 1.75 * d);
      if (night) { hemi.color.lerp(nightHue, night); hemi.groundColor.lerp(under, night); hemi.intensity += (cold - hemi.intensity) * night; }
      S.uBounce.value.setRGB(1, 0.86, 0.70).lerp(grey.setRGB(0.95, 0.98, 1.05), snow).multiplyScalar(d * (1 - night) * (0.45 + 0.85 * L.sun) * (0.55 + 0.75 * snow)); // sunlight off the pavement, more of it off snow
    },
    /** Each frame, on the colour the game has just picked for sky and fog. tint: the hex's purple and how much of it. */
    frame(colour, state, lying, dt, tint, amount) {
      street.uniforms.snowCover.value = lying ? lying.cover.value : 0; step_ = dt; street.uniforms.uGloss.value.copy(colour);
      if (dark) return; const k = u.uCover.value, d = state.daylight;
      colour.setRGB(...state.look.sky); colour.lerp(grey.setRGB(0.66 + 0.02 * k, 0.77 - 0.05 * k, 0.88 - 0.1 * k).multiplyScalar(d * (state.kind === 'storm' ? 0.6 : 1)), 0.6 * ramp(0, 0.2, d)); // haze: paler than the blue above it
      if (warm) colour.lerp(grey.setRGB(0.95, 0.52, 0.34).multiplyScalar(0.1 + 0.8 * d), warm * 0.22);
      colour.lerp(tint, amount); street.uniforms.uGloss.value.copy(colour); u.uHaze.value.copy(colour); u.uHex.value.copy(tint); u.uHexed.value = amount;
      const wind = 0.0006 + (state.weather?.wind || 6) * 0.00012; u.uDrift.value.x = (u.uDrift.value.x + wind * dt) % 1; u.uDrift.value.y = (u.uDrift.value.y + wind * 0.35 * dt) % 1;
    },
    /** The sun and its shadow, a little ahead of you. who: the people and vehicles near enough to need one. */
    sun(at, camera, who) {
      falling?.move(camera, step_, wind);
      if (dark) { // the light as it always was, with nothing in its shadow map and no cost to draw it
        const y = parked ? 0 : -3000; sun.position.set(camera.position.x - 120, 260 + y, camera.position.z + 80); sun.target.position.copy(at).y += y;
        sun.shadow.autoUpdate = false; if (!parked) sun.shadow.needsUpdate = parked = true; return;
      }
      parked = false; sun.shadow.autoUpdate = sun.shadow.intensity > 0; who.forEach(cast);
      camera.getWorldDirection(ahead).setY(0); if (ahead.lengthSq() > 1e-4) ahead.normalize();
      spot.copy(at).addScaledVector(ahead, REACH * 0.45); const x = spot.dot(right), y = spot.dot(above); spot.addScaledVector(right, Math.round(x / step) * step - x).addScaledVector(above, Math.round(y / step) * step - y); // whole steps, or the edges crawl
      sun.target.position.copy(spot); sun.position.copy(spot).addScaledVector(TOWARDS_SUN, 220);
    },
  };
}
